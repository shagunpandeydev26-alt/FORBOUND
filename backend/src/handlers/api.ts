import { fuseSegmentAssessment } from '../fusion.ts'
import type { AssessmentStore } from '../types/api.ts'
import { parseAssessBody, parseSegmentId, ValidationError } from '../lib/validate.ts'

export interface ApiResponse {
  statusCode: number
  body: unknown
  headers?: Record<string, string>
}

export interface ApiRequest {
  method: string
  path: string
  body?: unknown
  queryStringParameters?: Record<string, string | undefined>
}

const corsHeaders = {
  'content-type': 'application/json',
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
  'access-control-allow-headers': 'content-type',
}

export async function handleApiRequest(req: ApiRequest, store: AssessmentStore): Promise<ApiResponse> {
  const headers = corsHeaders
  try {
    if (req.method === 'OPTIONS') {
      return { statusCode: 204, headers, body: '' }
    }
    if (req.method === 'GET' && req.path === '/health') {
      return { statusCode: 200, headers, body: { ok: true, service: 'fogbound-backend', time: new Date().toISOString() } }
    }

    if (req.method === 'POST' && req.path === '/assessments') {
      const parsed = parseAssessBody(req.body)
      const assessment = fuseSegmentAssessment({
        segmentId: parsed.segmentId,
        observations: parsed.observations,
        now: parsed.now,
      })
      const record = {
        segmentId: parsed.segmentId,
        assessment,
        observationCount: parsed.observations.length,
        updatedAt: assessment.assessedAt,
      }
      try {
        await store.putObservations(parsed.segmentId, parsed.observations)
        await store.putAssessment(record)
        return { statusCode: 200, headers, body: assessment }
      } catch (error) {
        return handleStoreError(error, headers)
      }
    }

    const segmentMatch = req.path.match(/^\/segments\/([^/]+)\/assessment$/)
    if (req.method === 'GET' && segmentMatch) {
      const segmentId = parseSegmentId(decodeURIComponent(segmentMatch[1]))
      try {
        const record = await store.getAssessment(segmentId)
        return record
          ? { statusCode: 200, headers, body: record }
          : { statusCode: 404, headers, body: { error: { code: 'not_found', message: `No assessment stored for ${segmentId}.` } } }
      } catch (error) {
        return handleStoreError(error, headers)
      }
    }

    return { statusCode: 404, headers, body: { error: { code: 'not_found', message: 'Endpoint not found.' } } }
  } catch (error) {
    if (error instanceof ValidationError) {
      return { statusCode: error.status, headers, body: { error: { code: error.code, message: error.message, details: error.details } } }
    }
    return { statusCode: 500, headers, body: { error: { code: 'internal_error', message: 'Unexpected server error.' } } }
  }
}

function handleStoreError(error: unknown, headers: Record<string, string>): ApiResponse {
  console.error('store failure', error)
  return { statusCode: 500, headers, body: { error: { code: 'store_error', message: 'Persistence operation failed.' } } }
}
