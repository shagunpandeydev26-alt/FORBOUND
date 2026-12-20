import {
  ArrowRight,
  ChevronDown,
  CircleCheck,
  Inbox,
  Send,
  ShieldCheck,
} from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { FusionAssessmentCard } from '../components/fusion/FusionAssessmentCard'
import { ConditionBadge } from '../components/ui/ConditionBadge'
import { DemoBadge } from '../components/ui/DemoBadge'
import { EmptyState, LoadingState } from '../components/ui/States'
import { SourceIcon } from '../components/ui/SourceBadge'
import {
  CONDITION_META,
  CONDITION_ORDER,
  SOURCE_META,
  SOURCE_ORDER,
} from '../lib/conditions'
import type { FusionAssessment } from '../lib/fusion'
import { formatAge } from '../lib/time'
import { useNow } from '../lib/useNow'
import type {
  ObservationInput,
  RoadSegment,
  Submission,
  VisibilityCondition,
} from '../types'

type FormErrors = Partial<Record<keyof ObservationInput, string>>

const EMPTY_FORM: ObservationInput = {
  segmentId: '',
  condition: 'reduced',
  sourceType: 'driver',
  description: '',
}

interface SubmitViewProps {
  segments: RoadSegment[]
  submissions: Submission[]
  lastFusionChange: {
    segmentId: string
    before: FusionAssessment
    after: FusionAssessment
  } | null
  loading: boolean
  submitting?: boolean
  submitError?: string | null
  backendError?: string | null
  onSubmit: (input: ObservationInput) => Promise<void> | void
}

