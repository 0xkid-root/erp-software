# Merchant ERP — Frontend Architecture (Phase 1, Phase 2, Phase 3, Phase 4 & Phase 5)

This document describes the frontend that is **actually implemented** in this
repository. Phase 1 delivered project structure, configuration, the centralized
design system, reusable component foundations, service contracts and mock data.
Phase 2 added the shared merchant application shell (collapsible sidebar, sticky
header, breadcrumbs) and the Tiles & Sanitaryware dashboard on mock data — see §19.
Phase 3 added the connected Tiles & Sanitaryware business modules (products,
categories, customers, suppliers, quotations, sales orders, GST invoices,
purchases, inventory, warehouses, stock transfers, tiles & sanitaryware industry
modules, projects with room estimator, deliveries, payments, reports, staff and
settings) on a shared in-memory mock database — see §20. Only Purchase Orders and
Contractors remain routed coming-soon placeholders. Phase 4 audited the whole
frontend, fixed state-machine, calculation, stock-integrity, architecture and
responsive defects and added an automated test suite (Vitest) — see §21.
Phase 5 added the Payment Details & Settlement workflow to GST invoice creation
(partial / full / unpaid scenarios, multiple installments, receiving accounts,
idempotency and settlement-aware preview) on the existing payment ledger — see §22.

The platform is designed for multiple industries. **Tiles & Sanitaryware** is the
first registered industry extension; Medical, Hardware and Electronics are listed
as planned industries in configuration and plug into the same foundation later.

---

## 1. Technology stack

| Technology | Version | Purpose |
|---|---|---|
| Next.js (App Router, Turbopack) | 16.4.6 | Application framework |
| React | 19 | UI |
| TypeScript | 5.7.3 (`strict: true`) | Type safety |
| Tailwind CSS | 4.3.3 | Styling |
| shadcn/ui (`base-nova` style) | CLI 4.11.0 | Component generators |
| Base UI (`@base-ui/react`) | 1.5 | Accessible component primitives |
| Lucide React | 1.16 | Icons |
| React Hook Form | 7.94 | Form state |
| Zod + `@hookform/resolvers` | 4.6 / 7.0 | Validation and resolver |
| next-themes | 0.4.6 | Theme (class strategy) |
| Recharts | 3.8 | Dashboard sales chart (rendered through the shadcn `chart` wrapper) |
| Inter (`next/font/google`) | — | Typography |
| ESLint + `eslint-config-next` | 9.39 / 16.4.6 | Linting |
| `@vercel/analytics` | 1.6.1 | Production analytics (pre-existing) |

### Deliberate deviations from the original brief

1. **Base UI instead of Radix UI.** The existing scaffold used the shadcn `base-nova`
   style, whose components are built on `@base-ui/react` (not Radix). Base UI is the
   primitive library shadcn ships for this style. We kept Base UI and preserved the
   existing `Button`, instead of installing Radix and running two primitive libraries.
   Every generated `ui/` component follows the `base-nova` conventions (for example the
   `render` prop pattern on triggers).
2. **`src/proxy.ts` instead of `src/middleware.ts`.** Next.js 16 deprecated the
   `middleware` file convention and renamed it to `proxy`. The route guard lives in
   `src/proxy.ts` and exports `proxy(request)`. Behaviour is the same; this removes the
   deprecation warning that `middleware.ts` produced during `next build`.
3. **Local React Hook Form bindings.** The shadcn registry did not provide a `form`
   component for the `base-nova` style, so `common/components/forms/form.tsx` is a
   purpose-written RHF binding using our `Label` and `Input` primitives.
4. **No TanStack Table dependency yet.** `DataTable` is a lightweight generic
   component. Add TanStack Table only when sorting, grouping or virtualisation is needed.

---

## 2. Implemented folder structure

```text
merchant-erp-frontend/
├── public/
│   ├── icons/                        # App icons referenced by metadata
│   └── (starter placeholder assets left untouched)
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── layout.tsx            # Centered auth shell
│   │   │   ├── login/page.tsx        # Placeholder route
│   │   │   └── forgot-password/page.tsx
│   │   ├── (merchant)/
│   │   │   ├── layout.tsx            # Merchant shell placeholder (Phase 2)
│   │   │   └── dashboard/page.tsx    # Renders features/dashboard
│   │   ├── error.tsx
│   │   ├── globals.css               # Centralized CSS variables + Tailwind mapping
│   │   ├── layout.tsx                # Fonts, metadata, providers
│   │   ├── loading.tsx
│   │   ├── not-found.tsx
│   │   └── page.tsx                  # "/" renders the foundation reference sheet
│   ├── features/
│   │   └── dashboard/
│   │       ├── pages/dashboard-page.tsx
│   │       └── index.ts              # Public feature API
│   ├── industries/
│   │   ├── tiles-sanitaryware/
│   │   │   ├── index.ts
│   │   │   ├── tiles/{config.ts,types.ts,index.ts}
│   │   │   └── sanitaryware/{config.ts,types.ts,index.ts}
│   │   ├── index.ts                  # Industry extension registry
│   │   └── types.ts
│   ├── common/
│   │   ├── components/
│   │   │   ├── ui/                   # 14 shadcn/base-nova primitives
│   │   │   ├── forms/                # form.tsx (RHF bindings), index.ts
│   │   │   ├── tables/               # data-table.tsx, table-pagination.tsx
│   │   │   ├── layouts/              # page-container.tsx, page-header.tsx
│   │   │   └── feedback/             # empty/loading/error state, confirmation dialog
│   │   ├── design-system/
│   │   │   ├── tokens/               # colors, typography, spacing, radius, shadows
│   │   │   ├── themes/               # light-theme, dark-theme
│   │   │   ├── showcase/             # "/" reference sheet (uses common only)
│   │   │   └── index.ts
│   │   ├── hooks/                    # use-disclosure
│   │   ├── providers/                # AppProviders, ThemeProvider
│   │   ├── types/
│   │   ├── constants/
│   │   └── utils/                    # cn, format-currency, format-date, format-number, string
│   ├── services/
│   │   ├── api/                      # client.ts, endpoints.ts, types.ts, index.ts
│   │   ├── auth/                     # constants.ts, types.ts, index.ts
│   │   └── storage/                  # types.ts, index.ts
│   ├── config/
│   │   ├── app-config.ts
│   │   ├── navigation.ts
│   │   ├── permissions.ts
│   │   └── industry-config.ts
│   ├── mocks/
│   │   ├── data/                     # products, customers, suppliers, invoices, inventory
│   │   ├── handlers/                 # mock-handler.ts, products.ts, index.ts
│   │   └── index.ts
│   └── proxy.ts                      # Next 16 route guard (auth-aware, env gated)
├── .env.example
├── components.json                   # shadcn config (paths point into src/common)
├── eslint.config.mjs
├── MERCHANT_FRONTEND_ARCHITECTURE.md
├── next.config.ts
├── package.json
├── pnpm-lock.yaml
├── postcss.config.mjs
└── tsconfig.json
```

Folders that do not appear above (for example `src/features/products`, `tests/`,
`public/images`, `public/logos`) are created only when there is real content for them.

---

## 3. Responsibility of each top-level folder

### `src/app/` — routing only

Route files, layouts, metadata, loading/error/not-found boundaries and route-level
`suspense`/error wiring. Page files stay thin: they import a public page component
from `features/` or a shared module.

```tsx
// src/app/(merchant)/dashboard/page.tsx
import { DashboardPage } from '@/features/dashboard'

export default function Page() {
  return <DashboardPage />
}
```

The root route `/` renders `FoundationShowcase` from
`common/design-system/showcase`. It is a Phase 1 design-system reference sheet and
will be repurposed once the auth/dashboard flows exist.

### `src/features/` — business modules

Each business capability owns its pages, components, hooks, schemas, types, services,
utils and constants. Features are added when their phase starts (products, customers,
suppliers, quotations, sales-orders, billing, purchases, inventory, warehouses,
payments, deliveries, projects, contractors, reports, staff, settings).

`features/dashboard` currently exists only to prove the app → feature public API
pattern with a Phase 2 placeholder page.

### `src/industries/` — industry-specific extensions

Tiles & Sanitaryware is the only implemented extension. Each extension exposes
configuration and types that describe industry-only concepts (tile units, shade,
caliber, batch stock, sanitaryware variants, serial numbers, warranty). Industry
calculators, schemas and components will live inside the matching module folder in
later phases. Nothing industry-specific belongs in `common/`.

### `src/common/` — shared, business-agnostic foundation

Genuinely reusable design system, components, hooks, providers, generic utils and
types. **`common` must never import from `features`, and must not contain business
logic.** `common/design-system/showcase` is a UI reference sheet that receives all app
values through props so `common` stays independent from `config`.

### `src/services/` — shared service infrastructure

API client, authentication contract and storage contract. Services never import UI
components. Feature-specific API services live in `features/<feature>/services/`.

### `src/config/` — shared configuration

Application metadata, navigation, permissions/roles and industry metadata. Components
must not hardcode navigation or industry details that belong here.

### `src/mocks/` — frontend-first mock foundation

Typed sample datasets and replaceable mock handlers. Mock logic never lives inside UI
components and is not mixed into `services/api`.

---

## 4. Feature module structure

Canonical structure once a feature is built (create only the folders it needs):

```text
features/products/
├── components/        # ProductTable, ProductFormDialog, ...
├── pages/             # ProductsPage (imported by app route)
├── hooks/             # useProducts, useProductFilters
├── services/          # product.service.ts (mock now, real API later)
├── schemas/           # zod schemas (product.schema.ts)
├── types/             # feature types
├── utils/             # feature-only helpers
├── constants/         # feature constants
└── index.ts           # public API — the only entry other modules import
```

Rules:

- `app` and other consumers import only from `@/features/<feature>` (its `index.ts`).
- A feature never imports another feature's private files; if something is shared,
  move it to `common/` or into that feature's public API.
- GST calculations belong in `features/billing`, product validation in
  `features/products`, customer forms in `features/customers`, and so on.

### How to add a new feature

1. Create `src/features/<feature>/` with only the folders you need.
2. Define types and Zod schemas inside the feature.
3. Add a service in `features/<feature>/services/` that calls the mock handler for now.
4. Build page-level component(s) in `features/<feature>/pages/`; compose common
   components (`PageContainer`, `PageHeader`, `DataTable`, `EmptyState`, `Form…`).
5. Export the page from `features/<feature>/index.ts`.
6. Add a thin route in `src/app/(merchant)/dashboard/<feature>/page.tsx` that imports
   the page and sets `metadata`.
7. Add navigation/permission metadata in `config/navigation.ts` and
   `config/permissions.ts` if the module belongs in the menu.

---

## 5. Industry extension architecture

```text
config/industry-config.ts        # Industry IDs, names, descriptions, status
industries/types.ts              # IndustryExtension, IndustryModuleConfig
industries/index.ts              # registry: industryExtensions + getIndustryExtension()
industries/tiles-sanitaryware/
├── index.ts                     # tilesSanitarywareExtension (modules: tiles, sanitaryware)
├── tiles/
│   ├── config.ts                # units (box/piece/sqft) + capabilities
│   ├── types.ts                 # TileUnit, TileStockAttributes
│   └── index.ts
└── sanitaryware/
    ├── config.ts                # units + capabilities (variants, sets, serial, warranty)
    ├── types.ts                 # SanitarywareUnit, SanitarywareVariant
    └── index.ts
```

- `industryConfigs` in `config/industry-config.ts` is the single source of industry
  metadata. `tiles-sanitaryware` is `available`; `medical`, `hardware` and
  `electronics` are `planned`.
- `industryExtensions` registers only implemented extensions. Features integrate
  industry behaviour through the extension registry or explicit composition — never by
  hardcoding an industry inside `common`.
- Industry-specific calculators (box ↔ sqft, piece ↔ box), schemas and components are
  to be added inside the matching industry module in later phases and referenced via
  the extension.

