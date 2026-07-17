// ── Meridian Medical Supply — domain data (prototype, all mock) ──────────────

export const PAYERS = [
  { id: 'medicare', name: 'Medicare', short: 'Medicare', multiplier: 1.0, patientPct: 0.2 },
  { id: 'aetna', name: 'Aetna', short: 'Aetna', multiplier: 0.92, patientPct: 0.1 },
  { id: 'bcbs', name: 'Blue Cross Blue Shield', short: 'BCBS', multiplier: 1.05, patientPct: 0.2 },
  { id: 'uhc', name: 'UnitedHealthcare', short: 'UHC', multiplier: 0.95, patientPct: 0.15 },
  { id: 'selfpay', name: 'Self-Pay', short: 'Self-Pay', multiplier: null, patientPct: 1.0 },
]

// Medicare allowable per HCPCS — the base of the fee schedule
export const MEDICARE_ALLOWABLE = {
  S8422: 285.0, // gradient pressure aid (sleeve), custom, medium weight
  S8424: 78.0, // gradient pressure aid (sleeve), ready made
  S8425: 195.0, // gradient pressure aid (glove), custom, medium weight
  S8428: 54.0, // gradient pressure aid (gauntlet), ready made
  A6549: 310.0, // gradient compression garment, NOS
  E0651: 1180.0, // pneumatic compressor, segmental, w/o calibrated pressure
  E0652: 4875.0, // pneumatic compressor, segmental, calibrated gradient pressure
  L8000: 42.0, // mastectomy bra
  L8030: 219.0, // breast prosthesis, silicone
}

// HCPCS that require manager approval before the order can proceed
export const GATED_HCPCS = ['E0651', 'E0652']
export const APPROVAL_TOTAL_THRESHOLD = 1500

export const VENDORS = {
  'Medi USA': { orderEmail: 'orders@mediusa.com' },
  'Jobst (Essity)': { orderEmail: 'dme-orders@essity.com' },
  Juzo: { orderEmail: 'orders@juzousa.com' },
  'Solaris': { orderEmail: 'custom@solarismed.com' },
  'Tactile Medical': { orderEmail: 'orders@tactilemedical.com' },
  Amoena: { orderEmail: 'b2b-orders@amoena.com' },
  'Bio Compression': { orderEmail: 'orders@biocompression.com' },
}

export const PRODUCTS = [
  { id: 'p1', name: 'Medi Harmony Armsleeve 20-30 mmHg', vendor: 'Medi USA', hcpcs: 'S8424', category: 'Compression — ready made', cost: 41.25, msrp: 92.0, requiresMeasurement: false, priorAuthPayers: [] },
  { id: 'p2', name: 'Medi Custom Flat-Knit Compression Sleeve', vendor: 'Medi USA', hcpcs: 'S8422', category: 'Compression — custom', cost: 118.0, msrp: 265.0, requiresMeasurement: true, priorAuthPayers: ['bcbs'] },
  { id: 'p3', name: 'Jobst Bella Strong Armsleeve 15-20 mmHg', vendor: 'Jobst (Essity)', hcpcs: 'S8424', category: 'Compression — ready made', cost: 38.9, msrp: 86.0, requiresMeasurement: false, priorAuthPayers: [] },
  { id: 'p4', name: 'Juzo Expert Custom Compression Glove', vendor: 'Juzo', hcpcs: 'S8425', category: 'Compression — custom', cost: 96.0, msrp: 210.0, requiresMeasurement: true, priorAuthPayers: ['bcbs'] },
  { id: 'p5', name: 'Juzo Soft Seamless Gauntlet', vendor: 'Juzo', hcpcs: 'S8428', category: 'Compression — ready made', cost: 29.75, msrp: 68.0, requiresMeasurement: false, priorAuthPayers: [] },
  { id: 'p6', name: 'Solaris Tribute Custom Night Garment', vendor: 'Solaris', hcpcs: 'A6549', category: 'Compression — custom night', cost: 189.0, msrp: 420.0, requiresMeasurement: true, priorAuthPayers: ['bcbs', 'uhc'] },
  { id: 'p7', name: 'Tactile Flexitouch Plus (trunk + arm)', vendor: 'Tactile Medical', hcpcs: 'E0652', category: 'Pneumatic compression pump', cost: 2850.0, msrp: 5995.0, requiresMeasurement: false, priorAuthPayers: ['medicare', 'aetna', 'bcbs', 'uhc'] },
  { id: 'p8', name: 'Bio Compression SC-3008 Sequential Pump', vendor: 'Bio Compression', hcpcs: 'E0651', category: 'Pneumatic compression pump', cost: 685.0, msrp: 1595.0, requiresMeasurement: false, priorAuthPayers: ['medicare', 'aetna'] },
  { id: 'p9', name: 'Amoena Isadora Mastectomy Bra', vendor: 'Amoena', hcpcs: 'L8000', category: 'Post-mastectomy', cost: 24.5, msrp: 58.0, requiresMeasurement: false, priorAuthPayers: [] },
  { id: 'p10', name: 'Amoena Natura Silicone Breast Form', vendor: 'Amoena', hcpcs: 'L8030', category: 'Post-mastectomy', cost: 118.0, msrp: 285.0, requiresMeasurement: false, priorAuthPayers: [] },
]

