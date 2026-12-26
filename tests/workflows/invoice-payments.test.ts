import { beforeEach, describe, expect, it } from 'vitest'

import { postInvoicePayments } from '@/features/billing/services/invoice-issuance.service'
import { invoiceService } from '@/features/billing/services/invoice.service'
import type { InvoiceInput } from '@/features/billing/types/billing.types'
import { calculateDocument } from '@/features/billing/utils/gst-calculations'
import {
  buildInvoiceView,
  INVOICE_PAYMENT_STATUS_LABELS,
} from '@/features/billing/utils/invoice-views'
import { buildCustomerViews } from '@/features/customers/utils/customer-views'
import { paymentService } from '@/features/payments/services/payment.service'
import type {
  Payment,
  PaymentInput,
  PaymentMethod,
} from '@/features/payments/types/payment.types'
import {
  getInvoicePaidAmount,
  getInvoicePayments,
} from '@/features/payments/utils/payment-selectors'
import {
  calculatePaymentSettlement,
  createPaymentEntry,
  createStagedPayment,
  deriveSettlementStatus,
  getPaymentExcess,
  hasPendingPaymentEntry,
  PAYMENT_SETTLEMENT_LABELS,
  validatePaymentEntry,
  type PaymentEntryValues,
} from '@/features/payments/utils/payment-settlement'
import { buildSalesReport } from '@/features/reports/utils/report-builders'
import { mockDb } from '@/mocks/db'

import { line, resetDb, snapshot } from '../helpers'

beforeEach(resetDb)

const TODAY = '2026-12-26'
const DISCOUNT = 5

function invoiceInput(overrides: Partial<InvoiceInput> = {}): InvoiceInput {
  return {
    invoiceNumber: '',
    invoiceDate: TODAY,
    dueDate: '2027-01-10',
    customerId: 'cus_001',
    placeOfSupply: 'Rajasthan',
    items: [line('prd_001', 2, { rate: 1180 })],
    invoiceDiscountPercent: DISCOUNT,
    notes: '',
    terms: '',
    status: 'draft',
    ...overrides,
  }
}

async function issueInvoice(overrides: Partial<InvoiceInput> = {}) {
  const input = invoiceInput(overrides)
  const invoice = await invoiceService.create(input)
  await invoiceService.setStatus(invoice.id, 'issued')
  const totals = calculateDocument(invoice.items, {
    supplyType: 'intra-state',
    invoiceDiscountPercent: invoice.invoiceDiscountPercent,
  })
  return { invoice, input, totals }
}

function receiptInput(
  invoiceId: string,
  amount: number,
  overrides: Partial<PaymentInput> = {},
): PaymentInput {
  return {
    direction: 'received',
    partyId: 'cus_001',
    referenceType: 'invoice',
    referenceId: invoiceId,
    referenceNumber: '',
    date: TODAY,
    amount,
    method: 'upi',
    accountId: 'acc_hdfc',
    transactionReference: 'UPI-TEST',
    notes: '',
    ...overrides,
  }
}

function recordPayment(invoiceId: string, amount: number, overrides: Partial<PaymentInput> = {}) {
  return paymentService.create(receiptInput(invoiceId, amount, overrides))
}

function invoiceView(invoiceId: string) {
  const db = snapshot()
  const invoice = db.invoices.find((item) => item.id === invoiceId)
  if (!invoice) throw new Error(`Invoice ${invoiceId} is missing from the mock database`)
  return buildInvoiceView(invoice, {
    customers: db.customers,
    payments: db.payments,
    todayISO: TODAY,
  })
}

