import { Camera, Car, CloudSun } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { SOURCE_META } from '../../lib/conditions'
import type { EvidenceSourceType } from '../../types'

const SOURCE_ICONS: Record<EvidenceSourceType, LucideIcon> = {
  camera: Camera,
  driver: Car,
  weather: CloudSun,
}

export function SourceIcon({
  type,
  className = 'size-4',
}: {
  type: EvidenceSourceType
  className?: string
}) {
  const Icon = SOURCE_ICONS[type]
  return <Icon className={className} aria-hidden="true" />
}

export function SourceBadge({ type }: { type: EvidenceSourceType }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-fog-600 bg-fog-800 px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-mist-300 uppercase">
      <SourceIcon type={type} className="size-3" />
      {SOURCE_META[type].shortLabel}
    </span>
  )
}
