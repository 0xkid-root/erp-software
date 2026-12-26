'use client'

import * as React from 'react'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronsUpDownIcon,
  Columns3Icon,
  InboxIcon,
} from 'lucide-react'

import { EmptyState } from '@/common/components/feedback/empty-state'
import { Button } from '@/common/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/common/components/ui/dropdown-menu'
import { Skeleton } from '@/common/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/common/components/ui/table'
import type { SortDirection } from '@/common/types'
import { cn } from '@/common/utils/cn'

export interface DataTableColumn<TData> {
  id: string
  /** Plain-text name used in the column visibility menu. */
  label: string
  header: React.ReactNode
  cell: (row: TData) => React.ReactNode
  className?: string
  headerClassName?: string
  /** Enables a sort toggle in the header when `onSortChange` is provided. */
  sortable?: boolean
}

export interface DataTableSortState {
  id: string
  direction: SortDirection
}

export interface DataTableProps<TData> {
  /** Accessible description of the table, rendered as a visually hidden caption. */
  caption: string
  columns: readonly DataTableColumn<TData>[]
  data: readonly TData[]
  getRowId: (row: TData) => string
  isLoading?: boolean
  loadingRowCount?: number
  emptyState?: React.ReactNode
  toolbar?: React.ReactNode
  enableColumnVisibility?: boolean
  sort?: DataTableSortState | null
  onSortChange?: (columnId: string) => void
  className?: string
}

export function DataTable<TData>({
  caption,
  columns,
  data,
  getRowId,
  isLoading = false,
  loadingRowCount = 5,
  emptyState,
  toolbar,
  enableColumnVisibility = true,
  sort = null,
  onSortChange,
  className,
}: DataTableProps<TData>) {
  const [hiddenColumnIds, setHiddenColumnIds] = React.useState<ReadonlySet<string>>(
    () => new Set<string>(),
  )

  function toggleColumn(columnId: string) {
    setHiddenColumnIds((current) => {
      const next = new Set(current)
      if (next.has(columnId)) {
        next.delete(columnId)
      } else {
        next.add(columnId)
      }
      return next
    })
  }

  const visibleColumns = columns.filter((column) => !hiddenColumnIds.has(column.id))
  const showToolbar = toolbar !== undefined || (enableColumnVisibility && columns.length > 0)

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {showToolbar ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-1 flex-wrap items-center gap-2">{toolbar}</div>
          {enableColumnVisibility && columns.length > 0 ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<Button variant="outline" size="sm" aria-label="Choose visible columns" />}
              >
                <Columns3Icon data-icon="inline-start" />
                Columns
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Visible columns</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {columns.map((column) => {
                  const isVisible = !hiddenColumnIds.has(column.id)
                  return (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      checked={isVisible}
                      disabled={isVisible && visibleColumns.length === 1}
                      onCheckedChange={() => toggleColumn(column.id)}
                    >
                      {column.label}
                    </DropdownMenuCheckboxItem>
                  )
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      ) : null}

      {!isLoading && data.length === 0 ? (
        emptyState ?? (
          <EmptyState
            icon={InboxIcon}
            title="No records yet"
            description="Records will appear here once they are added."
          />
        )
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <Table>
            <TableCaption className="sr-only">{caption}</TableCaption>
            <TableHeader className="bg-muted/60">
              <TableRow className="hover:bg-transparent">
                {visibleColumns.map((column) => {
                  const canSort = Boolean(column.sortable && onSortChange)
                  const isSorted = sort?.id === column.id
                  return (
                    <TableHead
                      key={column.id}
                      scope="col"
                      aria-sort={
                        canSort
                          ? isSorted
                            ? sort?.direction === 'asc'
                              ? 'ascending'
                              : 'descending'
                            : 'none'
                          : undefined
                      }
                      className={column.headerClassName}
                    >
                      {canSort ? (
                        <button
                          type="button"
                          onClick={() => onSortChange?.(column.id)}
                          className="inline-flex items-center gap-1 rounded-sm text-inherit outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                        >
                          {column.header}
                          {isSorted ? (
                            sort?.direction === 'asc' ? (
                              <ArrowUpIcon aria-hidden="true" className="size-3.5" />
                            ) : (
                              <ArrowDownIcon aria-hidden="true" className="size-3.5" />
                            )
                          ) : (
                            <ChevronsUpDownIcon
                              aria-hidden="true"
                              className="size-3.5 text-muted-foreground"
                            />
                          )}
                        </button>
                      ) : (
                        column.header
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading
                ? Array.from({ length: loadingRowCount }, (_, rowIndex) => (
                    <TableRow key={`loading-row-${rowIndex}`} className="hover:bg-transparent">
                      {visibleColumns.map((column) => (
                        <TableCell key={column.id}>
                          <Skeleton className="h-4 w-full max-w-32" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : data.map((row) => (
                    <TableRow key={getRowId(row)}>
                      {visibleColumns.map((column) => (
                        <TableCell key={column.id} className={column.className}>
                          {column.cell(row)}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
