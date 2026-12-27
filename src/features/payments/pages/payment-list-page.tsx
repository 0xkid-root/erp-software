'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  ExternalLinkIcon,
  PlusIcon,
  WalletIcon,
} from 'lucide-react'

import { ExportCsvButton, ListToolbar, StatCard, StatusBadge } from '@/common/components/data'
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

import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_REFERENCE_LABELS,
  type PaymentMethod,
} from '../types/payment.types'
import { buildPaymentViews, type PaymentView } from '../utils/payment-views'

export type PaymentListMode = 'all' | 'received' | 'made'

const MODE_COPY: Record<
  PaymentListMode,
  { title: string; description: string; newDirection: 'received' | 'made' }
> = {
  all: {
    title: 'Payments',
    description: 'Customer receipts and supplier payments in one ledger with references to invoices, orders and purchases.',
    newDirection: 'received',
  },
  received: {
    title: 'Payments Received',
    description: 'Money received from customers against invoices, sales order advances and on-account advances.',
    newDirection: 'received',
  },
  made: {
    title: 'Payments Made',
    description: 'Payments made to suppliers against confirmed purchase bills.',
    newDirection: 'made',
  },
}

const TABS: readonly { mode: PaymentListMode; label: string; href: string }[] = [
  { mode: 'all', label: 'All payments', href: '/payments' },
  { mode: 'received', label: 'Received', href: '/payments/received' },
  { mode: 'made', label: 'Made', href: '/payments/made' },
]

export interface PaymentListPageProps {
  mode?: PaymentListMode
}

