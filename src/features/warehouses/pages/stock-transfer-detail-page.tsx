'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  SendIcon,
  XCircleIcon,
} from 'lucide-react'

import {
  DetailList,
  FormSection,
  InlineAlert,
  StatCard,
  StatusBadge,
} from '@/common/components/data'
import { ConfirmationDialog } from '@/common/components/feedback'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { Button, buttonVariants } from '@/common/components/ui/button'
import { cn, formatDate, formatNumber } from '@/common/utils'
import { getStockUnitLabel } from '@/features/inventory/utils/stock-units'
import { useMockDb } from '@/mocks/react'

import { stockTransferService } from '../services/stock-transfer.service'
import {
  STOCK_TRANSFER_STATUS_LABELS,
  type StockTransferStatus,
} from '../types/warehouse.types'
import { STOCK_TRANSFER_STATUS_TONES } from './stock-transfer-list-page'

type PendingAction = 'dispatch' | 'receive' | 'cancel'

const FLOW: readonly StockTransferStatus[] = ['draft', 'in-transit', 'received']

export interface StockTransferDetailPageProps {
  transferId: string
}

export function StockTransferDetailPage({ transferId }: StockTransferDetailPageProps) {
  const transfer = useMockDb((state) =>
    state.stockTransfers.find((item) => item.id === transferId),
  )
  const warehouses = useMockDb((state) => state.warehouses)
  const products = useMockDb((state) => state.products)

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const items = useMemo(
    () =>
      (transfer?.items ?? []).map((item) => ({
        ...item,
        product: products.find((product) => product.id === item.productId),
      })),
    [transfer, products],
  )

  async function runPendingAction() {
    if (!pendingAction) return
    setIsWorking(true)
    setActionError(null)
    try {
      if (pendingAction === 'dispatch') {
        await stockTransferService.dispatch(transferId)
      } else if (pendingAction === 'receive') {
        await stockTransferService.receive(transferId)
      } else {
        await stockTransferService.cancel(transferId)
      }
      setPendingAction(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update stock transfer.')
      setPendingAction(null)
    } finally {
      setIsWorking(false)
    }
  }

  if (!transfer) {
    return (
      <PageContainer>
        <PageHeader
          title="Stock transfer not found"
          description="The transfer may not exist, or the page was reloaded which restores the mock data."
        />
        <div>
          <Link href="/stock-transfers" className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to stock transfers
          </Link>
        </div>
      </PageContainer>
    )
  }

  const source = warehouses.find((warehouse) => warehouse.id === transfer.sourceWarehouseId)
  const destination = warehouses.find(
    (warehouse) => warehouse.id === transfer.destinationWarehouseId,
  )
  const currentStep = FLOW.indexOf(transfer.status)

  return (
    <PageContainer>
      <div className="flex flex-col gap-3">
        <Link
          href="/stock-transfers"
          className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
          All stock transfers
        </Link>
        <PageHeader
          title={transfer.transferNumber}
          description={`${source?.name ?? 'Source'} → ${destination?.name ?? 'Destination'} · ${formatDate(transfer.transferDate)}`}
          actions={
            <>
              {transfer.status === 'draft' ? (
                <Button type="button" onClick={() => setPendingAction('dispatch')}>
                  <SendIcon aria-hidden="true" />
                  Dispatch transfer
                </Button>
              ) : null}
              {transfer.status === 'in-transit' ? (
                <Button type="button" onClick={() => setPendingAction('receive')}>
                  <CheckCircle2Icon aria-hidden="true" />
                  Mark received
                </Button>
              ) : null}
              {transfer.status === 'draft' || transfer.status === 'in-transit' ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPendingAction('cancel')}
                >
                  <XCircleIcon aria-hidden="true" />
                  Cancel transfer
                </Button>
              ) : null}
            </>
          }
        />
      </div>

      {actionError ? <InlineAlert tone="error">{actionError}</InlineAlert> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Status" value={<StatusBadge tone={STOCK_TRANSFER_STATUS_TONES[transfer.status]} className="text-sm">{STOCK_TRANSFER_STATUS_LABELS[transfer.status]}</StatusBadge>} tone="default" />
        <StatCard label="Stock lots" value={formatNumber(transfer.items.length)} tone="primary" />
        <StatCard label="Source" value={<span className="text-base">{source?.name ?? '—'}</span>} tone="default" />
        <StatCard label="Destination" value={<span className="text-base">{destination?.name ?? '—'}</span>} tone="default" />
      </div>

      {transfer.status !== 'cancelled' ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-3 rounded-xl border border-border bg-card p-4">
          {FLOW.map((step, index) => (
            <div key={step} className="flex items-center gap-2">
              <span
                className={cn(
                  'grid size-6 place-items-center rounded-full text-xs font-semibold',
                  index < currentStep && 'bg-success text-success-foreground',
                  index === currentStep && 'bg-primary text-primary-foreground',
                  index > currentStep && 'bg-muted text-muted-foreground',
                )}
              >
                {index + 1}
              </span>
              <span className={cn('text-sm', index === currentStep ? 'font-medium text-foreground' : 'text-muted-foreground')}>
                {STOCK_TRANSFER_STATUS_LABELS[step]}
              </span>
              {index < FLOW.length - 1 ? (
                <span aria-hidden="true" className="mx-1 hidden h-px w-8 bg-border sm:block" />
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <InlineAlert tone="warning">This transfer is cancelled. Any in-transit stock was returned to the source warehouse.</InlineAlert>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <FormSection title="Stock lots in this transfer" className="lg:col-span-2" contentClassName="gap-3">
          <div className="overflow-hidden rounded-lg border border-border">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">Product</th>
                    <th scope="col" className="px-3 py-2 font-medium">Shade · Caliber · Batch</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">Quantity</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id} className="border-t border-border">
                      <td className="px-3 py-2">
                        <p className="font-medium text-foreground">
                          {item.product?.name ?? 'Deleted product'}
                        </p>
                        <p className="text-xs text-muted-foreground">{item.product?.sku ?? '—'}</p>
                      </td>
                      <td className="px-3 py-2 text-xs text-muted-foreground">
                        {item.shadeCode ? `Shade ${item.shadeCode}` : 'No shade'} ·{' '}
                        {item.caliberCode ? `Caliber ${item.caliberCode}` : 'No caliber'}
                        <br />
                        {item.batchNumber ? `Batch ${item.batchNumber}` : 'No batch'}
                      </td>
                      <td className="px-3 py-2 text-right font-medium tabular-nums whitespace-nowrap">
                        {formatNumber(item.quantity)}{' '}
                        {item.product ? getStockUnitLabel(item.product) : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </FormSection>

        <FormSection title="Transfer details" contentClassName="gap-4">
          <DetailList
            className="sm:grid-cols-1 lg:grid-cols-1"
            items={[
              { term: 'Transfer number', value: transfer.transferNumber },
              { term: 'Transfer date', value: formatDate(transfer.transferDate) },
              { term: 'Source warehouse', value: source?.name ?? '—' },
              { term: 'Destination warehouse', value: destination?.name ?? '—' },
              { term: 'Status', value: STOCK_TRANSFER_STATUS_LABELS[transfer.status] },
              { term: 'Notes', value: transfer.notes || '—' },
            ]}
          />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Dispatching removes the quantities from the source lots and writes transfer-out
            movements. Receiving adds them to matching destination lots and writes transfer-in
            movements. No other warehouse or lot is affected.
          </p>
        </FormSection>
      </div>

      <ConfirmationDialog
        open={pendingAction !== null}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null)
        }}
        title={
          pendingAction === 'dispatch'
            ? 'Dispatch this transfer?'
            : pendingAction === 'receive'
              ? 'Mark transfer as received?'
              : 'Cancel this transfer?'
        }
        description={
          pendingAction === 'dispatch'
            ? `${transfer.transferNumber} will deduct its quantities from the source lots and record transfer-out movements.`
            : pendingAction === 'receive'
              ? `${transfer.transferNumber} will add its quantities to matching lots at ${destination?.name ?? 'the destination'} and record transfer-in movements.`
              : `${transfer.transferNumber} will be cancelled${transfer.status === 'in-transit' ? ' and its stock returned to the source warehouse' : ''}.`
        }
        confirmLabel={
          pendingAction === 'dispatch'
            ? 'Dispatch transfer'
            : pendingAction === 'receive'
              ? 'Mark received'
              : 'Cancel transfer'
        }
        variant={pendingAction === 'cancel' ? 'destructive' : 'default'}
        isConfirming={isWorking}
        onConfirm={runPendingAction}
      />
    </PageContainer>
  )
}
