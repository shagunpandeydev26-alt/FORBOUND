export type ViewId = 'overview' | 'map' | 'evidence' | 'timeline' | 'submit'

export type VisibilityCondition = 'clear' | 'reduced' | 'dense' | 'unknown'

export type EvidenceSourceType = 'camera' | 'driver' | 'weather'

export type SegmentStatus = 'online' | 'degraded' | 'offline'

export interface RoadSegment {
  id: string
  name: string
  corridor: string
  lat: number
  lng: number
  condition: VisibilityCondition
  /** 0-100 confidence in the current condition classification. */
  confidence: number
  updatedAt: string
  activeSources: EvidenceSourceType[]
  status: SegmentStatus
}

export interface EvidenceItem {
  id: string
  segmentId: string
  sourceType: EvidenceSourceType
  /** Stable identity of the actual source/device for fusion dedupe. */
  sourceId: string
  /** Human-readable label for display only. */
  sourceName: string
  /** Condition proposed by this observation. */
  condition: VisibilityCondition
  /** 0-100 historical reliability of this source. */
  reliability: number
  /** 0-100 confidence in this particular observation. */
  confidence: number
  observedAt: string
  summary: string
}

export interface ObservationInput {
  segmentId: string
  condition: VisibilityCondition
  sourceType: EvidenceSourceType
  description: string
}

export interface Submission extends ObservationInput {
  id: string
  submittedAt: string
}

export interface ConditionSnapshot {
  time: string
  clear: number
  reduced: number
  dense: number
  unknown: number
  confidence: number
}

export interface TimelineEvent {
  id: string
  segmentId: string
  at: string
  from: VisibilityCondition
  to: VisibilityCondition
  sourceType: EvidenceSourceType
  confidence: number
  origin: 'demo' | 'submission'
}
