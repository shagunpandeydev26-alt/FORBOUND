import { ArrowRight, Clock } from 'lucide-react'
import { CONDITION_META } from '../../lib/conditions'
import { formatAge } from '../../lib/time'
import type { RoadSegment, SegmentStatus } from '../../types'
import { ConditionBadge } from '../ui/ConditionBadge'
import { ConfidenceBar } from '../ui/ConfidenceBar'
import { SourceIcon } from '../ui/SourceBadge'

const STATUS_META: Record<
  SegmentStatus,
  { label: string; dot: string; text: string }
> = {
  online: {
    label: 'Online',
    dot: 'bg-emerald-400',
    text: 'text-emerald-300',
  },
  degraded: {
    label: 'Degraded',
    dot: 'bg-amber-400',
    text: 'text-amber-300',
  },
  offline: {
    label: 'Offline',
    dot: 'bg-rose-400',
    text: 'text-rose-300',
  },
}

interface SegmentCardProps {
  segment: RoadSegment
  now: number
  onInspect: (segmentId: string) => void
}

export function SegmentCard({ segment, now, onInspect }: SegmentCardProps) {
  const status = STATUS_META[segment.status]
  const meta = CONDITION_META[segment.condition]

  return (
    <article className="panel flex flex-col p-4 transition-colors hover:border-fog-600">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-medium text-mist-100">
            {segment.name}
          </h3>
          <p className="mt-0.5 text-[11px] text-mist-500">
            {segment.corridor}
          </p>
        </div>
        <span
          className={`flex shrink-0 items-center gap-1.5 text-[10px] font-medium ${status.text}`}
        >
          <span className={`size-1.5 rounded-full ${status.dot}`} />
          {status.label}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <ConditionBadge condition={segment.condition} />
          <span
            className="rounded border border-fog-600 bg-fog-800 px-1.5 py-0.5 text-[9px] font-medium tracking-wide text-mist-500 uppercase"
            title="Curated simulated baseline, not a live or fused result"
          >
            Baseline
          </span>
        </div>
        <span className="font-mono text-xs text-mist-300 tabular-nums">
          {segment.confidence}%
          <span className="ml-1 text-[10px] text-mist-500">conf.</span>
        </span>
      </div>
      <ConfidenceBar
        value={segment.confidence}
        barClassName={meta.barClass}
        className="mt-2"
      />

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-fog-700/70 pt-3">
        <div className="flex items-center gap-1.5">
          {segment.activeSources.map((source) => (
            <span
              key={source}
              className="grid size-6 place-items-center rounded-md border border-fog-600 bg-fog-800 text-mist-400"
              title={source}
            >
              <SourceIcon type={source} className="size-3" />
            </span>
          ))}
        </div>
        <span className="flex items-center gap-1 text-[10px] text-mist-500">
          <Clock className="size-3" aria-hidden="true" />
          {formatAge(segment.updatedAt, now)}
        </span>
        <button
          type="button"
          onClick={() => onInspect(segment.id)}
          className="group flex items-center gap-1 text-[11px] font-medium text-signal-400 hover:text-signal-300"
        >
          Inspect
          <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </article>
  )
}