### How to add a new industry

1. Add its metadata to `INDUSTRY_IDS` / `industryConfigs` if it is not there and
   change `status` to `available` when the module is implemented.
2. Create `src/industries/<industry>/` with `types.ts`, `config.ts`, `index.ts`, and
   module folders for each sub-domain (e.g. `tiles/`, `sanitaryware/`).
3. Define module config that implements `IndustryModuleConfig` and declare capabilities
   with explicit booleans.
4. Register the extension in `industries/index.ts`.
5. Feature code reads the active extension from the registry instead of branching on
   raw industry strings.

---

## 6. Common components architecture

### `components/ui/` — shadcn/base-nova primitives

Implemented: `badge`, `button`, `card`, `chart`, `checkbox`, `dialog`,
`dropdown-menu`, `input`, `label`, `popover`, `select`, `separator`, `skeleton`,
`table`, `textarea`, `tooltip`.
(`chart` and `popover` were added in Phase 2 through the shadcn CLI; `chart` brings
Recharts, `popover` uses the existing Base UI primitives.)

- Generated from the `base-nova` registry; built on Base UI + CVA + `cn`.
- Add more with the shadcn CLI when a concrete use case appears
  (`pnpm dlx shadcn@latest add <component>`), not pre-emptively.
- **CLI note (verified with shadcn 4.11 / base-nova):** when the generator runs in this
  project it writes `import { cn } from "cn"` and may try to install a package literally
  named `cn`. After adding a component, fix the import to
  `import { cn } from "@/common/utils/cn"` and remove the accidental `cn` package
  (`pnpm remove cn`). All current components are already fixed.

### `components/forms/` — React Hook Form bindings

`form.tsx` exports `Form` (RHF `FormProvider`), `FormField` (`Controller` wrapper),
`FormItem`, `FormLabel`, `FormControl`, `FormDescription`, `FormMessage` and
`useFormField`. `FormControl` clones its single input child and injects `id`,
`aria-describedby` and `aria-invalid`, so labels, descriptions and errors are wired to
the control automatically.

```tsx
const form = useForm<ProductValues>({ resolver: zodResolver(productSchema) })

<Form {...form}>
  <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
    <FormField
      control={form.control}
      name="name"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Product name</FormLabel>
          <FormControl>
            <Input {...field} />
          </FormControl>
          <FormDescription>Shown on invoices and quotations.</FormDescription>
          <FormMessage />
        </FormItem>
      )}
    />
  </form>
</Form>
```

A working schema-validated example lives in
`common/design-system/showcase/form-demo.tsx`.

### `components/tables/`

- `DataTable<TData>` (`'use client'`): generic typed columns (`id`, `label`, `header`,
  `cell`), required accessible `caption`, loading skeleton rows, empty state, optional
  toolbar slot and a column visibility menu (`DropdownMenuCheckboxItem`, prevents
  hiding the last visible column). Column `cell` render functions are passed inside the
  client boundary.
- `TablePagination`: controlled `page` (1-based), `pageSize`, `totalItems`,
  `onPageChange`, optional `onPageSizeChange`, page-size options from
  `common/constants`. Uses a tokenised native `<select>` for page size.
- Feature tables (e.g. `ProductTable`) are built in the feature by defining columns for
  this generic component — do not put feature columns in `common`.

### `components/layouts/`

- `PageContainer` — max-width-7xl page shell with responsive gutters and vertical rhythm.
- `PageHeader` — page `<h1>`, optional description, optional actions slot.
- Phase 2 added the merchant application shell under `layouts/`: `MerchantLayout`,
  `Sidebar` (`sidebar/`), `Header` (`header/`), `Breadcrumbs`, `ModuleComingSoon`
  and the reusable `ComingSoonDialog` in `feedback/`. See §19 for the full architecture.

### `components/feedback/`

- `EmptyState` — optional icon, title, description, action.
- `LoadingState` — spinner with `role="status"` and configurable label.
- `ErrorState` — `role="alert"` block with optional action.
- `ConfirmationDialog` — controlled dialog for confirm/destructive actions with
  `isConfirming` state.

### Placement rule

A component belongs in `common/` only when it is generic. Product-specific tables,
invoice-specific forms and tile calculators live in their feature or industry folder.

---

## 7. Design system and centralized color management

One permanent brand palette is shared by every ERP industry, Super Admin and Dealer
Portal. Industry modules must never introduce their own primary colors.

### Token files (`src/common/design-system/tokens/`)

| File | Contents |
|---|---|
| `colors.ts` | `brandColors`, `statusColors`, `lightThemeColors`, `darkThemeColors`, `ThemeColors` type |
| `typography.ts` | `fontFamilies`, `fontWeight`, `typographyScale` (pageTitle, sectionHeading, cardTitle, body, supporting, label, helper) |
| `spacing.ts` | `spacingScale`, `layoutSpacing` (gutters, section gap, card padding, field gap) |
| `radius.ts` | `baseRadius` and `radius` scale (must stay in sync with `--radius`) |
| `shadows.ts` | Subtle elevation tokens for non-Tailwind surfaces (e.g. chart tooltips) |
| `index.ts` | Barrel export |

### Approved palette (light theme)

| Role | Token (CSS) | Value |
|---|---|---|
| Brand primary | `--brand-primary` / `--primary` | `#2563EB` |
| Brand secondary | `--brand-secondary` / `--secondary` | `#06B6D4` |
| Brand navy | `--brand-navy` | `#0F172A` |
| Background | `--background` | `#F8FAFC` |
| Surface | `--card` | `#FFFFFF` |
| Border / input | `--border` / `--input` | `#E2E8F0` |
| Heading / strong text | `--foreground` | `#0F172A` |
| Body text | `--body` | `#334155` |
| Muted text | `--muted-foreground` | `#64748B` |
| Success | `--success` | `#16A34A` |
| Warning | `--warning` | `#D97706` |
| Error | `--destructive` | `#DC2626` |
| Info | `--info` | `#2563EB` |

Additional semantic variables: `--muted`, `--accent`, `--popover`, `--ring`,
`--chart-1…5`, `--sidebar-*`, and `*-foreground` pairs for contrast on filled surfaces.

Custom tokens added beyond the original list: `--body` (body copy), `--success`,
`--warning`, `--info` (+ `-foreground` variants), `--destructive-foreground`, and
`--chart-*` values derived from the brand/status palette.

### Theme files (`src/common/design-system/themes/`)

- `light-theme.ts` — `lightTheme` (`name`, semantic color map, brand map) and
  `AppTheme` type.
- `dark-theme.ts` — `darkTheme` with navy-based surfaces and adjusted semantic colors
  for contrast (lighter primary/ring, lighter status colors, dark foregrounds on
  filled buttons).
- `index.ts` — `themes`, `DEFAULT_THEME` (`light`).

**Source-of-truth note:** runtime styling reads the CSS variables in
`src/app/globals.css`. The TypeScript token files mirror those values for JS consumers
(charts, viewport `themeColor`, future canvas/SVG work). When a palette value changes,
update `globals.css` and the matching token file together.

### How components must use colors

- Use semantic Tailwind utilities: `bg-primary`, `text-primary-foreground`,
  `bg-card`, `text-muted-foreground`, `border-border`, `text-success`,
  `bg-destructive/10`, `ring-ring/50`, `bg-brand-primary`, etc.
- Never hardcode hex codes or raw palette classes (`bg-[#2563EB]`, `text-white`,
  `bg-black`) in components. Raw values are allowed only inside token definitions,
  `globals.css`, and explicitly documented reference visuals such as the swatches in
  `design-system/showcase/color-tokens.tsx`.
- Keep `brand-*` tokens for brand identity (logo marks, swatches). Use semantic
  `primary/secondary/foreground/...` tokens for UI so dark mode adapts.

---

## 8. CSS variables and Tailwind mapping

`src/app/globals.css` is the single stylesheet entry:

1. `@import 'tailwindcss'`, `tw-animate-css`, `shadcn/tailwind.css`.
2. `@custom-variant dark (&:is(.dark *));` — class-based dark mode.
3. `@theme inline { … }` maps CSS variables to Tailwind utilities:
   - `--color-background`, `--color-foreground`, `--color-body`, `--color-card`,
     `--color-popover`, `--color-primary`, `--color-secondary`, `--color-muted`,
     `--color-accent`, `--color-destructive`, `--color-success`, `--color-warning`,
     `--color-info` (+ matching `-foreground` colors), `--color-border`,
     `--color-input`, `--color-ring`, `--color-chart-1…5`, `--color-sidebar-*`,
     `--color-brand-primary/secondary/navy`.
   - `--font-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif`.
   - `--radius-sm…4xl: calc(var(--radius) * factor)`, base `--radius: 0.625rem`.
4. `:root { … }` holds the light theme values and `color-scheme: light`.
5. `.dark { … }` holds the dark theme overrides and `color-scheme: dark`.
6. `@layer base` applies `border-border`, `outline-ring/50`, `bg-background`,
   `font-sans`, `text-foreground` to `body`.

### Theme strategy

- `next-themes` with `attribute="class"`, `defaultTheme="light"`, `enableSystem={false}`,
  `storageKey="merchant-erp-theme"`, `disableTransitionOnChange`. Light-first by
  default; setting the theme to `dark` adds `.dark` to `<html>` and all tokens switch
  without component edits. No theme toggle/settings UI in Phase 1.
- Inter is loaded in `src/app/layout.tsx` as `--font-inter` and applied through
  `font-sans`; use `font-mono` for token/technical text.
- The root layout uses `Metadata` (template `%s · Merchant ERP`) and `Viewport`
  (`colorScheme: 'light dark'`, `themeColor` from theme tokens).

---

## 9. Component creation guidelines

- TypeScript only; props typed explicitly; avoid `any`.
- Use `cva` variants for components with visual variants (see `button.tsx`,
  `badge.tsx`); reuse existing primitives instead of duplicating them.
- Compose classes with `cn` from `@/common/utils/cn`.
- For link-styled actions use `buttonVariants()`:
  `<Link href="…" className={cn(buttonVariants({ variant: 'outline' }))}>`.
- Base UI components accept a `render` prop to change the rendered element
  (e.g. `DialogPrimitive.Close render={<Button … />}`); use it rather than nesting
  interactive elements.
- Accessibility: semantic landmarks, labelled form controls (`Label htmlFor` /
  `FormLabel`), `sr-only` text for icon-only buttons, `aria-label` for icon-only
  controls, `TableCaption` / `caption` on tables, focus rings via `focus-visible`.
- Spacing via Tailwind scale + gap utilities; page rhythm through `PageContainer` and
  `PageHeader`; avoid one-off arbitrary spacing values.
- Icons come from `lucide-react`; do not use emojis as icons.
- Prefer server components. Add `'use client'` only for hooks, event handlers, context,
  Base UI wrappers or browser APIs.
- Keep `common` components free of feature imports and business rules.

---

## 10. Services architecture

### `services/api/`

- `types.ts` — `HttpMethod`, `QueryParams`, `ApiRequestOptions` (extends `RequestInit`
  minus body/method/headers, adds `body` as `unknown`), `ApiErrorBody`,
  `PaginatedResponse<T>`.
- `client.ts` — `ApiClient` class + `apiClient` singleton:
  - Base URL from `appConfig.apiBaseUrl` (`NEXT_PUBLIC_API_URL`, empty = same origin).
  - Query serialization (skips `null`/`undefined`, repeats arrays), JSON body default
    with `Content-Type`, raw body passthrough for `FormData`, `Blob`, `URLSearchParams`,
    `string`, `ArrayBuffer`, typed arrays and `ReadableStream`.
  - `get/post/put/patch/delete` helpers, `204` handling, `ApiError` with `status`,
    `code`, `details`, `cause`.
- `endpoints.ts` — `buildEndpoint(template, params)` for `:param` templates. No backend
  routes are invented here; concrete endpoint templates are added by feature services
  when the backend contract exists.