export function PaymentListPage({ mode = 'all' }: PaymentListPageProps) {
  const payments = useMockDb((state) => state.payments)
  const customers = useMockDb((state) => state.customers)
  const suppliers = useMockDb((state) => state.suppliers)

  const views = useMemo(
    () =>
      buildPaymentViews(payments, customers, suppliers)
        .filter((payment) => mode === 'all' || payment.direction === mode)
        .sort((a, b) => b.date.localeCompare(a.date) || b.paymentNumber.localeCompare(a.paymentNumber)),
    [payments, customers, suppliers, mode],
  )

  const filters = useMemo<ListFilterConfig<PaymentView>[]>(
    () => [
      { key: 'method', getValue: (row) => row.method },
      { key: 'reference', getValue: (row) => row.referenceType },
      ...(mode === 'all'
        ? [{ key: 'direction', getValue: (row: PaymentView) => row.direction }]
        : []),
    ],
    [mode],
  )

  const list = useListController<PaymentView>({
    items: views,
    getSearchText: (row) =>
      `${row.paymentNumber} ${row.partyName} ${row.referenceNumber} ${row.transactionReference} ${row.notes}`,
    filters,
    getSortValue: (row, sortId) => {
      switch (sortId) {
        case 'number':
          return row.paymentNumber
        case 'date':
          return row.date
        case 'party':
          return row.partyName
        case 'amount':
          return row.amount
        default:
          return null
      }
    },
    initialSort: { id: 'date', direction: 'desc' },
  })

  const stats = useMemo(() => {
    const received = views
      .filter((row) => row.direction === 'received')
      .reduce((sum, row) => sum + row.amount, 0)
    const made = views
      .filter((row) => row.direction === 'made')
      .reduce((sum, row) => sum + row.amount, 0)
    return { count: views.length, received, made, net: received - made }
  }, [views])

  const copy = MODE_COPY[mode]

  const columns: DataTableColumn<PaymentView>[] = [
    {
      id: 'number',
      label: 'Payment',
      header: 'Payment',
      sortable: true,
      cell: (row) => (
        <div className="flex flex-col">
          <span className="font-medium text-foreground">{row.paymentNumber}</span>
          <span className="text-xs text-muted-foreground">{formatDate(row.date)}</span>
        </div>
      ),
    },
    {
      id: 'direction',
      label: 'Type',
      header: 'Type',
      cell: (row) => (
        <StatusBadge tone={row.direction === 'received' ? 'success' : 'warning'}>
          {row.direction === 'received' ? 'Received' : 'Paid'}
        </StatusBadge>
      ),
    },
    {
      id: 'party',
      label: 'Party',
      header: 'Customer / Supplier',
      sortable: true,
      cell: (row) => (
        <div className="flex flex-col">
          <span className="font-medium text-foreground">{row.partyName}</span>
          <span className="text-xs text-muted-foreground">{row.partyKindLabel}</span>
        </div>
      ),
    },
    {
      id: 'reference',
      label: 'Reference',
      header: 'Reference',
      cell: (row) => (
        <div className="flex flex-col">
          <span className="text-foreground">
            {row.referenceType === 'advance'
              ? PAYMENT_REFERENCE_LABELS.advance
              : row.referenceNumber || PAYMENT_REFERENCE_LABELS[row.referenceType]}
          </span>
          <span className="text-xs text-muted-foreground">
            {PAYMENT_REFERENCE_LABELS[row.referenceType]}
          </span>
        </div>
      ),
    },
    {
      id: 'method',
      label: 'Method',
      header: 'Method',
      cell: (row) => (
        <div className="flex flex-col">
          <span>{PAYMENT_METHOD_LABELS[row.method]}</span>
          {row.transactionReference ? (
            <span className="text-xs text-muted-foreground">{row.transactionReference}</span>
          ) : null}
        </div>
      ),
    },
    {
      id: 'account',
      label: 'Account',
      header: 'Account',
      cell: (row) => (
        <span className="text-xs text-muted-foreground">{row.accountName}</span>
      ),
    },
    {
      id: 'amount',
      label: 'Amount',
      header: 'Amount',
      sortable: true,
      className: 'text-right font-medium tabular-nums whitespace-nowrap',
      headerClassName: 'text-right',
      cell: (row) => (
        <span className={row.direction === 'received' ? 'text-success' : 'text-destructive'}>
          {row.direction === 'received' ? '+' : 'âˆ’'}
          {formatCurrency(row.amount)}
        </span>
      ),
    },
    {
      id: 'notes',
      label: 'Notes',
      header: 'Notes',
      cell: (row) => (
        <span className="block max-w-48 truncate text-xs text-muted-foreground">
          {row.notes || 'â€”'}
        </span>
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      header: <span className="sr-only">Actions</span>,
      className: 'w-10 text-right',
      headerClassName: 'w-10',
      cell: (row) =>
        row.referenceHref ? (
          <div className="flex justify-end">
            <Link
              href={row.referenceHref}
              aria-label={`Open ${row.referenceNumber}`}
              className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <ExternalLinkIcon aria-hidden="true" className="size-4" />
            </Link>
          </div>
        ) : null,
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title={copy.title}
        description={copy.description}
        actions={
          <div className="flex flex-wrap gap-2">
            <ExportCsvButton filename={`payments-${mode}.csv`} headers={['Payment #','Date','Direction','Party','Party Type','Reference Type','Reference #','Method','Account','Transaction Ref','Amount','Notes']} rows={list.filteredItems.map((r)=>[r.paymentNumber,r.date,r.direction,r.partyName,r.partyKindLabel,PAYMENT_REFERENCE_LABELS[r.referenceType],r.referenceNumber||'',PAYMENT_METHOD_LABELS[r.method],r.accountName,r.transactionReference||'',r.amount,r.notes||''])} />
            <Link
              href={`/payments/new?direction=${copy.newDirection}`}
              className={cn(buttonVariants())}
            >
              <PlusIcon aria-hidden="true" />
              {copy.newDirection === 'received' ? 'Record receipt' : 'Record payment'}
            </Link>
          </div>
        }
      />

      <nav aria-label="Payment views" className="flex flex-wrap gap-1">
        {TABS.map((tab) => (
          <Link
            key={tab.mode}
            href={tab.href}
            aria-current={mode === tab.mode ? 'page' : undefined}
            className={cn(
              'rounded-lg px-3 py-1.5 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50',
              mode === tab.mode
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Entries" value={formatNumber(stats.count)} icon={<WalletIcon />} tone="primary" />
        <StatCard label="Total received" value={formatCurrency(stats.received, { fractionDigits: 0 })} icon={<ArrowDownLeftIcon />} tone="success" />
        <StatCard label="Total paid out" value={formatCurrency(stats.made, { fractionDigits: 0 })} icon={<ArrowUpRightIcon />} tone="warning" />
        <StatCard label="Net cash movement" value={formatCurrency(stats.net, { fractionDigits: 0 })} hint="Received minus paid out" tone="default" />
      </div>

      <div className="flex flex-col gap-4">
        <ListToolbar
          searchValue={list.query}
          onSearchChange={list.setQuery}
          searchLabel="Search payments"
          searchPlaceholder="Search payment number, party, reference or transaction IDâ€¦"
          showReset={list.hasActiveFilters}
          onReset={list.resetFilters}
          filters={
            <>
              {mode === 'all' ? (
                <NativeSelect
                  aria-label="Filter by direction"
                  className="sm:w-36"
                  value={list.filterValues.direction}
                  onChange={(event) => list.setFilter('direction', event.target.value)}
                >
                  <option value="">All entries</option>
                  <option value="received">Received</option>
                  <option value="made">Paid</option>
                </NativeSelect>
              ) : null}
              <NativeSelect
                aria-label="Filter by payment method"
                className="sm:w-40"
                value={list.filterValues.method}
                onChange={(event) => list.setFilter('method', event.target.value)}
              >
                <option value="">All methods</option>
                {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((method) => (
                  <option key={method} value={method}>
                    {PAYMENT_METHOD_LABELS[method]}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                aria-label="Filter by reference type"
                className="sm:w-44"
                value={list.filterValues.reference}
                onChange={(event) => list.setFilter('reference', event.target.value)}
              >
                <option value="">All references</option>
                <option value="invoice">Invoice</option>
                <option value="quotation">Quotation advance</option>
                <option value="sales-order">Sales order advance</option>
                <option value="purchase">Purchase bill</option>
                <option value="advance">On-account advance</option>
              </NativeSelect>
            </>
          }
        />

        <DataTable
          caption="Payments ledger with direction, party, reference, method and amount"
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
    </PageContainer>
  )
}
