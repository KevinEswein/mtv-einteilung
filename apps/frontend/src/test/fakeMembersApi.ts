/**
 * In-memory Ersatz für src/api/members.ts in Tests (per `vi.mock('@/api/members', () =>
 * import('@/test/fakeMembersApi'))`) — spiegelt die Backend-Verträge (404 bei unbekannter Id),
 * ohne einen echten Server zu brauchen.
 */
import type { Member } from '@mtv-einteilung/shared-types'
import type { UpdateMemberRequest } from '@mtv-einteilung/shared-types/dto'
import { ApiError } from '@/api/client'

let members: Member[] = []

export function resetFakeMembersApi() {
  members = []
}

export async function fetchMembers(): Promise<Member[]> {
  return members.map((member) => ({ ...member }))
}

export async function createMember(name: string): Promise<Member> {
  const member: Member = { id: crypto.randomUUID(), name, archived: false }
  members.push(member)
  return { ...member }
}

export async function updateMember(id: string, patch: UpdateMemberRequest): Promise<Member> {
  const member = members.find((candidate) => candidate.id === id)
  if (!member) {
    throw new ApiError(404, { error: 'not_found' })
  }
  if (patch.name !== undefined) member.name = patch.name
  if (patch.archived !== undefined) member.archived = patch.archived
  return { ...member }
}
