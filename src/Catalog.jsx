import { useState } from 'react'
import { MEDICARE_ALLOWABLE, PAYERS, PRODUCTS, usd } from './data'
import { Chip } from './ui'

export default function Catalog() {
  const [tab, setTab] = useState('products')

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Master Tables</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          The single source of truth the intake form reads from. Owned by the Ops Manager — last updated Jul 8, 2026.
        </p>
      </div>

      <div className="flex gap-1 rounded-lg bg-slate-100 p-1 w-fit">
        {[['products', 'Products'], ['fees', 'Fee Schedules']].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition ${tab === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        {tab === 'products' ? (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                <th className="px-4 py-2.5 font-medium">Product</th>
                <th className="px-4 py-2.5 font-medium">Vendor</th>
                <th className="px-4 py-2.5 font-medium">HCPCS</th>
                <th className="px-4 py-2.5 font-medium">Category</th>
                <th className="px-4 py-2.5 text-right font-medium">Our cost</th>
                <th className="px-4 py-2.5 text-right font-medium">MSRP</th>
                <th className="px-4 py-2.5 font-medium">Flags</th>
              </tr>
            </thead>
            <tbody>
              {PRODUCTS.map((p) => (
                <tr key={p.id} className="border-b border-slate-50">
                  <td className="px-4 py-2.5 font-medium text-slate-800">{p.name}</td>
                  <td className="px-4 py-2.5 text-slate-600">{p.vendor}</td>
                  <td className="px-4 py-2.5 tabular-nums text-slate-600">{p.hcpcs}</td>
                  <td className="px-4 py-2.5 text-slate-500">{p.category}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">{usd(p.cost)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">{usd(p.msrp)}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {p.requiresMeasurement && <Chip tone="amber">measurement form</Chip>}
                      {p.priorAuthPayers.length > 0 && <Chip tone="red">prior auth: {p.priorAuthPayers.map((id) => PAYERS.find((x) => x.id === id)?.short).join(', ')}</Chip>}
                      {['E0651', 'E0652'].includes(p.hcpcs) && <Chip tone="indigo">manager approval</Chip>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                <th className="px-4 py-2.5 font-medium">HCPCS</th>
                <th className="px-4 py-2.5 text-right font-medium">Medicare base</th>
                {PAYERS.filter((p) => p.id !== 'medicare' && p.id !== 'selfpay').map((p) => (
                  <th key={p.id} className="px-4 py-2.5 text-right font-medium">{p.short} (×{p.multiplier})</th>
                ))}
                <th className="px-4 py-2.5 text-right font-medium">Self-Pay</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(MEDICARE_ALLOWABLE).map(([code, base]) => (
                <tr key={code} className="border-b border-slate-50">
                  <td className="px-4 py-2.5 font-medium tabular-nums text-slate-800">{code}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">{usd(base)}</td>
                  {PAYERS.filter((p) => p.id !== 'medicare' && p.id !== 'selfpay').map((p) => (
                    <td key={p.id} className="px-4 py-2.5 text-right tabular-nums text-slate-600">{usd(Math.round(base * p.multiplier * 100) / 100)}</td>
                  ))}
                  <td className="px-4 py-2.5 text-right text-xs text-slate-400">MSRP per product</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
