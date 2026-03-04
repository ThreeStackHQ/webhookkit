import type { Metadata } from 'next'
import Link from 'next/link'
import { Zap, Shield, RefreshCw, BarChart2, Activity, Globe, Check, X } from 'lucide-react'

export const metadata: Metadata = {
  title: 'WebhookKit — Reliable Webhook Delivery for your SaaS',
  description:
    'Outgoing webhook delivery with fan-out, HMAC signing, auto-retry, and real-time delivery logs. The affordable Svix alternative at $9/mo.',
}

const codeSnippet = `// Publish an event from your backend
await fetch('https://api.webhookkit.threestack.io/api/v1/publish', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer wk_live_sk_...',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    event: 'user.created',
    data: {
      id: 'usr_01',
      email: 'alice@acme.com',
    },
  }),
})`

const features = [
  {
    icon: Globe,
    title: 'Fan-Out Delivery',
    desc: 'One event, many endpoints. WebhookKit delivers to all registered endpoints in parallel, automatically.',
  },
  {
    icon: Shield,
    title: 'HMAC Signing',
    desc: 'Every payload is signed with SHA-256 HMAC so your customers can verify authenticity.',
  },
  {
    icon: RefreshCw,
    title: 'Auto-Retry (3×)',
    desc: 'Failed deliveries are retried with exponential backoff. Dead deliveries are logged and replayable.',
  },
  {
    icon: Activity,
    title: 'Delivery Logs',
    desc: 'Full request + response history for every event. Debug issues in seconds, not hours.',
  },
  {
    icon: BarChart2,
    title: 'Real-Time Dashboard',
    desc: 'Watch your delivery success rate live. Filter by endpoint, status, or event type.',
  },
  {
    icon: Zap,
    title: 'Event Catalog',
    desc: 'Define your event schema once. Customers subscribe to exactly what they need.',
  },
]

const plans = [
  {
    name: 'Free',
    price: '$0',
    events: '1k events/mo',
    endpoints: '2 endpoints',
    features: ['HMAC signing', 'Auto-retry', 'Delivery logs (7 days)', 'Community support'],
    cta: 'Get Started',
    highlight: false,
  },
  {
    name: 'Pro',
    price: '$9',
    events: '100k events/mo',
    endpoints: '25 endpoints',
    features: ['Everything in Free', 'Delivery logs (90 days)', 'Replay failed events', 'Email support'],
    cta: 'Start Free Trial',
    highlight: true,
  },
  {
    name: 'Business',
    price: '$29',
    events: 'Unlimited events',
    endpoints: 'Unlimited endpoints',
    features: ['Everything in Pro', 'Delivery logs (1 year)', 'Priority support', 'Custom event schemas', 'SLA 99.9%'],
    cta: 'Start Free Trial',
    highlight: false,
  },
]

