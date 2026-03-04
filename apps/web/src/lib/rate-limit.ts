const windowMs = 60_000
const maxRequests = 100

const store = new Map<string, { count: number; resetAt: number }>()

export function checkRateLimit(workspaceId: string): { allowed: boolean; remaining: number } {
  const now = Date.now()
  const entry = store.get(workspaceId)

  if (!entry || now > entry.resetAt) {
    store.set(workspaceId, { count: 1, resetAt: now + windowMs })
    return { allowed: true, remaining: maxRequests - 1 }
  }

  entry.count++
  if (entry.count > maxRequests) {
    return { allowed: false, remaining: 0 }
  }

  return { allowed: true, remaining: maxRequests - entry.count }
}
