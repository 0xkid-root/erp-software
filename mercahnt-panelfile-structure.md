# Merchant Frontend Architecture & Development Guidelines

**Project:** GST Billing & Business Management SaaS  
**Application:** Merchant Frontend  
**Architecture:** Modular Feature-Based Architecture + Industry Extension Architecture  
**Framework:** Next.js App Router + React + TypeScript  
**Purpose:** Build one scalable merchant application that supports multiple business industries through reusable core modules and configurable industry-specific extensions.

---

# 1. Architecture Goals

The merchant frontend must follow these principles:

1. Keep routing separate from application implementation.
2. Keep each business feature independent and modular.
3. Keep shared UI components and common utilities in one place.
4. Keep industry-specific functionality separate from the shared merchant core.
5. Avoid duplicated code across industries.
6. Maintain clear boundaries between features.
7. Make modules easy to maintain, test, extend, and reuse.
8. Support merchant owners and staff through role-based permissions.
9. Keep the frontend ready for integration with a centralized backend API.
10. Avoid unnecessary abstractions and premature complexity.

## Core architectural decision

Use a combination of:

- **App Router:** Routing and route-level configuration.
- **Feature Modules:** Feature-specific UI, state, validation, and business logic.
- **Common Layer:** Reusable UI, hooks, utilities, types, and constants.
- **Industry Extensions:** Industry-specific fields, components, and rules.
- **Shared Services:** API client and cross-feature infrastructure.
- **Configuration Layer:** Navigation, permissions, and industry configuration.

---

# 2. Complete Folder Structure

```text
merchant-frontend/
│
├── public/
│   ├── images/
│   ├── icons/
│   └── logos/
│
├── src/
│   │
│   ├── app/                           # Next.js routing layer only
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   │   └── page.tsx
│   │   │   └── forgot-password/
│   │   │       └── page.tsx
│   │   │
│   │   ├── (merchant)/
│   │   │   ├── layout.tsx
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx
│   │   │   ├── products/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── create/
│   │   │   │   │   └── page.tsx
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx
│   │   │   ├── customers/
│   │   │   │   └── page.tsx
│   │   │   ├── suppliers/
│   │   │   │   └── page.tsx
│   │   │   ├── invoices/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── create/
│   │   │   │   │   └── page.tsx
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx
│   │   │   ├── purchases/
│   │   │   │   └── page.tsx
│   │   │   ├── inventory/
│   │   │   │   └── page.tsx
│   │   │   ├── payments/
│   │   │   │   └── page.tsx
│   │   │   ├── reports/
│   │   │   │   └── page.tsx
│   │   │   ├── staff/
│   │   │   │   └── page.tsx
│   │   │   └── settings/
│   │   │       └── page.tsx
│   │   │
│   │   ├── layout.tsx
│   │   ├── loading.tsx
│   │   ├── error.tsx
│   │   ├── not-found.tsx
│   │   └── globals.css
│   │
│   ├── features/                      # All feature implementations
│   │   │
│   │   ├── dashboard/
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   ├── hooks/
│   │   │   ├── services/
│   │   │   ├── types/
│   │   │   └── index.ts
│   │   │
│   │   ├── products/
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   ├── hooks/
│   │   │   ├── services/
│   │   │   ├── schemas/
│   │   │   ├── types/
│   │   │   ├── utils/
│   │   │   ├── constants/
│   │   │   └── index.ts
│   │   │
│   │   ├── customers/
│   │   ├── suppliers/
│   │   │
│   │   ├── billing/
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   ├── hooks/
│   │   │   ├── services/
│   │   │   ├── schemas/
│   │   │   ├── types/
│   │   │   ├── utils/
│   │   │   ├── constants/
│   │   │   └── index.ts
│   │   │
│   │   ├── purchases/
│   │   ├── inventory/
│   │   ├── payments/
│   │   ├── reports/
│   │   ├── staff/
│   │   └── settings/
│   │
│   ├── industries/                    # Industry-specific extensions
│   │   ├── tiles/
│   │   │   ├── components/
│   │   │   ├── schemas/
│   │   │   ├── types/
│   │   │   ├── utils/
│   │   │   └── config.ts
│   │   │
│   │   ├── medical/
│   │   │   ├── components/
│   │   │   ├── schemas/
│   │   │   ├── types/
│   │   │   ├── utils/
│   │   │   └── config.ts
│   │   │
│   │   ├── electronics/
│   │   │   ├── components/
│   │   │   ├── schemas/
│   │   │   ├── types/
│   │   │   ├── utils/
│   │   │   └── config.ts
│   │   │
│   │   └── hardware/
│   │       ├── components/
│   │       ├── schemas/
│   │       ├── types/
│   │       ├── utils/
│   │       └── config.ts
│   │
│   ├── common/                         # Reusable application building blocks
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── forms/
│   │   │   ├── tables/
│   │   │   ├── layouts/
│   │   │   └── feedback/
│   │   │
│   │   ├── hooks/
│   │   ├── utils/
│   │   ├── types/
│   │   ├── constants/
│   │   └── providers/
│   │
│   ├── services/                      # Shared infrastructure
│   │   ├── api/
│   │   │   ├── api-client.ts
│   │   │   ├── api-endpoints.ts
│   │   │   └── api-types.ts
│   │   ├── auth/
│   │   └── storage/
│   │
│   ├── config/                        # Application configuration
│   │   ├── navigation.ts
│   │   ├── permissions.ts
│   │   ├── industry-config.ts
│   │   └── app-config.ts
│   │
│   └── middleware.ts
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── .env.example
├── next.config.ts
├── tsconfig.json
├── package.json
└── MERCHANT_FRONTEND_ARCHITECTURE.md
```

