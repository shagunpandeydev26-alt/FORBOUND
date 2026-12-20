import { Search, SlidersHorizontal } from 'lucide-react'
import { useMemo, useState } from 'react'
import { EvidenceCard } from '../components/evidence/EvidenceCard'
import { FusionInspector } from '../components/fusion/FusionInspector'
import { DemoBadge } from '../components/ui/DemoBadge'
import { ConfidenceBar } from '../components/ui/ConfidenceBar'
import { EmptyState, LoadingState } from '../components/ui/States'
import { SourceIcon } from '../components/ui/SourceBadge'
import {
  CONDITION_META,
  SOURCE_META,
  SOURCE_ORDER,
} from '../lib/conditions'
import type { FusionAssessment } from '../lib/fusion'
import { useNow } from '../lib/useNow'
import type { EvidenceItem, EvidenceSourceType, RoadSegment } from '../types'

type SourceFilter = 'all' | EvidenceSourceType

interface EvidenceViewProps {
  evidence: EvidenceItem[]
  segments: RoadSegment[]
  assessments: Record<string, FusionAssessment>
  loading: boolean
}

export function EvidenceView({
  evidence,
  segments,
  assessments,
  loading,
}: EvidenceViewProps) {
  const now = useNow()
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all')
  const [query, setQuery] = useState('')

  const segmentById = useMemo(() => {
    const map = new Map<string, RoadSegment>()
    for (const segment of segments) map.set(segment.id, segment)
    return map
  }, [segments])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return evidence.filter((item) => {
      if (sourceFilter !== 'all' && item.sourceType !== sourceFilter) {
        return false
      }
      if (needle.length === 0) return true
      const segment = segmentById.get(item.segmentId)
      const haystack = [
        item.sourceName,
        item.summary,
        segment?.name ?? '',
        segment?.corridor ?? '',
        segment ? CONDITION_META[segment.condition].label : '',
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(needle)
    })
  }, [evidence, query, segmentById, sourceFilter])

  if (loading) {
    return <LoadingState label="Loading evidence…" rows={4} />
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="kicker">Evidence intelligence</p>
          <h2 className="mt-1 text-lg font-semibold text-mist-100">
            {evidence.length} observations in the demo window
          </h2>
          <p className="mt-1 text-xs text-mist-500">
            Camera, driver and weather signals, each weighted by source class.
          </p>
        </div>
        <DemoBadge />
      </div>

      {/* Source reliability */}
      <div className="grid gap-3 md:grid-cols-3">
        {SOURCE_ORDER.map((source) => {
          const meta = SOURCE_META[source]
          return (
            <div key={source} className="panel p-4">
              <div className="flex items-center gap-2">
                <span className="grid size-7 place-items-center rounded-md border border-fog-600 bg-fog-800 text-mist-300">
                  <SourceIcon type={source} className="size-3.5" />
                </span>
                <span className="text-xs font-medium text-mist-200">
                  {meta.label}
                </span>
                <span className="ml-auto font-mono text-xs text-mist-300">
                  {meta.reliability}%
                </span>
              </div>
              <ConfidenceBar
                value={meta.reliability}
                barClassName="bg-mist-400"
                className="mt-3"
              />
              <p className="mt-2 text-[10px] leading-relaxed text-mist-500">
                {meta.description}
              </p>
            </div>
          )
        })}
      </div>

      <FusionInspector segments={segments} assessments={assessments} />

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex flex-wrap items-center gap-1 rounded-lg border border-fog-700 bg-fog-850 p-1"
          role="group"
          aria-label="Filter by source type"
        >
          <SlidersHorizontal className="mx-1.5 size-3.5 text-mist-500" />
          {(['all', ...SOURCE_ORDER] as SourceFilter[]).map((source) => {
            const isActive = sourceFilter === source
            const count =
              source === 'all'
                ? evidence.length
                : evidence.filter((item) => item.sourceType === source).length
            return (
              <button
                key={source}
                type="button"
                onClick={() => setSourceFilter(source)}
                aria-pressed={isActive}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'bg-signal-500/15 text-signal-300'
                    : 'text-mist-400 hover:bg-fog-800 hover:text-mist-200'
                }`}
              >
                {source === 'all' ? 'All sources' : SOURCE_META[source].shortLabel}
                <span className="ml-1.5 font-mono text-[10px] opacity-70">
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        <label className="relative block sm:w-72">
          <span className="sr-only">Search evidence</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-mist-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search source, segment or note…"
            className="input py-1.5 pl-8 text-xs"
          />
        </label>
      </div>

      {evidence.length === 0 ? (
        <EmptyState
          title="No evidence yet"
          description="Observations will appear here as cameras, drivers and weather stations report in."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matching evidence"
          description="No observations match the current source filter and search. Clear the filters to see the full demo window."
          action={
            <button
              type="button"
              onClick={() => {
                setSourceFilter('all')
                setQuery('')
              }}
              className="btn btn-ghost px-3 py-1.5 text-xs"
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((item) => (
            <EvidenceCard
              key={item.id}
              item={item}
              segment={segmentById.get(item.segmentId)}
              now={now}
            />
          ))}
        </div>
      )}
    </div>
  )
}
