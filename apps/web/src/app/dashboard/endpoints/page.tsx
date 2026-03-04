'use client'

import { useState } from 'react'
import {
  Plus,
  Copy,
  Check,
  Trash2,
  ToggleLeft,
  ToggleRight,
  X,
  Eye,
  EyeOff,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface Endpoint {
  id: string
  url: string
  events: string[]
  status: 'active' | 'disabled'
  secret: string
  lastDelivery: string
}

const EVENT_TYPES = [
  'user.created',
  'user.updated',
  'user.deleted',
  'payment.completed',
  'payment.failed',
  'payment.refunded',
  'order.created',
  'order.shipped',
  'order.delivered',
  'subscription.created',
  'subscription.cancelled',
]

const generateSecret = () =>
  'whsec_' +
  Array.from({ length: 32 }, () => Math.random().toString(36)[2]).join('')

const initialEndpoints: Endpoint[] = [
  {
    id: '1',
    url: 'https://api.acme.com/webhooks/receive',
    events: ['user.created', 'payment.completed'],
    status: 'active',
    secret: generateSecret(),
    lastDelivery: '2 min ago',
  },
  {
    id: '2',
    url: 'https://hooks.zapier.com/hooks/catch/8f9a2b',
    events: ['order.shipped', 'order.delivered'],
    status: 'active',
    secret: generateSecret(),
    lastDelivery: '15 min ago',
  },
  {
    id: '3',
    url: 'https://webhook.site/abc123-def456',
    events: ['payment.completed', 'payment.failed', 'subscription.created'],
    status: 'disabled',
    secret: generateSecret(),
    lastDelivery: '2 days ago',
  },
  {
    id: '4',
    url: 'https://n8n.self.io/webhook/xyz789',
    events: ['user.created', 'user.deleted'],
    status: 'active',
    secret: generateSecret(),
    lastDelivery: '1 hr ago',
  },
]

function StatusBadge({ status }: { status: 'active' | 'disabled' }) {
  return (
    <span
      className={cn(
        'px-2 py-0.5 rounded-full text-xs font-medium border',
        status === 'active'
          ? 'bg-green-500/10 text-green-400 border-green-500/20'
          : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
      )}
    >
      {status}
    </span>
  )
}

interface CopyButtonProps {
  text: string
}

function CopyButton({ text }: CopyButtonProps) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button
      onClick={copy}
      className="p-1 rounded text-slate-400 hover:text-slate-100 transition-colors"
      aria-label="Copy"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  )
}

interface ModalProps {
  open: boolean
  onClose: () => void
  onSave: (data: { url: string; events: string[] }) => void
  initial?: { url: string; events: string[] }
  title: string
}

function EndpointModal({ open, onClose, onSave, initial, title }: ModalProps) {
  const [url, setUrl] = useState(initial?.url ?? '')
  const [events, setEvents] = useState<string[]>(initial?.events ?? [])
  const [urlError, setUrlError] = useState('')

  const toggleEvent = (ev: string) => {
    setEvents((prev) =>
      prev.includes(ev) ? prev.filter((e) => e !== ev) : [...prev, ev]
    )
  }

  const handleSave = () => {
    try {
      new URL(url)
      setUrlError('')
    } catch {
      setUrlError('Please enter a valid URL')
      return
    }
    onSave({ url, events })
    onClose()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/70" onClick={onClose} />
      <div className="relative bg-slate-900 border border-slate-700 rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <h3 className="text-base font-semibold text-slate-100">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* URL */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Endpoint URL
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://your-app.com/webhooks"
              className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-orange-600/50 focus:border-orange-600"
            />
            {urlError && <p className="text-xs text-red-400 mt-1">{urlError}</p>}
          </div>

          {/* Event types */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Event Filters
            </label>
            <div className="space-y-2 max-h-52 overflow-y-auto">
              {EVENT_TYPES.map((ev) => (
                <label
                  key={ev}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-800/60 cursor-pointer"
                >
                  <div
                    onClick={() => toggleEvent(ev)}
                    className={cn(
                      'w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center cursor-pointer transition-colors',
                      events.includes(ev)
                        ? 'bg-orange-600 border-orange-600'
                        : 'border-slate-600 bg-slate-800'
                    )}
                  >
                    {events.includes(ev) && (
                      <Check className="w-2.5 h-2.5 text-white" />
                    )}
                  </div>
                  <span className="text-sm text-slate-300 font-mono">{ev}</span>
                </label>
              ))}
            </div>
            <p className="text-xs text-slate-500 mt-2">
              {events.length === 0 ? 'All events will be sent.' : `${events.length} event(s) selected.`}
            </p>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-800 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-400 hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Save Endpoint
          </button>
        </div>
      </div>
    </div>
  )
}

interface SecretCellProps {
  secret: string
}

function SecretCell({ secret }: SecretCellProps) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="flex items-center gap-1.5">
      <span className="font-mono text-xs text-slate-400">
        {visible ? secret : `${secret.slice(0, 14)}••••••••`}
      </span>
      <button
        onClick={() => setVisible(!visible)}
        className="text-slate-500 hover:text-slate-300 transition-colors"
        aria-label={visible ? 'Hide secret' : 'Show secret'}
      >
        {visible ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
      </button>
      <CopyButton text={secret} />
    </div>
  )
}

