'use client'

import { useMemo } from 'react'
import {
  ArrowDownRightIcon,
  ArrowUpRightIcon,
  IndianRupeeIcon,
  PackageIcon,
  ShoppingBagIcon,
  TrendingUpIcon,
  TriangleAlertIcon,
  WalletIcon,
  type LucideIcon,
} from 'lucide-react'

import { Card } from '@/common/components/ui/card'
import { cn, formatCompactCurrency, formatCurrency, formatNumber, todayISO } from '@/common/utils'
import { sumMoney } from '@/common/utils/money'
import { buildInvoiceView } from '@/features/billing/utils/invoice-views'
import { useMockDb } from '@/mocks/react'

import type {
  DashboardDeltaTone,
  DashboardStat,
  DashboardStatIcon,
  DashboardStatTone,
} from '../types/dashboard.types'

const STAT_ICONS: Record<DashboardStatIcon, LucideIcon> = {
  sales: IndianRupeeIcon,
  'monthly-sales': TrendingUpIcon,
  outstanding: WalletIcon,
  purchases: ShoppingBagIcon,
  products: PackageIcon,
  'low-stock': TriangleAlertIcon,
}

const TONE_CLASSES: Record<DashboardStatTone, string> = {
  primary: 'bg-primary/10 text-primary',
  secondary: 'bg-secondary/10 text-secondary',
  warning: 'bg-warning/10 text-warning',
  destructive: 'bg-destructive/10 text-destructive',
}

const DELTA_TONE_CLASSES: Record<DashboardDeltaTone, string> = {
  positive: 'bg-success/10 text-success',
  negative: 'bg-destructive/10 text-destructive',
  neutral: 'bg-muted text-muted-foreground',
}

export interface DashboardStatCardProps {
  stat: DashboardStat
}

export function DashboardStatCard({ stat }: DashboardStatCardProps) {
  const Icon = STAT_ICONS[stat.icon]
  const formattedValue =
    stat.format === 'currency'
      ? formatCurrency(stat.value, { fractionDigits: 0 })
      : formatNumber(stat.value)
  const DeltaIcon =
    stat.delta?.direction === 'down' ? ArrowDownRightIcon : ArrowUpRightIcon

  return (
    <Card className="gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <span
          aria-hidden="true"
          className={cn(
            'grid size-9 shrink-0 place-items-center rounded-lg',
            TONE_CLASSES[stat.tone],
          )}
        >
          <Icon className="size-[18px]" />
        </span>
        {stat.delta ? (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-medium tabular-nums',
              DELTA_TONE_CLASSES[stat.delta.tone],
            )}
          >
            <DeltaIcon aria-hidden="true" className="size-3" />
            {stat.delta.value}
          </span>
        ) : null}
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-[13px] font-medium text-muted-foreground">
          {stat.label}
        </p>
        <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
          {formattedValue}
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {stat.delta ? (
            <>
              <span className="text-body">{stat.delta.label}</span>
              {' · '}
            </>
          ) : null}
          {stat.hint}
        </p>
      </div>
    </Card>
  )
}

export interface DashboardStatsProps {
  stats: DashboardStat[]
}

export function DashboardStats({ stats }: DashboardStatsProps) {
  const invoices = useMockDb((state) => state.invoices)
  const customers = useMockDb((state) => state.customers)
  const payments = useMockDb((state) => state.payments)

  const liveOutstanding = useMemo(() => {
    const today = todayISO()
    const views = invoices
      .filter((invoice) => invoice.status === 'issued')
      .map((invoice) => buildInvoiceView(invoice, { customers, payments, todayISO: today }))
    return {
      outstanding: sumMoney(views.map((invoice) => invoice.balanceAmount)),
      overdue: sumMoney(
        views
          .filter((invoice) => invoice.paymentStatus === 'overdue')
          .map((invoice) => invoice.balanceAmount),
      ),
      accounts: new Set(
        views
          .filter((invoice) => invoice.balanceAmount > 0)
          .map((invoice) => invoice.customerId),
      ).size,
    }
  }, [invoices, customers, payments])

  const resolvedStats = useMemo<DashboardStat[]>(
    () =>
      stats.map((stat) => {
        if (stat.id !== 'outstanding') return stat
        return {
          ...stat,
          value: liveOutstanding.outstanding,
          hint: `Across ${liveOutstanding.accounts} customer account${liveOutstanding.accounts === 1 ? '' : 's'}`,
          delta:
            liveOutstanding.overdue > 0
              ? {
                  direction: 'up',
                  value: formatCompactCurrency(liveOutstanding.overdue),
                  label: 'overdue',
                  tone: 'negative',
                }
              : undefined,
        }
      }),
    [stats, liveOutstanding],
  )

  return (
    <section
      aria-label="Business statistics"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 lg:gap-4"
    >
      {resolvedStats.map((stat) => (
        <DashboardStatCard key={stat.id} stat={stat} />
      ))}
    </section>
  )
}
