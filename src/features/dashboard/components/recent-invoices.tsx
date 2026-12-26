import Link from 'next/link'
import { ArrowRightIcon } from 'lucide-react'

import { Badge } from '@/common/components/ui/badge'
import { buttonVariants } from '@/common/components/ui/button'
import { Card } from '@/common/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/common/components/ui/table'
import { cn, formatCurrency, formatDate } from '@/common/utils'

import type {
  InvoicePaymentStatus,
  RecentInvoice,
} from '../types/dashboard.types'

const STATUS_META: Record<
  InvoicePaymentStatus,
  { label: string; className: string }
> = {
  paid: {
    label: 'Paid',
    className: 'border-success/20 bg-success/10 text-success',
  },
  pending: {
    label: 'Pending',
    className: 'border-warning/20 bg-warning/10 text-warning',
  },
  'partially-paid': {
    label: 'Partially paid',
    className: 'border-primary/20 bg-primary/10 text-primary',
  },
  overdue: {
    label: 'Overdue',
    className: 'border-destructive/20 bg-destructive/10 text-destructive',
  },
}

export interface RecentInvoicesProps {
  invoices: RecentInvoice[]
  className?: string
}

export function RecentInvoices({ invoices, className }: RecentInvoicesProps) {
  return (
    <Card className={cn('gap-0 p-0', className)}>
      <div className="flex items-start justify-between gap-4 px-5 py-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-medium text-foreground">
            Recent invoices
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Latest bills raised at the counter and for site deliveries
          </p>
        </div>
        <Link
          href="/dashboard/invoices"
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'sm' }),
            '-mr-2 shrink-0 gap-1 text-muted-foreground hover:text-foreground',
          )}
        >
          View all
          <ArrowRightIcon aria-hidden="true" />
        </Link>
      </div>

      <div className="border-t border-border">
        <Table className="min-w-[36rem]">
          <caption className="sr-only">
            Recent invoices with customer, date, amount and payment status
          </caption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-5 text-xs font-medium text-muted-foreground">
                Invoice
              </TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground">
                Customer
              </TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground">
                Date
              </TableHead>
              <TableHead className="text-right text-xs font-medium text-muted-foreground">
                Amount
              </TableHead>
              <TableHead className="pr-5 text-right text-xs font-medium text-muted-foreground">
                Status
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.map((invoice) => {
              const status = STATUS_META[invoice.status]
              return (
                <TableRow key={invoice.id}>
                  <TableCell className="py-3 pl-5 font-medium text-foreground tabular-nums">
                    {invoice.invoiceNumber}
                  </TableCell>
                  <TableCell className="py-3 text-body">
                    {invoice.customerName}
                  </TableCell>
                  <TableCell className="py-3 whitespace-nowrap text-muted-foreground">
                    {formatDate(invoice.invoiceDate)}
                  </TableCell>
                  <TableCell className="py-3 text-right font-medium text-foreground tabular-nums">
                    {formatCurrency(invoice.amount, { fractionDigits: 0 })}
                  </TableCell>
                  <TableCell className="py-3 pr-5 text-right">
                    <Badge
                      variant="outline"
                      className={cn('font-medium', status.className)}
                    >
                      {status.label}
                    </Badge>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </Card>
  )
}
