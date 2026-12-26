# Merchant Frontend Architecture & Development Guidelines (Actual + Target)

**Project:** GST Billing & Business Management SaaS  
**Application:** Merchant Frontend (this repo: `erp-merchant_panel`)  
**Architecture:** Modular Feature-Based Architecture + Industry Extension Architecture  
**Framework:** Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS + shadcn/ui  
**Status:** Frontend-only, mock-backed (no real backend).  
**Document purpose:** Describe the *actual* implemented structure, enforced boundaries, extension points, and the *target/future* shape. Planned items are explicitly marked as planned.

> Filename note: this document is intentionally kept at its existing repo path/name (`mercahnt-panelfile-structure.md`) to avoid breaking references.

---

## 1. Architecture Goals (active)

1. Keep routing separate from application implementation.
2. Keep each business feature independent and modular.
3. Keep shared UI/utilities in `common/`.
4. Keep industry-specific functionality in `industries/` (or clearly marked industry feature modules) with explicit extension points.
5. Avoid duplicated business calculations and duplicated payment/stock records.
6. Maintain clear dependency boundaries (enforced by `tests/architecture/architecture.test.ts`).
7. Support merchant roles via frontend permission identifiers (backend enforcement is future).
8. Keep the frontend ready for backend API replacement (service interfaces + shared API client shell).
9. Avoid unnecessary abstractions / premature rewrites.

**Core decision:** one merchant frontend, one shared business core, configurable industry extensions.

---

## 2. Actual Implemented Folder Structure (current)

```text
merchant-frontend/
├── public/
│   ├── icons/
│   ├── images/
│   └── logos/
├── src/
│   ├── app/                         # Next.js routing layer (thin)
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   ├── forgot-password/page.tsx
│   │   │   └── layout.tsx
│   │   ├── (merchant)/              # merchant routes (dashboard + modules)
│   │   │   ├── layout.tsx
│   │   │   ├── dashboard/...
│   │   │   ├── products/...
│   │   │   ├── customers/...
│   │   │   ├── suppliers/...
│   │   │   ├── quotations/...
│   │   │   ├── sales-orders/...
│   │   │   ├── invoices/...
│   │   │   ├── purchases/...
│   │   │   ├── inventory/...
│   │   │   ├── warehouses/...
│   │   │   ├── stock-transfers/...
│   │   │   ├── deliveries/...
│   │   │   ├── payments/...
│   │   │   ├── projects/...
│   │   │   ├── reports/...
│   │   │   ├── staff/...
│   │   │   ├── settings/...
│   │   │   ├── tiles/page.tsx       # tiles industry module route
│   │   │   └── sanitaryware/page.tsx# sanitaryware industry module route
│   │   ├── layout.tsx
│   │   ├── loading.tsx
│   │   ├── error.tsx
│   │   ├── not-found.tsx
│   │   └── globals.css
│   ├── proxy.ts                     # Next.js 16 proxy/middleware guard (auth disabled by default)
│   ├── features/                    # business feature modules (actual implementation)
│   │   ├── dashboard/
│   │   ├── products/
│   │   ├── categories/
│   │   ├── customers/
│   │   ├── suppliers/
│   │   ├── billing/                 # invoices (GST) + billing calculations
│   │   ├── quotations/
│   │   ├── sales-orders/
│   │   ├── deliveries/
│   │   ├── purchases/
│   │   ├── inventory/
│   │   ├── warehouses/
│   │   ├── payments/
│   │   ├── projects/
│   │   ├── reports/
│   │   ├── staff/
│   │   ├── settings/
│   │   ├── tiles/                   # thin feature page for tiles industry UI
│   │   └── sanitaryware/            # sanitaryware/bathroom-set feature (industry-specific workflow)
│   ├── industries/                  # industry extensions / configs
│   │   ├── tiles-sanitaryware/
│   │   │   ├── tiles/               # tile units/conversions/room estimator
│   │   │   ├── sanitaryware/        # sanitaryware constants/config/types
│   │   │   └── index.ts
│   │   └── medical/                 # planned extension point (config placeholder only)
│   │       ├── config.ts
│   │       └── index.ts
│   ├── common/                      # reusable, business-agnostic building blocks
│   │   ├── components/ (ui, forms, tables, layouts, data, feedback)
│   │   ├── hooks/
│   │   ├── utils/
│   │   ├── types/
│   │   ├── constants/
│   │   └── providers/
│   ├── services/                    # shared infrastructure (no UI, no mock data)
│   │   ├── api/ (client, endpoints, types)
│   │   ├── auth/ (constants, types)
│   │   ├── storage/
│   │   ├── mock-store/              # observable store + id helper used by mock db
│   │   └── workspace/
│   ├── config/                      # app-level configuration
│   │   ├── app-config.ts
│   │   ├── industry-config.ts
│   │   ├── navigation.ts
│   │   ├── permissions.ts
│   │   └── payment-accounts.ts
│   └── mocks/                       # frontend-only mock database + seed data + handlers
│       ├── db.ts                    # single observable mock DB (source of truth)
│       ├── data/
│       ├── handlers/
│       ├── numbering.ts
│       └── react.ts
├── tests/                           # vitest tests (architecture, financial, workflows, etc.)
├── next.config.ts
├── tsconfig.json
└── package.json
```

