<p align="center">
  <img src="docs/banner.svg" alt="AERIS — Navigate winter smog. Protect every breath." width="100%" />
</p>

<p align="center">
  <strong>GenAI environmental assistant helping Indian families and neighbourhoods navigate severe winter smog and urban air pollution.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-14-090C0E?style=flat-square&logo=nextdotjs&logoColor=84E4B5" alt="Next.js 14" />
  <img src="https://img.shields.io/badge/TypeScript-5-090C0E?style=flat-square&logo=typescript&logoColor=84E4B5" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3-090C0E?style=flat-square&logo=tailwindcss&logoColor=84E4B5" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Google_Gemini-2.5_Flash-090C0E?style=flat-square&logo=googlegemini&logoColor=84E4B5" alt="Google Gemini 2.5 Flash" />
  <img src="https://img.shields.io/badge/Supabase-Optional-090C0E?style=flat-square&logo=supabase&logoColor=84E4B5" alt="Supabase Optional" />
  <img src="https://img.shields.io/badge/Vitest-37_Tests-090C0E?style=flat-square&logo=vitest&logoColor=84E4B5" alt="Vitest 37 Tests" />
  <a href="https://github.com/shaaannn7/aeris/actions/workflows/ci.yml"><img src="https://github.com/shaaannn7/aeris/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/License-MIT-090C0E?style=flat-square" alt="MIT License" />
</p>

<p align="center">
  <a href="LIVE_DEMO_URL">Live Demo</a> ·
  <a href="DEMO_VIDEO_URL">Demo Video</a> ·
  <a href="docs/architecture.md">Docs</a> ·
  <a href="https://github.com/shaaannn7/aeris/issues/new">Report a bug</a>
</p>

<p align="center">
  <img src="docs/screenshots/landing.png" alt="AERIS landing page showing the winter smog headline and interactive New Delhi AQI forecast card" width="49%" />
  <img src="docs/screenshots/dashboard.png" alt="AERIS dashboard Today view with CPCB 386 Very Poor badge, pollutant breakdown, and best outdoor window" width="49%" />
</p>

---

## Table of Contents

