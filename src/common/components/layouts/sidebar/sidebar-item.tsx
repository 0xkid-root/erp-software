'use client'

import Link from 'next/link'

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/common/components/ui/tooltip'
import { cn } from '@/common/utils/cn'
import type { NavigationItem } from '@/config/navigation'

export interface SidebarItemProps {
  item: NavigationItem
  active: boolean
  collapsed: boolean
  onNavigate?: () => void
}

export function SidebarItem({
  item,
  active,
  collapsed,
  onNavigate,
}: SidebarItemProps) {
  const Icon = item.icon
  const isComingSoon = item.status === 'coming-soon'

  const linkClassName = cn(
    'group flex w-full items-center rounded-lg text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50',
    collapsed ? 'size-10 justify-center' : 'h-9 gap-2.5 px-2.5',
    active
      ? 'bg-primary/10 font-medium text-primary'
      : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
    !active && isComingSoon && 'text-muted-foreground',
  )

  const iconClassName = cn(
    'size-4 shrink-0 transition-colors',
    active
      ? 'text-primary'
      : 'text-muted-foreground group-hover:text-sidebar-accent-foreground',
  )

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={linkClassName}
            />
          }
        >
          <Icon aria-hidden="true" className={iconClassName} />
          <span className="sr-only">{item.label}</span>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={10}>
          {item.label}
          {isComingSoon ? ' · Coming soon' : ''}
        </TooltipContent>
      </Tooltip>
    )
  }

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={linkClassName}
    >
      <Icon aria-hidden="true" className={iconClassName} />
      <span className="truncate">{item.label}</span>
      {isComingSoon ? (
        <span className="ml-auto shrink-0 text-[10px] font-medium uppercase tracking-wide text-muted-foreground/75">
          Soon
        </span>
      ) : null}
    </Link>
  )
}
