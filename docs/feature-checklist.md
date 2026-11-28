# AERIS — Feature Checklist & Execution Matrix

| Area | Implemented Capability | Key Files / Routes |
|---|---|---|
| **Design System** | Dark glass theme (`#090C0E` background, mint/amber accents), Framer Motion transitions, WCAG-minded focus states | `src/styles/globals.css`, `tailwind.config.ts` |
| **Landing & Onboarding** | Interactive hero AQI/forecast card + 4-step household/commute/purifier onboarding wizard | `src/app/page.tsx`, `src/app/onboarding/page.tsx` |
| **CPCB 6-Band AQI Engine** | India CPCB NAQI sub-indices (hourly PM2.5/PM10/NO₂/SO₂ + 8h rolling O₃/CO) plus US EPA & EU AQI toggles | `src/services/environment/cpcb-aqi.ts`, `src/services/environment/aqi-standards.ts` |
| **Telemetry & Fallback** | Open-Meteo Air Quality (`past_days=1`), Weather & Geocoding with bounded 20-min cache + winter smog fallback | `src/services/environment/open-meteo-client.ts`, `src/services/environment/normalizer.ts` |
| **Best Outdoor Window** | Single canonical selector (`getBestWindow`) shared across landing pill, charts, Today, Plan, Indoor Care, Society & Coach | `src/services/environment/outdoor-window-engine.ts` |
| **3-Pillar Daily Plan** | Routines, budget-aware indoor hacks & sustainable swaps with expandable `"How we calculated this"` proofs & EN/हिंदी support | `src/services/planner/daily-planner-engine.ts`, `src/app/dashboard/daily-plan/page.tsx` |
| **Grounded AI Coach** | Gemini `2.5-flash` JSON-schema responses (`@google/generative-ai`), 1-retry + fallback engine, urgent clinical triage guardrail | `src/services/ai/gemini-provider.ts`, `src/app/dashboard/assistant/page.tsx` |
| **Indoor Care & CADR** | 5-ACH CADR calculator, strict `> 200` AQI window-sealing lock, zero-cost & Corsi-Rosenthal DIY box-fan hacks | `src/services/indoor-air/indoor-engine.ts`, `src/app/dashboard/indoor-air/page.tsx` |
| **Clean Habits & Impact** | Sustainable action catalog using cited WRI India, ICCT, IPCC & CEEW emission factors + personal CO₂e ledger | `src/services/impact/emission-factors.ts`, `src/services/calculators/impact-calculators.ts` |
| **Society / RWA Hub** | Society join/create codes, threshold alerts, abuse-flagged burn reporting & WhatsApp share links | `src/app/api/v1/community/route.ts`, `src/app/dashboard/community/page.tsx` |
| **Mobile Expandable Nav** | Floating bottom dock (<768px) with expandable City AQI sheet, Family status sheet & More routes grid | `src/components/layout/MobileExpandableTabBar.tsx` |
| **Automated Tests** | 9 Vitest suites (37 passing unit & route integration tests) | `tests/` |
