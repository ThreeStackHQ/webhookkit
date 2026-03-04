import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'WebhookKit',
  description: 'Outgoing Webhook Delivery as a Service',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
