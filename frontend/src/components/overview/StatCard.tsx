import { CloudFog, CloudSun, Eye, Sun } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { CONDITION_META } from '../../lib/conditions'
import type { VisibilityCondition } from '../../types'

const CONDITION_ICONS: Record<VisibilityCondition, LucideIcon> = {
  clear: Sun,
  reduced: CloudSun,
  dense: CloudFog,
  unknown: Eye,
}

interface StatCardProps {
  condition: VisibilityCondition
  count: number
  total: number
}

export function StatCard({ condition, count, total }: StatCardProps) {
  const meta = CONDITION_META[condition]
  const Icon = CONDITION_ICONS[condition]
  const share = total > 0 ? Math.round((count / total) * 100) : 0

  return (
    <div className="panel relative overflow-hidden p-4 transition-colors hover:border-fog-600">
      <div
        className="absolute inset-x-0 top-0 h-px"
        style={{
          background: `linear-gradient(90deg, transparent, ${meta.hex}88, transparent)`,
        }}
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium tracking-wide text-mist-400 uppercase">
            {meta.label}
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-mist-100 tabular-nums">
            {String(count).padStart(2, '0')}
          </p>
        </div>
        <span
          className="grid size-8 place-items-center rounded-lg border border-fog-600 bg-fog-800"
          style={{ color: meta.hex }}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 text-[11px] text-mist-500">
        {share}% of monitored segments
      </p>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-fog-700">
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{ width: `${share}%`, background: meta.hex }}
        />
      </div>
    </div>
  )
}
