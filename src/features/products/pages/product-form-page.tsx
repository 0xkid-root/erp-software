'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon, SaveIcon } from 'lucide-react'

import { FormSection, InlineAlert } from '@/common/components/data'
import { Field } from '@/common/components/forms'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { Button, buttonVariants } from '@/common/components/ui/button'
import { Checkbox } from '@/common/components/ui/checkbox'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { Textarea } from '@/common/components/ui/textarea'
import { useZodForm } from '@/common/hooks/use-zod-form'
import { cn, formatNumber } from '@/common/utils'
import {
  SANITARYWARE_PRODUCT_TYPE_LABELS,
  SANITARYWARE_PRODUCT_TYPE_OPTIONS,
  SANITARYWARE_WARRANTY_OPTIONS,
} from '@/industries/tiles-sanitaryware/sanitaryware'
import { useMockDb } from '@/mocks/react'

import {
  productFormSchema,
  type ProductFormValues,
} from '../schemas/product.schemas'
import { productService } from '../services/product.service'
import type { Product, ProductInput, ProductType, ProductUnit } from '../types/product.types'
import {
  getDefaultProductImage,
  GST_RATE_OPTIONS,
  PRODUCT_STATUS_LABELS,
  PRODUCT_STATUS_OPTIONS,
  PRODUCT_TYPE_LABELS,
  PRODUCT_TYPE_OPTIONS,
  PRODUCT_UNIT_LABELS,
  PRODUCT_UNIT_OPTIONS,
} from '../utils/product-views'

const PRODUCT_IMAGE_OPTIONS = [
  { label: 'Vitrified / floor tile', value: '/images/products/vitrified-floor-tile.png' },
  { label: 'Ceramic wall tile', value: '/images/products/ceramic-wall-tile.png' },
  { label: 'Parking tile', value: '/images/products/parking-tile.png' },
  { label: 'Wood-plank tile', value: '/images/products/wood-plank-tile.png' },
  { label: 'Western commode', value: '/images/products/western-commode.png' },
  { label: 'Indian toilet', value: '/images/products/indian-toilet.png' },
  { label: 'Wash basin', value: '/images/products/wash-basin.png' },
  { label: 'Basin mixer / fittings', value: '/images/products/basin-mixer.png' },
  { label: 'Tile adhesive / grout', value: '/images/products/tile-adhesive.png' },
] as const

const TILE_FINISH_OPTIONS = ['Glossy', 'High Gloss', 'Matt', 'Rustic Matt', 'Wood Matt', 'Satin']
const TILE_COLOUR_OPTIONS = ['Ivory', 'White', 'Grey', 'Ocean Blue', 'Terracotta', 'Natural Oak', 'Pearl White', 'Beige', 'Charcoal']
const SANITARY_FINISH_OPTIONS = ['Glossy', 'Matt', 'Chrome', 'Brushed Nickel', 'Matte Black', 'Gold']
const SANITARY_MATERIAL_OPTIONS = ['Ceramic', 'Vitreous China', 'Brass', 'Stainless Steel', 'Porcelain']

const DEFAULT_TILE_SPEC = {
  design: '',
  sizeLabel: '600 x 600 mm',
  lengthMm: 600,
  widthMm: 600,
  thicknessMm: 9,
  finish: 'Glossy',
  colour: 'Ivory',
  collection: '',
  piecesPerBox: 4,
  sqftPerBox: 16,
  sqmPerBox: 1.44,
  shadeApplicable: true,
  caliberApplicable: true,
}

const DEFAULT_SANITARY_SPEC: ProductFormValues['sanitarywareSpec'] = {
  productType: 'wash-basin',
  modelNumber: '',
  size: '',
  colour: 'White',
  finish: 'Glossy',
  material: 'Ceramic',
  warrantyMonths: 24,
  serialTracked: false,
}

