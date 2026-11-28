# AERIS API Reference

This document describes the REST API endpoints exposed under `/api/v1/`. All payloads are validated with Zod (`src/lib/validation/schemas.ts` or route-level discriminated schemas).

---

## 1. Geocoding

### `GET /api/v1/geocoding`
Searches cities worldwide using Open-Meteo Geocoding (`src/app/api/v1/geocoding/route.ts`).

**Query Parameters:**
- `name` (string, required): Search query (1–100 chars, e.g. `New Delhi`, `Jaipur`).
- `count` (number, optional): Result limit from `1` to `10` (default: `5`).

**Response (`200 OK`):**
```json
{
  "results": [
    {
      "name": "New Delhi",
      "region": "Delhi",
      "country": "India",
      "countryCode": "IN",
      "latitude": 28.6139,
      "longitude": 77.209,
      "timezone": "Asia/Kolkata"
    }
  ]
}
```

---

## 2. Environmental Snapshot

### `GET /api/v1/environment`
Returns a normalized `EnvironmentalSnapshot` with pollutant readings, weather, and a 24-hour hourly forecast (`src/app/api/v1/environment/route.ts`). When Open-Meteo is unreachable, serves deterministic late-November winter smog sample data.

**Query Parameters:**
- `lat` (number, required): Latitude (`-90` to `90`). Missing or non-numeric values return `400`.
- `lon` (number, required): Longitude (`-180` to `180`). Missing or non-numeric values return `400`.
- `standard` (string, optional): `"CPCB"` | `"US"` | `"EU"` (if omitted on a raw API call, defaults to `"US"`; client UI passes `"CPCB"` by default).
- `cityName` (string, optional): Display city name (default: `"Custom Location"`).
- `fresh` (boolean, optional): Pass `"true"` to bypass the 20-minute in-memory cache.

**Response (`200 OK`):**
```json
{
  "location": {
    "name": "New Delhi",
    "country": "India",
    "latitude": 28.6139,
    "longitude": 77.209
  },
  "observedAt": "2026-11-26T09:00:00.000Z",
  "provider": "Open-Meteo",
  "aqi": 310,
  "aqiStandard": "CPCB",
  "category": "Very Poor",
  "dominantPollutant": "PM2.5",
  "pollutants": {
    "pm2_5": { "value": 131.6, "unit": "µg/m³", "displayName": "PM2.5 Fine Particles" },
    "pm10": { "value": 238.4, "unit": "µg/m³", "displayName": "PM10 Inhalable Dust" },
    "carbon_monoxide": { "value": 1450, "unit": "µg/m³", "displayName": "Carbon Monoxide (CO)" },
    "nitrogen_dioxide": { "value": 64, "unit": "µg/m³", "displayName": "Nitrogen Dioxide (NO₂)" },
    "sulphur_dioxide": { "value": 19, "unit": "µg/m³", "displayName": "Sulphur Dioxide (SO₂)" },
    "ozone": { "value": 42, "unit": "µg/m³", "displayName": "Ground-Level Ozone (O₃)" }
  },
  "weather": {
    "temperatureC": 22,
    "relativeHumidity": 68,
    "precipitationMm": 0,
    "windSpeedKmh": 4.2,
    "windDirectionDeg": 310,
    "weatherCode": 45,
    "conditionDescription": "Dense smog, low wind"
  },
  "hourlyForecast": [],
  "dataFreshness": "Live",
  "isDemo": false
}
```

---

## 3. Outdoor Forecast Window

### `GET /api/v1/environment/forecast`
Evaluates upcoming 24-hour forecast curves to find the cleanest contiguous outdoor window (`src/app/api/v1/environment/forecast/route.ts`).

**Query Parameters:**
- `lat` (number, optional): Latitude (`-90` to `90`, defaults to `26.9124` if omitted). Invalid values return `400`.
- `lon` (number, optional): Longitude (`-180` to `180`, defaults to `75.7873` if omitted). Invalid values return `400`.
- `activity` (string, optional): `"running"` (default) | `"cycling"` | `"walking"` | `"commuting"` | `"errands"`.
- `range` (string, optional): `"morning"` | `"afternoon"` | `"evening"` | `"any"`.
- `cityName` (string, optional): City display name (default: `"Jaipur"`).

