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

import { staffService } from '../services/staff.service'
import {
  STAFF_ROLE_LABELS,
  STAFF_ROLE_PERMISSIONS,
  type StaffMember,
  type StaffRole,
} from '../types/staff.types'

const staffFormSchema = z.object({
  name: z.string().trim().min(2, 'Employee name is required'),
  mobile: z
    .string()
    .trim()
    .refine((value) => {
      const digits = value.replace(/\D/g, '')
      return digits.length >= 10 && digits.length <= 12
    }, 'Enter a valid 10-digit mobile number'),
  email: z
    .string()
    .trim()
    .refine((value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), 'Enter a valid email address'),
  role: z.enum(['business-owner', 'manager', 'accountant', 'sales-staff', 'inventory-staff']),
  status: z.enum(['active', 'inactive']),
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
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{member ? 'Edit staff member' : 'Add staff member'}</DialogTitle>
          <DialogDescription>
            Roles are frontend-only examples of permission sets. Real authorization will be enforced
            by the backend in a later phase.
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
    },
    staffFormSchema,
  )
  const { values, setField, errors } = form

  const submit = form.handleSubmit(async (data) => {
    setSubmitError(null)
    setIsSaving(true)
    try {
      if (member) {
        await staffService.update(member.id, data)
      } else {
        await staffService.create(data)
      }
      onDone()
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to save staff member.')
    } finally {
      setIsSaving(false)
    }
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {submitError ? <InlineAlert tone="error">{submitError}</InlineAlert> : null}
      <Field label="Employee name" htmlFor="staff-name" required error={errors.name}>
        <Input
          id="staff-name"
          value={values.name}
          onChange={(event) => setField('name', event.target.value)}
          placeholder="e.g. Pooja Choudhary"
        />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Mobile number" htmlFor="staff-mobile" required error={errors.mobile}>
          <Input
            id="staff-mobile"
            type="tel"
            value={values.mobile}
            onChange={(event) => setField('mobile', event.target.value)}
            placeholder="+91 98290 40404"
          />
        </Field>
        <Field label="Email" htmlFor="staff-email" required error={errors.email}>
          <Input
            id="staff-email"
            type="email"
            value={values.email}
            onChange={(event) => setField('email', event.target.value)}
            placeholder="name@shreeganeshtiles.example"
          />
        </Field>
        <Field label="Role" htmlFor="staff-role" required error={errors.role}>
          <NativeSelect
            id="staff-role"
            value={values.role}
            onChange={(event) => setField('role', event.target.value as StaffRole)}
          >
            {(Object.keys(STAFF_ROLE_LABELS) as StaffRole[]).map((role) => (
              <option key={role} value={role}>
                {STAFF_ROLE_LABELS[role]}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Status" htmlFor="staff-status" required error={errors.status}>
          <NativeSelect
            id="staff-status"
            value={values.status}
            onChange={(event) =>
              setField('status', event.target.value as StaffFormValues['status'])
            }
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </NativeSelect>
        </Field>
      </div>

      <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
        <p className="font-medium text-foreground">
          {STAFF_ROLE_LABELS[values.role]} permissions summary
        </p>
        <ul className="mt-1 list-disc space-y-0.5 pl-4">
          {STAFF_ROLE_PERMISSIONS[values.role].map((permission) => (
            <li key={permission}>{permission}</li>
          ))}
        </ul>
      </div>

      <DialogFooter className="-mx-4 -mb-4">
        <Button type="button" variant="outline" onClick={onDone} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? 'Saving…' : member ? 'Save changes' : 'Add staff member'}
        </Button>
      </DialogFooter>
    </form>
  )
}
