'use client'

import { useMemo, useState } from 'react'

import { DEFAULT_PAGE_SIZE } from '@/common/constants'
import type { SortDirection } from '@/common/types'

export interface ListSortState {
  id: string
  direction: SortDirection
}

export interface ListFilterConfig<T> {
  key: string
  getValue: (item: T) => string
}

export interface UseListControllerOptions<T> {
  items: readonly T[]
  getSearchText: (item: T) => string
  filters?: readonly ListFilterConfig<T>[]
  getSortValue: (item: T, sortId: string) => string | number | null | undefined
  initialSort?: ListSortState
  initialPageSize?: number
}

/**
 * Shared client-side search, filter, sort and pagination for module listings.
 * It works on the already-loaded mock collection; when a real API arrives this
 * hook can be replaced by server-side query parameters.
 */
export function useListController<T>({
  items,
  getSearchText,
  filters = [],
  getSortValue,
  initialSort,
  initialPageSize = DEFAULT_PAGE_SIZE,
}: UseListControllerOptions<T>) {
  const [query, setQueryState] = useState('')
  const [filterValues, setFilterValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(filters.map((filter) => [filter.key, ''])),
  )
  const [sort, setSort] = useState<ListSortState | null>(initialSort ?? null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSizeState] = useState(initialPageSize)

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()

    return items.filter((item) => {
      if (
        normalizedQuery &&
        !getSearchText(item).toLowerCase().includes(normalizedQuery)
      ) {
        return false
      }

      return filters.every((filter) => {
        const selected = filterValues[filter.key]
        return !selected || filter.getValue(item) === selected
      })
    })
  }, [items, query, filterValues, filters, getSearchText])

  const sorted = useMemo(() => {
    if (!sort) {
      return filtered
    }

    const direction = sort.direction === 'asc' ? 1 : -1

    return [...filtered].sort((a, b) => {
      const aValue = getSortValue(a, sort.id)
      const bValue = getSortValue(b, sort.id)

      if (aValue == null && bValue == null) return 0
      if (aValue == null) return 1
      if (bValue == null) return -1

      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return (aValue - bValue) * direction
      }

      return (
        String(aValue).localeCompare(String(bValue), 'en-IN', {
          numeric: true,
          sensitivity: 'base',
        }) * direction
      )
    })
  }, [filtered, sort, getSortValue])

  const totalItems = sorted.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const currentPage = Math.min(Math.max(page, 1), totalPages)
  const pageItems = sorted.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  )

  function setQuery(value: string) {
    setQueryState(value)
    setPage(1)
  }

  function setFilter(key: string, value: string) {
    setFilterValues((previous) => ({ ...previous, [key]: value }))
    setPage(1)
  }

  function resetFilters() {
    setQueryState('')
    setFilterValues(
      Object.fromEntries(filters.map((filter) => [filter.key, ''])),
    )
    setPage(1)
  }

  function toggleSort(columnId: string) {
    setSort((previous) => {
      if (!previous || previous.id !== columnId) {
        return { id: columnId, direction: 'asc' }
      }
      if (previous.direction === 'asc') {
        return { id: columnId, direction: 'desc' }
      }
      return null
    })
    setPage(1)
  }

  function setPageSize(size: number) {
    setPageSizeState(size)
    setPage(1)
  }

  const hasActiveFilters =
    query.trim() !== '' || Object.values(filterValues).some(Boolean)

  return {
    query,
    setQuery,
    filterValues,
    setFilter,
    resetFilters,
    hasActiveFilters,
    sort,
    toggleSort,
    page: currentPage,
    setPage,
    pageSize,
    setPageSize,
    pageItems,
    filteredItems: sorted,
    totalItems,
  }
}
