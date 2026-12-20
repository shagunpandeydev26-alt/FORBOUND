import { divIcon } from 'leaflet'
import { Layers, RefreshCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  ZoomControl,
} from 'react-leaflet'
import { CONDITION_META, CONDITION_ORDER } from '../../lib/conditions'
import { formatAge } from '../../lib/time'
import type { RoadSegment, VisibilityCondition } from '../../types'
import { ConditionBadge } from '../ui/ConditionBadge'
import { ConfidenceBar } from '../ui/ConfidenceBar'

const LUCKNOW_CENTER: [number, number] = [26.8467, 80.9462]

function markerIcon(condition: VisibilityCondition, selected: boolean) {
  const color = CONDITION_META[condition].hex
  const size = selected ? 21 : 15
  return divIcon({
    className: 'fog-marker',
    html: `<span class="marker-pin${selected ? ' marker-pin--selected' : ''}" style="--pin:${color}"></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -10],
  })
}

interface VisibilityMapProps {
  segments: RoadSegment[]
  selectedId: string | null
  onSelect: (segmentId: string) => void
  now: number
}

export function VisibilityMap({
  segments,
  selectedId,
  onSelect,
  now,
}: VisibilityMapProps) {
  const [tileError, setTileError] = useState(false)
  const [tileKey, setTileKey] = useState(0)
  const [visible, setVisible] = useState<Set<VisibilityCondition>>(
    () => new Set(CONDITION_ORDER),
  )

  const filtered = useMemo(
    () => segments.filter((segment) => visible.has(segment.condition)),
    [segments, visible],
  )

  const toggleCondition = (condition: VisibilityCondition) => {
    setVisible((previous) => {
      const next = new Set(previous)
      if (next.has(condition)) {
        next.delete(condition)
      } else {
        next.add(condition)
      }
      return next
    })
  }

  return (
    <div className="relative h-full min-h-[420px] w-full overflow-hidden rounded-xl border border-fog-700">
      <MapContainer
        center={LUCKNOW_CENTER}
        zoom={12}
        scrollWheelZoom
        zoomControl={false}
        className="h-full w-full"
      >
        <TileLayer
          key={tileKey}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={{ tileerror: () => setTileError(true) }}
        />
        <ZoomControl position="bottomright" />
        {filtered.map((segment) => (
          <Marker
            key={segment.id}
            position={[segment.lat, segment.lng]}
            icon={markerIcon(
              segment.condition,
              segment.id === selectedId,
            )}
            eventHandlers={{ click: () => onSelect(segment.id) }}
          >
            <Popup>
              <div className="min-w-44 space-y-2">
                <div>
                  <p className="text-xs font-semibold text-mist-100">
                    {segment.name}
                  </p>
                  <p className="text-[10px] text-mist-500">
                    {segment.corridor}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <ConditionBadge condition={segment.condition} />
                  <span className="font-mono text-[10px] text-mist-400">
                    {segment.confidence}% conf.
                  </span>
                </div>
                <ConfidenceBar
                  value={segment.confidence}
                  barClassName={CONDITION_META[segment.condition].barClass}
                />
                <p className="text-[10px] text-mist-500">
                  Updated {formatAge(segment.updatedAt, now)} · sample data
                </p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Legend / filter */}
      <div className="absolute top-3 left-3 z-[500] w-44 rounded-lg border border-fog-600/80 bg-fog-900/90 p-2.5 backdrop-blur">
        <p className="flex items-center gap-1.5 text-[9px] font-semibold tracking-[0.16em] text-mist-500 uppercase">
          <Layers className="size-3" aria-hidden="true" />
          Condition layers
        </p>
        <div className="mt-2 space-y-1">
          {CONDITION_ORDER.map((condition) => {
            const isVisible = visible.has(condition)
            const count = segments.filter(
              (segment) => segment.condition === condition,
            ).length
            return (
              <button
                key={condition}
                type="button"
                onClick={() => toggleCondition(condition)}
                aria-pressed={isVisible}
                className={`flex w-full items-center gap-2 rounded px-1.5 py-1 text-[11px] transition-colors hover:bg-fog-800 ${
                  isVisible ? 'text-mist-200' : 'text-mist-500 line-through'
                }`}
              >
                <span
                  className="size-2 rounded-full"
                  style={{
                    background: isVisible
                      ? CONDITION_META[condition].hex
                      : '#33465f',
                  }}
                />
                <span className="flex-1 text-left">
                  {CONDITION_META[condition].label}
                </span>
                <span className="font-mono text-[10px] text-mist-500">
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="absolute top-3 right-3 z-[500] rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[9px] font-semibold tracking-[0.12em] text-amber-300 uppercase backdrop-blur">
        Simulated demo layer
      </div>

      {tileError && (
        <div
          role="alert"
          className="absolute inset-x-3 bottom-12 z-[500] flex flex-wrap items-center gap-3 rounded-lg border border-rose-400/30 bg-fog-900/95 px-3 py-2 text-[11px] text-mist-300 backdrop-blur"
        >
          <span className="size-1.5 rounded-full bg-rose-400" />
          Base map tiles unavailable. Markers remain from demo data.
          <button
            type="button"
            onClick={() => {
              setTileError(false)
              setTileKey((key) => key + 1)
            }}
            className="ml-auto flex items-center gap-1 font-medium text-signal-400 hover:text-signal-300"
          >
            <RefreshCw className="size-3" aria-hidden="true" />
            Retry tiles
          </button>
        </div>
      )}

      {filtered.length === 0 && (
        <div className="pointer-events-none absolute inset-0 z-[400] grid place-items-center">
          <div className="pointer-events-auto rounded-lg border border-fog-600 bg-fog-900/95 px-4 py-3 text-center text-xs text-mist-400 backdrop-blur">
            No segments match the selected condition layers.
            <button
              type="button"
              onClick={() => setVisible(new Set(CONDITION_ORDER))}
              className="mt-1 block w-full font-medium text-signal-400 hover:text-signal-300"
            >
              Reset layers
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
