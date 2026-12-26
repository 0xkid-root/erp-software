'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Building2Icon, EyeIcon, MapPinIcon, PencilIcon, PlusIcon, WarehouseIcon } from 'lucide-react'

import {
  ActionMenu,
  ListToolbar,
  StatCard,
  StatusBadge,
} from '@/common/components/data'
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
import { cn, formatCurrency, formatNumber } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import type { WarehouseView } from '../utils/warehouse-views'
import { buildWarehouseViews } from '../utils/warehouse-views'

export function WarehouseListPage() {
  const router = useRouter()
  const warehouses = useMockDb((state) => state.warehouses)
  const lots = useMockDb((state) => state.inventoryLots)
  const products = useMockDb((state) => state.products)

  const views = useMemo(
    () => buildWarehouseViews(warehouses, lots, products),
    [warehouses, lots, products],
  )

  const filters = useMemo<ListFilterConfig<WarehouseView>[]>(
    () => [{ key: 'status', getValue: (row) => row.status }],
    [],
  )

  const list = useListController<WarehouseView>({
    items: views,
    getSearchText: (row) =>
      `${row.name} ${row.code} ${row.city} ${row.state} ${row.contactPerson} ${row.mobile}`,
    filters,
    getSortValue: (row, sortId) => {
      switch (sortId) {
        case 'name':
          return row.name
        case 'city':
          return row.city
        case 'stock':
          return row.stockValue
        default:
          return null
      }
    },
    initialSort: { id: 'name', direction: 'asc' },
  })

  const stats = useMemo(() => {
    const active = views.filter((row) => row.status === 'active')
    return {
      total: views.length,
      active: active.length,
      primary: views.find((row) => row.isPrimary)?.name ?? '—',
      stockValue: views.reduce((sum, row) => sum + row.stockValue, 0),
    }
  }, [views])

  const columns: DataTableColumn<WarehouseView>[] = [
    {
      id: 'name',
      label: 'Warehouse',
      header: 'Warehouse',
      sortable: true,
      cell: (row) => (
        <div className="flex flex-col">
          <Link
            href={`/warehouses/${row.id}`}
            className="font-medium text-foreground outline-none hover:text-primary focus-visible:underline"
          >
            {row.name}
          </Link>
          <span className="text-xs text-muted-foreground">
            {row.code}
            {row.isPrimary ? ' · Primary warehouse' : ''}
          </span>
        </div>
      ),
    },
    {
      id: 'city',
      label: 'Location',
      header: 'Location',
      sortable: true,
      cell: (row) => (
        <div className="flex flex-col">
          <span>
            {row.city}, {row.state}
          </span>
          <span className="max-w-56 truncate text-xs text-muted-foreground">{row.address}</span>
        </div>
      ),
    },
    {
      id: 'contact',
      label: 'Contact',
      header: 'Contact person',
      cell: (row) => (
        <div className="flex flex-col">
          <span>{row.contactPerson}</span>
          <span className="text-xs text-muted-foreground">{row.mobile}</span>
        </div>
      ),
    },
    {
      id: 'stock',
      label: 'Stock summary',
      header: 'Stock summary',
      sortable: true,
      cell: (row) => (
        <div className="flex flex-col text-xs">
          <span className="text-foreground">
            {formatNumber(row.productCount)} products · {formatNumber(row.lotCount)} lots
          </span>
          <span className="text-muted-foreground">
            {formatCurrency(row.stockValue, { fractionDigits: 0 })} at cost
          </span>
        </div>
      ),
    },
    {
      id: 'status',
      label: 'Status',
      header: 'Status',
      cell: (row) => (
        <StatusBadge tone={row.status === 'active' ? 'success' : 'neutral'}>
          {row.status === 'active' ? 'Active' : 'Inactive'}
        </StatusBadge>
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      header: <span className="sr-only">Actions</span>,
      className: 'w-10 text-right',
      headerClassName: 'w-10',
      cell: (row) => (
        <div className="flex justify-end">
          <ActionMenu
            label={`Actions for ${row.name}`}
            actions={[
              { id: 'view', label: 'View warehouse', icon: EyeIcon, onSelect: () => router.push(`/warehouses/${row.id}`) },
              { id: 'edit', label: 'Edit warehouse', icon: PencilIcon, onSelect: () => router.push(`/warehouses/${row.id}/edit`) },
            ]}
          />
        </div>
      ),
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="Warehouses"
        description="Godowns, branches and showrooms that hold stock, with contact details and live stock summaries."
        actions={
          <>
            <Link href="/stock-transfers" className={cn(buttonVariants({ variant: 'outline' }))}>
              Stock transfers
            </Link>
            <Link href="/warehouses/new" className={cn(buttonVariants())}>
              <PlusIcon aria-hidden="true" />
              Add warehouse
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total warehouses" value={formatNumber(stats.total)} icon={<WarehouseIcon />} tone="primary" />
        <StatCard label="Active warehouses" value={formatNumber(stats.active)} icon={<Building2Icon />} tone="success" />
        <StatCard label="Primary warehouse" value={<span className="text-base">{stats.primary}</span>} hint="Receives confirmed purchases" icon={<MapPinIcon />} tone="default" />
        <StatCard label="Stock value at cost" value={formatCurrency(stats.stockValue, { fractionDigits: 0 })} icon={<WarehouseIcon />} tone="primary" />
      </div>

      <div className="flex flex-col gap-4">
        <ListToolbar
          searchValue={list.query}
          onSearchChange={list.setQuery}
          searchLabel="Search warehouses"
          searchPlaceholder="Search warehouse name, code, city or contact…"
          showReset={list.hasActiveFilters}
          onReset={list.resetFilters}
          filters={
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
          }
        />

        <DataTable
          caption="Warehouses with location, contact person, stock summary and status"
          columns={columns}
          data={list.pageItems}
          getRowId={(row) => row.id}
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
    </PageContainer>
  )
}
