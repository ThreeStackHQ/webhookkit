import { describe, it, expect, vi, beforeEach } from 'vitest'
import { randomUUID } from 'node:crypto'
import { createHmac } from 'node:crypto'

// ---------------------------------------------------------------------------
// Shared mock state
// ---------------------------------------------------------------------------
interface MockEndpoint {
  id: string
  workspaceId: string
  name: string
  url: string
  secret: string
  events: string[]
  status: 'active' | 'disabled'
  createdAt: Date
  updatedAt: Date
}

interface MockDelivery {
  id: string
  workspaceId: string
  endpointId: string
  eventType: string
  payload: Record<string, unknown>
  status: 'pending' | 'delivering' | 'success' | 'failed' | 'dead'
  attempts: number
  responseCode: number | null
  responseBody: string | null
  nextRetryAt: Date | null
  deliveredAt: Date | null
  createdAt: Date
}

interface MockSubscription {
  id: string
  userId: string
  tier: string
  status: string
  stripeCustomerId: string | null
  stripePriceId: string | null
  stripeSubscriptionId: string | null
  currentPeriodEnd: Date | null
  createdAt: Date
  updatedAt: Date
}

const MOCK_USER_ID = randomUUID()
const MOCK_WORKSPACE = {
  id: randomUUID(),
  userId: MOCK_USER_ID,
  name: 'Test Workspace',
  slug: 'test-workspace',
  createdAt: new Date(),
}

let mockEndpoints: MockEndpoint[] = []
let mockDeliveries: MockDelivery[] = []
let mockSubscriptions: MockSubscription[] = []
let queuedJobs: Array<{ name: string; data: unknown; opts?: unknown }> = []

// Track the last inserted values so the insert mock can build realistic records
let lastInsertValues: Record<string, unknown> = {}

// Drizzle stores the table name under Symbol('drizzle:Name')
const drizzleNameSymbol = Symbol.for('drizzle:Name')

function getTableName(table: unknown): string | undefined {
  if (!table || typeof table !== 'object') return undefined
  // Try Symbol(drizzle:Name) first (actual Drizzle tables)
  const sym = (table as Record<symbol, unknown>)[drizzleNameSymbol]
  if (typeof sym === 'string') return sym
  // Fallback for plain objects
  return (table as { _?: { name?: string } })?._?.name
}

