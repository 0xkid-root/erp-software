import type { Metadata } from 'next'
import { ExpensesPage } from '@/features/staff'

export const metadata: Metadata = { title: 'Business Expenses', description: 'Business operating expenses and categories.' }
export default function Page() { return <ExpensesPage /> }
