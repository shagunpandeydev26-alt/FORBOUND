import type { NormalizedObservation } from './types.ts'

export interface DedupeResult {
  kept: NormalizedObservation[]
  duplicates: NormalizedObservation[]
}

/**
 * Collapses repeated reports from the same source about the same condition
 * inside a time window. The newest observation wins; ties break by id so the
 * result is deterministic regardless of input order.
 */
export function dedupeObservations(
  observations: NormalizedObservation[],
  windowMs: number,
): DedupeResult {
  const sorted = [...observations].sort(
    (a, b) => b.observedAtMs - a.observedAtMs || a.id.localeCompare(b.id),
  )
  const kept: NormalizedObservation[] = []
  const duplicates: NormalizedObservation[] = []

  for (const observation of sorted) {
    const isDuplicate = kept.some(
      (candidate) =>
        candidate.segmentId === observation.segmentId &&
        candidate.sourceId === observation.sourceId &&
        candidate.condition === observation.condition &&
        Math.abs(candidate.observedAtMs - observation.observedAtMs) <=
          windowMs,
    )
    if (isDuplicate) {
      duplicates.push(observation)
    } else {
      kept.push(observation)
    }
  }

  return { kept, duplicates }
}
