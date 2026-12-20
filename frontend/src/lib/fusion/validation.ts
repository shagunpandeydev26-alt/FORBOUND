import type { EvidenceSourceType, VisibilityCondition } from '../../types.ts'
import type {
  NormalizedObservation,
  RejectedObservation,
  ValidationOutcome,
} from './types.ts'

const VALID_CONDITIONS: VisibilityCondition[] = [
  'clear',
  'reduced',
  'dense',
  'unknown',
]

const VALID_SOURCE_TYPES: EvidenceSourceType[] = [
  'camera',
  'driver',
  'weather',
]

const isCondition = (value: unknown): value is VisibilityCondition =>
  typeof value === 'string' &&
  (VALID_CONDITIONS as string[]).includes(value)

const isSourceType = (value: unknown): value is EvidenceSourceType =>
  typeof value === 'string' &&
  (VALID_SOURCE_TYPES as string[]).includes(value)

/** Accepts ISO strings, epoch milliseconds and Date instances. */
export function parseTimestamp(value: unknown): number | null {
  if (value instanceof Date) {
    const time = value.getTime()
    return Number.isFinite(time) ? time : null
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const time = Date.parse(value)
    return Number.isNaN(time) ? null : time
  }
  return null
}

/** True only for finite numbers inside the inclusive 0-100 range. */
export function isValidPercent(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 100
  )
}

const reject = (
  id: string | null,
  code: RejectedObservation['code'],
  message: string,
): ValidationOutcome => ({ ok: false, rejection: { id, code, message } })

export interface ValidationContext {
  segmentId: string
  nowMs: number
  maxAgeMs: number
}

/**
 * Validates one raw observation and resolves its age.
 * Never throws: every failure becomes a structured rejection.
 */
export function validateObservation(
  raw: {
    id?: unknown
    segmentId?: unknown
    condition?: unknown
    sourceType?: unknown
    sourceId?: unknown
    reliability?: unknown
    confidence?: unknown
    observedAt?: unknown
  },
  context: ValidationContext,
): ValidationOutcome {
  const id =
    typeof raw.id === 'string' && raw.id.trim().length > 0
      ? raw.id.trim()
      : null

  if (!id) {
    return reject(null, 'missing_id', 'Observation is missing a stable id.')
  }
  if (typeof raw.segmentId !== 'string' || raw.segmentId.trim().length === 0) {
    return reject(id, 'missing_segment', 'Observation is missing a segment id.')
  }
  if (raw.segmentId !== context.segmentId) {
    return reject(
      id,
      'segment_mismatch',
      `Observation targets "${raw.segmentId}", not "${context.segmentId}".`,
    )
  }
  if (!isCondition(raw.condition)) {
    return reject(
      id,
      'invalid_condition',
      `Condition "${String(raw.condition)}" is not clear, reduced, dense or unknown.`,
    )
  }
  if (!isSourceType(raw.sourceType)) {
    return reject(
      id,
      'invalid_source_type',
      `Source type "${String(raw.sourceType)}" is not camera, driver or weather.`,
    )
  }
  if (!isValidPercent(raw.reliability)) {
    return reject(
      id,
      'invalid_reliability',
      'Reliability must be a finite number between 0 and 100.',
    )
  }
  if (!isValidPercent(raw.confidence)) {
    return reject(
      id,
      'invalid_confidence',
      'Confidence must be a finite number between 0 and 100.',
    )
  }

  const observedAtMs = parseTimestamp(raw.observedAt)
  if (observedAtMs === null) {
    return reject(
      id,
      'invalid_timestamp',
      'Observed timestamp is missing or cannot be parsed.',
    )
  }

  const warnings: string[] = []
  const rawAge = context.nowMs - observedAtMs
  let ageMs = rawAge
  if (rawAge < 0) {
    ageMs = 0
    warnings.push(
      `Observation ${id} has a future timestamp; its age was clamped to zero.`,
    )
  }

  if (ageMs > context.maxAgeMs) {
    return reject(
      id,
      'expired',
      `Observation is older than the ${Math.round(
        context.maxAgeMs / 3_600_000,
      )}h retention window.`,
    )
  }

  const providedSourceId =
    typeof raw.sourceId === 'string' && raw.sourceId.trim().length > 0
      ? raw.sourceId.trim()
      : null
  const sourceId = providedSourceId ?? `${raw.sourceType}:unspecified`
  if (providedSourceId === null) {
    warnings.push(
      `Observation ${id} has no source id; dedupe uses "${sourceId}".`,
    )
  }

  const observation: NormalizedObservation = {
    id,
    segmentId: context.segmentId,
    condition: raw.condition,
    sourceType: raw.sourceType,
    sourceId,
    reliability: raw.reliability,
    confidence: raw.confidence,
    observedAtMs,
    ageMs,
  }

  return { ok: true, observation, warnings }
}
