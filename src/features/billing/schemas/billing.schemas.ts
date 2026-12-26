import { z } from 'zod'

export const documentLineSchema = z.object({
  id: z.string().min(1),
  productId: z.string().min(1, 'Select a product'),
  productName: z.string().min(1),
  sku: z.string(),
  hsnCode: z.string(),
  unit: z.enum(['box', 'piece', 'sqft', 'sqm', 'set']),
  quantity: z.coerce.number().positive('Quantity must be greater than 0'),
  rate: z.coerce.number().min(0, 'Rate cannot be negative'),
  discountPercent: z.coerce
    .number()
    .min(0, 'Discount cannot be negative')
    .max(100, 'Discount cannot exceed 100%'),
  gstRate: z.coerce.number().min(0, 'GST cannot be negative').max(100),
})

export const documentLinesSchema = z
  .array(documentLineSchema)
  .min(1, 'Add at least one product line')

export const invoiceDiscountSchema = z.coerce
  .number()
  .min(0, 'Discount cannot be negative')
  .max(100, 'Discount cannot exceed 100%')
