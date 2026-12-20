import { CONDITION_ORDER } from '../conditions.ts'
import { aggregateCondition } from './aggregate.ts'
import { calculateConfidence } from './confidence.ts'
import { resolveFusionConfig } from './config.ts'
import { dedupeObservations } from './dedupe.ts'
import { buildExplanation } from './explain.ts'
import type { VisibilityCondition } from '../../types.ts'
import type {
  FusionAssessment,
  FusionConflict,
  FusionRequest,
  NormalizedObservation,
  RejectedObservation,
} from './types.ts'
import { validateObservation } from './validation.ts'
import { weighObservations } from './weighting.ts'

/** Resolves the assessment clock; invalid values fall back to the clock. */
export function resolveAssessmentNow(
  value?: number | Date | string,
): number {
  if (value === undefined) return Date.now()
  if (value instanceof Date) {
    const time = value.getTime()
    return Number.isFinite(time) ? time : Date.now()
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : Date.now()
  }
  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? Date.now() : parsed
}

/**
 * Deterministic evidence fusion for one road segment.
 *
 * Pipeline: validate -> dedupe -> weight -> aggregate -> confidence ->
 * explain. The function is pure with respect to its inputs (the clock is
 * injectable) and never throws on malformed evidence.
 */
export function fuseSegmentAssessment(
  request: FusionRequest,
): FusionAssessment {
  const config = resolveFusionConfig(request.config)
  const nowMs = resolveAssessmentNow(request.now)

  const rejected: RejectedObservation[] = []
  const warnings: string[] = []
  const valid: NormalizedObservation[] = []

  for (const raw of request.observations) {
    const outcome = validateObservation(raw, {
      segmentId: request.segmentId,
      nowMs,
      maxAgeMs: config.maxAgeMs,
    })
    if (outcome.ok) {
      valid.push(outcome.observation)
      warnings.push(...outcome.warnings)
    } else {
      rejected.push(outcome.rejection)
    }
  }

  const { kept, duplicates } = dedupeObservations(
    valid,
    config.duplicateWindowMs,
  )

  const contributing = weighObservations(kept, {
    tauMs: config.freshnessTauMs,
    staleAfterMs: config.staleAfterMs,
  })

  const aggregation = aggregateCondition(contributing, config)

  const confidenceResult = calculateConfidence({
    contributions: contributing,
    selectedCondition: aggregation.condition,
    supportingWeight: aggregation.supportingWeight,
    totalInformativeWeight: aggregation.totalInformativeWeight,
    unknownWeight: aggregation.unknownWeight,
    config,
  })

  const totalUsable =
    aggregation.totalInformativeWeight + aggregation.unknownWeight
  const shareOf = (condition: VisibilityCondition): number => {
    const weight = aggregation.weightsByCondition[condition]
    if (condition === 'unknown') {
      return totalUsable > 0 ? weight / totalUsable : 0
    }
    return aggregation.totalInformativeWeight > 0
      ? weight / aggregation.totalInformativeWeight
      : 0
  }

  const conflicts: FusionConflict[] = CONDITION_ORDER.filter(
    (condition) =>
      condition !== aggregation.condition &&
      aggregation.weightsByCondition[condition] > 0,
  )
    .map((condition) => {
      const evidence = contributing.filter(
        (contribution) => contribution.condition === condition,
      )
      return {
        condition,
        weight: aggregation.weightsByCondition[condition],
        share: shareOf(condition),
        observationCount: evidence.length,
        evidenceIds: evidence.map((contribution) => contribution.id),
      }
    })
    .sort((a, b) => b.weight - a.weight)

  const staleObservations = contributing.filter(
    (contribution) => contribution.stale,
  ).length

  const sourceClasses = new Set(
    contributing
      .filter((contribution) => contribution.condition !== 'unknown')
      .map((contribution) => contribution.sourceType),
  ).size

  const { explanation, reasons } = buildExplanation({
    segmentId: request.segmentId,
    condition: aggregation.condition,
    confidence: confidenceResult.confidence,
    agreement: confidenceResult.agreement,
    observationQuality: confidenceResult.breakdown.observationQuality,
    reason: aggregation.reason,
    validObservations: contributing.length,
    staleObservations,
    duplicateObservations: duplicates.length,
    invalidObservations: rejected.length,
    sourceClasses,
    supportingWeight: aggregation.supportingWeight,
    totalInformativeWeight: aggregation.totalInformativeWeight,
    unknownWeight: aggregation.unknownWeight,
    conflicts,
    rejected,
    config,
  })

  return {
    segmentId: request.segmentId,
    condition: aggregation.condition,
    confidence: confidenceResult.confidence,
    confidenceKind: 'heuristic',
    agreement: confidenceResult.agreement,
    aggregationReason: aggregation.reason,
    validObservations: contributing.length,
    staleObservations,
    duplicateObservations: duplicates.length,
    invalidObservations: rejected.length,
    contributing,
    conflicts,
    rejected,
    warnings,
    supportingWeight: aggregation.supportingWeight,
    totalInformativeWeight: aggregation.totalInformativeWeight,
    unknownWeight: aggregation.unknownWeight,
    weightsByCondition: aggregation.weightsByCondition,
    shares: aggregation.shares,
    breakdown: confidenceResult.breakdown,
    explanation,
    reasons,
    assessedAt: new Date(nowMs).toISOString(),
    nowMs,
    config,
  }
}
