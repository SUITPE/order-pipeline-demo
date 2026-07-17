import { useMemo, useState } from 'react'
import { ORDERS, STAGES, PAYERS, orderTotals, orderVendors, payerById, productById, usd } from './data'
import { KpiTile, StageBadge } from './ui'

// Single-hue sequential ramp for the ordered pipeline stages (light → dark)
const STAGE_RAMP = [
  '#e0e7ff', '#c7d2fe', '#a5b4fc', '#818cf8', '#6366f1', '#4f46e5', '#4338ca', '#3730a3', '#312e81',
]

export default function Dashboard({ orders, openOrder, goNewOrder }) {
  const [stageFilter, setStageFilter] = useState(null)
  const [payerFilter, setPayerFilter] = useState('all')
  const [vendorFilter, setVendorFilter] = useState('all')
  const [q, setQ] = useState('')

  const active = orders.filter((o) => o.stage !== 'Closed')
  const pendingApproval = orders.filter((o) => o.stage === 'Pending Approval')
  const podLate = orders.filter((o) => o.stage === 'POD Pending' && o.daysInStage >= 7)
  const readyToBill = orders.filter((o) => o.stage === 'Ready to Bill')
  const readyToBillTotal = readyToBill.reduce((s, o) => s + orderTotals(o).allowable, 0)

  const vendors = [...new Set(orders.flatMap((o) => orderVendors(o)))].sort()

  const filtered = useMemo(
    () =>
      orders.filter((o) => {
        if (stageFilter && o.stage !== stageFilter) return false
        if (payerFilter !== 'all' && o.payerId !== payerFilter) return false
        if (vendorFilter !== 'all' && !orderVendors(o).includes(vendorFilter)) return false
        if (q && !`${o.patient.name} ${o.id} ${o.clinic}`.toLowerCase().includes(q.toLowerCase())) return false
        return true
      }),
    [orders, stageFilter, payerFilter, vendorFilter, q]
  )

  const counts = STAGES.map((s) => orders.filter((o) => o.stage === s).length)
  const maxCount = Math.max(...counts, 1)

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Order Pipeline</h1>
          <p className="mt-0.5 text-sm text-slate-500">Every order, every stage — one place. Updated live from DocuSign, Stripe and vendor confirmations.</p>
        </div>
        <button
          onClick={goNewOrder}
          className="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
        >
          + New Order
        </button>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiTile label="Active orders" value={active.length} sub="in pipeline" onClick={() => setStageFilter(null)} />
        <KpiTile
          label="Awaiting approval"
          value={pendingApproval.length}
          sub="gated HCPCS · manager review"
          tone={pendingApproval.length ? 'warn' : 'default'}
          onClick={() => setStageFilter('Pending Approval')}
        />
        <KpiTile
          label="POD overdue (7d+)"
          value={podLate.length}
          sub="⚠ unsigned POD blocks billing"
          tone={podLate.length ? 'bad' : 'default'}
          onClick={() => setStageFilter('POD Pending')}
        />
        <KpiTile
          label="Ready to bill"
          value={usd(readyToBillTotal)}
          sub={`${readyToBill.length} orders · POD signed`}
          tone="good"
          onClick={() => setStageFilter('Ready to Bill')}
        />
      </div>

      {/* Pipeline stage bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800">Orders by stage</h3>
          {stageFilter && (
            <button onClick={() => setStageFilter(null)} className="text-xs font-medium text-indigo-600 hover:text-indigo-500">
              Clear filter: {stageFilter} ✕
            </button>
          )}
        </div>
        <div className="grid grid-cols-9 gap-0.5">
          {STAGES.map((s, i) => (
            <button
              key={s}
              onClick={() => setStageFilter(stageFilter === s ? null : s)}
              title={`${s} — ${counts[i]} order${counts[i] === 1 ? '' : 's'}`}
              className={`group rounded-md px-1 pb-2 pt-1 text-center transition ${stageFilter === s ? 'bg-indigo-50 ring-1 ring-indigo-200' : 'hover:bg-slate-50'}`}
            >
              <div className="flex h-16 items-end justify-center">
                <div
                  className="w-7 rounded-t"
                  style={{ height: `${Math.max((counts[i] / maxCount) * 100, 6)}%`, backgroundColor: STAGE_RAMP[i] }}
                />
              </div>
              <div className="mt-1 text-sm font-semibold tabular-nums text-slate-800">{counts[i]}</div>
              <div className="text-[10px] leading-tight text-slate-500">{s}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Filters + table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search patient, order #, clinic…"
            className="w-64 rounded-md border border-slate-300 px-2.5 py-1.5 text-sm placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          <select value={payerFilter} onChange={(e) => setPayerFilter(e.target.value)} className="rounded-md border border-slate-300 px-2 py-1.5 text-sm">
            <option value="all">All payers</option>
            {PAYERS.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <select value={vendorFilter} onChange={(e) => setVendorFilter(e.target.value)} className="rounded-md border border-slate-300 px-2 py-1.5 text-sm">
            <option value="all">All vendors</option>
            {vendors.map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
          <span className="ml-auto text-xs text-slate-400">{filtered.length} of {orders.length} orders</span>
        </div>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
              <th className="px-4 py-2.5 font-medium">Order</th>
              <th className="px-4 py-2.5 font-medium">Patient</th>
              <th className="px-4 py-2.5 font-medium">Clinic</th>
              <th className="px-4 py-2.5 font-medium">Items</th>
              <th className="px-4 py-2.5 font-medium">Payer</th>
              <th className="px-4 py-2.5 text-right font-medium">Billable</th>
              <th className="px-4 py-2.5 font-medium">Stage</th>
              <th className="px-4 py-2.5 text-right font-medium">In stage</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => {
              const t = orderTotals(o)
              const late = o.stage === 'POD Pending' && o.daysInStage >= 7
              return (
                <tr key={o.id} onClick={() => openOrder(o.id)} className="cursor-pointer border-b border-slate-50 transition hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-indigo-600">{o.id}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{o.patient.name}</div>
                    <div className="text-xs text-slate-400">{o.patient.city}, {o.patient.state}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{o.clinic}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {o.items.map((li) => productById(li.productId).name.split(' ').slice(0, 3).join(' ')).join(' · ')}
                    <div className="text-xs text-slate-400">{orderVendors(o).join(', ')}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{payerById(o.payerId).name}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-800">{usd(t.allowable)}</td>
                  <td className="px-4 py-3"><StageBadge stage={o.stage} /></td>
                  <td className={`px-4 py-3 text-right tabular-nums ${late ? 'font-semibold text-red-600' : 'text-slate-500'}`}>
                    {late && <span aria-hidden>⚠ </span>}
                    {o.daysInStage}d
                  </td>
                </tr>
              )
            })}
            {!filtered.length && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-400">No orders match the current filters.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
