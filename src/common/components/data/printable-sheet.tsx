'use client'

import type { ReactNode } from 'react'
import { DownloadIcon, PrinterIcon } from 'lucide-react'

import { Button } from '@/common/components/ui/button'
import { cn } from '@/common/utils/cn'

export interface PrintableSheetProps {
  title: string
  actions?: ReactNode
  children: ReactNode
  className?: string
}

/**
 * A4-proportioned document preview shell for quotations, invoices and delivery
 * challans. "Download PDF" uses the browser print dialog (Save as PDF).
 */
export function PrintableSheet({ title, actions, children, className }: PrintableSheetProps) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-4', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <p className="text-sm text-muted-foreground">{title}</p>
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
            <DownloadIcon aria-hidden="true" />
            Download PDF
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
            <PrinterIcon aria-hidden="true" />
            Print
          </Button>
        </div>
      </div>
      <div className="mx-auto w-full max-w-[210mm] rounded-xl border border-border bg-card text-card-foreground shadow-sm print:max-w-none print:rounded-none print:border-0 print:shadow-none">
        <article aria-label={title} className="flex flex-col gap-6 p-5 sm:p-8 print:p-0">
          {children}
        </article>
      </div>
    </div>
  )
}
