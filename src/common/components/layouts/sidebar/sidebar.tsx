'use client'

import { useMemo } from 'react'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/common/components/ui/dialog'
import { cn } from '@/common/utils/cn'
import { getMerchantNavigation } from '@/config/navigation'
import type {
  WorkspaceBusiness,
  WorkspaceBusinessOption,
} from '@/services/workspace'

import { useSidebar } from './sidebar-context'
import { SidebarFooter } from './sidebar-footer'
import { SidebarHeader } from './sidebar-header'
import { SidebarMenu } from './sidebar-menu'

export interface SidebarProps {
  business: WorkspaceBusiness
  businesses: WorkspaceBusinessOption[]
}

interface SidebarContentProps extends SidebarProps {
  collapsed: boolean
  onNavigate?: () => void
  onClose?: () => void
}

function SidebarContent({
  business,
  businesses,
  collapsed,
  onNavigate,
  onClose,
}: SidebarContentProps) {
  const sections = useMemo(
    () => getMerchantNavigation(business.industryId),
    [business.industryId],
  )

  return (
    <div className="flex h-full min-h-0 flex-col text-sidebar-foreground">
      <SidebarHeader
        business={business}
        businesses={businesses}
        collapsed={collapsed}
        onClose={onClose}
      />
      <SidebarMenu
        sections={sections}
        collapsed={collapsed}
        onNavigate={onNavigate}
      />
      <SidebarFooter collapsed={collapsed} />
    </div>
  )
}

export function Sidebar({ business, businesses }: SidebarProps) {
  const { collapsed, mobileOpen, setMobileOpen } = useSidebar()

  return (
    <>
      <aside
        data-collapsed={collapsed}
        className={cn(
          'sticky top-0 hidden h-svh shrink-0 border-r border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out motion-reduce:transition-none lg:block print:hidden',
          collapsed ? 'w-20' : 'w-72',
        )}
      >
        <SidebarContent
          business={business}
          businesses={businesses}
          collapsed={collapsed}
        />
      </aside>

      <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogContent
          showCloseButton={false}
          overlayClassName="bg-foreground/40"
          className="top-0 left-0 h-svh w-72 max-w-[85vw] translate-x-0 translate-y-0 gap-0 overflow-hidden rounded-none bg-sidebar p-0 ring-0 sm:max-w-[85vw] data-open:slide-in-from-left-4 data-closed:slide-out-to-left-4"
        >
          <DialogTitle className="sr-only">Main navigation</DialogTitle>
          <DialogDescription className="sr-only">
            Browse Merchant ERP modules and switch the active business.
          </DialogDescription>
          <SidebarContent
            business={business}
            businesses={businesses}
            collapsed={false}
            onNavigate={() => setMobileOpen(false)}
            onClose={() => setMobileOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  )
}
