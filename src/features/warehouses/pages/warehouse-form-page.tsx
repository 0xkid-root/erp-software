'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon, SaveIcon } from 'lucide-react'
import { z } from 'zod'

import { FormSection, InlineAlert } from '@/common/components/data'
import { Field } from '@/common/components/forms'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { Button, buttonVariants } from '@/common/components/ui/button'
import { Checkbox } from '@/common/components/ui/checkbox'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { Textarea } from '@/common/components/ui/textarea'
import { useZodForm } from '@/common/hooks/use-zod-form'
import { cn } from '@/common/utils'
import { STATE_OPTIONS } from '@/common/constants'
import { useMockDb } from '@/mocks/react'

import { warehouseService } from '../services/warehouse.service'
import type { WarehouseInput } from '../types/warehouse.types'

const warehouseFormSchema = z.object({
  name: z.string().trim().min(2, 'Warehouse name is required'),
  code: z
    .string()
    .trim()
    .min(2, 'Warehouse code is required')
    .max(12, 'Keep the code short (max 12 characters)'),
  address: z.string().trim().min(5, 'Address is required'),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().min(1, 'Select a state'),
  contactPerson: z.string().trim().min(2, 'Contact person is required'),
  mobile: z
    .string()
    .trim()
    .refine((value) => {
      const digits = value.replace(/\D/g, '')
      return digits.length >= 10 && digits.length <= 12
    }, 'Enter a valid 10-digit mobile number'),
  status: z.enum(['active', 'inactive']),
  isPrimary: z.boolean(),
})

type WarehouseFormValues = z.infer<typeof warehouseFormSchema>

export interface WarehouseFormPageProps {
  warehouseId?: string
}

export function WarehouseFormPage({ warehouseId }: WarehouseFormPageProps) {
  const router = useRouter()
  const warehouses = useMockDb((state) => state.warehouses)
  const existing = warehouseId
    ? warehouses.find((warehouse) => warehouse.id === warehouseId)
    : undefined

  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const initialValues = useMemo<WarehouseFormValues>(
    () =>
      existing
        ? {
            name: existing.name,
            code: existing.code,
            address: existing.address,
            city: existing.city,
            state: existing.state,
            contactPerson: existing.contactPerson,
            mobile: existing.mobile,
            status: existing.status,
            isPrimary: existing.isPrimary,
          }
        : {
            name: '',
            code: '',
            address: '',
            city: '',
            state: 'Rajasthan',
            contactPerson: '',
            mobile: '',
            status: 'active',
            isPrimary: false,
          },
    [existing],
  )

  const form = useZodForm<WarehouseFormValues>(initialValues, warehouseFormSchema)
  const { values, setField, errors } = form

  const submit = form.handleSubmit(async (data) => {
    setSubmitError(null)
    setIsSaving(true)
    try {
      const input: WarehouseInput = { ...data, code: data.code.toUpperCase() }
      const saved = existing
        ? await warehouseService.update(existing.id, input)
        : await warehouseService.create(input)
      router.push(`/warehouses/${saved.id}`)
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to save warehouse.')
    } finally {
      setIsSaving(false)
    }
  })

  if (warehouseId && !existing) {
    return (
      <PageContainer>
        <PageHeader
          title="Warehouse not found"
          description="The warehouse may have been deleted, or the page was reloaded which restores the mock data."
        />
        <div>
          <Link href="/warehouses" className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to warehouses
          </Link>
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        title={existing ? `Edit ${existing.name}` : 'Add warehouse'}
        description="Godowns, branches and showrooms where stock is stored and transferred."
        actions={
          <Link
            href={warehouseId ? `/warehouses/${warehouseId}` : '/warehouses'}
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            <ArrowLeftIcon aria-hidden="true" />
            Cancel
          </Link>
        }
      />

      {submitError ? <InlineAlert tone="error">{submitError}</InlineAlert> : null}

      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <FormSection title="Warehouse information">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Warehouse name" htmlFor="warehouse-name" required error={errors.name} className="lg:col-span-2">
              <Input
                id="warehouse-name"
                value={values.name}
                onChange={(event) => setField('name', event.target.value)}
                placeholder="e.g. Jaipur Main Godown"
              />
            </Field>
            <Field label="Warehouse code" htmlFor="warehouse-code" required error={errors.code}>
              <Input
                id="warehouse-code"
                value={values.code}
                onChange={(event) => setField('code', event.target.value.toUpperCase())}
                placeholder="JAI-GDN"
                className="font-mono"
              />
            </Field>
            <Field label="Contact person" htmlFor="warehouse-contact" required error={errors.contactPerson}>
              <Input
                id="warehouse-contact"
                value={values.contactPerson}
                onChange={(event) => setField('contactPerson', event.target.value)}
              />
            </Field>
            <Field label="Mobile number" htmlFor="warehouse-mobile" required error={errors.mobile}>
              <Input
                id="warehouse-mobile"
                type="tel"
                value={values.mobile}
                onChange={(event) => setField('mobile', event.target.value)}
                placeholder="+91 98290 44551"
              />
            </Field>
            <Field label="Status" htmlFor="warehouse-status" required error={errors.status}>
              <NativeSelect
                id="warehouse-status"
                value={values.status}
                onChange={(event) =>
                  setField('status', event.target.value as WarehouseFormValues['status'])
                }
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </NativeSelect>
            </Field>
            <Field label="Address" htmlFor="warehouse-address" required error={errors.address} className="sm:col-span-2 lg:col-span-3">
              <Textarea
                id="warehouse-address"
                rows={2}
                value={values.address}
                onChange={(event) => setField('address', event.target.value)}
                placeholder="Plot / survey number, road, industrial area"
              />
            </Field>
            <Field label="City" htmlFor="warehouse-city" required error={errors.city}>
              <Input
                id="warehouse-city"
                value={values.city}
                onChange={(event) => setField('city', event.target.value)}
                placeholder="Jaipur"
              />
            </Field>
            <Field label="State" htmlFor="warehouse-state" required error={errors.state}>
              <NativeSelect
                id="warehouse-state"
                value={values.state}
                onChange={(event) => setField('state', event.target.value)}
              >
                <option value="">Select state</option>
                {STATE_OPTIONS.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <div className="flex flex-col justify-end gap-1.5">
              <label className="flex items-center gap-2 text-sm text-foreground">
                <Checkbox
                  checked={values.isPrimary}
                  onCheckedChange={(checked) => setField('isPrimary', Boolean(checked))}
                />
                Primary warehouse
              </label>
              <p className="text-xs text-muted-foreground">
                Confirmed purchases and deliveries post stock to the primary warehouse.
              </p>
            </div>
          </div>
        </FormSection>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link
            href={warehouseId ? `/warehouses/${warehouseId}` : '/warehouses'}
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            Cancel
          </Link>
          <Button type="submit" disabled={isSaving}>
            <SaveIcon aria-hidden="true" />
            {isSaving ? 'Saving…' : existing ? 'Save changes' : 'Create warehouse'}
          </Button>
        </div>
      </form>
    </PageContainer>
  )
}
