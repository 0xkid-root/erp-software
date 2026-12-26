'use client'

import { useState } from 'react'
import {
  ArrowDownRightIcon,
  ArrowUpRightIcon,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from 'recharts'

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/common/components/ui/chart'
import { Card } from '@/common/components/ui/card'
import {
  cn,
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
} from '@/common/utils'

import type {
  SalesOverview as SalesOverviewData,
  SalesRangeKey,
} from '../types/dashboard.types'

const RANGE_OPTIONS: { key: SalesRangeKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: '7 Days' },
  { key: '30d', label: '30 Days' },
  { key: '12m', label: '12 Months' },
]

const CHART_CONFIG: ChartConfig = {
  sales: {
    label: 'Sales',
    color: 'var(--chart-1)',
  },
}

export interface SalesOverviewProps {
  sales: SalesOverviewData
  className?: string
}

export function SalesOverview({ sales, className }: SalesOverviewProps) {
  const [range, setRange] = useState<SalesRangeKey>('7d')
  const active = sales[range]
  const isGrowth = active.changePercent >= 0
  const ChangeIcon = isGrowth ? ArrowUpRightIcon : ArrowDownRightIcon

  return (
    <Card className={cn('gap-0 p-5', className)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-medium text-foreground">
            Sales overview
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Counter sales and site billing, net of returns
          </p>
        </div>
        <div
          role="group"
          aria-label="Sales time range"
          className="inline-flex w-fit shrink-0 rounded-lg bg-muted p-0.5"
        >
          {RANGE_OPTIONS.map((option) => {
            const isSelected = option.key === range
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setRange(option.key)}
                className={cn(
                  'h-7 rounded-md px-2.5 text-xs font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50',
                  isSelected
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="flex flex-col gap-1">
          <p className="text-[13px] font-medium text-muted-foreground">
            Total sales · {active.label}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-3xl">
              {formatCurrency(active.total, { fractionDigits: 0 })}
            </p>
            <span
              className={cn(
                'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums',
                isGrowth
                  ? 'bg-success/10 text-success'
                  : 'bg-destructive/10 text-destructive',
              )}
            >
              <ChangeIcon aria-hidden="true" className="size-3.5" />
              {Math.abs(active.changePercent).toFixed(1)}%
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {active.periodLabel} ·{' '}
            {formatCurrency(active.previousTotal, { fractionDigits: 0 })}
          </p>
        </div>

        <dl className="flex items-center gap-6">
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">Bills</dt>
            <dd className="text-base font-semibold tabular-nums text-foreground">
              {formatNumber(active.billCount)}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">Avg. bill</dt>
            <dd className="text-base font-semibold tabular-nums text-foreground">
              {formatCurrency(active.averageBill, { fractionDigits: 0 })}
            </dd>
          </div>
        </dl>
      </div>

      <ChartContainer
        config={CHART_CONFIG}
        initialDimension={{ width: 640, height: 288 }}
        className="mt-5 aspect-auto h-64 w-full sm:h-72"
        aria-label={`Sales chart for ${active.label.toLowerCase()}. Total ${formatCurrency(active.total, { fractionDigits: 0 })}.`}
        role="img"
      >
        <AreaChart
          key={range}
          data={active.points}
          margin={{ top: 8, right: 4, left: -4, bottom: 0 }}
          accessibilityLayer
        >
          <defs>
            <linearGradient id="sales-overview-fill" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="var(--color-sales)"
                stopOpacity={0.26}
              />
              <stop
                offset="100%"
                stopColor="var(--color-sales)"
                stopOpacity={0.02}
              />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            minTickGap={24}
            interval="preserveStartEnd"
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={56}
            tickCount={5}
            tickFormatter={(value: number) => formatCompactCurrency(value)}
          />
          <ChartTooltip
            cursor={{ stroke: 'var(--color-sales)', strokeWidth: 1, strokeDasharray: '4 4' }}
            content={
              <ChartTooltipContent
                indicator="line"
                formatter={(value) => (
                  <div className="flex w-full items-center justify-between gap-4">
                    <span className="text-muted-foreground">Sales</span>
                    <span className="font-mono font-medium tabular-nums text-foreground">
                      {formatCurrency(Number(value), { fractionDigits: 0 })}
                    </span>
                  </div>
                )}
              />
            }
          />
          <Area
            type="monotone"
            dataKey="sales"
            stroke="var(--color-sales)"
            strokeWidth={2}
            fill="url(#sales-overview-fill)"
            dot={false}
            activeDot={{
              r: 4,
              strokeWidth: 2,
              stroke: 'var(--card)',
              fill: 'var(--color-sales)',
            }}
          />
        </AreaChart>
      </ChartContainer>
    </Card>
  )
}
