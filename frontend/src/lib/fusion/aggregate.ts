import type { VisibilityCondition } from '../../types.ts'
import { CONDITION_ORDER } from '../conditions.ts'
import type {
  AggregationReason,
  ContributingEvidence,
  FusionConfig,
} from './types.ts'

const emptyWeights = (): Record<VisibilityCondition, number> => ({
  clear: 0,
  reduced: 0,
  dense: 0,
  unknown: 0,
})

export interface AggregationResult {
  condition: VisibilityCondition
  reason: AggregationReason
  supportingWeight: number
  totalInformativeWeight: number
  unknownWeight: number
  weightsByCondition: Record<VisibilityCondition, number>
  /** Share of all usable weight, 0-1. */
  shares: Record<VisibilityCondition, number>
  informativeObservations: number
}

export function sumWeightsByCondition(
  contributions: ContributingEvidence[],
): Record<VisibilityCondition, number> {
  const weights = emptyWeights()
  for (const contribution of contributions) {
    weights[contribution.condition] += contribution.weight
  }
  return weights
}

/**
 * Picks a condition from weighted votes.
 *
 * A condition is only selected when there is informative evidence, enough of
 * it, and a decisive leading share. Otherwise the honest answer is Unknown.
 * Ties resolve by CONDITION_ORDER (clear, reduced, dense, unknown).
 */
export function aggregateCondition(
  contributions: ContributingEvidence[],
  config: FusionConfig,
): AggregationResult {
  const weightsByCondition = sumWeightsByCondition(contributions)
  const totalWeight = contributions.reduce(
    (sum, contribution) => sum + contribution.weight,
    0,
  )
  const shares = emptyWeights()
  for (const condition of CONDITION_ORDER) {
    shares[condition] =
      totalWeight > 0 ? weightsByCondition[condition] / totalWeight : 0
  }

  const informative = contributions.filter(
    (contribution) => contribution.condition !== 'unknown',
  )
  const totalInformativeWeight = informative.reduce(
    (sum, contribution) => sum + contribution.weight,
    0,
  )
  const unknownWeight = weightsByCondition.unknown

  const base = {
    supportingWeight: 0,
    totalInformativeWeight,
    unknownWeight,
    weightsByCondition,
    shares,
    informativeObservations: informative.length,
  }

  if (contributions.length === 0) {
    return { ...base, condition: 'unknown', reason: 'no_evidence' }
  }
  if (informative.length === 0) {
    return {
      ...base,
      condition: 'unknown',
      reason: 'no_informative_evidence',
    }
  }
  if (informative.length < config.minObservations) {
    return {
      ...base,
      condition: 'unknown',
      reason: 'insufficient_observations',
    }
  }
  if (
    totalInformativeWeight <= 0 ||
    totalInformativeWeight < config.minTotalWeight
  ) {
    return { ...base, condition: 'unknown', reason: 'below_min_weight' }
  }

  let best: VisibilityCondition = 'unknown'
  let bestWeight = -1
  let secondWeight = -1
  for (const condition of CONDITION_ORDER) {
    if (condition === 'unknown') continue
    const weight = weightsByCondition[condition]
    if (weight > bestWeight) {
      secondWeight = bestWeight
      bestWeight = weight
      best = condition
    } else if (weight > secondWeight) {
      secondWeight = weight
    }
  }

  // A tie between leading conditions cannot be resolved safely. Prefer
  // Unknown over an optimistic pick based on condition ordering.
  const tieTolerance = 1e-12 * Math.max(1, Math.abs(bestWeight))
  if (
    secondWeight >= 0 &&
    Math.abs(bestWeight - secondWeight) <= tieTolerance
  ) {
    return {
      ...base,
      condition: 'unknown',
      reason: 'tied_evidence',
    }
  }

  if (bestWeight / totalInformativeWeight < config.minLeadingShare) {
    return {
      ...base,
      condition: 'unknown',
      reason: 'no_leading_condition',
    }
  }

  return {
    ...base,
    condition: best,
    reason: 'selected',
    supportingWeight: bestWeight,
  }
}