export const STAGES = [
  'Intake',
  'Pending Approval',
  'Docs Sent',
  'Paid',
  'Ordered',
  'Shipped',
  'POD Pending',
  'Ready to Bill',
  'Closed',
]

export function productById(id) {
  return PRODUCTS.find((p) => p.id === id)
}

export function payerById(id) {
  return PAYERS.find((p) => p.id === id)
}

// Allowable (what we bill the payer) for a product under a payer
export function allowableFor(product, payerId) {
  if (payerId === 'selfpay') return product.msrp
  const payer = payerById(payerId)
  const base = MEDICARE_ALLOWABLE[product.hcpcs] ?? 0
  return Math.round(base * payer.multiplier * 100) / 100
}

export function orderTotals(order) {
  let allowable = 0
  let cost = 0
  for (const li of order.items) {
    const p = productById(li.productId)
    allowable += allowableFor(p, order.payerId) * li.qty
    cost += p.cost * li.qty
  }
  const payer = payerById(order.payerId)
  const patient = Math.round(allowable * payer.patientPct * 100) / 100
  const margin = allowable - cost
  return { allowable, cost, patient, margin }
}

export function orderNeedsApproval(items) {
  const gated = items.some((li) => GATED_HCPCS.includes(productById(li.productId).hcpcs))
  const total = items.reduce((s, li) => s + productById(li.productId).cost * li.qty, 0)
  return gated || total > APPROVAL_TOTAL_THRESHOLD
}

export function orderPriorAuthLikely(items, payerId) {
  return items.some((li) => productById(li.productId).priorAuthPayers.includes(payerId))
}

export function orderVendors(order) {
  return [...new Set(order.items.map((li) => productById(li.productId).vendor))]
}

const fmtUSD = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export function usd(n) {
  return fmtUSD.format(n)
}

// ── Seed orders ──────────────────────────────────────────────────────────────

