import { CONDITION_META } from '../conditions.ts'
import type { VisibilityCondition } from '../../types.ts'
import type {
  AggregationReason,
  FusionConfig,
  FusionConflict,
  RejectedObservation,
} from './types.ts'

export interface ExplanationInput {
  segmentId: string
  condition: VisibilityCondition
  confidence: number
  agreement: number
  observationQuality: number
  reason: AggregationReason
  validObservations: number
  staleObservations: number
  duplicateObservations: number
  invalidObservations: number
  sourceClasses: number
  supportingWeight: number
  totalInformativeWeight: number
  unknownWeight: number
  conflicts: FusionConflict[]
  rejected: RejectedObservation[]
  config: FusionConfig
}

export interface ExplanationResult {
  explanation: string
  reasons: string[]
}

const pct = (value: number): number => Math.round(value * 100)
const plural = (count: number, word: string): string =>
  `${count} ${word}${count === 1 ? '' : 's'}`

/**
 * Turns an assessment into a deterministic, human-readable rationale.
 * Every sentence is derived from numbers already in the result.
 */
export function buildExplanation(
  input: ExplanationInput,
): ExplanationResult {
  const label = CONDITION_META[input.condition].label
  const agreementPct = pct(input.agreement)
  const totalUsable = input.totalInformativeWeight + input.unknownWeight

  const reasonText: Record<AggregationReason, string> = {
    selected: `${agreementPct}% of informative weight backed ${label}`,
    no_evidence: 'no observations were available',
    no_informative_evidence: 'every usable observation reported Unknown',
    insufficient_observations: `fewer than ${input.config.minObservations} informative observation(s) were available`,
    below_min_weight: `total informative weight was below the ${input.config.minTotalWeight} threshold`,
    tied_evidence:
      'the leading conditions are tied, so the condition cannot be determined reliably',
    no_leading_condition: `no condition reached the ${pct(input.config.minLeadingShare)}% decisiveness threshold`,
  }

  const headline =
    input.condition === 'unknown'
      ? `Condition is Unknown: ${reasonText[input.reason]}.`
      : `${label} assessed from ${plural(
          input.validObservations,
          'valid observation',
        )} with ${input.confidence}% heuristic confidence.`

  const reasons: string[] = [headline]

  if (input.condition !== 'unknown') {
    reasons.push(
      `${agreementPct}% of informative evidence weight agrees with the selected condition.`,
    )
  }

  if (
    input.condition !== 'unknown' &&
    input.observationQuality > 0 &&
    input.observationQuality < 0.5
  ) {
    reasons.push(
      `Mean observation confidence was low (${pct(input.observationQuality)}%), holding the score down.`,
    )
  }

  if (input.conflicts.length > 0) {
    reasons.push(
      `Dissenting evidence: ${input.conflicts
        .map(
          (conflict) =>
            `${CONDITION_META[conflict.condition].label} ${pct(conflict.share)}%`,
        )
        .join(', ')}.`,
    )
  }

  if (input.unknownWeight > 0) {
    const share = totalUsable > 0 ? input.unknownWeight / totalUsable : 0
    reasons.push(
      `Unknown-condition reports accounted for ${pct(share)}% of total usable weight.`,
    )
  }

  if (input.staleObservations > 0) {
    reasons.push(
      `${plural(input.staleObservations, 'stale observation')} ${
        input.staleObservations === 1 ? 'was' : 'were'
      } down-weighted by freshness decay.`,
    )
  }

  if (input.duplicateObservations > 0) {
    reasons.push(
      `${plural(input.duplicateObservations, 'duplicate observation')} ${
        input.duplicateObservations === 1 ? 'was' : 'were'
      } ignored.`,
    )
  }

  if (input.invalidObservations > 0) {
    reasons.push(
      `${plural(input.invalidObservations, 'observation')} failed validation${
        input.rejected[0] ? ` (${input.rejected[0].message})` : ''
      }.`,
    )
  }

  if (input.sourceClasses > 0) {
    reasons.push(
      `Evidence came from ${input.sourceClasses} source ${
        input.sourceClasses === 1 ? 'class' : 'classes'
      }.`,
    )
  }

  reasons.push(
    'Confidence is a heuristic score, not a calibrated probability.',
  )

  return { explanation: reasons.slice(0, -1).join(' '), reasons }
}
