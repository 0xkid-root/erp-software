'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  PackageCheckIcon,
  SendIcon,
  TruckIcon,
  XCircleIcon,
} from 'lucide-react'

import {
  DetailList,
  FormSection,
  InlineAlert,
  PrintableSheet,
  StatCard,
  StatusBadge,
  type StatusTone,
} from '@/common/components/data'
import { ConfirmationDialog } from '@/common/components/feedback'
import { Field } from '@/common/components/forms'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { Button, buttonVariants } from '@/common/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/common/components/ui/dialog'
import { Input } from '@/common/components/ui/input'
import { UNIT_LABELS } from '@/common/constants'
import { cn, formatDate, formatNumber } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import { deliveryService } from '../services/delivery.service'
import {
  DELIVERY_STATUS_LABELS,
  type DeliveryStatus,
} from '../types/delivery.types'

const STATUS_TONES: Record<DeliveryStatus, StatusTone> = {
  scheduled: 'neutral',
  ready: 'info',
  dispatched: 'warning',
  'partially-delivered': 'warning',
  delivered: 'success',
  cancelled: 'danger',
}

const FLOW: readonly DeliveryStatus[] = [
  'scheduled',
  'ready',
  'dispatched',
  'partially-delivered',
  'delivered',
]

type PendingAction = 'ready' | 'dispatch' | 'cancel'

export interface DeliveryDetailPageProps {
  deliveryId: string
}

