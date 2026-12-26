'use client'

import { useState } from 'react'

import { ConfirmationDialog } from '@/common/components/feedback'
import { Button } from '@/common/components/ui/button'
import { useDisclosure } from '@/common/hooks'

export function DialogSpecimen() {
  const dialog = useDisclosure()
  const [isConfirming, setIsConfirming] = useState(false)
  const [confirmedCount, setConfirmedCount] = useState(0)

  function handleConfirm() {
    setIsConfirming(true)
    window.setTimeout(() => {
      setIsConfirming(false)
      setConfirmedCount((count) => count + 1)
      dialog.close()
    }, 600)
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="button" variant="outline" onClick={dialog.open}>
        Open confirmation dialog
      </Button>
      {confirmedCount > 0 ? (
        <p role="status" className="text-xs text-muted-foreground">
          Confirmed {confirmedCount} {confirmedCount === 1 ? 'time' : 'times'} — no data
          was changed.
        </p>
      ) : null}
      <ConfirmationDialog
        open={dialog.isOpen}
        onOpenChange={dialog.setOpen}
        title="Confirm this sample action?"
        description="This is a design-system specimen. Nothing is saved or deleted."
        confirmLabel="Confirm"
        isConfirming={isConfirming}
        onConfirm={handleConfirm}
      />
    </div>
  )
}
