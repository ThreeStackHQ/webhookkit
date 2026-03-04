'use client'

import { useState } from 'react'
import { ChevronDown, ChevronRight, RotateCcw, Check, Filter } from 'lucide-react'
import { cn } from '@/lib/utils'

type DeliveryStatus = 'pending' | 'success' | 'failed' | 'dead'

interface Delivery {
  id: string
  event: string
  endpoint: string
  status: DeliveryStatus
  attempts: number
  maxAttempts: number
  responseCode: number | null
  timestamp: string
  requestHeaders: Record<string, string>
  requestBody: string
  responseBody: string
}

const mockDeliveries: Delivery[] = [
  {
    id: '1',
    event: 'user.created',
    endpoint: 'https://api.acme.com/webhooks/receive',
    status: 'success',
    attempts: 1,
    maxAttempts: 3,
    responseCode: 200,
    timestamp: '2026-03-04 15:41:02',
    requestHeaders: {
      'Content-Type': 'application/json',
      'X-WebhookKit-Signature': 'sha256=a1b2c3d4e5f6...',
      'X-WebhookKit-Id': 'wh_01HXYZ123ABC',
      'X-WebhookKit-Timestamp': '1741103062',
    },
    requestBody: JSON.stringify({ event: 'user.created', data: { id: 'usr_01', email: 'bob@acme.com', name: 'Bob Smith' }, timestamp: '2026-03-04T15:41:02Z' }, null, 2),
    responseBody: '{"ok":true}',
  },
  {
    id: '2',
    event: 'payment.completed',
    endpoint: 'https://hooks.zapier.com/hooks/catch/8f9a2b',
    status: 'success',
    attempts: 1,
    maxAttempts: 3,
    responseCode: 200,
    timestamp: '2026-03-04 15:38:17',
    requestHeaders: {
      'Content-Type': 'application/json',
      'X-WebhookKit-Signature': 'sha256=b2c3d4e5f6a1...',
      'X-WebhookKit-Id': 'wh_01HYZA124DEF',
    },
    requestBody: JSON.stringify({ event: 'payment.completed', data: { amount: 9900, currency: 'usd', customer: 'cus_01' } }, null, 2),
    responseBody: '{"status":"accepted"}',
  },
  {
    id: '3',
    event: 'order.shipped',
    endpoint: 'https://webhook.site/abc123-def456',
    status: 'failed',
    attempts: 2,
    maxAttempts: 3,
    responseCode: 503,
    timestamp: '2026-03-04 15:29:45',
    requestHeaders: {
      'Content-Type': 'application/json',
      'X-WebhookKit-Signature': 'sha256=c3d4e5f6a1b2...',
    },
    requestBody: JSON.stringify({ event: 'order.shipped', data: { orderId: 'ord_42', trackingCode: '1Z9999W99999999999' } }, null, 2),
    responseBody: '{"error":"Service Unavailable"}',
  },
  {
    id: '4',
    event: 'subscription.cancelled',
    endpoint: 'https://n8n.self.io/webhook/xyz789',
    status: 'dead',
    attempts: 3,
    maxAttempts: 3,
    responseCode: 500,
    timestamp: '2026-03-04 14:55:12',
    requestHeaders: {
      'Content-Type': 'application/json',
      'X-WebhookKit-Signature': 'sha256=d4e5f6a1b2c3...',
    },
    requestBody: JSON.stringify({ event: 'subscription.cancelled', data: { subscriptionId: 'sub_99', reason: 'user_cancelled' } }, null, 2),
    responseBody: '{"message":"Internal Server Error"}',
  },
  {
    id: '5',
    event: 'user.updated',
    endpoint: 'https://api.acme.com/webhooks/receive',
    status: 'pending',
    attempts: 1,
    maxAttempts: 3,
    responseCode: null,
    timestamp: '2026-03-04 15:44:58',
    requestHeaders: {
      'Content-Type': 'application/json',
      'X-WebhookKit-Signature': 'sha256=e5f6a1b2c3d4...',
    },
    requestBody: JSON.stringify({ event: 'user.updated', data: { id: 'usr_01', name: 'Bob T. Smith' } }, null, 2),
    responseBody: '',
  },
  {
    id: '6',
    event: 'payment.failed',
    endpoint: 'https://slack.com/services/T01/B02/xyz',
    status: 'failed',
    attempts: 2,
    maxAttempts: 3,
    responseCode: 404,
    timestamp: '2026-03-04 13:20:33',
    requestHeaders: {
      'Content-Type': 'application/json',
      'X-WebhookKit-Signature': 'sha256=f6a1b2c3d4e5...',
    },
    requestBody: JSON.stringify({ event: 'payment.failed', data: { amount: 4900, error: 'card_declined' } }, null, 2),
    responseBody: 'no_text',
  },
]

const ENDPOINTS = [...new Set(mockDeliveries.map((d) => d.endpoint))]
const STATUS_OPTIONS: Array<DeliveryStatus | 'all'> = ['all', 'pending', 'success', 'failed', 'dead']

