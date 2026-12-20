import type { FusionAssessment, FusionObservationInput } from '../fusion.ts'

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown }
}

export interface HealthResponse {
  ok: true
  service: string
  time: string
}

export interface AssessRequestBody {
  segmentId?: unknown
  observations?: unknown
  now?: unknown
}

export interface SegmentAssessmentRecord {
  segmentId: string
  assessment: FusionAssessment
  observationCount: number
  updatedAt: string
}

export interface ObservationRecord {
  id: string
  segmentId: string
  observation: FusionObservationInput
  receivedAt: string
}

export interface AssessmentStore {
  putObservations(segmentId: string, observations: FusionObservationInput[]): Promise<void>
  listObservations(segmentId: string): Promise<FusionObservationInput[]>
  putAssessment(record: SegmentAssessmentRecord): Promise<void>
  getAssessment(segmentId: string): Promise<SegmentAssessmentRecord | null>
}
