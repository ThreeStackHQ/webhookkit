import { NextResponse } from 'next/server'
import { randomBytes } from 'node:crypto'
import { hash } from 'bcryptjs'
import { getDb, workspaceApiKeys } from '@webhookkit/db'
import { eq } from 'drizzle-orm'
import { getWorkspaceFromSession } from '@/lib/get-workspace'
import { API_KEY_PREFIX } from '@webhookkit/config'

export const dynamic = 'force-dynamic'

export async function POST() {
  try {
    const workspace = await getWorkspaceFromSession()
    if (!workspace) {
      return NextResponse.json({ status: 'fail', message: 'Unauthorized' }, { status: 401 })
    }

    const db = getDb()

    // Delete old keys for this workspace
    await db.delete(workspaceApiKeys).where(eq(workspaceApiKeys.workspaceId, workspace.id))

    // Generate new key
    const rawKey = API_KEY_PREFIX + randomBytes(32).toString('hex')
    const keyPrefix = rawKey.slice(0, 8)
    const keyHash = await hash(rawKey, 12)

    await db.insert(workspaceApiKeys).values({
      workspaceId: workspace.id,
      keyHash,
      keyPrefix,
    })

    return NextResponse.json({
      status: 'success',
      data: { apiKey: rawKey },
    })
  } catch (error) {
    console.error('Roll key error:', error)
    return NextResponse.json({ status: 'fail', message: 'Internal server error' }, { status: 500 })
  }
}
