# FOGBOUND

FOGBOUND is a road-visibility intelligence prototype that fuses multiple evidence signals into a segment-level visibility assessment for Lucknow corridors. It is built for AWS Winter Hacks 2026 as a local, testable implementation with an AWS-compatible backend design (not deployed).

## Problem

Dense fog and patchy low-visibility conditions make road travel unsafe, but visibility is hard to monitor at road-segment granularity. Single-source reports (a camera frame, a driver note, or weather telemetry) can be stale, noisy, or conflicting.

## Solution

FOGBOUND collects visibility observations per road segment and runs a deterministic Evidence Fusion Engine to produce:

- a categorical condition (`clear`, `reduced`, `dense`, `unknown`)
- a heuristic confidence score (0-100, **not** a calibrated probability)
- contributing evidence, conflicts, and a human-readable explanation

The same fusion engine is reused by the frontend and the local backend so assessment logic is not duplicated.

## Key Features (implemented locally)

- React + TypeScript dashboard (Vite) with overview, map, evidence, timeline, and submission views.
- Simulated Lucknow demo segments/evidence (clearly labeled as demo telemetry).
- Manual observation submission with validation and loading/error/empty states.
- Evidence Fusion Engine: validation, duplicate handling, freshness decay weighting, conservative aggregation, explainability.
- Source-identity handling for dedupe: `sourceId` is used for fusion identity; `sourceName` is display-only. Manual submissions use a unique per-submission source identity (so separate reports are not collapsed); demo/sensor records keep stable source IDs (so real same-source repeats can be deduped).
- Local Node/TypeScript backend (Lambda-compatible handler shape) exposing assessment endpoints and using the same fusion engine.
- In-memory persistence adapter for local runs; DynamoDB-shaped adapter with injected SDK/client (design for AWS, not wired/deployed).
- Automated tests for fusion logic, API validation/integration, and frontend API client.

## Evidence Fusion Methodology

Implemented in `frontend/src/lib/fusion/` (single source of truth):

1. **Validate** observations (segment match, allowed condition/source, numeric ranges, parseable timestamp, retention window). Invalid/expired items are rejected with reasons.
2. **Deduplicate** repeats from the same `sourceId` + same condition within a configured window (newest kept). Different source IDs or different conditions are preserved.
3. **Weight** evidence: `weight = R * C * exp(-age / tau)` where `R`/`C` are reliability/confidence normalized to 0-1 and freshness decays with age.
4. **Aggregate** weighted votes per condition. A condition is selected only when informative evidence exists, meets minimum weight/observation guards, and holds the leading share; ties/indecisive cases return `unknown` (conservative).
5. **Confidence (heuristic)** combines quantity (capped per source), freshness, reliability, agreement, diversity, and conflict/unknown/quality penalties. It is explicitly labeled heuristic.
6. **Explain** the result with deterministic reasons, conflicts, rejections, and warnings.

Defaults (see `frontend/src/lib/fusion/config.ts`): freshness tau/stale 6h, max age 72h, duplicate window 15m, min leading share 40%.

## Architecture

### Local (implemented now)

```mermaid
flowchart LR
  U[User Browser] --> FE[React + Vite Frontend\nSimulated demo data]
  FE -->|POST /assessments\nGET /segments/{id}/assessment| API[Local Node HTTP Server\nlocalhost:3001]
  API --> H[Lambda-compatible Handler]
  H --> F[Fusion Engine\nsingle source of truth]
  H --> S[(In-memory Store)]
  H --> DDB[(DynamoDB Adapter\nshape only, injected client)]
```

### Planned AWS architecture (not deployed)

```mermaid
flowchart LR
  U[User Browser] --> FE[React Frontend\nplanned hosting: S3/CloudFront]
  FE -->|HTTPS| APIGW[Amazon API Gateway\nplanned]
  APIGW --> L[AWS Lambda\nplanned]
  L --> F[Fusion Engine\nsame TypeScript logic]
  L --> DDB[(Amazon DynamoDB\nplanned)]
  classDef planned stroke-dasharray: 5 5;
  class APIGW,L,DDB planned;
```

*Dashed/planned nodes are target AWS services; no AWS resources are deployed and no live sensor integration exists in this repository.*

## Repository Layout

```text
frontend/   React + TypeScript UI, fusion engine, frontend tests
backend/    Local/Lambda-compatible API, validation, store adapters, backend tests
```

## Setup & Run (local)

Prerequisites: Node.js 24+ and npm.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend dev server: `http://localhost:5173` (Vite default). It calls the backend at `VITE_API_BASE_URL` (default `http://localhost:3001`, see `frontend/.env.example`).

### Backend

```bash
cd backend
npm install
npm start
```

Backend listens on `http://localhost:3001` (set `PORT` to override). See `backend/.env.example` for optional env vars (no real credentials).

## API Endpoints (local backend)

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Health check |
| POST | `/assessments` | Validate observations, run fusion, store + return assessment |
| GET | `/segments/{segmentId}/assessment` | Return latest stored assessment (404 if none) |

### POST /assessments request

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

Response: the fusion assessment (condition, confidence, agreement, conflicts, contributing evidence, explanation, rejection/warnings, weights/shares). Invalid input returns HTTP 400 with an error code/message.

## Testing

Run from the repo root (PowerShell) or each folder:

```bash
cd frontend
npm run lint
npm run build
npm test
npm run test:coverage

cd ../backend
npm run build
npm test
```

Latest local verification (this workspace): frontend lint/build pass; frontend tests **45/45 pass** (fusion + API client), fusion coverage **99.51% lines / 90.40% branches**; backend build pass; backend tests **8/8 pass**.

## Limitations / Honest Notes

- **No AWS deployment.** API Gateway/Lambda/DynamoDB are design targets only; the DynamoDB adapter is shape-tested with an injected client and is not wired to real AWS SDK/credentials/resources.
- **No live sensor integration.** Map segments and baseline evidence are simulated demo data.
- **Confidence is heuristic**, not a calibrated probability.
- **Manual submission identity** uses a unique per-submission `sourceId` (no persistent device identity) so separate user reports are not incorrectly deduped; real device identity can replace this when available.
- **Conservative fusion** may return/keep `Reduced`/`Unknown` when evidence conflicts or is weak; this is intentional.
- **In-memory store** resets on backend restart; DynamoDB persistence requires deployment wiring.

## Safety / Secrets

- No real credentials are committed. Use `.env` locally (ignored) based on `.env.example` files.
- Do not commit secrets or deploy resources without explicit confirmation.
