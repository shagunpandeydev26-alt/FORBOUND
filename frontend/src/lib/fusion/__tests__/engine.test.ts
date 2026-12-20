import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { DEFAULT_FUSION_CONFIG, resolveFusionConfig } from '../config.ts'
import { evidenceToFusionObservation } from '../adapters.ts'
import { fuseSegmentAssessment } from '../engine.ts'
import type { FusionConfig, FusionObservationInput } from '../types.ts'
import type { EvidenceItem, VisibilityCondition } from '../../../types.ts'
import { DEMO_EVIDENCE } from '../../../data/demo.ts'
import { computeEvidenceWeight } from '../weighting.ts'

const NOW = Date.parse('2026-12-20T12:00:00.000Z')
const MINUTE = 60_000
const HOUR = 60 * MINUTE
const SEGMENT = 'seg-test'

const iso = (offsetMs: number) => new Date(NOW - offsetMs).toISOString()

function obs(
  overrides: Partial<FusionObservationInput> = {},
): FusionObservationInput {
  return {
    id: 'obs-1',
    segmentId: SEGMENT,
    condition: 'reduced',
    sourceType: 'camera',
    sourceId: 'cam-1',
    reliability: 90,
    confidence: 90,
    observedAt: iso(10 * MINUTE),
    ...overrides,
  }
}

function fuse(
  observations: FusionObservationInput[],
  config?: Partial<FusionConfig>,
) {
  return fuseSegmentAssessment({
    segmentId: SEGMENT,
    observations,
    now: NOW,
    config,
  })
}

describe('single-source observations', () => {
  it('assesses a condition from one fresh high-quality source', () => {
    const result = fuse([obs()])

    assert.equal(result.condition, 'reduced')
    assert.equal(result.aggregationReason, 'selected')
    assert.equal(result.validObservations, 1)
    assert.equal(result.agreement, 1)
    assert.equal(result.confidenceKind, 'heuristic')
    assert.ok(result.confidence > 0 && result.confidence < 100)
    assert.equal(result.conflicts.length, 0)
  })

  it('applies the weighting formula R * C * exp(-t/tau)', () => {
    const tau = DEFAULT_FUSION_CONFIG.freshnessTauMs
    const { weight, freshness } = computeEvidenceWeight({
      reliability: 90,
      confidence: 80,
      ageMs: tau,
      tauMs: tau,
    })
    const expected = 0.9 * 0.8 * Math.exp(-1)
    assert.ok(Math.abs(weight - expected) < 1e-12)
    assert.ok(Math.abs(freshness - Math.exp(-1)) < 1e-12)
  })

  it('clamps negative ages to full freshness', () => {
    const { freshness, weight } = computeEvidenceWeight({
      reliability: 100,
      confidence: 100,
      ageMs: -5_000,
      tauMs: HOUR,
    })
    assert.equal(freshness, 1)
    assert.equal(weight, 1)
  })
})

describe('conflicting observations', () => {
  it('selects the heavier condition and reports the dissent', () => {
    const result = fuse([
      obs({ condition: 'reduced', reliability: 90, confidence: 90 }),
      obs({
        id: 'obs-2',
        condition: 'dense',
        sourceType: 'driver',
        sourceId: 'drv-1',
        reliability: 72,
        confidence: 68,
      }),
    ])

    assert.equal(result.condition, 'reduced')
    assert.ok(result.agreement < 1)
    assert.equal(result.conflicts.length, 1)
    assert.equal(result.conflicts[0].condition, 'dense')
    assert.ok(result.conflicts[0].share > 0)
    assert.deepEqual(result.conflicts[0].evidenceIds, ['obs-2'])
  })

  it('lowers confidence compared with an uncontested observation', () => {
    const camera = obs()
    const single = fuse([camera])
    const contested = fuse([
      camera,
      obs({
        id: 'obs-2',
        condition: 'dense',
        sourceType: 'driver',
        sourceId: 'drv-1',
        reliability: 72,
        confidence: 68,
      }),
    ])

    assert.ok(contested.confidence < single.confidence)
    assert.ok(contested.breakdown.conflictFactor < 1)
  })

  it('returns Unknown when the leading conditions are tied', () => {
    const shared = {
      reliability: 90,
      confidence: 90,
      sourceType: 'camera' as const,
    }
    const first = fuse([
      obs({ ...shared, id: 'a', sourceId: 'a', condition: 'clear' }),
      obs({ ...shared, id: 'b', sourceId: 'b', condition: 'dense' }),
    ])
    const reversed = fuse([
      obs({ ...shared, id: 'b', sourceId: 'b', condition: 'dense' }),
      obs({ ...shared, id: 'a', sourceId: 'a', condition: 'clear' }),
    ])

    assert.equal(first.condition, 'unknown')
    assert.equal(first.aggregationReason, 'tied_evidence')
    assert.deepEqual(first, reversed)
  })
})