---

## 4. Daily Plan Generator

### `POST /api/v1/plans/generate`
Computes a deterministic 3-section daily plan (`routine`, `hacks`, `alternatives`) with exposure and CO₂e proof cards, then optionally uses Google Gemini (`gemini-2.5-flash` by default) to improve plain-language wording without changing numbers (`src/app/api/v1/plans/generate/route.ts`).

**Request Body:**
```json
{
  "city": "New Delhi",
  "lat": 28.6139,
  "lon": 77.209,
  "lifestyle": "Moderate",
  "commuteType": "Two-Wheeler",
  "commuteDistanceKm": 12,
  "householdSize": 4,
  "budgetLevel": "low",
  "language": "en",
  "familyStatus": "Everyone home",
  "preferredStandard": "CPCB"
}
```

**Response fields:** `DailyPlan` object plus `provider` (`"gemini"` | `"fallback"`) and `modelUsed`.

---

## 5. AI Coach Chat

### `POST /api/v1/assistant/chat`
Grounded conversational assistant (`src/app/api/v1/assistant/chat/route.ts`). Checks urgent clinical red-flag symptoms before invoking Gemini, validates Gemini's JSON schema with 1 retry, and falls back to `fallbackAERISResponse` if `GEMINI_API_KEY` is missing or validation fails.

**Request Body:**
```json
{
  "message": "Can my kid play cricket today?",
  "history": [],
  "environmentalContext": {
    "city": "New Delhi",
    "aqi": 310,
    "aqiStandard": "CPCB",
    "category": "Very Poor",
    "dominantPollutant": "PM2.5",
    "pm2_5": 131.6,
    "temperatureC": 22
  }
}
```

---

## 6. Indoor Guidance & CADR Sizing

### `POST /api/v1/indoor/guidance`
Computes room air volume, 5-ACH target purifier CADR, safety-locked window guidance (strictly sealed when outdoor CPCB-equivalent AQI > 200), and actionable recommendations (`src/app/api/v1/indoor/guidance/route.ts`).

**Request Body:**
```json
{
  "roomType": "Bedroom",
  "roomAreaSqMeters": 20,
  "ceilingHeightMeters": 2.9,
  "occupancyCount": 2,
  "ventilationType": "Natural (Windows)",
  "hasAirPurifier": false,
  "cookingFuel": "LPG / Induction",
  "roadProximity": "Residential street",
  "indoorSmokeSources": false,
  "outdoorAqi": 310
}
```

---

## 7. Sustainable Impact Catalog & Logger

### `GET /api/v1/impact/actions`
Returns `SUSTAINABLE_ACTIONS` with unit emission factors (`src/app/api/v1/impact/actions/route.ts`).

### `POST /api/v1/impact/actions`
Validates a completed sustainable habit via `LogImpactActionSchema` and returns `{ success: true, record }`.

---

## 8. Neighbourhood / RWA Community Hub

### `GET /api/v1/community`
Returns preset/matching housing society metrics, logged CO₂e actions, and active burning hotspot reports (`src/app/api/v1/community/route.ts`).

**Query Parameters:**
- `code` (string, optional): Society code (e.g. `DELHI-VASANT-RWA`).
- `city` (string, optional): City name used to suggest a local preset (`citySuggestedCode`).

### `POST /api/v1/community`
Discriminated union on `action`:
- `join_society`: Join or create a society group (`code`, optional `city`, `customName`, `alertThresholdAqi`).
- `log_choice`: Record a shared CO₂e reduction action (`societyCode`, `co2eKg`, optional `title`).
- `report_burn`: Submit a local burning/smoke report (`societyCode`, `category`, `areaLabel`, `description`, optional `photoDataUrl`, `latOffset`, `lonOffset`). Rate-limited to once per 25 seconds per `clientId`.
- `flag_abuse`: Flag a report (`reportId`); hides the report (`Under Review`) once flagged twice.
