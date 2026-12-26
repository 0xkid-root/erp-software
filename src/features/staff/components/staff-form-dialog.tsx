'use client'

import { useState } from 'react'
import { z } from 'zod'

import { InlineAlert } from '@/common/components/data'
import { Field } from '@/common/components/forms'
import { Button } from '@/common/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/common/components/ui/dialog'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { useZodForm } from '@/common/hooks/use-zod-form'
import { todayISO } from '@/common/utils'

import { staffService } from '../services/staff.service'
import {
  EMPLOYMENT_TYPE_LABELS,
  SALARY_TYPE_LABELS,
  STAFF_ROLE_LABELS,
  STAFF_ROLE_PERMISSIONS,
  type EmploymentType,
  type SalaryType,
  type StaffMember,
  type StaffRole,
} from '../types/staff.types'

const staffFormSchema = z.object({
  name: z.string().trim().min(2, 'Employee name is required'),
  mobile: z.string().trim().refine((value) => {
    const digits = value.replace(/\D/g, '')
    return digits.length >= 10 && digits.length <= 12
  }, 'Enter a valid 10-digit mobile number'),
  email: z.string().trim().refine((value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), 'Enter a valid email address'),
  role: z.enum(['business-owner', 'manager', 'accountant', 'sales-staff', 'inventory-staff']),
  status: z.enum(['active', 'inactive']),
  joinedAt: z.string().min(1, 'Joining date is required'),
  designation: z.string().trim(),
  department: z.string().trim(),
  employmentType: z.enum(['full-time', 'part-time', 'contract', 'daily-wage']),
  salaryType: z.enum(['monthly', 'daily']),
  salaryAmount: z.coerce.number().min(0, 'Salary cannot be negative'),
  workLocation: z.string().trim(),
  emergencyContact: z.string().trim(),
})

type StaffFormValues = z.infer<typeof staffFormSchema>

export interface StaffFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  member: StaffMember | null
}

