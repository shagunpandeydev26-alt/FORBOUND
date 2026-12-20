import type { ContributingEvidence, NormalizedObservation } from './types.ts'

const clamp01 = (value: number): number =>
  Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0

export interface EvidenceWeight {
  /** exp(-age / tau), 0-1. */
  freshness: number
  /** R * C * freshness, 0-1. */
  weight: number
}

/**
 * W_i = R_i * C_i * exp(-t_i / tau)
 *
 * R and C are normalized from 0-100 to 0-1. Inputs are clamped defensively;
 * the validation stage is still responsible for rejecting bad observations.
 */
export function computeEvidenceWeight(params: {
  reliability: number
  confidence: number
  ageMs: number
  tauMs: number
}): EvidenceWeight {
  const tau =
    Number.isFinite(params.tauMs) && params.tauMs > 0 ? params.tauMs : 1
  const age = Number.isFinite(params.ageMs) ? Math.max(0, params.ageMs) : Infinity
  const freshness = Math.exp(-age / tau)
  const reliability = clamp01(params.reliability / 100)
  const confidence = clamp01(params.confidence / 100)
  return {
    freshness,
    weight: clamp01(reliability * confidence * freshness),
  }
}

export function weighObservations(
  observations: NormalizedObservation[],
  options: { tauMs: number; staleAfterMs: number },
): ContributingEvidence[] {
  return observations.map((observation) => {
    const { freshness, weight } = computeEvidenceWeight({
      reliability: observation.reliability,
      confidence: observation.confidence,
      ageMs: observation.ageMs,
      tauMs: options.tauMs,
    })
    return {
      id: observation.id,
      sourceType: observation.sourceType,
      sourceId: observation.sourceId,
      condition: observation.condition,
      reliability: observation.reliability,
      confidence: observation.confidence,
      ageMs: observation.ageMs,
      freshness,
      weight,
      stale: observation.ageMs > options.staleAfterMs,
    }
  })
}
