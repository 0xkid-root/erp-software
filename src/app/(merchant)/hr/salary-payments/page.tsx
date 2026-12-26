import type { Metadata } from 'next'
import { SalaryPaymentsPage } from '@/features/staff'

export const metadata: Metadata = { title: 'Salary Payments', description: 'Salary payments, advances and outstanding balances.' }
export default function Page() { return <SalaryPaymentsPage /> }
