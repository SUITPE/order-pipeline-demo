import { useMemo, useState } from 'react'
import {
  PAYERS, PRODUCTS, GATED_HCPCS, allowableFor, orderNeedsApproval, orderPriorAuthLikely,
  payerById, productById, usd,
} from './data'
import { AutoField, Card, Chip, Input, Select } from './ui'

let nextLine = 1

export default function NewOrder({ createOrder }) {
  const [patient, setPatient] = useState({ name: '', dob: '', phone: '', address: '', city: '', state: 'FL' })
  const [payerId, setPayerId] = useState('medicare')
  const [memberId, setMemberId] = useState('')
  const [clinic, setClinic] = useState('')
  const [therapist, setTherapist] = useState('')
  const [lines, setLines] = useState([{ key: nextLine++, productId: '', qty: 1, measurementUploaded: false }])

  const payer = payerById(payerId)
  const selfPay = payerId === 'selfpay'

  const addLine = () => setLines((ls) => [...ls, { key: nextLine++, productId: '', qty: 1, measurementUploaded: false }])
  const removeLine = (key) => setLines((ls) => ls.filter((l) => l.key !== key))
  const patchLine = (key, patch) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)))

  const chosen = lines.filter((l) => l.productId)
  const items = chosen.map((l) => ({ productId: l.productId, qty: Number(l.qty) || 1, measurementUploaded: l.measurementUploaded }))

  const needsApproval = chosen.length > 0 && orderNeedsApproval(items)
  const paLikely = chosen.length > 0 && orderPriorAuthLikely(items, payerId)
  const gatedCodes = [...new Set(chosen.map((l) => productById(l.productId).hcpcs).filter((c) => GATED_HCPCS.includes(c)))]

  const missingMeasurements = chosen.filter((l) => productById(l.productId).requiresMeasurement && !l.measurementUploaded)

  const totals = useMemo(() => {
    let allowable = 0
    let cost = 0
    for (const l of chosen) {
      const p = productById(l.productId)
      allowable += allowableFor(p, payerId) * (Number(l.qty) || 1)
      cost += p.cost * (Number(l.qty) || 1)
    }
    return { allowable, cost, patient: allowable * payer.patientPct, margin: allowable - cost }
  }, [chosen, payerId, payer])

  const canSubmit = patient.name.trim() && clinic.trim() && chosen.length > 0 && missingMeasurements.length === 0

  const submit = () => {
    createOrder({
      patient: { name: patient.name, dob: patient.dob || '—', city: patient.city || '—', state: patient.state },
      clinic,
      therapist: therapist || '—',
      payerId,
      memberId: memberId || '—',
      items,
      needsApproval,
      priorAuth: paLikely ? 'likely-required' : 'not-required',
    })
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">New Order</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Enter the patient and pick the items — pricing, codes and vendor details auto-populate from the master tables.
        </p>
      </div>

      {needsApproval && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800">
          <span aria-hidden className="mt-0.5">⚠</span>
          <div>
            <span className="font-semibold">Manager approval required.</span>{' '}
            {gatedCodes.length ? <>HCPCS {gatedCodes.join(', ')} is approval-gated — </> : 'Order total exceeds the approval threshold — '}
            on submit this order will route to <span className="font-semibold">Pending Approval</span> before any documents go out.
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          <Card title="Patient & referral">
            <div className="grid grid-cols-2 gap-3">
              <Input label="Patient name *" value={patient.name} onChange={(e) => setPatient({ ...patient, name: e.target.value })} placeholder="Full legal name" />
              <Input label="Date of birth" type="date" value={patient.dob} onChange={(e) => setPatient({ ...patient, dob: e.target.value })} />
              <Input label="Phone" value={patient.phone} onChange={(e) => setPatient({ ...patient, phone: e.target.value })} placeholder="(813) 555-0100" />
              <Input label="Shipping address" value={patient.address} onChange={(e) => setPatient({ ...patient, address: e.target.value })} placeholder="Street, unit" />
              <Input label="City" value={patient.city} onChange={(e) => setPatient({ ...patient, city: e.target.value })} />
              <Select label="State" value={patient.state} onChange={(e) => setPatient({ ...patient, state: e.target.value })}>
                {['FL', 'GA', 'AL', 'SC', 'NC', 'TX'].map((s) => <option key={s}>{s}</option>)}
              </Select>
              <Input label="Referring clinic *" value={clinic} onChange={(e) => setClinic(e.target.value)} placeholder="e.g. Harbor Physical Therapy" />
              <Input label="Therapist" value={therapist} onChange={(e) => setTherapist(e.target.value)} placeholder="Name, credentials" />
            </div>
          </Card>

          <Card title="Insurance">
            <div className="grid grid-cols-2 gap-3">
              <Select label="Payer" value={payerId} onChange={(e) => setPayerId(e.target.value)}>
                {PAYERS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
              <Input label="Member ID" value={memberId} onChange={(e) => setMemberId(e.target.value)} placeholder={selfPay ? 'Not required for self-pay' : 'From insurance card'} disabled={selfPay} />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {selfPay && <Chip tone="indigo" icon="ⓘ">Self-pay — pricing defaults to vendor MSRP</Chip>}
              {paLikely && !selfPay && (
                <Chip tone="amber" icon="⚠" title="Based on payer + HCPCS history — verify before submitting the claim">
                  Prior auth likely required · not verified
                </Chip>
              )}
              {!selfPay && !paLikely && chosen.length > 0 && <Chip tone="green" icon="✓">No prior auth expected for {payer.name}</Chip>}
            </div>
          </Card>

          <Card
            title="Line items"
            action={
              <button onClick={addLine} className="text-xs font-semibold text-indigo-600 hover:text-indigo-500">+ Add item</button>
            }
          >
            <div className="space-y-4">
              {lines.map((l, i) => {
                const p = l.productId ? productById(l.productId) : null
                const unit = p ? allowableFor(p, payerId) : null
                return (
                  <div key={l.key} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex items-start gap-3">
                      <div className="grid min-w-0 flex-1 grid-cols-2 gap-3 lg:grid-cols-4">
                        <div className="col-span-2 min-w-0">
                          <label className="block text-xs font-medium text-slate-500">Product *</label>
                          <select
                            value={l.productId}
                            onChange={(e) => patchLine(l.key, { productId: e.target.value, measurementUploaded: false })}
                            className="mt-1 w-full min-w-0 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          >
                            <option value="">Select from catalog…</option>
                            {PRODUCTS.map((pr) => (
                              <option key={pr.id} value={pr.id}>{pr.name} — {pr.vendor}</option>
                            ))}
                          </select>
                        </div>
                        <Input label="Qty" type="number" min="1" value={l.qty} onChange={(e) => patchLine(l.key, { qty: e.target.value })} />
                        <AutoField label="HCPCS" value={p?.hcpcs} source="Product DB" />
                        <AutoField label="Vendor" value={p?.vendor} source="Product DB" />
                        <AutoField label="Our cost" value={p ? usd(p.cost) : null} source="Product DB" />
                        <AutoField
                          label={selfPay ? 'Unit price (MSRP)' : `Allowable · ${payer.name}`}
                          value={unit != null ? usd(unit) : null}
                          source={selfPay ? 'Vendor catalog' : 'Fee Schedule Q3 2026'}
                        />
                        <AutoField label="Line total" value={unit != null ? usd(unit * (Number(l.qty) || 1)) : null} source="calculated" />
                      </div>
                      {lines.length > 1 && (
                        <button onClick={() => removeLine(l.key)} title="Remove line" className="mt-5 rounded p-1 text-slate-300 hover:bg-red-50 hover:text-red-500">✕</button>
                      )}
                    </div>
                    {p?.requiresMeasurement && (
                      <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-2.5">
                        {l.measurementUploaded ? (
                          <Chip tone="green" icon="✓">measurements-{p.hcpcs.toLowerCase()}.pdf uploaded</Chip>
                        ) : (
                          <>
                            <Chip tone="red" icon="⚠">Measurement form required — custom item</Chip>
                            <button
                              onClick={() => patchLine(l.key, { measurementUploaded: true })}
                              className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                            >
                              ↑ Upload therapist measurement form
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </Card>
        </div>

        {/* Summary rail */}
        <div className="space-y-4">
          <Card title="Order summary" className="sticky top-5">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">{selfPay ? 'MSRP total' : 'Billable to payer'}</dt><dd className="font-medium tabular-nums text-slate-800">{usd(totals.allowable)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Patient responsibility ({Math.round(payer.patientPct * 100)}%)</dt><dd className="font-medium tabular-nums text-slate-800">{usd(totals.patient)}</dd></div>
              <div className="flex justify-between border-t border-slate-100 pt-2"><dt className="text-slate-500">Our cost</dt><dd className="tabular-nums text-slate-600">{usd(totals.cost)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Margin</dt><dd className={`font-semibold tabular-nums ${totals.margin >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>{usd(totals.margin)}</dd></div>
            </dl>

            <div className="mt-4 space-y-2">
              {missingMeasurements.length > 0 && (
                <p className="rounded-md bg-red-50 px-2.5 py-2 text-xs text-red-700">
                  ⚠ {missingMeasurements.length} custom item{missingMeasurements.length > 1 ? 's' : ''} missing the therapist measurement form — upload to submit.
                </p>
              )}
              <button
                onClick={submit}
                disabled={!canSubmit}
                className="w-full rounded-lg bg-indigo-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {needsApproval ? 'Submit → routes to Manager Approval' : 'Submit order'}
              </button>
              <p className="text-center text-[11px] text-slate-400">
                Encounter form, invoice & POD are generated automatically after {needsApproval ? 'approval' : 'submission'}.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