- [The Problem](#the-problem)
- [How AERIS Answers It](#how-aeris-answers-it)
- [Features](#features)
- [How the AI Works](#how-the-ai-works)
- [Impact Methodology](#impact-methodology)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Scripts](#scripts)
- [Project Structure](#project-structure)
- [API Reference](#api-reference)
- [Testing](#testing)
- [Deployment](#deployment)
- [Roadmap](#roadmap)
- [Disclaimer](#disclaimer)
- [Acknowledgements](#acknowledgements)
- [License and Author](#license-and-author)

---

## The Problem

Every November–January across North Indian cities like New Delhi and Jaipur, cool surface air settles under a temperature inversion with low wind speeds (`2–6 km/h`), trapping morning vehicle exhaust, construction dust, crop-residue smoke, and evening leaf or waste burning near ground level. Families managing school runs, older adults, and people with asthma or COPD rarely get clear answers to practical questions: *when is air cleanest today, should windows stay shut, what indoor steps fit a tight budget, and how much does shifting a daily commute actually cut exposure?*

> "Create a GenAI-powered assistant that helps families and communities navigate severe winter smog and urban air pollution. The application should suggest low-emission daily routines, indoor air quality hacks, and sustainable alternatives tailored to their location and lifestyle, while clearly explaining the direct impact of their choices."

---

## How AERIS Answers It

| Problem Requirement | AERIS Feature | Where It Lives |
|---|---|---|
| Low-emission daily routines | Personalized 3-pillar daily schedule synced to the cleanest daytime window and commute mode | [`/dashboard/daily-plan`](src/app/dashboard/daily-plan/page.tsx), [`daily-planner-engine.ts`](src/services/planner/daily-planner-engine.ts) |
| Indoor air quality hacks | 5-ACH room CADR calculator, safety-locked window timing, DIY box-fan filters & zero-cost habits | [`/dashboard/indoor-air`](src/app/dashboard/indoor-air/page.tsx), [`indoor-engine.ts`](src/services/indoor-air/indoor-engine.ts) |
| Sustainable alternatives | Searchable catalog of transit, cooking, energy & zero-burning swaps + personal CO₂e ledger | [`/dashboard/sustainable-living`](src/app/dashboard/sustainable-living/page.tsx), [`/dashboard/impact`](src/app/dashboard/impact/page.tsx) |
| Tailored to location & lifestyle | 4-step household wizard, Indian city search/presets, health flags, budget level & family status | [`/onboarding`](src/app/onboarding/page.tsx), [`/dashboard/settings`](src/app/dashboard/settings/page.tsx), [`aeris-store.tsx`](src/lib/store/aeris-store.tsx) |
| Clearly explaining direct impact | Expandable `"How we calculated this"` formulas showing PM2.5 dose reduction and CO₂e factors | [`ImpactBreakdownCard.tsx`](src/components/plan/ImpactBreakdownCard.tsx), [`impact-calculators.ts`](src/services/calculators/impact-calculators.ts) |
| Families & communities | Society/RWA Clean Air Hub with burning hotspot pins, shared CO₂e pool, and WhatsApp alerts | [`/dashboard/community`](src/app/dashboard/community/page.tsx), [`community/route.ts`](src/app/api/v1/community/route.ts) |

---

## Features

### 1. India CPCB 6-Band AQI, Best Outdoor Window & Safety Ventilation Locks

- **Official India CPCB National AQI** (`Good` `0–50`, `Satisfactory` `51–100`, `Moderate` `101–200`, `Poor` `201–300`, `Very Poor` `301–400`, `Severe` `401–500`) computed from Open-Meteo pollutants using hourly PM2.5/PM10/NO₂/SO₂ and **8-hour trailing rolling averages** for O₃ and CO ([`cpcb-aqi.ts`](src/services/environment/cpcb-aqi.ts)), with instant **CPCB / US EPA / EU AQI** switching.
- **Canonical Best Outdoor Window** (`getBestWindow` in [`outdoor-window-engine.ts`](src/services/environment/outdoor-window-engine.ts)): finds the cleanest contiguous daytime (`07:00–19:00`) window across full CPCB sub-indices and syncs that exact range across the landing pill, chart shading, Today summary, Daily Plan, Indoor Care, Society hub, and AI Coach.
- **Safety-critical ventilation rules**: cross-breeze open when CPCB-equivalent AQI `≤ 100`, brief midday airing `101–200`, and strictly sealed windows/no ventilation above `200` ([`getVentilationAdvice`](src/services/environment/cpcb-aqi.ts)).
- **Weather condition guard**: suppresses misleading `"Clear sky"` labels whenever PM2.5 `> 60 µg/m³` or CPCB-equivalent AQI `> 100` ([`getWeatherConditionDescription`](src/services/environment/aqi-standards.ts)).

### 2. Daily Plan Across 3 Action Pillars & Grounded AI Coach

<p align="center">
  <img src="docs/screenshots/daily-plan.png" alt="AERIS Daily Plan page showing Routine, Indoor Air Hacks, and Sustainable Alternatives with expanded How we calculated this formula breakdown" width="49%" />
  <img src="docs/screenshots/assistant.png" alt="AERIS AI Coach answering a parent question about children playing cricket in New Delhi winter smog" width="49%" />
</p>

- **Three Action Pillars**: **A. Low-Emission Daily Routine** (flags morning temperature inversions), **B. Budget-Aware Indoor Air Hacks**, and **C. Tailored Sustainable Alternatives** — each paired with an expandable **`How we calculated this`** proof card and **EN / हिंदी** toggle.
- **Grounded AI Coach (`/dashboard/assistant`)**: triggers red-flag clinical triage (`SEEK MEDICAL CARE NOW`) before any LLM call for symptoms like breathlessness, chest pain, bluish lips, or severe wheezing ([`plan-schema.ts`](src/services/ai/plan-schema.ts)), and debunks houseplant smog-purification myths honestly ([`NO_HOUSEPLANT_PURIFIER_NOTE`](src/services/calculators/impact-calculators.ts)).

### 3. Indoor Care (5-ACH CADR Sizing), Clean Habits & Society Clean Air Hub

<p align="center">
  <img src="docs/screenshots/indoor-air.png" alt="AERIS Indoor Care page showing room volume calculation, 5-ACH CADR requirement, and low-cost DIY box-fan filter hacks" width="49%" />
  <img src="docs/screenshots/community.png" alt="AERIS Society Clean Air Hub showing collective RWA savings, leaf burning hotspot pins, and WhatsApp broadcast button" width="49%" />
</p>

- **Indoor Care (`/dashboard/indoor-air`)**: sizes purifier airflow at 5 air changes per hour (`Area × Height × 5`), prioritizes zero-cost habits (wet-mopping instead of dry sweeping, damp-towel draft sealing, stopping incense/coils) and `₹1,500–₹2,000` Corsi-Rosenthal box-fan builds when budget is tight.
- **Clean Habits & Impact Ledger (`/dashboard/sustainable-living`, `/dashboard/impact`)**: adjust commute/energy/waste swap quantities to log verified CO₂e avoided and preview `1× / 10× / 50×` household scaling.
- **Society / RWA Clean Air Hub (`/dashboard/community`)**: join or create society codes, pool logged choices, report local leaf/garbage burning hotspots (with 25s client rate limit and 2-flag community moderation), and send daily air briefs over **WhatsApp** in one tap.

### 4. Mobile Expandable Bottom Tab Bar (`< 768px`)

<p align="center">
  <img src="docs/screenshots/mobile-today.png" alt="Mobile Today view with AQI hero card and compact bottom dock" width="24%" />
  <img src="docs/screenshots/mobile-city-card.png" alt="Mobile expandable city AQI switcher and CPCB/US/EU sheet" width="24%" />
  <img src="docs/screenshots/mobile-family-card.png" alt="Mobile expandable family profile sheet with status selector and EN/Hindi toggle" width="24%" />
  <img src="docs/screenshots/mobile-more.png" alt="Mobile More navigation grid with Air Quality, Indoor Care, Clean Habits, and Impact" width="24%" />
</p>

Built in [`MobileExpandableTabBar.tsx`](src/components/layout/MobileExpandableTabBar.tsx) with Framer Motion springs: tap the left AQI chip to switch Indian cities or AQI standards, the center **Coach** button to open AI chat, or the right avatar pill to update household status (`Everyone home`, `Kids at school`, `Someone unwell`) and language (`EN` / `हिंदी`).

---

## How the AI Works

AERIS separates deterministic computation from natural-language explanation (**"Code calculates, GenAI explains"**):

```mermaid
flowchart LR
  OM["Open-Meteo APIs<br/>(Air + Weather + Geocoding)"] --> NORM["Normalizer & 20m Cache<br/>(Winter Smog Fallback if offline)"]
  NORM --> CPCB["CPCB AQI Engine<br/>(8h O₃/CO rolling + hourly PM/NO₂/SO₂)"]
  CPCB --> CALC["Deterministic Engines<br/>(Outdoor Window / 5-ACH CADR / Impact CO₂e)"]
  CALC --> CTX["Context & Triage Builder<br/>(User prefs + Safety rules)"]
  CTX -->|GEMINI_API_KEY set| GEM["Google Gemini<br/>(gemini-2.5-flash JSON schema)"]
  GEM --> ZOD{"Zod Validation<br/>(1 retry on failure)"}
  ZOD -->|Valid| UI["Grounded UI Output"]
  ZOD -->|Invalid / Offline| FB["Deterministic Rule /<br/>Context Fallback Engine"]
  CTX -->|No API key| FB
  FB --> UI
```

- **Zero invented figures**: `gemini-provider.ts` injects exact pre-computed AQI values, best outdoor windows, CADR targets, and emission savings into `systemInstruction` and prompts the model to reference only those values.
- **Safety locks run before the model**: clinical red-flag symptoms trigger emergency care guidance immediately before any LLM call; indoor rules strictly forbid opening windows when outdoor AQI exceeds `200`.
- **Non-streaming structured JSON + deterministic fallback**: Gemini calls use non-streaming `generateContent` with `responseMimeType: "application/json"` validated via Zod (`plan-schema.ts`), retrying once before cleanly falling back to `generateDailyPlan` / `fallbackAERISResponse` with zero blank screens.

---

## Impact Methodology

All numerical outputs shown in UI cards and `"How we calculated this"` panels come from [`impact-calculators.ts`](src/services/calculators/impact-calculators.ts) and [`emission-factors.ts`](src/services/impact/emission-factors.ts):

- **Exposure dose reduction**:
  $$\text{Inhaled PM}_{2.5}\ (\mu\text{g}) = \text{Avg PM}_{2.5}\ (\mu\text{g/m}^3) \times \text{Duration}\ (\text{hr}) \times \text{Breathing Rate}\ (\text{m}^3/\text{hr})$$
  Using USEPA Exposure Factors Handbook Chapter 6 multipliers relative to quiet rest (`0.45 m³/hr`, `1.0×`): school run/light walk (`0.72 m³/hr`, `1.6×`), brisk walk (`0.99 m³/hr`, `2.2×`), and vigorous run (`2.16 m³/hr`, `4.8×`).
- **Purifier airflow target**: $\text{CADR}\ (\text{m}^3/\text{h}) = \text{Area}\ (\text{m}^2) \times \text{Ceiling Height}\ (2.75\text{ m default}) \times 5\ \text{ACH}$ rounded up to the nearest `10 m³/h` (AHAM AC-1 severe-smog bedroom turnover target).
- **Cited emission factors**:
  - `WRI India GHG Program` & `TERI / ARAI`: petrol car vs. electric metro/rail (`0.145 kg CO₂e/km`, `0.018 g PM2.5/km`) and carpooling (`0.096 kg CO₂e/km`).
  - `ICCT India` & `ARAI / CPCB`: two-wheeler vs. shared transit (`0.038 kg CO₂e/km`, `0.015 g PM2.5/km`).
  - `IPCC 2006 Vol. 5` & `USEPA AP-42`: avoiding open garden/leaf waste burning (`1.45 kg CO₂e/kg`, `8.5 g PM2.5/kg`).
  - `CEEW India` & `WHO HAP Guidelines`: clean cooking displacement (`1.1 kg CO₂e/household-day`).
  - Indian grid electricity factor (`~0.82 kg CO₂e/kWh`) for energy-saving catalog swaps (`SUSTAINABLE_ACTIONS`), plus `Cummings & Waring, Drexel University` evidence noting houseplants remove `<2%` of real-room PM2.5.

---

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| **Framework & Routing** | Next.js 14 (App Router) | Unified server route handlers (`/api/v1/*`) and React Server/Client pages |
| **Language & Validation** | TypeScript 5, Zod 3 | Strict end-to-end types and runtime validation on API inputs and Gemini JSON |
| **Styling & Motion** | Tailwind CSS 3, Framer Motion 11, Lucide React | Responsive mobile-first dark UI and spring-animated expandable bottom tabs |
| **Data Visualization** | Recharts 2 | 12h and 24h hourly AQI trend charts with highlighted outdoor window shading |
| **Environmental Data** | Open-Meteo Air Quality, Weather & Geocoding | Global & Indian city telemetry and hourly forecasts requiring zero API keys |
| **GenAI** | Google Gemini via `@google/generative-ai` | Plain-language EN/हिंदी explanations over pre-calculated numbers (`gemini-2.5-flash` default) |
| **Persistence (Optional)** | Browser `localStorage` + `@supabase/supabase-js` | Works zero-setup locally; optional Supabase Auth & PostgreSQL schema provided |
| **Testing** | Vitest 2 + React Testing Library | Fast unit and route integration verification across engines and schemas |

---

## Getting Started

### Prerequisites
- **Node.js `v18.17.0` or higher** (verified on Node 24)

### Zero-Key Quickstart

```bash
# 1. Clone the repository
git clone https://github.com/shaaannn7/aeris.git
cd aeris

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). **No API keys are required**: Open-Meteo provides live air quality and weather without a key (with built-in winter-smog fallback when offline), and the deterministic rule/context engine powers Daily Plan and AI Coach locally.

### Optional Live AI & Supabase Setup

Copy [`.env.example`](.env.example) to `.env.local` and add whichever optional variables you want:

```bash
cp .env.example .env.local
```

- Set `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`, defaulting to `gemini-2.5-flash`) to enable Gemini explanations in `/api/v1/plans/generate` and `/api/v1/assistant/chat`.
- Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and run [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) in the Supabase SQL Editor if you want remote PostgreSQL/Auth backing.

See [`docs/setup.md`](docs/setup.md) for deployment and database details.

---

## Scripts

| Command | Script in `package.json` | Purpose |
|---|---|---|
| `npm run dev` | `next dev` | Start local development server on port `3000` |
| `npm run build` | `next build` | Type-check, lint-verify types, and build production bundle |
| `npm run start` | `next start` | Serve production Next.js build |
| `npm run lint` | `next lint` | Run ESLint (`next/core-web-vitals` + `next/typescript`) |
| `npm run typecheck` | `tsc --noEmit` | Run strict TypeScript check across `src/` and `tests/` |
| `npm run format` | `prettier --write src tests` | Format `src/` and `tests/` with Prettier |
| `npm test` | `vitest run` | Run all Vitest unit and integration test suites |

---

## Project Structure

<details>
<summary>Click to expand repository tree (<code>src/</code>, <code>tests/</code>, <code>supabase/</code>)</summary>

```text
src/
├── app/
│   ├── page.tsx                            # Landing hero & 3D interactive city AQI card
│   ├── layout.tsx                          # Root layout, dark theme, fonts, AerisStoreProvider
│   ├── icon.svg                            # App SVG icon
│   ├── (auth)/
│   │   ├── login/page.tsx                  # Demo & account sign-in
│   │   └── signup/page.tsx                 # Demo & account sign-up
│   ├── onboarding/page.tsx                 # 4-step household, commute & city wizard
│   ├── dashboard/
│   │   ├── layout.tsx                      # AppShell + MobileExpandableTabBar
│   │   ├── page.tsx                        # Today command view
│   │   ├── air-quality/page.tsx            # Pollutants breakdown & 24h forecast chart
│   │   ├── daily-plan/page.tsx             # 3-pillar daily plan, checklist & proofs
│   │   ├── indoor-air/page.tsx             # Room CADR calculator & tailored indoor hacks
│   │   ├── sustainable-living/page.tsx     # Sustainable swaps & CO2e logger
│   │   ├── assistant/page.tsx              # Grounded AI Coach with urgent triage
│   │   ├── impact/page.tsx                 # Carbon savings ledger & scaling preview
│   │   ├── community/page.tsx              # RWA/Society hub & burn hotspot reporting
│   │   └── settings/page.tsx               # Station, AQI standard, family & language settings
│   └── api/v1/
│       ├── environment/route.ts            # GET current + 24h normalized AQI snapshot
│       ├── environment/forecast/route.ts   # GET optimal daytime outdoor activity window
│       ├── geocoding/route.ts              # GET Open-Meteo city search
│       ├── plans/generate/route.ts         # POST 3-pillar plan + optional Gemini explanation
│       ├── assistant/chat/route.ts         # POST urgent clinical triage + Gemini/fallback Q&A
│       ├── indoor/guidance/route.ts        # POST 5-ACH CADR & ventilation locks
│       ├── impact/actions/route.ts         # GET catalog & POST CO2e savings entry
│       └── community/route.ts              # GET/POST society hub, actions & burn reports
├── components/
│   ├── dashboard/                          # AQIHeroEditorial, HourlyTrendChart, AIBriefingPanel, CompactWeatherPanel, OutdoorWindowCard, RecommendedActionsPanel, DashboardSkeleton
│   ├── landing/                            # HeroInteractiveCard, HeroChatPreview, HowItWorksShowcase, LandingTrendChart
│   ├── layout/                             # AppShell, LocationPickerModal, MobileExpandableTabBar
│   ├── plan/                               # ImpactBreakdownCard
│   └── ui/                                 # MotionPrimitives, Spatial3D, ToastRegion
├── hooks/
│   └── useVisualViewportKeyboard.ts        # VisualViewport offset helper for mobile chat
├── lib/
│   ├── i18n/strings.ts                     # English & Hindi translations
│   ├── store/aeris-store.tsx               # Global state, localStorage sync & AbortController telemetry fetch
│   ├── supabase/client.ts                  # Optional Supabase client
│   ├── ui/                                 # liquid-glass.ts & motion-tokens.ts
│   └── validation/schemas.ts               # Zod input schemas
├── services/
│   ├── ai/
│   │   ├── gemini-provider.ts              # Gemini 2.5 Flash JSON handler & deterministic fallback
│   │   └── plan-schema.ts                  # Zod output schemas + urgent symptom & houseplant regexes
│   ├── calculators/impact-calculators.ts   # Exposure dose, commute deltas & 5-ACH CADR formulas
│   ├── environment/
│   │   ├── cpcb-aqi.ts                     # CPCB 6-band sub-indices (8h O3/CO rolling) & ventilation rules
│   │   ├── aqi-standards.ts                # CPCB, US EPA, EU AQI configs & weather haze check
│   │   ├── open-meteo-client.ts            # Open-Meteo HTTP clients
│   │   ├── normalizer.ts                   # 20-min bounded cache + late-Nov winter smog fallback
│   │   ├── outdoor-window-engine.ts        # Canonical getBestWindow selector & activity scoring
│   │   └── winter-smog-engine.ts           # Thermal inversion severity & shareable advisory
│   ├── impact/emission-factors.ts          # Cited sustainable action catalog
│   ├── indoor-air/indoor-engine.ts         # Tailored indoor hacks & guidance
│   └── planner/daily-planner-engine.ts     # 3-pillar daily plan builder
├── styles/globals.css                      # Theme variables, liquid glass & mobile dock styles
└── types/environment.ts                    # Domain TypeScript contracts
scripts/
└── capture-screenshots.ts                  # Playwright script generating docs/screenshots/*
supabase/
└── migrations/001_initial_schema.sql       # Optional 8-table RLS schema
tests/
├── integration/api-routes.test.ts          # API schema validation, route handlers & AI fallback checks
└── unit/                                   # 8 unit suites covering CPCB, windows, CADR, plans & impact
```

</details>

---

## API Reference

| Method & Endpoint | Handler | Purpose |
|---|---|---|
| `GET /api/v1/environment` | [`environment/route.ts`](src/app/api/v1/environment/route.ts) | Returns normalized `EnvironmentalSnapshot` (`CPCB`/`US`/`EU`), weather & 24h forecast |
| `GET /api/v1/environment/forecast` | [`environment/forecast/route.ts`](src/app/api/v1/environment/forecast/route.ts) | Scores 24h hours for running/walking/cycling/commuting and picks cleanest window |
| `GET /api/v1/geocoding` | [`geocoding/route.ts`](src/app/api/v1/geocoding/route.ts) | Searches Indian and global cities via Open-Meteo Geocoding |
| `POST /api/v1/plans/generate` | [`plans/generate/route.ts`](src/app/api/v1/plans/generate/route.ts) | Builds deterministic 3-section daily plan + optional Gemini wording |
| `POST /api/v1/assistant/chat` | [`assistant/chat/route.ts`](src/app/api/v1/assistant/chat/route.ts) | Runs clinical red-flag triage first, then Gemini JSON / local context reply |
| `POST /api/v1/indoor/guidance` | [`indoor/guidance/route.ts`](src/app/api/v1/indoor/guidance/route.ts) | Computes 5-ACH CADR sizing, ventilation locks & room guidance |
| `GET` / `POST /api/v1/impact/actions` | [`impact/actions/route.ts`](src/app/api/v1/impact/actions/route.ts) | Lists emission-factor catalog and validates logged CO₂e actions |
| `GET` / `POST /api/v1/community` | [`community/route.ts`](src/app/api/v1/community/route.ts) | Manages society codes, pooled CO₂e actions & moderated burn hotspot reports |

Full request/response payloads are documented in [`docs/api.md`](docs/api.md).

---

## Testing

```bash
npm test
```

Latest verified run: **9 test files, 37 passed tests** across unit and integration suites:
- **`tests/unit/cpcb-and-calculators.test.ts` (7)**: CPCB 6-band boundaries, CO µg→mg conversion, `>200` ventilation locks, exposure/commute/CADR math, and clinical symptom triage.
- **`tests/integration/api-routes.test.ts` (6)**: Zod query/body schemas, fallback AI advice, and coordinate validation (`400` on missing/invalid coordinates).
- **`tests/unit/bug-fixes-verification.test.ts` (5)**: Daily plan fallback path, CPCB/US/EU scale consistency, single canonical outdoor window/AQI sync, `>100` indoor safety lock, and haze weather labels.
- **`tests/unit/aqi-standards.test.ts` (4)**: US/EU breakpoints, `getAQIDetail`, and WMO weather descriptions.
- **`tests/unit/winter-smog-and-impact.test.ts` (4)**: Winter smog inversion detection, DIY hack prioritization, daily routines, and grounded chat responses.
- **`tests/unit/indoor-air-engine.test.ts` (3)**: Room volume/5-ACH CADR math, sealed windows `>200` AQI, and arterial road/solid fuel warnings.
- **`tests/unit/outdoor-window-engine.test.ts` (3)**: Outdoor fitness scoring, 24h recommendations, and all-windows-poor handling.
- **`tests/unit/impact-emission-factors.test.ts` (3)**: Category coverage, positive factors, and Metro CO₂e arithmetic.
- **`tests/unit/mobile-nav-and-status.test.ts` (2)**: Household status changes (`Everyone home`, `Kids at school`, `Someone unwell`) across plan and AI Coach.

---

## Deployment

1. Import `https://github.com/shaaannn7/aeris` into [Vercel](https://vercel.com/) as a Next.js project.
2. Add any optional environment variables (`GEMINI_API_KEY`, `GEMINI_MODEL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) under **Project Settings → Environment Variables**.
3. Deploy — `npm run build` produces all static pages and dynamic `/api/v1/*` route handlers cleanly.

---

## Roadmap

Planned future work (not yet implemented):
- [ ] **Progressive Web App (PWA) & Push Smog Alerts**: Notify subscribed households when local CPCB AQI crosses threshold bands (`> 200` / `> 300`).
- [ ] **Additional Regional Indian Languages**: Expand `src/lib/i18n/strings.ts` beyond English and Hindi (e.g., Punjabi, Marathi, Bengali, Tamil, Kannada).
- [ ] **CPCB Ground-Station Integration**: Supplement Open-Meteo gridded forecasts with nearest official CPCB CAAQMS monitor readings.
- [ ] **Persistent Community & Impact Sync**: Wire `/api/v1/community` and `/dashboard/impact` from browser `localStorage` / in-memory state to the Supabase PostgreSQL schema in [`001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql).

---

## Disclaimer

- **Guidance only — not medical advice**: AERIS offers environmental exposure guidance grounded in public health rules. People experiencing breathlessness, chest pain, bluish lips, or severe wheezing should seek immediate clinical care (`102`/`108` or emergency room).
- **Atmospheric data limitations**: Air quality and weather readings come from **Open-Meteo** numerical model forecasts (`hourlyForecast` + `past_days=1`) or the built-in late-November winter smog sample fallback when offline—not hyperlocal street-corner CAAQMS regulatory sensors.

---

## Acknowledgements

- [Open-Meteo](https://open-meteo.com/) for open air-quality, weather, and geocoding APIs
- India Central Pollution Control Board (**CPCB**) National AQI methodology and [USEPA / WHO / WRI India / ICCT India / IPCC / CEEW](src/services/calculators/impact-calculators.ts) reference factors
- [Google Gemini (`@google/generative-ai`)](https://www.npmjs.com/package/@google/generative-ai)
- [Next.js](https://nextjs.org/), [Tailwind CSS](https://tailwindcss.com/), [Framer Motion](https://www.framer.com/motion/), [Recharts](https://recharts.org/), [Zod](https://zod.dev/), [Lucide](https://lucide.dev/), [Supabase](https://supabase.com/), and [Vitest](https://vitest.dev/)

---

## License and Author

Released under the [MIT License](LICENSE) (`Copyright (c) 2026 shaaannn7`).

- **Author**: `AUTHOR_NAME`
- **GitHub**: [@shaaannn7](https://github.com/shaaannn7)
- **LinkedIn**: `LINKEDIN_URL`
