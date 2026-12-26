'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowLeftIcon, FolderTreeIcon, LayersIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'

import {
  ActionMenu,
  InlineAlert,
  ListToolbar,
  StatCard,
  StatusBadge,
} from '@/common/components/data'
import { ConfirmationDialog } from '@/common/components/feedback'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import {
  DataTable,
  TablePagination,
  type DataTableColumn,
} from '@/common/components/tables'
import { buttonVariants } from '@/common/components/ui/button'
import { NativeSelect } from '@/common/components/ui/native-select'
import {
  useListController,
  type ListFilterConfig,
} from '@/common/hooks/use-list-controller'
import { cn, formatNumber } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import { CategoryFormDialog } from '../components/category-form-dialog'
import { categoryService } from '../services/category.service'
import {
  buildCategoryViews,
  CATEGORY_GROUP_LABELS,
  type CategoryView,
} from '../utils/category-views'

export function CategoryListPage() {
  const categories = useMockDb((state) => state.categories)
  const products = useMockDb((state) => state.products)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<CategoryView | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CategoryView | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const views = useMemo(() => buildCategoryViews(categories, products), [categories, products])

  const filters = useMemo<ListFilterConfig<CategoryView>[]>(
    () => [
      { key: 'group', getValue: (category) => category.group },
      { key: 'status', getValue: (category) => category.status },
      { key: 'level', getValue: (category) => (category.parentId ? 'child' : 'parent') },
    ],
    [],
  )

  const list = useListController<CategoryView>({
    items: views,
    getSearchText: (category) => `${category.name} ${category.description} ${category.group}`,
    filters,
    getSortValue: (category, sortId) => {
      switch (sortId) {
        case 'name':
          return category.name
        case 'group':
          return CATEGORY_GROUP_LABELS[category.group]
        case 'products':
          return category.productCount
        default:
          return null
      }
    },
    initialSort: { id: 'name', direction: 'asc' },
  })

  const stats = useMemo(
    () => ({
      total: views.length,
      parents: views.filter((category) => category.parentId === null).length,
      children: views.filter((category) => category.parentId !== null).length,
      active: views.filter((category) => category.status === 'active').length,
    }),
    [views],
  )

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(category: CategoryView) {
    setEditing(category)
    setFormOpen(true)
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setIsDeleting(true)
    setActionError(null)
    try {
      await categoryService.remove(deleteTarget.id)
      setDeleteTarget(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to delete category.')
      setDeleteTarget(null)
    } finally {
      setIsDeleting(false)
    }
  }

  const columns: DataTableColumn<CategoryView>[] = [
    {
      id: 'name',
      label: 'Category',
      header: 'Category',
      sortable: true,
      cell: (category) => (
        <div className="flex flex-col">
          <span className="font-medium text-foreground">{category.name}</span>
          <span className="text-xs text-muted-foreground">
            {category.parentName ? `Under ${category.parentName}` : 'Top-level category'}
          </span>
        </div>
      ),
    },
    {
      id: 'group',
      label: 'Group',
      header: 'Group',
      sortable: true,
      cell: (category) => CATEGORY_GROUP_LABELS[category.group],
    },
    {
      id: 'products',
      label: 'Products',
      header: 'Products',
      sortable: true,
      className: 'tabular-nums',
      cell: (category) => formatNumber(category.productCount),
    },
    {
      id: 'children',
      label: 'Children',
      header: 'Children',
      className: 'tabular-nums',
      cell: (category) => (category.parentId === null ? formatNumber(category.childCount) : '—'),
    },
    {
      id: 'status',
      label: 'Status',
      header: 'Status',
      cell: (category) => (
        <StatusBadge tone={category.status === 'active' ? 'success' : 'neutral'}>
          {category.status === 'active' ? 'Active' : 'Inactive'}
        </StatusBadge>
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      header: <span className="sr-only">Actions</span>,
      className: 'w-10 text-right',
      headerClassName: 'w-10',
      cell: (category) => (
        <div className="flex justify-end">
          <ActionMenu
            label={`Actions for ${category.name}`}
            actions={[
              {
                id: 'edit',
                label: 'Edit category',
                icon: PencilIcon,
                onSelect: () => openEdit(category),
              },
              {
                id: 'delete',
                label: 'Delete category',
                icon: Trash2Icon,
                variant: 'destructive',
                separatorBefore: true,
                onSelect: () => setDeleteTarget(category),
              },
            ]}
          />
        </div>
      ),
    },
  ]

  return (
    <PageContainer>
      <div className="flex flex-col gap-3">
        <Link
          href="/products"
          className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
          Products
        </Link>
        <PageHeader
          title="Product categories"
          description="Organise tiles, sanitaryware, fittings and consumables into parent and child categories."
          actions={
            <button type="button" className={cn(buttonVariants())} onClick={openCreate}>
              <PlusIcon aria-hidden="true" />
              New category
            </button>
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total categories" value={formatNumber(stats.total)} icon={<LayersIcon />} tone="primary" />
        <StatCard label="Parent categories" value={formatNumber(stats.parents)} icon={<FolderTreeIcon />} tone="primary" />
        <StatCard label="Sub-categories" value={formatNumber(stats.children)} icon={<FolderTreeIcon />} tone="success" />
        <StatCard label="Active categories" value={formatNumber(stats.active)} icon={<LayersIcon />} tone="success" />
      </div>

      {actionError ? <InlineAlert tone="error">{actionError}</InlineAlert> : null}

      <div className="flex flex-col gap-4">
        <ListToolbar
          searchValue={list.query}
          onSearchChange={list.setQuery}
          searchLabel="Search categories"
          searchPlaceholder="Search categories…"
          showReset={list.hasActiveFilters}
          onReset={list.resetFilters}
          filters={
            <>
              <NativeSelect
                aria-label="Filter by group"
                className="sm:w-48"
                value={list.filterValues.group}
                onChange={(event) => list.setFilter('group', event.target.value)}
              >
                <option value="">All groups</option>
                {Object.entries(CATEGORY_GROUP_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                aria-label="Filter by level"
                className="sm:w-40"
                value={list.filterValues.level}
                onChange={(event) => list.setFilter('level', event.target.value)}
              >
                <option value="">All levels</option>
                <option value="parent">Parent</option>
                <option value="child">Sub-category</option>
              </NativeSelect>
              <NativeSelect
                aria-label="Filter by status"
                className="sm:w-36"
                value={list.filterValues.status}
                onChange={(event) => list.setFilter('status', event.target.value)}
              >
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </NativeSelect>
            </>
          }
        />

        <DataTable
          caption="Product categories with parent, group, product count and status"
          columns={columns}
          data={list.pageItems}
          getRowId={(category) => category.id}
          sort={list.sort}
          onSortChange={list.toggleSort}
        />

        <TablePagination
          page={list.page}
          pageSize={list.pageSize}
          totalItems={list.totalItems}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </div>

      <CategoryFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditing(null)
        }}
        category={editing}
        categories={categories}
      />

      <ConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title="Delete category?"
        description={
          deleteTarget
            ? `${deleteTarget.name} will be removed. Categories with child categories or linked products cannot be deleted.`
            : undefined
        }
        confirmLabel="Delete category"
        variant="destructive"
        isConfirming={isDeleting}
        onConfirm={confirmDelete}
      />
    </PageContainer>
  )
}
