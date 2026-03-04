import { NextResponse } from 'next/server'
import { getDb, endpoints, deliveries } from '@webhookkit/db'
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
    const now = new Date()
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())

    const [endpointsTotal] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(endpoints)
      .where(eq(endpoints.workspaceId, workspace.id))

    const [deliveriesToday] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(deliveries)
      .where(
        and(
          eq(deliveries.workspaceId, workspace.id),
          gte(deliveries.createdAt, startOfDay)
        )
      )

    // Success rate in last 24h
    const [totalLast24h] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(deliveries)
      .where(
        and(
          eq(deliveries.workspaceId, workspace.id),
          gte(deliveries.createdAt, last24h)
        )
      )

    const [successLast24h] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(deliveries)
      .where(
        and(
          eq(deliveries.workspaceId, workspace.id),
          eq(deliveries.status, 'success'),
          gte(deliveries.createdAt, last24h)
        )
      )

    const total24h = totalLast24h?.count ?? 0
    const success24h = successLast24h?.count ?? 0
    const successRate = total24h > 0 ? Math.round((success24h / total24h) * 100) : 100

    const [failedCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(deliveries)
      .where(
        and(
          eq(deliveries.workspaceId, workspace.id),
          eq(deliveries.status, 'failed')
        )
      )

    const [deadCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(deliveries)
      .where(
        and(
          eq(deliveries.workspaceId, workspace.id),
          eq(deliveries.status, 'dead')
        )
      )

    return NextResponse.json({
      status: 'success',
      data: {
        endpointsTotal: endpointsTotal?.count ?? 0,
        deliveriesToday: deliveriesToday?.count ?? 0,
        successRate,
        failedCount: failedCount?.count ?? 0,
        deadCount: deadCount?.count ?? 0,
      },
    })
  } catch (error) {
    console.error('Get stats error:', error)
    return NextResponse.json({ status: 'fail', message: 'Internal server error' }, { status: 500 })
  }
}