export default function EndpointsPage() {
  const [endpoints, setEndpoints] = useState<Endpoint[]>(initialEndpoints)
  const [createOpen, setCreateOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<Endpoint | null>(null)

  const handleCreate = (data: { url: string; events: string[] }) => {
    const newEp: Endpoint = {
      id: Date.now().toString(),
      url: data.url,
      events: data.events,
      status: 'active',
      secret: generateSecret(),
      lastDelivery: 'never',
    }
    setEndpoints((prev) => [newEp, ...prev])
  }

  const handleEdit = (data: { url: string; events: string[] }) => {
    if (!editTarget) return
    setEndpoints((prev) =>
      prev.map((ep) =>
        ep.id === editTarget.id ? { ...ep, url: data.url, events: data.events } : ep
      )
    )
    setEditTarget(null)
  }

  const toggleStatus = (id: string) => {
    setEndpoints((prev) =>
      prev.map((ep) =>
        ep.id === id
          ? { ...ep, status: ep.status === 'active' ? 'disabled' : 'active' }
          : ep
      )
    )
  }

  const deleteEndpoint = (id: string) => {
    setEndpoints((prev) => prev.filter((ep) => ep.id !== id))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Endpoints</h1>
          <p className="text-slate-400 text-sm mt-1">Manage where your webhooks are delivered.</p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Endpoint
        </button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 border-b border-slate-800">
                <th className="text-left px-6 py-3 font-medium">URL</th>
                <th className="text-left px-6 py-3 font-medium">Events</th>
                <th className="text-left px-6 py-3 font-medium">Status</th>
                <th className="text-left px-6 py-3 font-medium">Signing Secret</th>
                <th className="text-left px-6 py-3 font-medium">Last Delivery</th>
                <th className="text-right px-6 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {endpoints.map((ep) => (
                <tr
                  key={ep.id}
                  className="border-b border-slate-800/50 hover:bg-slate-800/20 transition-colors group"
                >
                  <td className="px-6 py-4">
                    <button
                      onClick={() => setEditTarget(ep)}
                      className="text-slate-200 text-xs font-mono hover:text-orange-400 transition-colors text-left"
                    >
                      {ep.url.length > 45 ? `${ep.url.slice(0, 45)}…` : ep.url}
                    </button>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1">
                      {ep.events.length === 0 ? (
                        <span className="text-xs text-slate-500">All events</span>
                      ) : (
                        ep.events.slice(0, 2).map((ev) => (
                          <span
                            key={ev}
                            className="px-1.5 py-0.5 bg-slate-800 rounded text-xs text-slate-400 font-mono"
                          >
                            {ev}
                          </span>
                        ))
                      )}
                      {ep.events.length > 2 && (
                        <span className="px-1.5 py-0.5 bg-slate-800 rounded text-xs text-slate-500">
                          +{ep.events.length - 2}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={ep.status} />
                  </td>
                  <td className="px-6 py-4">
                    <SecretCell secret={ep.secret} />
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-500">{ep.lastDelivery}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => toggleStatus(ep.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-700 transition-colors"
                        aria-label={ep.status === 'active' ? 'Disable' : 'Enable'}
                        title={ep.status === 'active' ? 'Disable' : 'Enable'}
                      >
                        {ep.status === 'active' ? (
                          <ToggleRight className="w-4 h-4 text-green-400" />
                        ) : (
                          <ToggleLeft className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        onClick={() => deleteEndpoint(ep.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                        aria-label="Delete"
                        title="Delete endpoint"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {endpoints.length === 0 && (
          <div className="text-center py-16 text-slate-500">
            <p className="text-sm">No endpoints yet.</p>
            <button
              onClick={() => setCreateOpen(true)}
              className="mt-3 text-orange-400 hover:text-orange-300 text-sm transition-colors"
            >
              Add your first endpoint →
            </button>
          </div>
        )}
      </div>

      <EndpointModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSave={handleCreate}
        title="Add Endpoint"
      />

      {editTarget && (
        <EndpointModal
          open={!!editTarget}
          onClose={() => setEditTarget(null)}
          onSave={handleEdit}
          initial={{ url: editTarget.url, events: editTarget.events }}
          title="Edit Endpoint"
        />
      )}
    </div>
  )
}