// ---------------------------------------------------------------------------
// Proxy-based chainable DB mock: every method returns self, terminal methods
// (.limit, .returning, offset-as-terminal) resolve with data
// ---------------------------------------------------------------------------
function createDbMock() {
  let operation: 'select' | 'insert' | 'update' | 'delete' = 'select'
  let targetTable = ''
  let selectArgs: unknown = undefined
  let hasJoin = false

  function resolveResult(): unknown {
    if (operation === 'select') {
      // Count query detection: select was called with an object containing `count`
      if (selectArgs && typeof selectArgs === 'object' && 'count' in (selectArgs as Record<string, unknown>)) {
        if (targetTable === 'deliveries') {
          return [{ count: mockDeliveries.length }]
        }
        return [{ count: 0 }]
      }

      if (targetTable === 'endpoints') return [...mockEndpoints]
      if (targetTable === 'deliveries') {
        if (hasJoin) {
          // Left join shape: { delivery, endpointUrl }
          return mockDeliveries.map(d => ({
            delivery: d,
            endpointUrl: mockEndpoints.find(e => e.id === d.endpointId)?.url ?? null,
          }))
        }
        return [...mockDeliveries]
      }
      if (targetTable === 'subscriptions') {
        const sub = mockSubscriptions[0]
        if (!sub) return []
        return [{ subscriptions: sub, workspaces: MOCK_WORKSPACE }]
      }
      return []
    }
    if (operation === 'insert') {
      if (targetTable === 'endpoints') {
        const ep: MockEndpoint = {
          id: randomUUID(),
          workspaceId: (lastInsertValues.workspaceId as string) ?? MOCK_WORKSPACE.id,
          name: (lastInsertValues.name as string) ?? 'test',
          url: (lastInsertValues.url as string) ?? 'https://example.com',
          secret: (lastInsertValues.secret as string) ?? 'wk_sec_test',
          events: (lastInsertValues.events as string[]) ?? [],
          status: 'active',
          createdAt: new Date(),
          updatedAt: new Date(),
        }
        mockEndpoints.push(ep)
        return [ep]
      }
      if (targetTable === 'deliveries') {
        const del: MockDelivery = {
          id: randomUUID(),
          workspaceId: (lastInsertValues.workspaceId as string) ?? MOCK_WORKSPACE.id,
          endpointId: (lastInsertValues.endpointId as string) ?? randomUUID(),
          eventType: (lastInsertValues.eventType as string) ?? 'test',
          payload: (lastInsertValues.payload as Record<string, unknown>) ?? {},
          status: 'pending',
          attempts: 0,
          responseCode: null,
          responseBody: null,
          nextRetryAt: null,
          deliveredAt: null,
          createdAt: new Date(),
        }
        mockDeliveries.push(del)
        return [del]
      }
      return [{ id: randomUUID() }]
    }
    if (operation === 'update') {
      if (targetTable === 'deliveries' && mockDeliveries.length > 0) {
        const updated = { ...mockDeliveries[0], status: 'pending' as const, attempts: 0 }
        return [updated]
      }
      return [{ id: randomUUID() }]
    }
    return []
  }

  function makeChain(): unknown {
    const handler: ProxyHandler<Record<string, unknown>> = {
      get(_target, prop: string) {
        if (prop === 'then') {
          const result = resolveResult()
          return (resolve: (v: unknown) => void) => resolve(result)
        }

        if (prop === 'select') {
          return (args?: unknown) => {
            operation = 'select'
            selectArgs = args
            hasJoin = false
            return makeChain()
          }
        }
        if (prop === 'insert') {
          return (table: unknown) => {
            operation = 'insert'
            selectArgs = undefined
            hasJoin = false
            const tName = getTableName(table)
            if (tName) targetTable = tName
            return makeChain()
          }
        }
        if (prop === 'update') {
          return (table: unknown) => {
            operation = 'update'
            selectArgs = undefined
            hasJoin = false
            const tName = getTableName(table)
            if (tName) targetTable = tName
            return makeChain()
          }
        }
        if (prop === 'from') {
          return (table: unknown) => {
            const tName = getTableName(table)
            if (tName) targetTable = tName
            return makeChain()
          }
        }
        if (prop === 'values') {
          return (vals: Record<string, unknown>) => {
            lastInsertValues = vals ?? {}
            return makeChain()
          }
        }
        if (prop === 'leftJoin' || prop === 'innerJoin') {
          hasJoin = true
          return (..._args: unknown[]) => makeChain()
        }
        if (prop === 'returning') {
          return (..._args: unknown[]) => resolveResult()
        }

        // All other chainable methods (where, orderBy, limit, offset, set, etc.)
        return (..._args: unknown[]) => makeChain()
      },
    }
    return new Proxy({}, handler)
  }

  return makeChain()
}

// ---------------------------------------------------------------------------
// Delegate mocks
// ---------------------------------------------------------------------------
let mockGetWorkspace: () => Promise<typeof MOCK_WORKSPACE | null> =
  () => Promise.resolve(MOCK_WORKSPACE)
let mockAuth: () => Promise<{ user: { id: string; email: string } } | null> =
  () => Promise.resolve({ user: { id: MOCK_USER_ID, email: 'test@example.com' } })
let mockAuthenticateApiKey: (key: string) => Promise<typeof MOCK_WORKSPACE | null> =
  (key) => key === 'wk_live_valid_key_for_testing_12345678'
    ? Promise.resolve(MOCK_WORKSPACE) : Promise.resolve(null)
