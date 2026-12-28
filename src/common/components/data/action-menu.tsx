'use client'

import { Fragment } from 'react'
import { MoreHorizontalIcon, type LucideIcon } from 'lucide-react'

import { Button } from '@/common/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/common/components/ui/dropdown-menu'

export interface ActionMenuItem {
  id: string
  label: string
  icon?: LucideIcon
  onSelect: () => void
  variant?: 'default' | 'destructive'
  disabled?: boolean
  separatorBefore?: boolean
}

export interface ActionMenuProps {
  label?: string
  actions: readonly ActionMenuItem[]
}

/** Overflow action menu used in every listing table row. */
export function ActionMenu({ label = 'Open row actions', actions }: ActionMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            onClick={(e) => e.stopPropagation()}
          />
        }
      >
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        {actions.map((action) => {
          const Icon = action.icon
          return (
            <Fragment key={action.id}>
              {action.separatorBefore ? <DropdownMenuSeparator /> : null}
              <DropdownMenuItem
                variant={action.variant}
                disabled={action.disabled}
                onClick={(e) => {
                  e.stopPropagation()
                  action.onSelect()
                }}
              >
                {Icon ? <Icon aria-hidden="true" /> : null}
                {action.label}
              </DropdownMenuItem>
            </Fragment>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
