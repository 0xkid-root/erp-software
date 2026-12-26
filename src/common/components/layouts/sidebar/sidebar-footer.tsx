'use client'

import { useState } from 'react'
import { LifeBuoyIcon } from 'lucide-react'

import {
  ComingSoonDialog,
  type ComingSoonIntent,
} from '@/common/components/feedback/coming-soon-dialog'
import { Button } from '@/common/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/common/components/ui/tooltip'
import { appConfig } from '@/config/app-config'

export interface SidebarFooterProps {
  collapsed: boolean
}

export function SidebarFooter({ collapsed }: SidebarFooterProps) {
  const [intent, setIntent] = useState<ComingSoonIntent | null>(null)

  function openSupport() {
    setIntent({
      title: 'Help & support is coming soon',
      description:
        'Guided setup, billing help and support tickets will live here once the platform services are connected.',
    })
  }

  return (
    <div
      className={
        collapsed
          ? 'flex shrink-0 flex-col items-center gap-2 border-t border-sidebar-border px-2 py-3'
          : 'flex shrink-0 flex-col gap-2 border-t border-sidebar-border px-3 py-3'
      }
    >
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                onClick={openSupport}
                aria-label="Help & support"
                className="size-10 text-muted-foreground"
              />
            }
          >
            <LifeBuoyIcon aria-hidden="true" />
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={10}>
            Help &amp; support
          </TooltipContent>
        </Tooltip>
      ) : (
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={openSupport}
            className="h-9 w-full justify-start gap-2 bg-background/60"
          >
            <LifeBuoyIcon aria-hidden="true" className="text-muted-foreground" />
            Help &amp; support
          </Button>
          <p className="px-1 text-[11px] text-muted-foreground">
            {appConfig.name} v{appConfig.version}
          </p>
        </>
      )}
      <ComingSoonDialog intent={intent} onClose={() => setIntent(null)} />
    </div>
  )
}
