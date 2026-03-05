import { NextResponse } from 'next/server'
import { getDb, endpoints, deliveries, subscriptions, workspaces } from '@webhookkit/db'
import { eq, and, sql, gte } from 'drizzle-orm'
import { z } from 'zod'
import { authenticateApiKey } from '@/lib/api-auth'
import { getQueue } from '@/lib/queue'
import { checkRateLimit } from '@/lib/rate-limit'
import { TIERS } from '@webhookkit/config'
import type { TierKey } from '@webhookkit/config'

export const dynamic = 'force-dynamic'

const TIMESTAMP_TOLERANCE_SECONDS = 300 // 5 minutes
const MAX_PAYLOAD_BYTES = 256 * 1024 // 256 KB

const publishSchema = z.object({
  eventType: z.string().min(1),
  payload: z.record(z.unknown()),
})

// Deny CORS preflight — this is a server-to-server API, not callable from browsers
export async function OPTIONS() {
  return new NextResponse(null, { status: 204 })
}

export async function POST(req: Request) {
  try {
    // Enforce payload size limit before parsing
    const contentLength = req.headers.get('content-length')
    if (contentLength && parseInt(contentLength, 10) > MAX_PAYLOAD_BYTES) {
      return NextResponse.json(
        { status: 'fail', message: `Payload too large. Maximum size is ${MAX_PAYLOAD_BYTES} bytes` },
        { status: 413 }
      )
    }

    const apiKey = req.headers.get('x-api-key')
    if (!apiKey) {
      return NextResponse.json({ status: 'fail', message: 'Missing X-API-Key header' }, { status: 401 })
    }

    const workspace = await authenticateApiKey(apiKey)
    if (!workspace) {
      return NextResponse.json({ status: 'fail', message: 'Invalid API key' }, { status: 401 })
    }

    // Replay attack prevention: check X-Webhook-Timestamp header
    const timestampHeader = req.headers.get('x-webhook-timestamp')
    if (timestampHeader) {
      const ts = parseInt(timestampHeader, 10)
      const now = Math.floor(Date.now() / 1000)
      if (isNaN(ts) || Math.abs(now - ts) > TIMESTAMP_TOLERANCE_SECONDS) {
        return NextResponse.json(
          { status: 'fail', message: 'Request timestamp too old or invalid' },
          { status: 400 }
        )
      }
    }

    // Rate limit
    const { allowed } = checkRateLimit(workspace.id)
    if (!allowed) {
      return NextResponse.json({ status: 'fail', message: 'Rate limit exceeded' }, { status: 429 })
    }

    // Read body with size enforcement (handles chunked transfer without content-length)
    const rawBody = await req.text()
    if (rawBody.length > MAX_PAYLOAD_BYTES) {
      return NextResponse.json(
        { status: 'fail', message: `Payload too large. Maximum size is ${MAX_PAYLOAD_BYTES} bytes` },
        { status: 413 }
      )
    }

    let body: unknown
    try {
      body = JSON.parse(rawBody)
    } catch {
      return NextResponse.json(
        { status: 'fail', message: 'Invalid JSON body' },
        { status: 400 }
      )
    }
    const result = publishSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        { status: 'fail', message: 'Validation failed', errors: result.error.flatten().fieldErrors },
        { status: 422 }
      )
    }

    const { eventType, payload } = result.data
    const db = getDb()

    // Check quota
    const [sub] = await db
      .select()
      .from(subscriptions)
      .innerJoin(workspaces, eq(workspaces.userId, subscriptions.userId))
      .where(eq(workspaces.id, workspace.id))
      .limit(1)

    const tier = (sub?.subscriptions.tier ?? 'free') as TierKey
    const tierConfig = TIERS[tier]

    if (tierConfig.monthlyDeliveries !== Infinity) {
      const startOfMonth = new Date()
      startOfMonth.setDate(1)
      startOfMonth.setHours(0, 0, 0, 0)

      const [countResult] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(deliveries)
        .where(
          and(
            eq(deliveries.workspaceId, workspace.id),
            gte(deliveries.createdAt, startOfMonth)
          )
        )

      const currentCount = countResult?.count ?? 0
      if (currentCount >= tierConfig.monthlyDeliveries) {
        return NextResponse.json(
          { error: 'quota_exceeded', upgradeUrl: '/pricing' },
          { status: 402 }
        )
      }
    }

    // Find matching endpoints
    const activeEndpoints = await db
      .select()
      .from(endpoints)
      .where(
        and(
          eq(endpoints.workspaceId, workspace.id),
          eq(endpoints.status, 'active')
        )
      )

    const matchingEndpoints = activeEndpoints.filter(ep =>
      ep.events.length === 0 || ep.events.includes(eventType)
    )

    if (matchingEndpoints.length === 0) {
      return NextResponse.json({
        status: 'success',
        data: { queued: 0, deliveryIds: [] },
      })
    }

    // Create delivery records and enqueue jobs
    const deliveryIds: string[] = []
    const queue = getQueue()

    for (const ep of matchingEndpoints) {
      const [delivery] = await db.insert(deliveries).values({
        workspaceId: workspace.id,
        endpointId: ep.id,
        eventType,
        payload,
        status: 'pending',
      }).returning()

      deliveryIds.push(delivery.id)
      await queue.add('deliver', { deliveryId: delivery.id })
    }

    return NextResponse.json({
      status: 'success',
      data: { queued: matchingEndpoints.length, deliveryIds },
    })
  } catch (error) {
    console.error('Publish error:', error)
    return NextResponse.json({ status: 'fail', message: 'Internal server error' }, { status: 500 })
  }
}
