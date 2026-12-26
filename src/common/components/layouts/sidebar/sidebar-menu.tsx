'use client'

import { useMemo, useState } from 'react'
import { usePathname } from 'next/navigation'
import { ChevronRightIcon } from 'lucide-react'

import { cn } from '@/common/utils/cn'
import {
  findNavigationItemByPath,
  type NavigationSection,
} from '@/config/navigation'

import { SidebarItem } from './sidebar-item'

export interface SidebarMenuProps {
  sections: NavigationSection[]
  collapsed: boolean
  onNavigate?: () => void
}

export function SidebarMenu({
  sections,
  collapsed,
  onNavigate,
}: SidebarMenuProps) {
  const pathname = usePathname()
  const activeItem = useMemo(
    () => findNavigationItemByPath(sections, pathname),
    [sections, pathname],
  )
  const [closedSections, setClosedSections] = useState<ReadonlySet<string>>(
    () => new Set(),
  )

  function toggleSection(sectionId: string) {
    setClosedSections((previous) => {
      const next = new Set(previous)
      if (next.has(sectionId)) {
        next.delete(sectionId)
      } else {
        next.add(sectionId)
      }
      return next
    })
  }

  return (
    <nav
      aria-label="Main navigation"
      className={cn(
        'min-h-0 flex-1 overflow-x-hidden overflow-y-auto py-3',
        collapsed ? 'px-3' : 'px-3',
      )}
    >
      <div className="flex flex-col gap-3">
        {sections.map((section, sectionIndex) => {
          const isClosed = !collapsed && closedSections.has(section.id)
          const listId = `sidebar-section-${section.id}`

          return (
            <div key={section.id} className="flex flex-col gap-1">
              {collapsed ? (
                sectionIndex > 0 ? (
                  <div
                    aria-hidden="true"
                    className="mx-1.5 mb-1.5 h-px bg-sidebar-border"
                  />
                ) : null
              ) : (
                <button
                  type="button"
                  onClick={() => toggleSection(section.id)}
                  aria-expanded={!isClosed}
                  aria-controls={listId}
                  className="flex items-center justify-between gap-2 rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="truncate">{section.label}</span>
                  <ChevronRightIcon
                    aria-hidden="true"
                    className={cn(
                      'size-3.5 shrink-0 transition-transform duration-150',
                      !isClosed && 'rotate-90',
                    )}
                  />
                </button>
              )}

              {isClosed ? null : (
                <ul id={listId} className="flex flex-col gap-0.5">
                  {section.items.map((item) => (
                    <li key={item.id} className={collapsed ? 'flex justify-center' : undefined}>
                      <SidebarItem
                        item={item}
                        active={activeItem?.id === item.id}
                        collapsed={collapsed}
                        onNavigate={onNavigate}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        })}
      </div>
    </nav>
  )
}