- `index.ts` — public exports.

### `services/auth/`

Contracts only — no mock authentication is implemented or faked.

- `constants.ts` — `SESSION_COOKIE_NAME` (used by the proxy guard).
- `types.ts` — `AuthUser`, `AuthSession`, `LoginCredentials` (role from
  `config/permissions`, optional `IndustryId`).
- `index.ts` — `AuthService` interface (`login`, `logout`, `getSession`).

### `services/storage/`

Contracts for future file storage (product images, invoices, imports):
`StoredFile`, `UploadOptions`, `StorageAdapter` (`upload`, `remove`, `getUrl`).
No concrete adapter or `localStorage` persistence exists.

Feature-specific services live in `features/<feature>/services/` and are the only
place allowed to define calls for that module.

---

## 11. Configuration architecture

- `config/app-config.ts` — `appConfig`: name, shortName, description, version, locale
  (`en-IN`), currency (`INR`), `apiBaseUrl`, `defaultIndustryId`, route map
  (`home`, `dashboard`, `login`, `forgotPassword`).
- `config/navigation.ts` — `merchantNavigation` sections (Overview, Sales,
  Purchases & Inventory, Finance, Relationships, Insights, Administration) with item
  `id`, `label`, `href` (`/dashboard/...`), description, Lucide `icon` and required
  permission. `findNavigationItem(pathname)` resolves the active item. This drives the
  Phase 2 sidebar/header instead of hardcoding links in components.
- `config/permissions.ts` — `ROLES` (`super_admin`, `merchant_owner`,
  `merchant_manager`, `merchant_staff`, `dealer`) and `PERMISSIONS` in
  `resource:action` form plus `Role` / `Permission` types. No role-permission backend
  or enforcement is implemented in Phase 1.
- `config/industry-config.ts` — `INDUSTRY_IDS`, `IndustryConfig`,
  `industryConfigs`, `DEFAULT_INDUSTRY_ID`, `getIndustryConfig`.

---

## 12. Mock architecture

```text
mocks/
├── data/       # mockProducts, mockCustomers, mockSuppliers, mockInvoices, mockInventory
├── handlers/   # mock-handler.ts, products.ts, index.ts
└── index.ts
```

- Data files export typed interfaces and sample records (Tiles & Sanitaryware-relevant
  products, customers, suppliers, GST invoices and batch inventory; all amounts in INR).
- `defineMockHandler(resolver, { delayMs })` wraps a resolver with optional delay to
  exercise loading states; `mockDelay(ms)` and `MockContext` are exported.
- `mockHandlers` registry exposes `products.list` and `products.get` as the pattern for
  future modules.
- Mock handlers are the replaceable seam for real APIs: a feature service can call
  `mockHandlers.products.list()` now and switch to `apiClient` later without changing
  UI code. Mock data is never imported into production service infrastructure.

---

## 13. TypeScript and import conventions

- Alias: `@/*` → `./src/*` in `tsconfig.json`. `components.json` aliases:
  `components → @/common/components`, `ui → @/common/components/ui`,
  `utils → @/common/utils/cn`, `lib → @/common/utils`, `hooks → @/common/hooks`.
- Import examples:

```tsx
import { Button } from '@/common/components/ui/button'
import { DataTable } from '@/common/components/tables'
import { formatCurrency } from '@/common/utils/format-currency'
import { apiClient } from '@/services/api'
import { appConfig } from '@/config/app-config'
import { DashboardPage } from '@/features/dashboard'
```

- Barrels (`index.ts`) are public APIs for features, industries, and grouped folders
  (`forms`, `tables`, `layouts`, `feedback`, `design-system`, `utils`,
  `providers`, `services/api`, `mocks`). UI primitives are imported directly
  (`@/common/components/ui/button`) following shadcn convention.
- Shared types: `common/types` (`Identifier`, `Nullable<T>`, `SortDirection`,
  `SelectOption<T>`); service types stay in `services/*/types.ts`; feature types stay
  in the feature.

### Dependency direction

```text
app ─────────▶ features ──────▶ common
 │                 │
 │                 ├──────────▶ services
 │                 └──────────▶ industries (via registry / explicit interfaces)
 ├──────────────▶ config, common
services ───────▶ config (app-config), types only
industries ─────▶ config/industry-config (types)
common ─────────▶ common only  (never features, never industries, never config)
```

- `common` never imports `features` or `industries`; showcase components accept app
  values as props.
- **Documented shell exception (Phase 2):** the merchant shell under
  `common/components/layouts/` reads the pure leaf config modules
  (`config/navigation`, `config/app-config`) and the `services/workspace` types.
  Navigation config carries Lucide icon components, so it is imported inside the
  client shell rather than passed from a Server Component. Generic `ui/`, `feedback/`
  and `tables/` primitives stay config-free.
- `services` never import UI components.
- Avoid circular imports; pass shared values through props or leaf modules.

---

## 14. Routes, proxy and security

### Route groups

- `(auth)`: `src/app/(auth)/layout.tsx` — centered auth shell with brand link;
  `/login` and `/forgot-password` are placeholders stating authentication is not
  implemented in Phase 1.
- `(merchant)`: `src/app/(merchant)/layout.tsx` — placeholder merchant shell (sidebar
  and header arrive in Phase 2); `/dashboard` renders
  `features/dashboard/pages/dashboard-page.tsx` with a Phase 2 placeholder state.
- Root `/` renders the design-system foundation reference.
- Global boundaries: `loading.tsx`, `error.tsx` (client boundary using `ErrorState`
  and `reset`), `not-found.tsx`.

### Route guard (`src/proxy.ts`)

- Next.js 16 proxy convention (replaces `middleware.ts`).
- Matcher: `/dashboard/:path*`, `/login`, `/forgot-password`.
- Inactive by default (`NEXT_PUBLIC_AUTH_ENABLED !== 'true'`). When enabled it fails
  closed: protected paths without a `SESSION_COOKIE_NAME` cookie redirect to
  `/login?next=<path>`; auth routes with a cookie redirect to `/dashboard`. Cookie
  presence is only a first gate — server functions must re-verify sessions and
  authorisation once auth is implemented.

### Security headers (`next.config.ts`)

`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
`Strict-Transport-Security: max-age=63072000`, `X-Frame-Options: SAMEORIGIN`,
`Permissions-Policy: camera=(), microphone=(), geolocation=()`. TypeScript build
errors are no longer ignored (`ignoreBuildErrors` removed). `images.unoptimized` is
retained from the starter.

### Environment variables (`.env.example`)

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend base URL (empty = same-origin) |
| `NEXT_PUBLIC_AUTH_ENABLED` | Enables the `/dashboard` proxy guard once sessions exist |

Never commit real secrets. `.gitignore` ignores `.env*` except `.env.example`.

---

## 15. Code quality standards

- Scripts: `pnpm dev`, `pnpm build`, `pnpm start`, `pnpm lint` (`eslint .`),
  `pnpm typecheck` (`tsc --noEmit`), `pnpm test` (`vitest run`, added in Phase 4).
- ESLint 9 flat config (`eslint.config.mjs`) extends
  `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`.
- TypeScript `strict: true`; no `any`, no unused imports, no duplicate utilities.
- Naming: files kebab-case, components PascalCase, hooks `use-*`, types/interfaces
  PascalCase, constants `SCREAMING_SNAKE_CASE`, route folders lowercase (App Router).
- Keep route files thin, components small, business rules inside features.

---

## 16. Integrating the backend later

1. Finalize API contracts per module and add endpoint templates in that feature's
   service using `buildEndpoint` + `apiClient`.
2. Set `NEXT_PUBLIC_API_URL` (and keep secrets server-side).
3. Implement `AuthService` (real cookie/session handling) and align
   `SESSION_COOKIE_NAME` with the backend session cookie; enable
   `NEXT_PUBLIC_AUTH_ENABLED=true`; verify the guard and re-check authorisation in
   server functions/route handlers.
4. Replace `mockHandlers` usage inside feature services with `apiClient` calls; keep
   mocks for tests/storybook-like previews if useful.
5. Implement a `StorageAdapter` (e.g. Vercel Blob) when uploads are required.
6. Move data fetching to server components/route handlers as each feature is built;
   pass data into client tables/forms.
7. Keep `services/api` free of UI and feature logic.

---

## 17. Phase 1 verification

| Check | Command | Result |
|---|---|---|
| ESLint | `pnpm lint` | Pass (0 errors, 0 warnings) |
| TypeScript | `pnpm typecheck` | Pass |
| Production build | `pnpm build` | Pass (routes `/`, `/dashboard`, `/login`, `/forgot-password`, `/_not-found`) |
| Browser smoke test | `/`, `/dashboard`, `/login`, `404` | Render verified at desktop and mobile widths |
| Interactions | Form validation (Zod + RHF), confirmation dialog, dropdown/column menu component | Verified in browser |
| Theme | `.dark` token switch | Verified visually in browser |

Not verified/implemented in Phase 1: real authentication, API calls, storage,
role-permission enforcement, tests (no test runner installed yet), dashboard/sidebar/
header UI, any business module.

---

## 18. Phase 2 readiness (delivered — see §19)

The foundation is ready for Phase 2 (Sidebar, Header, Dashboard):
navigation and permission metadata already exist in `config/navigation.ts` and
`config/permissions.ts`, layouts/feedback/table/form primitives are in place, the
merchant route group and `/dashboard` feature entry point are wired, and the design
system is token-driven. Phase 2 should add the merchant shell inside
`(merchant)/layout.tsx`, build dashboard widgets under `features/dashboard`, and avoid
touching the shared token definitions except for additive tokens.

---

## 19. Phase 2 — Merchant application shell & dashboard

Phase 2 delivers the shared shell that every retail merchant industry will use, plus
the first industry dashboard (Tiles & Sanitaryware) rendered from mock data. Every
other module is routed to a coming-soon placeholder instead of a 404.

### 19.1 Application shell architecture

```text
src/app/(merchant)/
├── layout.tsx                  # Server Component: loads shell data + sidebar cookie
└── dashboard/
    ├── page.tsx                # Thin route → <DashboardPage /> + metadata
    └── [...slug]/page.tsx      # Routed coming-soon placeholder for planned modules

src/common/components/layouts/
├── merchant-layout.tsx        # 'use client' shell: skip link + sidebar + header + main
├── breadcrumbs.tsx             # Pathname-driven trail from config/navigation
├── module-coming-soon.tsx      # Server-rendered placeholder panel for planned modules
├── header/
│   ├── header.tsx              # Sticky header: toggles, breadcrumbs, search, menus
│   ├── global-search.tsx       # Ctrl/⌘K search dialog over mock index
│   ├── notification-menu.tsx   # Popover panel with read/unread state (local)
│   ├── help-menu.tsx           # Help dropdown + keyboard shortcuts dialog
│   └── user-menu.tsx           # Avatar, name, role, profile dropdown
├── sidebar/
│   ├── sidebar.tsx             # Desktop <aside> + mobile Dialog drawer
│   ├── sidebar-context.tsx     # collapsed / mobileOpen state + cookie persistence
│   ├── sidebar-header.tsx      # Brand, industry label, business switcher
│   ├── sidebar-menu.tsx        # Sections, expandable groups, active resolution
│   ├── sidebar-item.tsx        # Link + active state + collapsed tooltips
│   └── sidebar-footer.tsx      # Help & support + app version
├── page-container.tsx          # (Phase 1) reused by every page
├── page-header.tsx             # (Phase 1) reused by future module pages
└── index.ts                    # Public exports for the shell

