interface ConfidenceBarProps {
  value: number
  barClassName?: string
  className?: string
}

export function ConfidenceBar({
  value,
  barClassName = 'bg-signal-400',
  className = '',
}: ConfidenceBarProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)))
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Confidence ${clamped}%`}
      className={`h-1.5 w-full overflow-hidden rounded-full bg-fog-700 ${className}`}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-500 ${barClassName}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}