describe('payment settlement rules', () => {
  it('derives unpaid, partially paid and paid status from received amounts', () => {
    const unpaid = calculatePaymentSettlement(50000, 0)
    expect(unpaid).toEqual({
      invoiceTotal: 50000,
      totalReceived: 0,
      remainingBalance: 50000,
      status: 'unpaid',
    })
    expect(PAYMENT_SETTLEMENT_LABELS[unpaid.status]).toBe('Unpaid')

    const partial = calculatePaymentSettlement(50000, 20000)
    expect(partial.remainingBalance).toBe(30000)
    expect(partial.status).toBe('partially-paid')
    expect(PAYMENT_SETTLEMENT_LABELS[partial.status]).toBe('Partially Paid')

    const paid = calculatePaymentSettlement(50000, 50000)
    expect(paid.remainingBalance).toBe(0)
    expect(paid.status).toBe('paid')
    expect(PAYMENT_SETTLEMENT_LABELS[paid.status]).toBe('Paid')

    expect(getPaymentExcess(50000, 20000)).toBe(0)
    expect(getPaymentExcess(50000, 52000)).toBe(2000)
  })

  it('compares amounts in paise so decimal noise never flips the status', () => {
    expect(deriveSettlementStatus(1000.1, 1000.1)).toBe('paid')
    expect(deriveSettlementStatus(1000.1, 1000.09)).toBe('partially-paid')
    expect(deriveSettlementStatus(0.3, 0.1 + 0.2)).toBe('paid')
    expect(calculatePaymentSettlement(1000.1, 1000.1).remainingBalance).toBe(0)
    expect(calculatePaymentSettlement(0.3, 0.1 + 0.2).remainingBalance).toBe(0)
  })
})

