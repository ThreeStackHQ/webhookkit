import { auth } from '@/lib/auth'
import { getDb, workspaces } from '@webhookkit/db'
import { eq } from 'drizzle-orm'

export async function getWorkspaceFromSession() {
  const session = await auth()
  if (!session?.user?.id) return null

  const db = getDb()
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.userId, session.user.id))
    .limit(1)

  return workspace ?? null
}
