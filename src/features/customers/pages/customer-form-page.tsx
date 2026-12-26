'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon, ChevronDownIcon, ChevronUpIcon, SaveIcon } from 'lucide-react'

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
  customerFormSchema,
  type CustomerFormValues,
} from '../schemas/customer.schemas'
import { customerService } from '../services/customer.service'
import { CUSTOMER_TYPE_LABELS, type CustomerType } from '../types/customer.types'
import { STATE_OPTIONS } from '@/common/constants'

const EMPTY_VALUES: CustomerFormValues = {
  name: '',
  mobile: '',
  email: '',
  gstin: '',
  customerType: 'retail',
  businessName: '',
  billingAddress: '',
  shippingAddress: '',
  city: '',
  state: '',
  pinCode: '',
  status: 'active',
  notes: '',
}

function hasExtraDetails(values: CustomerFormValues): boolean {
  return Boolean(
    values.email ||
      values.gstin ||
      values.billingAddress ||
      values.shippingAddress ||
      values.city ||
      values.pinCode ||
      values.notes,
  )
}

export interface CustomerFormPageProps {
  customerId?: string
}

export function CustomerFormPage({ customerId }: CustomerFormPageProps) {
  const router = useRouter()
  const customers = useMockDb((state) => state.customers)
  const existing = customerId ? customers.find((customer) => customer.id === customerId) : undefined

  const [showMore, setShowMore] = useState(() =>
    existing ? hasExtraDetails(existing) : false,
  )
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const initialValues = useMemo<CustomerFormValues>(
    () =>
      existing
        ? {
            name: existing.name,
            mobile: existing.mobile,
            email: existing.email,
            gstin: existing.gstin,
            customerType: existing.customerType,
            businessName: existing.businessName,
            billingAddress: existing.billingAddress,
            shippingAddress: existing.shippingAddress,
            city: existing.city,
            state: existing.state,
            pinCode: existing.pinCode,
            status: existing.status,
            notes: existing.notes,
          }
        : EMPTY_VALUES,
    [existing],
  )

  const form = useZodForm<CustomerFormValues>(initialValues, customerFormSchema)
  const { values, setField, errors } = form

  const submit = form.handleSubmit(async (data) => {
    setSubmitError(null)
    setIsSaving(true)
    try {
      const saved = existing
        ? await customerService.update(existing.id, data)
        : await customerService.create(data)
      router.push(`/customers/${saved.id}`)
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to save customer.')
    } finally {
      setIsSaving(false)
    }
  })

  if (customerId && !existing) {
    return (
      <PageContainer>
        <PageHeader
          title="Customer not found"
          description="The customer may have been deleted, or the page was reloaded which restores the mock data."
        />
        <div>
          <Link href="/customers" className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to customers
          </Link>
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        title={existing ? `Edit ${existing.name}` : 'Add customer'}
        description={
          existing
            ? 'Update contact, GST and address details for this customer.'
            : 'Only name and mobile number are required. Add GSTIN and address details when you have them.'
        }
        actions={
          <Link
            href={customerId ? `/customers/${customerId}` : '/customers'}
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            <ArrowLeftIcon aria-hidden="true" />
            Cancel
          </Link>
        }
      />

      {submitError ? <InlineAlert tone="error">{submitError}</InlineAlert> : null}

      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <FormSection
          title="Basic information"
          description="Enough to bill a walk-in customer. Everything else is optional."
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Customer name" htmlFor="customer-name" required error={errors.name}>
              <Input
                id="customer-name"
                value={values.name}
                onChange={(event) => setField('name', event.target.value)}
                placeholder="e.g. Rajesh Sharma"
              />
            </Field>
            <Field label="Mobile number" htmlFor="customer-mobile" required error={errors.mobile}>
              <Input
                id="customer-mobile"
                type="tel"
                value={values.mobile}
                onChange={(event) => setField('mobile', event.target.value)}
                placeholder="+91 98290 12345"
              />
            </Field>
            <Field label="Customer type" htmlFor="customer-type" required error={errors.customerType}>
              <NativeSelect
                id="customer-type"
                value={values.customerType}
                onChange={(event) =>
                  setField('customerType', event.target.value as CustomerType)
                }
              >
                {(Object.keys(CUSTOMER_TYPE_LABELS) as CustomerType[]).map((type) => (
                  <option key={type} value={type}>
                    {CUSTOMER_TYPE_LABELS[type]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field
              label="Business name"
              htmlFor="customer-business"
              error={errors.businessName}
              hint="Shown on invoices when filled. Leave blank for walk-in customers."
            >
              <Input
                id="customer-business"
                value={values.businessName}
                onChange={(event) => setField('businessName', event.target.value)}
                placeholder="e.g. Sharma Hardware & Sanitary"
              />
            </Field>
            <Field label="Status" htmlFor="customer-status" required error={errors.status}>
              <NativeSelect
                id="customer-status"
                value={values.status}
                onChange={(event) =>
                  setField('status', event.target.value as CustomerFormValues['status'])
                }
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </NativeSelect>
            </Field>
          </div>

          <div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-expanded={showMore}
              aria-controls="customer-more-details"
              onClick={() => setShowMore((open) => !open)}
            >
              {showMore ? (
                <ChevronUpIcon aria-hidden="true" />
              ) : (
                <ChevronDownIcon aria-hidden="true" />
              )}
              {showMore ? 'Hide additional details' : 'Add more details (optional)'}
            </Button>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Email, GSTIN, billing and shipping address can be added now or later.
            </p>
          </div>
        </FormSection>

        {showMore ? (
          <div id="customer-more-details" className="flex flex-col gap-5">
            <FormSection
              title="Contact & GST details"
              description="GSTIN is optional — leave it blank for unregistered customers."
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Email" htmlFor="customer-email" error={errors.email}>
                  <Input
                    id="customer-email"
                    type="email"
                    value={values.email}
                    onChange={(event) => setField('email', event.target.value)}
                    placeholder="name@business.example"
                  />
                </Field>
                <Field label="GSTIN" htmlFor="customer-gstin" error={errors.gstin} hint="15-character GSTIN, if registered.">
                  <Input
                    id="customer-gstin"
                    value={values.gstin}
                    onChange={(event) => setField('gstin', event.target.value.toUpperCase())}
                    placeholder="08ABCDE1234F1Z5"
                    className="font-mono"
                  />
                </Field>
              </div>
            </FormSection>

            <FormSection title="Address details" description="Billing address is used on invoices; shipping address on delivery challans.">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Billing address" htmlFor="customer-billing" error={errors.billingAddress}>
                  <Textarea
                    id="customer-billing"
                    rows={3}
                    value={values.billingAddress}
                    onChange={(event) => setField('billingAddress', event.target.value)}
                    placeholder="Shop / floor, street, landmark"
                  />
                </Field>
                <Field label="Shipping address" htmlFor="customer-shipping" error={errors.shippingAddress}>
                  <Textarea
                    id="customer-shipping"
                    rows={3}
                    value={values.shippingAddress}
                    onChange={(event) => setField('shippingAddress', event.target.value)}
                    placeholder="Site or delivery address"
                  />
                </Field>
                <Field label="City" htmlFor="customer-city" error={errors.city}>
                  <Input
                    id="customer-city"
                    value={values.city}
                    onChange={(event) => setField('city', event.target.value)}
                    placeholder="Jaipur"
                  />
                </Field>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="State" htmlFor="customer-state" error={errors.state}>
                    <NativeSelect
                      id="customer-state"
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
                  <Field label="PIN code" htmlFor="customer-pin" error={errors.pinCode}>
                    <Input
                      id="customer-pin"
                      inputMode="numeric"
                      value={values.pinCode}
                      onChange={(event) => setField('pinCode', event.target.value)}
                      placeholder="302006"
                    />
                  </Field>
                </div>
                <Field label="Notes" htmlFor="customer-notes" error={errors.notes} className="sm:col-span-2">
                  <Textarea
                    id="customer-notes"
                    rows={2}
                    value={values.notes}
                    onChange={(event) => setField('notes', event.target.value)}
                    placeholder="Credit terms, preferred payment mode or site notes"
                  />
                </Field>
              </div>
            </FormSection>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link
            href={customerId ? `/customers/${customerId}` : '/customers'}
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            Cancel
          </Link>
          <Button type="submit" disabled={isSaving}>
            <SaveIcon aria-hidden="true" />
            {isSaving ? 'Saving…' : existing ? 'Save changes' : 'Create customer'}
          </Button>
        </div>
      </form>
    </PageContainer>
  )
}