describe('invoice settlement through the shared payment ledger', () => {
  it('issues an unpaid invoice with the full balance outstanding', async () => {
    const { invoice, totals } = await issueInvoice()
    const view = invoiceView(invoice.id)

    expect(totals.grandTotal).toBe(2646)
    expect(view.paidAmount).toBe(0)
    expect(view.balanceAmount).toBe(2646)
    expect(view.paymentStatus).toBe('issued')
    expect(INVOICE_PAYMENT_STATUS_LABELS[view.paymentStatus]).toBe('Unpaid')
    expect(getInvoicePayments(snapshot().payments, invoice.id)).toHaveLength(0)
    expect(calculatePaymentSettlement(view.totals.grandTotal, view.paidAmount).status).toBe('unpaid')
  })

  it('settles a partially paid invoice and retains the remaining balance', async () => {
    const { invoice } = await issueInvoice()
    await recordPayment(invoice.id, 1000, { transactionReference: 'UPI12345' })

    const view = invoiceView(invoice.id)
    expect(view.paidAmount).toBe(1000)
    expect(view.balanceAmount).toBe(1646)
    expect(view.paymentStatus).toBe('partially-paid')
    expect(INVOICE_PAYMENT_STATUS_LABELS[view.paymentStatus]).toBe('Partially Paid')
    expect(calculatePaymentSettlement(view.totals.grandTotal, view.paidAmount).status).toBe(
      'partially-paid',
    )
  })

  it('marks an invoice paid only once installments settle the full total', async () => {
    const { invoice } = await issueInvoice()

    await recordPayment(invoice.id, 1000, { method: 'upi', transactionReference: 'UPI12345' })
    await recordPayment(invoice.id, 1000, {
      method: 'bank-transfer',
      transactionReference: 'TXN456',
      date: '2026-12-28',
    })
    expect(invoiceView(invoice.id).paymentStatus).toBe('partially-paid')
    expect(invoiceView(invoice.id).balanceAmount).toBe(646)

    await recordPayment(invoice.id, 646, {
      method: 'cash',
      accountId: 'acc_cash',
      transactionReference: '',
      date: '2026-12-30',
    })

    const view = invoiceView(invoice.id)
    expect(view.paidAmount).toBe(2646)
    expect(view.balanceAmount).toBe(0)
    expect(view.paymentStatus).toBe('paid')
    expect(INVOICE_PAYMENT_STATUS_LABELS[view.paymentStatus]).toBe('Paid')
    expect(getInvoicePayments(snapshot().payments, invoice.id)).toHaveLength(3)
  })

  it('keeps GST, taxable value and invoice total unchanged when payments are recorded', async () => {
    const { invoice } = await issueInvoice()
    const before = invoiceView(invoice.id).totals

    await recordPayment(invoice.id, 1500)
    const after = invoiceView(invoice.id).totals

    expect(after.subtotal).toBe(before.subtotal)
    expect(after.taxableAmount).toBe(before.taxableAmount)
    expect(after.cgstAmount).toBe(before.cgstAmount)
    expect(after.sgstAmount).toBe(before.sgstAmount)
    expect(after.totalTax).toBe(before.totalTax)
    expect(after.grandTotal).toBe(before.grandTotal)
  })

  it('rejects negative, zero and overpaid amounts', async () => {
    const { invoice } = await issueInvoice()

    await expect(recordPayment(invoice.id, -5)).rejects.toThrow(/greater than zero/i)
    await expect(recordPayment(invoice.id, 0)).rejects.toThrow(/greater than zero/i)
    await expect(recordPayment(invoice.id, 2646.01)).rejects.toThrow(/exceeds the outstanding balance/i)

    await recordPayment(invoice.id, 2000)
    await expect(recordPayment(invoice.id, 646.01)).rejects.toThrow(/exceeds the outstanding balance/i)

    await recordPayment(invoice.id, 646)
    const view = invoiceView(invoice.id)
    expect(view.balanceAmount).toBe(0)
    expect(view.paymentStatus).toBe('paid')
    await expect(recordPayment(invoice.id, 1)).rejects.toThrow(/exceeds the outstanding balance/i)
  })

  it('prevents duplicate payment records for a repeated submission', async () => {
    const { invoice } = await issueInvoice()
    const input = receiptInput(invoice.id, 1000, { idempotencyKey: 'invoice-form-entry-1' })

    const first = await paymentService.create(input)
    const countAfterFirst = snapshot().payments.length
    const second = await paymentService.create(input)

    expect(second.id).toBe(first.id)
    expect(second.paymentNumber).toBe(first.paymentNumber)
    expect(snapshot().payments.length).toBe(countAfterFirst)
    expect(getInvoicePaidAmount(snapshot().payments, invoice.id)).toBe(1000)
    expect(getInvoicePayments(snapshot().payments, invoice.id)).toHaveLength(1)
  })

  it('stores the receiving account separately from the method and accepts card payments', async () => {
    const { invoice } = await issueInvoice()

    const card = await recordPayment(invoice.id, 100, {
      method: 'card',
      accountId: 'acc_icici',
      transactionReference: 'CARD-8842',
    })
    expect(card.method).toBe('card')
    expect(card.accountId).toBe('acc_icici')

    const cash = await paymentService.create({
      direction: 'received',
      partyId: 'cus_001',
      referenceType: 'invoice',
      referenceId: invoice.id,
      referenceNumber: '',
      date: TODAY,
      amount: 100,
      method: 'cash',
      transactionReference: '',
      notes: '',
    })
    expect(cash.accountId).toBe('acc_cash')

    const upi = await paymentService.create({
      direction: 'received',
      partyId: 'cus_001',
      referenceType: 'invoice',
      referenceId: invoice.id,
      referenceNumber: '',
      date: TODAY,
      amount: 100,
      method: 'upi',
      transactionReference: 'UPI-DEFAULT',
      notes: '',
    })
    expect(upi.accountId).toBe('acc_hdfc')

    await expect(
      recordPayment(invoice.id, 100, { accountId: 'acc_missing', idempotencyKey: 'bad-account' }),
    ).rejects.toThrow(/valid receiving account/i)
  })

  it('updates the customer ledger, central payments module and sales report', async () => {
    const { invoice } = await issueInvoice()
    const before = snapshot()
    const beforeCustomer = buildCustomerViews(before.customers, before.invoices, before.payments).find(
      (customer) => customer.id === 'cus_001',
    )!
    const beforeReport = buildSalesReport(before.invoices, before.payments, TODAY)
    const beforeOtherCustomer = buildCustomerViews(
      before.customers,
      before.invoices,
      before.payments,
    ).find((customer) => customer.id === 'cus_002')!

    const payment = await recordPayment(invoice.id, 1000, {
      transactionReference: 'UPI-LEDGER-1',
      notes: 'Part payment at booking.',
    })

    const after = snapshot()
    const afterCustomer = buildCustomerViews(after.customers, after.invoices, after.payments).find(
      (customer) => customer.id === 'cus_001',
    )!
    const afterOtherCustomer = buildCustomerViews(
      after.customers,
      after.invoices,
      after.payments,
    ).find((customer) => customer.id === 'cus_002')!
    const afterReport = buildSalesReport(after.invoices, after.payments, TODAY)

    expect(afterCustomer.totalSales).toBe(beforeCustomer.totalSales)
    expect(afterCustomer.outstandingAmount).toBe(beforeCustomer.outstandingAmount - 1000)
    expect(afterOtherCustomer.outstandingAmount).toBe(beforeOtherCustomer.outstandingAmount)

    expect(afterReport.collected).toBe(beforeReport.collected + 1000)
    expect(afterReport.outstanding).toBe(beforeReport.outstanding - 1000)
    expect(afterReport.total).toBe(beforeReport.total)

    const stored = after.payments.find((item) => item.id === payment.id)
    expect(stored).toMatchObject({
      direction: 'received',
      referenceType: 'invoice',
      referenceId: invoice.id,
      referenceNumber: invoice.invoiceNumber,
      partyId: 'cus_001',
      accountId: 'acc_hdfc',
      transactionReference: 'UPI-LEDGER-1',
      notes: 'Part payment at booking.',
      amount: 1000,
    })
  })

  it('keeps payment history intact when a draft invoice is edited and locks issued invoices', async () => {
    const { invoice: paidInvoice } = await issueInvoice()
    const payment = await recordPayment(paidInvoice.id, 1000, { transactionReference: 'UPI-LOCK' })

    const draft = await invoiceService.create(invoiceInput({ invoiceNumber: 'INV-DRAFT-EDIT' }))
    await invoiceService.update(
      draft.id,
      invoiceInput({ invoiceNumber: 'INV-DRAFT-EDIT', invoiceDiscountPercent: 10 }),
    )

    const db = snapshot()
    const paidInvoicePayments = getInvoicePayments(db.payments, paidInvoice.id)
    expect(paidInvoicePayments).toHaveLength(1)
    expect(paidInvoicePayments[0].id).toBe(payment.id)
    expect(paidInvoicePayments[0].amount).toBe(1000)

    const draftView = invoiceView(draft.id)
    expect(draftView.paidAmount).toBe(0)
    expect(draftView.totals.grandTotal).not.toBe(2646)

    await expect(invoiceService.update(paidInvoice.id, invoiceInput())).rejects.toThrow(/only draft/i)
    await expect(recordPayment(draft.id, 100)).rejects.toThrow(/only be recorded against issued invoices/i)
  })

  it('provides paid amount, balance, status and payment references for the invoice preview', async () => {
    const { invoice } = await issueInvoice()
    await recordPayment(invoice.id, 646, {
      method: 'cash',
      accountId: 'acc_cash',
      transactionReference: '',
      notes: 'Cash counter receipt.',
    })

    const db = snapshot()
    const view = invoiceView(invoice.id)
    const payments = getInvoicePayments(db.payments, invoice.id)

    expect(view.paidAmount).toBe(646)
    expect(view.balanceAmount).toBe(2000)
    expect(INVOICE_PAYMENT_STATUS_LABELS[view.paymentStatus]).toBe('Partially Paid')
    expect(payments).toHaveLength(1)
    expect(payments[0]).toMatchObject({
      method: 'cash',
      accountId: 'acc_cash',
      transactionReference: '',
      notes: 'Cash counter receipt.',
    })
  })
})

