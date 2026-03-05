import { NextResponse } from 'next/server'
import { hash } from 'bcryptjs'
import { randomBytes } from 'node:crypto'
import { getDb, users, workspaces, workspaceApiKeys, subscriptions } from '@webhookkit/db'
import { z } from 'zod'
import { API_KEY_PREFIX } from '@webhookkit/config'
import { checkRateLimit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1).optional(),
})

export async function POST(req: Request) {
  try {
    // Rate limit signup by IP (use generic key for now)
    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
    const { allowed } = checkRateLimit('signup:' + clientIp)
    if (!allowed) {
      return NextResponse.json({ status: 'fail', message: 'Rate limit exceeded' }, { status: 429 })
    }

    const body = await req.json()
    const result = signupSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        { status: 'fail', message: 'Validation failed', errors: result.error.flatten().fieldErrors },
        { status: 422 }
      )
    }

    const { email, password, name } = result.data
    const db = getDb()

    // Check if email already exists
    const existing = await db.select().from(users).where(
      (await import('drizzle-orm')).eq(users.email, email)
    ).limit(1)

    if (existing.length > 0) {
      return NextResponse.json(
        { status: 'fail', message: 'Email already registered' },
        { status: 409 }
      )
    }

    const passwordHash = await hash(password, 12)

    // Create user
    const [user] = await db.insert(users).values({
      email,
      name: name ?? null,
      passwordHash,
    }).returning()

    // Create workspace (name = email prefix)
    const slug = email.split('@')[0]!.toLowerCase().replace(/[^a-z0-9-]/g, '-')
    const [workspace] = await db.insert(workspaces).values({
      userId: user.id,
      name: slug,
      slug,
    }).returning()

    // Generate API key
    const rawKey = API_KEY_PREFIX + randomBytes(32).toString('hex')
    const keyPrefix = rawKey.slice(0, 8)
    const keyHash = await hash(rawKey, 12)

    await db.insert(workspaceApiKeys).values({
      workspaceId: workspace.id,
      keyHash,
      keyPrefix,
    })

    // Create free subscription
    await db.insert(subscriptions).values({
      userId: user.id,
      tier: 'free',
      status: 'active',
    })

    return NextResponse.json({
      status: 'success',
      data: {
        user: { id: user.id, email: user.email, name: user.name },
        workspace: { id: workspace.id, slug: workspace.slug },
        apiKey: rawKey, // Show only on creation
      },
    }, { status: 201 })
  } catch (error) {
    console.error('Signup error:', error)
    return NextResponse.json(
      { status: 'fail', message: 'Internal server error' },
      { status: 500 }
    )
  }
}
