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
import { ApiError, getSegmentAssessment, postAssessment } from './lib/api'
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
  const [backendAssessments, setBackendAssessments] = useState<
    Record<string, FusionAssessment>
  >({})
  const [backendError, setBackendError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  // Hydrate the simulated feed once on mount.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSegments(DEMO_SEGMENTS)
      setEvidence(DEMO_EVIDENCE)
      setLoading(false)
    }, 650)
    return () => window.clearTimeout(timer)
  }, [])

  // Fetch any stored backend assessments (best-effort) after demo load.
  useEffect(() => {
    if (loading || segments.length === 0) return
    let cancelled = false
    ;(async () => {
      const entries = await Promise.all(
        segments.map(async (segment) => {
          try {
            const record = await getSegmentAssessment<FusionAssessment>(
              segment.id,
            )
            return [segment.id, record.assessment] as const
          } catch (error) {
            if (error instanceof ApiError && error.status === 404) return null
            return null
          }
        }),
      )
      if (cancelled) return
      const next: Record<string, FusionAssessment> = {}
      for (const entry of entries) {
        if (entry) next[entry[0]] = entry[1]
      }
      if (Object.keys(next).length > 0) {
        setBackendAssessments((prev) => ({ ...prev, ...next }))
      }
    })().catch(() => {
      if (!cancelled) setBackendError('Backend unavailable; showing local demo fusion.')
    })
    return () => {
      cancelled = true
    }
  }, [loading, segments])

  // Fusion view: prefer actual backend assessment when present, else local fallback.
  const assessments = useMemo(() => {
    const bySegment: Record<string, FusionAssessment> = {}
    for (const segment of segments) {
      bySegment[segment.id] =
        backendAssessments[segment.id] ??
        fuseSegmentAssessment({
          segmentId: segment.id,
          observations: evidence
            .filter((item) => item.segmentId === segment.id)
            .map(evidenceToFusionObservation),
          now,
        })
    }
    return bySegment
  }, [segments, evidence, now, backendAssessments])

  const handleInspectSegment = (segmentId: string) => {
    setSelectedSegmentId(segmentId)
    setActiveView('map')
  }

  const handleSubmitObservation = async (input: ObservationInput) => {
    const reliability = SOURCE_META[input.sourceType].reliability
    const nowIso = new Date().toISOString()
    const nowMs = Date.parse(nowIso)
    const segment = segments.find((item) => item.id === input.segmentId)
    const priorEvidence = evidence.filter(
      (item) => item.segmentId === input.segmentId,
    )

    const before =
      backendAssessments[input.segmentId] ??
      fuseSegmentAssessment({
        segmentId: input.segmentId,
        observations: priorEvidence.map(evidenceToFusionObservation),
        now: nowMs,
      })

    // Manual submissions use a unique source identity per submission so separate
    // user reports are not collapsed as sensor-resend duplicates. Demo/sensor
    // evidence keeps stable sourceIds to preserve legitimate deduplication.
    const sourceId = createId('src')
    const newEvidence: EvidenceItem = {
      id: createId('ev'),
      segmentId: input.segmentId,
      sourceType: input.sourceType,
      sourceId,
      sourceName: 'Field submission ? this device',
      condition: input.condition,
      reliability,
      confidence: Math.round(reliability * 0.9),
      observedAt: nowIso,
      summary: input.description,
    }

    const allObservations = [newEvidence, ...priorEvidence]
    setSubmitting(true)
    setSubmitError(null)
    let after: FusionAssessment
    let usedBackend = false
    try {
      after = await postAssessment<FusionAssessment, ReturnType<typeof evidenceToFusionObservation>>({
        segmentId: input.segmentId,
        now: nowIso,
        observations: allObservations.map(evidenceToFusionObservation),
      })
      usedBackend = true
      setBackendAssessments((prev) => ({ ...prev, [input.segmentId]: after }))
      setBackendError(null)
    } catch (error) {
      // Fallback keeps the app usable offline; UI labels this as local.
      after = fuseSegmentAssessment({
        segmentId: input.segmentId,
        observations: allObservations.map(evidenceToFusionObservation),
        now: nowMs,
      })
      setSubmitError(
        error instanceof Error
          ? `Backend unavailable (${error.message}); used local fusion.`
          : 'Backend unavailable; used local fusion.',
      )
    } finally {
      setSubmitting(false)
    }

    setSegments((previous) =>
      previous.map((item) =>
        item.id !== input.segmentId
          ? item
          : {
              ...item,
              condition: after.condition,
              confidence: after.confidence,
              updatedAt: after.assessedAt ?? nowIso,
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
    if (!usedBackend) {
      // keep local assessment visible even when backend is down
      setBackendAssessments((prev) => ({ ...prev, [input.segmentId]: after }))
    }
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
            submitting={submitting}
            submitError={submitError}
            backendError={backendError}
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
