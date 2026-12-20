import { Radar } from 'lucide-react'
import { useState } from 'react'
import type { FusionAssessment } from '../../lib/fusion'
import type { RoadSegment } from '../../types'
import { FusionAssessmentCard } from './FusionAssessmentCard'

interface FusionInspectorProps {
  segments: RoadSegment[]
  assessments: Record<string, FusionAssessment>
}

/**
 * Segment-scoped window into the fusion engine. Only segments with evidence
 * (or rejected evidence) are offered, so the engine's view never contradicts
 * an untouched demo baseline.
 */
export function FusionInspector({
  segments,
  assessments,
}: FusionInspectorProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const candidates = segments.filter((segment) => {
    const assessment = assessments[segment.id]
    return (
      assessment !== undefined &&
      (assessment.validObservations > 0 ||
        assessment.invalidObservations > 0)
    )
  })

  const active =
    candidates.find((segment) => segment.id === selectedId) ?? candidates[0]
  const assessment = active ? assessments[active.id] : undefined

  if (candidates.length === 0 || !active || !assessment) {
    return null
  }

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radar className="size-4 text-signal-400" aria-hidden="true" />
          <h2 className="text-xs font-semibold text-mist-200">
            Fusion engine view
          </h2>
          <span className="rounded-full border border-fog-600 bg-fog-800 px-2 py-0.5 text-[9px] tracking-wide text-mist-400 uppercase">
            heuristic
          </span>
        </div>
        <label className="flex items-center gap-2 text-[10px] text-mist-500">
          Segment
          <select
            value={active.id}
            onChange={(event) => setSelectedId(event.target.value)}
            className="max-w-56 rounded-md border border-fog-600 bg-fog-900 px-2 py-1 text-[10px] text-mist-200 focus:border-signal-400 focus:outline-none"
          >
            {candidates.map((segment) => (
              <option key={segment.id} value={segment.id}>
                {segment.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="text-[10px] leading-relaxed text-mist-500">
        Engine-derived from the local evidence log. It may differ from the
        curated baseline shown on dashboard segment cards.
      </p>
      <FusionAssessmentCard
        assessment={assessment}
        segment={active}
        defaultOpen
      />
    </section>
  )
}
