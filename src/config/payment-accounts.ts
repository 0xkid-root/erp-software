import type {
  PaymentAccount,
  PaymentMethod,
} from '@/features/payments/types/payment.types'

/**
 * Receiving accounts for the mock payment ledger. A real backend should load
 * these from the business's cash and bank account masters; for the frontend
 * prototype they are static configuration shared by every payment form.
 */
export const PAYMENT_ACCOUNTS: readonly PaymentAccount[] = [
  { id: 'acc_cash', name: 'Cash in Hand', type: 'cash' },
  { id: 'acc_hdfc', name: 'HDFC Bank — Current Account', type: 'bank' },
  { id: 'acc_icici', name: 'ICICI Bank — Current Account', type: 'bank' },
]

const CASH_ACCOUNT_ID = 'acc_cash'
const BANK_ACCOUNT_ID = 'acc_hdfc'

export function getPaymentAccount(accountId: string): PaymentAccount | undefined {
  return PAYMENT_ACCOUNTS.find((account) => account.id === accountId)
}

/** Suggests a receiving account for a payment method without hiding the choice. */
export function getDefaultPaymentAccountId(method: PaymentMethod): string {
  return method === 'cash' ? CASH_ACCOUNT_ID : BANK_ACCOUNT_ID
}
