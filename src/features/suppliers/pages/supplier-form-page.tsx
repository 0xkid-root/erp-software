'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon, SaveIcon } from 'lucide-react'

import { FormSection, InlineAlert } from '@/common/components/data'
import { Field } from '@/common/components/forms'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { Button, buttonVariants } from '@/common/components/ui/button'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { Textarea } from '@/common/components/ui/textarea'
import { useZodForm } from '@/common/hooks/use-zod-form'
import { cn } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import {
  supplierFormSchema,
  type SupplierFormValues,
} from '../schemas/supplier.schemas'
import { supplierService } from '../services/supplier.service'
import { STATE_OPTIONS } from '@/common/constants'

const EMPTY_VALUES: SupplierFormValues = {
  name: '',
  contactPerson: '',
  mobile: '',
  email: '',
  gstin: '',
  address: '',
  city: '',
  state: '',
  pinCode: '',
  openingBalance: 0,
  paymentTermsDays: 30,
  status: 'active',
  notes: '',
}

export interface SupplierFormPageProps {
  supplierId?: string
}

export function SupplierFormPage({ supplierId }: SupplierFormPageProps) {
  const router = useRouter()
  const suppliers = useMockDb((state) => state.suppliers)
  const existing = supplierId ? suppliers.find((supplier) => supplier.id === supplierId) : undefined

  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const initialValues = useMemo<SupplierFormValues>(
    () =>
      existing
        ? {
            name: existing.name,
            contactPerson: existing.contactPerson,
            mobile: existing.mobile,
            email: existing.email,
            gstin: existing.gstin,
            address: existing.address,
            city: existing.city,
            state: existing.state,
            pinCode: existing.pinCode,
            openingBalance: existing.openingBalance,
            paymentTermsDays: existing.paymentTermsDays,
            status: existing.status,
            notes: existing.notes,
          }
        : EMPTY_VALUES,
    [existing],
  )

  const form = useZodForm<SupplierFormValues>(initialValues, supplierFormSchema)
  const { values, setField, errors } = form

  const submit = form.handleSubmit(async (data) => {
    setSubmitError(null)
    setIsSaving(true)
    try {
      const saved = existing
        ? await supplierService.update(existing.id, data)
        : await supplierService.create(data)
      router.push(`/suppliers/${saved.id}`)
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to save supplier.')
    } finally {
      setIsSaving(false)
    }
  })

  if (supplierId && !existing) {
    return (
      <PageContainer>
        <PageHeader
          title="Supplier not found"
          description="The supplier may have been deleted, or the page was reloaded which restores the mock data."
        />
        <div>
          <Link href="/suppliers" className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to suppliers
          </Link>
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        title={existing ? `Edit ${existing.name}` : 'Add supplier'}
        description={
          existing
            ? 'Update contact, GST, address and commercial terms.'
            : 'Register a brand, distributor or vendor with GST and payment terms.'
        }
        actions={
          <Link
            href={supplierId ? `/suppliers/${supplierId}` : '/suppliers'}
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            <ArrowLeftIcon aria-hidden="true" />
            Cancel
          </Link>
        }
      />

      {submitError ? <InlineAlert tone="error">{submitError}</InlineAlert> : null}

      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <FormSection title="Supplier information" description="Business identity and primary contact.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Supplier name" htmlFor="supplier-name" required error={errors.name} className="lg:col-span-2">
              <Input
                id="supplier-name"
                value={values.name}
                onChange={(event) => setField('name', event.target.value)}
                placeholder="e.g. Everstone Ceramics Pvt Ltd"
              />
            </Field>
            <Field label="Status" htmlFor="supplier-status" required error={errors.status}>
              <NativeSelect
                id="supplier-status"
                value={values.status}
                onChange={(event) =>
                  setField('status', event.target.value as SupplierFormValues['status'])
                }
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </NativeSelect>
            </Field>
            <Field label="Contact person" htmlFor="supplier-contact" required error={errors.contactPerson}>
              <Input
                id="supplier-contact"
                value={values.contactPerson}
                onChange={(event) => setField('contactPerson', event.target.value)}
                placeholder="Nilesh Mehta"
              />
            </Field>
            <Field label="Mobile number" htmlFor="supplier-mobile" required error={errors.mobile}>
              <Input
                id="supplier-mobile"
                type="tel"
                value={values.mobile}
                onChange={(event) => setField('mobile', event.target.value)}
                placeholder="+91 98250 44110"
              />
            </Field>
            <Field label="Email" htmlFor="supplier-email" error={errors.email}>
              <Input
                id="supplier-email"
                type="email"
                value={values.email}
                onChange={(event) => setField('email', event.target.value)}
                placeholder="sales@supplier.example"
              />
            </Field>
          </div>
        </FormSection>

        <FormSection title="GST & address" description="Used on purchase bills and GST input credit reports.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="GSTIN" htmlFor="supplier-gstin" required error={errors.gstin} hint="15-character GSTIN of the supplier's registered place.">
              <Input
                id="supplier-gstin"
                value={values.gstin}
                onChange={(event) => setField('gstin', event.target.value.toUpperCase())}
                placeholder="24AAECE1111A1Z1"
                className="font-mono"
              />
            </Field>
            <Field label="Address" htmlFor="supplier-address" required error={errors.address} className="sm:col-span-2">
              <Input
                id="supplier-address"
                value={values.address}
                onChange={(event) => setField('address', event.target.value)}
                placeholder="Survey / plot, industrial area, highway"
              />
            </Field>
            <Field label="City" htmlFor="supplier-city" required error={errors.city}>
              <Input
                id="supplier-city"
                value={values.city}
                onChange={(event) => setField('city', event.target.value)}
                placeholder="Morbi"
              />
            </Field>
            <Field label="State" htmlFor="supplier-state" required error={errors.state}>
              <NativeSelect
                id="supplier-state"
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
            <Field label="PIN code" htmlFor="supplier-pin" required error={errors.pinCode}>
              <Input
                id="supplier-pin"
                inputMode="numeric"
                value={values.pinCode}
                onChange={(event) => setField('pinCode', event.target.value)}
                placeholder="363642"
              />
            </Field>
          </div>
        </FormSection>

        <FormSection title="Commercial terms" description="Opening balance and credit period agreed with the supplier.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Opening balance (₹)" htmlFor="supplier-opening" error={errors.openingBalance} hint="Amount already payable before this system.">
              <Input
                id="supplier-opening"
                type="number"
                min={0}
                step="0.01"
                value={values.openingBalance}
                onChange={(event) => setField('openingBalance', Number(event.target.value))}
              />
            </Field>
            <Field label="Payment terms (days)" htmlFor="supplier-terms" required error={errors.paymentTermsDays}>
              <Input
                id="supplier-terms"
                type="number"
                min={0}
                max={120}
                step="1"
                value={values.paymentTermsDays}
                onChange={(event) => setField('paymentTermsDays', Number(event.target.value))}
              />
            </Field>
            <Field label="Notes" htmlFor="supplier-notes" error={errors.notes} className="sm:col-span-2 lg:col-span-3">
              <Textarea
                id="supplier-notes"
                rows={2}
                value={values.notes}
                onChange={(event) => setField('notes', event.target.value)}
                placeholder="Brands handled, dispatch days, transport preference"
              />
            </Field>
          </div>
        </FormSection>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link
            href={supplierId ? `/suppliers/${supplierId}` : '/suppliers'}
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            Cancel
          </Link>
          <Button type="submit" disabled={isSaving}>
            <SaveIcon aria-hidden="true" />
            {isSaving ? 'Saving…' : existing ? 'Save changes' : 'Create supplier'}
          </Button>
        </div>
      </form>
    </PageContainer>
  )
}
