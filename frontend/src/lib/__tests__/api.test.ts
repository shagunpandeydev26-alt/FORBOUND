import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getSegmentAssessment, postAssessment } from '../api.ts'

describe('frontend api client', () => {
  it('posts observations and returns assessment payload', async () => {
    const original = globalThis.fetch
    globalThis.fetch = async (input, init) => {
      assert.match(String(input), /\/assessments$/)
      assert.equal(init?.method, 'POST')
      return new Response(JSON.stringify({ condition: 'dense', confidence: 55 }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    try {
      const res = await postAssessment({ segmentId: 'seg-gomti', observations: [] })
      assert.equal((res as { condition: string }).condition, 'dense')
    } finally { globalThis.fetch = original }
  })

  it('throws ApiError on non-ok response', async () => {
    const original = globalThis.fetch
    globalThis.fetch = async () => new Response(JSON.stringify({ error: { code: 'invalid_body', message: 'bad' } }), { status: 400, headers: { 'content-type': 'application/json' } })
    try {
      await assert.rejects(() => getSegmentAssessment('seg-x'), (e: unknown) => typeof e === 'object' && e !== null && (e as {name?:string}).name === 'ApiError' && (e as {status?:number}).status === 400)
    } finally { globalThis.fetch = original }
  })
})
