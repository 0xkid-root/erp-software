'use client'

import type { ReactNode } from 'react'
import { SearchIcon, XIcon } from 'lucide-react'

import { Button } from '@/common/components/ui/button'
import { Input } from '@/common/components/ui/input'
import { cn } from '@/common/utils/cn'

export interface ListToolbarProps {
  searchValue: string
  onSearchChange: (value: string) => void
  searchLabel: string
  searchPlaceholder?: string
  filters?: ReactNode
  actions?: ReactNode
  showReset?: boolean
  onReset?: () => void
  className?: string
}

/** Search + filters row shared by all module listing pages. */
export function ListToolbar({
  searchValue,
  onSearchChange,
  searchLabel,
  searchPlaceholder = 'Search…',
  filters,
  actions,
  showReset = false,
  onReset,
  className,
}: ListToolbarProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between',
        className,
      )}
    >
      <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative w-full sm:max-w-xs">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label={searchLabel}
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
            className="pl-8"
          />
        </div>
        {filters}
        {showReset && onReset ? (
          <Button type="button" variant="ghost" size="sm" onClick={onReset}>
            <XIcon aria-hidden="true" />
            Clear
          </Button>
        ) : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  )
}
