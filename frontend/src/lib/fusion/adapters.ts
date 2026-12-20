import type { EvidenceItem } from '../../types.ts'
import type { FusionObservationInput } from './types.ts'

/**
 * Adapts a stored evidence item into the fusion engine's raw input.
 * The engine itself stays independent of UI and storage types.
 */
export function evidenceToFusionObservation(
  item: EvidenceItem,
): FusionObservationInput {
  return {
    id: item.id,
    segmentId: item.segmentId,
    condition: item.condition,
    sourceType: item.sourceType,
    sourceId: item.sourceName,
    reliability: item.reliability,
    confidence: item.confidence,
    observedAt: item.observedAt,
  }
}
