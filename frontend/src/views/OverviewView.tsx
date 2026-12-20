import { ArrowRight, Radar, ShieldCheck } from 'lucide-react'
import { useMemo } from 'react'
import { SegmentCard } from '../components/overview/SegmentCard'
import { StatCard } from '../components/overview/StatCard'
import { ConditionBadge } from '../components/ui/ConditionBadge'
import { ConfidenceBar } from '../components/ui/ConfidenceBar'
import { DemoBadge } from '../components/ui/DemoBadge'
import { EmptyState, LoadingState } from '../components/ui/States'
import { SectionHeading } from '../components/ui/SectionHeading'
import { SourceBadge, SourceIcon } from '../components/ui/SourceBadge'
import { CONDITION_META, CONDITION_ORDER } from '../lib/conditions'
import {
  attentionCondition,
  averageConfidence,
  countByCondition,
} from '../lib/segments'
import { formatAge } from '../lib/time'
import { useNow } from '../lib/useNow'
import type { EvidenceItem, RoadSegment } from '../types'

interface OverviewViewProps {
  segments: RoadSegment[]
  evidence: EvidenceItem[]
  loading: boolean
  onInspectSegment: (segmentId: string) => void
  onOpenEvidence: () => void
}

export function OverviewView({
  segments,
  evidence,
  loading,
  onInspectSegment,
  onOpenEvidence,
}: OverviewViewProps) {
  const now = useNow()
  const counts = useMemo(() => countByCondition(segments), [segments])
  const confidence = useMemo(() => averageConfidence(segments), [segments])
  const attention = attentionCondition(counts)
  const onlineCount = segments.filter((s) => s.status !== 'offline').length
  const latestEvidence = useMemo(
    () =>
      [...evidence]
        .sort(
          (a, b) =>
            new Date(b.observedAt).getTime() - new Date(a.observedAt).getTime(),
        )
        .slice(0, 3),
    [evidence],
  )

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="panel h-64 animate-pulse" />
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="panel h-32 animate-pulse" />
          ))}
        </div>
        <LoadingState rows={3} />
      </div>
    )
  }

  if (segments.length === 0) {
    return (
      <EmptyState
        title="No monitored segments"
        description="The demo feed returned no road segments. Reload the page to restore the simulated dataset."
      />
    )
  }

  return (
    <div className="space-y-5">
      {/* Current visibility overview */}
      <section className="panel relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(600px_300px_at_18%_0%,rgba(45,212,191,0.10),transparent_70%)]"
          aria-hidden="true"
        />
        <div className="relative grid gap-6 p-5 sm:p-6 lg:grid-cols-[1.45fr_1fr]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="kicker">Current visibility overview</span>
              <DemoBadge />
            </div>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-mist-100 sm:text-3xl">
              {attention
                ? `${CONDITION_META[attention].label} conditions on ${counts[attention]} monitored segment${counts[attention] === 1 ? '' : 's'}`
                : 'All monitored segments clear'}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-mist-400">
              Composite view of the simulated road-weather feed across{' '}
              {segments.length} segments in the Lucknow sector. Conditions are
              categorical; FOGBOUND does not display exact visibility
              distances.
            </p>

            <div className="mt-5 flex h-2.5 overflow-hidden rounded-full bg-fog-800">
              {CONDITION_ORDER.map((condition) => {
                const share = (counts[condition] / segments.length) * 100
                if (share === 0) return null
                return (
                  <div
                    key={condition}
                    style={{
                      width: `${share}%`,
                      background: CONDITION_META[condition].hex,
                    }}
                    title={`${CONDITION_META[condition].label}: ${counts[condition]}`}
                  />
                )
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
              {CONDITION_ORDER.map((condition) => (
                <span
                  key={condition}
                  className="flex items-center gap-1.5 text-xs text-mist-400"
                >
                  <span
                    className="size-2 rounded-full"
                    style={{ background: CONDITION_META[condition].hex }}
                  />
                  {CONDITION_META[condition].label}
                  <span className="font-mono text-mist-200 tabular-nums">
                    {counts[condition]}
                  </span>
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-fog-700 bg-fog-900/70 p-4">
            <div className="flex items-center justify-between">
              <span className="kicker">Mean baseline confidence</span>
              <ShieldCheck className="size-4 text-signal-400" aria-hidden="true" />
            </div>
            <div className="mt-2 flex items-end gap-1">
              <span className="font-mono text-4xl font-semibold tracking-tight text-mist-100 tabular-nums">
                {confidence}
              </span>
              <span className="pb-1 text-sm text-mist-500">%</span>
            </div>
            <ConfidenceBar value={confidence} className="mt-3" />
            <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-mist-500">Reporting segments</dt>
                <dd className="mt-0.5 font-mono text-mist-200 tabular-nums">
                  {onlineCount}/{segments.length}
                </dd>
              </div>
              <div>
                <dt className="text-mist-500">Priority attention</dt>
                <dd className="mt-0.5 text-mist-200">
                  {attention ? CONDITION_META[attention].label : 'None'}
                </dd>
              </div>
            </dl>
            <p className="mt-4 border-t border-fog-700/70 pt-3 text-[10px] leading-relaxed text-mist-500">
              Curated simulated baseline across segment cards. Engine-derived
              assessments live in Evidence Intelligence.
            </p>
          </div>
        </div>
      </section>

      {/* Condition counts */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {CONDITION_ORDER.map((condition) => (
          <StatCard
            key={condition}
            condition={condition}
            count={counts[condition]}
            total={segments.length}
          />
        ))}
      </div>

      {/* Segment monitoring */}
      <section className="space-y-3">
        <SectionHeading
          title="Road segment monitoring"
          description="Curated simulated baseline per segment - not live or fused. Engine assessments appear in Evidence Intelligence."
          action={
            <span className="flex items-center gap-1.5 rounded-full border border-fog-600 bg-fog-800 px-2.5 py-1 text-[10px] text-mist-400">
              <span className="size-1.5 animate-pulse rounded-full bg-signal-400" />
              {segments.length} segments tracked
            </span>
          }
        />
        <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {segments.map((segment) => (
            <SegmentCard
              key={segment.id}
              segment={segment}
              now={now}
              onInspect={onInspectSegment}
            />
          ))}
        </div>
      </section>

      {/* Latest signals */}
      <section className="panel">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-fog-700/70 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            <Radar className="size-4 text-signal-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-mist-200">
              Latest signals
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenEvidence}
            className="group flex items-center gap-1 text-[11px] font-medium text-signal-400 hover:text-signal-300"
          >
            Open evidence log
            <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
        {latestEvidence.length === 0 ? (
          <div className="px-5 py-8 text-center text-xs text-mist-500">
            No observations recorded yet.
          </div>
        ) : (
          <ul className="divide-y divide-fog-700/60">
            {latestEvidence.map((item) => {
              const segment = segments.find((s) => s.id === item.segmentId)
              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-fog-600 bg-fog-800 text-mist-300">
                    <SourceIcon type={item.sourceType} className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-mist-200">
                      {segment?.name ?? 'Unmapped segment'}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-mist-500">
                      {item.sourceName}
                    </p>
                  </div>
                  {segment && <ConditionBadge condition={item.condition} />}
                  <SourceBadge type={item.sourceType} />
                  <span className="w-16 text-right text-[10px] text-mist-500">
                    {formatAge(item.observedAt, now)}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
