'use client'

import { useMemo } from 'react'
import { usePathname } from 'next/navigation'
import {
  MenuIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
} from 'lucide-react'

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/common/components/ui/tooltip'
import { Separator } from '@/common/components/ui/separator'
import {
  findNavigationItemByPath,
  getMerchantNavigation,
} from '@/config/navigation'
import type { IndustryId } from '@/config/industry-config'
import type {
  SearchItem,
  WorkspaceNotification,
  WorkspaceUser,
} from '@/services/workspace'

import { Breadcrumbs } from '../breadcrumbs'
import { useSidebar } from '../sidebar/sidebar-context'
import { GlobalSearch } from './global-search'
import { HelpMenu } from './help-menu'
import { NotificationMenu } from './notification-menu'
import { UserMenu } from './user-menu'

const ICON_BUTTON_CLASSES =
  'grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50'

export interface HeaderProps {
  user: WorkspaceUser
  notifications: WorkspaceNotification[]
  searchItems: SearchItem[]
  industryId: IndustryId
}

export function Header({
  user,
  notifications,
  searchItems,
  industryId,
}: HeaderProps) {
  const pathname = usePathname()
  const { collapsed, toggleCollapsed, setMobileOpen } = useSidebar()

  const sections = useMemo(
    () => getMerchantNavigation(industryId),
    [industryId],
  )

  const activeItem = useMemo(
    () => findNavigationItemByPath(sections, pathname),
    [sections, pathname],
  )

  const pageTitle = activeItem?.label ?? 'Merchant ERP'

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-1.5 border-b border-border bg-card/85 px-3 backdrop-blur supports-[backdrop-filter]:bg-card/75 sm:gap-2 sm:px-4 lg:px-6 print:hidden">
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation"
        className={`${ICON_BUTTON_CLASSES} lg:hidden`}
        data-slot="mobile-nav-trigger"
      >
        <MenuIcon aria-hidden="true" className="size-[18px]" />
      </button>

      <span className="min-w-0 truncate text-sm font-medium text-foreground md:hidden">
        {pageTitle}
      </span>

      <Tooltip>
        <TooltipTrigger
          render={
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`${ICON_BUTTON_CLASSES} hidden lg:grid`}
            />
          }
        >
          {collapsed ? (
            <PanelLeftOpenIcon aria-hidden="true" className="size-[18px]" />
          ) : (
            <PanelLeftCloseIcon aria-hidden="true" className="size-[18px]" />
          )}
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={8}>
          {collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        </TooltipContent>
      </Tooltip>

      <Separator
        orientation="vertical"
        className="mx-1 hidden h-6 md:block"
      />

      <Breadcrumbs sections={sections} />

      <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
        <GlobalSearch sections={sections} items={searchItems} />
        <HelpMenu />
        <NotificationMenu notifications={notifications} />
        <Separator
          orientation="vertical"
          className="mx-1.5 hidden h-6 sm:block"
        />
        <UserMenu user={user} />
      </div>
    </header>
  )
}