describe('conservative tie-breaking', () => {
  const tie = (a: VisibilityCondition, b: VisibilityCondition) => {
    const shared = {
      reliability: 90,
      confidence: 90,
      sourceType: 'camera' as const,
    }
    return fuse([
      obs({ ...shared, id: 'a', sourceId: 'a', condition: a }),
      obs({ ...shared, id: 'b', sourceId: 'b', condition: b }),
    ])
  }

  for (const [a, b] of [
    ['clear', 'dense'],
    ['reduced', 'dense'],
    ['clear', 'reduced'],
  ] as const) {
    it(`returns Unknown for a ${a} vs ${b} tie`, () => {
      const result = tie(a, b)

      assert.equal(result.condition, 'unknown')
      assert.equal(result.aggregationReason, 'tied_evidence')
      assert.equal(result.confidence, 0)
      assert.deepEqual(
        result.conflicts.map((conflict) => conflict.condition).sort(),
        [a, b].sort(),
      )
      for (const conflict of result.conflicts) {
        assert.ok(Math.abs(conflict.share - 0.5) < 1e-12)
      }
      assert.match(result.explanation, /tied/)
      assert.match(result.explanation, /cannot be determined/)
    })
  }

  it('returns Unknown for a multi-way tie and keeps every conflict', () => {
    const shared = {
      reliability: 90,
      confidence: 90,
      sourceType: 'camera' as const,
    }
    const result = fuse([
      obs({ ...shared, id: 'a', sourceId: 'a', condition: 'clear' }),
      obs({ ...shared, id: 'b', sourceId: 'b', condition: 'reduced' }),
      obs({ ...shared, id: 'c', sourceId: 'c', condition: 'dense' }),
    ])

    assert.equal(result.condition, 'unknown')
    assert.equal(result.aggregationReason, 'tied_evidence')
    assert.equal(result.conflicts.length, 3)
    for (const conflict of result.conflicts) {
      assert.ok(Math.abs(conflict.share - 1 / 3) < 1e-12)
    }
  })

  it('still selects a decisive winner', () => {
    const result = fuse([
      obs({ id: 'a', sourceId: 'a', reliability: 90, confidence: 90 }),
      obs({
        id: 'b',
        sourceId: 'b',
        condition: 'dense',
        sourceType: 'driver',
        reliability: 72,
        confidence: 68,
      }),
    ])

    assert.equal(result.condition, 'reduced')
    assert.equal(result.aggregationReason, 'selected')
  })
})

describe('stale observations', () => {
  it('flags stale evidence and down-weights it', () => {
    const fresh = fuse([obs()])
    const stale = fuse([obs({ observedAt: iso(24 * HOUR) })])

    assert.equal(stale.staleObservations, 1)
    assert.ok(stale.contributing[0].weight < fresh.contributing[0].weight)
    assert.ok(stale.confidence < fresh.confidence)
  })

  it('rejects evidence beyond the retention window', () => {
    const result = fuse([obs({ observedAt: iso(80 * HOUR) })])

    assert.equal(result.condition, 'unknown')
    assert.equal(result.invalidObservations, 1)
    assert.equal(result.rejected[0].code, 'expired')
    assert.equal(result.confidence, 0)
  })

  it('keeps evidence exactly at the retention boundary', () => {
    const result = fuse([obs({ observedAt: iso(72 * HOUR) })])

    assert.equal(result.validObservations, 1)
    assert.equal(result.invalidObservations, 0)
    assert.equal(result.staleObservations, 1)
  })
})

