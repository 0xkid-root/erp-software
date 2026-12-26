import { Loader2Icon } from 'lucide-react'

import { cn } from '@/common/utils/cn'

export interface LoadingStateProps {
  label?: string
  className?: string
}

export function LoadingState({
  label = 'Loading…',
  className,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground',
        className,
      )}
    >
      <Loader2Icon aria-hidden="true" className="size-5 animate-spin" />
      <p className="text-sm">{label}</p>
    </div>
  )
}
