import { Inbox, RefreshCw, WifiOff } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export function LoadingState({
  label = 'Loading telemetry…',
  rows = 3,
}: {
  label?: string
  rows?: number
}) {
  return (
    <div className="space-y-3" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-xl border border-fog-700/70 bg-fog-850 p-4"
        >
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-lg bg-fog-700" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-1/3 rounded bg-fog-700" />
              <div className="h-2.5 w-2/3 rounded bg-fog-700/70" />
            </div>
            <div className="h-5 w-16 rounded-full bg-fog-700" />
          </div>
          <div className="mt-4 h-1.5 w-full rounded-full bg-fog-700/60" />
        </div>
      ))}
    </div>
  )
}

export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
}: {
  title: string
  description: string
  icon?: LucideIcon
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-fog-600 bg-fog-900/50 px-6 py-12 text-center">
      <span className="grid size-11 place-items-center rounded-xl border border-fog-600 bg-fog-800 text-mist-400">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <h3 className="mt-4 text-sm font-semibold text-mist-200">{title}</h3>
      <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-mist-500">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorState({
  title = 'Telemetry unavailable',
  description = 'The simulated feed could not be loaded. Retry to reconnect to the demo source.',
  onRetry,
  retryLabel = 'Retry feed',
}: {
  title?: string
  description?: string
  onRetry?: () => void
  retryLabel?: string
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-xl border border-rose-400/20 bg-rose-400/5 px-6 py-12 text-center"
    >
      <span className="grid size-11 place-items-center rounded-xl border border-rose-400/25 bg-rose-400/10 text-rose-300">
        <WifiOff className="size-5" aria-hidden="true" />
      </span>
      <h3 className="mt-4 text-sm font-semibold text-mist-200">{title}</h3>
      <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-mist-500">
        {description}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="btn btn-ghost mt-4 px-3 py-1.5 text-xs"
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          {retryLabel}
        </button>
      )}
    </div>
  )
}