export function DeliveryDetailPage({ deliveryId }: DeliveryDetailPageProps) {
  const delivery = useMockDb((state) =>
    state.deliveries.find((item) => item.id === deliveryId),
  )
  const customers = useMockDb((state) => state.customers)
  const settings = useMockDb((state) => state.settings)

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const [recordOpen, setRecordOpen] = useState(false)
  const [entryValues, setEntryValues] = useState<Record<string, number>>({})
  const [recordError, setRecordError] = useState<string | null>(null)
  const [isRecording, setIsRecording] = useState(false)

  const customer = customers.find((item) => item.id === delivery?.customerId)

  const summary = useMemo(() => {
    const items = delivery?.items ?? []
    const totalLines = items.length
    const deliveredLines = items.filter(
      (item) => item.deliveredQuantity + 0.0001 >= item.orderedQuantity,
    ).length
    const pendingLines = items.filter(
      (item) => item.deliveredQuantity + 0.0001 < item.orderedQuantity,
    ).length
    return { totalLines, deliveredLines, pendingLines }
  }, [delivery])

  function openRecordDialog() {
    if (!delivery) return
    const initial: Record<string, number> = {}
    for (const item of delivery.items) {
      const pending = Math.max(0, Math.round((item.orderedQuantity - item.deliveredQuantity) * 100) / 100)
      initial[item.id] = pending
    }
    setEntryValues(initial)
    setRecordError(null)
    setRecordOpen(true)
  }

  async function runPendingAction() {
    if (!delivery || !pendingAction) return
    setIsWorking(true)
    setActionError(null)
    try {
      if (pendingAction === 'ready') {
        await deliveryService.setStatus(delivery.id, 'ready')
      } else if (pendingAction === 'dispatch') {
        await deliveryService.setStatus(delivery.id, 'dispatched')
      } else {
        await deliveryService.setStatus(delivery.id, 'cancelled')
      }
      setPendingAction(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update delivery.')
      setPendingAction(null)
    } finally {
      setIsWorking(false)
    }
  }

  async function submitRecordDelivery() {
    if (!delivery) return
    setRecordError(null)
    setIsRecording(true)
    try {
      const entries = delivery.items.map((item) => ({
        itemId: item.id,
        quantity: Number(entryValues[item.id] ?? 0),
      }))
      await deliveryService.recordDelivery(delivery.id, entries)
      setRecordOpen(false)
    } catch (error) {
      setRecordError(
        error instanceof Error ? error.message : 'Unable to record delivered quantities.',
      )
    } finally {
      setIsRecording(false)
    }
  }

  if (!delivery) {
    return (
      <PageContainer>
        <PageHeader
          title="Delivery not found"
          description="The delivery may not exist, or the page was reloaded which restores the mock data."
        />
        <div>
          <Link href="/deliveries" className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to deliveries
          </Link>
        </div>
      </PageContainer>
    )
  }

  const canRecord = delivery.status === 'dispatched' || delivery.status === 'partially-delivered'
  const currentStep = FLOW.indexOf(delivery.status)

  return (
    <PageContainer>
      <div className="flex flex-col gap-3 print:hidden">
        <Link
          href="/deliveries"
          className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
          All deliveries
        </Link>
        <PageHeader
          title={delivery.deliveryNumber}
          description={`${customer?.businessName || customer?.name || 'Unknown customer'} · SO ${delivery.salesOrderNumber} · Scheduled ${formatDate(delivery.scheduledDate)}`}
          actions={
            <>
              {delivery.status === 'scheduled' ? (
                <Button type="button" onClick={() => setPendingAction('ready')}>
                  <PackageCheckIcon aria-hidden="true" />
                  Mark ready
                </Button>
              ) : null}
              {delivery.status === 'ready' ? (
                <Button type="button" onClick={() => setPendingAction('dispatch')}>
                  <SendIcon aria-hidden="true" />
                  Dispatch
                </Button>
              ) : null}
              {canRecord ? (
                <Button type="button" onClick={openRecordDialog}>
                  <TruckIcon aria-hidden="true" />
                  Record delivery
                </Button>
              ) : null}
              {['scheduled', 'ready', 'dispatched'].includes(delivery.status) ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPendingAction('cancel')}
                >
                  <XCircleIcon aria-hidden="true" />
                  Cancel delivery
                </Button>
              ) : null}
              <Link
                href={`/sales-orders/${delivery.salesOrderId}`}
                className={cn(buttonVariants({ variant: 'outline' }))}
              >
                Sales order
              </Link>
            </>
          }
        />
      </div>

      {actionError ? (
        <InlineAlert tone="error" className="print:hidden">
          {actionError}
        </InlineAlert>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 print:hidden">
        <StatCard label="Status" value={<StatusBadge tone={STATUS_TONES[delivery.status]} className="text-sm">{DELIVERY_STATUS_LABELS[delivery.status]}</StatusBadge>} tone="default" />
        <StatCard label="Order lines" value={formatNumber(summary.totalLines)} icon={<TruckIcon />} tone="primary" />
        <StatCard label="Lines fully delivered" value={formatNumber(summary.deliveredLines)} icon={<CheckCircle2Icon />} tone="success" />
        <StatCard label="Lines pending" value={formatNumber(summary.pendingLines)} tone={summary.pendingLines > 0 ? 'warning' : 'success'} />
      </div>

      {delivery.status !== 'cancelled' ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-3 rounded-xl border border-border bg-card p-4 print:hidden">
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
                {DELIVERY_STATUS_LABELS[step]}
              </span>
              {index < FLOW.length - 1 ? (
                <span aria-hidden="true" className="mx-1 hidden h-px w-8 bg-border sm:block" />
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <InlineAlert tone="warning" className="print:hidden">
          This delivery is cancelled. No stock was issued for it.
        </InlineAlert>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <PrintableSheet title="Delivery challan preview">
            <header className="flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex flex-col gap-1">
                <p className="text-lg font-semibold text-foreground">{settings.businessName}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {settings.addressLine1}, {settings.addressLine2}
                  <br />
                  {settings.city}, {settings.state} {settings.pinCode}
                  <br />
                  GSTIN {settings.gstin} · {settings.phone}
                </p>
              </div>
              <div className="flex flex-col gap-1 sm:items-end sm:text-right">
                <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                  Delivery Challan
                </p>
                <p className="text-lg font-semibold text-foreground">{delivery.deliveryNumber}</p>
                <p className="text-xs text-muted-foreground">
                  Date {formatDate(delivery.scheduledDate)} · Against SO {delivery.salesOrderNumber}
                </p>
                <p className="text-xs text-muted-foreground">
                  Status: {DELIVERY_STATUS_LABELS[delivery.status]}
                </p>
              </div>
            </header>

            <section className="flex flex-col gap-1">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Deliver to</p>
              <p className="text-sm font-medium text-foreground">
                {customer?.businessName || customer?.name || 'Unknown customer'}
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">{delivery.deliveryAddress}</p>
              {customer?.mobile ? <p className="text-xs text-muted-foreground">{customer.mobile}</p> : null}
            </section>

            <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-xs">
              <thead>
                <tr className="border-y border-border bg-muted/50 text-[11px] text-muted-foreground uppercase">
                  <th scope="col" className="px-2 py-2 font-medium">#</th>
                  <th scope="col" className="px-2 py-2 font-medium">Description</th>
                  <th scope="col" className="px-2 py-2 text-right font-medium">Ordered</th>
                  <th scope="col" className="px-2 py-2 text-right font-medium">Delivered</th>
                  <th scope="col" className="px-2 py-2 text-right font-medium">Pending</th>
                </tr>
              </thead>
              <tbody>
                {delivery.items.map((item, index) => {
                  const pending = Math.max(0, Math.round((item.orderedQuantity - item.deliveredQuantity) * 100) / 100)
                  return (
                    <tr key={item.id} className="border-b border-border align-top">
                      <td className="px-2 py-2 text-muted-foreground">{index + 1}</td>
                      <td className="px-2 py-2">
                        <p className="font-medium text-foreground">{item.productName}</p>
                        <p className="text-[11px] text-muted-foreground">{item.sku}</p>
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums whitespace-nowrap">
                        {formatNumber(item.orderedQuantity)} {UNIT_LABELS[item.unit]}
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums whitespace-nowrap">
                        {formatNumber(item.deliveredQuantity)} {UNIT_LABELS[item.unit]}
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums whitespace-nowrap">
                        {formatNumber(pending)} {UNIT_LABELS[item.unit]}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            </div>

            {delivery.notes ? (
              <p className="text-xs leading-relaxed text-muted-foreground">
                <span className="font-medium text-foreground">Notes:</span> {delivery.notes}
              </p>
            ) : null}

            <footer className="flex flex-col gap-6 border-t border-border pt-4 text-xs text-muted-foreground sm:flex-row sm:items-end sm:justify-between">
              <p className="max-w-md leading-relaxed">
                This delivery challan preview is generated from mock frontend data. Goods received in
                good condition — please check quantity and shade/caliber before signing.
              </p>
              <p className="sm:text-right">
                Receiver&apos;s signature
                <br />
                <span className="mt-6 inline-block border-t border-border pt-1">Name &amp; date</span>
              </p>
            </footer>
          </PrintableSheet>
        </div>

        <div className="flex flex-col gap-5 print:hidden">
          <FormSection title="Delivery details" contentClassName="gap-4">
            <DetailList
              className="sm:grid-cols-1 lg:grid-cols-1"
              items={[
                { term: 'Delivery number', value: delivery.deliveryNumber },
                { term: 'Sales order', value: delivery.salesOrderNumber },
                { term: 'Scheduled date', value: formatDate(delivery.scheduledDate) },
                { term: 'Delivery address', value: delivery.deliveryAddress },
                { term: 'Status', value: DELIVERY_STATUS_LABELS[delivery.status] },
                { term: 'Notes', value: delivery.notes || '—' },
              ]}
            />
          </FormSection>

          {canRecord ? (
            <FormSection title="Record delivered quantities">
              <p className="text-xs leading-relaxed text-muted-foreground">
                Recording a delivery issues stock from the primary warehouse lots for the delivered
                quantities and updates the sales order status automatically. Partial quantities keep
                the delivery in Partially Delivered.
              </p>
              <Button type="button" onClick={openRecordDialog}>
                <TruckIcon aria-hidden="true" />
                Record delivery
              </Button>
            </FormSection>
          ) : null}
        </div>
      </div>

      <ConfirmationDialog
        open={pendingAction !== null}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null)
        }}
        title={
          pendingAction === 'ready'
            ? 'Mark delivery as ready?'
            : pendingAction === 'dispatch'
              ? 'Dispatch this delivery?'
              : 'Cancel this delivery?'
        }
        description={
          pendingAction === 'ready'
            ? `${delivery.deliveryNumber} will be marked ready for dispatch.`
            : pendingAction === 'dispatch'
              ? `${delivery.deliveryNumber} will be marked dispatched. Stock is deducted when you record delivered quantities.`
              : `${delivery.deliveryNumber} will be cancelled. No stock has been issued for it yet.`
        }
        confirmLabel={
          pendingAction === 'ready'
            ? 'Mark ready'
            : pendingAction === 'dispatch'
              ? 'Dispatch'
              : 'Cancel delivery'
        }
        variant={pendingAction === 'cancel' ? 'destructive' : 'default'}
        isConfirming={isWorking}
        onConfirm={runPendingAction}
      />

      <Dialog open={recordOpen} onOpenChange={setRecordOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Record delivered quantities</DialogTitle>
            <DialogDescription>
              Enter the quantity actually delivered now for each product line. Quantities are in each
              product&apos;s selling unit. Pending quantities are shown against each line.
            </DialogDescription>
          </DialogHeader>
          {recordError ? <InlineAlert tone="error">{recordError}</InlineAlert> : null}
          <div className="flex max-h-[55vh] flex-col gap-3 overflow-y-auto pr-1">
            {delivery.items.map((item) => {
              const pending = Math.max(
                0,
                Math.round((item.orderedQuantity - item.deliveredQuantity) * 100) / 100,
              )
              return (
                <div key={item.id} className="flex flex-col gap-1.5 rounded-lg border border-border p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{item.productName}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.sku} · Ordered {formatNumber(item.orderedQuantity)}{' '}
                        {UNIT_LABELS[item.unit]} · Delivered {formatNumber(item.deliveredQuantity)} ·
                        Pending {formatNumber(pending)}
                      </p>
                    </div>
                  </div>
                  <Field
                    label={`Delivering now (${UNIT_LABELS[item.unit]})`}
                    htmlFor={`deliver-qty-${item.id}`}
                    hint={pending <= 0 ? 'Fully delivered on this line.' : undefined}
                  >
                    <Input
                      id={`deliver-qty-${item.id}`}
                      type="number"
                      min={0}
                      max={pending}
                      step="0.01"
                      disabled={pending <= 0}
                      value={entryValues[item.id] ?? 0}
                      onChange={(event) =>
                        setEntryValues((current) => ({
                          ...current,
                          [item.id]: Number(event.target.value),
                        }))
                      }
                    />
                  </Field>
                </div>
              )
            })}
          </div>
          <DialogFooter className="-mx-4 -mb-4">
            <Button type="button" variant="outline" onClick={() => setRecordOpen(false)} disabled={isRecording}>
              Cancel
            </Button>
            <Button type="button" onClick={() => void submitRecordDelivery()} disabled={isRecording}>
              {isRecording ? 'Recording…' : 'Record delivery & issue stock'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}
