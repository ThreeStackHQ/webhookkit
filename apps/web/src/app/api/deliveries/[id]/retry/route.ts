import { NextResponse } from 'next/server'
import { getDb, deliveries } from '@webhookkit/db'
import { eq, and } from 'drizzle-orm'
import { getWorkspaceFromSession } from '@/lib/get-workspace'
import { getQueue } from '@/lib/queue'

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

    const db = getDb()
    const [delivery] = await db
      .select()
      .from(deliveries)
      .where(and(eq(deliveries.id, id), eq(deliveries.workspaceId, workspace.id)))
      .limit(1)

    if (!delivery) {
      return NextResponse.json({ status: 'fail', message: 'Delivery not found' }, { status: 404 })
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
