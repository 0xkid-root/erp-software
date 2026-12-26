import { z } from 'zod'

const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isValidMobile(value: string): boolean {
  const digits = value.replace(/\D/g, '')
  return digits.length >= 10 && digits.length <= 12
}

export const customerFormSchema = z.object({
  name: z.string().trim().min(2, 'Customer name is required'),
  mobile: z.string().trim().refine(isValidMobile, 'Enter a valid 10-digit mobile number'),
  email: z
    .string()
    .trim()
    .refine((value) => value === '' || EMAIL_PATTERN.test(value), 'Enter a valid email address'),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .refine(
      (value) => value === '' || GSTIN_PATTERN.test(value),
      'GSTIN must be a valid 15-character GST number',
    ),
  customerType: z.enum(['retail', 'wholesale', 'contractor', 'builder']),
  businessName: z.string().trim(),
  billingAddress: z.string().trim(),
  shippingAddress: z.string().trim(),
  city: z.string().trim(),
  state: z.string().trim(),
  pinCode: z
    .string()
    .trim()
    .refine((value) => value === '' || /^[1-9][0-9]{5}$/.test(value), 'PIN code must be 6 digits'),
  status: z.enum(['active', 'inactive']),
  notes: z.string().trim(),
})

export type CustomerFormValues = z.infer<typeof customerFormSchema>
