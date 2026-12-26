'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  CheckCircle2Icon,
  EyeIcon,
  FolderKanbanIcon,
  PencilIcon,
  PlusIcon,
  RulerIcon,
  Trash2Icon,
  WalletIcon,
} from 'lucide-react'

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
import { cn, formatCurrency, formatDate, formatNumber } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import { projectService } from '../services/project.service'
import {
  PROJECT_STATUS_LABELS,
  PROJECT_TYPE_LABELS,
  type ProjectStatus,
  type ProjectType,
} from '../types/project.types'
import {
  buildProjectRows,
  PROJECT_STATUS_TONES,
  type ProjectRow,
} from '../utils/project-views'

export function ProjectListPage() {
  const router = useRouter()
  const projects = useMockDb((state) => state.projects)
  const products = useMockDb((state) => state.products)
  const customers = useMockDb((state) => state.customers)

  const [deleteTarget, setDeleteTarget] = useState<ProjectRow | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const rows = useMemo(
    () =>
      buildProjectRows(projects, products, customers).sort((a, b) =>
        b.project.startDate.localeCompare(a.project.startDate),
      ),
    [projects, products, customers],
  )

  const filters = useMemo<ListFilterConfig<ProjectRow>[]>(
    () => [
      { key: 'status', getValue: (row) => row.project.status },
      { key: 'type', getValue: (row) => row.project.projectType },
    ],
    [],
  )

  const list = useListController<ProjectRow>({
    items: rows,
    getSearchText: (row) =>
      `${row.project.name} ${row.project.projectNumber} ${row.customerName} ${row.project.location}`,
    filters,
    getSortValue: (row, sortId) => {
      switch (sortId) {
        case 'name':
          return row.project.name
        case 'customer':
          return row.customerName
        case 'start':
          return row.project.startDate
        case 'boxes':
          return row.totalBoxes
        case 'cost':
          return row.estimatedCost
        default:
          return null
      }
    },
    initialSort: { id: 'start', direction: 'desc' },
  })

  const stats = useMemo(
    () => ({
      total: rows.length,
      active: rows.filter((row) => ['planning', 'in-progress', 'on-hold'].includes(row.project.status)).length,
      completed: rows.filter((row) => row.project.status === 'completed').length,
      value: rows.reduce((sum, row) => sum + row.estimatedCost, 0),
    }),
    [rows],
  )

  async function confirmDelete() {
    if (!deleteTarget) return
    setIsDeleting(true)
    setActionError(null)
    try {
      await projectService.remove(deleteTarget.project.id)
      setDeleteTarget(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to delete project.')
      setDeleteTarget(null)
    } finally {
      setIsDeleting(false)
    }
  }

  const columns: DataTableColumn<ProjectRow>[] = [
    {
      id: 'name',
      label: 'Project',
      header: 'Project',
      sortable: true,
      cell: (row) => (
        <div className="flex flex-col">
          <Link
            href={`/projects/${row.project.id}`}
            className="font-medium text-foreground outline-none hover:text-primary focus-visible:underline"
          >
            {row.project.name}
          </Link>
          <span className="text-xs text-muted-foreground">
            {row.project.projectNumber} · {PROJECT_TYPE_LABELS[row.project.projectType]}
          </span>
        </div>
      ),
    },
    {
      id: 'customer',
      label: 'Customer',
      header: 'Customer',
      sortable: true,
      cell: (row) => (
        <div className="flex flex-col">
          <span>{row.customerName}</span>
          <span className="max-w-48 truncate text-xs text-muted-foreground">{row.project.location}</span>
        </div>
      ),
    },
    {
      id: 'start',
      label: 'Start date',
      header: 'Start date',
      sortable: true,
      cell: (row) => (
        <div className="flex flex-col whitespace-nowrap">
          <span>{formatDate(row.project.startDate)}</span>
          <span className="text-xs text-muted-foreground">
            Target {formatDate(row.project.expectedCompletion)}
          </span>
        </div>
      ),
    },
    {
      id: 'rooms',
      label: 'Rooms',
      header: 'Areas',
      cell: (row) => `${formatNumber(row.roomCount)} area(s)`,
    },
    {
      id: 'boxes',
      label: 'Required boxes',
      header: 'Required boxes',
      sortable: true,
      className: 'text-right tabular-nums',
      headerClassName: 'text-right',
      cell: (row) => formatNumber(row.totalBoxes),
    },
    {
      id: 'cost',
      label: 'Estimated cost',
      header: 'Estimated cost',
      sortable: true,
      className: 'text-right font-medium tabular-nums',
      headerClassName: 'text-right',
      cell: (row) => formatCurrency(row.estimatedCost, { fractionDigits: 0 }),
    },
    {
      id: 'status',
      label: 'Status',
      header: 'Status',
      cell: (row) => (
        <StatusBadge tone={PROJECT_STATUS_TONES[row.project.status]}>
          {PROJECT_STATUS_LABELS[row.project.status]}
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
            label={`Actions for ${row.project.name}`}
            actions={[
              { id: 'view', label: 'View project', icon: EyeIcon, onSelect: () => router.push(`/projects/${row.project.id}`) },
              ...(row.project.status !== 'completed'
                ? [{ id: 'edit', label: 'Edit project', icon: PencilIcon, onSelect: () => router.push(`/projects/${row.project.id}/edit`) }]
                : []),
              {
                id: 'delete',
                label: 'Delete project',
                icon: Trash2Icon,
                variant: 'destructive' as const,
                separatorBefore: true,
                onSelect: () => setDeleteTarget(row),
              },
            ]}
          />
        </div>
      ),
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="Projects & Room Estimator"
        description="Site-wise tile projects with a room-wise estimator: area, wastage, required boxes rounded up per tile configuration, and estimated cost."
        actions={
          <Link href="/projects/new" className={cn(buttonVariants())}>
            <PlusIcon aria-hidden="true" />
            New project
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total projects" value={formatNumber(stats.total)} icon={<FolderKanbanIcon />} tone="primary" />
        <StatCard label="Active projects" value={formatNumber(stats.active)} hint="Planning, in progress or on hold" icon={<RulerIcon />} tone="warning" />
        <StatCard label="Completed" value={formatNumber(stats.completed)} icon={<CheckCircle2Icon />} tone="success" />
        <StatCard label="Estimated material value" value={formatCurrency(stats.value, { fractionDigits: 0 })} hint="Tile boxes × selling price, excl. GST" icon={<WalletIcon />} tone="primary" />
      </div>

      {actionError ? <InlineAlert tone="error">{actionError}</InlineAlert> : null}

      <div className="flex flex-col gap-4">
        <ListToolbar
          searchValue={list.query}
          onSearchChange={list.setQuery}
          searchLabel="Search projects"
          searchPlaceholder="Search project name, number, customer or location…"
          showReset={list.hasActiveFilters}
          onReset={list.resetFilters}
          filters={
            <>
              <NativeSelect
                aria-label="Filter by status"
                className="sm:w-40"
                value={list.filterValues.status}
                onChange={(event) => list.setFilter('status', event.target.value)}
              >
                <option value="">All statuses</option>
                {(Object.keys(PROJECT_STATUS_LABELS) as ProjectStatus[]).map((status) => (
                  <option key={status} value={status}>
                    {PROJECT_STATUS_LABELS[status]}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                aria-label="Filter by project type"
                className="sm:w-40"
                value={list.filterValues.type}
                onChange={(event) => list.setFilter('type', event.target.value)}
              >
                <option value="">All project types</option>
                {(Object.keys(PROJECT_TYPE_LABELS) as ProjectType[]).map((type) => (
                  <option key={type} value={type}>
                    {PROJECT_TYPE_LABELS[type]}
                  </option>
                ))}
              </NativeSelect>
            </>
          }
        />

        <DataTable
          caption="Projects with customer, dates, room count, required boxes, estimated cost and status"
          columns={columns}
          data={list.pageItems}
          getRowId={(row) => row.project.id}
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

      <ConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title="Delete project?"
        description={
          deleteTarget
            ? `${deleteTarget.project.name} and its ${deleteTarget.roomCount} room estimate(s) will be removed from the mock data.`
            : undefined
        }
        confirmLabel="Delete project"
        variant="destructive"
        isConfirming={isDeleting}
        onConfirm={confirmDelete}
      />
    </PageContainer>
  )
}
