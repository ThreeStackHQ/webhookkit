import { NextResponse } from 'next/server'
import { getDb, workspaces, endpoints, deliveries, subscriptions } from '@webhookkit/db'
import { eq, and, sql, gte } from 'drizzle-orm'
import { getWorkspaceFromSession } from '@/lib/get-workspace'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const workspace = await getWorkspaceFromSession()
    if (!workspace) {
      return NextResponse.json({ status: 'fail', message: 'Unauthorized' }, { status: 401 })
    }

    const db = getDb()

    const [endpointCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(endpoints)
      .where(eq(endpoints.workspaceId, workspace.id))

    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)

    const [deliveryCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(deliveries)
      .where(
        and(
          eq(deliveries.workspaceId, workspace.id),
          gte(deliveries.createdAt, startOfMonth)
        )
      )

    const [sub] = await db
      .select()
      .from(subscriptions)
      .innerJoin(workspaces, eq(workspaces.userId, subscriptions.userId))
      .where(eq(workspaces.id, workspace.id))
      .limit(1)

    return NextResponse.json({
      status: 'success',
      data: {
        workspace,
        endpointCount: endpointCount?.count ?? 0,
        deliveriesThisMonth: deliveryCount?.count ?? 0,
        subscription: sub?.subscriptions ?? null,
      },
    })
  } catch (error) {
    console.error('Get workspace error:', error)
    return NextResponse.json({ status: 'fail', message: 'Internal server error' }, { status: 500 })
  }
}
