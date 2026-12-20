import type { FusionConfig } from './types.ts'

/**
 * Defaults tuned for a road-weather feed where evidence ages quickly.
 * All values are heuristic operating parameters, not calibrated statistics.
 */
export const DEFAULT_FUSION_CONFIG: FusionConfig = {
  freshnessTauMs: 6 * 60 * 60 * 1000,
  staleAfterMs: 6 * 60 * 60 * 1000,
  maxAgeMs: 72 * 60 * 60 * 1000,
  duplicateWindowMs: 15 * 60 * 1000,
  minObservations: 1,
  minTotalWeight: 0.1,
  minLeadingShare: 0.4,
  quantityScale: 1,
  diversityTarget: 3,
}

const positive = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : fallback

const nonNegative = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : fallback

const fraction = (value: unknown, fallback: number): number =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= 1
    ? value
    : fallback

const positiveInteger = (value: unknown, fallback: number): number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= 1
    ? value
    : fallback

/** Merges overrides with defaults, ignoring invalid values. */
export function resolveFusionConfig(
  overrides?: Partial<FusionConfig>,
): FusionConfig {
  const source = overrides ?? {}
  return {
    freshnessTauMs: positive(
      source.freshnessTauMs,
      DEFAULT_FUSION_CONFIG.freshnessTauMs,
    ),
    staleAfterMs: positive(
      source.staleAfterMs,
      DEFAULT_FUSION_CONFIG.staleAfterMs,
    ),
    maxAgeMs: positive(source.maxAgeMs, DEFAULT_FUSION_CONFIG.maxAgeMs),
    duplicateWindowMs: nonNegative(
      source.duplicateWindowMs,
      DEFAULT_FUSION_CONFIG.duplicateWindowMs,
    ),
    minObservations: positiveInteger(
      source.minObservations,
      DEFAULT_FUSION_CONFIG.minObservations,
    ),
    minTotalWeight: nonNegative(
      source.minTotalWeight,
      DEFAULT_FUSION_CONFIG.minTotalWeight,
    ),
    minLeadingShare: fraction(
      source.minLeadingShare,
      DEFAULT_FUSION_CONFIG.minLeadingShare,
    ),
    quantityScale: positive(
      source.quantityScale,
      DEFAULT_FUSION_CONFIG.quantityScale,
    ),
    diversityTarget: positiveInteger(
      source.diversityTarget,
      DEFAULT_FUSION_CONFIG.diversityTarget,
    ),
  }
}
