# AERIS Setup & Deployment Guide

This guide covers running AERIS locally, configuring optional API keys, running tests, and deploying to Vercel.

---

## 1. Prerequisites

- **Node.js**: `v18.17.0` or higher (`npm run build` and Vitest verified on Node 24).
- **npm** (or another Node package manager using `package.json`).

---

## 2. Quickstart (Zero-Configuration Mode)

AERIS runs immediately with **zero mandatory API keys**:
- Air quality, weather, and city search use **Open-Meteo** (no key required) with an automatic late-November winter smog sample fallback when offline.
- Daily plans (`POST /api/v1/plans/generate`) and Q&A (`POST /api/v1/assistant/chat`) compute numbers deterministically and use the local rule/context engine whenever `GEMINI_API_KEY` is unset.
- Preferences, routines, and CO₂e logs persist in browser `localStorage` if Supabase is not configured.

```bash
# 1. Install dependencies
npm install

# 2. Start local development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Default station is **New Delhi** on **Indian AQI (CPCB)** (`INDIAN_CITY_PRESETS[0]` in `src/lib/store/aeris-store.tsx`).

---

## 3. Optional Environment Variables

Copy `.env.example` to `.env.local` if you want live Google Gemini explanations or Supabase profile updates:

```env
# Optional: Google Gemini API key (unlocks LLM-worded explanations in plans/generate and assistant/chat)
GEMINI_API_KEY=your_gemini_api_key_here

# Optional: Gemini model name (defaults to gemini-2.5-flash in src/services/ai/gemini-provider.ts)
GEMINI_MODEL=gemini-2.5-flash

# Optional: Supabase project credentials (used in src/lib/supabase/client.ts & /onboarding)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

*(Note: AERIS reads only those 4 `process.env.*` variables in `src/`. Gemini uses structured `generateContent` JSON responses, not streaming.)*

---

## 4. Optional Database Setup (Supabase PostgreSQL)

If connecting a Supabase project:
1. Open the Supabase SQL Editor.
2. Run [`supabase/migrations/001_initial_schema.sql`](../supabase/migrations/001_initial_schema.sql) to create the 8 core tables (`profiles`, `locations`, `environmental_snapshots`, `recommendation_plans`, `recommendation_actions`, `impact_records`, `conversations`, `messages`) with Row-Level Security enabled.

---

## 5. Verification & Testing

```bash
# Run full Vitest suite (9 test files, 37 tests)
npm test

# Run TypeScript type check
npx tsc --noEmit

# Build production bundle
npm run build
```

---

## 6. Deployment (Vercel)

1. Push your repository to GitHub.
2. Import the repository into Vercel as a Next.js project.
3. Add any optional variables (`GEMINI_API_KEY`, `GEMINI_MODEL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) under **Settings → Environment Variables**.
4. Deploy.
