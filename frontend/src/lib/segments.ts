import type { RoadSegment, VisibilityCondition } from '../types'
import { CONDITION_META, CONDITION_ORDER } from './conditions'

export type ConditionCounts = Record<VisibilityCondition, number>

export function countByCondition(segments: RoadSegment[]): ConditionCounts {
  const counts: ConditionCounts = {
    clear: 0,
    reduced: 0,
    dense: 0,
    unknown: 0,
  }
  for (const segment of segments) {
    counts[segment.condition] += 1
  }
  return counts
}

export function averageConfidence(segments: RoadSegment[]): number {
  if (segments.length === 0) return 0
  const total = segments.reduce((sum, segment) => sum + segment.confidence, 0)
  return Math.round(total / segments.length)
}

/** Highest-severity condition that actually occurs, for the attention badge. */
export function attentionCondition(
  counts: ConditionCounts,
): VisibilityCondition | null {
  let result: VisibilityCondition | null = null
  let severity = -1
  for (const condition of CONDITION_ORDER) {
    if (counts[condition] === 0) continue
    const current = CONDITION_META[condition].severity
    if (current > severity) {
      severity = current
      result = condition
    }
  }
  return result
}
