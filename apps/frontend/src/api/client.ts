import type { ApiErrorBody } from '@mtv-einteilung/shared-types/dto'

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000'

export class ApiError extends Error {
  status: number
  body: ApiErrorBody | null

  constructor(status: number, body: ApiErrorBody | null) {
    super(body?.message ?? body?.error ?? `API-Fehler (${status})`)
    this.status = status
    this.body = body
  }
}

export async function apiFetch<T = void>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Mtv-Client': '1',
      ...init.headers,
    },
  })

  if (res.status === 204) {
    return undefined as T
  }

  const body = await res.json().catch(() => null)

  if (!res.ok) {
    throw new ApiError(res.status, body as ApiErrorBody | null)
  }

  return body as T
}