src/services/workspace/
├── types.ts                    # WorkspaceShellData, WorkspaceBusiness, SearchItem, …
├── workspace.service.ts        # getWorkspaceShell() → mock handler (API later)
└── index.ts
```

- `(merchant)/layout.tsx` awaits `getWorkspaceShell()` and `cookies()` (Next.js 16
  async APIs), reads `merchant-erp-sidebar` to restore the collapsed state, and
  renders `<MerchantLayout shell={shell}>`.
- `MerchantLayout` is the only client boundary for the shell. Page content stays a
  Server Component and is passed through as `children`, so the dashboard is still
  server-rendered.
- Layout state lives in `SidebarProvider` (React context): `collapsed` (desktop,
  persisted in a cookie) and `mobileOpen` (drawer, transient). The provider is not a
  data store — no sidebar data is fetched client-side.
- A "Skip to main content" link and `<main id="merchant-main">` landmark wrap every
  merchant page.

### 19.2 Sidebar architecture

- **Desktop (`lg+`)**: sticky `h-svh` `<aside>` with `w-72` (expanded) or `w-20`
  (icon rail), width transition disabled under `prefers-reduced-motion`.
- **Collapsed mode**: only icons remain; each item is wrapped in a Base UI `Tooltip`
  (side `right`) naming the module and marking coming-soon entries. The brand tile
  and an icon-only business switcher stay visible.
- **Mobile / tablet (`<lg`)**: the same `SidebarContent` renders inside the existing
  `Dialog` primitive as a left drawer (`w-72`, `max-w-[85vw]`, full-height) with a
  dimmed overlay, focus trap, Esc to close and a close button in the header. Selecting
  a link closes the drawer.
- **Menu groups**: sections render as expandable groups in expanded mode
  (`aria-expanded` + `aria-controls`, chevron rotates) with local open/closed state
  held by `SidebarMenu`, so group state survives client-side navigation because the
  layout never remounts. In collapsed mode headings become hairline dividers and
  groups stay open.
- **Active state**: `findNavigationItemByPath()` resolves the current item (exact
  match, then longest href prefix), which drives `aria-current="page"` and the
  primary-tinted active style. Coming-soon entries show a small "Soon" label in
  expanded mode and stay fully navigable.
- **Sidebar data**: business profile, industry label and the branch list come from
  `WorkspaceShellData`; the branch list is a switcher placeholder (current business
  checked, other branches disabled with a "Soon" label).

### 19.3 Header architecture

- Sticky `h-16` header, `bg-card/85` with backdrop blur, single row:
  mobile nav trigger (`lg:hidden`), current page title (`md:hidden`), desktop sidebar
  toggle with tooltip (`hidden lg:grid`), vertical separator, `Breadcrumbs`, then a
  right-aligned cluster: global search, help, notifications, separator, user menu.
- **Breadcrumbs** (`breadcrumbs.tsx`): derived from `getNavigationBreadcrumbs()` —
  `Dashboard › Section › Module`; the section is an unlinked label and the final
  crumb is `aria-current="page"`. Unknown paths fall back to title-cased segments.
- **Global search** (`global-search.tsx`): a button styled as an input on `md+` and
  an icon button on mobile, both opening a Dialog command palette. `Ctrl/⌘+K` opens
  it from anywhere. The input is a `role="combobox"` wired to a `role="listbox"` via
  `aria-activedescendant`; `ArrowUp/Down` move the highlight, `Enter` navigates and
  the clear button resets the query. Empty query shows "Jump to" pages; typed queries
  filter the mock index (pages + sample products, customers and invoices). The footer
  states the index is demo data. IME composition is respected before handling Enter.
- **Notifications** (`notification-menu.tsx`): Base UI Popover anchored to a bell
  button with an unread count badge (`aria-label` reports the count). Read/unread is
  local state seeded from mock notifications; clicking an item toggles read state,
  "Mark all as read" clears the badge, and "View all notifications" opens the
  coming-soon dialog. The list scrolls within a capped height.
- **Help** (`help-menu.tsx`): dropdown with Help centre / Contact support (both open
  `ComingSoonDialog`) and Keyboard shortcuts (opens a dialog listing the shortcuts
  that actually work).
- **User menu** (`user-menu.tsx`): avatar initials via `getInitials`, name + role on
  `lg+`, dropdown with Profile, Account settings, Business settings and a destructive
  Log out entry. Every entry opens `ComingSoonDialog` with contextual copy — there is
  no mock auth and no fake logout.
- `ComingSoonDialog` (`common/components/feedback/coming-soon-dialog.tsx`) is the
  single placeholder interaction used by quick actions, header menus and sidebar
  support: `intent` (title + description) in, `onClose` out, built on the existing
  `Dialog`.

### 19.4 Navigation configuration

- `config/navigation.ts` is the single source of truth. Groups: Overview, Sales
  (Customers, Quotations, Sales Orders, Invoices, Deliveries), Products & Inventory
  (Products, Categories, Inventory, Warehouses, Stock Transfers), Purchases
  (Suppliers, Purchases, Purchase Orders), Business Management (Projects, Contractors,
  Payments, Reports) and Administration (Staff, Settings).
- Each `NavigationItem` carries `id`, `label`, `href`, `description`, `icon`
  (Lucide), `permission` and `status: 'available' | 'coming-soon'`. Only Dashboard is
  `available`; the rest are routed placeholders.
- Helpers: `getMerchantNavigation(industryId)` (merges industry additions),
  `getAllNavigationItems()`, `findNavigationItemByHref()`,
  `findNavigationItemByPath()`, `getNavigationSectionForItem()` and
  `getNavigationBreadcrumbs()`.
- Sidebar, breadcrumbs, header title fallback and global search all read from these
  helpers — no component duplicates the item list.
- `config/permissions.ts` gained `categories*`, `invoices*`, `purchase-orders*` and
  `stock-transfers*` permissions for the new entries; existing keys were kept.
- **Placeholder routing**: `dashboard/[...slug]/page.tsx` resolves the slug to a
  `coming-soon` navigation item (`generateMetadata` uses its label/description) and
  renders `ModuleComingSoon`; unknown or non-placeholder paths call `notFound()`.
  Placeholder pages keep the active sidebar item and full breadcrumb trail.

### 19.5 Dashboard feature structure

```text
src/features/dashboard/
├── components/
│   ├── dashboard-overview.tsx    # Server: greeting, business/showroom, date
│   ├── quick-actions.tsx         # Client: Create Invoice / Add Product / … dialogs
│   ├── dashboard-stats.tsx       # Server: stat card grid + DashboardStatCard
│   ├── sales-overview.tsx        # Client: time filter + Recharts area chart
│   ├── recent-invoices.tsx       # Server: table with payment-status badges
│   ├── low-stock-products.tsx    # Server: stock list with level bars
│   ├── top-selling-products.tsx  # Server: ranked list with relative value bars
│   └── recent-activities.tsx     # Server: two-column activity feed
├── pages/dashboard-page.tsx      # Async RSC: getDashboardOverview() → compose
├── services/dashboard.service.ts # getDashboardOverview()
├── types/dashboard.types.ts      # DashboardOverview + widget contracts
└── index.ts
```

- Widgets are Server Components except `SalesOverview` (filter state + Recharts) and
  `QuickActions` (dialog state). Layout: welcome → 6 stat cards (`sm:2`, `xl:3`
  columns) → two-column area (`lg:3` grid: left column Sales + Recent invoices,
  right column Top selling + Low stock) → full-width Recent activity.
- **Sales overview**: segmented filter (Today / 7 Days / 30 Days / 12 Months) with
  `aria-pressed`; summary shows total, % change vs previous period, previous total,
  bill count and average bill, all derived in the mock handler. The chart uses the
  shadcn `ChartContainer` with `--chart-1` tokens, an area fill, dashed cursor and a
  tooltip formatted with the shared currency helper. It carries an `aria-label` and
  the `key={range}` remounts the series when the filter changes.
- Offering widgets use only design tokens (`bg-primary/10`, `text-success`, etc.);
  no raw hex values in components. Currency uses `formatCurrency` (new optional
  `fractionDigits`) and `formatCompactCurrency` for axis ticks; dates use
  `formatDate` / new `formatLongDate`.

### 19.6 Mock dashboard service architecture

```text
src/mocks/data/dashboard.ts     # Mock stats, 4 sales series, invoices, low stock,
                                # top selling, activities (typed, no derived totals)
