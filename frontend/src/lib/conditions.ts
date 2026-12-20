import type { EvidenceSourceType, VisibilityCondition } from '../types'

export const CONDITION_ORDER: VisibilityCondition[] = [
  'clear',
  'reduced',
  'dense',
  'unknown',
]

interface ConditionMeta {
  label: string
  /** Categorical severity used for prioritisation; not a distance. */
  severity: number
  hex: string
  badgeClass: string
  dotClass: string
  barClass: string
}

export const CONDITION_META: Record<VisibilityCondition, ConditionMeta> = {
  clear: {
    label: 'Clear',
    severity: 0,
    hex: '#34d399',
    badgeClass: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
    dotClass: 'bg-emerald-400',
    barClass: 'bg-emerald-400',
  },
  reduced: {
    label: 'Reduced',
    severity: 1,
    hex: '#fbbf24',
    badgeClass: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
    dotClass: 'bg-amber-400',
    barClass: 'bg-amber-400',
  },
  dense: {
    label: 'Dense',
    severity: 3,
    hex: '#fb7185',
    badgeClass: 'border-rose-400/30 bg-rose-400/10 text-rose-300',
    dotClass: 'bg-rose-400',
    barClass: 'bg-rose-400',
  },
  unknown: {
    label: 'Unknown',
    severity: 2,
    hex: '#94a3b8',
    badgeClass: 'border-slate-400/30 bg-slate-400/10 text-slate-300',
    dotClass: 'bg-slate-400',
    barClass: 'bg-slate-400',
  },
}

interface SourceMeta {
  label: string
  shortLabel: string
  /** Default reliability weight for the source class, 0-100. */
  reliability: number
  description: string
}

export const SOURCE_META: Record<EvidenceSourceType, SourceMeta> = {
  camera: {
    label: 'Camera observation',
    shortLabel: 'Camera',
    reliability: 90,
    description: 'Fixed roadside camera frames, scored by image clarity.',
  },
  weather: {
    label: 'Weather reading',
    shortLabel: 'Weather',
    reliability: 86,
    description: 'Local atmospheric station telemetry, not a road sensor.',
  },
  driver: {
    label: 'Driver report',
    shortLabel: 'Driver',
    reliability: 72,
    description: 'Human-submitted road condition report from the field.',
  },
}

export const SOURCE_ORDER: EvidenceSourceType[] = ['camera', 'driver', 'weather']
