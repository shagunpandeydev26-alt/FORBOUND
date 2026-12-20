import type { ViewId } from '../types'

export const VIEW_ORDER: ViewId[] = [
  'overview',
  'map',
  'evidence',
  'timeline',
  'submit',
]

export const VIEW_META: Record<
  ViewId,
  { label: string; title: string; description: string }
> = {
  overview: {
    label: 'Overview',
    title: 'Network overview',
    description: 'Current road visibility posture across the Lucknow sector.',
  },
  map: {
    label: 'Visibility Map',
    title: 'Visibility map',
    description: 'Geospatial view of monitored road segments.',
  },
  evidence: {
    label: 'Evidence Intelligence',
    title: 'Evidence intelligence',
    description: 'Every observation behind the current road truth.',
  },
  timeline: {
    label: 'Road Timeline',
    title: 'Road truth timeline',
    description: 'How the visibility picture has moved over the last 24 hours.',
  },
  submit: {
    label: 'Submit Observation',
    title: 'Submit observation',
    description: 'Add a field signal to the local demo dashboard.',
  },
}
