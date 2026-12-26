import type { Metadata } from 'next'
import { HrReportsPage } from '@/features/staff'

export const metadata: Metadata = { title: 'HR Reports', description: 'HR, attendance, payroll and expense reports.' }
export default function Page() { return <HrReportsPage /> }
