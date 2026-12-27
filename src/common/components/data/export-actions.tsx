'use client'

import { DownloadIcon, FileSpreadsheetIcon, PrinterIcon } from 'lucide-react'

import { Button } from '@/common/components/ui/button'
import { downloadCsv, printCurrentPage } from '@/common/utils/download'

export function ExportCsvButton({
  filename,
  headers,
  rows,
  label = 'Export CSV',
}: {
  filename: string
  headers: string[]
  rows: Array<Array<unknown>>
  label?: string
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => downloadCsv(filename, headers, rows)}
    >
      <FileSpreadsheetIcon aria-hidden="true" />
      {label}
    </Button>
  )
}

export function PrintButton({ label = 'Print' }: { label?: string }) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={() => printCurrentPage()}>
      <PrinterIcon aria-hidden="true" />
      {label}
    </Button>
  )
}

export function DownloadPdfButton({ label = 'Download PDF' }: { label?: string }) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={() => printCurrentPage()}>
      <DownloadIcon aria-hidden="true" />
      {label}
    </Button>
  )
}
