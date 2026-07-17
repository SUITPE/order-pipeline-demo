import { useState } from 'react'
import {
  STAGES, VENDORS, allowableFor, orderTotals, orderVendors, payerById, productById, timelineFor, usd,
} from './data'
import { Card, Chip, StageBadge } from './ui'

function StageTracker({ stage }) {
  const idx = STAGES.indexOf(stage)
  return (
    <ol className="flex items-center gap-1">
      {STAGES.map((s, i) => (
        <li key={s} className="flex flex-1 flex-col items-center gap-1.5" title={s}>
          <div className={`h-1.5 w-full rounded-full ${i < idx ? 'bg-indigo-500' : i === idx ? 'bg-indigo-600 ring-2 ring-indigo-200' : 'bg-slate-200'}`} />
          <span className={`text-[10px] leading-tight ${i === idx ? 'font-semibold text-indigo-700' : 'text-slate-400'}`}>{s}</span>
        </li>
      ))}
    </ol>
  )
}

function DocRow({ name, status, tone, actionLabel, disabled, note }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div>
        <div className="text-sm font-medium text-slate-800">{name}</div>
        <div className="mt-0.5"><Chip tone={tone}>{status}</Chip>{note && <span className="ml-2 text-[11px] text-slate-400">{note}</span>}</div>
      </div>
      <button
        disabled={disabled}
        className="shrink-0 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-300"
        title={disabled ? 'Available once the order reaches this step' : undefined}
      >
        {actionLabel}
      </button>
    </div>
  )
}

