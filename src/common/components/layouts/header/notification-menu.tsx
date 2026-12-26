'use client'

import { useState } from 'react'
import {
  BellIcon,
  IndianRupeeIcon,
  ReceiptIcon,
  ShoppingBagIcon,
  TriangleAlertIcon,
  type LucideIcon,
} from 'lucide-react'

import {
  ComingSoonDialog,
  type ComingSoonIntent,
} from '@/common/components/feedback/coming-soon-dialog'
import { Badge } from '@/common/components/ui/badge'
import { Button } from '@/common/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@/common/components/ui/popover'
import { cn } from '@/common/utils/cn'
import type {
  WorkspaceNotification,
  WorkspaceNotificationType,
} from '@/services/workspace'

const NOTIFICATION_META: Record<
  WorkspaceNotificationType,
  { icon: LucideIcon; tone: string }
> = {
  order: { icon: ShoppingBagIcon, tone: 'bg-primary/10 text-primary' },
  'low-stock': { icon: TriangleAlertIcon, tone: 'bg-warning/10 text-warning' },
  payment: { icon: IndianRupeeIcon, tone: 'bg-success/10 text-success' },
  invoice: { icon: ReceiptIcon, tone: 'bg-muted text-body' },
}

export interface NotificationMenuProps {
  notifications: WorkspaceNotification[]
}

export function NotificationMenu({ notifications }: NotificationMenuProps) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState(notifications)
  const [intent, setIntent] = useState<ComingSoonIntent | null>(null)

  const unreadCount = items.filter((item) => !item.read).length

  function markAllAsRead() {
    setItems((previous) => previous.map((item) => ({ ...item, read: true })))
  }

  function toggleRead(id: string) {
    setItems((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, read: !item.read } : item,
      ),
    )
  }

  function openNotificationCentre() {
    setOpen(false)
    setIntent({
      title: 'Notification centre is coming soon',
      description:
        'A full activity inbox with filters, links back to records and email alerts arrives with the platform services phase.',
    })
  }

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <button
              type="button"
              aria-label={
                unreadCount > 0
                  ? `Notifications, ${unreadCount} unread`
                  : 'Notifications'
              }
              className="relative grid size-9 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          }
        >
          <BellIcon aria-hidden="true" className="size-[18px]" />
          {unreadCount > 0 ? (
            <span
              aria-hidden="true"
              className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-destructive-foreground"
            >
              {unreadCount}
            </span>
          ) : null}
        </PopoverTrigger>

        <PopoverContent
          align="end"
          sideOffset={8}
          className="w-80 max-w-[calc(100vw-1.5rem)] gap-0 overflow-hidden p-0 sm:w-88"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-3 py-2.5">
            <div className="flex items-center gap-2">
              <PopoverTitle className="text-sm font-semibold text-foreground">
                Notifications
              </PopoverTitle>
              {unreadCount > 0 ? (
                <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                  {unreadCount} new
                </Badge>
              ) : null}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
              className="h-7 px-2 text-xs text-primary hover:text-primary"
            >
              Mark all as read
            </Button>
          </div>

          <ul className="max-h-88 overflow-y-auto">
            {items.map((item) => {
              const meta = NOTIFICATION_META[item.type]
              const Icon = meta.icon
              return (
                <li
                  key={item.id}
                  className="border-b border-border/60 last:border-b-0"
                >
                  <button
                    type="button"
                    onClick={() => toggleRead(item.id)}
                    aria-label={`${item.read ? 'Mark as unread' : 'Mark as read'}: ${item.title}`}
                    className={cn(
                      'flex w-full items-start gap-2.5 px-3 py-2.5 text-left outline-none transition-colors hover:bg-muted/60 focus-visible:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset',
                      !item.read && 'bg-primary/[0.04]',
                    )}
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
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span
                        className={cn(
                          'text-[13px] leading-snug',
                          item.read
                            ? 'font-medium text-body'
                            : 'font-semibold text-foreground',
                        )}
                      >
                        {item.title}
                      </span>
                      <span className="text-xs leading-relaxed text-muted-foreground text-pretty">
                        {item.description}
                      </span>
                      <span className="mt-0.5 text-[11px] text-muted-foreground">
                        {item.timeLabel}
                      </span>
                    </span>
                    {item.read ? null : (
                      <span
                        aria-hidden="true"
                        className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                      />
                    )}
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="shrink-0 border-t border-border p-1">
            <button
              type="button"
              onClick={openNotificationCentre}
              className="flex w-full items-center justify-center rounded-md px-2 py-1.5 text-xs font-medium text-primary outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              View all notifications
            </button>
          </div>
        </PopoverContent>
      </Popover>

      <ComingSoonDialog intent={intent} onClose={() => setIntent(null)} />
    </>
  )
}
