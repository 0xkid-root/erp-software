'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { EyeIcon, PencilIcon, PlusIcon, Trash2Icon, UserPlusIcon, UsersIcon, WalletIcon, WalletMinimalIcon } from 'lucide-react'

import {
  ActionMenu,
  InlineAlert,
  ListToolbar,
  StatCard,
  StatusBadge,
} from '@/common/components/data'
import { ConfirmationDialog } from '@/common/components/feedback'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import {
  DataTable,
  TablePagination,
  type DataTableColumn,
} from '@/common/components/tables'
import { buttonVariants } from '@/common/components/ui/button'
import { NativeSelect } from '@/common/components/ui/native-select'
import {
  useListController,
  type ListFilterConfig,
} from '@/common/hooks/use-list-controller'
import { cn, formatCurrency, formatNumber } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import { customerService } from '../services/customer.service'
import {
  CUSTOMER_TYPE_LABELS,
  type CustomerView,
} from '../types/customer.types'
import type { CustomerType } from '../types/customer.types'
import { buildCustomerViews, getCustomerDisplayName } from '../utils/customer-views'

export function CustomerListPage() {
  const router = useRouter()
  const customers = useMockDb((state) => state.customers)
  const invoices = useMockDb((state) => state.invoices)
  const payments = useMockDb((state) => state.payments)

  const [deleteTarget, setDeleteTarget] = useState<CustomerView | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const views = useMemo(
    () => buildCustomerViews(customers, invoices, payments),
    [customers, invoices, payments],
  )

  const filters = useMemo<ListFilterConfig<CustomerView>[]>(
    () => [
      { key: 'type', getValue: (customer) => customer.customerType },
      { key: 'status', getValue: (customer) => customer.status },
      {
        key: 'outstanding',
        getValue: (customer) => (customer.outstandingAmount > 0 ? 'due' : 'clear'),
      },
    ],
    [],
  )

  const list = useListController<CustomerView>({
    items: views,
    getSearchText: (customer) =>
      `${customer.name} ${customer.businessName} ${customer.mobile} ${customer.gstin} ${customer.city} ${customer.email}`,
    filters,
    getSortValue: (customer, sortId) => {
      switch (sortId) {
        case 'name':
          return getCustomerDisplayName(customer)
        case 'mobile':
          return customer.mobile
        case 'type':
          return CUSTOMER_TYPE_LABELS[customer.customerType]
        case 'totalSales':
          return customer.totalSales
        case 'outstanding':
          return customer.outstandingAmount
        default:
          return null
      }
    },
    initialSort: { id: 'name', direction: 'asc' },
  })

  const stats = useMemo(
    () => ({
      total: views.length,
      active: views.filter((customer) => customer.status === 'active').length,
      receivable: views.reduce((sum, customer) => sum + customer.outstandingAmount, 0),
      withDue: views.filter((customer) => customer.outstandingAmount > 0).length,
    }),
    [views],
  )

  async function confirmDelete() {
    if (!deleteTarget) return
    setIsDeleting(true)
    setActionError(null)
    try {
      await customerService.remove(deleteTarget.id)
      setDeleteTarget(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to delete customer.')
      setDeleteTarget(null)
    } finally {
      setIsDeleting(false)
    }
  }

  const columns: DataTableColumn<CustomerView>[] = [
    {
      id: 'name',
      label: 'Customer',
      header: 'Customer',
      sortable: true,
      cell: (customer) => (
        <div className="flex min-w-48 flex-col">
          <Link
            href={`/customers/${customer.id}`}
            className="font-medium text-foreground outline-none hover:text-primary focus-visible:underline"
          >
            {getCustomerDisplayName(customer)}
          </Link>
          <span className="text-xs text-muted-foreground">
            {customer.businessName && customer.businessName !== customer.name
              ? `${customer.name} · ${customer.city || '—'}`
              : `${customer.city || '—'}, ${customer.state || '—'}`}
          </span>
        </div>
      ),
    },
    {
      id: 'mobile',
      label: 'Mobile',
      header: 'Mobile',
      sortable: true,
      cell: (customer) => <span className="whitespace-nowrap tabular-nums">{customer.mobile}</span>,
    },
    {
      id: 'gstin',
      label: 'GSTIN',
      header: 'GSTIN',
      cell: (customer) =>
        customer.gstin ? (
          <span className="font-mono text-xs">{customer.gstin}</span>
        ) : (
          <span className="text-muted-foreground">Walk-in / unregistered</span>
        ),
    },
    {
      id: 'type',
      label: 'Type',
      header: 'Type',
      sortable: true,
      cell: (customer) => CUSTOMER_TYPE_LABELS[customer.customerType],
    },
    {
      id: 'totalSales',
      label: 'Total sales',
      header: 'Total sales',
      sortable: true,
      className: 'text-right tabular-nums',
      headerClassName: 'text-right',
      cell: (customer) => formatCurrency(customer.totalSales, { fractionDigits: 0 }),
    },
    {
      id: 'outstanding',
      label: 'Outstanding',
      header: 'Outstanding',
      sortable: true,
      className: 'text-right tabular-nums',
      headerClassName: 'text-right',
      cell: (customer) => (
        <span className={customer.outstandingAmount > 0 ? 'font-medium text-foreground' : 'text-muted-foreground'}>
          {formatCurrency(customer.outstandingAmount, { fractionDigits: 0 })}
        </span>
      ),
    },
    {
      id: 'status',
      label: 'Status',
      header: 'Status',
      cell: (customer) => (
        <StatusBadge tone={customer.status === 'active' ? 'success' : 'neutral'}>
          {customer.status === 'active' ? 'Active' : 'Inactive'}
        </StatusBadge>
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      header: <span className="sr-only">Actions</span>,
      className: 'w-10 text-right',
      headerClassName: 'w-10',
      cell: (customer) => (
        <div className="flex justify-end">
          <ActionMenu
            label={`Actions for ${getCustomerDisplayName(customer)}`}
            actions={[
              { id: 'view', label: 'View details', icon: EyeIcon, onSelect: () => router.push(`/customers/${customer.id}`) },
              { id: 'edit', label: 'Edit customer', icon: PencilIcon, onSelect: () => router.push(`/customers/${customer.id}/edit`) },
              {
                id: 'delete',
                label: 'Delete customer',
                icon: Trash2Icon,
                variant: 'destructive',
                separatorBefore: true,
                onSelect: () => setDeleteTarget(customer),
              },
            ]}
          />
        </div>
      ),
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="Customers"
        description="Retail walk-ins, wholesalers, contractors and builders with live sales and outstanding balances."
        actions={
          <Link href="/customers/new" className={cn(buttonVariants())}>
            <PlusIcon aria-hidden="true" />
            Add customer
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total customers" value={formatNumber(stats.total)} icon={<UsersIcon />} tone="primary" />
        <StatCard label="Active customers" value={formatNumber(stats.active)} icon={<UserPlusIcon />} tone="success" />
        <StatCard label="Total receivable" value={formatCurrency(stats.receivable, { fractionDigits: 0 })} icon={<WalletIcon />} tone="warning" />
        <StatCard label="Accounts with dues" value={formatNumber(stats.withDue)} icon={<WalletMinimalIcon />} tone="default" />
      </div>

      {actionError ? <InlineAlert tone="error">{actionError}</InlineAlert> : null}

      <div className="flex flex-col gap-4">
        <ListToolbar
          searchValue={list.query}
          onSearchChange={list.setQuery}
          searchLabel="Search customers"
          searchPlaceholder="Search name, mobile, business or GSTIN…"
          showReset={list.hasActiveFilters}
          onReset={list.resetFilters}
          filters={
            <>
              <NativeSelect
                aria-label="Filter by customer type"
                className="sm:w-40"
                value={list.filterValues.type}
                onChange={(event) => list.setFilter('type', event.target.value)}
              >
                <option value="">All types</option>
                {(Object.keys(CUSTOMER_TYPE_LABELS) as CustomerType[]).map((type) => (
                  <option key={type} value={type}>
                    {CUSTOMER_TYPE_LABELS[type]}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                aria-label="Filter by outstanding"
                className="sm:w-44"
                value={list.filterValues.outstanding}
                onChange={(event) => list.setFilter('outstanding', event.target.value)}
              >
                <option value="">All balances</option>
                <option value="due">Has outstanding</option>
                <option value="clear">No outstanding</option>
              </NativeSelect>
              <NativeSelect
                aria-label="Filter by status"
                className="sm:w-36"
                value={list.filterValues.status}
                onChange={(event) => list.setFilter('status', event.target.value)}
              >
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </NativeSelect>
            </>
          }
        />

        <DataTable
          caption="Customers with contact, GSTIN, sales and outstanding balance"
          columns={columns}
          data={list.pageItems}
          getRowId={(customer) => customer.id}
          sort={list.sort}
          onSortChange={list.toggleSort}
        />

        <TablePagination
          page={list.page}
          pageSize={list.pageSize}
          totalItems={list.totalItems}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </div>

      <ConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title="Delete customer?"
        description={
          deleteTarget
            ? `${getCustomerDisplayName(deleteTarget)} will be removed. Customers with sales documents or projects cannot be deleted.`
            : undefined
        }
        confirmLabel="Delete customer"
        variant="destructive"
        isConfirming={isDeleting}
        onConfirm={confirmDelete}
      />
    </PageContainer>
  )
}