function pendingEntry(amount: string, overrides: Partial<PaymentEntryValues> = {}): PaymentEntryValues {
  return {
    ...createPaymentEntry('upi'),
    amount,
    date: TODAY,
    transactionReference: 'UPI-INITIAL',
    ...overrides,
  }
}

async function createCeramicTileInvoice() {
  const input = invoiceInput({
    items: [line('prd_003', 10)],
    invoiceDiscountPercent: 0,
  })
  const invoice = await invoiceService.create(input)
  const totals = calculateDocument(invoice.items, {
    supplyType: invoice.supplyType,
    invoiceDiscountPercent: invoice.invoiceDiscountPercent,
  })
  return { invoice, totals }
}

async function postStagedInstallments(
  invoiceId: string,
  amounts: readonly number[],
  grandTotal: number,
) {
  let received = 0
  const staged = amounts.map((amount, index) => {
    const entry = pendingEntry(String(amount))
    const settlement = calculatePaymentSettlement(grandTotal, received)
    expect(validatePaymentEntry(entry, settlement)).toEqual({})
    received = received + amount
    return createStagedPayment(entry, `invoice-form-entry-${index + 1}`)
  })
  await postInvoicePayments({ invoiceId, customerId: 'cus_001', payments: staged })
  return staged
}

describe('initial payment entered during invoice creation', () => {
  it('reproduces the reported ₹9,204 invoice with a ₹5,000 initial payment', async () => {
    const { invoice, totals } = await createCeramicTileInvoice()
    expect(invoice.invoiceNumber).toBe('INV-2026-0151')
    expect(totals.taxableAmount).toBe(7800)
    expect(totals.grandTotal).toBe(9204)

    const entry = pendingEntry('5000')
    expect(hasPendingPaymentEntry(entry)).toBe(true)

    const staged = createStagedPayment(entry, 'initial-entry-1')
    expect(Object.keys(validatePaymentEntry(entry, calculatePaymentSettlement(9204, 0)))).toHaveLength(0)

    await invoiceService.setStatus(invoice.id, 'issued')
    await postInvoicePayments({
      invoiceId: invoice.id,
      customerId: 'cus_001',
      payments: [staged],
    })

    const view = invoiceView(invoice.id)
    expect(view.customerName).toBe('Sharma Hardware & Sanitary')
    expect(view.totals.grandTotal).toBe(9204)
    expect(view.paidAmount).toBe(5000)
    expect(view.balanceAmount).toBe(4204)
    expect(view.paymentStatus).toBe('partially-paid')
    expect(INVOICE_PAYMENT_STATUS_LABELS[view.paymentStatus]).toBe('Partially Paid')

    const receipts = getInvoicePayments(snapshot().payments, invoice.id)
    expect(receipts).toHaveLength(1)
    expect(receipts[0]).toMatchObject({
      status: 'COMPLETED',
      direction: 'received',
      partyType: 'customer',
      partyId: 'cus_001',
      referenceType: 'invoice',
      referenceId: invoice.id,
      referenceNumber: 'INV-2026-0151',
      amount: 5000,
      method: 'upi',
      accountId: 'acc_hdfc',
      transactionReference: 'UPI-INITIAL',
      idempotencyKey: 'initial-entry-1',
    })
  })

  it('leaves an invoice unpaid when the initial payment amount is zero or untouched', async () => {
    const { invoice, totals } = await createCeramicTileInvoice()
    await invoiceService.setStatus(invoice.id, 'issued')

    expect(hasPendingPaymentEntry(pendingEntry('0'))).toBe(false)
    expect(hasPendingPaymentEntry(pendingEntry(''))).toBe(false)
    expect(hasPendingPaymentEntry(pendingEntry('   '))).toBe(false)

    const view = invoiceView(invoice.id)
    expect(totals.grandTotal).toBe(9204)
    expect(view.paidAmount).toBe(0)
    expect(view.balanceAmount).toBe(9204)
    expect(view.paymentStatus).toBe('issued')
    expect(getInvoicePayments(snapshot().payments, invoice.id)).toHaveLength(0)
  })

  it('settles the full invoice with one initial payment for the full total', async () => {
    const { invoice, totals } = await createCeramicTileInvoice()
    await invoiceService.setStatus(invoice.id, 'issued')
    await postStagedInstallments(invoice.id, [totals.grandTotal], totals.grandTotal)

    const view = invoiceView(invoice.id)
    expect(view.paidAmount).toBe(9204)
    expect(view.balanceAmount).toBe(0)
    expect(view.paymentStatus).toBe('paid')
    expect(getInvoicePayments(snapshot().payments, invoice.id)).toHaveLength(1)
  })

  it('settles an invoice through multiple installments with the same shared ledger', async () => {
    const { invoice, totals } = await createCeramicTileInvoice()
    await invoiceService.setStatus(invoice.id, 'issued')
    await postStagedInstallments(invoice.id, [5000, 2000, 2204], totals.grandTotal)

    const view = invoiceView(invoice.id)
    expect(view.paidAmount).toBe(9204)
    expect(view.balanceAmount).toBe(0)
    expect(view.paymentStatus).toBe('paid')
    expect(getInvoicePayments(snapshot().payments, invoice.id)).toHaveLength(3)
  })

  it('does not duplicate a receipt when posting is retried after a partial failure', async () => {
    const { invoice, totals } = await createCeramicTileInvoice()
    await invoiceService.setStatus(invoice.id, 'issued')

    const firstEntry = createStagedPayment(pendingEntry('5000'), 'retry-entry-1')
    const secondEntry = createStagedPayment(pendingEntry('4204'), 'retry-entry-2')

    const firstPass = await postInvoicePayments({
      invoiceId: invoice.id,
      customerId: 'cus_001',
      payments: [firstEntry],
    })
    const retryPass = await postInvoicePayments({
      invoiceId: invoice.id,
      customerId: 'cus_001',
      payments: [firstEntry, secondEntry],
    })

    expect(retryPass[0].id).toBe(firstPass[0].id)
    expect(totals.grandTotal).toBe(9204)
    expect(getInvoicePayments(snapshot().payments, invoice.id)).toHaveLength(2)
    expect(invoiceView(invoice.id).paidAmount).toBe(9204)
    expect(invoiceView(invoice.id).paymentStatus).toBe('paid')
  })

  it('recovers from a mid-run payment failure without duplicating the first receipt', async () => {
    const { invoice } = await createCeramicTileInvoice()
    await invoiceService.setStatus(invoice.id, 'issued')

    const first = createStagedPayment(pendingEntry('5000'), 'partial-entry-1')
    const rejected = createStagedPayment(pendingEntry('5000'), 'partial-entry-2')

    await expect(
      postInvoicePayments({
        invoiceId: invoice.id,
        customerId: 'cus_001',
        payments: [first, rejected],
      }),
    ).rejects.toThrow(/exceeds the outstanding balance/i)

    const postedBeforeRetry = getInvoicePayments(snapshot().payments, invoice.id)
    expect(postedBeforeRetry).toHaveLength(1)
    expect(invoiceView(invoice.id).paidAmount).toBe(5000)
    expect(invoiceView(invoice.id).paymentStatus).toBe('partially-paid')

    const corrected = createStagedPayment(pendingEntry('4204'), 'partial-entry-2-retry')
    const retried = await postInvoicePayments({
      invoiceId: invoice.id,
      customerId: 'cus_001',
      payments: [first, corrected],
    })

    expect(retried[0].id).toBe(postedBeforeRetry[0].id)
    expect(getInvoicePayments(snapshot().payments, invoice.id)).toHaveLength(2)
    expect(invoiceView(invoice.id).paidAmount).toBe(9204)
    expect(invoiceView(invoice.id).paymentStatus).toBe('paid')
  })

  it('validates invalid payment entries before an invoice can be saved', () => {
    const open = calculatePaymentSettlement(9204, 0)
    const partial = calculatePaymentSettlement(9204, 5000)
    const settled = calculatePaymentSettlement(9204, 9204)

    expect(validatePaymentEntry(pendingEntry(''), open).amount).toMatch(/Enter the amount received/)
    expect(validatePaymentEntry(pendingEntry('abc'), open).amount).toMatch(/Enter the amount received/)
    expect(validatePaymentEntry(pendingEntry('-5'), open).amount).toMatch(/cannot be negative/i)
    expect(validatePaymentEntry(pendingEntry('0'), open).amount).toMatch(/greater than zero/i)
    expect(validatePaymentEntry(pendingEntry('9204.01'), open).amount).toMatch(/cannot exceed/i)
    expect(validatePaymentEntry(pendingEntry('4204.01'), partial).amount).toMatch(/cannot exceed/i)
    expect(validatePaymentEntry(pendingEntry('100'), settled).amount).toMatch(/fully settled/i)
    expect(validatePaymentEntry(pendingEntry('5000', { date: '' }), open).date).toMatch(/required/i)
    expect(validatePaymentEntry(pendingEntry('5000', { date: '2026-02-30' }), open).date).toMatch(/valid payment date/i)
    expect(validatePaymentEntry(pendingEntry('5000', { date: '26-12-2026' }), open).date).toMatch(/valid payment date/i)
    expect(
      validatePaymentEntry(
        pendingEntry('5000', { method: 'crypto' as PaymentMethod }),
        open,
      ).method,
    ).toMatch(/valid payment method/i)
    expect(
      validatePaymentEntry(pendingEntry('5000', { accountId: 'acc_missing' }), open).accountId,
    ).toMatch(/receiving account/i)
  })

  it('rejects invalid payment dates and methods in the payment service', async () => {
    const { invoice } = await createCeramicTileInvoice()
    await invoiceService.setStatus(invoice.id, 'issued')

    await expect(recordPayment(invoice.id, 100, { date: 'not-a-date' })).rejects.toThrow(
      /date is invalid/i,
    )
    await expect(
      recordPayment(invoice.id, 100, { method: 'crypto' as PaymentMethod }),
    ).rejects.toThrow(/valid payment method/i)
    expect(getInvoicePayments(snapshot().payments, invoice.id)).toHaveLength(0)
  })

  it('counts only completed ledger entries toward received amount and invoice status', async () => {
    const { invoice } = await createCeramicTileInvoice()
    await invoiceService.setStatus(invoice.id, 'issued')

    const seed = snapshot().payments[0]
    const pending = {
      ...seed,
      id: 'pay_pending_test',
      paymentNumber: 'PAY-TEST-PENDING',
      direction: 'received',
      partyType: 'customer',
      partyId: 'cus_001',
      referenceType: 'invoice',
      referenceId: invoice.id,
      referenceNumber: invoice.invoiceNumber,
      amount: 5000,
      method: 'upi',
      accountId: 'acc_hdfc',
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    } satisfies Payment

    mockDb.mutate((draft) => {
      draft.payments.push(pending)
    })
    expect(getInvoicePaidAmount(snapshot().payments, invoice.id)).toBe(0)
    expect(invoiceView(invoice.id).paymentStatus).toBe('issued')

    mockDb.mutate((draft) => {
      const stored = draft.payments.find((payment) => payment.id === pending.id)
      if (stored) stored.status = 'REVERSED'
    })
    expect(getInvoicePaidAmount(snapshot().payments, invoice.id)).toBe(0)

    mockDb.mutate((draft) => {
      const stored = draft.payments.find((payment) => payment.id === pending.id)
      if (stored) stored.status = 'COMPLETED'
    })
    expect(getInvoicePaidAmount(snapshot().payments, invoice.id)).toBe(5000)
    expect(invoiceView(invoice.id).paidAmount).toBe(5000)
    expect(invoiceView(invoice.id).paymentStatus).toBe('partially-paid')
  })

  it('synchronises customer ledger and reports from the posted initial payment', async () => {
    const before = snapshot()
    const beforeCustomer = buildCustomerViews(before.customers, before.invoices, before.payments).find(
      (customer) => customer.id === 'cus_001',
    )!
    const beforeReport = buildSalesReport(before.invoices, before.payments, TODAY)

    const { invoice, totals } = await createCeramicTileInvoice()
    await invoiceService.setStatus(invoice.id, 'issued')
    await postStagedInstallments(invoice.id, [5000], totals.grandTotal)

    const after = snapshot()
    const afterCustomer = buildCustomerViews(after.customers, after.invoices, after.payments).find(
      (customer) => customer.id === 'cus_001',
    )!
    const afterReport = buildSalesReport(after.invoices, after.payments, TODAY)

    expect(afterCustomer.totalSales).toBe(beforeCustomer.totalSales + 9204)
    expect(afterCustomer.outstandingAmount).toBe(beforeCustomer.outstandingAmount + 4204)
    expect(afterReport.collected).toBe(beforeReport.collected + 5000)
    expect(afterReport.outstanding).toBe(beforeReport.outstanding + 4204)
  })
})
