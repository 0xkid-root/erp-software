import type { ReactNode } from 'react'

import { cn } from '@/common/utils/cn'

export interface DetailListItem {
  term: string
  value: ReactNode
  fullWidth?: boolean
}

export interface DetailListProps {
  items: readonly DetailListItem[]
  className?: string
}

/** Definition-list grid for record detail pages. */
export function DetailList({ items, className }: DetailListProps) {
  return (
    <dl
      className={cn(
        'grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3',
        className,
      )}
    >
      {items.map((item) => (
        <div
          key={item.term}
          className={cn('flex min-w-0 flex-col gap-1', item.fullWidth && 'sm:col-span-2 lg:col-span-3')}
        >
          <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {item.term}
          </dt>
          <dd className="text-sm leading-relaxed break-words whitespace-pre-line text-foreground">
            {item.value ?? '—'}
          </dd>
        </div>
      ))}
    </dl>
  )
}