**Important:** This is the target architecture, not a requirement to create every empty folder immediately. Add feature subfolders when the feature actually needs them.

---

# 3. App Folder — Routing Layer Only

The `app/` directory is responsible for Next.js routing and route-level behavior.

### Responsibilities

- Define URLs and routes.
- Connect routes to feature pages.
- Define layouts.
- Handle route loading and error states.
- Handle dynamic route parameters.
- Define page metadata.
- Integrate route-level authentication checks.

### What must not go inside app?

- Product business logic.
- GST calculations.
- Invoice creation logic.
- Large page components.
- Feature-specific API implementation.
- Reusable business components.

### Example

File: `src/app/(merchant)/products/page.tsx`

```tsx
import { ProductsPage } from "@/features/products";

export default function Page() {
  return <ProductsPage />;
}
```

File: `src/app/(merchant)/invoices/page.tsx`

```tsx
import { InvoicesPage } from "@/features/billing";

export default function Page() {
  return <InvoicesPage />;
}
```

File: `src/app/(merchant)/invoices/create/page.tsx`

```tsx
import { CreateInvoicePage } from "@/features/billing";

export default function Page() {
  return <CreateInvoicePage />;
}
```

The route should remain small. The feature owns the actual page implementation.

---

# 4. Features Folder — Independent Business Modules

The `features/` directory contains the actual merchant application.

Each feature owns its:

- Page components.
- Feature-specific UI components.
- Hooks and state management.
- API services.
- Validation schemas.
- Types.
- Business calculations and utilities.
- Feature-specific constants.

### Example: Products Feature

```text
features/products/
│
├── components/
│   ├── ProductTable.tsx
│   ├── ProductForm.tsx
│   ├── ProductFilters.tsx
│   └── ProductDetails.tsx
│
├── pages/
│   ├── ProductsPage.tsx
│   ├── CreateProductPage.tsx
│   └── ProductDetailsPage.tsx
│
├── hooks/
│   ├── useProducts.ts
│   └── useProductForm.ts
│
├── services/
│   └── product.service.ts
│
├── schemas/
│   └── product.schema.ts
│
├── types/
│   └── product.types.ts
│
├── utils/
│   └── product.utils.ts
│
├── constants/
│   └── product.constants.ts
│
└── index.ts
```

### Responsibility of each folder

| Folder | Responsibility |
|---|---|
| components | Feature-specific UI |
| pages | Complete feature page compositions |
| hooks | Feature state and reusable behavior |
| services | Feature API operations |
| schemas | Input validation |
| types | Feature TypeScript types |
| utils | Feature-specific calculations and helpers |
| constants | Feature-specific constants |
| index.ts | Public exports |

Do not force every feature to have all these folders. A small feature can start with fewer files and grow as necessary.

---

# 5. Common Folder — Shared Components and Utilities

The `common/` directory contains code that can genuinely be reused by multiple features.

### Common UI components

