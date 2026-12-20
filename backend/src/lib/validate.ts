import type { FusionObservationInput } from '../fusion.ts'

export class ValidationError extends Error {
  code: string
  details?: unknown
  status = 400
  constructor(code: string, message: string, details?: unknown) {
    super(message)
    this.code = code
    this.details = details
  }
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const ALLOWED_CONDITIONS = new Set(['clear', 'reduced', 'dense', 'unknown'])
const ALLOWED_SOURCES = new Set(['camera', 'driver', 'weather'])

export function parseAssessBody(body: unknown): { segmentId: string; observations: FusionObservationInput[]; now?: string | number } {
  if (!isObject(body)) throw new ValidationError('invalid_body', 'Request body must be a JSON object.')
  const segmentId = body.segmentId
  if (typeof segmentId !== 'string' || segmentId.trim().length === 0) {
    throw new ValidationError('invalid_segment_id', 'segmentId is required and must be a non-empty string.')
  }
  const observations = body.observations
  if (!Array.isArray(observations)) {
    throw new ValidationError('invalid_observations', 'observations must be an array.')
  }
  const normalized: FusionObservationInput[] = observations.map((o, i) => {
    if (!isObject(o)) throw new ValidationError('invalid_observation', `observations[${i}] must be an object.`)
    const obs: FusionObservationInput = {}
    if ('id' in o) {
      if (typeof o.id !== 'string' || !o.id.trim()) throw new ValidationError('invalid_observation', `observations[${i}].id must be a non-empty string.`)
      obs.id = o.id
    }
    obs.segmentId = typeof o.segmentId === 'string' ? o.segmentId : segmentId
    if (obs.segmentId !== segmentId) {
      throw new ValidationError('segment_mismatch', `observations[${i}].segmentId must match request segmentId.`)
    }
    if (typeof o.condition !== 'string' || !ALLOWED_CONDITIONS.has(o.condition)) {
      throw new ValidationError('invalid_observation', `observations[${i}].condition must be clear|reduced|dense|unknown.`)
    }
    obs.condition = o.condition
    if (typeof o.sourceType !== 'string' || !ALLOWED_SOURCES.has(o.sourceType)) {
      throw new ValidationError('invalid_observation', `observations[${i}].sourceType must be camera|driver|weather.`)
    }
    obs.sourceType = o.sourceType
    if ('sourceId' in o) {
      if (typeof o.sourceId !== 'string' || !o.sourceId.trim()) throw new ValidationError('invalid_observation', `observations[${i}].sourceId must be a non-empty string when provided.`)
      obs.sourceId = o.sourceId
    }
    if (typeof o.reliability !== 'number' || !Number.isFinite(o.reliability) || o.reliability < 0 || o.reliability > 100) {
      throw new ValidationError('invalid_observation', `observations[${i}].reliability must be a number 0-100.`)
    }
    obs.reliability = o.reliability
    if (typeof o.confidence !== 'number' || !Number.isFinite(o.confidence) || o.confidence < 0 || o.confidence > 100) {
      throw new ValidationError('invalid_observation', `observations[${i}].confidence must be a number 0-100.`)
    }
    obs.confidence = o.confidence
    if (typeof o.observedAt !== 'string' && typeof o.observedAt !== 'number') {
      throw new ValidationError('invalid_observation', `observations[${i}].observedAt must be an ISO string or epoch ms.`)
    }
    const t = typeof o.observedAt === 'number' ? o.observedAt : Date.parse(o.observedAt)
    if (!Number.isFinite(t) || Number.isNaN(t)) throw new ValidationError('invalid_observation', `observations[${i}].observedAt is not a valid timestamp.`)
    obs.observedAt = o.observedAt
    return obs
  })

  let now: string | number | undefined
  if ('now' in body && body.now !== undefined) {
    if (typeof body.now !== 'string' && typeof body.now !== 'number') {
      throw new ValidationError('invalid_now', 'now must be an ISO string or epoch ms.')
    }
    const t = typeof body.now === 'number' ? body.now : Date.parse(body.now)
    if (!Number.isFinite(t) || Number.isNaN(t)) throw new ValidationError('invalid_now', 'now is not a valid timestamp.')
    now = body.now
  }
  return { segmentId: segmentId.trim(), observations: normalized, now }
}

export function parseSegmentId(param: unknown): string {
  if (typeof param !== 'string' || param.trim().length === 0) {
    throw new ValidationError('invalid_segment_id', 'segmentId path parameter is required.')
  }
  return param.trim()
}