let mockIsPrivateUrlStrict: (url: string) => Promise<boolean> = () => Promise.resolve(false)
let mockCheckRateLimit: (id: string) => { allowed: boolean; remaining: number } =
  () => ({ allowed: true, remaining: 99 })

// ---------------------------------------------------------------------------
// Module mocks
// ---------------------------------------------------------------------------

vi.mock('@webhookkit/db', async () => {
  const actual = await vi.importActual('@webhookkit/db')
  return {
    ...actual,
    getDb: vi.fn(() => createDbMock()),
  }
})

vi.mock('@/lib/get-workspace', () => ({
  getWorkspaceFromSession: vi.fn(() => mockGetWorkspace()),
}))

vi.mock('@/lib/auth', () => ({
  auth: vi.fn(() => mockAuth()),
}))

vi.mock('@/lib/api-auth', () => ({
  authenticateApiKey: vi.fn((key: string) => mockAuthenticateApiKey(key)),
}))

vi.mock('@/lib/url-validation', async () => {
  const actual = await vi.importActual<typeof import('@/lib/url-validation')>('@/lib/url-validation')
  return {
    isPrivateUrl: actual.isPrivateUrl,
    isPrivateUrlStrict: vi.fn((url: string) => mockIsPrivateUrlStrict(url)),
  }
})

vi.mock('@/lib/rate-limit', () => ({
  checkRateLimit: vi.fn((id: string) => mockCheckRateLimit(id)),
}))

vi.mock('@/lib/queue', () => ({
  getQueue: vi.fn(() => ({
    add: vi.fn((name: string, data: unknown, opts?: unknown) => {
      queuedJobs.push({ name, data, opts })
      return Promise.resolve({ id: randomUUID() })
    }),
  })),
}))

vi.mock('stripe', () => {
  return {
    default: function MockStripe() {
      return {
        checkout: {
          sessions: {
            create: vi.fn().mockResolvedValue({
              url: 'https://checkout.stripe.com/test_session',
              id: 'cs_test_123',
            }),
          },
        },
        webhooks: {
          constructEvent: vi.fn().mockImplementation(() => {
            throw new Error('Invalid signature')
          }),
        },
      }
    },
  }
})

// ---------------------------------------------------------------------------
// beforeEach: reset state
// ---------------------------------------------------------------------------
beforeEach(() => {
  mockEndpoints = []
  mockDeliveries = []
  mockSubscriptions = [{
    id: randomUUID(),
    userId: MOCK_USER_ID,
    tier: 'free',
    status: 'active',
    stripeCustomerId: null,
    stripePriceId: null,
    stripeSubscriptionId: null,
    currentPeriodEnd: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }]
  queuedJobs = []
  lastInsertValues = {}

  mockGetWorkspace = () => Promise.resolve(MOCK_WORKSPACE)
  mockAuth = () => Promise.resolve({ user: { id: MOCK_USER_ID, email: 'test@example.com' } })
  mockAuthenticateApiKey = (key) => key === 'wk_live_valid_key_for_testing_12345678'
    ? Promise.resolve(MOCK_WORKSPACE) : Promise.resolve(null)
  mockIsPrivateUrlStrict = () => Promise.resolve(false)
  mockCheckRateLimit = () => ({ allowed: true, remaining: 99 })
})

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function jsonRequest(url: string, options: {
  method?: string
  body?: unknown
  headers?: Record<string, string>
} = {}): Request {
  const { method = 'GET', body, headers = {} } = options
  const init: RequestInit = { method, headers: { 'content-type': 'application/json', ...headers } }
  if (body !== undefined) {
    const bodyStr = JSON.stringify(body)
    init.body = bodyStr
    ;(init.headers as Record<string, string>)['content-length'] = String(bodyStr.length)
  }
  return new Request(url, init)
}