describe('duplicate observations', () => {
  it('counts repeats from one source inside the window once', () => {
    const result = fuse([
      obs({ id: 'newest', observedAt: iso(5 * MINUTE) }),
      obs({ id: 'older', observedAt: iso(10 * MINUTE) }),
    ])

    assert.equal(result.validObservations, 1)
    assert.equal(result.duplicateObservations, 1)
    assert.equal(result.contributing[0].id, 'newest')
  })

  it('keeps reports outside the dedupe window', () => {
    const result = fuse([
      obs({ id: 'newest', observedAt: iso(5 * MINUTE) }),
      obs({ id: 'older', observedAt: iso(30 * MINUTE) }),
    ])

    assert.equal(result.validObservations, 2)
    assert.equal(result.duplicateObservations, 0)
  })

  it('does not dedupe different source IDs with the same display/source name context', () => {
    const result = fuse([
      obs({
        id: 'sub-1',
        sourceId: 'src-device-a',
        sourceType: 'driver',
        condition: 'dense',
        observedAt: iso(1 * MINUTE),
      }),
      obs({
        id: 'sub-2',
        sourceId: 'src-device-b',
        sourceType: 'driver',
        condition: 'dense',
        observedAt: iso(2 * MINUTE),
      }),
    ])

    assert.equal(result.validObservations, 2)
    assert.equal(result.duplicateObservations, 0)
    assert.deepEqual(
      result.contributing.map((item) => item.sourceId).sort(),
      ['src-device-a', 'src-device-b'],
    )
  })

  it('preserves different conditions from the same source', () => {
    const result = fuse([
      obs({
        id: 'sub-clear',
        sourceId: 'src-device-a',
        condition: 'clear',
        observedAt: iso(1 * MINUTE),
      }),
      obs({
        id: 'sub-dense',
        sourceId: 'src-device-a',
        condition: 'dense',
        observedAt: iso(2 * MINUTE),
      }),
    ])

    assert.equal(result.validObservations, 2)
    assert.equal(result.duplicateObservations, 0)
  })
})

describe('invalid evidence', () => {
  it('rejects out-of-range and non-finite confidence values', () => {
    const result = fuse([
      obs({ id: 'high', confidence: 140 }),
      obs({ id: 'nan', confidence: Number.NaN }),
    ])

    assert.equal(result.condition, 'unknown')
    assert.equal(result.invalidObservations, 2)
    assert.equal(result.confidence, 0)
    assert.deepEqual(
      result.rejected.map((rejection) => rejection.code),
      ['invalid_confidence', 'invalid_confidence'],
    )
  })

  it('rejects observations for another segment', () => {
    const result = fuse([obs({ segmentId: 'seg-other' })])
    assert.equal(result.rejected[0].code, 'segment_mismatch')
  })

  it('rejects unparseable timestamps', () => {
    const result = fuse([obs({ observedAt: 'not-a-date' })])
    assert.equal(result.rejected[0].code, 'invalid_timestamp')
  })

  it('rejects missing ids, segments, conditions and source types', () => {
    const result = fuse([
      obs({ id: undefined }),
      obs({ id: 'no-segment', segmentId: undefined }),
      obs({ id: 'bad-condition', condition: 'foggy' }),
      obs({ id: 'bad-source', sourceType: 'satellite' }),
      obs({ id: 'bad-reliability', reliability: 101 }),
    ])

    assert.deepEqual(
      result.rejected.map((rejection) => rejection.code),
      [
        'missing_id',
        'missing_segment',
        'invalid_condition',
        'invalid_source_type',
        'invalid_reliability',
      ],
    )
  })

  it('accepts Date timestamps and warns when the source id is missing', () => {
    const result = fuse([
      obs({ observedAt: new Date(NOW - 5 * MINUTE), sourceId: undefined }),
    ])

    assert.equal(result.validObservations, 1)
    assert.ok(result.warnings.some((warning) => /no source id/.test(warning)))
  })
})