**Not implemented as separate modules (planned / not built):** `purchase-orders` (real module), `contractors` (real module), `goods-receipts` as standalone module, `credit-notes`, `returns`, full auth/tenant backend. Navigation contains coming-soon placeholders for Purchase Orders / Contractors only.

---

## 3. App Router (routing only)

`src/app/` responsibilities (actual):
- Route definitions, layouts, metadata, route params/searchParams wiring, loading/error/not-found boundaries.
- Thin page files that import feature pages/components from `@/features/*`.

`app/` must not contain: GST/payment/inventory calculations, mock DB mutations, large business forms/tables, business workflows. (Verified by sampling; keep this rule.)

Example (actual pattern):
```tsx
import { InvoiceFormPage } from '@/features/billing'
export default async function Page({ searchParams }: { searchParams: Promise<{ customerId?: string }> }) {
  const { customerId } = await searchParams
  return <InvoiceFormPage initialCustomerId={customerId} />
}
```

**Proxy/middleware:** `src/proxy.ts` (Next.js 16 convention; build shows Proxy/Middleware). Auth guard is fail-closed only when `NEXT_PUBLIC_AUTH_ENABLED='true'`; default is disabled for mock frontend.

---

## 4. Feature Module Architecture

Each feature owns (as needed): `pages/`, `components/`, `hooks/`, `services/`, `schemas/`, `types/`, `utils/`, `constants/`, and `index.ts` public exports.

**Actual feature modules:** `billing, categories, customers, dashboard, deliveries, inventory, payments, products, projects, purchases, quotations, reports, sales-orders, sanitaryware, settings, staff, suppliers, tiles, warehouses`.

Conventions (actual):
- File names are mostly kebab-case (e.g. `invoice-form-page.tsx`), not PascalCase as in the illustrative target.
- Services are mock-backed and mutate/read via `mockDb` (only inside feature services / mocks per architecture test).
- Calculations live in feature utils (e.g. `billing/utils/gst-calculations.ts`, `payments/utils/payment-settlement.ts`).

Public API: features expose `index.ts`. Some cross-feature imports still use deep paths (pre-existing); architecture test enforces "no other feature pages / deep component files" but does not currently forbid deep service/type/util imports. Prefer public exports for new work.

---

## 5. Common Layer (shared)

`src/common/` contains reusable UI/layout/form/table/feedback/data components, hooks, utils, types, constants, providers. 
- `common` must not import `features` or `industries` (enforced).
- `common` may only read `config/services` from the documented shell/layout area (enforced by architecture test).
- Business-specific logic stays in features/industries.

---

## 6. Industry Extension Architecture

