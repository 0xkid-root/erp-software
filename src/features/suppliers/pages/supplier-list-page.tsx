'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { EyeIcon, FactoryIcon, PencilIcon, PlusIcon, Trash2Icon, TruckIcon, WalletIcon } from 'lucide-react'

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

import { supplierService } from '../services/supplier.service'
import type { SupplierView } from '../types/supplier.types'
import { buildSupplierViews } from '../utils/supplier-views'

export function SupplierListPage() {
  const router = useRouter()
  const suppliers = useMockDb((state) => state.suppliers)
  const purchases = useMockDb((state) => state.purchases)
  const payments = useMockDb((state) => state.payments)

  const [deleteTarget, setDeleteTarget] = useState<SupplierView | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const views = useMemo(
    () => buildSupplierViews(suppliers, purchases, payments),
    [suppliers, purchases, payments],
  )

  const filters = useMemo<ListFilterConfig<SupplierView>[]>(
    () => [
      { key: 'status', getValue: (supplier) => supplier.status },
      {
        key: 'payable',
        getValue: (supplier) => (supplier.outstandingPayable > 0 ? 'due' : 'clear'),
      },
      { key: 'state', getValue: (supplier) => supplier.state },
    ],
    [],
  )

  const list = useListController<SupplierView>({
    items: views,
    getSearchText: (supplier) =>
      `${supplier.name} ${supplier.contactPerson} ${supplier.mobile} ${supplier.gstin} ${supplier.city} ${supplier.state}`,
    filters,
    getSortValue: (supplier, sortId) => {
      switch (sortId) {
        case 'name':
          return supplier.name
        case 'city':
          return supplier.city
        case 'totalPurchases':
          return supplier.totalPurchases
        case 'payable':
          return supplier.outstandingPayable
        default:
          return null
      }
    },
    initialSort: { id: 'name', direction: 'asc' },
  })

  const stats = useMemo(
    () => ({
      total: views.length,
      active: views.filter((supplier) => supplier.status === 'active').length,
      payable: views.reduce((sum, supplier) => sum + supplier.outstandingPayable, 0),
      purchases: views.reduce((sum, supplier) => sum + supplier.totalPurchases, 0),
    }),
    [views],
  )

  const states = useMemo(
    () => Array.from(new Set(suppliers.map((supplier) => supplier.state))).sort(),
    [suppliers],
  )

  async function confirmDelete() {
    if (!deleteTarget) return
    setIsDeleting(true)
    setActionError(null)
    try {
      await supplierService.remove(deleteTarget.id)
      setDeleteTarget(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to delete supplier.')
      setDeleteTarget(null)
    } finally {
      setIsDeleting(false)
    }
  }

  const columns: DataTableColumn<SupplierView>[] = [
    {
      id: 'name',
      label: 'Supplier',
      header: 'Supplier',
      sortable: true,
      cell: (supplier) => (
        <div className="flex min-w-48 flex-col">
          <Link
            href={`/suppliers/${supplier.id}`}
            className="font-medium text-foreground outline-none hover:text-primary focus-visible:underline"
          >
            {supplier.name}
          </Link>
          <span className="text-xs text-muted-foreground">
            {supplier.contactPerson} · {supplier.mobile}
          </span>
        </div>
      ),
    },
    {
      id: 'gstin',
      label: 'GSTIN',
      header: 'GSTIN',
      cell: (supplier) => <span className="font-mono text-xs">{supplier.gstin}</span>,
    },
    {
      id: 'city',
      label: 'Location',
      header: 'Location',
      sortable: true,
      cell: (supplier) => (
        <span>
          {supplier.city}, {supplier.state}
        </span>
      ),
    },
    {
      id: 'totalPurchases',
      label: 'Total purchases',
      header: 'Total purchases',
      sortable: true,
      className: 'text-right tabular-nums',
      headerClassName: 'text-right',
      cell: (supplier) => formatCurrency(supplier.totalPurchases, { fractionDigits: 0 }),
    },
    {
      id: 'payable',
      label: 'Outstanding payable',
      header: 'Outstanding',
      sortable: true,
      className: 'text-right tabular-nums',
      headerClassName: 'text-right',
      cell: (supplier) => (
        <span className={supplier.outstandingPayable > 0 ? 'font-medium text-foreground' : 'text-muted-foreground'}>
          {formatCurrency(supplier.outstandingPayable, { fractionDigits: 0 })}
        </span>
      ),
    },
    {
      id: 'status',
      label: 'Status',
      header: 'Status',
      cell: (supplier) => (
        <StatusBadge tone={supplier.status === 'active' ? 'success' : 'neutral'}>
          {supplier.status === 'active' ? 'Active' : 'Inactive'}
        </StatusBadge>
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      header: <span className="sr-only">Actions</span>,
      className: 'w-10 text-right',
      headerClassName: 'w-10',
      cell: (supplier) => (
        <div className="flex justify-end">
          <ActionMenu
            label={`Actions for ${supplier.name}`}
            actions={[
              { id: 'view', label: 'View details', icon: EyeIcon, onSelect: () => router.push(`/suppliers/${supplier.id}`) },
              { id: 'edit', label: 'Edit supplier', icon: PencilIcon, onSelect: () => router.push(`/suppliers/${supplier.id}/edit`) },
              {
                id: 'delete',
                label: 'Delete supplier',
                icon: Trash2Icon,
                variant: 'destructive',
                separatorBefore: true,
                onSelect: () => setDeleteTarget(supplier),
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
        title="Suppliers"
        description="Brands, distributors and vendors with purchase history and outstanding payables."
        actions={
          <Link href="/suppliers/new" className={cn(buttonVariants())}>
            <PlusIcon aria-hidden="true" />
            Add supplier
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total suppliers" value={formatNumber(stats.total)} icon={<FactoryIcon />} tone="primary" />
        <StatCard label="Active suppliers" value={formatNumber(stats.active)} icon={<TruckIcon />} tone="success" />
        <StatCard label="Total purchases" value={formatCurrency(stats.purchases, { fractionDigits: 0 })} icon={<TruckIcon />} tone="primary" />
        <StatCard label="Outstanding payable" value={formatCurrency(stats.payable, { fractionDigits: 0 })} icon={<WalletIcon />} tone="warning" />
      </div>

      {actionError ? <InlineAlert tone="error">{actionError}</InlineAlert> : null}

      <div className="flex flex-col gap-4">
        <ListToolbar
          searchValue={list.query}
          onSearchChange={list.setQuery}
          searchLabel="Search suppliers"
          searchPlaceholder="Search name, contact, GSTIN or city…"
          showReset={list.hasActiveFilters}
          onReset={list.resetFilters}
          filters={
            <>
              <NativeSelect
                aria-label="Filter by state"
                className="sm:w-44"
                value={list.filterValues.state}
                onChange={(event) => list.setFilter('state', event.target.value)}
              >
                <option value="">All states</option>
                {states.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                aria-label="Filter by payable"
                className="sm:w-44"
                value={list.filterValues.payable}
                onChange={(event) => list.setFilter('payable', event.target.value)}
              >
                <option value="">All balances</option>
                <option value="due">Payable outstanding</option>
                <option value="clear">Fully settled</option>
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
          caption="Suppliers with contact, GSTIN, purchases and outstanding payable"
          columns={columns}
          data={list.pageItems}
          getRowId={(supplier) => supplier.id}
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
        title="Delete supplier?"
        description={
          deleteTarget
            ? `${deleteTarget.name} will be removed. Suppliers with purchase bills or payments cannot be deleted.`
            : undefined
        }
        confirmLabel="Delete supplier"
        variant="destructive"
        isConfirming={isDeleting}
        onConfirm={confirmDelete}
      />
    </PageContainer>
  )
}
