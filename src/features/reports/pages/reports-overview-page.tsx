'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import {
  AlertTriangleIcon,
  BarChart3Icon,
  BoxesIcon,
  ReceiptIcon,
  TrendingUpIcon,
  WalletIcon,
} from 'lucide-react'

import { ExportCsvButton, FormSection, InlineAlert, PrintButton, StatCard, StatusBadge } from '@/common/components/data'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { formatCurrency, formatNumber, todayISO } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import {
  buildBrandSales,
  buildGstReport,
  buildInventoryReport,
  buildPayables,
  buildProductPerformance,
  buildPurchaseReport,
  buildReceivables,
  buildSalesReport,
  type GstHead,
} from '../utils/report-builders'

function GstRow({ label, head }: { label: string; head: GstHead }) {
  return (
    <tr className="border-t border-border">
      <td className="px-3 py-2 font-medium text-foreground">{label}</td>
      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(head.cgst)}</td>
      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(head.sgst)}</td>
      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(head.igst)}</td>
      <td className="px-3 py-2 text-right font-medium tabular-nums">{formatCurrency(head.total)}</td>
    </tr>
  )
}

export function ReportsOverviewPage() {
  const invoices = useMockDb((state) => state.invoices)
  const purchases = useMockDb((state) => state.purchases)
  const payments = useMockDb((state) => state.payments)
  const customers = useMockDb((state) => state.customers)
  const suppliers = useMockDb((state) => state.suppliers)
  const products = useMockDb((state) => state.products)
  const lots = useMockDb((state) => state.inventoryLots)

  const today = useMemo(() => todayISO(), [])

  const sales = useMemo(() => buildSalesReport(invoices, payments, today), [invoices, payments, today])
  const purchaseReport = useMemo(() => buildPurchaseReport(purchases, payments), [purchases, payments])
  const gst = useMemo(() => buildGstReport(invoices, purchases), [invoices, purchases])
  const receivables = useMemo(
    () => buildReceivables(customers, invoices, payments, today),
    [customers, invoices, payments, today],
  )
  const payables = useMemo(
    () => buildPayables(suppliers, purchases, payments),
    [suppliers, purchases, payments],
  )
  const inventory = useMemo(() => buildInventoryReport(products, lots), [products, lots])
  const performance = useMemo(
    () => buildProductPerformance(invoices, products),
    [invoices, products],
  )
  const brandSales = useMemo(() => buildBrandSales(performance), [performance])

  const totalNetSales = performance.reduce((sum, row) => sum + row.netSales, 0)
  const totalEstimatedCost = performance.reduce((sum, row) => sum + row.estimatedCost, 0)
  const totalGrossMargin = performance.reduce((sum, row) => sum + row.grossMargin, 0)
  const overallMarginPercent =
    totalNetSales > 0 ? (totalGrossMargin / totalNetSales) * 100 : 0

  return (
    <PageContainer>
      <PageHeader
        title="Reports"
        description="Sales, purchase, GST, receivables, payables, inventory and product performance reports built from the mock ledger."
        actions={<PrintButton label="Print / Save PDF" />}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total sales billed" value={formatCurrency(sales.total, { fractionDigits: 0 })} hint={`${formatNumber(sales.invoiceCount)} issued invoices`} icon={<ReceiptIcon />} tone="primary" />
        <StatCard label="Total purchases" value={formatCurrency(purchaseReport.total, { fractionDigits: 0 })} hint={`${formatNumber(purchaseReport.purchaseCount)} confirmed bills`} icon={<BoxesIcon />} tone="primary" />
        <StatCard label="Outstanding receivables" value={formatCurrency(receivables.total, { fractionDigits: 0 })} hint={`${formatCurrency(sales.overdue, { fractionDigits: 0 })} overdue`} icon={<WalletIcon />} tone="warning" />
        <StatCard label="Outstanding payables" value={formatCurrency(payables.total, { fractionDigits: 0 })} icon={<WalletIcon />} tone="warning" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <FormSection title="Sales report" description="Issued GST invoices with collection status." contentClassName="gap-2">
          <div className="flex flex-wrap gap-2 print:hidden">
            <ExportCsvButton filename="sales-report.csv" headers={['Metric','Value']} rows={[['Issued invoices',sales.invoiceCount],['Taxable value',sales.taxable],['GST collected',sales.totalTax],['Total billed',sales.total],['Amount received',sales.collected],['Outstanding',sales.outstanding],['Overdue balance',sales.overdue]]} />
          </div>
          <dl className="flex flex-col gap-2 text-sm">
            {[
              ['Issued invoices', formatNumber(sales.invoiceCount)],
              ['Taxable value', formatCurrency(sales.taxable)],
              ['GST collected', formatCurrency(sales.totalTax)],
              ['Total billed', formatCurrency(sales.total)],
              ['Amount received', formatCurrency(sales.collected)],
              ['Outstanding', formatCurrency(sales.outstanding)],
              ['Overdue balance', formatCurrency(sales.overdue)],
            ].map(([label, value], index) => (
              <div
                key={label}
                className={
                  index === 3
                    ? 'flex justify-between gap-4 border-t border-border pt-2 font-medium'
                    : 'flex justify-between gap-4'
                }
              >
                <dt className={index === 3 ? '' : 'text-muted-foreground'}>{label}</dt>
                <dd className="tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <Link href="/invoices" className="text-xs font-medium text-primary hover:underline">
            Open invoices
          </Link>
        </FormSection>

        <FormSection title="Purchase report" description="Confirmed supplier bills with payment status." contentClassName="gap-2">
          <div className="flex flex-wrap gap-2 print:hidden">
            <ExportCsvButton filename="purchase-report.csv" headers={['Metric','Value']} rows={[['Confirmed bills',purchaseReport.purchaseCount],['Taxable value',purchaseReport.taxable],['Input GST',purchaseReport.totalTax],['Total purchases',purchaseReport.total],['Paid to suppliers',purchaseReport.paid],['Payable',purchaseReport.payable]]} />
          </div>
          <dl className="flex flex-col gap-2 text-sm">
            {[
              ['Confirmed bills', formatNumber(purchaseReport.purchaseCount)],
              ['Taxable value', formatCurrency(purchaseReport.taxable)],
              ['Input GST', formatCurrency(purchaseReport.totalTax)],
              ['Total purchases', formatCurrency(purchaseReport.total)],
              ['Paid to suppliers', formatCurrency(purchaseReport.paid)],
              ['Payable', formatCurrency(purchaseReport.payable)],
            ].map(([label, value], index) => (
              <div
                key={label}
                className={
                  index === 3
                    ? 'flex justify-between gap-4 border-t border-border pt-2 font-medium'
                    : 'flex justify-between gap-4'
                }
              >
                <dt className={index === 3 ? '' : 'text-muted-foreground'}>{label}</dt>
                <dd className="tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <Link href="/purchases" className="text-xs font-medium text-primary hover:underline">
            Open purchases
          </Link>
        </FormSection>
      </div>

      <FormSection
        title="GST summary"
        description="Output tax on issued invoices less input tax on confirmed purchases. Indicative only â€” not a filed GST return."
        contentClassName="gap-3"
      >
        <div className="overflow-hidden rounded-lg border border-border">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">Particulars</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">CGST</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">SGST</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">IGST</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                <GstRow label="Output tax (sales)" head={gst.output} />
                <GstRow label="Input tax (purchases)" head={gst.input} />
                <tr className="border-t border-border bg-muted/40">
                  <td className="px-3 py-2 font-semibold text-foreground">Net GST payable</td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">{formatCurrency(gst.net.cgst)}</td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">{formatCurrency(gst.net.sgst)}</td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">{formatCurrency(gst.net.igst)}</td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">{formatCurrency(gst.net.total)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Negative values mean input credit exceeds output tax for that head. The report uses the
          same GST calculation utilities as invoices and purchases.
        </p>
      </FormSection>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <FormSection title="Outstanding receivables" description="Customer balances on issued invoices." contentClassName="gap-3">
          <div className="flex flex-wrap gap-2 print:hidden">
            <ExportCsvButton filename="outstanding-receivables.csv" headers={['Customer','Invoices','Outstanding','Overdue']} rows={receivables.rows.map((r)=>[r.customerName,r.invoiceCount,r.outstanding,r.overdue])} />
          </div>
          {receivables.rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">No outstanding customer balances.</p>
          ) : (
            <div className="overflow-hidden rounded-lg border border-border">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-medium">Customer</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Invoices</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Outstanding</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Overdue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {receivables.rows.map((row) => (
                      <tr key={row.customerId} className="border-t border-border">
                        <td className="px-3 py-2">
                          <Link href={`/customers/${row.customerId}`} className="font-medium text-primary outline-none hover:underline">
                            {row.customerName}
                          </Link>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatNumber(row.invoiceCount)}</td>
                        <td className="px-3 py-2 text-right font-medium tabular-nums">{formatCurrency(row.outstanding)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{row.overdue > 0 ? formatCurrency(row.overdue) : 'â€”'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </FormSection>

        <FormSection title="Outstanding payables" description="Supplier payables including opening balances." contentClassName="gap-3">
          <div className="flex flex-wrap gap-2 print:hidden">
            <ExportCsvButton filename="outstanding-payables.csv" headers={['Supplier','Bills','Opening Balance','Payable']} rows={payables.rows.map((r)=>[r.supplierName,r.purchaseCount,r.openingBalance,r.payable])} />
          </div>
          {payables.rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">No outstanding supplier payables.</p>
          ) : (
            <div className="overflow-hidden rounded-lg border border-border">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-medium">Supplier</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Bills</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Opening</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Payable</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payables.rows.map((row) => (
                      <tr key={row.supplierId} className="border-t border-border">
                        <td className="px-3 py-2">
                          <Link href={`/suppliers/${row.supplierId}`} className="font-medium text-primary outline-none hover:underline">
                            {row.supplierName}
                          </Link>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatNumber(row.purchaseCount)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(row.openingBalance)}</td>
                        <td className="px-3 py-2 text-right font-medium tabular-nums">{formatCurrency(row.payable)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </FormSection>
      </div>

      <FormSection
        title="Inventory summary & low stock report"
        description="Stock value at current purchase cost and products at or below their reorder level."
        contentClassName="gap-4"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            ['Products', formatNumber(inventory.productCount)],
            ['Stock lots', formatNumber(inventory.lotCount)],
            ['Stock value', formatCurrency(inventory.stockValue, { fractionDigits: 0 })],
            ['Low stock', formatNumber(inventory.lowStockCount)],
            ['Out of stock', formatNumber(inventory.outOfStockCount)],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col rounded-lg border border-border p-3">
              <span className="text-xs text-muted-foreground">{label}</span>
              <span className="text-base font-semibold tabular-nums text-foreground">{value}</span>
            </div>
          ))}
        </div>

        {inventory.lowStock.length === 0 ? (
          <InlineAlert tone="success">All active products are above their reorder levels.</InlineAlert>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-sm">
                <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">Product</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">On hand</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">Reorder level</th>
                    <th scope="col" className="px-3 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {inventory.lowStock.map((row) => (
                    <tr key={row.productId} className="border-t border-border">
                      <td className="px-3 py-2">
                        <Link href={`/products/${row.productId}`} className="font-medium text-primary outline-none hover:underline">
                          {row.name}
                        </Link>
                        <p className="text-xs text-muted-foreground">{row.sku} Â· {row.brand}</p>
                      </td>
                      <td className="px-3 py-2 text-right font-medium tabular-nums">{row.availableLabel}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{row.reorderLabel}</td>
                      <td className="px-3 py-2">
                        <StatusBadge tone={row.status === 'out-of-stock' ? 'danger' : 'warning'}>
                          {row.status === 'out-of-stock' ? 'Out of stock' : 'Low stock'}
                        </StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </FormSection>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <FormSection
          title="Product performance"
          description="Net sales (taxable value) from issued invoices."
          className="lg:col-span-2"
          contentClassName="gap-3"
        >
          {performance.length === 0 ? (
            <p className="text-sm text-muted-foreground">No issued invoices yet.</p>
          ) : (
            <div className="overflow-hidden rounded-lg border border-border">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-medium">Product</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Qty sold</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Net sales</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Est. cost</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Gross margin</th>
                    </tr>
                  </thead>
                  <tbody>
                    {performance.map((row) => (
                      <tr key={row.productId} className="border-t border-border">
                        <td className="px-3 py-2">
                          <Link href={`/products/${row.productId}`} className="font-medium text-primary outline-none hover:underline">
                            {row.name}
                          </Link>
                          <p className="text-xs text-muted-foreground">{row.brand} Â· {row.sku}</p>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">
                          {formatNumber(row.quantity)} {row.unitLabel}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(row.netSales)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(row.estimatedCost)}</td>
                        <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">
                          {formatCurrency(row.grossMargin)}
                          <span className="ml-1 text-xs text-muted-foreground">({row.marginPercent.toFixed(1)}%)</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </FormSection>

        <FormSection title="Brand-wise sales" description="Share of net sales by brand." contentClassName="gap-3">
          {brandSales.length === 0 ? (
            <p className="text-sm text-muted-foreground">No brand sales data yet.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {brandSales.map((row) => (
                <li key={row.brand} className="flex flex-col gap-1">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="font-medium text-foreground">{row.brand}</span>
                    <span className="tabular-nums text-muted-foreground">{row.sharePercent.toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.min(100, row.sharePercent)}%` }}
                    />
                  </div>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {formatCurrency(row.netSales)} net sales
                  </span>
                </li>
              ))}
            </ul>
          )}
        </FormSection>
      </div>

      <FormSection
        title="Profit summary & cost assumptions"
        description="Indicative gross margin only â€” read the assumptions before using these numbers."
        contentClassName="gap-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <StatCard label="Net sales (taxable)" value={formatCurrency(totalNetSales, { fractionDigits: 0 })} icon={<TrendingUpIcon />} tone="primary" />
          <StatCard label="Estimated cost of goods" value={formatCurrency(totalEstimatedCost, { fractionDigits: 0 })} hint="Qty sold Ã— current purchase price" icon={<BarChart3Icon />} tone="warning" />
          <StatCard label="Gross margin" value={formatCurrency(totalGrossMargin, { fractionDigits: 0 })} icon={<TrendingUpIcon />} tone={totalGrossMargin >= 0 ? 'success' : 'danger'} />
          <StatCard label="Gross margin %" value={`${overallMarginPercent.toFixed(1)}%`} hint="On taxable net sales" icon={<AlertTriangleIcon />} tone="default" />
        </div>
        <InlineAlert tone="info">
          Assumptions: net sales exclude GST and are taken from issued invoice lines after item and
          invoice discounts. Cost of goods = quantity sold Ã— each product&apos;s current purchase
          price per selling unit (not the historical purchase cost). Freight, labour, showroom
          overheads and commissions are excluded. Negative margin on a product may simply mean its
          purchase price was updated after the sale â€” treat this as an indicative frontend summary,
          not an accounting profit statement.
        </InlineAlert>
      </FormSection>
    </PageContainer>
  )
}
