import { DynamoDbAssessmentStore } from './dynamodb.ts'
import { MemoryAssessmentStore } from './memory.ts'
import type { AssessmentStore } from '../types/api.ts'

type AnyClient = { send: (command: unknown) => Promise<unknown> }

export async function createStoreFromEnv(env: Record<string, string | undefined> = process.env): Promise<AssessmentStore> {
  const assessmentTable = env.DYNAMODB_TABLE_ASSESSMENTS
  if (!assessmentTable) return new MemoryAssessmentStore()

  const observationTable = env.DYNAMODB_TABLE_OBSERVATIONS ?? assessmentTable
  // Dynamic import keeps local/dev free of AWS SDK dependency; Lambda runtime provides AWS SDK v3.
  const dynamicImport = (m: string) => (Function('m', 'return import(m)') as (m: string) => Promise<any>)(m)
  const ddb = await dynamicImport('@aws-sdk/client-dynamodb')
  const doc = await dynamicImport('@aws-sdk/lib-dynamodb')
  const client = doc.DynamoDBDocumentClient.from(new ddb.DynamoDBClient({})) as AnyClient
  return new DynamoDbAssessmentStore({
    client,
    sdk: { PutCommand: doc.PutCommand, GetCommand: doc.GetCommand, QueryCommand: doc.QueryCommand },
    observationTable,
    assessmentTable,
  })
}