```text
common/components/
│
├── ui/
│   ├── Button.tsx
│   ├── Input.tsx
│   ├── Select.tsx
│   ├── Dialog.tsx
│   ├── Dropdown.tsx
│   └── Badge.tsx
│
├── forms/
│   ├── FormInput.tsx
│   ├── SearchSelect.tsx
│   ├── DatePicker.tsx
│   └── FormError.tsx
│
├── tables/
│   ├── DataTable.tsx
│   ├── Pagination.tsx
│   └── TableToolbar.tsx
│
├── layouts/
│   ├── Sidebar.tsx
│   ├── Header.tsx
│   ├── DashboardLayout.tsx
│   └── PageHeader.tsx
│
└── feedback/
    ├── EmptyState.tsx
    ├── LoadingState.tsx
    ├── ErrorState.tsx
    └── ConfirmDialog.tsx
```

### Common utilities

```text
common/
├── hooks/
│   ├── useDebounce.ts
│   └── useMediaQuery.ts
│
├── utils/
│   ├── currency.ts
│   ├── date.ts
│   ├── number.ts
│   └── string.ts
│
├── types/
│   ├── api-response.ts
│   └── pagination.ts
│
├── constants/
│   ├── states.ts
│   ├── currencies.ts
│   └── date-formats.ts
│
└── providers/
    ├── QueryProvider.tsx
    └── ThemeProvider.tsx
```

### Common vs feature-specific rule

| Requirement | Location |
|---|---|
| Reusable Input | common/components/ui |
| Reusable DataTable | common/components/tables |
| ProductTable | features/products/components |
| InvoiceTable | features/billing/components |
| Currency formatter | common/utils |
| GST calculation | features/billing/utils |
| Product validation | features/products/schemas |
| Invoice validation | features/billing/schemas |
| Sidebar | common/components/layouts |
| Product API | features/products/services |
| Shared API client | services/api |

**Important:** Do not move a component into `common/` just because it might be reusable in the future. Move it when multiple features genuinely need the same behavior and interface.

---

# 6. Billing Feature — Example Implementation

Billing is one of the most important merchant modules.

Recommended structure:

```text
features/billing/
│
├── components/
│   ├── InvoiceForm.tsx
│   ├── InvoiceTable.tsx
│   ├── InvoicePreview.tsx
│   ├── InvoiceItemRow.tsx
│   ├── CustomerSelector.tsx
│   ├── ProductSelector.tsx
│   └── TaxSummary.tsx
│
├── pages/
│   ├── InvoicesPage.tsx
│   ├── CreateInvoicePage.tsx
│   └── InvoiceDetailsPage.tsx
│
├── hooks/
│   ├── useInvoices.ts
│   └── useInvoiceForm.ts
│
├── services/
│   └── invoice.service.ts
│
├── schemas/
│   └── invoice.schema.ts
│
├── types/
│   └── invoice.types.ts
│
├── utils/
│   ├── gst-calculation.ts
│   ├── invoice-calculation.ts
│   └── invoice-validation.ts
│
├── constants/
│   └── invoice.constants.ts
│
└── index.ts
```

### Billing responsibilities

- GST invoice creation.
- CGST and SGST calculations.
- IGST calculations.
- Item-level and invoice-level discounts.
- Taxable amount calculations.
- Round-off calculations.
- Invoice totals.
- Invoice validation.
- Invoice history and details.
- Invoice preview and print integration.

Financial calculations should use a consistent decimal precision strategy. The backend must independently validate important financial values before persisting invoices.

---

# 7. Industries Folder — Industry Extension Architecture

The merchant application must support multiple industries using one shared codebase.

Do not create independent copies of products, customers, billing, or inventory for each industry.

Instead, use:

**Shared Core + Industry-Specific Extensions**

### Supported industry examples

| Industry | Additional functionality |
|---|---|
| Tiles & Sanitaryware | Box, piece, sqft conversion |
| Medical Store | Batch number, expiry date, MRP |
| Electronics | Serial number, warranty |
| Hardware | Packaging and multiple units |
| Wholesale | Bulk pricing and units |
| Services | Service descriptions and charges |

### Example structure

```text
industries/
│
├── tiles/
│   ├── components/
│   │   ├── TileProductFields.tsx
│   │   └── TileUnitSelector.tsx
│   ├── schemas/
│   │   └── tile.schema.ts
│   ├── types/
│   │   └── tile.types.ts
│   ├── utils/
│   │   └── sqft-calculation.ts
│   └── config.ts
│
├── medical/
│   ├── components/
│   ├── schemas/
│   ├── types/
│   ├── utils/
│   └── config.ts
│
├── electronics/
│   ├── components/
│   ├── schemas/
│   ├── types/
│   ├── utils/
│   └── config.ts
│
└── hardware/
    ├── components/
    ├── schemas/
    ├── types/
    ├── utils/
    └── config.ts
```

