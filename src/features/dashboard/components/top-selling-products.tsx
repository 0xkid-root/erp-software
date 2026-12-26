import Link from 'next/link'
import { ArrowRightIcon } from 'lucide-react'

import { buttonVariants } from '@/common/components/ui/button'
import { Card } from '@/common/components/ui/card'
import { cn, formatCurrency, formatNumber } from '@/common/utils'

import type { TopSellingProduct } from '../types/dashboard.types'

export interface TopSellingProductsProps {
  products: TopSellingProduct[]
  className?: string
}

export function TopSellingProducts({
  products,
  className,
}: TopSellingProductsProps) {
  const topValue = Math.max(...products.map((product) => product.salesValue), 1)

  return (
    <Card className={cn('gap-0 p-0', className)}>
      <div className="flex items-start justify-between gap-4 px-5 py-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-medium text-foreground">
            Top selling products
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            By sales value · December 2026
          </p>
        </div>
        <Link
          href="/dashboard/reports"
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'sm' }),
            '-mr-2 shrink-0 gap-1 text-muted-foreground hover:text-foreground',
          )}
        >
          Reports
          <ArrowRightIcon aria-hidden="true" />
        </Link>
      </div>

      <ol className="border-t border-border">
        {products.map((product, index) => (
          <li
            key={product.id}
            className="flex items-start gap-3 border-b border-border/70 px-5 py-3 last:border-b-0"
          >
            <span
              aria-hidden="true"
              className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-md bg-muted text-[11px] font-semibold text-muted-foreground tabular-nums"
            >
              {index + 1}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium leading-snug text-pretty text-foreground">
                  <span className="sr-only">Rank {index + 1}: </span>
                  {product.name}
                </p>
                <p className="shrink-0 text-sm font-semibold text-foreground tabular-nums">
                  {formatCurrency(product.salesValue, { fractionDigits: 0 })}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="truncate text-xs text-muted-foreground">
                  {product.brand}
                </p>
                <p className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {formatNumber(product.unitsSold)} {product.unit} sold
                </p>
              </div>
              <div
                aria-hidden="true"
                className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-primary"
                  style={{
                    width: `${Math.max(
                      8,
                      Math.round((product.salesValue / topValue) * 100),
                    )}%`,
                  }}
                />
              </div>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  )
}