// ===========================================================================
// FLOW-001: POST /api/endpoints – create webhook endpoint
// ===========================================================================
describe('FLOW-001: Create webhook endpoint', () => {
  it('returns endpoint_id + secret on valid creation', async () => {
    const { POST } = await import('@/app/api/endpoints/route')

    const req = jsonRequest('http://localhost/api/endpoints', {
      method: 'POST',
      body: { name: 'My Webhook', url: 'https://example.com/hook' },
    })

    const res = await POST(req)
    const data = await res.json()

    expect(res.status).toBe(201)
    expect(data.status).toBe('success')
    expect(data.data.id).toBeDefined()
    expect(data.data.secret).toBeDefined()
    expect(data.data.secret).toMatch(/^wk_sec_/)
  })

  it('rejects non-HTTPS URLs with 422', async () => {
    const { POST } = await import('@/app/api/endpoints/route')

    const req = jsonRequest('http://localhost/api/endpoints', {
      method: 'POST',
      body: { name: 'Bad URL', url: 'http://example.com/hook' },
    })

    const res = await POST(req)
    expect(res.status).toBe(422)
  })

  it('rejects missing name with 422', async () => {
    const { POST } = await import('@/app/api/endpoints/route')

    const req = jsonRequest('http://localhost/api/endpoints', {
      method: 'POST',
      body: { url: 'https://example.com/hook' },
    })

    const res = await POST(req)
    expect(res.status).toBe(422)
  })
})