**Actual implemented extension: `tiles-sanitaryware`**
- `src/industries/tiles-sanitaryware/tiles/*`: tile config/types/conversions/room-estimator (pure industry rules/utilities).
- `src/industries/tiles-sanitaryware/sanitaryware/*`: sanitaryware config/constants/types.
- `src/features/tiles/*`: tiles management page (feature UI route wrapper).
- `src/features/sanitaryware/*`: bathroom-set builder/service/types/utils (industry-specific workflow feature; uses shared mock DB/services).
- Navigation extension point: `config/navigation.ts` merges `industryNavigation` by `IndustryId`.
- Industry config: `config/industry-config.ts` defines typed industry ids/status/feature flags.

**Extension rule:** generic modules (billing/products/inventory/purchases/payments/reports) must not hardcode industry branching everywhere; use config/explicit extension points. No large `if (industry === ...)` business-logic blocks.

**Planned (not implemented):** `medical`, `hardware`, `electronics` full modules. `medical` has a minimal typed placeholder (`src/industries/medical/config.ts`) and feature flags in config only; no routes, no nav exposure, no medical fields in generic product forms.

### Medical ERP readiness (prepared, not built)
Prepared: industry feature flags (`batchTracking`, `expiryTracking`, `mrpTracking`, `unitConversion`), industry config entry (planned), medical placeholder extension point, shared core modules remain generic. 
Not built: medicine schema/UI, batch/expiry inventory, MRP workflows, prescription flows, returns, expiry alerts. Do not add medical-specific fields to Tiles product forms.

---

## 7. Shared Mock Database & Service Architecture

**Source of truth:** `src/mocks/db.ts` (single observable store, `mockDb.getSnapshot()/subscribe()/mutate()/reset()`).

- Seed data: `src/mocks/data/*` (single shared dataset).
- Mock mutations: only from feature services and `src/mocks/*` (enforced by test).
- Services (`src/features/*/services/*`) own business mutations/validation and are the API-replacement boundary.
- UI/components must not directly mutate mock DB internals.
- `src/services/mock-store/*` provides store/id infrastructure; `src/services/api/*` is a backend-ready client shell (not connected to a real backend).

Known design note: some cross-feature workflows call other feature services or read shared types directly (pragmatic frontend-only composition). Keep transactional consistency inside mockDb mutations.

---

## 8. Cross-Module Workflows (actual status)

| Workflow | Status | Notes |
|---|---|---|
| Sales: Quotation → Sales Order → Delivery → Invoice → Payment → Ledger | Partially implemented | Quotation/SO/Invoice/Payment/Delivery exist. Quotation advance now records real ledger payment and allocates to invoice on conversion (direct or SO->invoice path). Full end-to-end automation/links are partial. |
| Purchases: Supplier → Purchase Order → GRN → Purchase → Supplier Payment → Ledger | Partially implemented | Purchases/suppliers/payments exist. Purchase Orders / GRN are not implemented as real modules (PO is coming-soon). |
| Inventory: Product → Purchase receipt/adjustment → Stock lot → Warehouse/Transfer → Sale/Delivery → Movement | Partially implemented | Products/inventory/warehouses/transfers/deliveries exist; not every sales/purchase event auto-posts stock in all flows. |
| Financial: Invoice → Payment → Outstanding → Dashboard/Reports | Partially implemented | Invoice/payment ledgers are shared and consistent for implemented flows. Dashboard is static/mock overview (not fully live-derived). Reports are mock/report-page based. |
| Tiles extension: Units/Batch/Shade/Caliber/Estimator/Inventory/Billing | Partially implemented | Tile conversions/attributes/bathroom set exist; integration depth varies by screen. |

---

## 9. Payment & Financial Consistency (actual)

- Shared payment ledger: `mockDb.payments` + `paymentService` is the source of truth for customer receipts/supplier payments.
- Invoice balances/status derive from invoice totals + completed ledger payments (`getInvoicePaidAmount`, settlement utils).
- Invoice initial/partial/multiple payments supported (invoice form issuance flow + payment records).
- Quotation advance supported (real ledger record, linked to quotation/customer; allocated to invoice on conversion without duplicate).
- Sales-order advances supported as reference type.
- Supplier payments / purchase payable use same ledger model.
- Customer ledger (detail page) shows sales/payments/quotations/orders/projects from shared records.
- Dashboard financials are static mock data (not live-derived) — quotations do not feed dashboard revenue.
- No external payment gateway. No real backend validation.

