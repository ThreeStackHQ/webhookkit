import { NextResponse } from 'next/server'
import { getDb, deliveries, endpoints } from '@webhookkit/db'
import { eq, and, desc, sql, gte, lte } from 'drizzle-orm'
import { getWorkspaceFromSession } from '@/lib/get-workspace'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  try {
    const workspace = await getWorkspaceFromSession()
    if (!workspace) {
      return NextResponse.json({ status: 'fail', message: 'Unauthorized' }, { status: 401 })
    }

    const url = new URL(req.url)
    const page = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10))
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') ?? '20', 10)))
    const status = url.searchParams.get('status')
    const eventType = url.searchParams.get('eventType')
    const endpointId = url.searchParams.get('endpointId')
    const startDate = url.searchParams.get('startDate')
    const endDate = url.searchParams.get('endDate')
    const offset = (page - 1) * limit

    const db = getDb()

    const conditions = [eq(deliveries.workspaceId, workspace.id)]

    if (status) {
      conditions.push(eq(deliveries.status, status as 'pending' | 'delivering' | 'success' | 'failed' | 'dead'))
    }
    if (eventType) {
      conditions.push(eq(deliveries.eventType, eventType))
    }
    if (endpointId) {
      conditions.push(eq(deliveries.endpointId, endpointId))
    }
    if (startDate) {
      conditions.push(gte(deliveries.createdAt, new Date(startDate)))
    }
    if (endDate) {
      conditions.push(lte(deliveries.createdAt, new Date(endDate)))
    }

    const result = await db
      .select({
        delivery: deliveries,
        endpointUrl: endpoints.url,
      })
      .from(deliveries)
      .leftJoin(endpoints, eq(deliveries.endpointId, endpoints.id))
      .where(and(...conditions))
      .orderBy(desc(deliveries.createdAt))
      .limit(limit)
      .offset(offset)

    const [countResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(deliveries)
      .where(and(...conditions))

    return NextResponse.json({
      status: 'success',
      data: result.map(r => ({ ...r.delivery, endpointUrl: r.endpointUrl })),
      meta: {
        page,
        limit,
        total: countResult?.count ?? 0,
      },
    })
  } catch (error) {
    console.error('List deliveries error:', error)
    return NextResponse.json({ status: 'fail', message: 'Internal server error' }, { status: 500 })
  }
}
