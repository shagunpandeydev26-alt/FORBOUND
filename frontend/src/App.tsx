import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Sidebar } from './components/layout/Sidebar'
import { Topbar } from './components/layout/Topbar'
import { ErrorBoundary } from './components/ui/ErrorBoundary'
import { LoadingState } from './components/ui/States'
import { DEMO_EVIDENCE, DEMO_SEGMENTS, DEMO_TIMELINE_EVENTS } from './data/demo'
import { SOURCE_META } from './lib/conditions'
import { createId } from './lib/id'
import {
  evidenceToFusionObservation,
  fuseSegmentAssessment,
} from './lib/fusion'
import type { FusionAssessment } from './lib/fusion'
import { useNow } from './lib/useNow'
import type {
  EvidenceItem,
  ObservationInput,
  RoadSegment,
  Submission,
  TimelineEvent,
  ViewId,
} from './types'
import { EvidenceView } from './views/EvidenceView'
import { OverviewView } from './views/OverviewView'
import { SubmitView } from './views/SubmitView'

// Map and timeline pull in Leaflet and Recharts, so load them on demand.
const MapView = lazy(() =>
  import('./views/MapView').then((module) => ({ default: module.MapView })),
)
const TimelineView = lazy(() =>
  import('./views/TimelineView').then((module) => ({
    default: module.TimelineView,
  })),
)

function App() {
  const now = useNow(60_000)
  const [activeView, setActiveView] = useState<ViewId>('overview')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [segments, setSegments] = useState<RoadSegment[]>([])
  const [evidence, setEvidence] = useState<EvidenceItem[]>([])
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [timelineEvents, setTimelineEvents] =
    useState<TimelineEvent[]>(DEMO_TIMELINE_EVENTS)
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null)
  const [lastFusionChange, setLastFusionChange] = useState<{
    segmentId: string
    before: FusionAssessment
    after: FusionAssessment
  } | null>(null)

  // Hydrate the simulated feed once on mount.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSegments(DEMO_SEGMENTS)
      setEvidence(DEMO_EVIDENCE)
      setLoading(false)
    }, 650)
    return () => window.clearTimeout(timer)
  }, [])

  // Fusion view of the current evidence log, recomputed when it changes.
  const assessments = useMemo(() => {
    const bySegment: Record<string, FusionAssessment> = {}
    for (const segment of segments) {
      bySegment[segment.id] = fuseSegmentAssessment({
        segmentId: segment.id,
        observations: evidence
          .filter((item) => item.segmentId === segment.id)
          .map(evidenceToFusionObservation),
        now,
      })
    }
    return bySegment
  }, [segments, evidence, now])

  const handleInspectSegment = (segmentId: string) => {
    setSelectedSegmentId(segmentId)
    setActiveView('map')
  }

  const handleSubmitObservation = (input: ObservationInput) => {
    const reliability = SOURCE_META[input.sourceType].reliability
    const nowIso = new Date().toISOString()
    const nowMs = Date.parse(nowIso)
    const segment = segments.find((item) => item.id === input.segmentId)
    const priorEvidence = evidence.filter(
      (item) => item.segmentId === input.segmentId,
    )

    const before = fuseSegmentAssessment({
      segmentId: input.segmentId,
      observations: priorEvidence.map(evidenceToFusionObservation),
      now: nowMs,
    })

    const newEvidence: EvidenceItem = {
      id: createId('ev'),
      segmentId: input.segmentId,
      sourceType: input.sourceType,
      sourceName: 'Field submission · this device',
      condition: input.condition,
      reliability,
      confidence: Math.round(reliability * 0.9),
      observedAt: nowIso,
      summary: input.description,
    }

    const after = fuseSegmentAssessment({
      segmentId: input.segmentId,
      observations: [newEvidence, ...priorEvidence].map(
        evidenceToFusionObservation,
      ),
      now: nowMs,
    })

    setSegments((previous) =>
      previous.map((item) =>
        item.id !== input.segmentId
          ? item
          : {
              ...item,
              condition: after.condition,
              confidence: after.confidence,
              updatedAt: nowIso,
              status: item.status === 'offline' ? 'online' : item.status,
              activeSources: item.activeSources.includes(input.sourceType)
                ? item.activeSources
                : [...item.activeSources, input.sourceType],
            },
      ),
    )

    setEvidence((previous) => [newEvidence, ...previous])

    setSubmissions((previous) => [
      {
        ...input,
        id: createId('sub'),
        submittedAt: nowIso,
      },
      ...previous,
    ])

    setTimelineEvents((previous) => [
      {
        id: createId('tl'),
        segmentId: input.segmentId,
        at: nowIso,
        from: segment?.condition ?? 'unknown',
        to: after.condition,
        sourceType: input.sourceType,
        confidence: after.confidence,
        origin: 'submission',
      },
      ...previous,
    ])

    setLastFusionChange({ segmentId: input.segmentId, before, after })
  }

  const renderView = () => {
    switch (activeView) {
      case 'overview':
        return (
          <OverviewView
            segments={segments}
            evidence={evidence}
            loading={loading}
            onInspectSegment={handleInspectSegment}
            onOpenEvidence={() => setActiveView('evidence')}
          />
        )
      case 'map':
        return (
          <MapView
            segments={segments}
            loading={loading}
            selectedSegmentId={selectedSegmentId}
            onSelectSegment={setSelectedSegmentId}
          />
        )
      case 'evidence':
        return (
          <EvidenceView
            evidence={evidence}
            segments={segments}
            assessments={assessments}
            loading={loading}
          />
        )
      case 'timeline':
        return (
          <TimelineView
            segments={segments}
            events={timelineEvents}
            loading={loading}
          />
        )
      case 'submit':
        return (
          <SubmitView
            segments={segments}
            submissions={submissions}
            lastFusionChange={lastFusionChange}
            loading={loading}
            onSubmit={handleSubmitObservation}
          />
        )
    }
  }

  return (
    <div className="min-h-svh lg:pl-64">
      <Sidebar
        activeView={activeView}
        onNavigate={setActiveView}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />
      <Topbar
        activeView={activeView}
        onOpenMobileNav={() => setMobileNavOpen(true)}
      />
      <main className="px-4 py-5 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-[1500px]">
          <ErrorBoundary resetKey={activeView}>
            <Suspense
              fallback={
                <LoadingState label="Loading module…" rows={3} />
              }
            >
              {renderView()}
            </Suspense>
          </ErrorBoundary>
        </div>
      </main>
      <footer className="border-t border-fog-700/50 px-4 py-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-2 text-[10px] text-mist-500">
          <span>FOGBOUND · Road visibility intelligence network</span>
          <span>
            Frontend milestone · all telemetry simulated · no live sensors
          </span>
        </div>
      </footer>
    </div>
  )
}

export default App
