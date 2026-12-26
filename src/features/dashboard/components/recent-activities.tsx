import {
  BoxesIcon,
  IndianRupeeIcon,
  ReceiptIcon,
  ShoppingBagIcon,
  UserPlusIcon,
  type LucideIcon,
} from 'lucide-react'

import { Card } from '@/common/components/ui/card'
import { cn } from '@/common/utils'

import type {
  DashboardActivity,
  DashboardActivityType,
} from '../types/dashboard.types'

const ACTIVITY_META: Record<
  DashboardActivityType,
  { icon: LucideIcon; tone: string }
> = {
  invoice: { icon: ReceiptIcon, tone: 'bg-primary/10 text-primary' },
  customer: { icon: UserPlusIcon, tone: 'bg-secondary/10 text-secondary' },
  purchase: { icon: ShoppingBagIcon, tone: 'bg-warning/10 text-warning' },
  payment: { icon: IndianRupeeIcon, tone: 'bg-success/10 text-success' },
  stock: { icon: BoxesIcon, tone: 'bg-muted text-body' },
}

export interface RecentActivitiesProps {
  activities: DashboardActivity[]
  className?: string
}

export function RecentActivities({
  activities,
  className,
}: RecentActivitiesProps) {
  return (
    <Card className={cn('gap-0 p-0', className)}>
      <div className="flex flex-col gap-1 px-5 py-4">
        <h2 className="text-base font-medium text-foreground">Recent activity</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Billing, payments, purchases and stock movements from your team
        </p>
      </div>

      <ul className="grid gap-x-8 border-t border-border px-5 sm:grid-cols-2">
        {activities.map((activity) => {
          const meta = ACTIVITY_META[activity.type]
          const Icon = meta.icon
          return (
            <li
              key={activity.id}
              className="flex items-start gap-3 border-b border-border/70 py-3.5 last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg',
                  meta.tone,
                )}
              >
                <Icon className="size-4" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="text-sm font-medium text-foreground">
                  {activity.title}
                </p>
                <p className="text-[13px] leading-relaxed text-pretty text-muted-foreground">
                  {activity.description}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {activity.timeLabel}
                </p>
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
