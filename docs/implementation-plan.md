# AERIS — Implementation Overview

## Summary
AERIS is a full-stack GenAI environmental assistant built with Next.js 14 App Router, TypeScript, Tailwind CSS, Framer Motion, Recharts, Zod, and `@google/generative-ai` (`gemini-2.5-flash` default). Core pollution indices, exposure doses, CADR sizing, and CO₂e reductions are calculated deterministically in TypeScript before any LLM explanation step.

---

## Core Architecture Layers

1. **Routing (`src/app/`)**:
   - Landing & Onboarding: `src/app/page.tsx`, `src/app/onboarding/page.tsx`, `src/app/(auth)/login/page.tsx`, `src/app/(auth)/signup/page.tsx`
   - Dashboard views: `/dashboard`, `/dashboard/air-quality`, `/dashboard/daily-plan`, `/dashboard/indoor-air`, `/dashboard/sustainable-living`, `/dashboard/assistant`, `/dashboard/impact`, `/dashboard/community`, `/dashboard/settings`
   - REST API handlers: `src/app/api/v1/{environment,environment/forecast,geocoding,plans/generate,assistant/chat,indoor/guidance,impact/actions,community}/route.ts`

2. **Environmental & Calculation Engines (`src/services/`)**:
   - `environment/cpcb-aqi.ts` & `aqi-standards.ts`: India CPCB 6-band NAQI (8-hour trailing O₃/CO averages, hourly PM2.5/PM10/NO₂/SO₂), US EPA, EU AQI, and weather haze checks.
   - `environment/open-meteo-client.ts` & `normalizer.ts`: Live Open-Meteo fetching with bounded 20-minute cache (`MAX_CACHE_ENTRIES = 100`) and late-November winter smog demo generation.
   - `environment/outdoor-window-engine.ts`: Shared `getBestWindow` selector and hourly outdoor fitness scoring.
   - `calculators/impact-calculators.ts` & `impact/emission-factors.ts`: Inhaled PM2.5 dose formula, commute CO₂e/PM2.5 deltas, 5-ACH CADR sizing, and cited emission factors.
   - `indoor-air/indoor-engine.ts` & `planner/daily-planner-engine.ts`: Tailored indoor hacks and 3-pillar daily plan generator (`routine`, `hacks`, `alternatives`).
   - `ai/gemini-provider.ts` & `plan-schema.ts`: Zod-enforced JSON explanation layer (`gemini-2.5-flash`) with 1 retry, clinical red-flag triage, and deterministic fallback.

3. **Persistence & Verification**:
   - Client state: React Context (`AerisStoreProvider`) backed by `localStorage`, plus optional Supabase schema in `supabase/migrations/001_initial_schema.sql` (8 RLS-protected tables).
   - Automated tests: `npm test` runs 37 Vitest unit and integration tests across 9 files; `npx tsc --noEmit` and `npm run build` verify types and all 22 routes.