src/mocks/data/workspace.ts     # Business profile, branches, user, notifications
src/mocks/handlers/dashboard.ts # Derives totals, averages, deltas, greeting, date
src/mocks/handlers/workspace.ts # Builds shell payload + demo search index
src/mocks/handlers/index.ts     # Registers dashboard.overview and workspace.shell
```

- `features/dashboard/services/dashboard.service.ts` and
  `services/workspace/workspace.service.ts` simply call the registered mock handlers;
  swapping in `apiClient` calls later leaves components unchanged.
- Derived values (sales totals, average bill, % change, time-of-day greeting in IST)
  are computed in the handler, not hardcoded in mock arrays or UI.
- Mock files own their own types; feature types mirror the returned contract and the
  service return annotation keeps them in sync at compile time.

### 19.7 Responsive design conventions

| Breakpoint | Shell | Dashboard |
|---|---|---|
| `< sm` (mobile) | Sidebar hidden; Dialog drawer via header menu button; compact header title; icon search | Quick actions 2×2 grid; stat cards 1 column; all widgets stacked; tables scroll horizontally inside `Table` container; no page-level horizontal overflow |
| `sm–md` | Same drawer; search field appears as styled input | Stats 2 columns; activity feed 2 columns from `sm` |
| `md–lg` | Drawer; breadcrumbs replace the compact title | Same as above |
| `lg+` | Sticky expanded/collapsed sidebar; collapse toggle in header | Sales/Invoices share a 2/3 column, Top selling/Low stock the 1/3 column; stat cards 3 columns from `xl` |

Verified viewports: 390, 820, 1280 and 1440 px. `documentElement.scrollWidth` equals
the viewport width at 390, 820, 1280 and 1440.

### 19.8 Industry extension points

- `industryNavigation` in `config/navigation.ts` maps an `IndustryId` to extra
  `NavigationSection[]`. Matching section ids append items; new ids append sections.
  The lookup is `getMerchantNavigation(business.industryId)` — the shell and
  breadcrumbs never branch on a raw industry string.
- Industry dashboards follow the pattern of `features/dashboard`: an industry-specific
  feature (e.g. `features/medical-dashboard`) or an `industries/<industry>/` widget
  set plugs into the same `MerchantLayout` and `PageContainer`. Shared widgets stay in
  `features/dashboard`; nothing tiles-specific lives in `common`.
- Industry labels shown in the sidebar come from `WorkspaceShellData.business`
  (`config/industry-config.ts` is the source of truth for the metadata).

### 19.9 Phase 2 verification

| Check | Command / method | Result |
|---|---|---|
| ESLint | `pnpm lint` | Pass (0 errors) |
| TypeScript | `pnpm exec tsc --noEmit` | Pass |
| Production build | `pnpm build` | Pass (`/dashboard` and `/dashboard/[...slug]` dynamic; `/` static) |
| Dashboard route | Browser, 1440 / 1280 / 820 / 390 px | Renders from mock service |
| Sidebar | Collapse/expand, cookie persistence after reload, tooltip in rail, group expand/collapse | Verified in browser |
| Mobile drawer | Opens from header, overlay, closes on navigation | Verified at 390 px |
| Active states / breadcrumbs | Navigate Dashboard → Invoices → Products via sidebar and search | Verified; trail and `aria-current` correct |
| Search | Ctrl+K, type "tile", Arrow keys, Enter, clear button | Verified; navigates to resolved route |
| Notifications | Open panel, mark all as read, view-all dialog | Verified; badge updates |
| Menus | Profile dialog, keyboard shortcuts dialog, business switcher | Verified |
| Dashboard filter | Today / 7 Days / 30 Days / 12 Months | Verified; totals and chart update |
| Quick actions | Create Invoice → coming-soon dialog | Verified |
| Custom 404 | `/dashboard/not-a-module` | Renders not-found UI (streamed route, body contains 404) |
| Theme | `.dark` class applied manually | Tokens render correctly in dark |

### 19.10 Phase 2 limitations / remaining work

- All module routes other than `/dashboard` render the coming-soon placeholder; no
  CRUD, billing, GST, purchase or inventory workflows exist yet.
- Notification read state and sidebar group state are client-side only (reset on
  reload / full refresh, as expected for mock data).
- Search covers navigation plus sample mock records; it is not a database search.
- The theme provider still defaults to light with no visible switcher (Phase 1
  behaviour); dark tokens are wired and verified manually.
- Real authentication, role-based permission filtering of the sidebar and API
  integration remain for later phases. The proxy guard stays inactive until
  `NEXT_PUBLIC_AUTH_ENABLED=true`.
- No test runner is installed; verification was performed with lint, typecheck,
  production build and browser walkthroughs.

Phase 3 built on this foundation instead of extending `/dashboard/*`: every business
module now lives at its own top-level route inside the `(merchant)` route group, the
navigation items were flipped to `available`, and the coming-soon catch-all still
serves the two unfinished modules (see §20).

---

## 20. Phase 3 — Business modules on a shared mock database

### 20.1 What was added

- **Routes** (all inside `src/app/(merchant)/` so they inherit the Phase 2 shell):
  - `/products`, `/products/new`, `/products/[id]`, `/products/[id]/edit`,
    `/products/categories`
  - `/customers`, `/customers/new`, `/customers/[id]`, `/customers/[id]/edit`
  - `/suppliers`, `/suppliers/new`, `/suppliers/[id]`, `/suppliers/[id]/edit`
  - `/quotations`, `/quotations/new`, `/quotations/[id]`, `/quotations/[id]/edit`
  - `/sales-orders`, `/sales-orders/new`, `/sales-orders/[id]`,
    `/sales-orders/[id]/edit`
  - `/invoices`, `/invoices/new`, `/invoices/[id]`, `/invoices/[id]/edit`
  - `/purchases`, `/purchases/new`, `/purchases/[id]`, `/purchases/[id]/edit`
  - `/inventory`, `/inventory/adjustments`, `/inventory/movements`
  - `/warehouses`, `/warehouses/new`, `/warehouses/[id]`, `/warehouses/[id]/edit`,
    `/stock-transfers`, `/stock-transfers/new`, `/stock-transfers/[id]`
  - `/tiles`, `/sanitaryware` (Tiles & Sanitaryware industry modules)
  - `/projects`, `/projects/new`, `/projects/[id]`, `/projects/[id]/edit`
  - `/deliveries`, `/deliveries/[id]`
  - `/payments`, `/payments/received`, `/payments/made`, `/payments/new`
  - `/reports`, `/staff`, `/settings`
  - Still coming soon (routed placeholder under `/dashboard/[...slug]`):
    `/dashboard/purchase-orders`, `/dashboard/contractors`.
- **Feature folders** under `src/features/` — each owns its `components/`, `pages/`,
  `schemas/`, `services/`, `types/`, `utils/` as needed and exposes a public API via
  `index.ts`: `products`, `categories`, `customers`, `suppliers`, `quotations`,
  `sales-orders`, `billing` (GST invoices + calculation utilities),
  `purchases`, `inventory`, `warehouses` (warehouses + stock transfers),
  `tiles`, `sanitaryware`, `projects`, `deliveries`, `payments`, `reports`,
  `staff`, `settings`.
- **Shared mock database** (`src/mocks/db.ts`, `src/mocks/react.ts`,
  `src/mocks/numbering.ts`) plus seed datasets under `src/mocks/data/`.
- **Common building blocks** (business-agnostic): `Field` form wrapper,
  `NativeSelect`, `StatCard`, `StatusBadge`, `DetailList`, `FormSection`,
  `ActionMenu`, `ListToolbar`, `PrintableSheet`, `InlineAlert`, `useListController`
  (search/filter/sort/pagination), `useZodForm`, and optional sorting in `DataTable`.
- **Industry utilities**: tile unit conversion, tile stock formatting and the room
  estimator in `src/industries/tiles-sanitaryware/tiles/utils/`; product specs
  (`TileProductSpec`, `SanitarywareProductSpec`) and constants in the industry
  extension folders.
- **Images**: generated product packshots in `public/images/products/`.

### 20.2 Mock database and service architecture

- `src/services/mock-store/observable-store.ts` is a framework-agnostic observable
  store; `src/mocks/db.ts` creates one `mockDb` with every module's collection and
  exposes `getSnapshot()`, `subscribe()`, `mutate(recipe)` and `reset()`.
  `mutate` deep-clones the current snapshot, applies the recipe and publishes the
  new snapshot so `useSyncExternalStore` selectors rerender.
- `src/mocks/react.ts` exports `useMockDb(selector)`: client components select stable
  slices (`state => state.products`) and derive filtered/paginated views with
  `useMemo` + `useListController`.
- Every feature has a typed service object (`productService`, `invoiceService`,
  `paymentService`, `deliveryService`, …) with async methods that mutate `mockDb`
  inside `mutate`. **Replacing a mock service with real API calls means rewriting
  only that `services/*.service.ts` file** and switching the page reads from
  `useMockDb` to server data — components depend on the types and service contract,
  not on seed data.
- `src/mocks/numbering.ts` generates document numbers as `PREFIX-YYYY-0001` using
  the prefixes in business settings and per-document sequences; each service keeps
  its own sequence (`invoice`, `quotation`, `salesOrder`, `purchase`, `payment`,
  `delivery`, `project`, `transfer`, `adjustment`).
- Mock data lives only in the browser session. **A full page reload restores the
  seed data**; this is intentional and nothing is presented as persistent backend
  storage. No `localStorage` is used for business data.
- Phase 2's dashboard handler/data are intentionally untouched; the workspace search
  index now points at the real product, customer and invoice detail routes.

### 20.3 Connected mock workflows

- Quotation → Sales Order (`salesOrderService.createFromQuotation`) copies lines,
  discounts, GST treatment and customer; locks the quotation as `converted`.
- Sales Order → Delivery (`deliveryService.createFromSalesOrder`) copies pending
  lines; recording delivered quantities issues stock from the primary warehouse lots,
  writes `sale` movements and derives the delivery (`partially-delivered` /
  `delivered`) and sales order status.
- Sales Order → GST Invoice (`salesOrderService.createInvoice`) copies lines at
  current GST treatment, links both documents and moves a confirmed order to
  processing.
- Purchase → Inventory: confirming a draft purchase
  (`purchaseService.confirm` / create with `confirmed`) calls
  `receivePurchaseIntoStock`, which creates/merges primary-warehouse lots and writes
  `purchase` movements. Tile lots from purchases are created as an `UNASSIGNED`
  shade/caliber lot per batch so they are never merged with tagged lots.
- Payment → Outstanding: `paymentService.create` validates party, document status
  and outstanding balance, then appends to the single payment ledger. Invoice paid
  amount/status, purchase paid amount, sales order advance, customer outstanding and
  supplier payable are all **derived** from that ledger via payment selectors, so a
  receipt immediately updates invoices, customers, reports and purchase pages.
- Stock adjustment / stock transfer / counter sale → Inventory: all go through
  `features/inventory/services/stock-ledger.ts`, updating lot balances and appending
  movement entries (`adjustment-*`, `damage`, `transfer-out`, `transfer-in`, `sale`).
- Stock transfer state machine: Draft → In Transit → Received (or Cancelled). Dispatch
  deducts from source lots; receive adds to matching destination lots; cancelling an
  in-transit transfer returns stock to the source. Source and destination must differ.
- Sales order status machine lives in `SALES_ORDER_TRANSITIONS`; delivery, stock
  transfer and project statuses have explicit transition maps too. Invalid jumps are
  rejected by the services.

### 20.4 Industry-specific implementation

- **Tiles** (`industries/tiles-sanitaryware/tiles`): `TileProductSpec` carries size,
  finish, colour, design, collection, pieces/sqft/sqm per box, shade/caliber flags.
  Conversions (`toPieces`, `fromPieces`, `splitPiecesIntoBoxes`, `formatTileStock`)
  always use the product's own configuration. `/tiles` shows stock by
  product + shade + caliber + batch, reservations (`InventoryLot.reservedQuantity`),
  a per-product conversion reference and a partial-box counter sale (BOX / PCS / SQFT
  / SQM) that deducts from one specific lot and respects reservations.
- **Room estimator** (`industries/tiles-sanitaryware/tiles/utils/room-estimator.ts`):
  area (ft or m with 10.7639 sqft/sqm) → wastage → required sqft → `ceil(required sqft
  ÷ sqft per box)` = boxes → pieces → cost = boxes × tile selling price. Steps with
  formulas are returned and rendered on `/projects/[id]`; boxes are never rounded down.
- **Sanitaryware** (`industries/tiles-sanitaryware/sanitaryware`): product type, model,
  size, colour, finish, material, warranty and serial-tracking flags. `/sanitaryware`
  hosts the bathroom set builder (products → quantities/prices → package discount →
  package price), saved set management and a serial/warranty register.
- Industry navigation is attached through `industryNavigation['tiles-sanitaryware']`;
  no industry logic lives in `common/`.

### 20.5 Calculations

- `features/billing/utils/gst-calculations.ts` is the single source of GST math.
  Money runs in integer paise. Per line: gross → item discount → invoice-level
  discount (allocated proportionally with the largest-remainder method so the pool
  adds up exactly) → taxable → GST. Intra-state splits each line's tax into CGST
  (`floor(tax/2)`) and SGST (`tax − CGST`); inter-state applies IGST. Grand total is
  rounded to the nearest rupee with the difference shown as round-off.
- Commodity/document totals are always recomputed from raw quantity, rate, discount
  and GST rate; displayed rounded values are never reused in later math.
- `resolveSupplyType(businessState, placeOfSupply)` decides intra vs inter state.
- Reports reuse the same utilities for sales, purchase, GST summary, receivables,
  payables, inventory, product performance and brand sales. Profit is explicitly
  labelled as indicative: net sales (taxable) minus quantity × **current** purchase
  price, excluding freight, overheads and GST.

### 20.6 Shared UI behaviour

- Listing pages share `ListToolbar` + `DataTable` (optional column sorting and column
  visibility) + `TablePagination`; forms use `Field` + `useZodForm` with Zod schemas in
  each feature; destructive actions use `ConfirmationDialog`.
- Printable previews (quotation, invoice, delivery challan) use `PrintableSheet`;
  Print uses the browser print dialog with sidebar/header hidden via `print:hidden`
  and a print background rule in `globals.css`. No PDF is generated and no claim of
  legal GST compliance is made.
- Dashboard quick actions now link to `/invoices/new`, `/products/new`,
  `/customers/new`, `/quotations/new` (Phase 2 layout unchanged).
- `src/proxy.ts` protects every new module prefix when `NEXT_PUBLIC_AUTH_ENABLED=true`.

### 20.7 Verification and limitations

- Verified in this phase: `pnpm typecheck` (clean), `pnpm lint` (clean), `pnpm build`
  (all routes compiled, proxy detected) and browser walkthroughs at desktop and
  mobile widths covering the dashboard, product listing, quotation → sales order →
  invoice conversion, invoice recording payment, project estimator, tiles, reports,
  sanitaryware, stock transfers, payments, staff, settings, customers, inventory,
  warehouses and purchases with no console errors.
- No test runner was installed in the starter repository during Phase 3, so no
  automated tests existed yet; Phase 4 adds Vitest and the suite described in §21.9.
- Limitations: mock data resets on full reload; authentication/authorization, API
  persistence, PDF download, serial registry at dispatch, purchase returns/credit
  notes, and GST portal filing are future-phase work. Purchase-orders and contractors
  remain coming-soon placeholders.

---

## 21. Phase 4 — Frontend audit, QA and refinement

### 21.1 Audit scope and outcome

The audit covered 59 App Router pages, 19 feature modules, 19 feature services, the
shared mock database, industry extensions, design-system components, configuration,
tests and this document. No backend, real database or authentication was added and
all Phase 1–3 workflows remain functional on the mock database.

**Already sound (verified, not changed):** every write goes through a feature service
(`UI components → feature services → mockDb`); `common/` has no feature, industry or
mock imports outside the documented shell exception; `industries/` has no feature or
UI imports; no business data is stored in `localStorage`/`sessionStorage`; the import
graph has no cycles; `mockDb.mutate` deep-clones before publishing, so a thrown error
rolls the whole recipe back; seed datasets satisfy document-link, payment,
reservation and numbering invariants.

**Defects found and fixed:**

| # | Problem | Why it mattered | Fix |
|---|---|---|---|
| 1 | `invoiceService.setStatus` allowed `issued → draft` and `cancelled → issued` | An issued invoice could be unlocked, edited or deleted, breaking audit safety | Added `INVOICE_DOCUMENT_TRANSITIONS` (draft → issued/cancelled, issued → cancelled, cancelled terminal) enforced in the service |
| 2 | Editing a confirmed sales order could write `status: 'draft'`; confirmed orders stayed editable after invoicing, advances or deliveries; cancelling was allowed with a live invoice, active delivery or advance | Order totals could diverge from issued invoices/deliveries and documents became orphaned | Service guards in `salesOrderService.update/setStatus`; detail and list pages derive `hasInvoice` / `hasActiveDelivery` / advance and hide dead-end actions |
| 3 | Sales-order advances had no value cap and were allowed on draft orders | An advance could exceed the order value; UI only listed confirmed/in-progress orders | `paymentService` now limits advances to confirmed/processing/partially-delivered orders and the remaining order value |
| 4 | Payment selectors and paid/payable sums used floating-point addition (`0.1 + 0.2` drift); `toPaise` mis-rounded values like `1.005` | Outstanding balances and report totals could disagree by a paisa | New `src/common/utils/money.ts` (integer paise, 15-digit normalisation, half away from zero, `sumMoney`); GST utils re-export it; payment selectors, payment service, reports and invoice-list stats use it |
| 5 | Sale stock issue (delivery) and stock reductions/transfers ignored `reservedQuantity` | Reserved customer lots could be shipped or transferred away | `issueStockForSale` only consumes unreserved quantity; adjustments cannot reduce below reserved; transfers validate and re-check reservations at dispatch |
| 6 | Increasing a stock lot via `lotId` did not verify the lot belongs to the chosen product/warehouse | Stock could be added to the wrong product's lot | Ownership check added in `inventoryService.adjustStock` |
| 7 | `services/workspace` imported `@/mocks` directly (dependency inversion) | Shared service infrastructure depended on mock data, contradicting the documented direction | `configureWorkspaceService(loader)` registration; mock adapter at `src/mocks/workspace-service.ts` registered once in `src/app/(merchant)/layout.tsx` |
| 8 | `CUSTOMER_STATE_OPTIONS` lived in the customers feature and was imported by billing, purchases, quotations, sales-orders, settings and warehouses | Shared geography data pulled the customers feature barrel into six unrelated features | Moved to `STATE_OPTIONS` in `src/common/constants` and updated all imports |
| 9 | Quotations, sales orders and purchases imported billing components by deep file path | Cross-feature internals were part of the public surface | Added public sub-entry `src/features/billing/components/index.ts` (`DocumentTotalsPanel`, `InvoicePreview`, `LineItemsEditor`) |
| 10 | Breadcrumbs rendered duplicate React keys on `/purchases/*` (section id/label = item id/label) | Console error and duplicated crumb label | `getNavigationBreadcrumbs` skips redundant section crumbs and scopes section ids as `section-<id>` |
| 11 | Horizontal page overflow at 390 px on invoice/quotation/delivery previews and the four trade-document forms | Mobile pages scrolled sideways; preview tables clipped the page instead of scrolling inside the card | `min-w-0` on grid children, `overflow-x-auto` wrappers around preview tables, `min-w-0` on `PrintableSheet`, and `relative` on the line-editor scroll container (an absolute `sr-only` label inside the wide table was extending document width) |
| 12 | Invoice list offered “Cancel invoice” on fully paid invoices | Dead-end action that always failed in the service | Hidden unless `paidAmount === 0`, matching the detail page |
| 13 | Customer deletion only checked invoices, orders, quotations and projects | On-account receipts would reference a deleted customer | `customerService.remove` also blocks when any payment has the customer as party |
| 14 | Unused `cn` dependency; no automated tests | Dependency noise and no regression safety for the formulas/workflows | Removed `cn`; added Vitest + `pnpm test` (see §21.9) |

### 21.2 Business rules now enforced by the mock services

- **Invoices:** `draft → issued → cancelled`; issued and cancelled invoices are locked
  (no update or delete); cancelling requires zero recorded payments; payments are only
  accepted for issued invoices of the same customer and never exceed the outstanding
  balance.
- **Sales orders:** transitions live in `SALES_ORDER_TRANSITIONS`. Confirmed orders
  cannot return to draft; confirmed orders with an invoice, active delivery or advance
  cannot be edited; cancellation is rejected while an invoice, active delivery or
  advance exists. Only draft orders can be deleted.
- **Purchases:** draft → confirmed applies stock once via `stockApplied`; confirmed
  bills are locked and cannot be deleted; payments require confirmed bills, the right
  supplier and stay within the payable balance. There is no purchase-cancel or
  credit-note flow yet.
- **Deliveries:** one active challan per sales order; status flow scheduled → ready →
  dispatched → partially-delivered → delivered (or cancelled before any dispatched
  quantity is recorded); delivered quantities cannot exceed ordered quantities;
  stock is issued per recorded quantity with reservations respected; a failure on any
  line rolls back the whole recording; the sales order status is derived from
  non-cancelled delivery lines.
- **Quotations:** draft/sent/accepted can convert once to a sales order (quotation
  becomes `converted` and is locked); rejected/expired/converted cannot be edited.
- **Stock transfers:** draft → in-transit → received (or cancelled); dispatch deducts
  source lots, receive merges/creates destination lots by product + warehouse + shade
  + caliber + batch, cancelling in-transit returns the quantities to the source lot.
- **Inventory:** adjustments require a positive quantity and reason, reductions must
  target an existing lot of the same product/warehouse and cannot cut into reserved
  units; tile counter sales convert BOX/PCS/SQFT/SQM to pieces, deduct one
  shade/caliber lot and respect reservations.
- **Payments:** `paymentService.create` is the single ledger for receipts, supplier
  payments, sales-order advances and on-account advances; all derived balances are
  computed from it through `payment-selectors`.

### 21.3 Module inventory and workflows

- **Features (19):** `billing`, `categories`, `customers`, `dashboard`, `deliveries`,
  `inventory`, `payments`, `products`, `projects`, `purchases`, `quotations`,
  `reports`, `sales-orders`, `sanitaryware`, `settings`, `staff`, `suppliers`,
  `tiles`, `warehouses`. Route list and public barrels are in §20.1.
- **Sales chain:** customer → quotation (optional) → sales order → delivery challan
  (issues stock per delivered quantity) → GST invoice (issued invoice is locked) →
  receipts (partial/full) → paid/overdue status → customer ledger and reports.
- **Purchase chain:** supplier → purchase bill (draft) → confirm (adds primary-warehouse
  lots + `purchase` movements exactly once) → supplier payments → payable balance and
  payables report.
- **Inventory chain:** lots by product + warehouse + shade + caliber + batch;
  adjustments, damages, counter sales and transfers all append `stockMovements` and
  update lot balances in the same mutation.
- **Tiles:** conversions (BOX/PCS/SQFT/SQM) use each product's own spec; the room
  estimator adds wastage, rounds boxes up with `ceil`, then derives pieces and cost
  per box.
- **Sanitaryware:** product variants (display), bathroom set builder with package
  discount, saved sets and a mock serial/warranty register.
- **Projects:** rooms with dimensions, tile product and wastage; per-room estimate
  steps are shown on the project page.
- **Other modules:** customers, suppliers, payments, reports, staff, settings,
  categories, warehouses, search/navigation/breadcrumbs.

### 21.4 Financial calculation ownership

| Concern | Owner |
|---|---|
| Paise conversion, rounding, exact summing | `src/common/utils/money.ts` (`toPaise`, `fromPaise`, `roundTo2`, `roundToRupee`, `sumMoney`) |
| Line gross, item discount, invoice discount allocation (largest remainder), taxable value, CGST/SGST split (`floor` / remainder). IGST, per-line GST rounding, rupee round-off | `features/billing/utils/gst-calculations.ts` (`calculateDocument`) — re-exports the money helpers |
| Supply type from business state vs place of supply | `resolveSupplyType` in `gst-calculations.ts` |
| Paid amount, balance, payment status, overdue | `features/payments/utils/payment-selectors.ts` + `features/billing/utils/invoice-views.ts` |
| Reports (sales, purchase, GST, receivables, payables, inventory value, product performance, brand share) | `features/reports/utils/report-builders.ts`, reusing `calculateDocument` and payment selectors |
| Sales-order advance and remaining value | `getSalesOrderAdvance` + `calculateDocument` in `paymentService` |

**Backend must independently enforce:** recompute every line and document total from
raw quantity, rate, discount and GST rate; reject negative/zero quantities, negative
rates and percentages outside 0–100; apply the same largest-remainder allocation for
invoice-level discounts and per-line GST rounding; rupee round-off half away from
zero; validate party ownership, document status and remaining balance before accepting
any payment; make payment posting and document status changes transactional and
idempotent; never trust totals, party IDs, prices or statuses sent by the browser.

### 21.5 Inventory transaction rules and backend requirements

| Event | Stock effect (mock behaviour) | Idempotency guard |
|---|---|---|
| Purchase confirmed (create or confirm) | Adds `toBaseQuantity(line.quantity, line.unit)` to primary-warehouse lots; one `purchase` movement per line | `stockApplied` flag + status must be `draft` |
| Delivery recorded | Deducts delivered quantities (converted to pieces/base units) from the primary warehouse, oldest-updated lot first, skipping reserved units; one `sale` movement per lot consumed | Status must be `dispatched`/`partially-delivered`; pending quantity cap per line |
| Delivery cancelled/dispatch status only | No stock movement until quantities are recorded | Delivered challans cannot be cancelled |
| Transfer dispatched | Deducts source lots; `transfer-out` movements | Status must be `draft` |
| Transfer received | Adds/merges matching destination lots; `transfer-in` movements | Status must be `in-transit` |
| Transfer cancelled (in-transit) | Returns quantities to the source lot; `transfer-in` movement | Cancelled/received transfers reject cancel |
| Adjustment / damage / counter sale | Immediate lot update + movement | Negative and over-balance reductions rejected |

**Backend requirements (not implemented here):** wrap each workflow in one database
transaction with row-level locking or serializable isolation for lot balances; enforce
idempotency keys (e.g. `purchaseId + lineId`, `deliveryId + itemId`, transfer id) with
unique constraints so retries and double clicks cannot double-apply stock; store an
immutable movement ledger (actor, reason, reference, before/after balance, timestamp);
model reservations with owner, expiry and release rules; prevent negative stock and
negative reserved quantity at the database level; handle reversal documents (purchase
returns, credit notes, delivery cancellation after issue) instead of deleting rows;
record serial numbers/warranty at dispatch; lock documents in closed financial years.

### 21.6 Mock database and service architecture

- `src/mocks/db.ts` exposes `getSnapshot`, `subscribe`, `mutate`, `reset`; `mutate`
  clones the snapshot, runs the recipe and publishes only if it completes, so any
  thrown error discards the draft (this is the mock's "transaction").
- Feature services are async even though the mock is synchronous, so call sites keep
  the future API shape. Contract convention: `async method(input): Promise<Entity>`,
  user-readable `Error` messages for validation/business failures, no UI imports.
- Mock helpers: `src/mocks/numbering.ts` (`PREFIX-YYYY-0001` per-document sequences),
  `src/mocks/react.ts` (`useMockDb` binding via `useSyncExternalStore`),
  `src/mocks/workspace-service.ts` (registers the mock shell loader).
- Pages read via `useMockDb` selectors and derive views with pure feature utilities;
  mutations happen only through services. Mock data is isolated in `src/mocks/data`.
- The mock database is in-memory: a full page reload restores seed data (expected).

### 21.7 Authentication, authorization and tenant readiness

**Current state (not security):** `src/proxy.ts` only activates when
`NEXT_PUBLIC_AUTH_ENABLED=true` and only checks whether the session cookie exists; it
does not verify it. `PERMISSIONS` constants and the `permission` field on every
navigation item are metadata; the shell does not filter by role. Staff role examples
and permission summaries are illustrative. No frontend check may be treated as
authorization.

**Required from the backend:** server-side session verification (HTTP-only, Secure,
SameSite cookie); authorization on every route handler/server function per operation
and record, using the authenticated user and their current role; tenant isolation
scoping every query by the merchant/business ID taken from the verified session (never
from request bodies, query strings or local state); audit logging for financial and
stock mutations.

**Suggested role matrix** (owner → full; manager → operations without staff/settings
ownership transfer; accountant → invoices, payments, purchases, reports; sales staff →
customers, quotations, sales orders, deliveries, invoices (no cost data); inventory
staff → products (limited), inventory, warehouses, transfers, purchases receiving):

| Permission group | Owner | Manager | Accountant | Sales | Inventory |
|---|---|---|---|---|---|
| `products/categories/inventory/warehouses/stock-transfers` view | ✓ | ✓ | read | read | ✓ |
| Inventory manage | ✓ | ✓ | — | — | ✓ |
| `customers/quotations/sales-orders/deliveries` manage | ✓ | ✓ | — | ✓ | — |
| `invoices/billing` manage & `payments` | ✓ | ✓ | ✓ | invoices only | — |
| `purchases` manage | ✓ | ✓ | ✓ | — | receiving only |
| `reports` view, cost/margin visibility | ✓ | ✓ | ✓ | own sales only | stock only |
| `staff/settings` manage | ✓ | settings only, no role changes | — | — | — |

The frontend only needs role→permission mapping for navigation/action visibility (UX)
after auth exists; sensitive data exposure, GSTIN/contact details, costing and
cross-tenant access must be controlled server-side.

### 21.8 Known limitations and deferred modules

- Mock data resets on reload; single merchant/business and a single mock owner user;
  dates use the browser's local "today"; no persistence across tabs.
- No PDF/file download (print via browser only); serial/warranty register and bathroom
  sets are stored only in the mock database; product variants are read-only in forms.
- Order advances are tracked separately and are not automatically netted against
  invoice payments after invoicing — backend settlement design is still open.
- No purchase cancel/return/credit-note or debit-note workflow; issued invoices cannot
  be edited; no financial-year lock; no backdated-document rules.
- No partial stock transfers, no warehouse deletion, no bin-level locations; stock
  issuance always uses the primary warehouse (warehouse selection at dispatch is a
  future backend feature).
- Reports: product margin uses the product's current purchase price and is labelled
  indicative; the dashboard cards use the Phase 2 static mock dataset rather than the
  live mock database.
- Dense trade-document tables scroll horizontally inside their cards on narrow desktop
  widths; mobile layouts are single-column with in-card table scrolling.
- **Deferred modules:** Purchase Orders and Contractors remain intentional
  "coming soon" placeholders under `/dashboard/[...slug]` (routes resolve to the
  placeholder page, navigation is not broken). They are not required for the first
  Tiles & Sanitaryware release but are planned after the purchasing and CRM backend
  foundations exist.

### 21.9 Automated test coverage

Vitest 3.2.7 (`vitest.config.ts` maps `@` → `src`, node environment), run with
`pnpm test`. Tests reset the mock database per test.

| File | Tests | Coverage |
|---|---|---|
| `tests/financial/gst-calculations.test.ts` | 7 | Discounts, invoice-discount allocation to the paisa, CGST/SGST/IGST, round-off, edge/negative inputs, float-drift case, rounding helpers |
| `tests/industries/tiles.test.ts` | 9 | BOX/PCS/SQFT/SQM conversions and round trips, partial boxes, formatting, base-unit validation, room estimator (ceil, exact boxes, metric, no tile) |
| `tests/workflows/sales.test.ts` | 12 | Quotation → order → invoice, duplicate conversions, partial/full payments, overpayment, overdue, invoice status locks and terminal cancel, order edit/cancel guards, advance caps |
| `tests/workflows/purchases.test.ts` | 7 | Draft stock isolation, single stock application, direct-confirmed, lot creation/merge, validation, payments/payables |
| `tests/workflows/inventory.test.ts` | 11 | Adjustments (increase/decrease/damage/new lot), reserved protection, counter sales, reservations, transfer state machine, conservation, cancellation, atomic dispatch rollback |
| `tests/workflows/deliveries.test.ts` | 5 | Delivery creation rules, status flow, partial/full delivery + order status, reservations across lots, line failure rollback |
| `tests/workflows/reports.test.ts` | 6 | Sales/purchase/GST/receivables/payables/inventory/product/brand reports and paise-based payment selectors |
| `tests/seed-invariants.test.ts` | 8 | Unique ids/numbers, non-negative lots/reservations, purchase `stockApplied`, invoice/order links, delivered quantities, payment references/limits, sequence collisions |
| `tests/navigation/navigation.test.ts` | 3 | Unique ids/hrefs/permissions, unique breadcrumb ids and labels for nested routes, deferred modules status |
| `tests/architecture/architecture.test.ts` | 8 | Layer boundaries (common, services, industries, feature services, cross-feature imports), mock mutation locality, no storage APIs, no circular imports |

**76 tests pass.** Not covered automatically: React component/DOM tests (there is no
component test runner); those flows are exercised in browser walkthroughs — before a
production write-up, add component/interaction tests for critical forms.

### 21.10 Phase 4 verification

| Check | Command | Result |
|---|---|---|
| TypeScript | `pnpm typecheck` | Pass (0 errors) |
| ESLint | `pnpm lint` | Pass (0 errors, 0 warnings) |
| Unit/workflow/architecture tests | `pnpm test` | Pass — 10 files, 76 tests |
| Production build | `pnpm build` | Pass — 59 routes compiled, proxy detected |
| Browser (desktop 1280 and preview 966, mobile 390) | agent-browser walkthrough | Dashboard, invoices (list/detail/new/paid/unpaid), sales order detail, purchases confirm, quotation/delivery previews, reports, settings, inventory, tiles, sanitaryware, stock transfers rendered; no horizontal overflow at 390 px on all listed routes after fixes |
| Console/hydration | agent-browser console + Next.js overlay | Duplicate breadcrumb-key error and hydration mismatch resolved; no console errors after dev-server restart |
| QA recording | `phase4-guards.mp4` (+ timed report) | Paid invoice action menu, unpaid invoice menu, invoiced sales-order controls, invoice cancellation |

Full Phase 4 delivery report (architecture audit, financial/inventory findings,
backend readiness and implementation order) was provided alongside this update.

### 21.11 Recommended backend implementation order

1. Auth + merchant/tenant model (Better Auth on Postgres) and server-side role
   permissions; replace the `WorkspaceShellLoader` mock registration with API calls.
2. Master data: customers, suppliers, products/variants, categories, warehouses, staff,
   settings; server-side numbering sequences with financial-year locks.
3. Inventory ledger: lots, movements, reservations, database transactions, idempotency
   constraints, purchase receiving, adjustments and transfers.
4. Sales chain: quotations → sales orders → deliveries (stock issue) → invoices
   (lock/issue/cancel) with server-recomputed GST totals.
5. Payments ledger and document settlement; invoice/order/purchase balances, customer
   and supplier ledgers, advance handling and application rules.
6. Purchases: confirmations, supplier payments, returns/credit notes later.
7. Reports & analytics (server-aggregated), then GST filing/export and PDF documents.
8. Deferred modules: Purchase Orders and Contractors.
9. Operational hardening: audit logs, concurrency tests, idempotency/reversal tests,
   data migration and RLS/tenant-isolation verification.

## 22. Phase 5 — GST invoice payment details & settlement

### 22.1 What was added

- **Invoice creation page** (`src/features/billing/pages/invoice-form-page.tsx`) now
  renders a dedicated **Payment details & settlement** section between *Products &
  services* and *Notes & terms*, reusing the existing payment feature services and
  mock database. No second payment system was introduced.
- **New component** `src/features/billing/components/payment-settlement-section.tsx`
  contains the live settlement summary (invoice total, amount received, remaining
  balance, derived payment status), the *Add payment* entry form (amount, method,
  date, account, reference ID, notes) and the payment history table for the staged
  installments.
- **Payment model extended** (`src/features/payments/types/payment.types.ts`):
  `card` was added to `PaymentMethod`, `accountId` stores the receiving account, an
  optional `idempotencyKey` makes submissions retry-safe, and `StagedInvoicePayment`
  represents a receipt captured in the invoice form before the invoice exists.
- **Account configuration** `src/config/payment-accounts.ts` provides the mock
  receiving accounts (Cash in Hand, HDFC Bank — Current Account, ICICI Bank —
  Current Account) and a method→account default (cash → Cash in Hand, everything
  else → HDFC Bank). Payment method (how the customer paid) and receiving account
  (where the money landed) stay separate.
- **Settlement utilities** `src/features/payments/utils/payment-settlement.ts` own
  the payment status rules (`unpaid` / `partially-paid` / `paid`), remaining balance
  and overpayment excess. `invoice-views.ts` reuses them instead of duplicating
  balance logic.
- **Invoice detail & preview**: the detail page shows payment history as
  `Date | Method | Reference ID | Amount` (with payment number, account and notes),
  and `InvoicePreview` now displays payment status plus a payment-details table of
  receipts, references and accounts alongside amount paid and balance due for print.
- **Payments module**: the standalone record-payment form (`/payments/new`) captures
  the receiving account, defaults it from the method, and the Payments list shows an
  Account column. Seeded payments carry their receiving accounts.
- **Customer ledger**: customer detail aggregates outstanding only from issued
  invoices, so drafts never inflate the ledger.

### 22.2 Payment data structure

```ts
interface Payment {
  id: string
  paymentNumber: string            // PAY-FY-NNNN from the shared sequence
  status: 'COMPLETED' | 'PENDING' | 'REVERSED' // only COMPLETED reduces balances
  direction: 'received' | 'made'
  partyType: 'customer' | 'supplier'
  partyId: string                  // customerId for invoice receipts
  referenceType: 'invoice' | 'purchase' | 'sales-order' | 'advance'
  referenceId: string | null       // invoiceId for invoice receipts
  referenceNumber: string          // invoice number snapshot
  date: string                     // strict YYYY-MM-DD receipt date
  amount: number                   // rupee amount rounded to 2 decimals
  method: 'cash' | 'upi' | 'bank-transfer' | 'cheque' | 'card' | 'other'
  accountId: string                // receiving account from config/payment-accounts
  transactionReference: string     // UPI ID / cheque no. / bank reference (optional)
  notes: string
  idempotencyKey?: string          // prevents duplicate posting on retries
  createdAt: string
}
```

`StagedInvoicePayment` holds the same user-facing fields (`amount`, `method`, `date`,
`transactionReference`, `accountId`, `notes`) plus `id`, which is reused as the
`idempotencyKey` when the form posts the receipt. The form keeps the in-progress
payment entry in invoice-form state as `PaymentEntryValues`; `validatePaymentEntry`
and `createStagedPayment` in `payment-settlement.ts` convert it into a staged
receipt. `isCompletedPayment` in `payment-selectors.ts` filters every balance,
ledger, report and dashboard aggregation to `COMPLETED` entries only (legacy records
without a status count as completed).

### 22.3 Invoice–payment relationship

- The `payments` collection in the mock database is the **single ledger**. Invoices
  never store a paid amount or payment status field.
- An invoice receipt is a `Payment` with `direction: 'received'`,
  `referenceType: 'invoice'` and `referenceId = invoice.id`. One invoice can have
  many receipts (installments) and every receipt is linked to the invoice number and
  customer.
- **Invoice creation flow**: payments entered on the invoice form are staged
  client-side. The amount typed in the settlement section is controlled by the
  invoice form itself, so on *Save & issue invoice* the page first validates that
  entry (when it holds a non-zero amount) and appends it to the payment list, then
  calls `invoiceService.create/update → invoiceService.setStatus('issued') →
  postInvoicePayments(...)` in order. `postInvoicePayments`
  (`features/billing/services/invoice-issuance.service.ts`) maps each staged
  receipt to `paymentService.create` with `direction: 'received'`,
  `referenceType: 'invoice'`, `referenceId = invoice.id`, `partyId = customerId`,
  the invoice's customer, and the form entry id as `idempotencyKey`. There is no
  need to click *Add payment* first for a single initial payment; *Add payment*
  remains available to pre-stage multiple installments. *Save draft* refuses to
  post an entered or staged payment (payments require an issued invoice) and
  nothing is lost silently.
- If `setStatus` fails after the invoice is saved, the form keeps the invoice id
  and shows a clear **Invoice saved as draft** error with a *Retry issuing
  invoice* action and a link to the draft. If payment posting fails after the
  invoice is issued, it shows **Payment not recorded** with a *Retry payment*
  action; retries reuse the same invoice id and idempotency keys, so receipts
  already posted are returned instead of duplicated. This is an explicit recovery
  workflow, not an atomic transaction — see §22.8.
- Editing a draft invoice never touches payments because payments can only exist on
  issued invoices (issued invoices remain locked). Cancelling an invoice that has
  payments stays blocked, consistent with §21.

### 22.4 Payment service responsibilities

`src/features/payments/services/payment.service.ts` remains the only writer to the
ledger:

- validates positive amounts, dates and receiving accounts (falls back to the
  method default when `accountId` is omitted);
- validates invoice receipts against the invoice owner, issued status and the live
  outstanding balance (never allows overpayment beyond the balance);
- assigns payment numbers from the shared sequence, rounds amounts to paise and
  records `accountId`;
- returns the existing record when an `idempotencyKey` has already been posted, so
  a double click or retried call cannot duplicate a receipt;
- keeps supplier payments, purchase payables and sales-order advances on the same
  rules as before.

React components never mutate mock database state; they call the feature services.

### 22.5 Payment status calculation rules

Centralised in `payment-settlement.ts` and computed in integer paise via
`roundTo2`/`sumMoney`:

- **Total Amount Received** = sum of completed receipts (`status: 'COMPLETED'`,
  `direction: 'received'`, `referenceType: 'invoice'`, `referenceId = invoice.id`).
  `PENDING` and `REVERSED` entries never reduce the outstanding balance and are
  rejected by the payment selectors used by invoices, purchases, customers,
  reports and the dashboard.
- **Remaining Balance** = `max(0, Invoice Total − Total Amount Received)`.
- **Payment status** (derived, never independently editable):
  - `unpaid` when Total Amount Received = 0 → shown as **Unpaid**;
  - `partially-paid` when 0 < received < Invoice Total → **Partially Paid**;
  - `paid` when remaining balance ≤ 0 → **Paid**.
- The invoice view maps these to **Unpaid** (`issued`), **Partially Paid**, **Paid**,
  plus document-level `draft`, `overdue` (unpaid/partial past due date) and
  `cancelled`. Payment status is distinct from invoice document status.
- GST totals always come from `calculateDocument`; payments never modify taxable
  value, GST or invoice total.

### 22.6 Customer ledger synchronization

There is no stored ledger table — every dependent view derives from the payments
collection and refreshes through the observable mock store after each mutation:

- **Customer ledger** (`buildCustomerViews`, customer detail/list): total sales from
  issued invoices, outstanding = sum of issued invoice balances after receipts;
  the customer page lists each receipt and recalculates immediately.
- **Central Payments module** (`/payments`, `/payments/received`): shows the new
  receipt with party, invoice reference, method, account, reference ID and notes.
- **Reports** (`buildSalesReport`, receivables): collected amount and outstanding
  balance reflect receipts automatically; GST report is untouched by payments.
- **Invoices**: list statistics, detail stat cards, payment history table and the
  preview/print sheet all read the updated view (the preview and totals panel label
  received money as **Amount received**).
- **Dashboard**: `DashboardStats` derives the *Total Outstanding* card live from
  issued invoices and the payment ledger through `buildInvoiceView` (outstanding,
  overdue and customer-account count). Other Phase 2 dashboard widgets (sales chart,
  recent invoices, activities) remain seeded demo data and are not part of the
  invoice/payment ledger.

### 22.7 UI summary

The settlement section uses the existing card/section, field, button, badge and
table styling with the shared semantic tokens (primary blue `#2563EB`, secondary
cyan `#06B6D4`), text fields with labels, hints, inline errors, an empty state
("No payments recorded…") and a responsive grid that stacks on mobile. Payment
amounts exceed validation, negative/zero inputs, overpayment of the invoice total
and fully settled states are blocked with clear messages.

### 22.8 Known mock database limitations

- The mock database lives in browser memory; a page reload restores seed data and
  discards new invoices, payments and accounts.
- Payment reversal, refunds and credit notes are not implemented; there is no UI to
  edit or delete a posted payment. Invoice cancellation with payments stays blocked.
- Payments cannot be recorded against draft invoices; staged payments exist only in
  the invoice form until the invoice is issued.
- Invoice creation, issuing and payment posting remain separate in-memory writes;
  there is no true database transaction or rollback. If issuing or posting fails
  mid-way, the page preserves the invoice id and staged payments, explains which
  step failed, and offers an idempotent retry plus a link to the resulting invoice
  so the merchant can record any missing payment manually.
- The duplicate-prevention guarantee relies on the form entry id / idempotency key
  and the payment service returning the existing record for a repeated key; UI
  double submissions are also blocked with a save lock. The mock store has no
  unique-constraint enforcement beyond that in-memory check.
- Receiving accounts are static configuration, not editable business masters.
- There is no payment approval lifecycle (all recorded receipts count as
  successful), no multi-currency support and no bank reconciliation.

### 22.9 Future backend accounting requirements

- Persist payments, invoices and account masters in a database with a transaction
  that creates the invoice, issues it and posts all staged receipts atomically.
- Enforce a unique constraint on `(tenantId, idempotencyKey)` and recompute invoice
  totals and outstanding balances server-side before accepting a receipt.
- Model cash/bank accounts as ledger accounts with entries per receipt (debit
  cash/bank, credit customer receivable), plus payment reversal/credit-note
  journals instead of deletion.
- Add optimistic locking or balance guards for concurrent receipts against the same
  invoice, audit trails for every status/amount change, and separate stored
  settlement snapshots if printed documents must be reproducible.
- Keep payment settlement strictly separate from GST computation and filing.

### 22.10 Phase 5 verification

| Check | Command | Result |
|---|---|---|
| Type check | `pnpm typecheck` | Pass |
| Lint | `pnpm lint` | Pass (no warnings/errors) |
| Tests | `pnpm test` | Pass — 88 tests across 11 files, incl. 12 new invoice-settlement tests |
| Production build | `pnpm build` | Pass — all routes compiled |
| Browser (desktop 966×697) | agent-browser walkthrough | Staged UPI (₹500) + cash (₹420) installments on a new invoice; overpayment and remaining-balance errors shown; invoice issued as **Paid** with payment history table and preview payment details; a second invoice issued with no payment shows **Unpaid** and full balance outstanding; new receipts appear in `/payments` with the Account column |
| Browser (mobile 390×844) | agent-browser | Settlement section stacks cleanly with no horizontal overflow (`scrollWidth = innerWidth`) |

### 22.11 Initial payment fix (invoice creation → shared ledger)

**Root cause.** The settlement section kept the typed payment entry in local
component state, and the invoice form's save handler only posted the separately
staged `stagedPayments` array. Typing ₹5,000 into *Amount received* and clicking
*Save & issue invoice* without first clicking *Add payment* therefore created and
issued the invoice with an empty staged list: `paymentService.create` was never
called, no ledger record existed, and every view correctly reported ₹0 received,
₹9,204 outstanding and **Unpaid**.

**Fix.**

- Payment entry state (`PaymentEntryValues`, idempotency key, field errors) was
  lifted into `invoice-form-page.tsx`; `PaymentSettlementSection` is controlled.
  The settlement summary previews staged receipts plus a valid pending entry, so
  the typed ₹5,000 immediately shows ₹5,000 received / ₹4,204 remaining /
  **Partially Paid** before saving.
- `payment-settlement.ts` now owns `createPaymentEntry`, `createPaymentKey`,
  `validatePaymentEntry` (amount, over-limit, full-settled, date format, method,
  account), `hasPendingPaymentEntry`, `parsePaymentEntryAmount` and
  `createStagedPayment`. Both *Add payment* and *Save & issue invoice* use the
  same validator, so negative, empty, over-balance, invalid-date and invalid-method
  entries are rejected before any invoice is written.
- On *Save & issue invoice* the form validates and appends the pending entry to
  the payment list, then performs invoice create/update → `setStatus('issued')` →
  `postInvoicePayments`. The issuance service maps each receipt to the shared
  `paymentService.create` with the invoice id, customer id, invoice number
  snapshot and the entry id as `idempotencyKey`.
- Failure handling now distinguishes *Invoice saved as draft* (status call failed)
  and *Payment not recorded* (posting failed after issue). Both render an explicit
  error with a retry action and a link to the invoice; retries reuse the same
  invoice and idempotency keys so already-posted receipts are never duplicated. A
  save lock blocks double submissions. This remains a sequence of in-memory writes
  with no rollback or true transaction.
- `Payment.status` (`COMPLETED | PENDING | REVERSED`) was added with all seeded and
  newly created receipts `COMPLETED`; selectors and every derived balance only
  count completed entries. Service-level validation now also rejects invalid ISO
  dates and unknown payment methods, and invoice/purchase/order balances reuse the
  central `calculatePaymentSettlement` helper.
- Dashboard *Total Outstanding* now derives live from issued invoices and the
  payment ledger; invoice preview/detail labels use **Amount received**.

**Data flow after the fix.** Form entry → `validatePaymentEntry` →
`createStagedPayment` → invoice saved (draft) → `setStatus('issued')` →
`postInvoicePayments` → `paymentService.create` → `mockDb.mutate` publishes a new
snapshot → invoice view, preview, invoice list, `/payments`, customer detail,
reports and dashboard recompute from the same ledger.

| Check | Result |
|---|---|
| `pnpm typecheck` | Pass |
| `pnpm lint` | Pass |
| `pnpm test` | Pass — 98 tests across 11 files (22 invoice-payment tests, incl. reported ₹9,204 / ₹5,000 scenario, all four scenarios, invalid entries, completed-only filtering, partial-failure retry) |
| `pnpm build` | Pass |
| Browser walkthrough | Reproduced original ₹0/Unpaid bug, then verified: invoice INV-2026-0151 for Sharma Hardware & Sanitary with Ceramic Wall Tile ×10 (₹9,204 / ₹7,800 taxable), typed ₹5,000 UPI without *Add payment* → preview/detail **₹5,000 received, ₹4,204 balance, Partially Paid, 1 payment**; `/payments` shows PAY-2026-0514 for INV-2026-0151; customer page shows invoice ₹9,204, payment +₹5,000, outstanding ₹4,204; `/reports` receivables ₹4,204 and collected increased by ₹5,000; dashboard outstanding ₹5,69,513 matches reports; invoice list shows correct paid/balance/status; second payment ₹2,000 via *Record payment* updates to ₹7,000 received / ₹2,204 balance; over-limit entry blocked and *Save draft* blocked while a payment is entered |
