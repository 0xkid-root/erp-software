'use client'

import { useState } from 'react'
import {
  BookOpenIcon,
  CircleHelpIcon,
  KeyboardIcon,
  MessageCircleIcon,
} from 'lucide-react'

import {
  ComingSoonDialog,
  type ComingSoonIntent,
} from '@/common/components/feedback/coming-soon-dialog'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/common/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/common/components/ui/dropdown-menu'

const KBD_CLASSES =
  'inline-flex h-6 min-w-6 items-center justify-center rounded border border-border bg-background px-1.5 font-sans text-[11px] font-medium text-body'

const SHORTCUTS: { id: string; keys: string[]; label: string }[] = [
  { id: 'search', keys: ['Ctrl', 'K'], label: 'Open global search' },
  { id: 'navigate', keys: ['↑', '↓'], label: 'Move through search results' },
  { id: 'open', keys: ['Enter'], label: 'Open the selected result' },
  { id: 'close', keys: ['Esc'], label: 'Close dialogs, drawers and panels' },
]

export function HelpMenu() {
  const [intent, setIntent] = useState<ComingSoonIntent | null>(null)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              aria-label="Help and support"
              className="grid size-9 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          }
        >
          <CircleHelpIcon aria-hidden="true" className="size-[18px]" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Help &amp; support</DropdownMenuLabel>
            <DropdownMenuItem
              onClick={() =>
                setIntent({
                  title: 'Help centre is coming soon',
                  description:
                    'Setup guides for billing, stock and GST will be published here in a later phase.',
                })
              }
            >
              <BookOpenIcon aria-hidden="true" />
              Help centre
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() =>
                setIntent({
                  title: 'Support chat is coming soon',
                  description:
                    'Contact support and raise tickets from inside the workspace once accounts are connected.',
                })
              }
            >
              <MessageCircleIcon aria-hidden="true" />
              Contact support
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setShortcutsOpen(true)}>
            <KeyboardIcon aria-hidden="true" />
            Keyboard shortcuts
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={shortcutsOpen} onOpenChange={setShortcutsOpen}>
        <DialogContent className="sm:max-w-md" overlayClassName="bg-foreground/30">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight">
              Keyboard shortcuts
            </DialogTitle>
            <DialogDescription>
              Shortcuts that work in the merchant workspace today.
            </DialogDescription>
          </DialogHeader>
          <ul className="flex flex-col gap-2.5">
            {SHORTCUTS.map((shortcut) => (
              <li
                key={shortcut.id}
                className="flex items-center justify-between gap-4 text-sm"
              >
                <span className="text-body">{shortcut.label}</span>
                <span className="flex shrink-0 items-center gap-1">
                  {shortcut.keys.map((key) => (
                    <kbd key={key} className={KBD_CLASSES}>
                      {key}
                    </kbd>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>

      <ComingSoonDialog intent={intent} onClose={() => setIntent(null)} />
    </>
  )
}
