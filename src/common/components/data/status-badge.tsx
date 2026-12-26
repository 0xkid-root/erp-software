import type { ReactNode } from 'react'

import { Badge } from '@/common/components/ui/badge'
import { cn } from '@/common/utils/cn'

export type StatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

const toneClasses: Record<StatusTone, string> = {
  neutral: 'bg-muted text-muted-foreground',
  info: 'bg-primary/10 text-primary',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  danger: 'bg-destructive/10 text-destructive',
}

export interface StatusBadgeProps {
  tone?: StatusTone
  children: ReactNode
  className?: string
}

/** Semantic status pill shared by every module's tables and detail pages. */
export function StatusBadge({ tone = 'neutral', children, className }: StatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn('border-transparent font-medium', toneClasses[tone], className)}
    >
      {children}
    </Badge>
  )
}
