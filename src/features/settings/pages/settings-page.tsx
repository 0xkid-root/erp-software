'use client'

import { useMemo, useState } from 'react'
import { useTheme } from 'next-themes'
import { RotateCcwIcon, SaveIcon } from 'lucide-react'
import { z } from 'zod'

import { FormSection, InlineAlert } from '@/common/components/data'
import { Field } from '@/common/components/forms'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { Button } from '@/common/components/ui/button'
import { Checkbox } from '@/common/components/ui/checkbox'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { Textarea } from '@/common/components/ui/textarea'
import { useZodForm } from '@/common/hooks/use-zod-form'
import { STATE_OPTIONS } from '@/common/constants'
import { PRODUCT_UNIT_LABELS } from '@/features/products/utils/product-views'
import { useMockDb } from '@/mocks/react'

import { settingsService } from '../services/settings.service'
import type {
  BusinessSettings,
  NumberingSettings,
  ThemePreference,
} from '../types/settings.types'
import {
  DATE_FORMAT_OPTIONS,
  NUMBERING_FIELDS,
  THEME_PREFERENCE_LABELS,
} from '../utils/settings-options'

const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/
const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const prefixSchema = z
  .string()
  .trim()
  .min(1, 'Prefix is required')
  .max(6, 'Use at most 6 characters')
  .refine((value) => /^[A-Za-z0-9]+$/.test(value), 'Use letters and numbers only')

const settingsFormSchema = z.object({
  businessName: z.string().trim().min(2, 'Business name is required'),
  legalName: z.string().trim(),
  businessType: z.string().trim().min(2, 'Business type is required'),
  gstin: z
    .string()
    .trim()
    .refine((value) => GSTIN_PATTERN.test(value.toUpperCase()), 'Enter a valid 15-character GSTIN'),
  pan: z
    .string()
    .trim()
    .refine((value) => PAN_PATTERN.test(value.toUpperCase()), 'PAN must be in the format ABCDE1234F'),
  phone: z.string().trim().min(6, 'Phone number is required'),
  email: z
    .string()
    .trim()
    .refine((value) => value === '' || EMAIL_PATTERN.test(value), 'Enter a valid email address'),
  website: z.string().trim(),
  addressLine1: z.string().trim().min(3, 'Address line 1 is required'),
  addressLine2: z.string().trim(),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().min(1, 'Select a state'),
  pinCode: z
    .string()
    .trim()
    .refine((value) => /^[1-9][0-9]{5}$/.test(value), 'PIN code must be 6 digits'),
  numbering: z.object({
    invoicePrefix: prefixSchema,
    quotationPrefix: prefixSchema,
    salesOrderPrefix: prefixSchema,
    purchasePrefix: prefixSchema,
    paymentPrefix: prefixSchema,
    deliveryPrefix: prefixSchema,
    projectPrefix: prefixSchema,
    transferPrefix: prefixSchema,
    adjustmentPrefix: prefixSchema,
  }),
  tax: z.object({
    defaultGstRate: z.coerce.number().min(0).max(100),
    gstInclusivePricing: z.boolean(),
    roundOffEnabled: z.boolean(),
  }),
  units: z.object({
    defaultUnit: z.enum(['box', 'piece', 'sqft', 'sqm', 'set']),
    weightUnit: z.literal('kg'),
    dimensionUnit: z.literal('mm'),
  }),
  invoiceTerms: z.string().trim(),
  quotationTerms: z.string().trim(),
  preferences: z.object({
    language: z.literal('en-IN'),
    dateFormat: z.enum(['dd MMM yyyy', 'dd/MM/yyyy', 'yyyy-MM-dd']),
    defaultPageSize: z.coerce.number().int().min(5, 'Use at least 5 rows').max(100, 'Use at most 100 rows'),
    theme: z.enum(['light', 'dark', 'system']),
  }),
})

