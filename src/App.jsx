import { useState } from 'react'
import { ORDERS } from './data'
import { Toast } from './ui'
import Dashboard from './Dashboard'
import NewOrder from './NewOrder'
import OrderDetail from './OrderDetail'
import Catalog from './Catalog'

let nextOrderNum = 1048

const NAV = [
  { id: 'dashboard', label: 'Pipeline', icon: '▦' },
  { id: 'new', label: 'New Order', icon: '＋' },
  { id: 'catalog', label: 'Master Tables', icon: '☰' },
]

const PHASE2 = [
  { label: 'Reports', icon: '◔' },
  { label: 'Patients', icon: '☺' },
  { label: 'Settings', icon: '⚙' },
]

export default function App() {
  const [orders, setOrders] = useState(ORDERS)
  const [view, setView] = useState({ page: 'dashboard', orderId: null })
  const [toast, setToast] = useState(null)

  const flash = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3500)
  }

  const createOrder = ({ needsApproval, ...draft }) => {
    const id = `OP-${nextOrderNum++}`
    const order = {
      id,
      ...draft,
      stage: needsApproval ? 'Pending Approval' : 'Intake',
      daysInStage: 0,
      createdAt: 'Jul 14',
      createdBy: 'You',
    }
    setOrders((os) => [order, ...os])
    setView({ page: 'detail', orderId: id })
    flash(needsApproval ? `${id} created — routed to Manager Approval (gated HCPCS)` : `${id} created — documents ready to generate`)
  }

  const placeVendorOrder = (orderId) => {
    setOrders((os) => os.map((o) => (o.id === orderId ? {
      ...o,
      stage: 'Ordered',
      daysInStage: 0,
      timeline: [...(o.timeline ?? []), { ts: 'Jul 14, now', actor: 'You', text: 'Vendor order reviewed and sent — awaiting confirmation' }],
    } : o)))
    flash('Vendor order sent — the order moved to Ordered')
  }

  const order = orders.find((o) => o.id === view.orderId)

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 flex w-52 flex-col border-r border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-4 py-4">
          <div className="text-sm font-bold tracking-tight text-slate-900">Meridian</div>
          <div className="text-[11px] text-slate-400">Medical Supply · internal</div>
        </div>
        <nav className="flex-1 space-y-0.5 p-2">
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => setView({ page: n.id, orderId: null })}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                view.page === n.id || (view.page === 'detail' && n.id === 'dashboard')
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span aria-hidden className="w-4 text-center text-xs">{n.icon}</span>
              {n.label}
            </button>
          ))}
          <div className="pt-3">
            <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-300">Phase 2</div>
            {PHASE2.map((n) => (
              <button
                key={n.label}
                disabled
                title="Planned for Phase 2 — not in this prototype"
                className="flex w-full cursor-not-allowed items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300"
              >
                <span aria-hidden className="w-4 text-center text-xs">{n.icon}</span>
                {n.label}
              </button>
            ))}
          </div>
        </nav>
        <div className="border-t border-slate-100 p-4 text-[11px] leading-relaxed text-slate-400">
          Prototype — all data is mock.
          <br />Built for Alex · Turbo AI case study.
        </div>
      </aside>

      {/* Main */}
      <main className="ml-52 flex-1 px-8 py-6">
        <div className="mx-auto max-w-6xl">
          {view.page === 'dashboard' && (
            <Dashboard orders={orders} openOrder={(id) => setView({ page: 'detail', orderId: id })} goNewOrder={() => setView({ page: 'new', orderId: null })} />
          )}
          {view.page === 'new' && <NewOrder createOrder={createOrder} />}
          {view.page === 'catalog' && <Catalog />}
          {view.page === 'detail' && order && (
            <OrderDetail order={order} back={() => setView({ page: 'dashboard', orderId: null })} placeVendorOrder={placeVendorOrder} />
          )}
        </div>
      </main>

      <Toast message={toast} />
    </div>
  )
}
