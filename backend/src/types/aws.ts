export interface ApiGatewayV2Event {
  rawPath: string
  body?: string | null
  requestContext: { http: { method: string } }
}
export interface ApiGatewayV2Result {
  statusCode: number
  headers?: Record<string, string>
  body: string
}
