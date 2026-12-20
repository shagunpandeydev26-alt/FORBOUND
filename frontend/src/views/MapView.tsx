import { Clock, MapPin, Radio, ShieldCheck } from 'lucide-react'
import { VisibilityMap } from '../components/map/VisibilityMap'
import { ConditionBadge } from '../components/ui/ConditionBadge'
import { ConfidenceBar } from '../components/ui/ConfidenceBar'
import { EmptyState, LoadingState } from '../components/ui/States'
import { SourceIcon } from '../components/ui/SourceBadge'
import { CONDITION_META, SOURCE_META } from '../lib/conditions'
import { formatAge, formatDateTime } from '../lib/time'
import { useNow } from '../lib/useNow'
import type { RoadSegment } from '../types'

interface MapViewProps {
  segments: RoadSegment[]
  loading: boolean
  selectedSegmentId: string | null
  onSelectSegment: (segmentId: string) => void
}

export function MapView({
  segments,
  loading,
  selectedSegmentId,
  onSelectSegment,
}: MapViewProps) {
  const now = useNow()
  const selected =
    segments.find((segment) => segment.id === selectedSegmentId) ?? null

  if (loading) {
    return <LoadingState label="Loading map segments…" rows={2} />
  }

  if (segments.length === 0) {
    return (
      <EmptyState
        title="No segments to map"
        description="The simulated feed returned no road segments for the Lucknow sector."
      />
    )
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="h-[460px] sm:h-[560px] xl:h-[calc(100svh-9.5rem)]">
        <VisibilityMap
          segments={segments}
          selectedId={selectedSegmentId}
          onSelect={onSelectSegment}
          now={now}
        />
      </div>

      <aside className="space-y-4">
        <div className="panel overflow-hidden">
          <div className="border-b border-fog-700/70 px-4 py-3">
            <p className="kicker">Segment inspector</p>
            <h2 className="mt-1 text-sm font-semibold text-mist-100">
              {selected ? selected.name : 'No segment selected'}
            </h2>
          </div>

          {selected ? (
            <div className="space-y-4 p-4">
              <p className="text-xs text-mist-500">{selected.corridor}</p>

              <div className="flex items-center justify-between gap-3">
                <ConditionBadge condition={selected.condition} />
                <span className="font-mono text-xs text-mist-300 tabular-nums">
                  {selected.confidence}% conf.
                </span>
              </div>
              <ConfidenceBar
                value={selected.confidence}
                barClassName={CONDITION_META[selected.condition].barClass}
              />

              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-fog-700 bg-fog-900/60 p-2.5">
                  <dt className="flex items-center gap-1 text-[10px] text-mist-500">
                    <ShieldCheck className="size-3" /> Confidence
                  </dt>
                  <dd className="mt-1 font-mono text-mist-200">
                    {selected.confidence}%
                  </dd>
                </div>
                <div className="rounded-lg border border-fog-700 bg-fog-900/60 p-2.5">
                  <dt className="flex items-center gap-1 text-[10px] text-mist-500">
                    <Clock className="size-3" /> Updated
                  </dt>
                  <dd className="mt-1 text-mist-200">
                    {formatAge(selected.updatedAt, now)}
                  </dd>
                </div>
                <div className="rounded-lg border border-fog-700 bg-fog-900/60 p-2.5">
                  <dt className="flex items-center gap-1 text-[10px] text-mist-500">
                    <Radio className="size-3" /> Feed status
                  </dt>
                  <dd className="mt-1 text-mist-200 capitalize">
                    {selected.status}
                  </dd>
                </div>
                <div className="rounded-lg border border-fog-700 bg-fog-900/60 p-2.5">
                  <dt className="flex items-center gap-1 text-[10px] text-mist-500">
                    <MapPin className="size-3" /> Position
                  </dt>
                  <dd className="mt-1 font-mono text-[10px] text-mist-200">
                    {selected.lat.toFixed(4)}, {selected.lng.toFixed(4)}
                  </dd>
                </div>
              </dl>

              <div>
                <p className="kicker mb-2">Contributing sources</p>
                <div className="flex flex-wrap gap-1.5">
                  {selected.activeSources.map((source) => (
                    <span
                      key={source}
                      className="inline-flex items-center gap-1.5 rounded-md border border-fog-600 bg-fog-800 px-2 py-1 text-[10px] text-mist-300"
                    >
                      <SourceIcon type={source} className="size-3" />
                      {SOURCE_META[source].shortLabel}
                    </span>
                  ))}
                </div>
              </div>

              <p className="border-t border-fog-700/70 pt-3 text-[10px] leading-relaxed text-mist-500">
                Last merged observation {formatDateTime(selected.updatedAt)}.
                Conditions are categorical demo values, not measured
                distances.
              </p>
            </div>
          ) : (
            <div className="p-4">
              <EmptyState
                title="Select a segment"
                description="Click any marker on the map to inspect its condition, confidence and contributing sources."
                icon={MapPin}
              />
            </div>
          )}
        </div>

        <div className="panel p-3">
          <p className="kicker mb-2 px-1">Monitored segments</p>
          <ul className="max-h-64 space-y-1 overflow-y-auto">
            {segments.map((segment) => {
              const isActive = segment.id === selectedSegmentId
              return (
                <li key={segment.id}>
                  <button
                    type="button"
                    onClick={() => onSelectSegment(segment.id)}
                    className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[11px] transition-colors ${
                      isActive
                        ? 'bg-signal-500/10 text-signal-300'
                        : 'text-mist-400 hover:bg-fog-800 hover:text-mist-200'
                    }`}
                  >
                    <span
                      className="size-1.5 shrink-0 rounded-full"
                      style={{
                        background: CONDITION_META[segment.condition].hex,
                      }}
                    />
                    <span className="flex-1 truncate">{segment.name}</span>
                    <span className="font-mono text-[10px] text-mist-500">
                      {segment.confidence}%
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </aside>
    </div>
  )
}
