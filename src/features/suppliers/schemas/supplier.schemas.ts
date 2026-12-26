import { z } from 'zod'

const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const supplierFormSchema = z.object({
  name: z.string().trim().min(2, 'Supplier name is required'),
  contactPerson: z.string().trim().min(2, 'Contact person is required'),
  mobile: z
    .string()
    .trim()
    .refine((value) => {
      const digits = value.replace(/\D/g, '')
      return digits.length >= 10 && digits.length <= 12
    }, 'Enter a valid 10-digit mobile number'),
  email: z
    .string()
    .trim()
    .refine((value) => value === '' || EMAIL_PATTERN.test(value), 'Enter a valid email address'),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .refine((value) => GSTIN_PATTERN.test(value), 'GSTIN must be a valid 15-character GST number'),
  address: z.string().trim().min(5, 'Address is required'),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  pinCode: z
    .string()
    .trim()
    .refine((value) => /^[1-9][0-9]{5}$/.test(value), 'PIN code must be 6 digits'),
  openingBalance: z.coerce.number().min(0, 'Opening balance cannot be negative'),
  paymentTermsDays: z.coerce
    .number()
    .int('Credit days must be a whole number')
    .min(0, 'Credit days cannot be negative')
    .max(120, 'Credit days cannot exceed 120'),
  status: z.enum(['active', 'inactive']),
  notes: z.string().trim(),
})

export type SupplierFormValues = z.infer<typeof supplierFormSchema>
