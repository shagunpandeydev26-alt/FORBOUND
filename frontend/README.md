# FOGBOUND · Road Visibility Intelligence Network

Frontend milestone 1: a dark, responsive road-visibility intelligence dashboard.

> **All telemetry in this app is SIMULATED DEMO DATA.** The map uses real
> OpenStreetMap base tiles and points at real Lucknow corridors, but every road
> condition, confidence value and observation is fictional sample content. No
> live sensors, AWS services or visibility-distance measurements are involved.

## Stack

- React 19 + Vite + TypeScript
- Tailwind CSS v4
- React Leaflet + Leaflet with OpenStreetMap tiles
- Lucide React icons
- Recharts

## Features

- **Overview** - current visibility posture, categorical condition counts
  (Clear / Reduced / Dense / Unknown), segment monitoring cards and confidence
  indicators.
- **Visibility Map** - interactive OSM map of sample Lucknow road segments,
  colour-coded markers, layer filters, popups and a segment inspector.
- **Evidence Intelligence** - camera, driver and weather observations with
  source reliability, observation confidence, age and search/filter controls.
- **Road Timeline** - 24-hour condition mix and confidence trends (Recharts)
  plus a filterable condition-change log.
- **Submit Observation** - validated form that updates the local segment
  condition, confidence and evidence log for the session.

Loading skeletons, empty states and error states (map tile failures, form
validation) are included.

## Evidence Fusion Engine

`src/lib/fusion/` is a framework-independent TypeScript module that turns a
set of observations into an explainable segment assessment. It has no React
imports and no external dependencies.

Pipeline: **validate → dedupe → weight → aggregate → confidence → explain**

- **Weighting** - `W_i = R_i × C_i × exp(-t_i / τ)` with configurable freshness
  decay `τ`. Reliability and confidence are validated to 0-100; invalid,
  expired and unparseable observations are rejected; future timestamps are
  clamped to zero age with a warning.
- **Aggregation** - weighted votes across Clear / Reduced / Dense / Unknown.
  It returns Unknown when there is no informative evidence, too little weight,
  no decisive leading condition, or when the leading conditions are exactly
  tied. No visibility distances are inferred.
- **Confidence** - a separate heuristic score (0-100) combining quantity,
  freshness, reliability, observation quality, agreement, source diversity,
  unknown reports and conflicts. It is explicitly **not** a calibrated
  probability.
- **Explainability** - every assessment returns the selected condition,
  confidence, valid/stale/duplicate/invalid counts, contributing evidence with
  weights, conflicts, rejected observations, warnings and a human-readable
  rationale.

The Submit Observation flow runs the engine on the affected segment, updates
the dashboard, evidence inspector and timeline, and shows before/after
reasoning.

## Scripts

```bash
npm install
npm run dev            # start Vite
npm run build          # type-check and production build
npm run lint           # ESLint
npm test               # type-check tests, then run the fusion suite
npm run test:coverage  # run the suite with Node's coverage report
npm run preview        # preview the production build
```

The fusion tests use Node's built-in test runner with native TypeScript type
stripping - no test framework dependency is added. Current coverage of the
fusion engine is **99.4% lines, 90.1% branches, 100% functions**.

## Structure

```
src/
  components/   # layout, map, overview, evidence and shared UI
  data/         # simulated demo dataset
  lib/          # condition metadata, selectors, time, hooks and fusion engine
  views/        # one view per sidebar destination
  App.tsx       # session state and view routing
  types.ts      # shared domain types
```
