import {
  ArrowLeftRight,
  BadgeIndianRupee,
  BarChart3,
  Bath,
  Boxes,
  CalendarCheck2,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  Factory,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  HandCoins,
  HardHat,
  LayoutDashboard,
  LayoutGrid,
  Package,
  Receipt,
  ReceiptText,
  Settings,
  ShoppingBag,
  Truck,
  UserCog,
  Users,
  Wallet,
  Warehouse,
  type LucideIcon,
} from 'lucide-react'

import { DEFAULT_INDUSTRY_ID, type IndustryId } from '@/config/industry-config'
import { PERMISSIONS, type Permission } from '@/config/permissions'

export type NavigationItemStatus = 'available' | 'coming-soon'

export interface NavigationItem {
  id: string
  label: string
  href: string
  description: string
  icon: LucideIcon
  permission: Permission
  status: NavigationItemStatus
}

export interface NavigationSection {
  id: string
  label: string
  items: NavigationItem[]
}

export interface NavigationBreadcrumb {
  id: string
  label: string
  href?: string
}

/**
 * Merchant navigation shared by every retail industry. Phase 3 made the
 * business modules available at their real routes; only Purchase Orders and
 * Contractors remain routed coming-soon placeholders under /dashboard.
 */
export const merchantNavigation: NavigationSection[] = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        href: '/dashboard',
        description: 'Daily business snapshot and shortcuts',
        icon: LayoutDashboard,
        permission: PERMISSIONS.dashboardView,
        status: 'available',
      },
    ],
  },
  {
    id: 'sales',
    label: 'Sales',
    items: [
      {
        id: 'customers',
        label: 'Customers',
        href: '/customers',
        description: 'Retail, wholesale, builder and contractor accounts',
        icon: Users,
        permission: PERMISSIONS.customersView,
        status: 'available',
      },
      {
        id: 'quotations',
        label: 'Quotations',
        href: '/quotations',
        description: 'Price estimates that convert into sales orders',
        icon: FileText,
        permission: PERMISSIONS.quotationsView,
        status: 'available',
      },
      {
        id: 'sales-orders',
        label: 'Sales Orders',
        href: '/sales-orders',
        description: 'Confirmed customer orders ready to deliver and bill',
        icon: ClipboardList,
        permission: PERMISSIONS.salesOrdersView,
        status: 'available',
      },
      {
        id: 'invoices',
        label: 'Invoices',
        href: '/invoices',
        description: 'GST invoices, payments and credit tracking',
        icon: Receipt,
        permission: PERMISSIONS.invoicesView,
        status: 'available',
      },
      {
        id: 'deliveries',
        label: 'Deliveries',
        href: '/deliveries',
        description: 'Dispatch challans and partial delivery status',
        icon: Truck,
        permission: PERMISSIONS.deliveriesView,
        status: 'available',
      },
    ],
  },
  {
    id: 'products-inventory',
    label: 'Products & Inventory',
    items: [
      {
        id: 'products',
        label: 'Products',
        href: '/products',
        description: 'Catalogue, rates, GST and industry attributes',
        icon: Package,
        permission: PERMISSIONS.productsView,
        status: 'available',
      },
      {
        id: 'categories',
        label: 'Categories',
        href: '/products/categories',
        description: 'Groups for tiles, sanitaryware and fittings',
        icon: LayoutGrid,
        permission: PERMISSIONS.categoriesView,
        status: 'available',
      },
      {
        id: 'inventory',
        label: 'Inventory',
        href: '/inventory',
        description: 'Stock on hand, lots, adjustments and movements',
        icon: Boxes,
        permission: PERMISSIONS.inventoryView,
        status: 'available',
      },
      {
        id: 'warehouses',
        label: 'Warehouses',
        href: '/warehouses',
        description: 'Showroom and godown stock locations',
        icon: Warehouse,
        permission: PERMISSIONS.warehousesView,
        status: 'available',
      },
      {
        id: 'stock-transfers',
        label: 'Stock Transfers',
        href: '/stock-transfers',
        description: 'Movement of stock lots between locations',
        icon: ArrowLeftRight,
        permission: PERMISSIONS.stockTransfersView,
        status: 'available',
      },
    ],
  },
  {
    id: 'purchases',
    label: 'Purchases',
    items: [
      {
        id: 'suppliers',
        label: 'Suppliers',
        href: '/suppliers',
        description: 'Brands, distributors and vendors',
        icon: Factory,
        permission: PERMISSIONS.suppliersView,
        status: 'available',
      },
      {
        id: 'purchases',
        label: 'Purchases',
        href: '/purchases',
        description: 'Purchase bills, stock receiving and payables',
        icon: ShoppingBag,
        permission: PERMISSIONS.purchasesView,
        status: 'available',
      },
      {
        id: 'purchase-orders',
        label: 'Purchase Orders',
        href: '/dashboard/purchase-orders',
        description: 'Orders raised on brands and distributors',
        icon: ClipboardCheck,
        permission: PERMISSIONS.purchaseOrdersView,
        status: 'coming-soon',
      },
    ],
  },
  {
    id: 'business-management',
    label: 'Business Management',
    items: [
      {
        id: 'projects',
        label: 'Projects',
        href: '/projects',
        description: 'Site projects and room-wise tile estimator',
        icon: FolderKanban,
        permission: PERMISSIONS.projectsView,
        status: 'available',
      },
      {
        id: 'contractors',
        label: 'Contractors',
        href: '/dashboard/contractors',
        description: 'Contractor and site account records',
        icon: HardHat,
        permission: PERMISSIONS.contractorsView,
        status: 'coming-soon',
      },
      {
        id: 'payments',
        label: 'Payments',
        href: '/payments',
        description: 'Receipts, payouts and outstanding balances',
        icon: Wallet,
        permission: PERMISSIONS.paymentsView,
        status: 'available',
      },
      {
        id: 'reports',
        label: 'Reports',
        href: '/reports',
        description: 'Sales, stock, tax and outstanding reports',
        icon: BarChart3,
        permission: PERMISSIONS.reportsView,
        status: 'available',
      },
    ],
  },
  {
    id: 'hr-payroll',
    label: 'HR & Payroll',
    items: [
      {
        id: 'staff',
        label: 'Staff & Employees',
        href: '/staff',
        description: 'Employee records, roles and employment details',
        icon: UserCog,
        permission: PERMISSIONS.staffView,
        status: 'available',
      },
      {
        id: 'attendance',
        label: 'Attendance',
        href: '/hr/attendance',
        description: 'Daily attendance, check-in/out and monthly view',
        icon: CalendarCheck2,
        permission: PERMISSIONS.staffView,
        status: 'available',
      },
      {
        id: 'leaves',
        label: 'Leave Management',
        href: '/hr/leaves',
        description: 'Leave requests, approvals and balances',
        icon: CalendarDays,
        permission: PERMISSIONS.staffView,
        status: 'available',
      },
      {
        id: 'payroll',
        label: 'Payroll',
        href: '/hr/payroll',
        description: 'Monthly payroll generation and salary calculations',
        icon: BadgeIndianRupee,
        permission: PERMISSIONS.staffView,
        status: 'available',
      },
      {
        id: 'salary-payments',
        label: 'Salary Payments',
        href: '/hr/salary-payments',
        description: 'Salary payouts, advances and outstanding balances',
        icon: HandCoins,
        permission: PERMISSIONS.staffView,
        status: 'available',
      },
      {
        id: 'payslips',
        label: 'Payslips',
        href: '/hr/payslips',
        description: 'Employee payslips, print and PDF-ready layout',
        icon: ReceiptText,
        permission: PERMISSIONS.staffView,
        status: 'available',
      },
      {
        id: 'expenses',
        label: 'Business Expenses',
        href: '/hr/expenses',
        description: 'Operating expenses, categories and monthly tracking',
        icon: FileSpreadsheet,
        permission: PERMISSIONS.staffView,
        status: 'available',
      },
      {
        id: 'hr-reports',
        label: 'HR Reports',
        href: '/hr/reports',
        description: 'Attendance, payroll, leave and expense reports',
        icon: BarChart3,
        permission: PERMISSIONS.reportsView,
        status: 'available',
      },
    ],
  },
  {
    id: 'administration',
    label: 'Administration',
    items: [
      {
        id: 'settings',
        label: 'Settings',
        href: '/settings',
        description: 'Business profile, taxes and preferences',
        icon: Settings,
        permission: PERMISSIONS.settingsManage,
        status: 'available',
      },
    ],
  },
]