function buildInitialValues(product?: Product): ProductFormValues {
  if (product) {
    return {
      name: product.name,
      sku: product.sku,
      barcode: product.barcode,
      brand: product.brand,
      categoryId: product.categoryId,
      description: product.description,
      imageUrl: product.imageUrl,
      productType: product.productType,
      unit: product.unit,
      purchasePrice: product.purchasePrice,
      sellingPrice: product.sellingPrice,
      mrp: product.mrp,
      gstRate: product.gstRate,
      hsnCode: product.hsnCode,
      status: product.status,
      reorderLevel: product.reorderLevel,
      tileSpec: product.tileSpec
        ? {
            design: product.tileSpec.design,
            sizeLabel: product.tileSpec.sizeLabel,
            lengthMm: product.tileSpec.lengthMm,
            widthMm: product.tileSpec.widthMm,
            thicknessMm: product.tileSpec.thicknessMm,
            finish: product.tileSpec.finish,
            colour: product.tileSpec.colour,
            collection: product.tileSpec.collection,
            piecesPerBox: product.tileSpec.piecesPerBox,
            sqftPerBox: product.tileSpec.sqftPerBox,
            sqmPerBox: product.tileSpec.sqmPerBox,
            shadeApplicable: product.tileSpec.shadeApplicable,
            caliberApplicable: product.tileSpec.caliberApplicable,
          }
        : { ...DEFAULT_TILE_SPEC },
      sanitarywareSpec: product.sanitarywareSpec
        ? {
            productType: product.sanitarywareSpec.productType,
            modelNumber: product.sanitarywareSpec.modelNumber,
            size: product.sanitarywareSpec.size,
            colour: product.sanitarywareSpec.colour,
            finish: product.sanitarywareSpec.finish,
            material: product.sanitarywareSpec.material,
            warrantyMonths: product.sanitarywareSpec.warrantyMonths,
            serialTracked: product.sanitarywareSpec.serialTracked,
          }
        : { ...DEFAULT_SANITARY_SPEC },
    }
  }

  return {
    name: '',
    sku: '',
    barcode: '',
    brand: '',
    categoryId: '',
    description: '',
    imageUrl: getDefaultProductImage('tile'),
    productType: 'tile',
    unit: 'box',
    purchasePrice: 0,
    sellingPrice: 0,
    mrp: 0,
    gstRate: 18,
    hsnCode: '',
    status: 'active',
    reorderLevel: 10,
    tileSpec: { ...DEFAULT_TILE_SPEC },
    sanitarywareSpec: { ...DEFAULT_SANITARY_SPEC },
  }
}

function toProductInput(
  data: ProductFormValues,
  existing?: Product,
): ProductInput {
  const tileSpec =
    data.productType === 'tile'
      ? { ...data.tileSpec, brand: data.brand.trim() }
      : undefined
  const sanitarywareSpec =
    data.productType === 'sanitaryware' || data.productType === 'bath-fitting'
      ? { ...data.sanitarywareSpec, brand: data.brand.trim() }
      : undefined

  return {
    name: data.name,
    sku: data.sku,
    barcode: data.barcode,
    brand: data.brand,
    categoryId: data.categoryId,
    description: data.description,
    imageUrl: data.imageUrl || getDefaultProductImage(data.productType as ProductType),
    productType: data.productType as ProductType,
    unit: data.unit as ProductUnit,
    purchasePrice: data.purchasePrice,
    sellingPrice: data.sellingPrice,
    mrp: data.mrp,
    gstRate: data.gstRate,
    hsnCode: data.hsnCode,
    status: data.status,
    reorderLevel: data.reorderLevel,
    tileSpec,
    sanitarywareSpec,
    ...(existing ? {} : {}),
  }
}

export interface ProductFormPageProps {
  productId?: string
}