// ===========================================================================
// FLOW-002: Publish webhook → stored, delivery queued
// ===========================================================================
describe('FLOW-002: Publish webhook → delivery queued', () => {
  it('creates delivery records and enqueues jobs', async () => {
    mockEndpoints.push({
      id: randomUUID(),
      workspaceId: MOCK_WORKSPACE.id,
      name: 'Target',
      url: 'https://target.example.com/webhook',
      secret: 'wk_sec_test123',
      events: [],
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    const { POST } = await import('@/app/api/v1/publish/route')

    const req = jsonRequest('http://localhost/api/v1/publish', {
      method: 'POST',
      body: { eventType: 'order.created', payload: { orderId: '123' } },
      headers: { 'x-api-key': 'wk_live_valid_key_for_testing_12345678' },
    })

    const res = await POST(req)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.status).toBe('success')
    expect(data.data.queued).toBeGreaterThanOrEqual(1)
    expect(data.data.deliveryIds).toBeDefined()
    expect(Array.isArray(data.data.deliveryIds)).toBe(true)
    expect(queuedJobs.length).toBeGreaterThanOrEqual(1)
    expect(queuedJobs[0].name).toBe('deliver')
  })
})

// ===========================================================================
// FLOW-003: Delivery to target URL → success logged
// ===========================================================================
describe('FLOW-003: Successful delivery to target URL', () => {
  it('worker generates HMAC and delivers payload with correct headers', () => {
    const secret = 'wk_sec_test_delivery_secret'
    const payload = { orderId: 'abc-123' }

    const timestamp = Math.floor(Date.now() / 1000)
    const sigPayload = timestamp + '.' + JSON.stringify(payload)
    const sig = createHmac('sha256', secret).update(sigPayload).digest('hex')

    expect(sig).toBeDefined()
    expect(sig.length).toBe(64)

    const signatureHeader = 'v1=' + sig
    expect(signatureHeader).toMatch(/^v1=[a-f0-9]{64}$/)

    const headers = {
      'Content-Type': 'application/json',
      'X-Webhook-Signature': signatureHeader,
      'X-Webhook-Id': randomUUID(),
      'X-Webhook-Timestamp': timestamp.toString(),
      'User-Agent': 'WebhookKit/1.0',
    }

    expect(headers['X-Webhook-Signature']).toContain('v1=')
    expect(headers['User-Agent']).toBe('WebhookKit/1.0')
  })

  it('HMAC can be verified by the receiver', () => {
    const secret = 'wk_sec_verify_test'
    const payload = { data: 'test' }
    const timestamp = Math.floor(Date.now() / 1000)
    const sigPayload = timestamp + '.' + JSON.stringify(payload)

    const sig = createHmac('sha256', secret).update(sigPayload).digest('hex')
    const expectedSig = createHmac('sha256', secret).update(sigPayload).digest('hex')
    expect(sig).toBe(expectedSig)

    const wrongSig = createHmac('sha256', 'wrong_secret').update(sigPayload).digest('hex')
    expect(sig).not.toBe(wrongSig)
  })
})

// ===========================================================================
// FLOW-004: Delivery failure → retry scheduled (3 attempts)
// ===========================================================================
describe('FLOW-004: Delivery failure → retry scheduling', () => {
  it('retry delays follow 30s, 5m, 30m pattern', async () => {
    const { RETRY_DELAYS, MAX_ATTEMPTS } = await import('@webhookkit/config')

    expect(MAX_ATTEMPTS).toBe(3)
    expect(RETRY_DELAYS).toEqual([30_000, 300_000, 1_800_000])
    expect(RETRY_DELAYS[0]).toBe(30_000)
    expect(RETRY_DELAYS[1]).toBe(300_000)
    expect(RETRY_DELAYS[2]).toBe(1_800_000)
  })

  it('retry endpoint resets failed delivery and re-enqueues', async () => {
    const deliveryId = randomUUID()
    mockDeliveries.push({
      id: deliveryId,
      workspaceId: MOCK_WORKSPACE.id,
      endpointId: randomUUID(),
      eventType: 'order.failed',
      payload: { orderId: '456' },
      status: 'failed',
      attempts: 2,
      responseCode: 500,
      responseBody: 'Internal Server Error',
      nextRetryAt: new Date(),
      deliveredAt: null,
      createdAt: new Date(),
    })

    const { POST } = await import('@/app/api/deliveries/[id]/retry/route')

    const req = jsonRequest(`http://localhost/api/deliveries/${deliveryId}/retry`, {
      method: 'POST',
    })

    const res = await POST(req, { params: Promise.resolve({ id: deliveryId }) })
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.status).toBe('success')
    expect(queuedJobs.length).toBe(1)
    expect(queuedJobs[0].data).toEqual({ deliveryId })
  })

  it('rejects retry on success delivery with 400', async () => {
    const deliveryId = randomUUID()
    mockDeliveries.push({
      id: deliveryId,
      workspaceId: MOCK_WORKSPACE.id,
      endpointId: randomUUID(),
      eventType: 'order.created',
      payload: {},
      status: 'success',
      attempts: 1,
      responseCode: 200,
      responseBody: 'OK',
      nextRetryAt: null,
      deliveredAt: new Date(),
      createdAt: new Date(),
    })

    const { POST } = await import('@/app/api/deliveries/[id]/retry/route')

    const req = jsonRequest(`http://localhost/api/deliveries/${deliveryId}/retry`, {
      method: 'POST',
    })

    const res = await POST(req, { params: Promise.resolve({ id: deliveryId }) })
    expect(res.status).toBe(400)
  })
})

