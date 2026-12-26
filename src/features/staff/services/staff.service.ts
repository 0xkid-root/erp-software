import { todayISO } from '@/common/utils/date'
import { mockDb } from '@/mocks/db'
import { createMockId } from '@/services/mock-store'

import { STAFF_ROLE_LABELS, type StaffInput, type StaffMember } from '../types/staff.types'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateInput(input: StaffInput) {
  if (input.name.trim().length < 2) throw new Error('Employee name is required.')
  const digits = input.mobile.replace(/\D/g, '')
  if (digits.length < 10 || digits.length > 12) {
    throw new Error('Enter a valid 10-digit mobile number.')
  }
  if (!EMAIL_PATTERN.test(input.email.trim())) {
    throw new Error('Enter a valid email address.')
  }
  if (!(input.role in STAFF_ROLE_LABELS)) {
    throw new Error('Select a valid staff role.')
  }
  if (input.salaryAmount !== undefined && input.salaryAmount !== null && Number(input.salaryAmount) < 0) {
    throw new Error('Salary amount cannot be negative.')
  }
}

function countActiveOwners(members: readonly StaffMember[]): number {
  return members.filter((member) => member.role === 'business-owner' && member.status === 'active')
    .length
}

/**
 * Staff service — frontend-only role examples. This is not real authorization;
 * a backend must enforce every permission later.
 */
export const staffService = {
  async create(input: StaffInput): Promise<StaffMember> {
    const member: StaffMember = {
      ...input,
      name: input.name.trim(),
      mobile: input.mobile.trim(),
      email: input.email.trim().toLowerCase(),
      designation: input.designation?.trim() || undefined,
      department: input.department?.trim() || undefined,
      workLocation: input.workLocation?.trim() || undefined,
      emergencyContact: input.emergencyContact?.trim() || undefined,
      salaryAmount: input.salaryAmount ? Number(input.salaryAmount) : undefined,
      id: createMockId('stf'),
      joinedAt: input.joinedAt || todayISO(),
    }

    mockDb.mutate((draft) => {
      validateInput(member)
      if (draft.staff.some((item) => item.email.toLowerCase() === member.email)) {
        throw new Error('A staff member with this email already exists.')
      }
      draft.staff.push(member)
    })

    return member
  },

  async update(id: string, input: StaffInput): Promise<StaffMember> {
    let updated: StaffMember | undefined
    mockDb.mutate((draft) => {
      const index = draft.staff.findIndex((member) => member.id === id)
      if (index === -1) throw new Error('Staff member not found.')
      const normalized: StaffInput = {
        ...input,
        name: input.name.trim(),
        mobile: input.mobile.trim(),
        email: input.email.trim().toLowerCase(),
        designation: input.designation?.trim() || undefined,
        department: input.department?.trim() || undefined,
        workLocation: input.workLocation?.trim() || undefined,
        emergencyContact: input.emergencyContact?.trim() || undefined,
        salaryAmount: input.salaryAmount ? Number(input.salaryAmount) : undefined,
      }
      validateInput(normalized)
      if (
        draft.staff.some(
          (member) => member.id !== id && member.email.toLowerCase() === normalized.email,
        )
      ) {
        throw new Error('A staff member with this email already exists.')
      }
      const current = draft.staff[index]
      const stillActiveOwner =
        normalized.role === 'business-owner' && normalized.status === 'active'
      if (
        current.role === 'business-owner' &&
        current.status === 'active' &&
        !stillActiveOwner &&
        countActiveOwners(draft.staff) <= 1
      ) {
        throw new Error('At least one active business owner must remain on the account.')
      }
      draft.staff[index] = { ...current, ...normalized }
      updated = draft.staff[index]
    })
    if (!updated) throw new Error('Staff update failed.')
    return updated
  },

  async toggleStatus(id: string): Promise<StaffMember> {
    let updated: StaffMember | undefined
    mockDb.mutate((draft) => {
      const index = draft.staff.findIndex((member) => member.id === id)
      if (index === -1) throw new Error('Staff member not found.')
      const current = draft.staff[index]
      const nextStatus = current.status === 'active' ? 'inactive' : 'active'
      if (
        current.role === 'business-owner' &&
        current.status === 'active' &&
        nextStatus === 'inactive' &&
        countActiveOwners(draft.staff) <= 1
      ) {
        throw new Error('At least one active business owner must remain on the account.')
      }
      draft.staff[index] = { ...current, status: nextStatus }
      updated = draft.staff[index]
    })
    if (!updated) throw new Error('Staff status update failed.')
    return updated
  },

  async remove(id: string): Promise<void> {
    mockDb.mutate((draft) => {
      const member = draft.staff.find((item) => item.id === id)
      if (!member) throw new Error('Staff member not found.')
      if (
        member.role === 'business-owner' &&
        member.status === 'active' &&
        countActiveOwners(draft.staff) <= 1
      ) {
        throw new Error('The only active business owner cannot be removed.')
      }
      draft.staff = draft.staff.filter((item) => item.id !== id)
    })
  },
}
