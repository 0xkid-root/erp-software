'use client'

import { useState } from 'react'

import { InlineAlert } from '@/common/components/data'
import { Field } from '@/common/components/forms'
import { Button } from '@/common/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/common/components/ui/dialog'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { Textarea } from '@/common/components/ui/textarea'
import { useZodForm } from '@/common/hooks/use-zod-form'

import {
  categoryFormSchema,
  type CategoryFormValues,
} from '../schemas/category.schemas'
import { categoryService } from '../services/category.service'
import type { Category } from '../types/category.types'
import {
  CATEGORY_GROUP_LABELS,
} from '../utils/category-views'

const GROUP_OPTIONS = ['tiles', 'sanitaryware', 'fittings', 'adhesives'] as const

export interface CategoryFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  category: Category | null
  categories: readonly Category[]
}

export function CategoryFormDialog({
  open,
  onOpenChange,
  category,
  categories,
}: CategoryFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{category ? 'Edit category' : 'New category'}</DialogTitle>
          <DialogDescription>
            Categories power product filters, catalogue grouping and reports. Parent categories can
            hold child categories.
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <CategoryForm
            category={category}
            categories={categories}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function CategoryForm({
  category,
  categories,
  onDone,
}: {
  category: Category | null
  categories: readonly Category[]
  onDone: () => void
}) {
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const form = useZodForm<CategoryFormValues>(
    {
      name: category?.name ?? '',
      group: category?.group ?? 'tiles',
      parentId: category?.parentId ?? '',
      description: category?.description ?? '',
      status: category?.status ?? 'active',
    },
    categoryFormSchema,
  )
  const { values, setField, errors } = form

  const parentOptions = categories.filter(
    (item) => item.parentId === null && item.id !== category?.id,
  )

  const submit = form.handleSubmit(async (data) => {
    setSubmitError(null)
    setIsSaving(true)
    try {
      const input = {
        name: data.name,
        group: data.group,
        parentId: data.parentId || null,
        description: data.description,
        status: data.status,
      }
      if (category) {
        await categoryService.update(category.id, input)
      } else {
        await categoryService.create(input)
      }
      onDone()
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to save category.')
    } finally {
      setIsSaving(false)
    }
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {submitError ? <InlineAlert tone="error">{submitError}</InlineAlert> : null}
      <Field label="Category name" htmlFor="category-name" required error={errors.name}>
        <Input
          id="category-name"
          value={values.name}
          onChange={(event) => setField('name', event.target.value)}
          placeholder="e.g. Vitrified Tiles"
        />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Group" htmlFor="category-group" required error={errors.group}>
          <NativeSelect
            id="category-group"
            value={values.group}
            onChange={(event) =>
              setField('group', event.target.value as CategoryFormValues['group'])
            }
          >
            {GROUP_OPTIONS.map((group) => (
              <option key={group} value={group}>
                {CATEGORY_GROUP_LABELS[group]}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Parent category" htmlFor="category-parent" error={errors.parentId}>
          <NativeSelect
            id="category-parent"
            value={values.parentId}
            onChange={(event) => setField('parentId', event.target.value)}
          >
            <option value="">None (top-level)</option>
            {parentOptions.map((parent) => (
              <option key={parent.id} value={parent.id}>
                {parent.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <Field label="Description" htmlFor="category-description" error={errors.description}>
        <Textarea
          id="category-description"
          rows={2}
          value={values.description}
          onChange={(event) => setField('description', event.target.value)}
          placeholder="What belongs in this category"
        />
      </Field>
      <Field label="Status" htmlFor="category-status" required error={errors.status}>
        <NativeSelect
          id="category-status"
          value={values.status}
          onChange={(event) =>
            setField('status', event.target.value as CategoryFormValues['status'])
          }
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </NativeSelect>
      </Field>
      <DialogFooter className="-mx-4 -mb-4">
        <Button type="button" variant="outline" onClick={onDone} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? 'Saving…' : category ? 'Save category' : 'Create category'}
        </Button>
      </DialogFooter>
    </form>
  )
}
