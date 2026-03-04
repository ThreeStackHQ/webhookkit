import { Worker, type Job } from 'bullmq'
import { Redis } from 'ioredis'
import { createHmac } from 'node:crypto'
import { getDb, deliveries, endpoints } from '@webhookkit/db'
import { RETRY_DELAYS, MAX_ATTEMPTS } from '@webhookkit/config'
import { eq } from 'drizzle-orm'

interface DeliveryJob {
  deliveryId: string
}

const connection = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
})

async function processDelivery(job: Job<DeliveryJob>): Promise<void> {
  const db = getDb()
  const { deliveryId } = job.data

  const [delivery] = await db
    .select()
    .from(deliveries)
    .where(eq(deliveries.id, deliveryId))
    .limit(1)

  if (!delivery) {
    console.error(`Delivery ${deliveryId} not found`)
    return
  }

  const [endpoint] = await db
    .select()
    .from(endpoints)
    .where(eq(endpoints.id, delivery.endpointId))
    .limit(1)

  if (!endpoint) {
    console.error(`Endpoint ${delivery.endpointId} not found`)
    return
  }

  const currentAttempts = delivery.attempts + 1

  await db
    .update(deliveries)
    .set({ status: 'delivering', attempts: currentAttempts })
    .where(eq(deliveries.id, deliveryId))

  const timestamp = Math.floor(Date.now() / 1000)
  const sigPayload = timestamp + '.' + JSON.stringify(delivery.payload)
  const sig = createHmac('sha256', endpoint.secret).update(sigPayload).digest('hex')

  let responseCode: number | null = null
  let responseBody: string | null = null

  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 30_000)

    const res = await fetch(endpoint.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Signature': 'v1=' + sig,
        'X-Webhook-Id': deliveryId,
        'X-Webhook-Timestamp': timestamp.toString(),
        'User-Agent': 'WebhookKit/1.0',
      },
      body: JSON.stringify(delivery.payload),
      signal: controller.signal,
    })

    clearTimeout(timeout)
    responseCode = res.status
    responseBody = await res.text().catch(() => null)

    if (res.ok) {
      await db
        .update(deliveries)
        .set({
          status: 'success',
          responseCode,
          responseBody,
          deliveredAt: new Date(),
        })
        .where(eq(deliveries.id, deliveryId))
      console.log(`Delivery ${deliveryId} succeeded (${responseCode})`)
      return
    }
  } catch (err) {
    responseBody = err instanceof Error ? err.message : 'Unknown error'
  }

  // Failed — decide retry or dead
  if (currentAttempts <= MAX_ATTEMPTS) {
    const delayIndex = currentAttempts - 1
    const delay = RETRY_DELAYS[delayIndex] ?? RETRY_DELAYS[RETRY_DELAYS.length - 1]
    const nextRetryAt = new Date(Date.now() + delay)

    await db
      .update(deliveries)
      .set({
        status: 'failed',
        responseCode,
        responseBody,
        nextRetryAt,
      })
      .where(eq(deliveries.id, deliveryId))

    // Re-enqueue with delay
    const { Queue } = await import('bullmq')
    const queue = new Queue('webhook-delivery', { connection })
    await queue.add('deliver', { deliveryId }, { delay })
    await queue.close()

    console.log(`Delivery ${deliveryId} failed (attempt ${currentAttempts}), retry in ${delay}ms`)
  } else {
    await db
      .update(deliveries)
      .set({
        status: 'dead',
        responseCode,
        responseBody,
      })
      .where(eq(deliveries.id, deliveryId))

    console.log(`Delivery ${deliveryId} marked dead after ${currentAttempts} attempts`)
  }
}

const worker = new Worker<DeliveryJob>('webhook-delivery', processDelivery, {
  connection,
  concurrency: 10,
})

worker.on('completed', (job) => {
  console.log(`Job ${job.id} completed`)
})

worker.on('failed', (job, err) => {
  console.error(`Job ${job?.id} failed:`, err.message)
})

console.log('WebhookKit worker started, waiting for jobs...')