### Example industry configuration

```ts
export const tilesIndustryConfig = {
  industry: "TILES",
  features: {
    boxToPieceConversion: true,
    sqftCalculation: true,
    batchTracking: false,
    serialNumberTracking: false,
    expiryTracking: false,
  },
};
```

The merchant's selected industry determines which additional fields and workflows are enabled.

The industry configuration should control presentation and feature availability, not replace backend authorization or business validation.

---

# 8. Shared Services Folder

The `services/` directory contains shared infrastructure used by multiple features.

```text
services/
│
├── api/
│   ├── api-client.ts
│   ├── api-endpoints.ts
│   └── api-types.ts
│
├── auth/
│   ├── auth-client.ts
│   └── session.ts
│
└── storage/
    └── storage-client.ts
```

### Responsibilities

- Centralized HTTP/API client.
- API base URL and request configuration.
- Authentication/session integration.
- Common error handling.
- Request and response infrastructure.
- Shared storage abstractions where needed.

Feature-specific endpoints and operations should remain inside their respective feature services.

For example:

- `features/products/services/product.service.ts`
- `features/billing/services/invoice.service.ts`
- `features/customers/services/customer.service.ts`

These feature services should use the shared API client.

---

# 9. Config Folder

The `config/` directory contains application-level configuration.

```text
config/
├── navigation.ts
├── permissions.ts
├── industry-config.ts
└── app-config.ts
```

### Navigation configuration

Controls which navigation items are available in the merchant dashboard.

### Permission configuration

Defines frontend permission identifiers and their relationship to features and actions.

### Industry configuration

Defines industry identifiers and supported extension configuration.

### Application configuration

Contains application-wide settings that do not belong to an individual feature.

Do not use configuration as a replacement for actual business logic.

---

# 10. Import and Dependency Rules

Maintain clear dependency boundaries.

### Recommended dependency direction

```text
app/
  ↓
features/
  ↓
common/ + services/
```

Industry extensions may be consumed by features through explicit integration points.

### Rules

1. `app/` imports feature public exports.
2. A feature may import reusable components from `common/`.
3. A feature may use the shared API infrastructure from `services/`.
4. Features should not directly import another feature's internal implementation files.
5. Cross-feature functionality should be exposed through a clear public API or a deliberate application-level composition.
6. `common/` must not import from `features/`.
7. `common/` must not contain product-specific or invoice-specific business logic.
8. Industry extensions must not duplicate the merchant core.
9. Avoid circular imports.
10. Do not create unnecessary index files for every directory; expose only meaningful public APIs.

### Example of correct import

```tsx
import { ProductsPage } from "@/features/products";
```

### Avoid

```tsx
import { ProductTable } from "@/features/products/components/internal/ProductTable";
```

The internal component should remain private unless another feature genuinely needs it through a documented public API.

---

# 11. Merchant Roles and Permissions

The merchant application supports multiple users belonging to a merchant business.

Example roles:

- Business Owner
- Manager
- Accountant
- Sales Staff
- Inventory Staff

Permissions should be action-based.

Examples:

```text
products.view
products.create
products.update
products.delete

invoices.view
invoices.create
invoices.update
invoices.cancel

customers.view
customers.create
customers.update

inventory.view
inventory.adjust

reports.view
staff.manage
settings.manage
```

Frontend permission checks should control the visibility and availability of actions.

**Security requirement:** The backend must independently enforce authentication, merchant tenant isolation, role-based permissions, and access to every protected resource. Hiding a button in the frontend is not security.

---

# 12. Multi-Tenant Architecture Awareness

This is a SaaS application, so every merchant's business data must remain isolated.

The frontend should work with the authenticated merchant context.

Examples of merchant-owned data:

- Products
- Customers
- Suppliers
- Invoices
- Purchases
- Inventory
- Payments
- Reports
- Staff

Do not trust a merchant ID supplied by the browser as proof of authorization.

The backend must derive or verify the authorized tenant context from the authenticated session and enforce tenant isolation on every relevant operation.

---

# 13. Development Standards

Follow these standards while developing every feature.

### TypeScript

- Use strict TypeScript.
- Avoid `any` unless there is a documented reason.
- Define clear request, response, and domain types.
- Reuse common types only when their meaning is genuinely shared.

