import { mockProducts } from '@/mocks/data/products'

import { defineMockHandler } from './mock-handler'

export const listMockProducts = defineMockHandler(() => mockProducts, {
  delayMs: 250,
})

export const getMockProduct = defineMockHandler((context) => {
  const productId = context.params?.id
  return mockProducts.find((product) => product.id === productId) ?? null
}, { delayMs: 200 })
