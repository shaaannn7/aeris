# AERIS — Implementation Plan

## Overview
AERIS is a full-stack GenAI Environmental Intelligence platform engineered for Indian households, students, working professionals, and sustainability advocates. This plan outlines the controlled, phase-by-phase execution of the AERIS platform.

---

## Phase Breakdown

### Phase 1: Foundation & Project Setup
- Inspect repository and preserve legacy code.
- Setup `package.json` with compatible Next.js 14/15, React 18/19, TypeScript, Tailwind CSS, Lucide React, Recharts, Framer Motion, and Zod.
- Configure `tsconfig.json` with `@/*` aliases.
- Configure Tailwind CSS with the AMOLED dark theme color system and glassmorphism utilities.
- Configure Next.js App Router configuration and environment templates.

### Phase 2: Design System & Core UI Components
- AMOLED color system:
  - Background: `#080A0B`
  - Secondary background: `#0E1113`
  - Primary surface: `#14191B`
  - Elevated surface: `#1A2021`
  - Primary text: `#F2F5F3`
  - Secondary text: `#929B97`
  - Muted text: `#68716D`
  - Primary accent: `#A8DCC2`
  - Secondary accent: `#7CB899`
  - Warning: `#D9B879`, Danger: `#D98282`, Success: `#83C9A3`
- Reusable glass cards, badges, tabs, buttons, metric cards, status indicators, and modal components.
- Responsive application shell with desktop sidebar, tablet collapsible menu, and mobile bottom navigation bar.

### Phase 3: Routing Architecture
- `src/app/(marketing)/page.tsx` — Landing Page.
- `src/app/(auth)/login/page.tsx` & `/signup/page.tsx` — Authentication.
- `src/app/onboarding/page.tsx` — 4-step personalization wizard.
- `src/app/dashboard/page.tsx` — Main environmental command center.
- `src/app/dashboard/air-quality/page.tsx` — Deep pollutant breakdown & trends.
- `src/app/dashboard/daily-plan/page.tsx` — AI routine generator & tracker.
- `src/app/dashboard/indoor-air/page.tsx` — Room assessment & purification guide.
- `src/app/dashboard/sustainable-living/page.tsx` — Low-carbon actions & alternatives.
- `src/app/dashboard/assistant/page.tsx` — AERIS AI contextual conversational interface.
- `src/app/dashboard/impact/page.tsx` — Carbon avoidance & personal metrics tracker.
- `src/app/dashboard/settings/page.tsx` — Preferences, standards, and API credentials.

### Phase 4: Landing Page
- Atmospheric visual hero section with live demo teaser.
- Value proposition cards, interactive feature showcase, methodology breakdown.
- Environmental briefing snapshot preview.
- Call to actions linking directly into the live dashboard and onboarding.

### Phase 5: Authentication, Profiles & Demo Mode
- Dual-mode authentication architecture:
  - Production: Supabase Auth with session persistence.
  - Demo/Offline mode: Local storage persistence with clear visual indicator.
- Onboarding flow collecting city, lifestyle, commute mode, outdoor preferences, and priorities.
- Location switcher with quick Indian city presets (Jaipur, New Delhi, Mumbai, Bengaluru, Kolkata, Chennai).

### Phase 6: Environmental Data Engine
- Open-Meteo Geocoding API client (`https://geocoding-api.open-meteo.com/v1/search`).
- Open-Meteo Air Quality API client (`https://air-quality-api.open-meteo.com/v1/air-quality`).
- Open-Meteo Weather API client (`https://api.open-meteo.com/v1/forecast`).
- Zod-validated `EnvironmentalSnapshot` normalizer.
- Separate US AQI vs European AQI calculation and labeling.
- In-memory caching with TTL and stale fallback handling.

### Phase 7: Main Dashboard
- Dynamic greeting, date, and live city weather summary.
- Circular AQI hero gauge with scale-accurate color zones.
- 24-hour hourly Recharts trend (PM2.5, PM10, AQI).
- Weather cards (temperature, humidity, wind speed, conditions).
- AI Environmental Briefing based on live conditions.
- Top 3-5 prioritized recommendations with clear rationales.

### Phase 8: Smart Outdoor Window Engine
- Comparative analysis of 24-hour forecast data.
- Activity-specific risk scoring (Running, Walking, Cycling, Commute, Errands).
- Best forecast window identification with reasoning and confidence levels.
- Direct "poor conditions all day" detection with defensive indoor recommendations.

### Phase 9: AI Daily Planner
- Four-phase daily timeline: Morning, Afternoon, Evening, Night.
- Real-time pollution context incorporated into each recommendation.
- Action items with difficulty, cost, and estimated exposure reduction.
- Interactive completion tracking with persistence.

### Phase 10: AERIS AI Assistant
- Server-side Google Gemini GenAI SDK integration (`@google/genai` / `@google/generative-ai`).
- Environmental prompt builder injecting live AQI, weather, and user preferences.
- Structured AI output validation with Zod.
- Intelligent fallback engine when API key is unconfigured.
- Chat UI with quick-prompt chips, copy actions, and context badge.

### Phase 11: Indoor Air Quality Guidance
- Multi-parameter room audit form (size, ventilation, purifier, cooking fuel, road proximity, smoke).
- CADR calculation and purifier coverage recommendation.
- Actionable ventilation scheduling based on outdoor pollution curves.

### Phase 12 & 13: Sustainable Living & Impact Tracker
- Categorized alternatives for Commuting, Energy, and Household habits.
- Documented emissions factors (kg CO2e saved per km / per kWh / per action).
- Transparent calculation methodology display.
- Progress visualization with weekly/monthly charts.

### Phase 14 & 15: Database Persistence & API Layer
- Supabase SQL migrations for all 10 core tables with Row-Level Security.
- Next.js Route Handlers (`/api/v1/...`) with input validation, timeout handling, and security headers.

### Phase 16 to 22: Testing, Security, Quality Gate & Documentation
- Comprehensive unit tests with Vitest.
- Production build verification (`npm run build`).
- Architecture, API, and setup documentation.