export function SettingsPage() {
  const settings = useMockDb((state) => state.settings)
  const { setTheme } = useTheme()

  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const initialValues = useMemo(
    () => structuredClone(settings) as z.infer<typeof settingsFormSchema>,
    // Snapshot at mount; saved settings stay in sync because the form holds the saved values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const form = useZodForm(initialValues, settingsFormSchema)
  const { values, setField, errors } = form

  function setNumbering<K extends keyof NumberingSettings>(key: K, value: string) {
    setField('numbering', { ...values.numbering, [key]: value })
  }

  const submit = form.handleSubmit(async (data) => {
    setFeedback(null)
    setIsSaving(true)
    try {
      const saved = await settingsService.update(data as BusinessSettings)
      setField('numbering', saved.numbering)
      setTheme(saved.preferences.theme)
      setFeedback({
        tone: 'success',
        message:
          'Settings saved to the mock configuration. New documents use the updated prefixes and business state; existing documents keep their saved supply type.',
      })
    } catch (error) {
      setFeedback({
        tone: 'error',
        message: error instanceof Error ? error.message : 'Unable to save settings.',
      })
    } finally {
      setIsSaving(false)
    }
  })

  function resetForm() {
    form.setValues(structuredClone(settings))
    form.setErrors({})
    setFeedback(null)
  }

  return (
    <PageContainer>
      <PageHeader
        title="Settings"
        description="Business profile, GST details, numbering preferences, tax settings, units and user preferences stored in the mock configuration."
        actions={
          <>
            <Button type="button" variant="outline" onClick={resetForm} disabled={isSaving}>
              <RotateCcwIcon aria-hidden="true" />
              Reset
            </Button>
            <Button type="submit" form="settings-form" disabled={isSaving}>
              <SaveIcon aria-hidden="true" />
              {isSaving ? 'Saving…' : 'Save settings'}
            </Button>
          </>
        }
      />

      {feedback ? <InlineAlert tone={feedback.tone}>{feedback.message}</InlineAlert> : null}

      <form id="settings-form" onSubmit={submit} noValidate className="flex flex-col gap-5">
        <FormSection title="Business profile" description="Shown on invoice, quotation and challan previews.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Business name" htmlFor="settings-business-name" required error={errors.businessName} className="lg:col-span-2">
              <Input
                id="settings-business-name"
                value={values.businessName}
                onChange={(event) => setField('businessName', event.target.value)}
              />
            </Field>
            <Field label="Legal name" htmlFor="settings-legal-name" error={errors.legalName}>
              <Input
                id="settings-legal-name"
                value={values.legalName}
                onChange={(event) => setField('legalName', event.target.value)}
              />
            </Field>
            <Field label="Business type" htmlFor="settings-business-type" required error={errors.businessType}>
              <Input
                id="settings-business-type"
                value={values.businessType}
                onChange={(event) => setField('businessType', event.target.value)}
                placeholder="Proprietorship / Partnership / Pvt Ltd"
              />
            </Field>
            <Field label="Phone" htmlFor="settings-phone" required error={errors.phone}>
              <Input
                id="settings-phone"
                type="tel"
                value={values.phone}
                onChange={(event) => setField('phone', event.target.value)}
              />
            </Field>
            <Field label="Email" htmlFor="settings-email" error={errors.email}>
              <Input
                id="settings-email"
                type="email"
                value={values.email}
                onChange={(event) => setField('email', event.target.value)}
              />
            </Field>
            <Field label="Website" htmlFor="settings-website" error={errors.website} className="sm:col-span-2 lg:col-span-3">
              <Input
                id="settings-website"
                value={values.website}
                onChange={(event) => setField('website', event.target.value)}
              />
            </Field>
          </div>
        </FormSection>

        <FormSection title="GST details & address" description="Business state decides intra-state (CGST + SGST) vs inter-state (IGST) for new documents.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="GSTIN" htmlFor="settings-gstin" required error={errors.gstin}>
              <Input
                id="settings-gstin"
                value={values.gstin}
                onChange={(event) => setField('gstin', event.target.value.toUpperCase())}
                className="font-mono"
              />
            </Field>
            <Field label="PAN" htmlFor="settings-pan" required error={errors.pan}>
              <Input
                id="settings-pan"
                value={values.pan}
                onChange={(event) => setField('pan', event.target.value.toUpperCase())}
                className="font-mono"
              />
            </Field>
            <Field label="State" htmlFor="settings-state" required error={errors.state}>
              <NativeSelect
                id="settings-state"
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
            <Field label="Address line 1" htmlFor="settings-address-1" required error={errors.addressLine1} className="sm:col-span-2">
              <Input
                id="settings-address-1"
                value={values.addressLine1}
                onChange={(event) => setField('addressLine1', event.target.value)}
              />
            </Field>
            <Field label="Address line 2" htmlFor="settings-address-2" error={errors.addressLine2}>
              <Input
                id="settings-address-2"
                value={values.addressLine2}
                onChange={(event) => setField('addressLine2', event.target.value)}
              />
            </Field>
            <Field label="City" htmlFor="settings-city" required error={errors.city}>
              <Input
                id="settings-city"
                value={values.city}
                onChange={(event) => setField('city', event.target.value)}
              />
            </Field>
            <Field label="PIN code" htmlFor="settings-pin" required error={errors.pinCode}>
              <Input
                id="settings-pin"
                inputMode="numeric"
                value={values.pinCode}
                onChange={(event) => setField('pinCode', event.target.value)}
              />
            </Field>
          </div>
        </FormSection>

        <FormSection title="Invoice & quotation settings">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Default invoice terms & conditions" htmlFor="settings-invoice-terms" error={errors.invoiceTerms}>
              <Textarea
                id="settings-invoice-terms"
                rows={3}
                value={values.invoiceTerms}
                onChange={(event) => setField('invoiceTerms', event.target.value)}
              />
            </Field>
            <Field label="Default quotation terms" htmlFor="settings-quotation-terms" error={errors.quotationTerms}>
              <Textarea
                id="settings-quotation-terms"
                rows={3}
                value={values.quotationTerms}
                onChange={(event) => setField('quotationTerms', event.target.value)}
              />
            </Field>
          </div>
        </FormSection>

        <FormSection
          title="Numbering preferences"
          description="Document numbers are generated as PREFIX-FINANCIAL_YEAR-SEQUENCE, e.g. INV-2026-0151."
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {NUMBERING_FIELDS.map((field) => (
              <Field
                key={field.key}
                label={field.label}
                htmlFor={`settings-prefix-${field.key}`}
                error={errors[`numbering.${field.key}` as keyof typeof errors]}
                hint={`${field.hint} · next sequence is kept in mock data`}
              >
                <Input
                  id={`settings-prefix-${field.key}`}
                  value={values.numbering[field.key]}
                  onChange={(event) => setNumbering(field.key, event.target.value.toUpperCase())}
                  className="font-mono uppercase"
                  maxLength={6}
                />
              </Field>
            ))}
          </div>
        </FormSection>

        <FormSection title="Tax settings">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Default GST rate (%)" htmlFor="settings-gst-rate" error={errors['tax.defaultGstRate']}>
              <NativeSelect
                id="settings-gst-rate"
                value={String(values.tax.defaultGstRate)}
                onChange={(event) =>
                  setField('tax', { ...values.tax, defaultGstRate: Number(event.target.value) })
                }
              >
                {[0, 5, 12, 18, 28].map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}%
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <label className="flex items-center gap-2 pt-6 text-sm text-foreground">
              <Checkbox
                checked={values.tax.roundOffEnabled}
                onCheckedChange={(checked) =>
                  setField('tax', { ...values.tax, roundOffEnabled: Boolean(checked) })
                }
              />
              Round off invoice grand totals to the nearest rupee
            </label>
            <label className="flex items-center gap-2 pt-6 text-sm text-foreground">
              <Checkbox
                checked={values.tax.gstInclusivePricing}
                onCheckedChange={(checked) =>
                  setField('tax', { ...values.tax, gstInclusivePricing: Boolean(checked) })
                }
              />
              GST-inclusive pricing preference
            </label>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Calculations always show GST separately on documents; the inclusive-pricing flag is stored
            as a preference for future counter billing behaviour.
          </p>
        </FormSection>

        <FormSection title="Units">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Default selling unit" htmlFor="settings-default-unit" error={errors['units.defaultUnit']}>
              <NativeSelect
                id="settings-default-unit"
                value={values.units.defaultUnit}
                onChange={(event) =>
                  setField('units', {
                    ...values.units,
                    defaultUnit: event.target.value as BusinessSettings['units']['defaultUnit'],
                  })
                }
              >
                {(Object.keys(PRODUCT_UNIT_LABELS) as BusinessSettings['units']['defaultUnit'][]).map(
                  (unit) => (
                    <option key={unit} value={unit}>
                      {PRODUCT_UNIT_LABELS[unit]}
                    </option>
                  ),
                )}
              </NativeSelect>
            </Field>
            <Field label="Weight unit" htmlFor="settings-weight-unit">
              <Input id="settings-weight-unit" value="kg" disabled readOnly />
            </Field>
            <Field label="Dimension unit" htmlFor="settings-dimension-unit">
              <Input id="settings-dimension-unit" value="mm" disabled readOnly />
            </Field>
          </div>
        </FormSection>

        <FormSection title="User preferences">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Language" htmlFor="settings-language" hint="Only en-IN is available in this phase.">
              <Input id="settings-language" value="English (India) · en-IN" disabled readOnly />
            </Field>
            <Field label="Date format" htmlFor="settings-date-format" error={errors['preferences.dateFormat']}>
              <NativeSelect
                id="settings-date-format"
                value={values.preferences.dateFormat}
                onChange={(event) =>
                  setField('preferences', {
                    ...values.preferences,
                    dateFormat: event.target.value as BusinessSettings['preferences']['dateFormat'],
                  })
                }
              >
                {DATE_FORMAT_OPTIONS.map((format) => (
                  <option key={format} value={format}>
                    {format}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Default rows per page" htmlFor="settings-page-size" error={errors['preferences.defaultPageSize']}>
              <NativeSelect
                id="settings-page-size"
                value={String(values.preferences.defaultPageSize)}
                onChange={(event) =>
                  setField('preferences', {
                    ...values.preferences,
                    defaultPageSize: Number(event.target.value),
                  })
                }
              >
                {[5, 10, 20, 50, 100].map((size) => (
                  <option key={size} value={size}>
                    {size} rows
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field
              label="Theme preference"
              htmlFor="settings-theme"
              hint="Applies immediately after saving."
              error={errors['preferences.theme']}
            >
              <NativeSelect
                id="settings-theme"
                value={values.preferences.theme}
                onChange={(event) =>
                  setField('preferences', {
                    ...values.preferences,
                    theme: event.target.value as ThemePreference,
                  })
                }
              >
                {(Object.keys(THEME_PREFERENCE_LABELS) as ThemePreference[]).map((theme) => (
                  <option key={theme} value={theme}>
                    {THEME_PREFERENCE_LABELS[theme]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </div>
        </FormSection>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button type="button" variant="outline" onClick={resetForm} disabled={isSaving}>
            <RotateCcwIcon aria-hidden="true" />
            Reset changes
          </Button>
          <Button type="submit" disabled={isSaving}>
            <SaveIcon aria-hidden="true" />
            {isSaving ? 'Saving…' : 'Save settings'}
          </Button>
        </div>
      </form>
    </PageContainer>
  )
}
