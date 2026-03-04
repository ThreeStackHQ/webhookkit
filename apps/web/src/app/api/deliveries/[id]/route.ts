import { NextResponse } from 'next/server'
import { getDb, deliveries } from '@webhookkit/db'
import { eq, and } from 'drizzle-orm'
import { getWorkspaceFromSession } from '@/lib/get-workspace'

export const dynamic = 'force-dynamic'

export async function GET(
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

    return NextResponse.json({ status: 'success', data: delivery })
  } catch (error) {
    console.error('Get delivery error:', error)
    return NextResponse.json({ status: 'fail', message: 'Internal server error' }, { status: 500 })
  }
}
