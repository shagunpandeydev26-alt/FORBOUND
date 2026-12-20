import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { handleApiRequest } from '../src/handlers/api.ts'
import { MemoryAssessmentStore } from '../src/store/memory.ts'
import { DynamoDbAssessmentStore } from '../src/store/dynamodb.ts'

const NOW = Date.parse('2026-12-20T12:00:00.000Z')

function validBody() {
  return {
    segmentId: 'seg-gomti',
    now: new Date(NOW).toISOString(),
    observations: [
      {
        id: 'obs-1',
        segmentId: 'seg-gomti',
        sourceType: 'driver',
        sourceId: 'src-device-1',
        condition: 'dense',
        reliability: 72,
        confidence: 65,
        observedAt: new Date(NOW - 60_000).toISOString(),
      },
    ],
  }
}

describe('backend API', () => {
  it('GET /health returns ok', async () => {
    const result = await handleApiRequest({ method: 'GET', path: '/health' }, new MemoryAssessmentStore())
    assert.equal(result.statusCode, 200)
    assert.equal((result.body as { ok: boolean }).ok, true)
  })

  it('POST /assessments validates and fuses using the shared engine', async () => {
    const store = new MemoryAssessmentStore()
    const result = await handleApiRequest({ method: 'POST', path: '/assessments', body: validBody() }, store) as { statusCode: number; body: { condition: string; explanation: string; contributing: unknown[]; conflicts: unknown[] } }
    assert.equal(result.statusCode, 200)
    assert.equal(result.body.condition, 'dense')
    assert.ok(result.body.explanation.length > 0)
    assert.equal(result.body.contributing.length, 1)
    assert.deepEqual(result.body.conflicts, [])
    assert.equal(await store.getAssessment('seg-gomti') !== null, true)
  })

  it('GET /segments/{id}/assessment returns stored assessment', async () => {
    const store = new MemoryAssessmentStore()
    await handleApiRequest({ method: 'POST', path: '/assessments', body: validBody() }, store)
    const result = await handleApiRequest({ method: 'GET', path: '/segments/seg-gomti/assessment' }, store) as { statusCode: number; body: { segmentId: string } }
    assert.equal(result.statusCode, 200)
    assert.equal(result.body.segmentId, 'seg-gomti')
  })

  it('GET /segments/{id}/assessment returns 404 when absent', async () => {
    const result = await handleApiRequest({ method: 'GET', path: '/segments/seg-unknown/assessment' }, new MemoryAssessmentStore())
    assert.equal(result.statusCode, 404)
  })

  it('rejects invalid bodies', async () => {
    const result = await handleApiRequest({ method: 'POST', path: '/assessments', body: { segmentId: '' } }, new MemoryAssessmentStore())
    assert.equal(result.statusCode, 400)
    assert.equal((result.body as { error: { code: string } }).error.code, 'invalid_segment_id')
  })

  it('rejects out-of-range reliability/confidence and invalid conditions', async () => {
    for (const bad of [
      { ...validBody(), observations: [{ ...validBody().observations[0], reliability: 101 }] },
      { ...validBody(), observations: [{ ...validBody().observations[0], confidence: -1 }] },
      { ...validBody(), observations: [{ ...validBody().observations[0], condition: 'foggy' }] },
      { ...validBody(), observations: [{ ...validBody().observations[0], sourceType: 'satellite' }] },
      { ...validBody(), observations: [{ ...validBody().observations[0], segmentId: 'other' }] },
    ]) {
      const result = await handleApiRequest({ method: 'POST', path: '/assessments', body: bad }, new MemoryAssessmentStore())
      assert.equal(result.statusCode, 400)
    }
  })

  it('returns 404 for unknown endpoints', async () => {
    const result = await handleApiRequest({ method: 'GET', path: '/nope' }, new MemoryAssessmentStore())
    assert.equal(result.statusCode, 404)
  })

  it('persists through DynamoDB-shaped adapter using injected client/sdk', async () => {
    const items = new Map<string, unknown>()
    const client = { send: async (cmd: unknown) => {
      const c = cmd as { constructor: { name: string }; input: { Key?: { pk: string; sk: string }; Item?: unknown; TableName: string } }
      if (c.constructor.name === 'PutCommand' && c.input.Item) items.set(`${String((c.input.Item as { pk: string }).pk)}|${String((c.input.Item as { sk: string }).sk)}`, c.input.Item)
      if (c.constructor.name === 'GetCommand') return { Item: items.get(`${String(c.input.Key?.pk)}|${String(c.input.Key?.sk)}`) }
      if (c.constructor.name === 'QueryCommand') return { Items: [...items.values()] }
      return {}
    } }
    class PutCommand { constructor(public input: unknown) {} }
    class GetCommand { constructor(public input: unknown) {} }
    class QueryCommand { constructor(public input: unknown) {} }
    const store = new DynamoDbAssessmentStore({ client, sdk: { PutCommand, GetCommand, QueryCommand }, observationTable: 'obs', assessmentTable: 'assess' })
    await store.putObservations('seg-gomti', validBody().observations)
    assert.equal((await store.listObservations('seg-gomti')).length, 1)
    await store.putAssessment({ segmentId: 'seg-gomti', assessment: {} as never, observationCount: 1, updatedAt: new Date(NOW).toISOString() })
    assert.notEqual(await store.getAssessment('seg-gomti'), null)
  })
})