const competitors = [
  { name: 'WebhookKit', price: '$9/mo', retry: true, hmac: true, logs: true, fan: true, highlight: true },
  { name: 'Svix', price: '$599/mo', retry: true, hmac: true, logs: true, fan: true, highlight: false },
  { name: 'Hookdeck', price: '$100/mo', retry: true, hmac: true, logs: true, fan: false, highlight: false },
  { name: 'DIY Queue', price: 'Your time', retry: false, hmac: false, logs: false, fan: false, highlight: false },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-slate-800/60 bg-slate-950/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-600 flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-white">WebhookKit</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
            <a href="#compare" className="hover:text-white transition-colors">Compare</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-slate-400 hover:text-white transition-colors">
              Sign In
            </Link>
            <Link
              href="/signup"
              className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white text-sm font-medium rounded-lg transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden pt-24 pb-20 px-6">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(234,88,12,0.12),transparent)] pointer-events-none" />
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-600/10 border border-orange-600/20 text-orange-400 text-xs font-medium mb-6">
            <Zap className="w-3.5 h-3.5" />
            Svix alternative · 66× cheaper
          </div>
          <h1 className="text-5xl sm:text-6xl font-extrabold text-white leading-tight mb-6">
            Reliable webhook delivery
            <br />
            <span className="text-orange-500">for your SaaS</span>
          </h1>
          <p className="text-xl text-slate-400 max-w-2xl mx-auto mb-10">
            Fan-out delivery, HMAC signing, auto-retry, and real-time delivery logs.
            Ship your webhook integration in minutes, not weeks.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/signup"
              className="px-6 py-3 bg-orange-600 hover:bg-orange-500 text-white font-semibold rounded-xl transition-colors text-base"
            >
              Start for Free
            </Link>
            <a
              href="#features"
              className="px-6 py-3 border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white font-medium rounded-xl transition-colors text-base"
            >
              See how it works
            </a>
          </div>

          {/* Code snippet */}
          <div className="mt-14 text-left rounded-2xl border border-slate-800 bg-slate-900/80 overflow-hidden shadow-2xl">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-800 bg-slate-900">
              <div className="w-3 h-3 rounded-full bg-red-500/60" />
              <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
              <div className="w-3 h-3 rounded-full bg-green-500/60" />
              <span className="ml-2 text-xs text-slate-500">publish-event.js</span>
            </div>
            <pre className="px-6 py-5 text-sm font-mono text-slate-300 overflow-x-auto leading-relaxed whitespace-pre">
              <code>{codeSnippet}</code>
            </pre>
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <section className="border-y border-slate-800/60 bg-slate-900/40 py-10">
        <div className="max-w-4xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { val: '98.7%', label: 'delivery rate' },
            { val: '<100ms', label: 'avg dispatch' },
            { val: '3×', label: 'auto-retry' },
            { val: '$9/mo', label: 'vs $599 Svix' },
          ].map(({ val, label }) => (
            <div key={label}>
              <div className="text-3xl font-bold text-orange-400">{val}</div>
              <div className="text-sm text-slate-500 mt-1">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-white mb-4">Everything you need to ship webhooks</h2>
            <p className="text-slate-400 max-w-xl mx-auto">
              Stop reinventing the wheel. WebhookKit handles the hard parts so you can focus on your product.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => (
              <div
                key={f.title}
                className="p-6 bg-slate-900 border border-slate-800 rounded-xl hover:border-orange-600/30 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-orange-600/10 flex items-center justify-center mb-4">
                  <f.icon className="w-5 h-5 text-orange-400" />
                </div>
                <h3 className="text-base font-semibold text-slate-100 mb-2">{f.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 px-6 bg-slate-900/30">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-white mb-4">Simple, transparent pricing</h2>
            <p className="text-slate-400">Start free. Upgrade when you need more.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-xl border p-6 flex flex-col ${
                  plan.highlight
                    ? 'border-orange-600/60 bg-orange-600/5 shadow-[0_0_40px_rgba(234,88,12,0.08)]'
                    : 'border-slate-800 bg-slate-900'
                }`}
              >
                {plan.highlight && (
                  <div className="text-xs font-semibold text-orange-400 uppercase tracking-wider mb-3">
                    Most Popular
                  </div>
                )}
                <div className="mb-6">
                  <h3 className="text-lg font-bold text-slate-100">{plan.name}</h3>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-white">{plan.price}</span>
                    {plan.price !== '$0' && <span className="text-slate-400 text-sm">/mo</span>}
                  </div>
                  <p className="text-sm text-slate-500 mt-1">{plan.events}</p>
                  <p className="text-sm text-slate-500">{plan.endpoints}</p>
                </div>
                <ul className="flex-1 space-y-2.5 mb-6">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-sm text-slate-300">
                      <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                      {feat}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/signup"
                  className={`block text-center py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                    plan.highlight
                      ? 'bg-orange-600 hover:bg-orange-500 text-white'
                      : 'border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white'
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Comparison */}
      <section id="compare" className="py-24 px-6">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-white mb-4">Why not Svix?</h2>
            <p className="text-slate-400">Svix is great — but $599/mo is steep for indie SaaS. WebhookKit gives you the same reliability at a fraction of the cost.</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="text-left px-6 py-4 text-slate-400 font-medium">Provider</th>
                  <th className="text-center px-4 py-4 text-slate-400 font-medium">Price</th>
                  <th className="text-center px-4 py-4 text-slate-400 font-medium">Retry</th>
                  <th className="text-center px-4 py-4 text-slate-400 font-medium">HMAC</th>
                  <th className="text-center px-4 py-4 text-slate-400 font-medium">Logs</th>
                  <th className="text-center px-4 py-4 text-slate-400 font-medium">Fan-out</th>
                </tr>
              </thead>
              <tbody>
                {competitors.map((c) => (
                  <tr
                    key={c.name}
                    className={`border-b border-slate-800/60 ${c.highlight ? 'bg-orange-600/5' : ''}`}
                  >
                    <td className="px-6 py-4 font-medium text-slate-200">
                      {c.highlight ? (
                        <span className="flex items-center gap-2">
                          {c.name}
                          <span className="px-1.5 py-0.5 text-xs bg-orange-600/20 text-orange-400 rounded-full border border-orange-600/30">You</span>
                        </span>
                      ) : c.name}
                    </td>
                    <td className={`px-4 py-4 text-center font-medium ${c.highlight ? 'text-orange-400' : 'text-slate-400'}`}>
                      {c.price}
                    </td>
                    {[c.retry, c.hmac, c.logs, c.fan].map((v, i) => (
                      <td key={i} className="px-4 py-4 text-center">
                        {v ? (
                          <Check className="w-4 h-4 text-green-400 mx-auto" />
                        ) : (
                          <X className="w-4 h-4 text-red-400 mx-auto" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 bg-slate-900/40">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to ship webhooks?</h2>
          <p className="text-slate-400 mb-8">
            Join hundreds of indie SaaS founders who trust WebhookKit for reliable webhook delivery.
            Start free, no credit card required.
          </p>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 px-8 py-4 bg-orange-600 hover:bg-orange-500 text-white font-semibold rounded-xl transition-colors text-base"
          >
            <Zap className="w-5 h-5" />
            Start Building for Free
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-10 px-6">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-orange-600 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-bold text-slate-400">WebhookKit</span>
            <span className="text-xs text-slate-600">by ThreeStack</span>
          </div>
          <div className="flex gap-6 text-xs text-slate-500">
            <a href="/privacy" className="hover:text-slate-300 transition-colors">Privacy</a>
            <a href="/terms" className="hover:text-slate-300 transition-colors">Terms</a>
            <a href="mailto:team@threestack.io" className="hover:text-slate-300 transition-colors">Contact</a>
            <a href="https://github.com/ThreeStackHQ" className="hover:text-slate-300 transition-colors">GitHub</a>
          </div>
          <p className="text-xs text-slate-600">© 2026 ThreeStack. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
