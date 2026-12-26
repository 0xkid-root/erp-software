import type { ReactNode } from 'react'

import { cn } from '@/common/utils/cn'

export type InlineAlertTone = 'error' | 'success' | 'info' | 'warning'

const toneClasses: Record<InlineAlertTone, string> = {
  error: 'border-destructive/30 bg-destructive/10 text-destructive',
  success: 'border-success/30 bg-success/10 text-success',
  info: 'border-primary/30 bg-primary/10 text-primary',
  warning: 'border-warning/30 bg-warning/10 text-warning',
}

export interface InlineAlertProps {
  tone?: InlineAlertTone
  children: ReactNode
  className?: string
}

/** Inline form / workflow feedback banner. */
export function InlineAlert({ tone = 'error', children, className }: InlineAlertProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-lg border px-3 py-2 text-sm leading-relaxed',
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </div>
  )
}
