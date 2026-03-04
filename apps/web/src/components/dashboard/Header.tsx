'use client'

import { useState } from 'react'
import { Copy, Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

const API_KEY = 'wk_live_sk_7f9a2b4c8d1e3f5g6h2i9j4k7l'

export default function Header() {
  const [copied, setCopied] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const copyKey = async () => {
    await navigator.clipboard.writeText(API_KEY)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <header className="h-14 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-6 sticky top-0 z-40">
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold text-slate-100">Acme Inc</span>
        <span className="text-slate-600">/</span>
        <span className="text-xs text-slate-400">Production</span>
      </div>

      <div className="flex items-center gap-3">
        {/* API Key copy */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700">
          <span className="text-xs text-slate-400 font-mono">
            {API_KEY.slice(0, 18)}…
          </span>
          <button
            onClick={copyKey}
            className={cn(
              'p-0.5 rounded transition-colors',
              copied ? 'text-green-400' : 'text-slate-400 hover:text-slate-100'
            )}
            aria-label="Copy API key"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* User menu */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-slate-800 transition-colors text-slate-300 hover:text-white text-sm"
          >
            <div className="w-6 h-6 rounded-full bg-orange-600/30 flex items-center justify-center text-xs font-bold text-orange-400">
              W
            </div>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-1 w-44 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-50 py-1">
              <button className="w-full text-left px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white transition-colors">
                Profile
              </button>
              <button className="w-full text-left px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white transition-colors">
                Billing
              </button>
              <div className="border-t border-slate-700 my-1" />
              <button className="w-full text-left px-3 py-2 text-sm text-red-400 hover:bg-slate-700 transition-colors">
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
