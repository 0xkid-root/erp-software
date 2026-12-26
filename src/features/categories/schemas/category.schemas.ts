import { z } from 'zod'

export const categoryFormSchema = z.object({
  name: z.string().trim().min(2, 'Category name is required'),
  group: z.enum(['tiles', 'sanitaryware', 'fittings', 'adhesives']),
  parentId: z.string(),
  description: z.string().trim(),
  status: z.enum(['active', 'inactive']),
})

export type CategoryFormValues = z.infer<typeof categoryFormSchema>