describe('aggregation guards', () => {
  it('requires the configured minimum number of informative observations', () => {
    const result = fuse([obs()], { minObservations: 2 })
    assert.equal(result.condition, 'unknown')
    assert.equal(result.aggregationReason, 'insufficient_observations')
  })

  it('never selects a condition from zero total weight', () => {
    const result = fuse([obs({ confidence: 0 })], { minTotalWeight: 0 })

    assert.equal(result.condition, 'unknown')
    assert.equal(result.aggregationReason, 'below_min_weight')
    assert.equal(result.confidence, 0)
  })

  it('returns Unknown when no condition is decisive', () => {
    const result = fuse(
      [
        obs({ id: 'a', sourceId: 'a', condition: 'clear' }),
        obs({
          id: 'b',
          sourceId: 'b',
          condition: 'reduced',
          sourceType: 'driver',
          reliability: 72,
          confidence: 68,
        }),
      ],
      { minLeadingShare: 0.7 },
    )

    assert.equal(result.condition, 'unknown')
    assert.equal(result.aggregationReason, 'no_leading_condition')
  })

  it('falls back to defaults for invalid configuration values', () => {
    const resolved = resolveFusionConfig({
      freshnessTauMs: -1,
      minLeadingShare: 2,
      minObservations: 0,
      quantityScale: Number.NaN,
    })

    assert.equal(resolved.freshnessTauMs, DEFAULT_FUSION_CONFIG.freshnessTauMs)
    assert.equal(resolved.minLeadingShare, DEFAULT_FUSION_CONFIG.minLeadingShare)
    assert.equal(resolved.minObservations, DEFAULT_FUSION_CONFIG.minObservations)
    assert.equal(resolved.quantityScale, DEFAULT_FUSION_CONFIG.quantityScale)
  })
})

describe('missing evidence', () => {
  it('returns Unknown with zero confidence for an empty set', () => {
    const result = fuse([])

    assert.equal(result.condition, 'unknown')
    assert.equal(result.confidence, 0)
    assert.equal(result.validObservations, 0)
    assert.equal(result.aggregationReason, 'no_evidence')
    assert.match(result.explanation, /Unknown/)
  })
})

describe('unknown conditions', () => {
  it('stays Unknown when every report is Unknown', () => {
    const result = fuse([
      obs({ id: 'u1', condition: 'unknown' }),
      obs({ id: 'u2', condition: 'unknown', sourceId: 'drv-1' }),
    ])

    assert.equal(result.condition, 'unknown')
    assert.equal(result.aggregationReason, 'no_informative_evidence')
    assert.equal(result.confidence, 0)
    assert.ok(result.unknownWeight > 0)
  })

  it('uses informative evidence while accounting for Unknown reports', () => {
    const result = fuse([
      obs({ id: 'clear', condition: 'clear' }),
      obs({ id: 'unknown', condition: 'unknown', sourceId: 'drv-1' }),
    ])

    assert.equal(result.condition, 'clear')
    assert.ok(result.unknownWeight > 0)
    assert.ok(result.breakdown.unknownFactor < 1)
  })
})

