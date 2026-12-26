import type { Metadata } from 'next'
import { PayrollPage } from '@/features/staff'

export const metadata: Metadata = { title: 'Payroll', description: 'Monthly payroll generation and salary calculations.' }
export default function Page() { return <PayrollPage /> }