export const ORDERS = [
  {
    id: 'OP-1047',
    patient: { name: 'Elena Vasquez', dob: '1961-03-14', city: 'Tampa', state: 'FL' },
    clinic: 'Harbor Physical Therapy',
    therapist: 'Dr. K. Nguyen, PT',
    payerId: 'medicare',
    memberId: '4XK-TR8-9921',
    items: [{ productId: 'p2', qty: 1, measurementUploaded: true }, { productId: 'p5', qty: 2, measurementUploaded: null }],
    stage: 'Intake',
    daysInStage: 0,
    createdAt: 'Jul 14, 9:42 AM',
    createdBy: 'Dana R.',
    priorAuth: 'not-required',
  },
  {
    id: 'OP-1046',
    patient: { name: 'Robert Chen', dob: '1957-11-02', city: 'Sarasota', state: 'FL' },
    clinic: 'Summit Rehab & Lymphedema Center',
    therapist: 'M. Okafor, OT/CLT',
    payerId: 'aetna',
    memberId: 'W884-220-176',
    items: [{ productId: 'p8', qty: 1, measurementUploaded: null }],
    stage: 'Pending Approval',
    daysInStage: 1,
    createdAt: 'Jul 13, 3:18 PM',
    createdBy: 'Marcus T.',
    priorAuth: 'pending',
  },
  {
    id: 'OP-1045',
    patient: { name: 'Dorothy Klein', dob: '1949-06-27', city: 'Naples', state: 'FL' },
    clinic: 'Gulf Coast Oncology Rehab',
    therapist: 'Dr. S. Patel, PT/CLT',
    payerId: 'selfpay',
    memberId: '—',
    items: [{ productId: 'p9', qty: 2, measurementUploaded: null }, { productId: 'p10', qty: 1, measurementUploaded: null }],
    stage: 'Docs Sent',
    daysInStage: 2,
    createdAt: 'Jul 12, 10:05 AM',
    createdBy: 'Dana R.',
    priorAuth: 'not-required',
    docs: { invoice: 'DocuSign viewed · Stripe unpaid' },
  },
  {
    id: 'OP-1044',
    patient: { name: 'Angela Torres', dob: '1968-09-19', city: 'Orlando', state: 'FL' },
    clinic: 'Lakeview PT & Wellness',
    therapist: 'J. Rivera, PT',
    payerId: 'bcbs',
    memberId: 'ZGP-104-8837',
    items: [{ productId: 'p6', qty: 1, measurementUploaded: true }],
    stage: 'Docs Sent',
    daysInStage: 4,
    createdAt: 'Jul 10, 1:37 PM',
    createdBy: 'Marcus T.',
    priorAuth: 'approved',
    docs: { invoice: 'DocuSign signed · Stripe unpaid' },
  },
  {
    id: 'OP-1038',
    patient: { name: 'James Whitfield', dob: '1954-02-08', city: 'St. Petersburg', state: 'FL' },
    clinic: 'Summit Rehab & Lymphedema Center',
    therapist: 'M. Okafor, OT/CLT',
    payerId: 'aetna',
    memberId: 'W512-990-433',
    items: [{ productId: 'p7', qty: 1, measurementUploaded: null }],
    stage: 'Paid',
    daysInStage: 0,
    createdAt: 'Jul 6, 11:22 AM',
    createdBy: 'Dana R.',
    priorAuth: 'approved',
    docs: { invoice: 'DocuSign signed · Stripe paid' },
    timeline: [
      { ts: 'Jul 6, 11:22 AM', actor: 'Dana R.', text: 'Order created from Summit Rehab referral (fax)' },
      { ts: 'Jul 6, 11:23 AM', actor: 'System', text: 'E0652 requires manager approval — routed to Pending Approval' },
      { ts: 'Jul 7, 9:04 AM', actor: 'Priya S. (Manager)', text: 'Approved — chart notes support calibrated gradient pump' },
      { ts: 'Jul 7, 9:30 AM', actor: 'Marcus T.', text: 'Prior authorization submitted to Aetna (ref #PA-88213)' },
      { ts: 'Jul 10, 2:11 PM', actor: 'System', text: 'Prior authorization APPROVED by Aetna' },
      { ts: 'Jul 10, 2:15 PM', actor: 'System', text: 'Encounter form + invoice generated · sent via DocuSign' },
      { ts: 'Jul 12, 6:48 PM', actor: 'System', text: 'Patient signed consent (DocuSign)' },
      { ts: 'Jul 14, 8:03 AM', actor: 'System', text: 'Stripe payment received — $448.50 patient responsibility' },
    ],
  },
  {
    id: 'OP-1041',
    patient: { name: 'Marie Baptiste', dob: '1972-12-30', city: 'Miami', state: 'FL' },
    clinic: 'Biscayne Lymphedema Clinic',
    therapist: 'Dr. C. Fontaine, PT/CLT',
    payerId: 'uhc',
    memberId: 'UHC-227-5510',
    items: [{ productId: 'p1', qty: 2, measurementUploaded: null }],
    stage: 'Ordered',
    daysInStage: 1,
    createdAt: 'Jul 8, 4:50 PM',
    createdBy: 'Dana R.',
    priorAuth: 'not-required',
    docs: { invoice: 'DocuSign signed · Stripe paid' },
  },
  {
    id: 'OP-1039',
    patient: { name: 'Susan Aldridge', dob: '1966-05-16', city: 'Fort Myers', state: 'FL' },
    clinic: 'Gulf Coast Oncology Rehab',
    therapist: 'Dr. S. Patel, PT/CLT',
    payerId: 'medicare',
    memberId: '7QN-BB2-4406',
    items: [{ productId: 'p3', qty: 1, measurementUploaded: null }, { productId: 'p5', qty: 1, measurementUploaded: null }],
    stage: 'Shipped',
    daysInStage: 2,
    createdAt: 'Jul 7, 10:14 AM',
    createdBy: 'Marcus T.',
    priorAuth: 'not-required',
    docs: { invoice: 'DocuSign signed · Stripe paid' },
  },
  {
    id: 'OP-1033',
    patient: { name: 'Harold Simmons', dob: '1951-08-23', city: 'Clearwater', state: 'FL' },
    clinic: 'Harbor Physical Therapy',
    therapist: 'Dr. K. Nguyen, PT',
    payerId: 'medicare',
    memberId: '2PL-XC4-1189',
    items: [{ productId: 'p4', qty: 1, measurementUploaded: true }],
    stage: 'POD Pending',
    daysInStage: 9,
    createdAt: 'Jun 28, 2:31 PM',
    createdBy: 'Dana R.',
    priorAuth: 'not-required',
    docs: { invoice: 'DocuSign signed · Stripe paid', pod: 'Sent Jul 5 · not signed' },
  },
  {
    id: 'OP-1035',
    patient: { name: 'Gloria Mendez', dob: '1959-04-11', city: 'Bradenton', state: 'FL' },
    clinic: 'Lakeview PT & Wellness',
    therapist: 'J. Rivera, PT',
    payerId: 'bcbs',
    memberId: 'ZGP-889-2204',
    items: [{ productId: 'p1', qty: 1, measurementUploaded: null }, { productId: 'p9', qty: 2, measurementUploaded: null }],
    stage: 'POD Pending',
    daysInStage: 3,
    createdAt: 'Jul 1, 9:08 AM',
    createdBy: 'Marcus T.',
    priorAuth: 'not-required',
    docs: { invoice: 'DocuSign signed · Stripe paid', pod: 'Sent Jul 11 · not signed' },
  },
  {
    id: 'OP-1029',
    patient: { name: 'Patricia Lawson', dob: '1963-01-05', city: 'Tampa', state: 'FL' },
    clinic: 'Harbor Physical Therapy',
    therapist: 'Dr. K. Nguyen, PT',
    payerId: 'aetna',
    memberId: 'W301-118-092',
    items: [{ productId: 'p2', qty: 1, measurementUploaded: true }],
    stage: 'Ready to Bill',
    daysInStage: 1,
    createdAt: 'Jun 24, 3:55 PM',
    createdBy: 'Dana R.',
    priorAuth: 'not-required',
    docs: { invoice: 'DocuSign signed · Stripe paid', pod: 'Signed Jul 13' },
  },
  {
    id: 'OP-1027',
    patient: { name: 'Denise Okonkwo', dob: '1970-10-21', city: 'Orlando', state: 'FL' },
    clinic: 'Lakeview PT & Wellness',
    therapist: 'J. Rivera, PT',
    payerId: 'medicare',
    memberId: '9HT-MM7-6613',
    items: [{ productId: 'p6', qty: 1, measurementUploaded: true }, { productId: 'p5', qty: 2, measurementUploaded: null }],
    stage: 'Ready to Bill',
    daysInStage: 2,
    createdAt: 'Jun 22, 11:40 AM',
    createdBy: 'Marcus T.',
    priorAuth: 'approved',
    docs: { invoice: 'DocuSign signed · Stripe paid', pod: 'Signed Jul 12' },
  },
  {
    id: 'OP-1021',
    patient: { name: 'Frank DiMarco', dob: '1948-07-09', city: 'Sarasota', state: 'FL' },
    clinic: 'Summit Rehab & Lymphedema Center',
    therapist: 'M. Okafor, OT/CLT',
    payerId: 'medicare',
    memberId: '5RW-KA1-3378',
    items: [{ productId: 'p8', qty: 1, measurementUploaded: null }],
    stage: 'Closed',
    daysInStage: 6,
    createdAt: 'Jun 12, 8:19 AM',
    createdBy: 'Dana R.',
    priorAuth: 'approved',
    docs: { invoice: 'DocuSign signed · Stripe paid', pod: 'Signed Jun 30' },
  },
]

// Generic timeline for orders that don't carry a hand-written one
export function timelineFor(order) {
  if (order.timeline) return order.timeline
  const idx = STAGES.indexOf(order.stage)
  const t = [{ ts: order.createdAt, actor: order.createdBy, text: `Order created from ${order.clinic} referral` }]
  if (idx >= 2) t.push({ ts: '—', actor: 'System', text: 'Encounter form + invoice generated · sent via DocuSign' })
  if (idx >= 3) t.push({ ts: '—', actor: 'System', text: 'Patient signed consent · Stripe payment received' })
  if (idx >= 4) t.push({ ts: '—', actor: 'System', text: `Vendor order sent to ${orderVendors(order).join(', ')}` })
  if (idx >= 5) t.push({ ts: '—', actor: 'System', text: 'Vendor confirmed shipment · tracking on file' })
  if (idx >= 6) t.push({ ts: '—', actor: 'System', text: 'Delivered — proof of delivery sent for signature' })
  if (idx >= 7) t.push({ ts: '—', actor: 'System', text: 'POD signed — order is ready to bill' })
  if (idx >= 8) t.push({ ts: '—', actor: 'Priya S. (Manager)', text: 'Claim submitted and paid — order closed' })
  return t
}