export function SubmitView({
  segments,
  submissions,
  lastFusionChange,
  loading,
  submitting = false,
  submitError = null,
  backendError = null,
  onSubmit,
}: SubmitViewProps) {
  const now = useNow()
  const [form, setForm] = useState<ObservationInput>(EMPTY_FORM)
  const [errors, setErrors] = useState<FormErrors>({})
  const [confirmed, setConfirmed] = useState(false)

  const update = <K extends keyof ObservationInput>(
    key: K,
    value: ObservationInput[K],
  ) => {
    setForm((previous) => ({ ...previous, [key]: value }))
    setErrors((previous) => ({ ...previous, [key]: undefined }))
    setConfirmed(false)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: FormErrors = {}
    if (!form.segmentId) {
      nextErrors.segmentId = 'Choose the road segment this observation belongs to.'
    }
    const description = form.description.trim()
    if (description.length === 0) {
      nextErrors.description = 'Add a short description of what you observed.'
    } else if (description.length < 12) {
      nextErrors.description =
        'Describe the observation in at least 12 characters.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setConfirmed(false)
      return
    }

    await onSubmit({ ...form, description })
    setForm((previous) => ({ ...previous, description: '' }))
    setErrors({})
    setConfirmed(true)
  }

  if (loading) {
    return <LoadingState label="Loading submission targets…" rows={2} />
  }

  const changedSegment = lastFusionChange
    ? segments.find((segment) => segment.id === lastFusionChange.segmentId)
    : undefined
  const confidenceDelta = lastFusionChange
    ? lastFusionChange.after.confidence - lastFusionChange.before.confidence
    : 0

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="kicker">Submit observation</p>
          <h2 className="mt-1 text-lg font-semibold text-mist-100">
            Add a field signal
          </h2>
          <p className="mt-1 text-xs text-mist-500">
            Submissions are fused locally and update the dashboard for this
            session.
          </p>
        </div>
        <DemoBadge />
      </div>

      {lastFusionChange && (
        <section className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-fog-700 bg-fog-850 px-3 py-2">
            <span className="kicker">Assessment updated</span>
            <span className="text-[11px] text-mist-400">
              {changedSegment?.name ?? lastFusionChange.segmentId}
            </span>
            <div className="flex items-center gap-1.5">
              <ConditionBadge
                condition={lastFusionChange.before.condition}
                className="opacity-60"
              />
              <ArrowRight
                className="size-3 text-mist-500"
                aria-hidden="true"
              />
              <ConditionBadge condition={lastFusionChange.after.condition} />
            </div>
            <span
              className={`font-mono text-[11px] ${
                confidenceDelta >= 0 ? 'text-signal-400' : 'text-rose-300'
              }`}
            >
              {confidenceDelta >= 0 ? '+' : ''}
              {confidenceDelta} pts confidence
            </span>
            <span className="ml-auto font-mono text-[10px] text-mist-500">
              {lastFusionChange.before.confidence}% →{' '}
              {lastFusionChange.after.confidence}%
            </span>
          </div>
          <FusionAssessmentCard
            assessment={lastFusionChange.after}
            segment={changedSegment}
            defaultOpen
          />
        </section>
      )}

      {(submitError || backendError) && (
        <div role="status" className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-[11px] text-amber-200">
          {submitError ?? backendError}
        </div>
      )}
      <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="panel space-y-5 p-4 sm:p-5"
        >
          {/* Segment */}
          <div>
            <label
              htmlFor="segment"
              className="mb-1.5 block text-xs font-medium text-mist-300"
            >
              Road segment <span className="text-rose-300">*</span>
            </label>
            <div className="relative">
              <select
                id="segment"
                value={form.segmentId}
                onChange={(event) => update('segmentId', event.target.value)}
                aria-invalid={Boolean(errors.segmentId)}
                aria-describedby={
                  errors.segmentId ? 'segment-error' : undefined
                }
                className={`input appearance-none pr-9 ${
                  errors.segmentId ? 'border-rose-400/60' : ''
                }`}
              >
                <option value="">Select a monitored segment…</option>
                {segments.map((segment) => (
                  <option key={segment.id} value={segment.id}>
                    {segment.name} · {segment.corridor}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-mist-500"
                aria-hidden="true"
              />
            </div>
            {errors.segmentId && (
              <p id="segment-error" className="mt-1 text-[11px] text-rose-300">
                {errors.segmentId}
              </p>
            )}
          </div>

          {/* Condition */}
          <fieldset>
            <legend className="mb-1.5 block text-xs font-medium text-mist-300">
              Visibility condition
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {CONDITION_ORDER.map((condition: VisibilityCondition) => {
                const meta = CONDITION_META[condition]
                const isActive = form.condition === condition
                return (
                  <button
                    key={condition}
                    type="button"
                    onClick={() => update('condition', condition)}
                    aria-pressed={isActive}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${
                      isActive
                        ? 'border-fog-500 bg-fog-800 text-mist-100'
                        : 'border-fog-700 bg-fog-900/60 text-mist-400 hover:border-fog-600 hover:text-mist-200'
                    }`}
                  >
                    <span
                      className="size-2 rounded-full"
                      style={{ background: meta.hex }}
                    />
                    {meta.label}
                    {isActive && (
                      <CircleCheck className="ml-auto size-3.5 text-signal-400" />
                    )}
                  </button>
                )
              })}
            </div>
            <p className="mt-1.5 text-[10px] text-mist-500">
              Categorical only. Do not estimate a visibility distance.
            </p>
          </fieldset>

          {/* Source type */}
          <fieldset>
            <legend className="mb-1.5 block text-xs font-medium text-mist-300">
              Source type
            </legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {SOURCE_ORDER.map((source) => {
                const isActive = form.sourceType === source
                return (
                  <button
                    key={source}
                    type="button"
                    onClick={() => update('sourceType', source)}
                    aria-pressed={isActive}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      isActive
                        ? 'border-signal-500/40 bg-signal-500/10 text-signal-300'
                        : 'border-fog-700 bg-fog-900/60 text-mist-400 hover:border-fog-600 hover:text-mist-200'
                    }`}
                  >
                    <SourceIcon type={source} className="size-3.5" />
                    <span className="flex-1">
                      {SOURCE_META[source].shortLabel}
                    </span>
                    <span className="font-mono text-[9px] opacity-70">
                      {SOURCE_META[source].reliability}%
                    </span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          {/* Description */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="description"
                className="text-xs font-medium text-mist-300"
              >
                Description <span className="text-rose-300">*</span>
              </label>
              <span className="font-mono text-[10px] text-mist-500">
                {form.description.length}/280
              </span>
            </div>
            <textarea
              id="description"
              rows={4}
              maxLength={280}
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description ? 'description-error' : 'description-hint'
              }
              placeholder="What did you see? e.g. mist settling near the flyover, headlights visible only close by."
              className={`input resize-none ${
                errors.description ? 'border-rose-400/60' : ''
              }`}
            />
            {errors.description ? (
              <p
                id="description-error"
                className="mt-1 text-[11px] text-rose-300"
              >
                {errors.description}
              </p>
            ) : (
              <p id="description-hint" className="mt-1 text-[10px] text-mist-500">
                Observations are attached to your local session only.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-fog-700/70 pt-4">
            <p className="text-[10px] leading-relaxed text-mist-500">
              Submitting updates the segment condition (via backend) and prepends new
              evidence.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary px-4 py-2 text-xs disabled:opacity-60"
            >
              <Send className="size-3.5" aria-hidden="true" />
              {submitting ? 'Submitting?' : 'Submit observation'}
            </button>
          </div>

          {confirmed && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-emerald-400/25 bg-emerald-400/10 px-3 py-2.5 text-[11px] text-emerald-200"
            >
              <CircleCheck
                className="mt-0.5 size-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>
                Observation recorded. The segment condition, confidence and
                evidence log have been updated for this session.
              </span>
            </div>
          )}
        </form>

        <aside className="space-y-4">
          <div className="panel p-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-signal-400" aria-hidden="true" />
              <h3 className="text-xs font-semibold text-mist-200">
                How signals are weighed
              </h3>
            </div>
            <ul className="mt-3 space-y-3">
              {SOURCE_ORDER.map((source) => (
                <li key={source} className="flex items-start gap-2.5">
                  <span className="grid size-7 shrink-0 place-items-center rounded-md border border-fog-600 bg-fog-800 text-mist-300">
                    <SourceIcon type={source} className="size-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-medium text-mist-200">
                        {SOURCE_META[source].label}
                      </p>
                      <span className="font-mono text-[10px] text-mist-400">
                        {SOURCE_META[source].reliability}%
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-mist-500">
                      {SOURCE_META[source].description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-fog-700/70 pt-3 text-[10px] leading-relaxed text-mist-500">
              In this milestone the merge is local and deterministic: the new
              confidence blends the segment's prior confidence with the
              reliability of the submitted source.
            </p>
          </div>

          <div className="panel">
            <div className="flex items-center justify-between border-b border-fog-700/70 px-4 py-3">
              <h3 className="text-xs font-semibold text-mist-200">
                Recent submissions
              </h3>
              <span className="rounded-full border border-fog-600 bg-fog-800 px-2 py-0.5 font-mono text-[10px] text-mist-400">
                {submissions.length}
              </span>
            </div>
            {submissions.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  title="Nothing submitted yet"
                  description="Your observations from this session will appear here."
                  icon={Inbox}
                />
              </div>
            ) : (
              <ul className="max-h-80 divide-y divide-fog-700/60 overflow-y-auto">
                {submissions.map((submission) => {
                  const segment = segments.find(
                    (item) => item.id === submission.segmentId,
                  )
                  return (
                    <li key={submission.id} className="px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[11px] font-medium text-mist-200">
                          {segment?.name ?? 'Unknown segment'}
                        </p>
                        <ConditionBadge condition={submission.condition} />
                      </div>
                      <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-mist-500">
                        {submission.description}
                      </p>
                      <p className="mt-1.5 flex items-center gap-2 text-[10px] text-mist-500">
                        <SourceIcon
                          type={submission.sourceType}
                          className="size-3"
                        />
                        {SOURCE_META[submission.sourceType].shortLabel}
                        <span aria-hidden="true">·</span>
                        {formatAge(submission.submittedAt, now)}
                      </p>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
