import type { Metadata } from 'next'
import { AttendancePage } from '@/features/staff'

export const metadata: Metadata = { title: 'Attendance', description: 'Employee attendance and check-in/out records.' }
export default function Page() { return <AttendancePage /> }
