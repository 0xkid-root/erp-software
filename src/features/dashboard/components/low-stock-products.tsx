import Link from 'next/link'
import { ArrowRightIcon } from 'lucide-react'

import { Badge } from '@/common/components/ui/badge'
import { buttonVariants } from '@/common/components/ui/button'
import { Card } from '@/common/components/ui/card'
import { cn, formatNumber } from '@/common/utils'

import type { LowStockProduct, LowStockStatus } from '../types/dashboard.types'

const STATUS_META: Record<
  LowStockStatus,
  { label: string; badgeClassName: string; barClassName: string }
> = {
  low: {
    label: 'Low stock',
    badgeClassName: 'border-warning/20 bg-warning/10 text-warning',
    barClassName: 'bg-warning',
  },
  critical: {
    label: 'Critical',
    badgeClassName: 'border-destructive/20 bg-destructive/10 text-destructive',
    barClassName: 'bg-destructive',
  },
}

export interface LowStockProductsProps {
  products: LowStockProduct[]
}

export function LowStockProducts({ products }: LowStockProductsProps) {
  return (
    <Card className="gap-0 p-0">
      <div className="flex items-start justify-between gap-4 px-5 py-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-medium text-foreground">
            Low stock products
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            At or below reorder level across godown and showroom
          </p>
        </div>
        <Link
          href="/dashboard/inventory"
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'sm' }),
            '-mr-2 shrink-0 gap-1 text-muted-foreground hover:text-foreground',
          )}
        >
          View all
          <ArrowRightIcon aria-hidden="true" />
        </Link>
      </div>

      <ul className="border-t border-border">
        {products.map((product) => {
          const meta = STATUS_META[product.status]
          const fillPercent = Math.min(
            100,
            Math.max(
              6,
              Math.round((product.availableQuantity / product.reorderLevel) * 100),
            ),
          )
          return (
            <li
              key={product.id}
              className="flex items-start gap-3 border-b border-border/70 px-5 py-3 last:border-b-0"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="text-sm font-medium leading-snug text-pretty text-foreground">
                    {product.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {product.brand} · {product.category}
                  </p>
                </div>
                <div
                  aria-hidden="true"
                  className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className={cn('h-full rounded-full', meta.barClassName)}
                    style={{ width: `${fillPercent}%` }}
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Reorder at {formatNumber(product.reorderLevel)} {product.unit}
                </p>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <p
                  className="text-sm font-semibold text-foreground tabular-nums"
                  aria-label={`${formatNumber(product.availableQuantity)} ${product.unit} available`}
                >
                  {formatNumber(product.availableQuantity)} {product.unit}
                </p>
                <Badge
                  variant="outline"
                  className={cn('h-5 px-1.5 text-[10px] font-medium', meta.badgeClassName)}
                >
                  {meta.label}
                </Badge>
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
