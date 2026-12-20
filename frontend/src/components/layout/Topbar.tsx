import { Clock, Menu } from 'lucide-react'
import { useNow } from '../../lib/useNow'
import type { ViewId } from '../../types'
import { VIEW_META } from '../../lib/navigation'
import { DemoBadge } from '../ui/DemoBadge'

interface TopbarProps {
  activeView: ViewId
  onOpenMobileNav: () => void
}

export function Topbar({ activeView, onOpenMobileNav }: TopbarProps) {
  const now = useNow(60_000)
  const meta = VIEW_META[activeView]
  const time = new Date(now).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-fog-700/70 bg-fog-950/80 px-4 backdrop-blur-xl sm:px-6">
      <button
        type="button"
        onClick={onOpenMobileNav}
        className="rounded-md border border-fog-600 bg-fog-800 p-1.5 text-mist-300 hover:bg-fog-700 lg:hidden"
        aria-label="Open navigation"
      >
        <Menu className="size-4" />
      </button>

      <div className="min-w-0 flex-1">
        <p className="text-[9px] tracking-[0.18em] text-mist-500 uppercase">
          FOGBOUND / {meta.label}
        </p>
        <h1 className="truncate text-sm font-semibold text-mist-100 sm:text-base">
          {meta.title}
        </h1>
      </div>

      <DemoBadge className="hidden sm:inline-flex" />

      <div className="hidden items-center gap-1.5 border-l border-fog-700 pl-3 text-xs text-mist-500 md:flex">
        <Clock className="size-3.5" aria-hidden="true" />
        <span className="font-mono tabular-nums">{time}</span>
        <span className="text-mist-500">IST</span>
      </div>
    </header>
  )
}
