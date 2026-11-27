# AERIS — System Architecture

## Architecture Overview

AERIS is structured as a modular full-stack application built upon Next.js App Router, combining client-side reactivity with server-side API integrations, live environmental streams, and GenAI reasoning.

```
┌────────────────────────────────────────────────────────────────────────┐
│                          AERIS Web Application                         │
│                    (Next.js App Router + React + TS)                   │
└───────────────┬────────────────────────────────────────┬───────────────┘
                │                                        │
        Client Components                         Server API Handlers
    (Framer Motion, Recharts)                    (Next.js Route Handlers)
                │                                        │
    ┌───────────┴──────────┐                     ┌───────┴───────────────┐
    │  State & Persistence │                     │ Environmental Services│
    │  - Supabase Auth/DB  │                     │  - Open-Meteo Air     │
    │  - Local Demo Store  │                     │  - Open-Meteo Weather │
    │  - React Query Hooks │                     │  - Open-Meteo Geo     │
    └──────────────────────┘                     └───────┬───────────────┘
                                                         │
                                                 ┌───────┴───────────────┐
                                                 │  AI Intelligence Core │
                                                 │   - Google GenAI SDK  │
                                                 │   - Context Builder   │
                                                 │   - Zod Validators    │
                                                 └───────────────────────┘
```

---

## 1. Directory Structure

```
src/
├── app/
│   ├── (marketing)/
│   │   └── page.tsx                      # Premium Landing Page
│   ├── (auth)/
│   │   ├── login/page.tsx                # Authentication
│   │   └── signup/page.tsx               # Registration
│   ├── onboarding/page.tsx               # Lifestyle & Location Setup
│   ├── dashboard/
│   │   ├── layout.tsx                    # Shell with Sidebar + Bottom Nav
│   │   ├── page.tsx                      # Environmental Command Center
│   │   ├── air-quality/page.tsx          # Comprehensive Pollutant Metrics
│   │   ├── daily-plan/page.tsx           # AI-Optimized Daily Routine
│   │   ├── indoor-air/page.tsx           # Room Assessment & Purification
│   │   ├── sustainable-living/page.tsx   # Low-Emission Alternatives
│   │   ├── assistant/page.tsx            # Context-Aware AERIS AI Chat
│   │   ├── impact/page.tsx               # CO2e Savings & Habit Tracker
│   │   └── settings/page.tsx             # User Profiles & Standards
│   └── api/
│       └── v1/
│           ├── geocoding/route.ts        # City Search & Coordinates
│           ├── environment/route.ts      # Live Air Quality & Weather
│           ├── plans/route.ts            # Daily Routine Generator
│           ├── assistant/chat/route.ts   # Contextual Gemini Assistant
│           ├── indoor/route.ts           # Room Guidance Calculator
│           └── impact/route.ts           # Carbon Avoidance Calculator
├── components/
│   ├── layout/                           # AppShell, Sidebar, MobileNav, Header
│   ├── ui/                               # Glass cards, buttons, badges, modals
│   ├── dashboard/                        # AQI Gauge, Pollutant cards, Briefing
│   ├── charts/                           # Recharts 24h Trends, Carbon charts
│   ├── environment/                      # Location Picker, Standards toggle
│   ├── assistant/                        # Chat container, Message bubble, Chips
│   └── planner/                          # Timeline cards, action checkmarks
├── services/
│   ├── environment/
│   │   ├── open-meteo-client.ts          # Free, reliable external data client
│   │   ├── normalizer.ts                 # Standardized snapshot transformation
│   │   └── aqi-calculator.ts             # US AQI and European AQI standard logic
│   ├── outdoor-window/
│   │   └── outdoor-window-engine.ts      # Comparative hourly fitness algorithm
│   ├── ai/
│   │   ├── gemini-provider.ts            # Official Google GenAI SDK integration
│   │   ├── context-builder.ts            # Dynamic environment prompt assembler
│   │   └── fallback-assistant.ts         # High-fidelity contextual fallback
│   └── impact/
│       └── emission-factors.ts           # Transparent IPCC/DEFRA carbon constants
├── lib/
│   ├── supabase/                         # Client and server DB connectors
│   ├── store/                            # Resilient local storage state manager
│   ├── validation/                       # Zod schemas for all models & APIs
│   └── utils.ts                          # Formatting, styling, and color helpers
└── types/                                # TypeScript contracts
```

---

## 2. External Data Providers

1. **Open-Meteo Geocoding API**
   - URL: `https://geocoding-api.open-meteo.com/v1/search`
   - Zero authentication required; fully reliable global and Indian city geocoding.
2. **Open-Meteo Air Quality API**
   - URL: `https://air-quality-api.open-meteo.com/v1/air-quality`
   - Measurements: PM2.5, PM10, Carbon Monoxide, Nitrogen Dioxide, Sulphur Dioxide, Ozone, US AQI, European AQI.
   - Hourly forecasts: 24 to 72 hours.
3. **Open-Meteo Weather Forecast API**
   - URL: `https://api.open-meteo.com/v1/forecast`
   - Temperature, humidity, wind speed, weather code, precipitation.
4. **Google GenAI (Gemini)**
   - Model: `gemini-1.5-flash` or `gemini-2.0-flash`
   - Purpose: Contextual environmental briefings, personalized routines, interactive Q&A.

---

## 3. Data Flow & State Management

1. **Location Resolution:**
   - User selects city via search or presets (Jaipur default).
   - Coordinates fetched via Geocoding API.
2. **Environmental Fetch:**
   - Concurrent API calls to Open-Meteo Air Quality & Weather endpoints.
   - Response validated with Zod, normalized into `EnvironmentalSnapshot`.
   - Results cached in-memory with a 15-minute TTL.
3. **Intelligence Derivation:**
   - `outdoor-window-engine` evaluates 24-hour pollutant curves for optimal activity slots.
   - AI assistant receives sanitized snapshot + user preferences to produce recommendations.
4. **Action & Impact Tracking:**
   - User checks off sustainable lifestyle activities.
   - Calculations use verified emission factors.
   - Logged to Supabase DB or persistent local store in Demo mode.
