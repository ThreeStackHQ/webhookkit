import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'WebhookKit — Reliable Webhook Delivery for your SaaS',
  description: 'Outgoing webhook delivery with fan-out, HMAC signing, auto-retry, and real-time delivery logs. The Svix alternative at $9/mo.',
  metadataBase: new URL('https://webhookkit.threestack.io'),
  openGraph: {
    title: 'WebhookKit — Reliable Webhook Delivery for your SaaS',
    description: 'Outgoing webhook delivery with fan-out, HMAC signing, auto-retry, and real-time delivery logs.',
    type: 'website',
    url: 'https://webhookkit.threestack.io',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'WebhookKit — Reliable Webhook Delivery for your SaaS',
    description: 'Outgoing webhook delivery with fan-out, HMAC signing, auto-retry, and real-time delivery logs.',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-950 text-slate-100 antialiased">{children}</body>
    </html>
  )
}
