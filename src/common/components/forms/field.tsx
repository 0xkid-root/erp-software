'use client'

import * as React from 'react'

import { Label } from '@/common/components/ui/label'
import { cn } from '@/common/utils/cn'

type FieldControl = React.ReactElement<{
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
}>

export interface FieldProps {
  label: string
  htmlFor: string
  required?: boolean
  error?: string
  hint?: string
  className?: string
  children: FieldControl
}

/**
 * Accessible label + hint + error wrapper for uncontrolled-control components
 * (Input, NativeSelect, Textarea). It wires `id`, `aria-invalid` and
 * `aria-describedby` onto the child so every field is announced correctly.
 */
export function Field({
  label,
  htmlFor,
  required = false,
  error,
  hint,
  className,
  children,
}: FieldProps) {
  const hintId = hint ? `${htmlFor}-hint` : undefined
  const errorId = error ? `${htmlFor}-error` : undefined
  const describedBy =
    children.props['aria-describedby'] ?? errorId ?? hintId

  const control = React.cloneElement(children, {
    id: children.props.id ?? htmlFor,
    'aria-describedby': describedBy,
    'aria-invalid': error ? true : children.props['aria-invalid'],
  })

  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <Label
        htmlFor={htmlFor}
        className={cn('text-sm font-medium', error && 'text-destructive')}
      >
        {label}
        {required ? (
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        ) : null}
        {required ? <span className="sr-only">(required)</span> : null}
      </Label>
      {control}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs leading-relaxed text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
