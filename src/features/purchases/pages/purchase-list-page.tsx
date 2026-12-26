'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  CheckCircle2Icon,
  EyeIcon,
  PencilIcon,
  PlusIcon,
  ShoppingBagIcon,
  Trash2Icon,
  WalletIcon,
} from 'lucide-react'

import {
  ActionMenu,
  InlineAlert,
  ListToolbar,
  StatCard,
  StatusBadge,
  type ActionMenuItem,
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
import { cn, formatCurrency, formatDate, formatNumber } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import { purchaseService } from '../services/purchase.service'
import type { PurchaseView } from '../types/purchase.types'
import {
  PURCHASE_PAYMENT_STATUS_LABELS,
  PURCHASE_PAYMENT_STATUS_TONES,
} from '../utils/purchase-views'
import { buildPurchaseViews } from '../utils/purchase-views'

type PendingAction = { type: 'confirm' | 'delete'; purchase: PurchaseView }

export function PurchaseListPage() {
  const router = useRouter()
  const purchases = useMockDb((state) => state.purchases)
  const suppliers = useMockDb((state) => state.suppliers)
  const payments = useMockDb((state) => state.payments)

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const views = useMemo(
    () =>
      buildPurchaseViews(purchases, suppliers, payments).sort((a, b) =>
        b.purchaseDate.localeCompare(a.purchaseDate),
      ),
    [purchases, suppliers, payments],
  )

  const filters = useMemo<ListFilterConfig<PurchaseView>[]>(
    () => [
      { key: 'status', getValue: (row) => row.paymentStatus },
      { key: 'supplier', getValue: (row) => row.supplierId },
    ],
    [],
  )

  const list = useListController<PurchaseView>({
    items: views,
    getSearchText: (row) =>
      `${row.purchaseNumber} ${row.supplierName} ${row.supplierInvoiceNumber}`,
    filters,
    getSortValue: (row, sortId) => {
      switch (sortId) {
        case 'number':
          return row.purchaseNumber
        case 'supplier':
          return row.supplierName
        case 'date':
          return row.purchaseDate
        case 'total':
          return row.totals.grandTotal
        case 'paid':
          return row.paidAmount
        case 'balance':
          return row.balanceAmount
        default:
          return null
      }
    },
    initialSort: { id: 'date', direction: 'desc' },
  })

  const stats = useMemo(() => {
    const confirmed = views.filter((row) => row.status === 'confirmed')
    return {
      count: views.length,
      drafts: views.filter((row) => row.status === 'draft').length,
      total: confirmed.reduce((sum, row) => sum + row.totals.grandTotal, 0),
      paid: confirmed.reduce((sum, row) => sum + row.paidAmount, 0),
      balance: confirmed.reduce((sum, row) => sum + row.balanceAmount, 0),
    }
  }, [views])

  async function runPendingAction() {
    if (!pendingAction) return
    setIsWorking(true)
    setActionError(null)
    try {
      if (pendingAction.type === 'confirm') {
        await purchaseService.confirm(pendingAction.purchase.id)
      } else {
        await purchaseService.remove(pendingAction.purchase.id)
      }
      setPendingAction(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update purchase.')
      setPendingAction(null)
    } finally {
      setIsWorking(false)
    }
  }

  function rowActions(purchase: PurchaseView) {
    const actions: ActionMenuItem[] = [
      {
        id: 'view',
        label: 'View purchase',
        icon: EyeIcon,
        onSelect: () => router.push(`/purchases/${purchase.id}`),
      },
    ]
    if (purchase.status === 'draft') {
      actions.push(
        {
          id: 'edit',
          label: 'Edit draft',
          icon: PencilIcon,
          onSelect: () => router.push(`/purchases/${purchase.id}/edit`),
        },
        {
          id: 'confirm',
          label: 'Confirm & add stock',
          icon: CheckCircle2Icon,
          onSelect: () => setPendingAction({ type: 'confirm', purchase }),
        },
        {
          id: 'delete',
          label: 'Delete draft',
          icon: Trash2Icon,
          variant: 'destructive',
          separatorBefore: true,
          onSelect: () => setPendingAction({ type: 'delete', purchase }),
        },
      )
    }
    if (purchase.status === 'confirmed' && purchase.balanceAmount > 0) {
      actions.push({
        id: 'payment',
        label: 'Record payment',
        icon: WalletIcon,
        onSelect: () =>
          router.push(
            `/payments/new?direction=made&purchaseId=${purchase.id}&supplierId=${purchase.supplierId}`,
          ),
      })
    }
    return <ActionMenu label={`Actions for ${purchase.purchaseNumber}`} actions={actions} />
  }

  const columns: DataTableColumn<PurchaseView>[] = [
    {
      id: 'number',
      label: 'Purchase',
      header: 'Purchase',
      sortable: true,
      cell: (row) => (
        <div className="flex flex-col">
          <Link
            href={`/purchases/${row.id}`}
            className="font-medium text-foreground outline-none hover:text-primary focus-visible:underline"
          >
            {row.purchaseNumber}
          </Link>
          <span className="text-xs text-muted-foreground">
            {row.supplierInvoiceNumber ? `Bill ${row.supplierInvoiceNumber}` : 'No supplier bill no.'}
          </span>
        </div>
      ),
    },
    {
      id: 'supplier',
      label: 'Supplier',
      header: 'Supplier',
      sortable: true,
      cell: (row) => row.supplierName,
    },
    {
      id: 'date',
      label: 'Purchase date',
      header: 'Date',
      sortable: true,
      cell: (row) => formatDate(row.purchaseDate),
    },
    {
      id: 'total',
      label: 'Total',
      header: 'Total',
      sortable: true,
      className: 'text-right font-medium tabular-nums',
      headerClassName: 'text-right',
      cell: (row) => formatCurrency(row.totals.grandTotal),
    },
    {
      id: 'paid',
      label: 'Paid',
      header: 'Paid',
      sortable: true,
      className: 'text-right tabular-nums',
      headerClassName: 'text-right',
      cell: (row) => formatCurrency(row.paidAmount),
    },
    {
      id: 'balance',
      label: 'Balance',
      header: 'Balance',
      sortable: true,
      className: 'text-right tabular-nums',
      headerClassName: 'text-right',
      cell: (row) => formatCurrency(row.balanceAmount),
    },
    {
      id: 'status',
      label: 'Status',
      header: 'Status',
      cell: (row) => (
        <StatusBadge tone={PURCHASE_PAYMENT_STATUS_TONES[row.paymentStatus]}>
          {PURCHASE_PAYMENT_STATUS_LABELS[row.paymentStatus]}
        </StatusBadge>
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      header: <span className="sr-only">Actions</span>,
      className: 'w-10 text-right',
      headerClassName: 'w-10',
      cell: (row) => <div className="flex justify-end">{rowActions(row)}</div>,
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="Purchases"
        description="Supplier purchase bills with GST, payment tracking and stock receiving. Confirming a purchase adds its quantities to mock inventory."
        actions={
          <Link href="/purchases/new" className={cn(buttonVariants())}>
            <PlusIcon aria-hidden="true" />
            New purchase
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total purchases" value={formatCurrency(stats.total, { fractionDigits: 0 })} hint={`${formatNumber(stats.count)} bills · ${formatNumber(stats.drafts)} draft`} icon={<ShoppingBagIcon />} tone="primary" />
        <StatCard label="Paid to suppliers" value={formatCurrency(stats.paid, { fractionDigits: 0 })} icon={<WalletIcon />} tone="success" />
        <StatCard label="Outstanding payable" value={formatCurrency(stats.balance, { fractionDigits: 0 })} icon={<WalletIcon />} tone="warning" />
        <StatCard label="Draft purchases" value={formatNumber(stats.drafts)} hint="Stock not yet received" icon={<PencilIcon />} tone="default" />
      </div>

      {actionError ? <InlineAlert tone="error">{actionError}</InlineAlert> : null}

      <div className="flex flex-col gap-4">
        <ListToolbar
          searchValue={list.query}
          onSearchChange={list.setQuery}
          searchLabel="Search purchases"
          searchPlaceholder="Search purchase number, supplier or bill number…"
          showReset={list.hasActiveFilters}
          onReset={list.resetFilters}
          filters={
            <>
              <NativeSelect
                aria-label="Filter by payment status"
                className="sm:w-44"
                value={list.filterValues.status}
                onChange={(event) => list.setFilter('status', event.target.value)}
              >
                <option value="">All statuses</option>
                <option value="draft">Draft</option>
                <option value="unpaid">Unpaid</option>
                <option value="partially-paid">Partially Paid</option>
                <option value="paid">Paid</option>
              </NativeSelect>
              <NativeSelect
                aria-label="Filter by supplier"
                className="sm:w-52"
                value={list.filterValues.supplier}
                onChange={(event) => list.setFilter('supplier', event.target.value)}
              >
                <option value="">All suppliers</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </NativeSelect>
            </>
          }
        />

        <DataTable
          caption="Purchase bills with supplier, date, total, paid, balance and payment status"
          columns={columns}
          data={list.pageItems}
          getRowId={(row) => row.id}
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
        open={pendingAction !== null}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null)
        }}
        title={
          pendingAction?.type === 'confirm'
            ? 'Confirm this purchase?'
            : 'Delete draft purchase?'
        }
        description={
          pendingAction?.type === 'confirm'
            ? `${pendingAction.purchase.purchaseNumber} will be locked and its quantities will be added to the primary warehouse stock lots with purchase movement entries.`
            : pendingAction
              ? `${pendingAction.purchase.purchaseNumber} will be permanently removed from the mock data.`
              : undefined
        }
        confirmLabel={pendingAction?.type === 'confirm' ? 'Confirm & add stock' : 'Delete draft'}
        variant={pendingAction?.type === 'delete' ? 'destructive' : 'default'}
        isConfirming={isWorking}
        onConfirm={runPendingAction}
      />
    </PageContainer>
  )
}
