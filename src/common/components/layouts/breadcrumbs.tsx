'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronRightIcon } from 'lucide-react'

import { cn } from '@/common/utils/cn'
import {
  getNavigationBreadcrumbs,
  type NavigationBreadcrumb,
  type NavigationSection,
} from '@/config/navigation'

export interface BreadcrumbsProps {
  sections: NavigationSection[]
  className?: string
}

function toFallbackTrail(pathname: string): NavigationBreadcrumb[] {
  const segments = pathname.split('/').filter(Boolean)
  return segments.map((segment, index) => ({
    id: `${index}-${segment}`,
    label: segment
      .split('-')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' '),
    href: `/${segments.slice(0, index + 1).join('/')}`,
  }))
}

export function Breadcrumbs({ sections, className }: BreadcrumbsProps) {
  const pathname = usePathname()
  const trail = getNavigationBreadcrumbs(sections, pathname)
  const crumbs = trail.length > 0 ? trail : toFallbackTrail(pathname)

  return (
    <nav aria-label="Breadcrumb" className={cn('hidden min-w-0 md:block', className)}>
      <ol className="flex items-center gap-1.5 text-sm">
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1
          return (
            <li
              key={crumb.id}
              className="flex min-w-0 items-center gap-1.5"
            >
              {index > 0 ? (
                <ChevronRightIcon
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-muted-foreground/70"
                />
              ) : null}
              {isLast ? (
                <span
                  aria-current="page"
                  className="truncate font-medium text-foreground"
                >
                  {crumb.label}
                </span>
              ) : crumb.href ? (
                <Link
                  href={crumb.href}
                  className="truncate rounded-md text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="truncate text-muted-foreground">
                  {crumb.label}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
