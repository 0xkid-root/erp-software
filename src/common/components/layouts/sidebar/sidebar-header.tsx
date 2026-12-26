'use client'

import {
  Building2Icon,
  CheckIcon,
  ChevronsUpDownIcon,
  LayoutGridIcon,
  XIcon,
} from 'lucide-react'

import { Button } from '@/common/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/common/components/ui/dropdown-menu'
import { cn } from '@/common/utils/cn'
import { appConfig } from '@/config/app-config'
import type {
  WorkspaceBusiness,
  WorkspaceBusinessOption,
} from '@/services/workspace'

export interface SidebarHeaderProps {
  business: WorkspaceBusiness
  businesses: WorkspaceBusinessOption[]
  collapsed: boolean
  onClose?: () => void
}

function BusinessOptions({ businesses }: { businesses: WorkspaceBusinessOption[] }) {
  return (
    <>
      <DropdownMenuGroup>
        <DropdownMenuLabel>Business</DropdownMenuLabel>
        {businesses.map((option) => {
          const isCurrent = option.status === 'current'
          return (
            <DropdownMenuItem
              key={option.id}
              disabled={!isCurrent}
              className="flex-col items-start gap-0.5 py-1.5"
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span className="truncate text-sm font-medium">
                  {option.name}
                </span>
                {isCurrent ? (
                  <CheckIcon
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary"
                  />
                ) : (
                  <span className="shrink-0 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    Soon
                  </span>
                )}
              </span>
              <span className="truncate text-xs font-normal text-muted-foreground">
                {option.branch}
              </span>
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuItem disabled>Add a business · soon</DropdownMenuItem>
    </>
  )
}

export function SidebarHeader({
  business,
  businesses,
  collapsed,
  onClose,
}: SidebarHeaderProps) {
  return (
    <div
      className={cn(
        'flex shrink-0 flex-col gap-3 border-b border-sidebar-border',
        collapsed ? 'items-center px-2 py-3.5' : 'px-4 py-4',
      )}
    >
      <div
        className={cn(
          'flex w-full items-center gap-2.5',
          collapsed && 'justify-center',
        )}
      >
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground"
        >
          <LayoutGridIcon className="size-5" />
        </span>
        {collapsed ? null : (
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-semibold tracking-tight text-foreground">
              {appConfig.name}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {business.industryLabel}
            </span>
          </div>
        )}
        {onClose ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="Close navigation"
            className="shrink-0 text-muted-foreground lg:hidden"
          >
            <XIcon aria-hidden="true" />
          </Button>
        ) : null}
      </div>

      {collapsed ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                aria-label={`Switch business — ${business.name}, ${business.branch}`}
                title={business.name}
                className="grid size-10 place-items-center rounded-lg border border-sidebar-border bg-background/60 text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            }
          >
            <Building2Icon aria-hidden="true" className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="right" sideOffset={8} className="w-64">
            <BusinessOptions businesses={businesses} />
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                aria-label={`Switch business — currently ${business.name}, ${business.branch}`}
                className="flex w-full items-center gap-2.5 rounded-lg border border-sidebar-border bg-background/60 px-2.5 py-2 text-left outline-none transition-colors hover:bg-sidebar-accent focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            }
          >
            <Building2Icon
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground"
            />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[13px] font-medium leading-tight text-foreground">
                {business.name}
              </span>
              <span className="truncate text-xs leading-tight text-muted-foreground">
                {business.branch}
              </span>
            </span>
            <ChevronsUpDownIcon
              aria-hidden="true"
              className="size-3.5 shrink-0 text-muted-foreground"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            <BusinessOptions businesses={businesses} />
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  )
}
