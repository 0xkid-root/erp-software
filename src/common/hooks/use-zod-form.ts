'use client'

import { useState, type FormEvent } from 'react'

export interface FormSchema<T> {
  safeParse: (data: unknown) =>
    | { success: true; data: T }
    | {
        success: false
        error: { issues: readonly { path: readonly PropertyKey[]; message: string }[] }
      }
}

/**
 * Lightweight controlled-form state with Zod validation. Zod issues are mapped
 * to dotted field keys (`name`, `items`, `items.0.quantity`) so feature forms
 * can show inline messages without a schema-driven field registry.
 */
export function useZodForm<T extends object>(initialValues: T, schema: FormSchema<T>) {
  const [values, setValues] = useState<T>(initialValues)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function setField<K extends keyof T>(key: K, value: T[K]) {
    setValues((previous) => ({ ...previous, [key]: value }))
    setErrors((previous) => {
      const field = String(key)
      if (!previous[field]) return previous
      const next = { ...previous }
      delete next[field]
      return next
    })
  }

  function setFields(patch: Partial<T>) {
    setValues((previous) => ({ ...previous, ...patch }))
  }

  function validate(): T | null {
    const result = schema.safeParse(values)
    if (!result.success) {
      const next: Record<string, string> = {}
      for (const issue of result.error.issues) {
        const key = issue.path.map(String).join('.')
        if (key && !next[key]) {
          next[key] = issue.message
        }
      }
      setErrors(next)
      return null
    }
    setErrors({})
    return result.data
  }

  function handleSubmit(onValid: (data: T) => void | Promise<void>) {
    return async (event?: FormEvent<HTMLFormElement>) => {
      event?.preventDefault()
      const data = validate()
      if (!data) return
      await onValid(data)
    }
  }

  return {
    values,
    setValues,
    setFields,
    setField,
    errors,
    setErrors,
    validate,
    handleSubmit,
  }
}
