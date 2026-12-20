import { ArrowRight, Route } from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ConditionBadge } from '../components/ui/ConditionBadge'
import { DemoBadge } from '../components/ui/DemoBadge'
import { EmptyState, LoadingState } from '../components/ui/States'
import { SourceBadge } from '../components/ui/SourceBadge'
import { CONDITION_META, CONDITION_ORDER } from '../lib/conditions'
import { formatAge, formatClock } from '../lib/time'
import { useNow } from '../lib/useNow'
import { NETWORK_SNAPSHOTS, DEMO_TIMELINE_EVENTS } from '../data/demo'
import type { RoadSegment, TimelineEvent } from '../types'

const TOOLTIP_STYLE = {
  background: '#0f1724',
  border: '1px solid #243349',
  borderRadius: 8,
  fontSize: 11,
  color: '#d2dfef',
}

interface TimelineViewProps {
  segments: RoadSegment[]
  events?: TimelineEvent[]
  loading: boolean
}

export function TimelineView({
  segments,
  events = DEMO_TIMELINE_EVENTS,
  loading,
}: TimelineViewProps) {
  const now = useNow()
  const [segmentFilter, setSegmentFilter] = useState<string>('all')

  const segmentById = useMemo(() => {
    const map = new Map<string, RoadSegment>()
    for (const segment of segments) map.set(segment.id, segment)
    return map
  }, [segments])

  const filteredEvents = useMemo(
    () =>
      events
        .filter(
          (event) =>
            segmentFilter === 'all' || event.segmentId === segmentFilter,
        )
        .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()),
    [events, segmentFilter],
  )

  if (loading) {
    return <LoadingState label="Loading road timeline…" rows={3} />
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="kicker">Road truth timeline</p>
          <h2 className="mt-1 text-lg font-semibold text-mist-100">
            The last 24 hours, reconstructed
          </h2>
          <p className="mt-1 text-xs text-mist-500">
            Categorical condition mix and confidence from the simulated feed.
          </p>
        </div>
        <DemoBadge />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        {/* Condition mix */}
        <section className="panel">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-fog-700/70 px-4 py-3">
            <h3 className="text-xs font-semibold text-mist-200">
              Condition mix across monitored segments
            </h3>
            <span className="rounded-full border border-fog-600 bg-fog-800 px-2 py-0.5 text-[9px] tracking-wide text-mist-400 uppercase">
              Simulated 24h snapshot
            </span>
          </div>
          <div className="p-3 sm:p-4">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={NETWORK_SNAPSHOTS}
                  margin={{ top: 8, right: 8, bottom: 0, left: -20 }}
                >
                  <CartesianGrid
                    stroke="#1a2637"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="time"
                    tick={{ fill: '#64789a', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    interval={1}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#64789a', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    labelStyle={{ color: '#8ca1c0' }}
                    cursor={{ stroke: '#33465f' }}
                  />
                  {CONDITION_ORDER.map((condition) => (
                    <Area
                      key={condition}
                      type="monotone"
                      dataKey={condition}
                      stackId="1"
                      name={CONDITION_META[condition].label}
                      stroke={CONDITION_META[condition].hex}
                      fill={CONDITION_META[condition].hex}
                      fillOpacity={0.2}
                      strokeWidth={1.5}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 px-1">
              {CONDITION_ORDER.map((condition) => (
                <span
                  key={condition}
                  className="flex items-center gap-1.5 text-[10px] text-mist-400"
                >
                  <span
                    className="size-1.5 rounded-full"
                    style={{ background: CONDITION_META[condition].hex }}
                  />
                  {CONDITION_META[condition].label}
                </span>
              ))}
            </div>
            <p className="mt-2 border-t border-fog-700/60 px-1 pt-2 text-[10px] leading-relaxed text-mist-500">
              Fixed simulated history, not live measurements. Session
              submissions appear only in the change log below.
            </p>
          </div>
        </section>

        {/* Confidence trend */}
        <section className="panel">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-fog-700/70 px-4 py-3">
            <h3 className="text-xs font-semibold text-mist-200">
              Mean confidence trend
            </h3>
            <span className="text-[10px] text-mist-500">percent</span>
          </div>
          <div className="p-3 sm:p-4">
            <div className="h-44 w-full sm:h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={NETWORK_SNAPSHOTS}
                  margin={{ top: 8, right: 8, bottom: 0, left: -20 }}
                >
                  <CartesianGrid
                    stroke="#1a2637"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="time"
                    tick={{ fill: '#64789a', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    interval={2}
                  />
                  <YAxis
                    domain={[40, 100]}
                    tick={{ fill: '#64789a', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    labelStyle={{ color: '#8ca1c0' }}
                    cursor={{ stroke: '#33465f' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="confidence"
                    name="Mean confidence"
                    stroke="#5eead4"
                    strokeWidth={2}
                    dot={{ r: 2, fill: '#5eead4', strokeWidth: 0 }}
                    activeDot={{ r: 4, fill: '#5eead4', strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 border-t border-fog-700/60 pt-3 text-[10px] leading-relaxed text-mist-500">
              Confidence blends source reliability with observation recency.
              Values are simulated.
            </p>
          </div>
        </section>
      </div>

      {/* Event log */}
      <section className="panel">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-fog-700/70 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            <Route className="size-4 text-signal-400" aria-hidden="true" />
            <h3 className="text-xs font-semibold text-mist-200">
              Condition change log
            </h3>
          </div>
          <label className="flex items-center gap-2 text-[11px] text-mist-500">
            Segment
            <select
              value={segmentFilter}
              onChange={(event) => setSegmentFilter(event.target.value)}
              className="rounded-md border border-fog-600 bg-fog-900 px-2 py-1 text-[11px] text-mist-200 focus:border-signal-400 focus:outline-none"
            >
              <option value="all">All segments</option>
              {segments.map((segment) => (
                <option key={segment.id} value={segment.id}>
                  {segment.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {filteredEvents.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No condition changes"
              description="This segment has not changed condition in the simulated 24-hour window."
            />
          </div>
        ) : (
          <ol className="divide-y divide-fog-700/60">
            {filteredEvents.map((event) => {
              const segment = segmentById.get(event.segmentId)
              return (
                <li
                  key={event.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5"
                >
                  <span className="w-12 shrink-0 font-mono text-[11px] text-mist-400 tabular-nums">
                    {formatClock(event.at)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-mist-200">
                      {segment?.name ?? 'Unmapped segment'}
                    </p>
                    <p className="text-[10px] text-mist-500">
                      {formatAge(event.at, now)} ·{' '}
                      {event.origin === 'submission'
                        ? 'session submission'
                        : 'sample event'}
                      {event.from === event.to ? ' · no condition change' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <ConditionBadge
                      condition={event.from}
                      className="opacity-60"
                    />
                    <ArrowRight
                      className="size-3 text-mist-500"
                      aria-hidden="true"
                    />
                    <ConditionBadge condition={event.to} />
                  </div>
                  <SourceBadge type={event.sourceType} />
                  <span className="w-14 text-right font-mono text-[10px] text-mist-500">
                    {event.confidence}%
                  </span>
                </li>
              )
            })}
          </ol>
        )}
      </section>
    </div>
  )
}
