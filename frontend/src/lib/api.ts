const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
const base = env?.VITE_API_BASE_URL ?? 'http://localhost:3001'

export class ApiError extends Error {
  status: number
  code?: string
  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })
  const text = await res.text()
  let data: unknown
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  if (!res.ok) {
    const err = data as { error?: { message?: string; code?: string } } | null
    throw new ApiError(err?.error?.message ?? `Request failed (${res.status})`, res.status, err?.error?.code)
  }
  return data as T
}

export interface StoredAssessmentRecord<T> {
  segmentId: string
  assessment: T
  observationCount: number
  updatedAt: string
}

export function getApiBaseUrl(): string {
  return base
}

export async function postAssessment<TAssessment, TObservation>(body: {
  segmentId: string
  observations: TObservation[]
  now?: string | number
}): Promise<TAssessment> {
  return request<TAssessment>('/assessments', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export async function getSegmentAssessment<TAssessment>(segmentId: string): Promise<StoredAssessmentRecord<TAssessment>> {
  return request<StoredAssessmentRecord<TAssessment>>(`/segments/${encodeURIComponent(segmentId)}/assessment`)
}

export async function getHealth(): Promise<{ ok: boolean; service: string; time: string }> {
  return request('/health')
}
