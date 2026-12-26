'use client'

import type { ReactNode } from 'react'

import type { WorkspaceShellData } from '@/services/workspace'

import { Header } from './header/header'
import { Sidebar } from './sidebar/sidebar'
import { SidebarProvider } from './sidebar/sidebar-context'

export interface MerchantLayoutProps {
  shell: WorkspaceShellData
  defaultSidebarCollapsed?: boolean
  children: ReactNode
}

/**
 * Shared application shell for every retail merchant industry: collapsible
 * sidebar, sticky header and the scrollable content region. Industry-specific
 * navigation comes from configuration, not from this component.
 */
export function MerchantLayout({
  shell,
  defaultSidebarCollapsed = false,
  children,
}: MerchantLayoutProps) {
  return (
    <SidebarProvider defaultCollapsed={defaultSidebarCollapsed}>
      <a
        href="#merchant-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        Skip to main content
      </a>
      <div className="flex min-h-svh w-full bg-background">
        <Sidebar business={shell.business} businesses={shell.businesses} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Header
            user={shell.user}
            notifications={shell.notifications}
            searchItems={shell.searchItems}
            industryId={shell.business.industryId}
          />
          <main
            id="merchant-main"
            tabIndex={-1}
            className="flex flex-1 flex-col outline-none"
          >
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
}
