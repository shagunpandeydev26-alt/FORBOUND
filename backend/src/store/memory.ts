import type { AssessmentStore, ObservationRecord, SegmentAssessmentRecord } from '../types/api.ts'
import type { FusionObservationInput } from '../fusion.ts'

export class MemoryAssessmentStore implements AssessmentStore {
  private observations = new Map<string, FusionObservationInput[]>()
  private assessments = new Map<string, SegmentAssessmentRecord>()
  private received = new Map<string, string>()

  async putObservations(segmentId: string, observations: FusionObservationInput[]): Promise<void> {
    this.observations.set(segmentId, observations.map((o) => ({ ...o })))
    this.received.set(segmentId, new Date().toISOString())
  }

  async listObservations(segmentId: string): Promise<FusionObservationInput[]> {
    return (this.observations.get(segmentId) ?? []).map((o) => ({ ...o }))
  }

  async putAssessment(record: SegmentAssessmentRecord): Promise<void> {
    this.assessments.set(record.segmentId, structuredClone(record))
  }

  async getAssessment(segmentId: string): Promise<SegmentAssessmentRecord | null> {
    const record = this.assessments.get(segmentId)
    return record ? structuredClone(record) : null
  }

  observationCount(segmentId: string): number {
    return this.observations.get(segmentId)?.length ?? 0
  }

  lastReceivedAt(segmentId: string): string | null {
    return this.received.get(segmentId) ?? null
  }
}

export function createStoreFromEnv(env: Record<string, string | undefined> = process.env): AssessmentStore {
  return new MemoryAssessmentStore()
}
