# AERIS — System Architecture

## Architecture Overview

AERIS is a full-stack Next.js 14 App Router application that computes environmental health metrics and emission savings deterministically in TypeScript, then optionally uses Google Gemini (`@google/generative-ai`) to explain those pre-computed numbers in plain English or Hindi.

```
┌────────────────────────────────────────────────────────────────────────┐
│                          AERIS Web Application                         │
│             (Next.js 14 App Router + TypeScript + Tailwind)            │
└───────────────┬────────────────────────────────────────┬───────────────┘
                │                                        │
        Client Components                         Server API Routes
   (Framer Motion, Recharts, Store)               (/api/v1/*/route.ts)
                │                                        │
    ┌───────────┴──────────┐                     ┌───────┴───────────────┐
    │  State & Persistence │                     │ Environmental Services│
    │  - AerisStoreContext │                     │  - Open-Meteo Air     │
    │  - localStorage      │                     │  - Open-Meteo Weather │
    │  - Optional Supabase │                     │  - Open-Meteo Geo     │
    └──────────────────────┘                     │  - CPCB/US/EU Engines │
                                                 └───────┬───────────────┘
                                                         │
                                                 ┌───────┴───────────────┐
                                                 │  AI & Calculators     │
                                                 │   - Impact/CADR/Plan  │
                                                 │   - Gemini 2.5 Flash  │
                                                 │   - Zod JSON Schemas  │
                                                 └───────────────────────┘
```

---

## 1. Directory Structure

```
src/
├── app/
│   ├── page.tsx                            # Landing page + HeroInteractiveCard
│   ├── layout.tsx                          # Dark root layout, fonts & AerisStoreProvider
│   ├── icon.svg                            # App icon
│   ├── (auth)/
│   │   ├── login/page.tsx                  # Sign-in page
│   │   └── signup/page.tsx                 # Sign-up page
│   ├── onboarding/page.tsx                 # 4-step household, commute & city wizard
│   ├── dashboard/
│   │   ├── layout.tsx                      # AppShell + MobileExpandableTabBar
│   │   ├── page.tsx                        # Today overview
│   │   ├── air-quality/page.tsx            # Pollutant breakdown & 24h trend chart
│   │   ├── daily-plan/page.tsx             # 3-pillar daily plan & impact proofs
│   │   ├── indoor-air/page.tsx             # Room CADR calculator & DIY/zero-cost hacks
│   │   ├── sustainable-living/page.tsx     # Low-emission swaps catalog
│   │   ├── assistant/page.tsx              # Grounded AI Coach & symptom triage
│   │   ├── impact/page.tsx                 # CO2e savings ledger
│   │   ├── community/page.tsx              # Society / RWA hub & burn reporting
│   │   └── settings/page.tsx               # Station, AQI standard, family & language settings
│   └── api/v1/
│       ├── environment/route.ts            # Normalized live/demo AQI + weather snapshot
│       ├── environment/forecast/route.ts   # Cleanest daytime outdoor activity window
│       ├── geocoding/route.ts              # Open-Meteo city search
│       ├── plans/generate/route.ts         # Deterministic plan + Gemini JSON explanation
│       ├── assistant/chat/route.ts         # Clinical triage + grounded Gemini/fallback chat
│       ├── indoor/guidance/route.ts        # Room CADR & ventilation safety check
│       ├── impact/actions/route.ts         # Sustainable action catalog & validation
│       └── community/route.ts              # In-memory society ledger & burn hotspot reports
├── components/
│   ├── dashboard/                          # AQIHeroEditorial, HourlyTrendChart, AIBriefingPanel, CompactWeatherPanel, OutdoorWindowCard, RecommendedActionsPanel, DashboardSkeleton
│   ├── landing/                            # HeroInteractiveCard, HeroChatPreview, HowItWorksShowcase, LandingTrendChart
│   ├── layout/                             # AppShell, LocationPickerModal, MobileExpandableTabBar
│   ├── plan/                               # ImpactBreakdownCard
│   └── ui/                                 # MotionPrimitives, Spatial3D, ToastRegion
├── hooks/
│   └── useVisualViewportKeyboard.ts        # Keyboard viewport offset hook for mobile chat
├── lib/
│   ├── i18n/strings.ts                     # English & Hindi translations
│   ├── store/aeris-store.tsx               # React Context store, localStorage sync & AbortController fetches
│   ├── supabase/client.ts                  # Optional Supabase browser client
│   ├── ui/                                 # liquid-glass.ts & motion-tokens.ts
│   └── validation/schemas.ts               # Zod schemas
├── services/
│   ├── ai/
│   │   ├── gemini-provider.ts              # Gemini 2.5 Flash JSON synthesis & fallbackAERISResponse
│   │   └── plan-schema.ts                  # Zod output schemas & symptom/houseplant regex guards
│   ├── calculators/impact-calculators.ts   # Dose reduction, commute CO2e/PM2.5, 5-ACH CADR
│   ├── environment/
│   │   ├── cpcb-aqi.ts                     # CPCB 6-band sub-indices (8h rolling O3/CO) & window safety
│   │   ├── aqi-standards.ts                # CPCB, US EPA, EU AQI configs & weather haze override
│   │   ├── open-meteo-client.ts            # Open-Meteo API clients
│   │   ├── normalizer.ts                   # 20-min bounded cache + late-Nov winter smog fallback
│   │   ├── outdoor-window-engine.ts        # Canonical getBestWindow & hourly fitness scoring
│   │   └── winter-smog-engine.ts           # Smog inversion assessment & shareable WhatsApp brief
│   ├── impact/emission-factors.ts          # Cited WRI India, ICCT, IPCC & CEEW action catalog
│   ├── indoor-air/indoor-engine.ts         # Tailored DIY & zero-cost indoor air hacks + CADR
│   └── planner/daily-planner-engine.ts     # 3-section daily plan generator
├── styles/globals.css                      # Theme variables, liquid glass & mobile dock styles
└── types/environment.ts                    # Domain interfaces & types
```