function StatusBadge({ status }: { status: DeliveryStatus }) {
  const map: Record<DeliveryStatus, string> = {
    success: 'bg-green-500/10 text-green-400 border-green-500/20',
    failed: 'bg-red-500/10 text-red-400 border-red-500/20',
    pending: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    dead: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
  }
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${map[status]}`}>
      {status}
    </span>
  )
}

interface ReplayButtonProps {
  id: string
}

function ReplayButton({ id }: ReplayButtonProps) {
  const [state, setState] = useState<'idle' | 'loading' | 'done'>('idle')

  const replay = async () => {
    setState('loading')
    await new Promise((r) => setTimeout(r, 1200))
    setState('done')
    setTimeout(() => setState('idle'), 3000)
  }

  return (
    <button
      onClick={(e) => { e.stopPropagation(); void replay() }}
      disabled={state === 'loading'}
      className={cn(
        'flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors',
        state === 'done'
          ? 'bg-green-500/10 text-green-400 border border-green-500/20'
          : 'bg-orange-600/10 text-orange-400 border border-orange-600/20 hover:bg-orange-600/20'
      )}
      aria-label={`Replay delivery ${id}`}
    >
      {state === 'done' ? (
        <><Check className="w-3 h-3" />Queued</>
      ) : (
        <><RotateCcw className={cn('w-3 h-3', state === 'loading' && 'animate-spin')} />Replay</>
      )}
    </button>
  )
}

interface ExpandedRowProps {
  delivery: Delivery
}

function ExpandedRow({ delivery }: ExpandedRowProps) {
  return (
    <tr>
      <td colSpan={7} className="bg-slate-900/50 border-b border-slate-800">
        <div className="px-6 py-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Request Headers</p>
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 font-mono text-xs text-slate-400 space-y-1">
              {Object.entries(delivery.requestHeaders).map(([k, v]) => (
                <div key={k}>
                  <span className="text-slate-300">{k}:</span>{' '}
                  <span className="text-slate-500 break-all">{v}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Request Body</p>
            <pre className="bg-slate-900 border border-slate-800 rounded-lg p-3 font-mono text-xs text-slate-400 overflow-x-auto whitespace-pre-wrap break-all">
              {delivery.requestBody}
            </pre>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Response Body</p>
            <pre className="bg-slate-900 border border-slate-800 rounded-lg p-3 font-mono text-xs text-slate-400 overflow-x-auto whitespace-pre-wrap break-all">
              {delivery.responseBody || '(no response)'}
            </pre>
          </div>
        </div>
      </td>
    </tr>
  )
}

export default function DeliveriesPage() {
  const [statusFilter, setStatusFilter] = useState<DeliveryStatus | 'all'>('all')
  const [endpointFilter, setEndpointFilter] = useState<string>('all')
  const [dateFilter, setDateFilter] = useState<string>('')
  const [expanded, setExpanded] = useState<string | null>(null)

  const filtered = mockDeliveries.filter((d) => {
    if (statusFilter !== 'all' && d.status !== statusFilter) return false
    if (endpointFilter !== 'all' && d.endpoint !== endpointFilter) return false
    return true
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Delivery Log</h1>
        <p className="text-slate-400 text-sm mt-1">Track every webhook event delivery attempt.</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 text-slate-400">
          <Filter className="w-4 h-4" />
          <span className="text-xs font-medium uppercase tracking-wider">Filters</span>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as DeliveryStatus | 'all')}
          className="px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-600/50"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s === 'all' ? 'All statuses' : s}</option>
          ))}
        </select>
        <select
          value={endpointFilter}
          onChange={(e) => setEndpointFilter(e.target.value)}
          className="px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-600/50 max-w-60 truncate"
        >
          <option value="all">All endpoints</option>
          {ENDPOINTS.map((ep) => (
            <option key={ep} value={ep}>{ep.length > 40 ? `${ep.slice(0, 40)}…` : ep}</option>
          ))}
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-600/50"
        />
      </div>

      {/* Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 border-b border-slate-800">
                <th className="w-8 px-3 py-3" />
                <th className="text-left px-4 py-3 font-medium">Event</th>
                <th className="text-left px-4 py-3 font-medium">Endpoint</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-left px-4 py-3 font-medium">Attempts</th>
                <th className="text-left px-4 py-3 font-medium">Code</th>
                <th className="text-left px-4 py-3 font-medium">Timestamp</th>
                <th className="text-left px-4 py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => (
                <>
                  <tr
                    key={d.id}
                    onClick={() => setExpanded(expanded === d.id ? null : d.id)}
                    className="border-b border-slate-800/50 hover:bg-slate-800/20 transition-colors cursor-pointer"
                  >
                    <td className="px-3 py-3 text-slate-500">
                      {expanded === d.id ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-300">{d.event}</td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {d.endpoint.length > 38 ? `${d.endpoint.slice(0, 38)}…` : d.endpoint}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {d.attempts}/{d.maxAttempts}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {d.responseCode ? (
                        <span
                          className={cn(
                            'font-mono',
                            d.responseCode < 300
                              ? 'text-green-400'
                              : d.responseCode < 500
                              ? 'text-yellow-400'
                              : 'text-red-400'
                          )}
                        >
                          {d.responseCode}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{d.timestamp}</td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      {(d.status === 'failed' || d.status === 'dead') && (
                        <ReplayButton id={d.id} />
                      )}
                    </td>
                  </tr>
                  {expanded === d.id && <ExpandedRow key={`exp-${d.id}`} delivery={d} />}
                </>
              ))}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-16 text-slate-500">
            <p className="text-sm">No deliveries match your filters.</p>
          </div>
        )}
      </div>
    </div>
  )
}
