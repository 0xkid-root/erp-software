'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2Icon } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/common/components/forms'
import { Button } from '@/common/components/ui/button'
import { Input } from '@/common/components/ui/input'

const businessNameSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(2, 'Enter at least 2 characters.')
    .max(80, 'Keep the name under 80 characters.'),
})

type BusinessNameValues = z.infer<typeof businessNameSchema>

export function FoundationFormDemo() {
  const [validatedName, setValidatedName] = useState<string | null>(null)
  const form = useForm<BusinessNameValues>({
    resolver: zodResolver(businessNameSchema),
    defaultValues: { businessName: '' },
  })

  function onSubmit(values: BusinessNameValues) {
    setValidatedName(values.businessName)
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-4"
      >
        <FormField
          control={form.control}
          name="businessName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Business name</FormLabel>
              <FormControl>
                <Input
                  placeholder="e.g. Sharma Hardware & Sanitary"
                  autoComplete="organization"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Validated with Zod through a React Hook Form field.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit">Validate field</Button>
          {validatedName ? (
            <p role="status" className="flex items-center gap-1.5 text-sm font-medium text-success">
              <CheckCircle2Icon aria-hidden="true" className="size-4" />
              Looks good: {validatedName}
            </p>
          ) : null}
        </div>
      </form>
    </Form>
  )
}
