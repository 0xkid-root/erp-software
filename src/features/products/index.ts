export { ProductDetailPage } from './pages/product-detail-page'
export { ProductFormPage } from './pages/product-form-page'
export { ProductListPage } from './pages/product-list-page'
export { productService } from './services/product.service'
export type {
  Product,
  ProductInput,
  ProductStatus,
  ProductType,
  ProductUnit,
  ProductVariant,
} from './types/product.types'
export {
  buildProductViews,
  getDefaultProductImage,
  PRODUCT_STATUS_LABELS,
  PRODUCT_TYPE_LABELS,
  PRODUCT_UNIT_LABELS,
  type ProductView,
} from './utils/product-views'