/**
 * Industry extension point. Tiles & Sanitaryware adds its two industry modules
 * without touching the shared shell; future industries can append items to an
 * existing section (matching `id`) or register new sections.
 */
export const industryNavigation: Partial<Record<IndustryId, NavigationSection[]>> = {
  'tiles-sanitaryware': [
    {
      id: 'industry-tiles-sanitaryware',
      label: 'Tiles & Sanitaryware',
      items: [
        {
          id: 'tiles-management',
          label: 'Tiles Stock',
          href: '/tiles',
          description: 'Shade, caliber and batch stock with box conversion and counter sales',
          icon: Boxes,
          permission: PERMISSIONS.inventoryView,
          status: 'available',
        },
        {
          id: 'sanitaryware-management',
          label: 'Bathroom Sets',
          href: '/sanitaryware',
          description: 'Sanitaryware models, warranty and bathroom package builder',
          icon: Bath,
          permission: PERMISSIONS.productsView,
          status: 'available',
        },
      ],
    },
  ],
}

/** Merges the shared navigation with industry-specific navigation entries. */
export function getMerchantNavigation(
  industryId: IndustryId = DEFAULT_INDUSTRY_ID,
): NavigationSection[] {
  const extraSections = industryNavigation[industryId]

  if (!extraSections || extraSections.length === 0) {
    return merchantNavigation
  }

  const baseIds = new Set(merchantNavigation.map((section) => section.id))
  const merged = merchantNavigation.map((section) => {
    const additions = extraSections.filter((extra) => extra.id === section.id)
    if (additions.length === 0) {
      return section
    }
    return {
      ...section,
      items: [...section.items, ...additions.flatMap((extra) => extra.items)],
    }
  })

  return [
    ...merged,
    ...extraSections.filter((extra) => !baseIds.has(extra.id)),
  ]
}