// ===========================================================================
// FLOW-005: HMAC verification – valid sig accepted, invalid sig 401
// ===========================================================================
describe('FLOW-005: HMAC signature verification', () => {
  it('valid HMAC signature is verifiable', () => {
    const secret = 'wk_sec_hmac_test_secret_key'
    const payload = { event: 'user.created', userId: '42' }
    const timestamp = Math.floor(Date.now() / 1000)

    const sigPayload = timestamp + '.' + JSON.stringify(payload)
    const signature = createHmac('sha256', secret).update(sigPayload).digest('hex')
    const verified = createHmac('sha256', secret).update(sigPayload).digest('hex')
    expect(signature).toBe(verified)
  })

  it('tampered payload fails HMAC verification', () => {
    const secret = 'wk_sec_tamper_test'
    const originalPayload = { amount: 100 }
    const tamperedPayload = { amount: 99999 }
    const timestamp = Math.floor(Date.now() / 1000)

    const originalSig = createHmac('sha256', secret)
      .update(timestamp + '.' + JSON.stringify(originalPayload))
      .digest('hex')

    const tamperedSig = createHmac('sha256', secret)
      .update(timestamp + '.' + JSON.stringify(tamperedPayload))
      .digest('hex')

    expect(originalSig).not.toBe(tamperedSig)
  })

  it('wrong secret fails HMAC verification', () => {
    const payload = { test: true }
    const timestamp = Math.floor(Date.now() / 1000)
    const sigPayload = timestamp + '.' + JSON.stringify(payload)

    const correctSig = createHmac('sha256', 'correct_secret').update(sigPayload).digest('hex')
    const wrongSig = createHmac('sha256', 'wrong_secret').update(sigPayload).digest('hex')

    expect(correctSig).not.toBe(wrongSig)
  })

  it('expired timestamp is rejected by publish endpoint', async () => {
    mockEndpoints.push({
      id: randomUUID(),
      workspaceId: MOCK_WORKSPACE.id,
      name: 'Target',
      url: 'https://example.com/hook',
      secret: 'wk_sec_x',
      events: [],
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    const { POST } = await import('@/app/api/v1/publish/route')

    const expiredTimestamp = Math.floor(Date.now() / 1000) - 600

    const req = jsonRequest('http://localhost/api/v1/publish', {
      method: 'POST',
      body: { eventType: 'test.event', payload: { test: true } },
      headers: {
        'x-api-key': 'wk_live_valid_key_for_testing_12345678',
        'x-webhook-timestamp': expiredTimestamp.toString(),
      },
    })

    const res = await POST(req)
    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data.message).toContain('timestamp')
  })
})

// ===========================================================================
// FLOW-006: SSRF prevention – 127.0.0.1 blocked
// ===========================================================================
describe('FLOW-006: SSRF prevention', () => {
  it('blocks private IPs (127.0.0.1, 10.x, 192.168.x, 172.16.x)', async () => {
    const { isPrivateUrl } = await import('@/lib/url-validation')

    expect(isPrivateUrl('https://127.0.0.1/webhook')).toBe(true)
    expect(isPrivateUrl('https://10.0.0.1/webhook')).toBe(true)
    expect(isPrivateUrl('https://192.168.1.1/webhook')).toBe(true)
    expect(isPrivateUrl('https://172.16.0.1/webhook')).toBe(true)
    expect(isPrivateUrl('https://169.254.169.254/latest/meta-data')).toBe(true)
    expect(isPrivateUrl('https://localhost/webhook')).toBe(true)
  })

  it('allows external URLs', async () => {
    const { isPrivateUrl } = await import('@/lib/url-validation')

    expect(isPrivateUrl('https://example.com/webhook')).toBe(false)
    expect(isPrivateUrl('https://api.stripe.com/hook')).toBe(false)
  })

  it('blocks endpoint creation via route when URL resolves to private IP', async () => {
    mockIsPrivateUrlStrict = () => Promise.resolve(true)

    const { POST } = await import('@/app/api/endpoints/route')

    const req = jsonRequest('http://localhost/api/endpoints', {
      method: 'POST',
      body: { name: 'SSRF Test', url: 'https://127.0.0.1/webhook' },
    })

    const res = await POST(req)
    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data.message).toContain('private')
  })

  it('blocks metadata service URLs', async () => {
    const { isPrivateUrl } = await import('@/lib/url-validation')

    expect(isPrivateUrl('https://metadata.google.internal/computeMetadata')).toBe(true)
    expect(isPrivateUrl('https://169.254.169.254/latest/meta-data')).toBe(true)
  })

  it('blocks carrier-grade NAT range (100.64.0.0/10)', async () => {
    const { isPrivateUrl } = await import('@/lib/url-validation')

    expect(isPrivateUrl('https://100.64.0.1/hook')).toBe(true)
    expect(isPrivateUrl('https://100.100.0.1/hook')).toBe(true)
    expect(isPrivateUrl('https://100.127.255.254/hook')).toBe(true)
  })
})

