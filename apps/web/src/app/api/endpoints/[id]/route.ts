import { NextResponse } from 'next/server'
import { getDb, endpoints } from '@webhookkit/db'
import { eq, and } from 'drizzle-orm'
import { z } from 'zod'
import { getWorkspaceFromSession } from '@/lib/get-workspace'

export const dynamic = 'force-dynamic'

function maskSecret(secret: string): string {
  return secret.slice(0, 7) + '...' + '*'.repeat(5)
}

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
    const [endpoint] = await db
      .select()
      .from(endpoints)
      .where(and(eq(endpoints.id, id), eq(endpoints.workspaceId, workspace.id)))
      .limit(1)

    if (!endpoint) {
      return NextResponse.json({ status: 'fail', message: 'Endpoint not found' }, { status: 404 })
    }

    return NextResponse.json({
      status: 'success',
      data: { ...endpoint, secret: maskSecret(endpoint.secret) },
    })
  } catch (error) {
    console.error('Get endpoint error:', error)
    return NextResponse.json({ status: 'fail', message: 'Internal server error' }, { status: 500 })
  }
}

const updateEndpointSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  events: z.array(z.string()).optional(),
  status: z.enum(['active', 'disabled']).optional(),
})

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const workspace = await getWorkspaceFromSession()
    if (!workspace) {
      return NextResponse.json({ status: 'fail', message: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const result = updateEndpointSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        { status: 'fail', message: 'Validation failed', errors: result.error.flatten().fieldErrors },
        { status: 422 }
      )
    }

    const db = getDb()

    // Verify ownership
    const [existing] = await db
      .select()
      .from(endpoints)
      .where(and(eq(endpoints.id, id), eq(endpoints.workspaceId, workspace.id)))
      .limit(1)

    if (!existing) {
      return NextResponse.json({ status: 'fail', message: 'Endpoint not found' }, { status: 404 })
    }

    const updates: Record<string, unknown> = { updatedAt: new Date() }
    if (result.data.name !== undefined) updates.name = result.data.name
    if (result.data.events !== undefined) updates.events = result.data.events
    if (result.data.status !== undefined) updates.status = result.data.status

    const [updated] = await db
      .update(endpoints)
      .set(updates)
      .where(eq(endpoints.id, id))
      .returning()

    return NextResponse.json({
      status: 'success',
      data: { ...updated, secret: maskSecret(updated.secret) },
    })
  } catch (error) {
    console.error('Update endpoint error:', error)
    return NextResponse.json({ status: 'fail', message: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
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

    const [existing] = await db
      .select()
      .from(endpoints)
      .where(and(eq(endpoints.id, id), eq(endpoints.workspaceId, workspace.id)))
      .limit(1)

    if (!existing) {
      return NextResponse.json({ status: 'fail', message: 'Endpoint not found' }, { status: 404 })
    }

    await db.delete(endpoints).where(eq(endpoints.id, id))

    return new NextResponse(null, { status: 204 })
  } catch (error) {
    console.error('Delete endpoint error:', error)
    return NextResponse.json({ status: 'fail', message: 'Internal server error' }, { status: 500 })
  }
}
