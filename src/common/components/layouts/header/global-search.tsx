'use client'

import {
  useEffect,
  useId,
  useMemo,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react'
import { useRouter } from 'next/navigation'
import {
  CornerDownLeftIcon,
  PackageIcon,
  ReceiptIcon,
  SearchIcon,
  UsersIcon,
  XIcon,
  type LucideIcon,
} from 'lucide-react'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/common/components/ui/dialog'
import { cn } from '@/common/utils/cn'
import {
  getAllNavigationItems,
  type NavigationSection,
} from '@/config/navigation'
import type { SearchItem, SearchItemType } from '@/services/workspace'

const MAX_RESULTS = 8

const TYPE_META: Record<SearchItemType, { label: string; icon: LucideIcon }> = {
  page: { label: 'Page', icon: SearchIcon },
  customer: { label: 'Customer', icon: UsersIcon },
  product: { label: 'Product', icon: PackageIcon },
  invoice: { label: 'Invoice', icon: ReceiptIcon },
}

const KBD_CLASSES =
  'inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-background px-1 font-sans text-[10px] font-medium text-muted-foreground'

export interface GlobalSearchProps {
  sections: NavigationSection[]
  items: SearchItem[]
}

export function GlobalSearch({ sections, items }: GlobalSearchProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const idPrefix = useId().replace(/[^a-zA-Z0-9]/g, '')
  const listboxId = `${idPrefix}-results`

  useEffect(() => {
    function handleGlobalKeyDown(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', handleGlobalKeyDown)
    return () => window.removeEventListener('keydown', handleGlobalKeyDown)
  }, [])

  const pageIcons = useMemo(() => {
    const icons = new Map<string, LucideIcon>()
    for (const item of getAllNavigationItems(sections)) {
      icons.set(item.href, item.icon)
    }
    return icons
  }, [sections])

  const normalizedQuery = query.trim().toLowerCase()

  const results = useMemo(() => {
    if (!normalizedQuery) {
      return items
        .filter((item) => item.type === 'page')
        .slice(0, MAX_RESULTS)
    }
    return items
      .filter((item) =>
        `${item.label} ${item.description} ${TYPE_META[item.type].label}`
          .toLowerCase()
          .includes(normalizedQuery),
      )
      .slice(0, MAX_RESULTS)
  }, [items, normalizedQuery])

  const activeItem = results[activeIndex]

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    if (!nextOpen) {
      setQuery('')
      setActiveIndex(0)
    }
  }

  function handleQueryChange(event: ChangeEvent<HTMLInputElement>) {
    setQuery(event.target.value)
    setActiveIndex(0)
  }

  function clearQuery() {
    setQuery('')
    setActiveIndex(0)
  }

  function openItem(item: SearchItem) {
    handleOpenChange(false)
    router.push(item.href)
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (results.length > 0) {
        setActiveIndex((index) => (index + 1) % results.length)
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (results.length > 0) {
        setActiveIndex((index) => (index - 1 + results.length) % results.length)
      }
    } else if (event.key === 'Enter') {
      const item = results[activeIndex]
      if (item) {
        event.preventDefault()
        openItem(item)
      }
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden h-9 w-56 items-center gap-2 rounded-lg border border-input bg-background px-3 text-sm text-muted-foreground outline-none transition-colors hover:bg-muted/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:inline-flex lg:w-72"
      >
        <SearchIcon aria-hidden="true" className="size-4 shrink-0" />
        <span className="flex-1 truncate text-left">Search…</span>
        <kbd className={KBD_CLASSES}>Ctrl K</kbd>
      </button>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search"
        className="grid size-9 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 md:hidden"
      >
        <SearchIcon aria-hidden="true" className="size-[18px]" />
      </button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          showCloseButton={false}
          overlayClassName="bg-foreground/25"
          className="top-[12%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl"
        >
          <DialogTitle className="sr-only">Search Merchant ERP</DialogTitle>
          <DialogDescription className="sr-only">
            Search pages and the sample products, customers and invoices
            included in this demo.
          </DialogDescription>

          <div className="flex items-center gap-2 border-b border-border px-3">
            <SearchIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground"
            />
            <input
              type="text"
              role="combobox"
              aria-expanded={open}
              aria-controls={listboxId}
              aria-autocomplete="list"
              aria-activedescendant={
                activeItem ? `${listboxId}-${activeItem.id}` : undefined
              }
              aria-label="Search pages, products, customers and invoices"
              autoFocus
              value={query}
              onChange={handleQueryChange}
              onKeyDown={handleInputKeyDown}
              placeholder="Search pages, products, customers, invoices…"
              className="h-12 w-full min-w-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            {query ? (
              <button
                type="button"
                onClick={clearQuery}
                aria-label="Clear search"
                className="grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <XIcon aria-hidden="true" className="size-3.5" />
              </button>
            ) : (
              <kbd className={cn(KBD_CLASSES, 'shrink-0')}>Esc</kbd>
            )}
          </div>

          <div className="max-h-[min(60vh,26rem)] overflow-y-auto p-2">
            {results.length === 0 ? (
              <div className="flex flex-col items-center gap-1 px-4 py-10 text-center">
                <SearchIcon
                  aria-hidden="true"
                  className="size-5 text-muted-foreground/70"
                />
                <p className="text-sm font-medium text-foreground">
                  No matches for &ldquo;{query.trim()}&rdquo;
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Try a product name, customer, invoice number or module.
                </p>
              </div>
            ) : (
              <>
                <p className="px-2 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {normalizedQuery
                    ? `${results.length} result${results.length === 1 ? '' : 's'}`
                    : 'Jump to'}
                </p>
                <ul
                  id={listboxId}
                  role="listbox"
                  aria-label="Search results"
                  className="flex flex-col gap-0.5"
                >
                  {results.map((item, index) => {
                    const Icon =
                      item.type === 'page'
                        ? (pageIcons.get(item.href) ?? SearchIcon)
                        : TYPE_META[item.type].icon
                    const isActive = index === activeIndex

                    return (
                      <li
                        key={item.id}
                        id={`${listboxId}-${item.id}`}
                        role="option"
                        aria-selected={isActive}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => openItem(item)}
                        className={cn(
                          'flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2',
                          isActive ? 'bg-accent text-accent-foreground' : 'text-foreground',
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            'grid size-8 shrink-0 place-items-center rounded-md',
                            isActive
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted text-muted-foreground',
                          )}
                        >
                          <Icon className="size-4" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-sm font-medium">
                            {item.label}
                          </span>
                          <span className="truncate text-xs text-muted-foreground">
                            {item.description}
                          </span>
                        </span>
                        <span className="shrink-0 rounded-md border border-border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                          {TYPE_META[item.type].label}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground">
            <span className="truncate">
              Demo search · sample products, customers, invoices and pages
            </span>
            <span className="hidden shrink-0 items-center gap-3 sm:flex">
              <span className="flex items-center gap-1">
                <kbd className={KBD_CLASSES}>↑</kbd>
                <kbd className={KBD_CLASSES}>↓</kbd>
                navigate
              </span>
              <span className="flex items-center gap-1">
                <CornerDownLeftIcon aria-hidden="true" className="size-3" />
                open
              </span>
            </span>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