export function ProductFormPage({ productId }: ProductFormPageProps) {
  const router = useRouter()
  const products = useMockDb((state) => state.products)
  const categories = useMockDb((state) => state.categories)
  const existing = productId ? products.find((item) => item.id === productId) : undefined

  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const form = useZodForm<ProductFormValues>(
    useMemo(() => buildInitialValues(existing), [existing]),
    productFormSchema,
  )
  const { values, setField, errors } = form
  const setTileSpec = (patch: Partial<ProductFormValues['tileSpec']>) =>
    setField('tileSpec', { ...values.tileSpec, ...patch })
  const setSanitarySpec = (patch: Partial<ProductFormValues['sanitarywareSpec']>) =>
    setField('sanitarywareSpec', { ...values.sanitarywareSpec, ...patch })

  const isTile = values.productType === 'tile'
  const hasSanitarySpec =
    values.productType === 'sanitaryware' || values.productType === 'bath-fitting'

  const tilePreview = useMemo(() => {
    const { piecesPerBox, sqftPerBox, sqmPerBox } = values.tileSpec
    const safePieces = piecesPerBox > 0 ? piecesPerBox : 1
    return {
      sqftPerPiece: sqftPerBox / safePieces,
      sqmPerPiece: sqmPerBox / safePieces,
    }
  }, [values.tileSpec])

  const submit = form.handleSubmit(async (data) => {
    setSubmitError(null)
    setIsSaving(true)
    try {
      const input = toProductInput(data, existing)
      const saved = existing
        ? await productService.update(existing.id, input)
        : await productService.create(input)
      router.push(`/products/${saved.id}`)
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to save product.')
    } finally {
      setIsSaving(false)
    }
  })

  if (productId && !existing) {
    return (
      <PageContainer>
        <PageHeader title="Product not found" description="This product may have been deleted or the page was reloaded, which restores the mock data." />
        <div>
          <Link href="/products" className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to products
          </Link>
        </div>
      </PageContainer>
    )
  }

  const title = existing ? `Edit ${existing.name}` : 'Add product'
  const description = existing
    ? 'Update catalogue details, pricing, tax and industry-specific attributes.'
    : 'Create a catalogue product. Tile and sanitaryware fields appear based on the product type.'

  return (
    <PageContainer>
      <PageHeader
        title={title}
        description={description}
        actions={
          <Link href={productId ? `/products/${productId}` : '/products'} className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Cancel
          </Link>
        }
      />

      {submitError ? <InlineAlert tone="error">{submitError}</InlineAlert> : null}

      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <FormSection title="Product information" description="Common details shared by every industry.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Product name" htmlFor="product-name" required error={errors.name} className="lg:col-span-2">
              <Input
                id="product-name"
                value={values.name}
                onChange={(event) => setField('name', event.target.value)}
                placeholder="e.g. Glossy Vitrified Floor Tile 600 x 600 mm"
              />
            </Field>
            <Field label="SKU / product code" htmlFor="product-sku" required error={errors.sku}>
              <Input
                id="product-sku"
                value={values.sku}
                onChange={(event) => setField('sku', event.target.value)}
                placeholder="TILE-VIT-6060-G"
              />
            </Field>
            <Field label="Barcode" htmlFor="product-barcode" error={errors.barcode}>
              <Input
                id="product-barcode"
                value={values.barcode}
                onChange={(event) => setField('barcode', event.target.value)}
                placeholder="8901234560011"
              />
            </Field>
            <Field label="Brand" htmlFor="product-brand" required error={errors.brand}>
              <Input
                id="product-brand"
                value={values.brand}
                onChange={(event) => setField('brand', event.target.value)}
                placeholder="Everstone Ceramics"
              />
            </Field>
            <Field label="Category" htmlFor="product-category" required error={errors.categoryId}>
              <NativeSelect
                id="product-category"
                value={values.categoryId}
                onChange={(event) => setField('categoryId', event.target.value)}
              >
                <option value="">Select category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Product type" htmlFor="product-type" required error={errors.productType}>
              <NativeSelect
                id="product-type"
                value={values.productType}
                onChange={(event) => {
                  const nextType = event.target.value as ProductType
                  setField('productType', nextType)
                  if (nextType === 'tile') setField('unit', 'box')
                  if (nextType !== 'tile' && values.unit === 'box') setField('unit', 'piece')
                  if (nextType === 'tile' && values.hsnCode === '') setField('hsnCode', '6907')
                  if (nextType === 'sanitaryware' && values.hsnCode === '') setField('hsnCode', '6910')
                }}
              >
                {PRODUCT_TYPE_OPTIONS.map((type) => (
                  <option key={type} value={type}>
                    {PRODUCT_TYPE_LABELS[type]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Selling unit" htmlFor="product-unit" required error={errors.unit}>
              <NativeSelect
                id="product-unit"
                value={values.unit}
                onChange={(event) => setField('unit', event.target.value as ProductUnit)}
              >
                {PRODUCT_UNIT_OPTIONS.map((unit) => (
                  <option key={unit} value={unit}>
                    {PRODUCT_UNIT_LABELS[unit]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Status" htmlFor="product-status" required error={errors.status}>
              <NativeSelect
                id="product-status"
                value={values.status}
                onChange={(event) =>
                  setField('status', event.target.value as ProductFormValues['status'])
                }
              >
                {PRODUCT_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {PRODUCT_STATUS_LABELS[status]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Product image" htmlFor="product-image" error={errors.imageUrl} className="lg:col-span-2">
              <NativeSelect
                id="product-image"
                value={values.imageUrl}
                onChange={(event) => setField('imageUrl', event.target.value)}
              >
                {PRODUCT_IMAGE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <div className="flex items-center gap-3 lg:col-span-1">
              <Image
                src={values.imageUrl || getDefaultProductImage(values.productType)}
                alt="Selected product image preview"
                width={64}
                height={64}
                className="size-16 rounded-lg border border-border bg-muted object-cover"
              />
              <p className="text-xs leading-relaxed text-muted-foreground">
                Chosen from the showroom image library. File upload arrives with the backend.
              </p>
            </div>
            <Field label="Description" htmlFor="product-description" error={errors.description} className="sm:col-span-2 lg:col-span-3">
              <Textarea
                id="product-description"
                rows={3}
                value={values.description}
                onChange={(event) => setField('description', event.target.value)}
                placeholder="Usage, finish and selling points shown to the counter team."
              />
            </Field>
          </div>
        </FormSection>

        <FormSection title="Pricing, GST & stock levels" description="Rates are per selling unit. Reorder level is in stock base units (PCS for tiles).">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Purchase price (₹)" htmlFor="product-purchase-price" required error={errors.purchasePrice}>
              <Input
                id="product-purchase-price"
                type="number"
                min={0}
                step="0.01"
                value={values.purchasePrice}
                onChange={(event) => setField('purchasePrice', Number(event.target.value))}
              />
            </Field>
            <Field label="Selling price (₹)" htmlFor="product-selling-price" required error={errors.sellingPrice}>
              <Input
                id="product-selling-price"
                type="number"
                min={0}
                step="0.01"
                value={values.sellingPrice}
                onChange={(event) => setField('sellingPrice', Number(event.target.value))}
              />
            </Field>
            <Field label="MRP (₹)" htmlFor="product-mrp" error={errors.mrp}>
              <Input
                id="product-mrp"
                type="number"
                min={0}
                step="0.01"
                value={values.mrp}
                onChange={(event) => setField('mrp', Number(event.target.value))}
              />
            </Field>
            <Field label="GST rate (%)" htmlFor="product-gst" required error={errors.gstRate}>
              <NativeSelect
                id="product-gst"
                value={String(values.gstRate)}
                onChange={(event) => setField('gstRate', Number(event.target.value))}
              >
                {GST_RATE_OPTIONS.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}%
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="HSN code" htmlFor="product-hsn" required error={errors.hsnCode}>
              <Input
                id="product-hsn"
                value={values.hsnCode}
                onChange={(event) => setField('hsnCode', event.target.value)}
                placeholder="6907"
              />
            </Field>
            <Field
              label={isTile ? 'Reorder level (PCS)' : `Reorder level (${PRODUCT_UNIT_LABELS[values.unit]})`}
              htmlFor="product-reorder"
              error={errors.reorderLevel}
              hint="Low-stock alerts trigger at or below this stock level."
            >
              <Input
                id="product-reorder"
                type="number"
                min={0}
                step="1"
                value={values.reorderLevel}
                onChange={(event) => setField('reorderLevel', Number(event.target.value))}
              />
            </Field>
          </div>
        </FormSection>

        {isTile ? (
          <FormSection
            title="Tile specifications"
            description="Unit conversion always comes from these per-product values — boxes, pieces, sqft and sqm stay consistent everywhere."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Design" htmlFor="tile-design" required error={errors['tileSpec.design']}>
                <Input
                  id="tile-design"
                  value={values.tileSpec.design}
                  onChange={(event) => setTileSpec({ design: event.target.value })}
                  placeholder="Statuario Marble Gloss"
                />
              </Field>
              <Field label="Size label" htmlFor="tile-size" required error={errors['tileSpec.sizeLabel']}>
                <Input
                  id="tile-size"
                  value={values.tileSpec.sizeLabel}
                  onChange={(event) => setTileSpec({ sizeLabel: event.target.value })}
                  placeholder="600 x 600 mm"
                />
              </Field>
              <Field label="Length (mm)" htmlFor="tile-length" required error={errors['tileSpec.lengthMm']}>
                <Input
                  id="tile-length"
                  type="number"
                  min={1}
                  value={values.tileSpec.lengthMm}
                  onChange={(event) => setTileSpec({ lengthMm: Number(event.target.value) })}
                />
              </Field>
              <Field label="Width (mm)" htmlFor="tile-width" required error={errors['tileSpec.widthMm']}>
                <Input
                  id="tile-width"
                  type="number"
                  min={1}
                  value={values.tileSpec.widthMm}
                  onChange={(event) => setTileSpec({ widthMm: Number(event.target.value) })}
                />
              </Field>
              <Field label="Thickness (mm)" htmlFor="tile-thickness" required error={errors['tileSpec.thicknessMm']}>
                <Input
                  id="tile-thickness"
                  type="number"
                  min={1}
                  step="0.1"
                  value={values.tileSpec.thicknessMm}
                  onChange={(event) => setTileSpec({ thicknessMm: Number(event.target.value) })}
                />
              </Field>
              <Field label="Finish" htmlFor="tile-finish" required error={errors['tileSpec.finish']}>
                <NativeSelect
                  id="tile-finish"
                  value={values.tileSpec.finish}
                  onChange={(event) => setTileSpec({ finish: event.target.value })}
                >
                  {TILE_FINISH_OPTIONS.map((finish) => (
                    <option key={finish} value={finish}>
                      {finish}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Colour" htmlFor="tile-colour" required error={errors['tileSpec.colour']}>
                <NativeSelect
                  id="tile-colour"
                  value={values.tileSpec.colour}
                  onChange={(event) => setTileSpec({ colour: event.target.value })}
                >
                  {TILE_COLOUR_OPTIONS.map((colour) => (
                    <option key={colour} value={colour}>
                      {colour}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Collection" htmlFor="tile-collection" required error={errors['tileSpec.collection']}>
                <Input
                  id="tile-collection"
                  value={values.tileSpec.collection}
                  onChange={(event) => setTileSpec({ collection: event.target.value })}
                  placeholder="Statuario"
                />
              </Field>
              <Field label="Pieces per box" htmlFor="tile-ppb" required error={errors['tileSpec.piecesPerBox']}>
                <Input
                  id="tile-ppb"
                  type="number"
                  min={1}
                  step="1"
                  value={values.tileSpec.piecesPerBox}
                  onChange={(event) => setTileSpec({ piecesPerBox: Number(event.target.value) })}
                />
              </Field>
              <Field label="Sqft per box" htmlFor="tile-sqft" required error={errors['tileSpec.sqftPerBox']}>
                <Input
                  id="tile-sqft"
                  type="number"
                  min={0}
                  step="0.01"
                  value={values.tileSpec.sqftPerBox}
                  onChange={(event) => setTileSpec({ sqftPerBox: Number(event.target.value) })}
                />
              </Field>
              <Field label="Sqm per box" htmlFor="tile-sqm" required error={errors['tileSpec.sqmPerBox']}>
                <Input
                  id="tile-sqm"
                  type="number"
                  min={0}
                  step="0.01"
                  value={values.tileSpec.sqmPerBox}
                  onChange={(event) => setTileSpec({ sqmPerBox: Number(event.target.value) })}
                />
              </Field>
            </div>
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-muted/40 p-3 sm:grid-cols-2">
              <label className="flex items-center gap-2 text-sm text-foreground">
                <Checkbox
                  checked={values.tileSpec.shadeApplicable}
                  onCheckedChange={(checked) => setTileSpec({ shadeApplicable: Boolean(checked) })}
                />
                Shade tracking applicable
              </label>
              <label className="flex items-center gap-2 text-sm text-foreground">
                <Checkbox
                  checked={values.tileSpec.caliberApplicable}
                  onCheckedChange={(checked) => setTileSpec({ caliberApplicable: Boolean(checked) })}
                />
                Caliber tracking applicable
              </label>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              1 BOX = {formatNumber(values.tileSpec.piecesPerBox)} PCS ={' '}
              {formatNumber(values.tileSpec.sqftPerBox)} SQFT ={' '}
              {formatNumber(values.tileSpec.sqmPerBox)} SQM · 1 PCS ={' '}
              {tilePreview.sqftPerPiece.toFixed(2)} SQFT ({tilePreview.sqmPerPiece.toFixed(3)} SQM)
            </p>
          </FormSection>
        ) : null}

        {hasSanitarySpec ? (
          <FormSection
            title={values.productType === 'bath-fitting' ? 'Bath fitting specifications' : 'Sanitaryware specifications'}
            description="Model, finish, warranty and serial tracking details for sanitaryware and fittings."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Product type" htmlFor="san-type" required error={errors['sanitarywareSpec.productType']}>
                <NativeSelect
                  id="san-type"
                  value={values.sanitarywareSpec.productType}
                  onChange={(event) =>
                    setSanitarySpec({
                      productType: event.target.value as ProductFormValues['sanitarywareSpec']['productType'],
                    })
                  }
                >
                  {SANITARYWARE_PRODUCT_TYPE_OPTIONS.map((type) => (
                    <option key={type} value={type}>
                      {SANITARYWARE_PRODUCT_TYPE_LABELS[type]}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Model number" htmlFor="san-model" required error={errors['sanitarywareSpec.modelNumber']}>
                <Input
                  id="san-model"
                  value={values.sanitarywareSpec.modelNumber}
                  onChange={(event) => setSanitarySpec({ modelNumber: event.target.value })}
                  placeholder="AL-WB-580"
                />
              </Field>
              <Field label="Size" htmlFor="san-size" required error={errors['sanitarywareSpec.size']}>
                <Input
                  id="san-size"
                  value={values.sanitarywareSpec.size}
                  onChange={(event) => setSanitarySpec({ size: event.target.value })}
                  placeholder="580 x 460 mm"
                />
              </Field>
              <Field label="Colour" htmlFor="san-colour" required error={errors['sanitarywareSpec.colour']}>
                <Input
                  id="san-colour"
                  value={values.sanitarywareSpec.colour}
                  onChange={(event) => setSanitarySpec({ colour: event.target.value })}
                />
              </Field>
              <Field label="Finish" htmlFor="san-finish" required error={errors['sanitarywareSpec.finish']}>
                <NativeSelect
                  id="san-finish"
                  value={values.sanitarywareSpec.finish}
                  onChange={(event) => setSanitarySpec({ finish: event.target.value })}
                >
                  {SANITARY_FINISH_OPTIONS.map((finish) => (
                    <option key={finish} value={finish}>
                      {finish}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Material" htmlFor="san-material" required error={errors['sanitarywareSpec.material']}>
                <NativeSelect
                  id="san-material"
                  value={values.sanitarywareSpec.material}
                  onChange={(event) => setSanitarySpec({ material: event.target.value })}
                >
                  {SANITARY_MATERIAL_OPTIONS.map((material) => (
                    <option key={material} value={material}>
                      {material}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Warranty (months)" htmlFor="san-warranty" required error={errors['sanitarywareSpec.warrantyMonths']}>
                <NativeSelect
                  id="san-warranty"
                  value={String(values.sanitarywareSpec.warrantyMonths)}
                  onChange={(event) => setSanitarySpec({ warrantyMonths: Number(event.target.value) })}
                >
                  {SANITARYWARE_WARRANTY_OPTIONS.map((months) => (
                    <option key={months} value={months}>
                      {months} months
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <div className="flex items-center gap-2 pt-6">
                <Checkbox
                  id="san-serial"
                  checked={values.sanitarywareSpec.serialTracked}
                  onCheckedChange={(checked) => setSanitarySpec({ serialTracked: Boolean(checked) })}
                />
                <label htmlFor="san-serial" className="text-sm text-foreground">
                  Serial number tracking required
                </label>
              </div>
            </div>
          </FormSection>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link
            href={productId ? `/products/${productId}` : '/products'}
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            Cancel
          </Link>
          <Button type="submit" disabled={isSaving}>
            <SaveIcon aria-hidden="true" />
            {isSaving ? 'Saving…' : existing ? 'Save changes' : 'Create product'}
          </Button>
        </div>
      </form>
    </PageContainer>
  )
}
