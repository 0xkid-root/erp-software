'use client'

import Link from 'next/link'
import {
  FileTextIcon,
  PackagePlusIcon,
  ReceiptIcon,
  UserPlusIcon,
  type LucideIcon,
} from 'lucide-react'

import { buttonVariants } from '@/common/components/ui/button'
import { cn } from '@/common/utils/cn'

interface QuickAction {
  id: string
  label: string
  href: string
  icon: LucideIcon
  primary?: boolean
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    id: 'create-invoice',
    label: 'Create Invoice',
    href: '/invoices/new',
    icon: ReceiptIcon,
    primary: true,
  },
  {
    id: 'add-product',
    label: 'Add Product',
    href: '/products/new',
    icon: PackagePlusIcon,
  },
  {
    id: 'add-customer',
    label: 'Add Customer',
    href: '/customers/new',
    icon: UserPlusIcon,
  },
  {
    id: 'create-quotation',
    label: 'Create Quotation',
    href: '/quotations/new',
    icon: FileTextIcon,
  },
]

/** Dashboard shortcuts linked to the Phase 3 business module routes. */
export function QuickActions() {
  return (
    <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
      {QUICK_ACTIONS.map((action) => {
        const Icon = action.icon
        return (
          <Link
            key={action.id}
            href={action.href}
            className={cn(
              buttonVariants({ variant: action.primary ? 'default' : 'outline' }),
              'h-9 justify-center px-3 max-sm:w-full sm:justify-start',
            )}
          >
            <Icon aria-hidden="true" />
            {action.label}
          </Link>
        )
      })}
    </div>
  )
}
