'use client'

import { ConstructionIcon } from 'lucide-react'

import { Button } from '@/common/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/common/components/ui/dialog'

export interface ComingSoonIntent {
  title: string
  description?: string
}

export interface ComingSoonDialogProps {
  intent: ComingSoonIntent | null
  onClose: () => void
}

const DEFAULT_DESCRIPTION =
  'This workflow is scheduled for a later phase. Phase 2 ships the application shell, navigation and dashboard on mock data.'

/**
 * Small, reusable "not built yet" dialog so placeholder actions still give
 * clear, deliberate feedback instead of doing nothing.
 */
export function ComingSoonDialog({ intent, onClose }: ComingSoonDialogProps) {
  return (
    <Dialog
      open={intent !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      <DialogContent className="sm:max-w-md" overlayClassName="bg-foreground/30">
        <DialogHeader>
          <span
            aria-hidden="true"
            className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary"
          >
            <ConstructionIcon className="size-5" />
          </span>
          <DialogTitle className="mt-1 text-lg font-semibold tracking-tight">
            {intent?.title ?? 'Coming soon'}
          </DialogTitle>
          <DialogDescription className="leading-relaxed text-pretty">
            {intent?.description ?? DEFAULT_DESCRIPTION}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" onClick={onClose}>
            Got it
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
