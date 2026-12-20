import { CONDITION_META } from '../../lib/conditions'
import type { VisibilityCondition } from '../../types'

interface ConditionBadgeProps {
  condition: VisibilityCondition
  className?: string
}

export function ConditionBadge({
  condition,
  className = '',
}: ConditionBadgeProps) {
  const meta = CONDITION_META[condition]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${meta.badgeClass} ${className}`}
    >
      <span
        className={`size-1.5 rounded-full ${meta.dotClass}`}
        aria-hidden="true"
      />
      {meta.label}
    </span>
  )
}

interface ConditionDotProps {
  condition: VisibilityCondition
  className?: string
}

export function ConditionDot({
  condition,
  className = 'size-2',
}: ConditionDotProps) {
  return (
    <span
      className={`inline-block rounded-full ${CONDITION_META[condition].dotClass} ${className}`}
      aria-hidden="true"
    />
  )
}