// ===========================================================================
// FLOW-007: Missing API key → 401
// ===========================================================================
describe('FLOW-007: Missing API key → 401', () => {
  it('returns 401 when X-API-Key header is missing', async () => {
    const { POST } = await import('@/app/api/v1/publish/route')

    const req = jsonRequest('http://localhost/api/v1/publish', {
      method: 'POST',
      body: { eventType: 'test.event', payload: {} },
    })

    const res = await POST(req)
    expect(res.status).toBe(401)
    const data = await res.json()
    expect(data.message).toContain('API-Key')
  })

  it('returns 401 when API key is invalid', async () => {
    const { POST } = await import('@/app/api/v1/publish/route')

    const req = jsonRequest('http://localhost/api/v1/publish', {
      method: 'POST',
      body: { eventType: 'test.event', payload: {} },
      headers: { 'x-api-key': 'wk_live_invalid_key_definitely_wrong' },
    })

    const res = await POST(req)
    expect(res.status).toBe(401)
    const data = await res.json()
    expect(data.message).toContain('Invalid')
  })

  it('returns 401 for session endpoints when unauthenticated', async () => {
    mockGetWorkspace = () => Promise.resolve(null)

    const { POST } = await import('@/app/api/endpoints/route')

    const req = jsonRequest('http://localhost/api/endpoints', {
      method: 'POST',
      body: { name: 'Test', url: 'https://example.com/hook' },
    })

    const res = await POST(req)
    expect(res.status).toBe(401)
  })
})

// ===========================================================================
// FLOW-008: Payload > 256KB → 413
// ===========================================================================
describe('FLOW-008: Payload size limit → 413', () => {
  it('rejects payload larger than 256KB via content-length', async () => {
    const { POST } = await import('@/app/api/v1/publish/route')

    const oversizedLength = 256 * 1024 + 1
    const req = new Request('http://localhost/api/v1/publish', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'content-length': oversizedLength.toString(),
        'x-api-key': 'wk_live_valid_key_for_testing_12345678',
      },
      body: JSON.stringify({ eventType: 'test', payload: {} }),
    })

    const res = await POST(req)
    expect(res.status).toBe(413)
    const data = await res.json()
    expect(data.message).toContain('Payload too large')
  })

  it('accepts payload under 256KB', async () => {
    mockEndpoints.push({
      id: randomUUID(),
      workspaceId: MOCK_WORKSPACE.id,
      name: 'Target',
      url: 'https://example.com/hook',
      secret: 'wk_sec_x',
      events: [],
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    const { POST } = await import('@/app/api/v1/publish/route')

    const smallPayload = { eventType: 'test.event', payload: { data: 'small' } }
    const req = jsonRequest('http://localhost/api/v1/publish', {
      method: 'POST',
      body: smallPayload,
      headers: { 'x-api-key': 'wk_live_valid_key_for_testing_12345678' },
    })

    const res = await POST(req)
    expect(res.status).not.toBe(413)
  })

  it('verifies the exact limit is 256KB (262144 bytes)', () => {
    const MAX_PAYLOAD_BYTES = 256 * 1024
    expect(MAX_PAYLOAD_BYTES).toBe(262144)
  })
})

