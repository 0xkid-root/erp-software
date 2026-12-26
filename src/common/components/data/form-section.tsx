import type { ReactNode } from 'react'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/common/components/ui/card'
import { cn } from '@/common/utils/cn'

export interface FormSectionProps {
  title: string
  description?: string
  children: ReactNode
  className?: string
  contentClassName?: string
}

/** Card section used to break long ERP forms into scannable groups. */
export function FormSection({
  title,
  description,
  children,
  className,
  contentClassName,
}: FormSectionProps) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent className={cn('flex flex-col gap-5', contentClassName)}>
        {children}
      </CardContent>
    </Card>
  )
}