### Components

- Keep components focused on one responsibility.
- Avoid very large components.
- Separate complex forms into smaller components.
- Reuse common UI components.
- Keep feature-specific UI inside its feature.

### Business logic

- Keep business calculations outside presentation components.
- Put feature-specific calculations in the feature's `utils/` or dedicated domain modules.
- Avoid duplicating calculations.
- Validate important financial operations on the backend as well.

### API integration

- Use the centralized API client.
- Keep API operations inside feature services.
- Handle loading, empty, success, and error states.
- Avoid direct HTTP calls scattered across UI components.

### State management

- Use local component state for simple local interactions.
- Use feature hooks for feature-level state and data fetching.
- Introduce global state only when multiple distant parts of the application genuinely need shared client state.
- Avoid storing server data redundantly in multiple state systems.

### Testing

- Test important utility functions.
- Test GST calculations and rounding behavior.
- Test form validation.
- Test permissions and protected workflows.
- Add integration and end-to-end tests for critical merchant journeys.

---

# 14. Feature Development Workflow

Every new module should follow this workflow.

**Step 1 — Understand the requirement**

Identify the business workflow, users, permissions, and industry requirements.

**Step 2 — Inspect existing architecture**

Check for existing reusable components, utilities, types, API clients, and feature modules.

**Step 3 — Define the feature structure**

Create only the folders and files the feature actually needs.

**Step 4 — Build the feature UI**

Create the feature page and its feature-specific components.

**Step 5 — Implement validation and business logic**

Keep calculations and domain rules outside presentation components.

**Step 6 — Integrate APIs**

Use the shared API client and feature-specific service.

**Step 7 — Integrate common components**

Reuse existing tables, forms, inputs, dialogs, and layouts where appropriate.

**Step 8 — Integrate industry extensions**

Add industry-specific functionality through explicit extension points.

**Step 9 — Implement permissions**

Check the required frontend permissions and ensure the backend enforces them.

**Step 10 — Test and review**

Verify functionality, edge cases, error states, responsiveness, and architectural boundaries.

---

# 15. Architecture Rules — Quick Reference

| Area | Rule |
|---|---|
| `app/` | Routing only |
| `features/` | Actual feature implementation |
| `common/` | Shared UI and reusable utilities |
| `industries/` | Industry-specific extensions |
| `services/` | Shared infrastructure |
| `config/` | Application configuration |
| Feature components | Stay inside their feature |
| Shared components | Live in common |
| GST calculations | Billing feature |
| Product calculations | Products or relevant domain module |
| API operations | Feature services |
| API client | Shared services |
| Authentication | Shared infrastructure |
| Permissions | Config + feature integration + backend enforcement |
| Tenant isolation | Backend-enforced |

---

# 16. Future Frontend Applications

The merchant frontend is one application within the overall SaaS platform.

Keep the other applications separate.

```text
gst-billing-software/
│
├── public-website/
│
├── merchant-frontend/
│
├── super-admin-frontend/
│
└── dealer-frontend/       # Introduce later
```

### Public Website

- Landing pages
- Product information
- Pricing
- Registration
- Login entry points
- Free business tools

### Merchant Frontend

- Dashboard
- Products
- Customers
- Suppliers
- GST billing
- Purchases
- Inventory
- Payments
- Reports
- Staff
- Settings

### Super Admin Frontend

- Merchant management
- Subscription management
- Plans and pricing
- Payments
- Dealer management
- Commission management
- Platform analytics
- Support and administration

### Dealer Frontend

- Dealer dashboard
- Referral links
- Merchant onboarding referrals
- Subscription sales
- Commission tracking
- Payout history

These applications can integrate with the same backend platform while maintaining separate frontend responsibilities and access boundaries.

---

# 17. Final Architecture Decision

The merchant frontend will follow:

**Modular Feature-Based Architecture + Industry Extension Architecture.**

The most important principle is:

- One merchant frontend.
- One shared business core.
- Independent feature modules.
- Reusable common components.
- Configurable industry extensions.
- Centralized API infrastructure.
- Clear module boundaries.
- Backend-enforced tenant and permission security.

Do not build separate merchant applications for tiles, medical, electronics, hardware, or wholesale businesses.

Build the shared core once and extend it through industry-specific configurations and modules.

**Development philosophy:** Keep the architecture simple, modular, reusable, and scalable. Do not introduce abstractions until there is a real requirement for them.