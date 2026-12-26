import Link from 'next/link'
import { ArrowRightIcon, LayoutGridIcon } from 'lucide-react'

import { PageContainer } from '@/common/components/layouts'
import { Badge } from '@/common/components/ui/badge'
import { buttonVariants } from '@/common/components/ui/button'
import { cn } from '@/common/utils'

import { ColorTokens } from './color-tokens'
import { ComponentSpecimen } from './component-specimen'
import { ReadinessGrid } from './readiness-grid'
import { TypographySpecimen } from './typography-specimen'

export interface FoundationShowcaseProps {
  appName: string
  version: string
  dashboardHref: string
  loginHref: string
  availableIndustries: readonly string[]
}

export function FoundationShowcase({
  appName,
  version,
  dashboardHref,
  loginHref,
  availableIndustries,
}: FoundationShowcaseProps) {
  return (
    <div className="flex min-h-svh flex-col">
      <PageContainer className="gap-10 pb-16">
        <header className="flex items-center justify-between gap-4 border-b border-border pb-5">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <LayoutGridIcon aria-hidden="true" className="size-5" />
            </span>
            <div className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight text-foreground">
                {appName}
              </span>
              <span className="text-xs text-muted-foreground">
                Frontend foundation · Phase 1
              </span>
            </div>
          </div>
          <Badge variant="outline" className="font-mono">
            v{version}
          </Badge>
        </header>

        <section className="grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start">
          <div className="flex flex-col gap-5">
            <Badge variant="secondary" className="w-fit">
              Design system · Architecture · Configuration
            </Badge>
            <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-balance text-foreground sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
              One foundation for every industry ERP we build.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-pretty text-body">
              Phase 1 establishes the shared design tokens, reusable component
              library, typed service layer and module boundaries. {availableIndustries.join(', ')}{' '}
              is the first industry registered on top of it — the next industries
              plug in without a rewrite.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={dashboardHref}
                className={cn(buttonVariants({ size: 'lg' }))}
              >
                Open dashboard placeholder
                <ArrowRightIcon data-icon="inline-end" />
              </Link>
              <Link
                href={loginHref}
                className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
              >
                View auth placeholder
              </Link>
            </div>
          </div>

          <ReadinessGrid />
        </section>

        <ColorTokens />
        <TypographySpecimen />
        <ComponentSpecimen />

        <footer className="flex flex-col gap-1 border-t border-border pt-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>{appName} · Phase 1 project foundation</p>
          <p>Sidebar, header and dashboard modules begin in Phase 2.</p>
        </footer>
      </PageContainer>
    </div>
  )
}
