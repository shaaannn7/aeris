# AERIS Setup & Deployment Guide

This document provides step-by-step instructions for running AERIS locally or deploying to production.

---

## 1. Prerequisites

- **Node.js**: v18.17.0 or higher (Node v20+ recommended, tested on Node v24).
- **npm** or **pnpm** or **bun**.

---

## 2. Quickstart (Hackathon Demo Mode — Zero Configuration)

AERIS is engineered with an out-of-the-box **zero configuration mode**:
- Atmospheric and weather data are powered by **Open-Meteo**, which requires **no API keys**.
- An intelligent local context engine automatically provides contextual AI responses if `GEMINI_API_KEY` is not present.
- A local storage state manager persists actions, routines, and user preferences if Supabase is not configured.

```bash
# 1. Install dependencies
npm install

# 2. Start local development server
npm run dev

# 3. Open in browser
http://localhost:3000
```

---

## 3. Environment Variables (Production & Live GenAI)

Create `.env.local` in the project root:

```env
# Optional: Google Gemini API (Enables live LLM streaming & synthesis)
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-1.5-flash

# Optional: Supabase Authentication & PostgreSQL
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Default Regional Coordinates (Defaults to Jaipur, Rajasthan)
NEXT_PUBLIC_DEFAULT_CITY=Jaipur
NEXT_PUBLIC_DEFAULT_LAT=26.9124
NEXT_PUBLIC_DEFAULT_LON=75.7873
```

---

## 4. Database Setup (Supabase PostgreSQL)

If connecting to a live Supabase project:
1. Open your Supabase SQL Editor.
2. Run the SQL migration located at `supabase/migrations/001_initial_schema.sql`.
3. This creates all 8 core tables with Row-Level Security (RLS) enabled and verified user isolation.

---

## 5. Verification & Testing

```bash
# Run full Vitest suite (18 unit and integration tests)
npm test

# Run TypeScript typecheck
npx tsc --noEmit

# Run production build
npm run build
```

---

## 6. Production Deployment (Vercel)

1. Push code to your GitHub repository.
2. Import project in Vercel.
3. Configure `GEMINI_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel Environment Settings.
4. Deploy.
