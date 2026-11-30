import { apiFetch } from './client'
import type { Member } from '@mtv-einteilung/shared-types'
import type { CreateMemberRequest, UpdateMemberRequest } from '@mtv-einteilung/shared-types/dto'

export function fetchMembers(): Promise<Member[]> {
  return apiFetch<Member[]>('/api/members')
}

export function createMember(name: string): Promise<Member> {
  const body: CreateMemberRequest = { name }
  return apiFetch<Member>('/api/members', { method: 'POST', body: JSON.stringify(body) })
}

export function updateMember(id: string, patch: UpdateMemberRequest): Promise<Member> {
  return apiFetch<Member>(`/api/members/${id}`, { method: 'PATCH', body: JSON.stringify(patch) })
}