export default function OrderDetail({ order, back, placeVendorOrder }) {
  const [emailOpen, setEmailOpen] = useState(false)
  const totals = orderTotals(order)
  const payer = payerById(order.payerId)
  const vendors = orderVendors(order)
  const stageIdx = STAGES.indexOf(order.stage)
  const canPlaceVendorOrder = order.stage === 'Paid'
  const vendorEmail = VENDORS[vendors[0]]?.orderEmail ?? 'orders@vendor.com'

  const emailBody = `To: ${vendorEmail}
Subject: New order — ${order.id} · drop-ship to patient

Hello ${vendors[0]} team,

Please process the following drop-ship order:

${order.items.map((li) => {
    const p = productById(li.productId)
    return `  • ${li.qty}× ${p.name} (HCPCS ${p.hcpcs})`
  }).join('\n')}

Ship to:
  ${order.patient.name}
  ${order.patient.city}, ${order.patient.state}

Account: Meridian Medical Supply #MMS-2201
PO reference: ${order.id}

Please reply with tracking. Thank you!`

  return (
    <div className="space-y-5">
      <div>
        <button onClick={back} className="text-sm font-medium text-indigo-600 hover:text-indigo-500">← Back to pipeline</button>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold text-slate-900">{order.id} · {order.patient.name}</h1>
          <StageBadge stage={order.stage} />
          {order.stage === 'POD Pending' && order.daysInStage >= 7 && (
            <Chip tone="red" icon="⚠">POD unsigned {order.daysInStage} days — billing blocked</Chip>
          )}
        </div>
        <p className="mt-1 text-sm text-slate-500">
          {order.clinic} · {order.therapist} · {payer.name} {order.memberId !== '—' && <>· Member {order.memberId}</>}
        </p>
      </div>

      <Card>
        <StageTracker stage={order.stage} />
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          <Card title="Line items">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                  <th className="py-2 font-medium">Product</th>
                  <th className="py-2 font-medium">HCPCS</th>
                  <th className="py-2 text-right font-medium">Qty</th>
                  <th className="py-2 text-right font-medium">{order.payerId === 'selfpay' ? 'MSRP' : 'Allowable'}</th>
                  <th className="py-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((li, i) => {
                  const p = productById(li.productId)
                  const unit = allowableFor(p, order.payerId)
                  return (
                    <tr key={i} className="border-b border-slate-50">
                      <td className="py-2.5">
                        <div className="font-medium text-slate-800">{p.name}</div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                          {p.vendor}
                          {p.requiresMeasurement && (
                            li.measurementUploaded
                              ? <Chip tone="green" icon="✓">measurement form</Chip>
                              : <Chip tone="red" icon="⚠">measurement missing</Chip>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 tabular-nums text-slate-600">{p.hcpcs}</td>
                      <td className="py-2.5 text-right tabular-nums text-slate-600">{li.qty}</td>
                      <td className="py-2.5 text-right tabular-nums text-slate-600">{usd(unit)}</td>
                      <td className="py-2.5 text-right tabular-nums font-medium text-slate-800">{usd(unit * li.qty)}</td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr className="text-sm">
                  <td colSpan={4} className="pt-2.5 text-right text-slate-500">Billable {usd(totals.allowable)} · Patient owes {usd(totals.patient)} · Margin</td>
                  <td className="pt-2.5 text-right font-semibold tabular-nums text-emerald-700">{usd(totals.margin)}</td>
                </tr>
              </tfoot>
            </table>
          </Card>

          <Card title="Timeline">
            <ol className="space-y-3">
              {timelineFor(order).map((e, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <div className="flex flex-col items-center">
                    <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${e.actor === 'System' ? 'bg-slate-300' : 'bg-indigo-500'}`} />
                    {i < timelineFor(order).length - 1 && <span className="w-px flex-1 bg-slate-200" />}
                  </div>
                  <div className="pb-1">
                    <span className="text-slate-800">{e.text}</span>
                    <div className="text-xs text-slate-400">{e.actor} · {e.ts}</div>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Documents">
            <div className="divide-y divide-slate-100">
              <DocRow
                name="Encounter form"
                status={stageIdx >= 2 || order.stage === 'Paid' ? 'Generated' : 'Draft — generates on approval'}
                tone={stageIdx >= 2 ? 'green' : 'slate'}
                actionLabel="View PDF"
                disabled={stageIdx < 2}
              />
              <DocRow
                name="Patient invoice"
                status={order.docs?.invoice ?? 'Not sent'}
                tone={order.docs?.invoice?.includes('paid') ? 'green' : order.docs?.invoice ? 'blue' : 'slate'}
                actionLabel="Open in DocuSign"
                disabled={!order.docs?.invoice}
                note={order.docs?.invoice && !order.docs.invoice.includes('paid') ? 'Stripe link embedded' : undefined}
              />
              <DocRow
                name="Proof of delivery"
                status={order.docs?.pod ?? 'Not sent — waiting on delivery'}
                tone={order.docs?.pod?.includes('Signed') ? 'green' : order.docs?.pod ? 'amber' : 'slate'}
                actionLabel={order.docs?.pod?.includes('not signed') ? 'Resend reminder' : 'Send for signature'}
                disabled={stageIdx < 5}
                note={!order.docs?.pod?.includes('Signed') ? 'Required before claim submission' : undefined}
              />
            </div>
          </Card>

          <Card title="Insurance">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Payer</dt><dd className="font-medium text-slate-800">{payer.name}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Member ID</dt><dd className="tabular-nums text-slate-800">{order.memberId}</dd></div>
              <div className="flex justify-between items-center">
                <dt className="text-slate-500">Prior auth</dt>
                <dd>
                  {order.priorAuth === 'approved' && <Chip tone="green" icon="✓">Approved</Chip>}
                  {order.priorAuth === 'pending' && <Chip tone="amber" icon="…">Submitted · pending</Chip>}
                  {order.priorAuth === 'likely-required' && <Chip tone="amber" icon="⚠">Likely required · not verified</Chip>}
                  {order.priorAuth === 'not-required' && <Chip tone="slate">Not required</Chip>}
                </dd>
              </div>
            </dl>
          </Card>

          <Card title={`Vendor order — ${vendors.join(', ')}`}>
            {order.stage === 'Ordered' || stageIdx > STAGES.indexOf('Ordered') ? (
              <div className="text-sm text-slate-600">
                <Chip tone="green" icon="✓">Sent to {vendorEmail}</Chip>
                <p className="mt-2 text-xs text-slate-400">Order was reviewed and released by the team. Tracking updates land on the timeline.</p>
              </div>
            ) : canPlaceVendorOrder ? (
              <div className="space-y-3">
                <p className="text-sm text-slate-600">
                  Payment received — the order email to <span className="font-medium text-slate-800">{vendors[0]}</span> is drafted from this order's data. Review before it goes out.
                </p>
                <button
                  onClick={() => setEmailOpen(true)}
                  className="w-full rounded-lg bg-indigo-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
                >
                  Review & send vendor order
                </button>
                <p className="text-center text-[11px] text-slate-400">Nothing is sent without a human review.</p>
              </div>
            ) : (
              <p className="text-sm text-slate-400">
                Unlocks when the patient pays — the system drafts the {vendors[0]} order automatically at that point.
              </p>
            )}
          </Card>
        </div>
      </div>

      {emailOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={() => setEmailOpen(false)}>
          <div className="w-full max-w-lg rounded-xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-semibold text-slate-800">Vendor order — review before sending</h3>
            <p className="mt-1 text-xs text-slate-500">Drafted automatically from {order.id}. Edit anything that needs it — the team, not the system, releases the order.</p>
            <textarea
              defaultValue={emailBody}
              rows={14}
              className="mt-3 w-full rounded-lg border border-slate-300 p-3 font-mono text-xs text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
            <div className="mt-3 flex justify-end gap-2">
              <button onClick={() => setEmailOpen(false)} className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
              <button
                onClick={() => { setEmailOpen(false); placeVendorOrder(order.id) }}
                className="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
              >
                Send to {vendorEmail}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