Controls/limits: decimal rounding via money utilities; duplicate payment prevention via idempotency keys in critical flows; quotation conversion blocks duplicate allocation.

---

## 10. Services Architecture

`src/services/` (shared infra only): `api/` client/endpoints/types, `auth/` constants/types, `storage/`, `mock-store/`, `workspace/`. No UI imports, no mock-data imports, no feature imports (enforced).

Feature services: `src/features/<feature>/services/*.ts` (mock-backed now). Real API integration point: replace service internals with `services/api` calls while preserving page/component contracts.

---

## 11. Configuration

Actual config:
- `app-config.ts` – app identity/routes/auth flags.
- `industry-config.ts` – typed industry ids/status/feature flags (tiles available; medical/hardware/electronics planned).
- `navigation.ts` – shared nav + industry nav merge + breadcrumb helpers.
- `permissions.ts` – action-based permission identifiers (colon style, e.g. `invoices:view`).
- `payment-accounts.ts` – receiving-account config used by payment flows.

Frontend permission checks are UX-only; backend must enforce authz/tenant isolation.

---

## 12. Permissions & Tenant Readiness

Roles (defined): `super_admin`, `merchant_owner`, `merchant_manager`, `merchant_staff`, `dealer`. 
Action permissions cover dashboard/products/categories/customers/suppliers/quotations/sales-orders/invoices/billing/purchases/purchase-orders/inventory/stock-transfers/warehouses/payments/deliveries/projects/contractors/reports/staff/settings.

Tenant readiness: services/pages assume a single merchant mock context; no trusted tenant id from browser for auth. Future backend must derive tenant from authenticated session and enforce RBAC + isolation server-side.

---

## 13. Import / Dependency Boundaries (enforced)

Enforced by `tests/architecture/architecture.test.ts`:
- `common` cannot import features/mocks/industries; only shell layout may read config/services.
- `services` cannot import mocks/features/UI.
- `industries` cannot import features/mocks/UI/services.
- Only feature services/mocks may call `mockDb.mutate/reset`.
- Feature services cannot import React/Next/UI/hooks.
- Features cannot import other features' pages or deep component files.
- No browser business-data persistence (`localStorage`/`sessionStorage`).
- No circular source-module imports.

Not fully enforced (follow by convention): avoiding deep cross-feature service/type/util imports; prefer public feature APIs.

---

## 14. Design System

Preserved (no redesign): Tailwind CSS v4 + shadcn/ui + Radix + Lucide, existing ERP visual language. Semantic tokens in `globals.css` align with brand palette (Primary #2563EB, Secondary #06B6D4, Navy #0F172A, Background #F8FAFC, Surface #FFFFFF, Border #E2E8F0, Success #16A34A, Warning #D97706, Error #DC2626).

---

## 15. Testing & Quality Gates

Commands: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`. 
Architecture tests: `tests/architecture/architecture.test.ts`. Workflow/financial/seed tests exist under `tests/`.

---

## 16. Remaining Architectural Gaps (priority)

1. **Cross-feature deep imports:** migrate to public APIs/orchestration for service/type/util cross-imports where practical.
2. **Live dashboard/reports:** derive from shared records instead of static mock dashboard data.
3. **Purchase Orders / GRN / Contractors:** real modules not implemented (placeholders only).
4. **End-to-end stock posting:** ensure all sale/purchase/delivery flows consistently post stock movements/lots.
5. **Auth/RBAC/tenant enforcement:** frontend-only; backend required for real security.
6. **Credit notes/returns/refunds:** explicit workflows missing.
7. **Medical module implementation:** only config/placeholder prepared.
8. **Docs drift guard:** keep this file updated when structure/boundaries change.

---

## 17. Future Backend Integration (planned)

- Replace feature service internals with real API calls using `src/services/api/client.ts`.
- Keep route -> feature page -> feature service contract stable.
- Move financial/stock/permission/tenant validation server-side.
- Keep mock DB only for local dev/tests if retained.