export function StaffFormDialog({ open, onOpenChange, member }: StaffFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{member ? 'Edit employee' : 'Add employee'}</DialogTitle>
          <DialogDescription>
            Employee profile and role. Salary details should only be managed by authorized users. Real authorization will be enforced by backend later.
          </DialogDescription>
        </DialogHeader>
        {open ? <StaffForm member={member} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function StaffForm({ member, onDone }: { member: StaffMember | null; onDone: () => void }) {
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const form = useZodForm<StaffFormValues>(
    {
      name: member?.name ?? '',
      mobile: member?.mobile ?? '',
      email: member?.email ?? '',
      role: member?.role ?? 'sales-staff',
      status: member?.status ?? 'active',
      joinedAt: member?.joinedAt ?? todayISO(),
      designation: member?.designation ?? '',
      department: member?.department ?? '',
      employmentType: member?.employmentType ?? 'full-time',
      salaryType: member?.salaryType ?? 'monthly',
      salaryAmount: member?.salaryAmount ?? 0,
      workLocation: member?.workLocation ?? '',
      emergencyContact: member?.emergencyContact ?? '',
    },
    staffFormSchema,
  )
  const { values, setField, errors } = form

  const submit = form.handleSubmit(async (data) => {
    setSubmitError(null)
    setIsSaving(true)
    try {
      const payload = { ...data, salaryAmount: Number(data.salaryAmount) || 0 }
      if (member) await staffService.update(member.id, payload)
      else await staffService.create(payload)
      onDone()
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to save employee.')
    } finally {
      setIsSaving(false)
    }
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {submitError ? <InlineAlert tone="error">{submitError}</InlineAlert> : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Employee name" htmlFor="staff-name" required error={errors.name}>
          <Input id="staff-name" value={values.name} onChange={(e) => setField('name', e.target.value)} />
        </Field>
        <Field label="Joining date" htmlFor="staff-joined" required error={errors.joinedAt}>
          <Input id="staff-joined" type="date" value={values.joinedAt} onChange={(e) => setField('joinedAt', e.target.value)} />
        </Field>
        <Field label="Mobile number" htmlFor="staff-mobile" required error={errors.mobile}>
          <Input id="staff-mobile" type="tel" value={values.mobile} onChange={(e) => setField('mobile', e.target.value)} placeholder="+91 9XXXXXXXXX" />
        </Field>
        <Field label="Email" htmlFor="staff-email" required error={errors.email}>
          <Input id="staff-email" type="email" value={values.email} onChange={(e) => setField('email', e.target.value)} />
        </Field>
        <Field label="Role" htmlFor="staff-role" required error={errors.role}>
          <NativeSelect id="staff-role" value={values.role} onChange={(e) => setField('role', e.target.value as StaffRole)}>
            {(Object.keys(STAFF_ROLE_LABELS) as StaffRole[]).map((role) => (
              <option key={role} value={role}>{STAFF_ROLE_LABELS[role]}</option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Status" htmlFor="staff-status" required error={errors.status}>
          <NativeSelect id="staff-status" value={values.status} onChange={(e) => setField('status', e.target.value as 'active' | 'inactive')}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </NativeSelect>
        </Field>
        <Field label="Designation" htmlFor="staff-designation" error={errors.designation}>
          <Input id="staff-designation" value={values.designation} onChange={(e) => setField('designation', e.target.value)} placeholder="e.g. Sales Executive" />
        </Field>
        <Field label="Department" htmlFor="staff-department" error={errors.department}>
          <Input id="staff-department" value={values.department} onChange={(e) => setField('department', e.target.value)} placeholder="e.g. Sales" />
        </Field>
        <Field label="Employment type" htmlFor="staff-employment" error={errors.employmentType}>
          <NativeSelect id="staff-employment" value={values.employmentType} onChange={(e) => setField('employmentType', e.target.value as EmploymentType)}>
            {(Object.keys(EMPLOYMENT_TYPE_LABELS) as EmploymentType[]).map((t) => (
              <option key={t} value={t}>{EMPLOYMENT_TYPE_LABELS[t]}</option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Work location" htmlFor="staff-location" error={errors.workLocation}>
          <Input id="staff-location" value={values.workLocation} onChange={(e) => setField('workLocation', e.target.value)} placeholder="Showroom / Godown" />
        </Field>
        <Field label="Salary type" htmlFor="staff-salary-type" error={errors.salaryType}>
          <NativeSelect id="staff-salary-type" value={values.salaryType} onChange={(e) => setField('salaryType', e.target.value as SalaryType)}>
            {(Object.keys(SALARY_TYPE_LABELS) as SalaryType[]).map((t) => (
              <option key={t} value={t}>{SALARY_TYPE_LABELS[t]}</option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={values.salaryType === 'daily' ? 'Daily wage (₹)' : 'Monthly salary (₹)'} htmlFor="staff-salary-amount" error={errors.salaryAmount}>
          <Input id="staff-salary-amount" type="number" min={0} value={values.salaryAmount} onChange={(e) => setField('salaryAmount', Number(e.target.value))} />
        </Field>
        <Field label="Emergency contact" htmlFor="staff-emergency" error={errors.emergencyContact} className="sm:col-span-2">
          <Input id="staff-emergency" value={values.emergencyContact} onChange={(e) => setField('emergencyContact', e.target.value)} placeholder="+91 9XXXXXXXXX" />
        </Field>
      </div>

      <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
        <p className="font-medium text-foreground">{STAFF_ROLE_LABELS[values.role]} permissions summary</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-4">
          {STAFF_ROLE_PERMISSIONS[values.role].map((permission) => <li key={permission}>{permission}</li>)}
        </ul>
      </div>

      <DialogFooter className="-mx-4 -mb-4">
        <Button type="button" variant="outline" onClick={onDone} disabled={isSaving}>Cancel</Button>
        <Button type="submit" disabled={isSaving}>{isSaving ? 'Saving...' : member ? 'Save changes' : 'Add employee'}</Button>
      </DialogFooter>
    </form>
  )
}
