# AERIS — GenAI Environmental Intelligence & Sustainable Living Platform

<p align="center">
  <strong>Breathe smarter. Live healthier.</strong><br>
  <em>An intelligent environmental intelligence platform converting complex atmospheric data into personalized, health-protective daily routines and measurable low-carbon actions.</em>
</p>

---

## 🌟 Key Features

1. **India CPCB Environmental Command Center**
   - High-fidelity **AMOLED Dark Theme** with liquid glassmorphic surfaces meeting WCAG AA contrast.
   - Official **Indian AQI (CPCB 6-Band Standard: 0–500)** (`Good`, `Satisfactory`, `Moderate`, `Poor`, `Very Poor`, `Severe`) computed deterministically from pollutant breakpoints, with optional **US EPA** and **European AQI** toggles.
   - Live Open-Meteo meteorological & pollutant telemetry with an explicit late-November winter smog sample fallback when offline.

2. **Interactive 12–24 Hour Outlook & Shaded Best Outdoor Window**
   - **Recharts** trend charts colored by AQI band with a shaded daytime **"Best outdoor window"** synced directly to forecast computation (`>=1h` contiguous daytime window with lowest avg AQI).
   - Safety-critical ventilation rules: strictly blocks opening windows when outdoor AQI exceeds 200.

3. **Code-Calculates / GenAI-Explains Assistant & 4-Step Household Onboarding**
   - Deterministic exposure (`PM2.5 × duration × activity ventilation rate`) and cited emission calculators compute all figures; Google Gemini (`@google/generative-ai`, `gemini-2.5-flash`) explains results via Zod-validated JSON schemas with 1-retry and local deterministic fallback.
   - Immediate red-flag clinical symptom triage (`SEEK MEDICAL CARE NOW` for breathlessness, chest pain, bluish lips, severe wheezing) + persistent non-medical disclaimer.
   - Supports English & Hindi (`EN` / `हिंदी`).

4. **Daily Plan Across 3 Action Pillars + Transparent Proof Cards**
   - **A. Low-Emission Daily Routine** (flags morning temperature inversions), **B. Budget-Aware Indoor Air Hacks** (wet mopping, zero incense/coils, Corsi-Rosenthal DIY box-fan filter, CADR sizing, honest non-houseplant guidance), and **C. Sustainable Alternatives**.
   - Expandable **"How we calculated this"** proof panel on every recommendation.

5. **Neighbourhood / RWA Community Layer (`/dashboard/community`)**
   - Join or create housing society groups via code, monitor shared AQI threshold alerts, pin and moderate leaf/garbage burning incidents, view collective savings summed strictly from logged member actions, and share daily briefs in one tap via **WhatsApp**.

---

## 🏗️ Architecture & Technology Stack

- **Framework**: [Next.js 14](https://nextjs.org/) (App Router, Server Route Handlers, React Server Components)
- **Language**: [TypeScript](https://www.typescriptlang.org/) (Strict type checking)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) (Custom AMOLED palette `#080A0B`, glassmorphism)
- **UI Components & Icons**: [Lucide React](https://lucide.dev/), Custom Glass primitives
- **Visualizations**: [Recharts](https://recharts.org/) (Responsive SVG area and curve charts)
- **GenAI / LLM**: [Google GenAI SDK](https://www.npmjs.com/package/@google/generative-ai) (`@google/generative-ai`)
- **Data Validation**: [Zod](https://zod.dev/)
- **Atmospheric Data**: [Open-Meteo](https://open-meteo.com/) Air Quality, Weather Forecast & Geocoding APIs (Open, no API key required)
- **Database & Persistence**: [Supabase](https://supabase.com/) PostgreSQL with Row-Level Security (RLS) + LocalStorage Demo Store
- **Testing**: [Vitest](https://vitest.dev/) (Unit & integration test suites)

```
src/
├── app/
│   ├── (marketing)/page.tsx           # Premium Landing Page
│   ├── (auth)/login & signup/         # Authentication & Demo Access
│   ├── onboarding/page.tsx            # 4-step personalization wizard
│   ├── dashboard/
│   │   ├── layout.tsx                 # AppShell with Sidebar & Mobile Nav
│   │   ├── page.tsx                   # Environmental Command Center
│   │   ├── air-quality/page.tsx       # Pollutant Deep Dive (PM2.5, PM10, CO, NO2, SO2, O3)
│   │   ├── daily-plan/page.tsx        # AI Routine Generator & Tracker
│   │   ├── indoor-air/page.tsx        # Room Assessment & CADR Sizing
│   │   ├── sustainable-living/page.tsx# Low-Carbon Alternatives Catalog
│   │   ├── assistant/page.tsx         # AERIS AI Contextual Chat
│   │   ├── impact/page.tsx            # CO2e Savings Ledger & Charts
│   │   └── settings/page.tsx          # Profile & AQI Standards Config
│   └── api/v1/                        # Zod-validated REST endpoints
├── components/                        # Gauges, Charts, Modals, AppShell
├── services/                          # Atmospheric normalizers, Gemini, CADR engine
├── lib/                               # Supabase client, Store, Validation schemas
└── types/                             # TypeScript domain contracts
```

---

## 🚀 Quick Start (Zero-Setup Demo Mode)

AERIS runs immediately out-of-the-box with **no mandatory API keys**:

```bash
# 1. Install dependencies
npm install

# 2. Run unit & integration tests
npm test

# 3. Start development server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔑 Environment Variables (Optional for Live Production)

To enable live Google Gemini LLM streaming or connect remote Supabase PostgreSQL, create `.env.local`:

```env
# Google Gemini (Optional: unlocks live GenAI JSON-validated explanations)
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash

# Supabase (Optional: unlocks remote PostgreSQL persistence)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Regional Defaults
NEXT_PUBLIC_DEFAULT_CITY=New Delhi
NEXT_PUBLIC_DEFAULT_LAT=28.6139
NEXT_PUBLIC_DEFAULT_LON=77.209
```

---

## 🧪 Testing

Run the Vitest test suite:
```bash
npm test
```
Tests cover:
- India CPCB 6-band classification, pollutant breakpoint sub-indices, and US/EU AQI boundaries.
- Contiguous daytime Best Outdoor Window calculation and strict >200 ventilation lock.
- Deterministic exposure reduction, commute emission savings, and HEPA CADR sizing calculators.
- Zod-validated Gemini JSON schemas, clinical red-flag triage guardrails, and anti-houseplant-myth honesty.
- API validation routes & deterministic fallbacks.

---

## 📄 Documentation

- [System Architecture](docs/architecture.md)
- [API Reference](docs/api.md)
- [Setup & Deployment Guide](docs/setup.md)
- [Implementation Plan](docs/implementation-plan.md)
- [Feature Checklist & Matrix](docs/feature-checklist.md)

---

## ⚖️ Scientific Integrity & Medical Disclaimer

AERIS provides environmental risk mitigation and public health guidance derived from WHO and US EPA guidelines. It does not provide clinical medical diagnoses. Carbon avoidance values represent greenhouse gas mitigation (CO₂e) calculated from official grid and passenger transport emission factors.
