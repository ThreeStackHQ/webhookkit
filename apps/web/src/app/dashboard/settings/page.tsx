'use client'

import { useState } from 'react'
import { Copy, Check, RefreshCw, Plus, X, AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'

const INITIAL_API_KEY = 'wk_live_sk_7f9a2b4c8d1e3f5g6h2i9j4k7l'

const INITIAL_EVENTS = [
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

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button
      onClick={copy}
      className={cn(
        'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
        copied
          ? 'bg-green-500/10 text-green-400 border border-green-500/20'
          : 'bg-slate-700 text-slate-300 hover:bg-slate-600 hover:text-white border border-slate-600'
      )}
      aria-label="Copy"
    >
      {copied ? <><Check className="w-3.5 h-3.5" />Copied</> : <><Copy className="w-3.5 h-3.5" />Copy</>}
    </button>
  )
}

export default function SettingsPage() {
  const [workspaceName, setWorkspaceName] = useState('Acme Inc')
  const [savedName, setSavedName] = useState('Acme Inc')
  const [apiKey, setApiKey] = useState(INITIAL_API_KEY)
  const [regenerating, setRegenerating] = useState(false)
  const [events, setEvents] = useState<string[]>(INITIAL_EVENTS)
  const [newEvent, setNewEvent] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState(false)
  const [savingName, setSavingName] = useState(false)
  const [nameSaved, setNameSaved] = useState(false)

  const saveName = async () => {
    setSavingName(true)
    await new Promise((r) => setTimeout(r, 600))
    setSavedName(workspaceName)
    setSavingName(false)
    setNameSaved(true)
    setTimeout(() => setNameSaved(false), 2000)
  }

  const regenerateKey = async () => {
    setRegenerating(true)
    await new Promise((r) => setTimeout(r, 1000))
    const newKey =
      'wk_live_sk_' +
      Array.from({ length: 28 }, () => Math.random().toString(36)[2]).join('')
    setApiKey(newKey)
    setRegenerating(false)
  }

  const addEvent = () => {
    const trimmed = newEvent.trim().toLowerCase()
    if (!trimmed || events.includes(trimmed)) return
    setEvents((prev) => [...prev, trimmed])
    setNewEvent('')
  }

  const removeEvent = (ev: string) => {
    setEvents((prev) => prev.filter((e) => e !== ev))
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Settings</h1>
        <p className="text-slate-400 text-sm mt-1">Manage your workspace configuration.</p>
      </div>

      {/* Workspace Name */}
      <section className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800">
          <h2 className="text-sm font-semibold text-slate-100">Workspace</h2>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Workspace Name
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
                className="flex-1 px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-orange-600/50 focus:border-orange-600"
              />
              <button
                onClick={() => void saveName()}
                disabled={savingName || workspaceName === savedName}
                className={cn(
                  'px-4 py-2.5 text-sm font-medium rounded-lg transition-colors',
                  nameSaved
                    ? 'bg-green-600/20 text-green-400 border border-green-500/20'
                    : 'bg-orange-600 hover:bg-orange-500 text-white disabled:opacity-50 disabled:cursor-not-allowed'
                )}
              >
                {nameSaved ? 'Saved!' : savingName ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* API Key */}
      <section className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800">
          <h2 className="text-sm font-semibold text-slate-100">API Key</h2>
        </div>
        <div className="px-6 py-5 space-y-4">
          <p className="text-sm text-slate-400">
            Use this key to authenticate API requests to WebhookKit. Keep it secret.
          </p>
          <div className="flex items-center gap-2 px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg">
            <code className="flex-1 font-mono text-xs text-slate-300 break-all">{apiKey}</code>
            <CopyButton text={apiKey} />
          </div>
          <button
            onClick={() => void regenerateKey()}
            disabled={regenerating}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
          >
            <RefreshCw className={cn('w-4 h-4', regenerating && 'animate-spin')} />
            {regenerating ? 'Regenerating…' : 'Regenerate Key'}
          </button>
          <p className="text-xs text-slate-500">
            Regenerating will invalidate your existing key immediately.
          </p>
        </div>
      </section>

      {/* Event Catalog */}
      <section className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800">
          <h2 className="text-sm font-semibold text-slate-100">Event Catalog</h2>
        </div>
        <div className="px-6 py-5 space-y-4">
          <p className="text-sm text-slate-400">
            Define the event types your application can emit. Endpoints can subscribe to these.
          </p>

          {/* Add event */}
          <div className="flex gap-2">
            <input
              type="text"
              value={newEvent}
              onChange={(e) => setNewEvent(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') addEvent() }}
              placeholder="e.g. invoice.paid"
              className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-orange-600/50 focus:border-orange-600"
            />
            <button
              onClick={addEvent}
              className="flex items-center gap-1.5 px-3 py-2 bg-orange-600 hover:bg-orange-500 text-white text-sm font-medium rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>

          {/* Event list */}
          <div className="flex flex-wrap gap-2">
            {events.map((ev) => (
              <div
                key={ev}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg"
              >
                <span className="font-mono text-xs text-slate-300">{ev}</span>
                <button
                  onClick={() => removeEvent(ev)}
                  className="text-slate-500 hover:text-red-400 transition-colors"
                  aria-label={`Remove ${ev}`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {events.length === 0 && (
              <p className="text-sm text-slate-500 italic">No events defined yet.</p>
            )}
          </div>
        </div>
      </section>

      {/* Danger Zone */}
      <section className="bg-slate-900 border border-red-500/20 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-red-500/20 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-400" />
          <h2 className="text-sm font-semibold text-red-400">Danger Zone</h2>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div className="flex items-start justify-between gap-6">
            <div>
              <p className="text-sm font-medium text-slate-200">Delete Workspace</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Permanently delete this workspace, all endpoints, and delivery history. This cannot be undone.
              </p>
            </div>
            {!deleteConfirm ? (
              <button
                onClick={() => setDeleteConfirm(true)}
                className="flex-shrink-0 px-4 py-2 border border-red-500/50 text-red-400 hover:bg-red-500/10 text-sm font-medium rounded-lg transition-colors"
              >
                Delete Workspace
              </button>
            ) : (
              <div className="flex-shrink-0 flex items-center gap-2">
                <button
                  onClick={() => setDeleteConfirm(false)}
                  className="px-3 py-1.5 text-sm text-slate-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-sm font-medium rounded-lg transition-colors">
                  Confirm Delete
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
