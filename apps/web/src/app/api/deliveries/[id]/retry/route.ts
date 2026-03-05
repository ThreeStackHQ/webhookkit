import { NextResponse } from 'next/server'
import { getDb, deliveries } from '@webhookkit/db'
import { eq, and } from 'drizzle-orm'
import { getWorkspaceFromSession } from '@/lib/get-workspace'
import { getQueue } from '@/lib/queue'
import { checkRateLimit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const workspace = await getWorkspaceFromSession()
    if (!workspace) {
      return NextResponse.json({ status: 'fail', message: 'Unauthorized' }, { status: 401 })
    }

    // Rate limit retries to prevent amplification attacks
    const { allowed } = checkRateLimit('retry:' + workspace.id)
    if (!allowed) {
      return NextResponse.json({ status: 'fail', message: 'Rate limit exceeded' }, { status: 429 })
    }

    const db = getDb()
    const [delivery] = await db
      .select()
      .from(deliveries)
      .where(and(eq(deliveries.id, id), eq(deliveries.workspaceId, workspace.id)))
      .limit(1)

    if (!delivery) {
      return NextResponse.json({ status: 'fail', message: 'Delivery not found' }, { status: 404 })
    }

    // Only allow retry for failed or dead deliveries
    if (delivery.status !== 'failed' && delivery.status !== 'dead') {
      return NextResponse.json(
        { status: 'fail', message: 'Only failed or dead deliveries can be retried' },
        { status: 400 }
      )
    }

    // Reset and re-enqueue
    const [updated] = await db
      .update(deliveries)
      .set({
        status: 'pending',
        attempts: 0,
        nextRetryAt: null,
        responseCode: null,
        responseBody: null,
      })
      .where(eq(deliveries.id, id))
      .returning()

    const queue = getQueue()
    await queue.add('deliver', { deliveryId: id })

    return NextResponse.json({ status: 'success', data: updated })
  } catch (error) {
    console.error('Retry delivery error:', error)
    return NextResponse.json({ status: 'fail', message: 'Internal server error' }, { status: 500 })
  }
}
