import type {
  EvidenceSourceType,
  VisibilityCondition,
} from '../../types.ts'

/**
 * Raw observation accepted by the fusion engine.
 *
 * Fields are optional on purpose: the engine validates untrusted input at
 * runtime instead of trusting the caller's types.
 */
export interface FusionObservationInput {
  id?: string
  segmentId?: string
  condition?: string
  sourceType?: string
  /** Stable identity of the originating device or reporter, used for dedupe. */
  sourceId?: string
  /** Source reliability R_i, 0-100. */
  reliability?: number
  /** Observation confidence C_i, 0-100. */
  confidence?: number
  observedAt?: string | number | Date
}

/** Observation that passed validation and age handling. */
export interface NormalizedObservation {
  id: string
  segmentId: string
  condition: VisibilityCondition
  sourceType: EvidenceSourceType
  sourceId: string
  /** 0-100 */
  reliability: number
  /** 0-100 */
  confidence: number
  observedAtMs: number
  /** Clamped to >= 0; future timestamps become 0. */
  ageMs: number
}

export type RejectionCode =
  | 'missing_id'
  | 'missing_segment'
  | 'segment_mismatch'
  | 'invalid_condition'
  | 'invalid_source_type'
  | 'invalid_reliability'
  | 'invalid_confidence'
  | 'invalid_timestamp'
  | 'expired'

export interface RejectedObservation {
  id: string | null
  code: RejectionCode
  message: string
}

export type ValidationOutcome =
  | {
      ok: true
      observation: NormalizedObservation
      warnings: string[]
    }
  | { ok: false; rejection: RejectedObservation }

export interface FusionConfig {
  /** Freshness decay constant tau, in milliseconds. */
  freshnessTauMs: number
  /** Age beyond which an observation is reported as stale (still weighted). */
  staleAfterMs: number
  /** Age beyond which an observation is dropped entirely. */
  maxAgeMs: number
  /** Observations from the same source with the same condition inside this
   * window are treated as duplicates. */
  duplicateWindowMs: number
  /** Minimum number of informative observations before a condition is set. */
  minObservations: number
  /** Minimum total informative weight before a condition is set. */
  minTotalWeight: number
  /** Leading condition must hold at least this share (0-1) of the weight. */
  minLeadingShare: number
  /** Weight at which the quantity component reaches ~63% (1 - e^-1). */
  quantityScale: number
  /** Distinct source classes that count as full diversity. */
  diversityTarget: number
}

export interface FusionRequest {
  segmentId: string
  observations: FusionObservationInput[]
  now?: number | Date | string
  config?: Partial<FusionConfig>
}

/** One usable observation and its contribution to the assessment. */
export interface ContributingEvidence {
  id: string
  sourceType: EvidenceSourceType
  sourceId: string
  condition: VisibilityCondition
  reliability: number
  confidence: number
  ageMs: number
  /** exp(-age / tau), 0-1. */
  freshness: number
  /** R * C * freshness, 0-1. */
  weight: number
  stale: boolean
}

export interface FusionConflict {
  condition: VisibilityCondition
  /** Sum of weights for this dissenting condition. */
  weight: number
  /** Share of all informative weight, 0-1. */
  share: number
  observationCount: number
  evidenceIds: string[]
}

/** Components of the heuristic confidence score, each 0-1. */
export interface ConfidenceBreakdown {
  quantity: number
  /** Weight counted toward quantity after per-source capping. */
  quantityWeight: number
  freshness: number
  reliability: number
  /** Weighted mean observation confidence, 0-1. */
  observationQuality: number
  agreement: number
  diversity: number
  diversityFactor: number
  conflictFactor: number
  qualityFactor: number
  unknownFactor: number
  base: number
  raw: number
}

export type AggregationReason =
  | 'selected'
  | 'no_evidence'
  | 'no_informative_evidence'
  | 'insufficient_observations'
  | 'below_min_weight'
  | 'tied_evidence'
  | 'no_leading_condition'

export interface FusionAssessment {
  segmentId: string
  condition: VisibilityCondition
  /** 0-100 heuristic score. Not a calibrated probability. */
  confidence: number
  confidenceKind: 'heuristic'
  /** Share of informative weight backing the selected condition, 0-1. */
  agreement: number
  aggregationReason: AggregationReason
  validObservations: number
  staleObservations: number
  duplicateObservations: number
  invalidObservations: number
  contributing: ContributingEvidence[]
  conflicts: FusionConflict[]
  rejected: RejectedObservation[]
  warnings: string[]
  /** Weight backing the selected condition (unknown weight if Unknown). */
  supportingWeight: number
  totalInformativeWeight: number
  unknownWeight: number
  /** Weight per condition over all usable observations. */
  weightsByCondition: Record<VisibilityCondition, number>
  /** Share of total usable weight per condition, 0-1. */
  shares: Record<VisibilityCondition, number>
  breakdown: ConfidenceBreakdown
  explanation: string
  reasons: string[]
  assessedAt: string
  nowMs: number
  config: FusionConfig
}
