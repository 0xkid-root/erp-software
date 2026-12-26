import Link from 'next/link'
import { ArrowLeftIcon } from 'lucide-react'

import { Badge } from '@/common/components/ui/badge'
import { buttonVariants } from '@/common/components/ui/button'
import { Card } from '@/common/components/ui/card'
import { cn } from '@/common/utils/cn'
import type { NavigationItem } from '@/config/navigation'

import { PageContainer } from './page-container'

export interface ModuleComingSoonProps {
  module: Pick<NavigationItem, 'label' | 'description' | 'icon'>
  sectionLabel?: string
}

/**
 * Routed placeholder for modules that are already in the navigation but not
 * built yet, so sidebar links and search results never land on a 404.
 */
export function ModuleComingSoon({ module, sectionLabel }: ModuleComingSoonProps) {
  const Icon = module.icon

  return (
    <PageContainer className="items-center justify-center py-10 sm:py-16">
      <Card className="w-full max-w-2xl p-6 sm:p-10">
        <div className="flex flex-col items-center gap-5 text-center">
          <span
            aria-hidden="true"
            className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"
          >
            <Icon className="size-7" />
          </span>
          <div className="flex flex-col items-center gap-2">
            <Badge variant="outline" className="font-medium">
              {sectionLabel ? `${sectionLabel} · Coming soon` : 'Coming soon'}
            </Badge>
            <h1 className="text-2xl font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
              {module.label}
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-pretty text-muted-foreground">
              {module.description} is scheduled for a later phase. Navigation,
              routing and permissions for this module are already wired, so it
              will drop straight into the dashboard shell.
            </p>
          </div>
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ variant: 'outline' }), 'mt-1')}
          >
            <ArrowLeftIcon aria-hidden="true" />
            Back to dashboard
          </Link>
        </div>
      </Card>
    </PageContainer>
  )
}