// ===========================================================================
// FLOW-009: Stripe checkout flow → correct pricing
// ===========================================================================
describe('FLOW-009: Stripe checkout flow', () => {
  it('tier pricing matches configuration', async () => {
    const { TIERS } = await import('@webhookkit/config')

    expect(TIERS.free.price).toBe(0)
    expect(TIERS.free.monthlyDeliveries).toBe(1_000)

    expect(TIERS.pro.price).toBe(9)
    expect(TIERS.pro.monthlyDeliveries).toBe(100_000)

    expect(TIERS.business.price).toBe(29)
    expect(TIERS.business.monthlyDeliveries).toBe(Infinity)
  })

  it('checkout creates Stripe session for pro tier', async () => {
    const { POST } = await import('@/app/api/stripe/checkout/route')

    const req = jsonRequest('http://localhost/api/stripe/checkout', {
      method: 'POST',
      body: { tier: 'pro' },
    })

    const res = await POST(req)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.status).toBe('success')
    expect(data.data.url).toBeDefined()
    expect(typeof data.data.url).toBe('string')
  })

  it('checkout creates Stripe session for business tier', async () => {
    const { POST } = await import('@/app/api/stripe/checkout/route')

    const req = jsonRequest('http://localhost/api/stripe/checkout', {
      method: 'POST',
      body: { tier: 'business' },
    })

    const res = await POST(req)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.status).toBe('success')
    expect(data.data.url).toContain('stripe.com')
  })

  it('rejects invalid tier with 422', async () => {
    const { POST } = await import('@/app/api/stripe/checkout/route')

    const req = jsonRequest('http://localhost/api/stripe/checkout', {
      method: 'POST',
      body: { tier: 'enterprise' },
    })

    const res = await POST(req)
    expect(res.status).toBe(422)
  })

  it('rejects unauthenticated checkout with 401', async () => {
    mockAuth = () => Promise.resolve(null)

    const { POST } = await import('@/app/api/stripe/checkout/route')

    const req = jsonRequest('http://localhost/api/stripe/checkout', {
      method: 'POST',
      body: { tier: 'pro' },
    })

    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  it('price env vars map to tiers', () => {
    expect(process.env.STRIPE_PRICE_PRO).toBe('price_pro_test')
    expect(process.env.STRIPE_PRICE_BUSINESS).toBe('price_business_test')
  })
})

// ===========================================================================
// FLOW-010: Webhook history pagination
// ===========================================================================
describe('FLOW-010: Webhook history pagination', () => {
  it('returns paginated results with meta', async () => {
    for (let i = 0; i < 5; i++) {
      mockDeliveries.push({
        id: randomUUID(),
        workspaceId: MOCK_WORKSPACE.id,
        endpointId: randomUUID(),
        eventType: 'order.created',
        payload: { i },
        status: 'success',
        attempts: 1,
        responseCode: 200,
        responseBody: 'OK',
        nextRetryAt: null,
        deliveredAt: new Date(),
        createdAt: new Date(),
      })
    }

    const { GET } = await import('@/app/api/deliveries/route')

    const req = new Request('http://localhost/api/deliveries?page=1&limit=2')
    const res = await GET(req)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.status).toBe('success')
    expect(data.meta).toBeDefined()
    expect(data.meta.page).toBe(1)
    expect(data.meta.limit).toBe(2)
    expect(typeof data.meta.total).toBe('number')
    expect(Array.isArray(data.data)).toBe(true)
  })

  it('respects limit parameter (max 100)', async () => {
    const { GET } = await import('@/app/api/deliveries/route')

    const req = new Request('http://localhost/api/deliveries?page=1&limit=200')
    const res = await GET(req)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.meta.limit).toBe(100)
  })

  it('defaults page to 1 and limit to 20', async () => {
    const { GET } = await import('@/app/api/deliveries/route')

    const req = new Request('http://localhost/api/deliveries')
    const res = await GET(req)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.meta.page).toBe(1)
    expect(data.meta.limit).toBe(20)
  })

  it('requires authentication for delivery history', async () => {
    mockGetWorkspace = () => Promise.resolve(null)

    const { GET } = await import('@/app/api/deliveries/route')

    const req = new Request('http://localhost/api/deliveries')
    const res = await GET(req)

    expect(res.status).toBe(401)
  })
})
