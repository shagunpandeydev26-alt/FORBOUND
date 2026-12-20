import {
  CloudFog,
  LayoutDashboard,
  Map as MapIcon,
  Radar,
  Route,
  Send,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { VIEW_META, VIEW_ORDER } from '../../lib/navigation'
import type { ViewId } from '../../types'

const NAV_ICONS: Record<ViewId, LucideIcon> = {
  overview: LayoutDashboard,
  map: MapIcon,
  evidence: Radar,
  timeline: Route,
  submit: Send,
}

interface SidebarProps {
  activeView: ViewId
  onNavigate: (view: ViewId) => void
  mobileOpen: boolean
  onCloseMobile: () => void
}

export function Sidebar({
  activeView,
  onNavigate,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-fog-950/70 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-fog-700/70 bg-fog-900/95 backdrop-blur-xl transition-transform duration-300 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Primary navigation"
      >
        <div className="flex h-16 items-center justify-between border-b border-fog-700/70 px-4">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-lg border border-signal-500/30 bg-signal-500/10 text-signal-400">
              <CloudFog className="size-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-semibold tracking-[0.16em] text-mist-100">
                FOGBOUND
              </span>
              <span className="block text-[9px] tracking-[0.14em] text-mist-500 uppercase">
                Road visibility intelligence
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1.5 text-mist-400 hover:bg-fog-800 hover:text-mist-200 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="size-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Views">
          <p className="kicker px-2 pb-2">Operations</p>
          <ul className="space-y-1">
            {VIEW_ORDER.map((view) => {
              const Icon = NAV_ICONS[view]
              const isActive = view === activeView
              return (
                <li key={view}>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate(view)
                      onCloseMobile()
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                      isActive
                        ? 'bg-signal-500/10 text-signal-300 ring-1 ring-signal-500/20 ring-inset'
                        : 'text-mist-400 hover:bg-fog-800 hover:text-mist-200'
                    }`}
                  >
                    <Icon
                      className={`size-4 shrink-0 ${
                        isActive
                          ? 'text-signal-400'
                          : 'text-mist-500 group-hover:text-mist-300'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="flex-1 text-left">
                      {VIEW_META[view].label}
                    </span>
                    {isActive && (
                      <span className="size-1.5 rounded-full bg-signal-400" />
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="border-t border-fog-700/70 p-3">
          <div className="rounded-lg border border-fog-700 bg-fog-850 p-3">
            <div className="flex items-center justify-between">
              <span className="kicker">Telemetry</span>
              <span className="flex items-center gap-1.5 text-[10px] font-medium text-amber-300">
                <span className="size-1.5 rounded-full bg-amber-300" />
                DEMO
              </span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-mist-400">
              Simulated sensor feed. No live roadside hardware is connected.
            </p>
            <div className="mt-3 flex items-center justify-between text-[10px] text-mist-500">
              <span>v0.1.0 milestone</span>
              <span>Lucknow sector</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
