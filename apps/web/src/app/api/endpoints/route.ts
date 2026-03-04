import { NextResponse } from 'next/server'
import { randomBytes } from 'node:crypto'
import { getDb, endpoints } from '@webhookkit/db'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { getWorkspaceFromSession } from '@/lib/get-workspace'
import { SECRET_PREFIX } from '@webhookkit/config'

export const dynamic = 'force-dynamic'

const createEndpointSchema = z.object({
  name: z.string().min(1).max(255),
  url: z.string().url().refine((u: string) => u.startsWith('https://'), { message: 'URL must use HTTPS' }),
  events: z.array(z.string()).optional(),
  secret: z.string().optional(),
})

function maskSecret(secret: string): string {
  return secret.slice(0, 7) + '...' + '*'.repeat(5)
}

export async function POST(req: Request) {
  try {
    const workspace = await getWorkspaceFromSession()
    if (!workspace) {
      return NextResponse.json({ status: 'fail', message: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const result = createEndpointSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        { status: 'fail', message: 'Validation failed', errors: result.error.flatten().fieldErrors },
        { status: 422 }
      )
    }

    const { name, url, events } = result.data
    const secret = result.data.secret ?? SECRET_PREFIX + randomBytes(32).toString('hex')
    const db = getDb()

    const [endpoint] = await db.insert(endpoints).values({
      workspaceId: workspace.id,
      name,
      url,
      secret,
      events: events ?? [],
    }).returning()

    return NextResponse.json({
      status: 'success',
      data: { ...endpoint, secret }, // Show full secret only on creation
    }, { status: 201 })
  } catch (error) {
    console.error('Create endpoint error:', error)
    return NextResponse.json({ status: 'fail', message: 'Internal server error' }, { status: 500 })
  }
}

export async function GET() {
  try {
    const workspace = await getWorkspaceFromSession()
    if (!workspace) {
      return NextResponse.json({ status: 'fail', message: 'Unauthorized' }, { status: 401 })
    }

    const db = getDb()
    const result = await db
      .select()
      .from(endpoints)
      .where(eq(endpoints.workspaceId, workspace.id))

    const masked = result.map(ep => ({
      ...ep,
      secret: maskSecret(ep.secret),
    }))

    return NextResponse.json({ status: 'success', data: masked })
  } catch (error) {
    console.error('List endpoints error:', error)
    return NextResponse.json({ status: 'fail', message: 'Internal server error' }, { status: 500 })
  }
}