describe('multiple independent sources', () => {
  it('raises confidence with source diversity for agreeing evidence', () => {
    const camera = obs()
    const single = fuse([camera])
    const multi = fuse([
      camera,
      obs({
        id: 'drv-1',
        sourceType: 'driver',
        sourceId: 'drv-1',
        reliability: 72,
        confidence: 68,
      }),
      obs({
        id: 'wx-1',
        sourceType: 'weather',
        sourceId: 'wx-1',
        reliability: 86,
        confidence: 82,
      }),
    ])

    assert.equal(multi.condition, 'reduced')
    assert.equal(multi.agreement, 1)
    assert.ok(
      multi.breakdown.diversityFactor >
        single.breakdown.diversityFactor,
    )
    assert.ok(multi.confidence > single.confidence)
  })

  it('does not let one source inflate confidence through repetition', () => {
    const fresh = obs({ id: 'a', sourceId: 'cam-1', observedAt: iso(5 * MINUTE) })
    const single = fuse([fresh])
    const repeated = fuse([
      fresh,
      obs({ id: 'b', sourceId: 'cam-1', observedAt: iso(25 * MINUTE) }),
      obs({ id: 'c', sourceId: 'cam-1', observedAt: iso(45 * MINUTE) }),
      obs({ id: 'd', sourceId: 'cam-1', observedAt: iso(65 * MINUTE) }),
    ])

    // Outside the dedupe window, so all four are retained as valid...
    assert.equal(repeated.duplicateObservations, 0)
    assert.equal(repeated.validObservations, 4)
    // ...but quantity only counts the strongest observation per source.
    assert.equal(
      repeated.breakdown.quantityWeight,
      single.breakdown.quantityWeight,
    )
    assert.ok(repeated.confidence <= single.confidence)
  })
})

describe('weighted aggregation math', () => {
  it('sums R * C * exp(-t/tau) per condition and normalizes shares', () => {
    const tau = DEFAULT_FUSION_CONFIG.freshnessTauMs
    const weight = (minutes: number, reliability = 90, confidence = 90) =>
      (reliability / 100) *
      (confidence / 100) *
      Math.exp(-(minutes * MINUTE) / tau)

    const result = fuse([
      obs({ id: 'a', sourceId: 'a', observedAt: iso(10 * MINUTE) }),
      obs({ id: 'b', sourceId: 'b', observedAt: iso(60 * MINUTE) }),
      obs({
        id: 'c',
        sourceId: 'c',
        condition: 'dense',
        sourceType: 'driver',
        reliability: 72,
        confidence: 68,
        observedAt: iso(120 * MINUTE),
      }),
    ])

    assert.equal(result.condition, 'reduced')
    assert.ok(
      Math.abs(
        result.weightsByCondition.reduced -
          (weight(10) + weight(60)),
      ) < 1e-12,
    )
    assert.ok(
      Math.abs(
        result.weightsByCondition.dense - weight(120, 72, 68),
      ) < 1e-12,
    )
    const shareSum = Object.values(result.shares).reduce(
      (sum, share) => sum + share,
      0,
    )
    assert.ok(Math.abs(shareSum - 1) < 1e-12)
    assert.equal(
      result.supportingWeight,
      result.weightsByCondition.reduced,
    )
  })
})

describe('evidence adapter', () => {
  it('maps a stored evidence item into engine input without loss', () => {
    const item: EvidenceItem = {
      id: 'ev-x',
      segmentId: SEGMENT,
      sourceType: 'weather',
      sourceId: 'wx-stn-1',
      sourceName: 'WX-STN-1',
      condition: 'dense',
      reliability: 86,
      confidence: 80,
      observedAt: iso(HOUR),
      summary: 'Sample reading',
    }

    assert.deepEqual(evidenceToFusionObservation(item), {
      id: 'ev-x',
      segmentId: SEGMENT,
      condition: 'dense',
      sourceType: 'weather',
      sourceId: 'wx-stn-1',
      reliability: 86,
      confidence: 80,
      observedAt: iso(HOUR),
    })
  })

  it('falls back to sourceName for legacy evidence without sourceId', () => {
    const legacy = {
      id: 'ev-legacy',
      segmentId: SEGMENT,
      sourceType: 'weather',
      sourceName: 'Legacy weather station',
      condition: 'reduced',
      reliability: 86,
      confidence: 82,
      observedAt: iso(HOUR),
      summary: 'Legacy reading',
    } as unknown as EvidenceItem

    const mapped = evidenceToFusionObservation(legacy)
    assert.equal(mapped.sourceId, 'Legacy weather station')
  })

  it('keeps demo evidence source identities for dedupe', () => {
    const gomti = DEMO_EVIDENCE.filter((item) => item.segmentId === 'seg-gomti')
    assert.deepEqual(
      gomti.map((item) => item.sourceId),
      ['wx-stn-lko-02', 'cam-lko-021'],
    )
  })
})

