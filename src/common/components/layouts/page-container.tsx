import type { ComponentProps } from 'react'

import { cn } from '@/common/utils/cn'

export function PageContainer({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8',
        className,
      )}
      {...props}
    />
  )
}
