import { z } from 'zod'

export const tileSpecSchema = z.object({
  design: z.string().trim().min(1, 'Design name is required'),
  sizeLabel: z.string().trim().min(1, 'Tile size is required'),
  lengthMm: z.coerce.number().positive('Length must be greater than 0'),
  widthMm: z.coerce.number().positive('Width must be greater than 0'),
  thicknessMm: z.coerce.number().positive('Thickness must be greater than 0'),
  finish: z.string().trim().min(1, 'Finish is required'),
  colour: z.string().trim().min(1, 'Colour is required'),
  collection: z.string().trim().min(1, 'Collection is required'),
  piecesPerBox: z.coerce.number().int().positive('Pieces per box must be at least 1'),
  sqftPerBox: z.coerce.number().positive('Sqft per box must be greater than 0'),
  sqmPerBox: z.coerce.number().positive('Sqm per box must be greater than 0'),
  shadeApplicable: z.boolean(),
  caliberApplicable: z.boolean(),
})

export const sanitarywareSpecSchema = z.object({
  productType: z.enum([
    'western-toilet',
    'indian-toilet',
    'wash-basin',
    'faucet',
    'shower',
    'sink',
    'bathroom-accessory',
  ]),
  modelNumber: z.string().trim().min(1, 'Model number is required'),
  size: z.string().trim().min(1, 'Size is required'),
  colour: z.string().trim().min(1, 'Colour is required'),
  finish: z.string().trim().min(1, 'Finish is required'),
  material: z.string().trim().min(1, 'Material is required'),
  warrantyMonths: z.coerce.number().int().min(0, 'Warranty cannot be negative'),
  serialTracked: z.boolean(),
})

export const productFormSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required'),
  sku: z.string().trim().min(2, 'SKU is required'),
  barcode: z.string().trim(),
  brand: z.string().trim().min(1, 'Brand is required'),
  categoryId: z.string().min(1, 'Select a category'),
  description: z.string().trim(),
  imageUrl: z.string().trim(),
  productType: z.enum(['tile', 'sanitaryware', 'bath-fitting', 'adhesive']),
  unit: z.enum(['box', 'piece', 'sqft', 'sqm', 'set']),
  purchasePrice: z.coerce.number().min(0, 'Purchase price cannot be negative'),
  sellingPrice: z.coerce.number().positive('Selling price must be greater than 0'),
  mrp: z.coerce.number().min(0, 'MRP cannot be negative'),
  gstRate: z.coerce.number().min(0, 'GST cannot be negative').max(100, 'GST cannot exceed 100%'),
  hsnCode: z.string().trim().min(4, 'Enter a valid HSN code'),
  status: z.enum(['active', 'inactive', 'discontinued']),
  reorderLevel: z.coerce.number().min(0, 'Reorder level cannot be negative'),
  tileSpec: tileSpecSchema,
  sanitarywareSpec: sanitarywareSpecSchema,
})

export type ProductFormValues = z.infer<typeof productFormSchema>
