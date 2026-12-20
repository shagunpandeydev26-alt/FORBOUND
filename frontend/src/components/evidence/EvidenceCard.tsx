import { Clock, MapPin } from 'lucide-react'
import { formatAge, formatDateTime } from '../../lib/time'
import type { EvidenceItem, RoadSegment } from '../../types'
import { ConditionBadge } from '../ui/ConditionBadge'
import { ConfidenceBar } from '../ui/ConfidenceBar'
import { SourceBadge, SourceIcon } from '../ui/SourceBadge'

interface EvidenceCardProps {
  item: EvidenceItem
  segment?: RoadSegment
  now: number
}

export function EvidenceCard({ item, segment, now }: EvidenceCardProps) {
  return (
    <article className="panel flex flex-col p-4">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-fog-600 bg-fog-800 text-mist-300">
          <SourceIcon type={item.sourceType} className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-mist-200">
            {item.sourceName}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <SourceBadge type={item.sourceType} />
            <span className="flex items-center gap-1 text-[10px] text-mist-500">
              <Clock className="size-3" aria-hidden="true" />
              {formatAge(item.observedAt, now)}
            </span>
          </div>
        </div>
      </div>

      {segment && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-fog-700/70 bg-fog-900/60 px-2.5 py-2">
          <MapPin className="size-3 shrink-0 text-mist-500" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-[11px] text-mist-300">
            {segment.name}
          </span>
          <ConditionBadge condition={segment.condition} />
        </div>
      )}

      <p className="mt-3 flex-1 text-xs leading-relaxed text-mist-400">
        {item.summary}
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between text-[10px] text-mist-500">
            <span>Observation confidence</span>
            <span className="font-mono text-mist-300">{item.confidence}%</span>
          </div>
          <ConfidenceBar value={item.confidence} className="mt-1.5" />
        </div>
        <div>
          <div className="flex items-center justify-between text-[10px] text-mist-500">
            <span>Source reliability</span>
            <span className="font-mono text-mist-300">{item.reliability}%</span>
          </div>
          <ConfidenceBar
            value={item.reliability}
            barClassName="bg-mist-400"
            className="mt-1.5"
          />
        </div>
      </div>

      <p className="mt-3 border-t border-fog-700/60 pt-2.5 font-mono text-[10px] text-mist-500">
        Observed {formatDateTime(item.observedAt)}
      </p>
    </article>
  )
}
