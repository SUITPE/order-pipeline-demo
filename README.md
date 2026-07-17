# Meridian · Order Pipeline

**Live prototype → https://order-pipeline-demo.vercel.app**

High-fidelity working prototype built for the **Turbo AI Product Manager challenge** — a proposal for "Alex", a medical supply distributor (lymphedema & post-mastectomy DME) currently running patient orders and billing out of a fragile Excel sheet.

## The reframe

Alex asked for a web form that replaces her spreadsheet. The real problem underneath: **there is no single place that knows the status of an order.** Every order lives scattered across six tools — Excel, SharePoint approvals, DocuSign, Stripe, vendor portals, and email — and in this business an unsigned proof of delivery is revenue you cannot bill.

So instead of a form, this prototype gives every order a home: a pipeline where each order moves through visible stages, from therapist referral to insurance reimbursement.

```
Intake → Pending Approval → Docs Sent → Paid → Ordered → Shipped → POD Pending → Ready to Bill → Closed
```

## What the prototype shows

1. **Pipeline dashboard** — every order, every stage, one screen. Aging alerts on unsigned PODs (they block billing), cash ready to invoice, click-to-filter stages.
2. **New Order intake** — the employee types patient info and picks products; HCPCS codes, vendor, cost and payer-specific allowables auto-populate **read-only** from two master tables (the cure for Excel fragility: no formulas to break). Approval-gated HCPCS codes are caught on entry and route to a manager. Self-pay flips pricing to MSRP. Custom garments demand the therapist's measurement form per line item.
3. **Order detail** — a timeline that tells the order's story (approval, prior auth, DocuSign, Stripe events move the order forward automatically), live document status, and the vendor order email **drafted automatically but released by a human** — in medical supplies, a wrong automatic order is the wrong device at a patient's door.

All data is mock; domain details (HCPCS S8420–S8428, A6549, E0651/52, L-codes, real lymphedema vendors and payers) are realistic on purpose.

## Rollout proposal

- **Phase 1** — intake, approvals, documents, pipeline (kills the Excel; runs in parallel for one billing cycle)
- **Phase 2** — live DocuSign/Stripe integrations + vendor order emails (human-in-the-loop)
- **Phase 3** — AI layer: reading incoming referrals, prior-auth prediction from historical data

Success metrics: **average days from delivery to billed** and **PODs outstanding** — the two numbers this system exists to shrink.

## Stack & how it was built

Vite + React + Tailwind, static build, deployed on Vercel. Built AI-assisted (Claude Code as the development team) — which is also the point of the recommendation: the economics of custom software have changed, and this prototype is the evidence.

```bash
npm install
npm run dev     # http://localhost:5173
npm run build
```
