export const dynamic = 'force-dynamic'

import { Webhook, CheckCircle, XCircle, Zap } from 'lucide-react'

interface KpiCardProps {
  label: string
  value: string
  icon: React.ReactNode
  trend?: string
  color?: string
}

function KpiCard({ label, value, icon, trend, color = 'text-orange-400' }: KpiCardProps) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex items-start gap-4">
      <div className={`w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center flex-shrink-0 ${color}`}>
        {icon}
      </div>
      <div>
        <p className="text-sm text-slate-400">{label}</p>
        <p className="text-2xl font-bold text-slate-100 mt-0.5">{value}</p>
        {trend && <p className="text-xs text-slate-500 mt-1">{trend}</p>}
      </div>
    </div>
  )
}

const recentDeliveries = [
  {
    id: '1',
    event: 'user.created',
    endpoint: 'https://api.acme.com/hooks',
    status: 'success',
    code: 200,
    ts: '2 min ago',
  },
  {
    id: '2',
    event: 'payment.completed',
    endpoint: 'https://hooks.zapier.com/8f9a2',
    status: 'success',
    code: 200,
    ts: '5 min ago',
  },
  {
    id: '3',
    event: 'order.shipped',
    endpoint: 'https://webhook.site/x7b3',
    status: 'failed',
    code: 503,
    ts: '12 min ago',
  },
  {
    id: '4',
    event: 'user.updated',
    endpoint: 'https://api.acme.com/hooks',
    status: 'success',
    code: 200,
    ts: '18 min ago',
  },
  {
    id: '5',
    event: 'payment.refunded',
    endpoint: 'https://slack.com/services/T01',
    status: 'pending',
    code: null,
    ts: '24 min ago',
  },
]

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    success: 'bg-green-500/10 text-green-400 border-green-500/20',
    failed: 'bg-red-500/10 text-red-400 border-red-500/20',
    pending: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    dead: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
  }
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${map[status] ?? map.pending}`}>
      {status}
    </span>
  )
}

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Overview</h1>
        <p className="text-slate-400 text-sm mt-1">Your webhook delivery at a glance.</p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Total Endpoints"
          value="12"
          icon={<Webhook className="w-5 h-5" />}
          trend="+2 this week"
          color="text-orange-400"
        />
        <KpiCard
          label="Successful Deliveries"
          value="98.7%"
          icon={<CheckCircle className="w-5 h-5" />}
          trend="Last 30 days"
          color="text-green-400"
        />
        <KpiCard
          label="Failed Deliveries"
          value="43"
          icon={<XCircle className="w-5 h-5" />}
          trend="Last 30 days"
          color="text-red-400"
        />
        <KpiCard
          label="Events Today"
          value="1,240"
          icon={<Zap className="w-5 h-5" />}
          trend="↑ 8% vs yesterday"
          color="text-blue-400"
        />
      </div>

      {/* Recent deliveries */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100">Recent Deliveries</h2>
          <a href="/dashboard/deliveries" className="text-xs text-orange-400 hover:text-orange-300 transition-colors">
            View all →
          </a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 border-b border-slate-800">
                <th className="text-left px-6 py-3 font-medium">Event</th>
                <th className="text-left px-6 py-3 font-medium">Endpoint</th>
                <th className="text-left px-6 py-3 font-medium">Status</th>
                <th className="text-left px-6 py-3 font-medium">Code</th>
                <th className="text-left px-6 py-3 font-medium">Time</th>
              </tr>
            </thead>
            <tbody>
              {recentDeliveries.map((d) => (
                <tr key={d.id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                  <td className="px-6 py-3 font-mono text-xs text-slate-300">{d.event}</td>
                  <td className="px-6 py-3 text-slate-400 text-xs truncate max-w-48">{d.endpoint}</td>
                  <td className="px-6 py-3">
                    <StatusBadge status={d.status} />
                  </td>
                  <td className="px-6 py-3 text-xs text-slate-400">{d.code ?? '—'}</td>
                  <td className="px-6 py-3 text-xs text-slate-500">{d.ts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
