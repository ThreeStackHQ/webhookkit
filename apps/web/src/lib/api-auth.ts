import { compare } from 'bcryptjs'
import { getDb, workspaceApiKeys, workspaces } from '@webhookkit/db'
import { eq } from 'drizzle-orm'

export async function authenticateApiKey(apiKey: string) {
  const prefix = apiKey.slice(0, 8)
  const db = getDb()

  const keys = await db
    .select()
    .from(workspaceApiKeys)
    .where(eq(workspaceApiKeys.keyPrefix, prefix))

  for (const key of keys) {
    const isValid = await compare(apiKey, key.keyHash)
    if (isValid) {
      const [workspace] = await db
        .select()
        .from(workspaces)
        .where(eq(workspaces.id, key.workspaceId))
        .limit(1)

      return workspace ?? null
    }
  }

  return null
}
