import type { VisibilityCondition } from '../../types.ts'
import type {
  ConfidenceBreakdown,
  ContributingEvidence,
  FusionConfig,
} from './types.ts'

const clamp01 = (value: number): number =>
  Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0

const emptyBreakdown = (): ConfidenceBreakdown => ({
  quantity: 0,
  quantityWeight: 0,
  freshness: 0,
  reliability: 0,
  observationQuality: 0,
  agreement: 0,
  diversity: 0,
  diversityFactor: 0,
  conflictFactor: 0,
  qualityFactor: 0,
  unknownFactor: 0,
  base: 0,
  raw: 0,
})

export interface ConfidenceInput {
  contributions: ContributingEvidence[]
  selectedCondition: VisibilityCondition
  supportingWeight: number
  totalInformativeWeight: number
  unknownWeight: number
  config: FusionConfig
}

export interface ConfidenceResult {
  /** 0-100 heuristic score. */
  confidence: number
  /** Share of informative weight backing the selected condition, 0-1. */
  agreement: number
  breakdown: ConfidenceBreakdown
}

/**
 * Heuristic assessment confidence, deliberately separate from the condition.
 *
 * It combines evidence quantity, freshness, source reliability, agreement and
 * source diversity, then penalizes unknown reports and conflicts. Quantity
 * counts each source once (at its strongest observation) so repeated or
 * correlated reports cannot inflate the score. The result is a rule-based
 * score, NOT a calibrated probability.
 */
export function calculateConfidence(
  input: ConfidenceInput,
): ConfidenceResult {
  const {
    contributions,
    selectedCondition,
    supportingWeight,
    totalInformativeWeight,
    unknownWeight,
    config,
  } = input

  if (selectedCondition === 'unknown' || totalInformativeWeight <= 0) {
    return { confidence: 0, agreement: 0, breakdown: emptyBreakdown() }
  }

  const informative = contributions.filter(
    (contribution) => contribution.condition !== 'unknown',
  )

  let freshnessSum = 0
  let reliabilitySum = 0
  let confidenceSum = 0
  for (const contribution of informative) {
    freshnessSum += contribution.weight * contribution.freshness
    reliabilitySum += contribution.weight * (contribution.reliability / 100)
    confidenceSum += contribution.weight * (contribution.confidence / 100)
  }
  const freshness = clamp01(freshnessSum / totalInformativeWeight)
  const reliability = clamp01(reliabilitySum / totalInformativeWeight)
  const observationQuality = clamp01(
    confidenceSum / totalInformativeWeight,
  )
  const agreement = clamp01(supportingWeight / totalInformativeWeight)

  /**
   * Evidence quantity counts each source once, at its strongest observation.
   * Repeats from one device are correlated, so they must not inflate
   * confidence the way independent sources do.
   */
  const strongestPerSource = new Map<string, number>()
  for (const contribution of informative) {
    const current = strongestPerSource.get(contribution.sourceId) ?? 0
    if (contribution.weight > current) {
      strongestPerSource.set(contribution.sourceId, contribution.weight)
    }
  }
  const quantityWeight = [...strongestPerSource.values()].reduce(
    (sum, weight) => sum + weight,
    0,
  )
  const quantity = clamp01(
    1 - Math.exp(-quantityWeight / config.quantityScale),
  )

  const sourceClasses = new Set(
    informative.map((contribution) => contribution.sourceType),
  ).size
  const diversity = clamp01(sourceClasses / config.diversityTarget)
  const diversityFactor = 0.8 + 0.2 * diversity

  const conflictFactor = 1 - 0.25 * (1 - agreement)

  // A low-confidence observation cannot produce a confident assessment.
  const qualityFactor = 0.4 + 0.6 * observationQuality

  const unknownShare =
    unknownWeight + totalInformativeWeight > 0
      ? unknownWeight / (unknownWeight + totalInformativeWeight)
      : 0
  const unknownFactor = 1 - 0.5 * unknownShare

  const base =
    0.34 * quantity +
    0.2 * freshness +
    0.2 * reliability +
    0.26 * agreement

  const raw = clamp01(
    base *
      diversityFactor *
      conflictFactor *
      qualityFactor *
      unknownFactor,
  )

  const breakdown: ConfidenceBreakdown = {
    quantity,
    quantityWeight,
    freshness,
    reliability,
    observationQuality,
    agreement,
    diversity,
    diversityFactor,
    conflictFactor,
    qualityFactor,
    unknownFactor,
    base,
    raw,
  }

  return {
    confidence: Math.round(raw * 100),
    agreement,
    breakdown,
  }
}
