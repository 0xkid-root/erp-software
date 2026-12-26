import type { Metadata } from 'next'
import { PayslipsPage } from '@/features/staff'

export const metadata: Metadata = { title: 'Payslips', description: 'Employee payslips and printable salary slips.' }
export default function Page() { return <PayslipsPage /> }