export function getAllNavigationItems(
  sections: NavigationSection[],
): NavigationItem[] {
  return sections.flatMap((section) => section.items)
}

export function findNavigationItemByHref(
  sections: NavigationSection[],
  href: string,
): NavigationItem | undefined {
  return getAllNavigationItems(sections).find((item) => item.href === href)
}

/** Exact matches win; nested paths resolve to their longest matching module. */
export function findNavigationItemByPath(
  sections: NavigationSection[],
  pathname: string,
): NavigationItem | undefined {
  const items = getAllNavigationItems(sections)
  const exact = items.find((item) => item.href === pathname)
  if (exact) {
    return exact
  }

  return items
    .filter((item) => pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]
}

export function getNavigationSectionForItem(
  sections: NavigationSection[],
  itemId: string,
): NavigationSection | undefined {
  return sections.find((section) =>
    section.items.some((item) => item.id === itemId),
  )
}

export function getNavigationBreadcrumbs(
  sections: NavigationSection[],
  pathname: string,
): NavigationBreadcrumb[] {
  const item = findNavigationItemByPath(sections, pathname)
  if (!item) {
    return []
  }

  if (item.href === '/dashboard') {
    return [{ id: item.id, label: item.label, href: item.href }]
  }

  const section = getNavigationSectionForItem(sections, item.id)
  const trail: NavigationBreadcrumb[] = [
    { id: 'dashboard', label: 'Dashboard', href: '/dashboard' },
  ]

  // A section can share its id and label with its own item (e.g. Purchases);
  // skip that redundant crumb and keep ids scoped so list keys stay unique.
  if (section && section.id !== 'overview' && section.id !== item.id && section.label !== item.label) {
    trail.push({ id: `section-${section.id}`, label: section.label })
  }

  trail.push({ id: item.id, label: item.label, href: item.href })
  return trail
}
