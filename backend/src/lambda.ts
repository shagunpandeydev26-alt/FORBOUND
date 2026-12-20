import type { ApiGatewayV2Event, ApiGatewayV2Result } from './types/aws.ts'
import { handleApiRequest } from './handlers/api.ts'
import { createStoreFromEnv } from './store/memory.ts'

const store = createStoreFromEnv()

function parseJson(raw: string | null | undefined): unknown {
  if (!raw) return undefined
  try { return JSON.parse(raw) } catch { return raw }
}

export async function handler(event: ApiGatewayV2Event): Promise<ApiGatewayV2Result> {
  const response = await handleApiRequest({
    method: event.requestContext.http.method,
    path: event.rawPath,
    body: parseJson(event.body),
  }, store)
  return {
    statusCode: response.statusCode,
    headers: response.headers,
    body: JSON.stringify(response.body),
  }
}

export { handleApiRequest }
export type { AssessmentStore } from './types/api.ts'
