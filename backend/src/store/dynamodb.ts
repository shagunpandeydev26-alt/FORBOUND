import type { AssessmentStore, ObservationRecord, SegmentAssessmentRecord } from '../types/api.ts'
import type { FusionObservationInput } from '../fusion.ts'

export interface DynamoDbClientLike {
  send(command: unknown): Promise<unknown>
}

interface PutCommandLike {
  new (input: unknown): unknown
}
interface GetCommandLike {
  new (input: unknown): unknown
}
interface QueryCommandLike {
  new (input: unknown): unknown
}

export interface DynamoDbSdkLike {
  PutCommand: PutCommandLike
  GetCommand: GetCommandLike
  QueryCommand: QueryCommandLike
}

export interface DynamoDbStoreConfig {
  client: DynamoDbClientLike
  sdk: DynamoDbSdkLike
  observationTable: string
  assessmentTable: string
}

export class DynamoDbAssessmentStore implements AssessmentStore {
  constructor(private readonly config: DynamoDbStoreConfig) {}

  async putObservations(segmentId: string, observations: FusionObservationInput[]): Promise<void> {
    for (const observation of observations) {
      const record: ObservationRecord = {
        id: observation.id ?? `${segmentId}:${observation.observedAt}`,
        segmentId,
        observation,
        receivedAt: new Date().toISOString(),
      }
      await this.config.client.send(new this.config.sdk.PutCommand({
        TableName: this.config.observationTable,
        Item: {
          pk: `SEG#${segmentId}`,
          sk: `OBS#${record.receivedAt}#${record.id}`,
          ...record,
        },
      }))
    }
  }

  async listObservations(segmentId: string): Promise<FusionObservationInput[]> {
    const result = await this.config.client.send(new this.config.sdk.QueryCommand({
      TableName: this.config.observationTable,
      KeyConditionExpression: 'pk = :pk AND begins_with(sk, :sk)',
      ExpressionAttributeValues: { ':pk': `SEG#${segmentId}`, ':sk': 'OBS#' },
    })) as { Items?: Array<{ observation?: FusionObservationInput }> }
    return (result.Items ?? []).map((item) => item.observation).filter((o): o is FusionObservationInput => Boolean(o))
  }

  async putAssessment(record: SegmentAssessmentRecord): Promise<void> {
    await this.config.client.send(new this.config.sdk.PutCommand({
      TableName: this.config.assessmentTable,
      Item: {
        pk: `SEG#${record.segmentId}`,
        sk: 'ASSESSMENT#LATEST',
        ...record,
      },
    }))
  }

  async getAssessment(segmentId: string): Promise<SegmentAssessmentRecord | null> {
    const result = await this.config.client.send(new this.config.sdk.GetCommand({
      TableName: this.config.assessmentTable,
      Key: { pk: `SEG#${segmentId}`, sk: 'ASSESSMENT#LATEST' },
    })) as { Item?: Omit<SegmentAssessmentRecord, 'segmentId'> }
    if (!result.Item) return null
    return { segmentId, ...result.Item }
  }
}
