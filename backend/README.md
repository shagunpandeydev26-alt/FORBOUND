# FOGBOUND backend (milestone 1)

Lambda-compatible TypeScript API that reuses the frontend Fusion Engine as the single source of truth. No AWS resources are created by local development/tests.

## Run locally

```bash
cd backend
npm install
npm start
```

Server listens on `http://localhost:3001` (override with `PORT`). Optional env values are documented in `.env.example`; no real credentials are included.

## Test / build

```bash
cd backend
npm test
npm run build
```

## Endpoints

- `GET /health` -> `{ "ok": true, "service": "fogbound-backend", "time": "..." }`
- `POST /assessments` -> validates body, runs shared `fuseSegmentAssessment`, persists via adapter, returns assessment
- `GET /segments/{segmentId}/assessment` -> returns the latest stored assessment or 404

Example request:

```json
{
  "segmentId": "seg-gomti",
  "now": "2026-12-20T12:00:00.000Z",
  "observations": [
    {
      "id": "obs-1",
      "segmentId": "seg-gomti",
      "sourceType": "driver",
      "sourceId": "src-device-1",
      "condition": "dense",
      "reliability": 72,
      "confidence": 65,
      "observedAt": "2026-12-20T11:59:00.000Z"
    }
  ]
}
```

## Persistence

`src/store/memory.ts` is the default local adapter. `src/store/dynamodb.ts` is a DynamoDB-shaped adapter with injected SDK/client (no AWS SDK dependency yet); wire it to `@aws-sdk/client-dynamodb` and the `DYNAMODB_TABLE_*` env vars during deployment.
