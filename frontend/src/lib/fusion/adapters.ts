import type { EvidenceItem } from '../../types.ts'
import type { FusionObservationInput } from './types.ts'

type LegacyEvidenceItem = EvidenceItem & { sourceId?: string }

/**
 * Adapts a stored evidence item into the fusion engine's raw input.
 * The engine itself stays independent of UI and storage types.
 */
export function evidenceToFusionObservation(
  item: EvidenceItem,
): FusionObservationInput {
  const legacy = item as LegacyEvidenceItem
  const sourceId =
    typeof legacy.sourceId === 'string' && legacy.sourceId.trim().length > 0
      ? legacy.sourceId
      : item.sourceName

  return {
    id: item.id,
    segmentId: item.segmentId,
    condition: item.condition,
    sourceType: item.sourceType,
    sourceId,
    reliability: item.reliability,
    confidence: item.confidence,
    observedAt: item.observedAt,
  }
}