describe('low-confidence evidence', () => {
  it('returns Unknown when total weight is below the threshold', () => {
    const result = fuse([
      obs({ confidence: 5, reliability: 90 }),
    ])

    assert.equal(result.condition, 'unknown')
    assert.equal(result.aggregationReason, 'below_min_weight')
    assert.ok(result.totalInformativeWeight < 0.1)
  })

  it('can select a condition with low confidence once threshold is relaxed', () => {
    const result = fuse(
      [obs({ confidence: 5, reliability: 90 })],
      { minTotalWeight: 0.01 },
    )

    assert.equal(result.condition, 'reduced')
    assert.ok(result.confidence < 30)
  })
})

describe('future timestamps', () => {
  it('clamps future evidence to zero age and records a warning', () => {
    const result = fuse([
      obs({ observedAt: new Date(NOW + HOUR).toISOString() }),
    ])

    assert.equal(result.validObservations, 1)
    assert.equal(result.contributing[0].ageMs, 0)
    assert.equal(result.contributing[0].freshness, 1)
    assert.ok(result.warnings.some((warning) => /future/.test(warning)))
  })
})

describe('configuration', () => {
  it('honours a larger freshness decay constant', () => {
    const evidence = [obs({ observedAt: iso(12 * HOUR) })]
    const quick = fuse(evidence, { freshnessTauMs: 6 * HOUR })
    const slow = fuse(evidence, { freshnessTauMs: 24 * HOUR })

    assert.ok(
      slow.contributing[0].weight > quick.contributing[0].weight,
    )
  })

  it('is deterministic for identical inputs', () => {
    const input = [
      obs(),
      obs({ id: 'obs-2', sourceId: 'drv-1', sourceType: 'driver' }),
    ]
    assert.deepEqual(fuse(input), fuse(input))
  })
})

describe('explainability', () => {
  it('returns an explanation, reasons and a calibration disclaimer', () => {
    const result = fuse([obs()])

    assert.ok(result.reasons.length > 0)
    assert.match(result.explanation, /heuristic/i)
    assert.ok(
      result.reasons.some((reason) => /not a calibrated probability/.test(reason)),
    )
    assert.equal(result.confidenceKind, 'heuristic')
  })
})

describe('gomti submission regression', () => {
  it('keeps two dense manual submissions from different source IDs (not collapsed)', () => {
    const gomtiPrior = DEMO_EVIDENCE.filter((item) => item.segmentId === 'seg-gomti')
    const prior = gomtiPrior.map(evidenceToFusionObservation)
    const result = fuseSegmentAssessment({
      segmentId: 'seg-gomti',
      now: NOW,
      observations: [
        ...prior,
        {
          id: 'sub-dense-1',
          segmentId: 'seg-gomti',
          sourceType: 'driver',
          sourceId: 'src-submission-1',
          condition: 'dense',
          reliability: 72,
          confidence: 65,
          observedAt: iso(0),
        },
        {
          id: 'sub-dense-2',
          segmentId: 'seg-gomti',
          sourceType: 'driver',
          sourceId: 'src-submission-2',
          condition: 'dense',
          reliability: 72,
          confidence: 65,
          observedAt: iso(0),
        },
      ],
    })

    assert.equal(result.duplicateObservations, 0)
    assert.equal(result.validObservations, 4)
    assert.ok(result.weightsByCondition.dense > 0.9)
    // Product constraint: do not force Dense by changing weights/thresholds.
    // With current evidence weights, Reduced remains the leading condition.
    assert.equal(result.condition, 'reduced')
    assert.equal(result.aggregationReason, 'selected')
  })
})
