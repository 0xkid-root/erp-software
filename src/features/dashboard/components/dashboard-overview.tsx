import { StoreIcon } from 'lucide-react'

import { formatLongDate } from '@/common/utils'

import type { DashboardWelcome } from '../types/dashboard.types'
import { QuickActions } from './quick-actions'

export interface DashboardOverviewProps {
  welcome: DashboardWelcome
}

export function DashboardOverview({ welcome }: DashboardOverviewProps) {
  return (
    <section
      aria-labelledby="dashboard-welcome-heading"
      className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-muted-foreground">
          <StoreIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <span>{welcome.businessName}</span>
          <span aria-hidden="true">·</span>
          <span>{welcome.showroom}</span>
        </p>
        <h1
          id="dashboard-welcome-heading"
          className="text-2xl font-semibold tracking-tight text-balance text-foreground sm:text-[28px] sm:leading-tight"
        >
          {welcome.greeting}, {welcome.ownerName}
        </h1>
        <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
          Here is today&apos;s showroom snapshot for{' '}
          <span className="font-medium text-body">{welcome.businessName}</span>.{' '}
          <span className="text-body">{formatLongDate(welcome.date)}</span>
        </p>
      </div>
      <div className="shrink-0 lg:pb-0.5">
        <QuickActions />
      </div>
    </section>
  )
}
