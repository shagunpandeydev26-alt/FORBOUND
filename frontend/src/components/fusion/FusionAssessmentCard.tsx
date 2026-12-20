import { ChevronDown, ChevronRight, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { CONDITION_META } from '../../lib/conditions'
import type { FusionAssessment } from '../../lib/fusion'
import { formatDuration } from '../../lib/time'
import type { RoadSegment } from '../../types'
import { ConditionBadge } from '../ui/ConditionBadge'
import { ConfidenceBar } from '../ui/ConfidenceBar'
import { SourceIcon } from '../ui/SourceBadge'

interface FusionAssessmentCardProps {
  assessment: FusionAssessment
  segment?: RoadSegment
  defaultOpen?: boolean
}

export function FusionAssessmentCard({
  assessment,
  segment,
  defaultOpen = false,
}: FusionAssessmentCardProps) {
  const [open, setOpen] = useState(defaultOpen)
  const maxWeight = Math.max(
    ...assessment.contributing.map((item) => item.weight),
    0.0001,
  )
  const conflictCount = assessment.conflicts.reduce(
    (sum, conflict) => sum + conflict.observationCount,
    0,
  )

  return (
    <article className="panel overflow-hidden">
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="kicker">Fusion assessment</p>
            <h3 className="mt-1 truncate text-sm font-semibold text-mist-100">
              {segment?.name ?? assessment.segmentId}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <ConditionBadge condition={assessment.condition} />
            <span className="font-mono text-xs text-mist-300 tabular-nums">
              {assessment.confidence}%
              <span className="ml-1 text-[9px] text-mist-500">heuristic</span>
            </span>
          </div>
        </div>

        <ConfidenceBar
          value={assessment.confidence}
          barClassName={CONDITION_META[assessment.condition].barClass}
          className="mt-3"
        />

        <div className="mt-3 grid grid-cols-2 gap-2 text-[10px] sm:grid-cols-4">
          <div className="rounded-md border border-fog-700 bg-fog-900/60 px-2 py-1.5">
            <p className="text-mist-500">Agreement</p>
            <p className="mt-0.5 font-mono text-mist-200">
              {Math.round(assessment.agreement * 100)}%
            </p>
          </div>
          <div className="rounded-md border border-fog-700 bg-fog-900/60 px-2 py-1.5">
            <p className="text-mist-500">Valid obs.</p>
            <p className="mt-0.5 font-mono text-mist-200">
              {assessment.validObservations}
            </p>
          </div>
          <div className="rounded-md border border-fog-700 bg-fog-900/60 px-2 py-1.5">
            <p className="text-mist-500">Stale</p>
            <p className="mt-0.5 font-mono text-mist-200">
              {assessment.staleObservations}
            </p>
          </div>
          <div className="rounded-md border border-fog-700 bg-fog-900/60 px-2 py-1.5">
            <p className="text-mist-500">Dissent</p>
            <p className="mt-0.5 font-mono text-mist-200">{conflictCount}</p>
          </div>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-mist-400">
          {assessment.explanation}
        </p>

        {(assessment.reasons.length > 0 ||
          assessment.contributing.length > 0) && (
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            className="mt-3 flex items-center gap-1 text-[11px] font-medium text-signal-400 hover:text-signal-300"
          >
            {open ? (
              <ChevronDown className="size-3" aria-hidden="true" />
            ) : (
              <ChevronRight className="size-3" aria-hidden="true" />
            )}
            {open ? 'Hide reasoning' : 'Why this assessment?'}
          </button>
        )}

        {open && (
          <div className="mt-3 space-y-4 border-t border-fog-700/60 pt-3">
            <ul className="space-y-1.5">
              {assessment.reasons.map((reason) => (
                <li
                  key={reason}
                  className="flex gap-2 text-[10px] leading-relaxed text-mist-400"
                >
                  <span className="mt-1.5 size-1 shrink-0 rounded-full bg-signal-400/70" />
                  {reason}
                </li>
              ))}
            </ul>

            {assessment.contributing.length > 0 && (
              <div>
                <p className="kicker mb-2">Contributing evidence</p>
                <ul className="space-y-2">
                  {[...assessment.contributing]
                    .sort((a, b) => b.weight - a.weight)
                    .map((item) => (
                      <li key={item.id}>
                        <div className="flex items-center gap-2 text-[10px]">
                          <SourceIcon
                            type={item.sourceType}
                            className="size-3 shrink-0 text-mist-400"
                          />
                          <span className="min-w-0 flex-1 truncate font-mono text-mist-400">
                            {item.id}
                          </span>
                          <span
                            className="size-1.5 rounded-full"
                            style={{
                              background: CONDITION_META[item.condition].hex,
                            }}
                          />
                          <span className="w-10 text-right font-mono text-mist-300">
                            {item.weight.toFixed(2)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          <div className="h-1 flex-1 overflow-hidden rounded-full bg-fog-700">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${(item.weight / maxWeight) * 100}%`,
                                background:
                                  CONDITION_META[item.condition].hex,
                              }}
                            />
                          </div>
                          <span className="w-28 text-right text-[9px] text-mist-500">
                            {formatDuration(item.ageMs)} old · {item.reliability}/
                            {item.confidence}
                          </span>
                        </div>
                      </li>
                    ))}
                </ul>
              </div>
            )}

            {assessment.conflicts.length > 0 && (
              <div>
                <p className="kicker mb-1.5">Conflicting evidence</p>
                <ul className="space-y-1">
                  {assessment.conflicts.map((conflict) => (
                    <li
                      key={conflict.condition}
                      className="flex items-center gap-2 text-[10px] text-mist-400"
                    >
                      <ConditionBadge condition={conflict.condition} />
                      <span className="font-mono">
                        {Math.round(conflict.share * 100)}% weight
                      </span>
                      <span className="text-mist-500">
                        · {conflict.observationCount} obs.
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {assessment.rejected.length > 0 && (
              <div>
                <p className="kicker mb-1.5">Rejected observations</p>
                <ul className="space-y-1">
                  {assessment.rejected.map((rejection, index) => (
                    <li
                      key={`${rejection.id ?? 'unknown'}-${index}`}
                      className="text-[10px] leading-relaxed text-rose-300/80"
                    >
                      <span className="font-mono">{rejection.id ?? 'no id'}</span>
                      {' · '}
                      {rejection.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {assessment.warnings.length > 0 && (
              <div>
                <p className="kicker mb-1.5">Warnings</p>
                <ul className="space-y-1">
                  {assessment.warnings.map((warning) => (
                    <li
                      key={warning}
                      className="text-[10px] leading-relaxed text-amber-300/80"
                    >
                      {warning}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5 border-t border-fog-700/60 bg-fog-900/60 px-4 py-2 text-[9px] text-mist-500">
        <ShieldCheck className="size-3 shrink-0" aria-hidden="true" />
        Heuristic confidence from simulated evidence. Not a calibrated
        probability.
      </div>
    </article>
  )
}
