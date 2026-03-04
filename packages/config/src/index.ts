export const TIERS = {
  free: { name: 'Free', monthlyDeliveries: 1_000, price: 0 },
  pro: { name: 'Pro', monthlyDeliveries: 100_000, price: 9 },
  business: { name: 'Business', monthlyDeliveries: Infinity, price: 29 },
} as const

export type TierKey = keyof typeof TIERS

export const RETRY_DELAYS = [30_000, 300_000, 1_800_000] as const

export const MAX_ATTEMPTS = 3

export const RATE_LIMIT = {
  windowMs: 60_000,
  maxRequests: 100,
} as const

export const API_KEY_PREFIX = 'wk_live_'
export const SECRET_PREFIX = 'wk_sec_'
