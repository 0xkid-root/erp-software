'use client'

import { useState } from 'react'
import {
  Building2Icon,
  ChevronDownIcon,
  LogOutIcon,
  SettingsIcon,
  UserRoundIcon,
} from 'lucide-react'

import {
  ComingSoonDialog,
  type ComingSoonIntent,
} from '@/common/components/feedback/coming-soon-dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/common/components/ui/dropdown-menu'
import { getInitials } from '@/common/utils'
import type { WorkspaceUser } from '@/services/workspace'

export interface UserMenuProps {
  user: WorkspaceUser
}

export function UserMenu({ user }: UserMenuProps) {
  const [intent, setIntent] = useState<ComingSoonIntent | null>(null)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              aria-label={`Account menu for ${user.name}`}
              className="flex items-center gap-2 rounded-lg p-1 outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 sm:pr-2"
            />
          }
        >
          <span
            aria-hidden="true"
            className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
          >
            {getInitials(user.name)}
          </span>
          <span className="hidden min-w-0 flex-col text-left lg:flex">
            <span className="max-w-32 truncate text-sm font-medium leading-tight text-foreground">
              {user.name}
            </span>
            <span className="max-w-32 truncate text-xs leading-tight text-muted-foreground">
              {user.roleLabel}
            </span>
          </span>
          <ChevronDownIcon
            aria-hidden="true"
            className="hidden size-3.5 shrink-0 text-muted-foreground sm:block"
          />
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="flex flex-col gap-0.5 py-1.5">
              <span className="truncate text-sm font-semibold text-foreground">
                {user.name}
              </span>
              <span className="truncate text-xs font-normal text-muted-foreground">
                {user.email}
              </span>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem
              onClick={() =>
                setIntent({
                  title: 'Profile is coming soon',
                  description:
                    'Personal details, signature and notification preferences will be editable once accounts are connected.',
                })
              }
            >
              <UserRoundIcon aria-hidden="true" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() =>
                setIntent({
                  title: 'Account settings are coming soon',
                  description:
                    'Password, sessions and staff permissions belong to the authentication phase.',
                })
              }
            >
              <SettingsIcon aria-hidden="true" />
              Account settings
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() =>
                setIntent({
                  title: 'Business settings are coming soon',
                  description:
                    'GST details, invoice numbering and showroom preferences are part of the settings module.',
                })
              }
            >
              <Building2Icon aria-hidden="true" />
              Business settings
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() =>
              setIntent({
                title: 'Logout is not wired yet',
                description:
                  'Sign-in and sessions arrive with the authentication phase. This shell runs on mock data only.',
              })
            }
          >
            <LogOutIcon aria-hidden="true" />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ComingSoonDialog intent={intent} onClose={() => setIntent(null)} />
    </>
  )
}