---

## 2. External Data & AI Providers

1. **Open-Meteo Geocoding API** (`https://geocoding-api.open-meteo.com/v1/search`) — no API key required.
2. **Open-Meteo Air Quality API** (`https://air-quality-api.open-meteo.com/v1/air-quality`) — fetches hourly PM2.5, PM10, CO, NO₂, SO₂, O₃, dust, AOD, UV, US AQI, and EU AQI with `past_days=1` and `forecast_days=3` so 8-hour trailing O₃/CO averages can be computed.
3. **Open-Meteo Weather Forecast API** (`https://api.open-meteo.com/v1/forecast`) — current and hourly temperature, humidity, wind speed, precipitation, and WMO weather code.
4. **Google Gemini (`@google/generative-ai`)** — defaults to `gemini-2.5-flash` (overridable via `GEMINI_MODEL`). Uses non-streaming `generateContent` with `responseMimeType: "application/json"`, a single retry on validation failure, and deterministic local fallback.

---

## 3. Data Flow & State Management

1. **Location & Standard Resolution:** `AerisStoreProvider` defaults to **New Delhi** (`INDIAN_CITY_PRESETS[0]`) and **Indian AQI (CPCB)**.
2. **Environmental Fetch & Caching:** `getEnvironmentalSnapshot` fetches Air Quality and Weather concurrently, calculates CPCB sub-indices (hourly PM2.5/PM10/NO₂/SO₂ + 8h rolling O₃/CO), caches results in a bounded `Map` (max 100 entries, 20-minute TTL), and falls back to `generateRealisticDemoSnapshot` when offline. Rapid client city switches cancel in-flight requests via `AbortController`.
3. **Single-Source Outdoor Window:** `getBestWindow` evaluates full CPCB forecast values across daytime hours (`07:00–19:00`) and feeds identical start/end windows to the landing hero pill, trend chart shading, Today page, Daily Plan, Indoor Care, Society hub, and AI Coach.
4. **Action & Impact Persistence:** Habit completions and daily plan checkmarks persist in `localStorage` on the client; `supabase/migrations/001_initial_schema.sql` provides an optional 8-table PostgreSQL schema with Row-Level Security.
