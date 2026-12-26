import type { Metadata } from 'next'
import { LeavesPage } from '@/features/staff'

export const metadata: Metadata = { title: 'Leave Management', description: 'Employee leave requests and approvals.' }
export default function Page() { return <LeavesPage /> }
