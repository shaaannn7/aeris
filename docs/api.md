# AERIS API Reference

This document describes the REST API endpoints provided by AERIS under `/api/v1/`.

---

## 1. Geocoding

### `GET /api/v1/geocoding`
Searches for cities and geographic regions worldwide using high-resolution Open-Meteo geocoding.

**Query Parameters:**
- `name` (string, required): Search query (e.g. `Jaipur`, `Delhi`, `London`).
- `count` (number, optional): Max results to return (default: `5`).

**Response (`200 OK`):**
```json
{
  "results": [
    {
      "name": "Jaipur",
      "region": "Rajasthan",
      "country": "India",
      "countryCode": "IN",
      "latitude": 26.9124,
      "longitude": 75.7873,
      "timezone": "Asia/Kolkata"
    }
  ]
}
```

---

## 2. Environmental Snapshot

### `GET /api/v1/environment`
Returns the standardized, Zod-validated `EnvironmentalSnapshot` containing live air quality, 6 criteria pollutants, current weather, and 24-hour hourly forecast curves.

**Query Parameters:**
- `lat` (number, required): Latitude between -90 and 90.
- `lon` (number, required): Longitude between -180 and 180.
- `standard` (string, optional): `"US"` (default) or `"EU"`.
- `cityName` (string, optional): Display name for the city.
- `fresh` (boolean, optional): Set to `true` to bypass cache.

**Response (`200 OK`):**
```json
{
  "location": {
    "name": "Jaipur",
    "country": "India",
    "latitude": 26.9124,
    "longitude": 75.7873
  },
  "observedAt": "2026-11-24T09:20:00.000Z",
  "provider": "Open-Meteo",
  "aqi": 128,
  "aqiStandard": "US",
  "category": "Unhealthy for Sensitive Groups",
  "dominantPollutant": "PM2.5",
  "pollutants": {
    "pm2_5": { "value": 46.5, "unit": "µg/m³", "displayName": "PM2.5 Fine Particles" },
    "pm10": { "value": 88.0, "unit": "µg/m³", "displayName": "PM10 Inhalable Dust" },
    "carbon_monoxide": { "value": 410, "unit": "µg/m³", "displayName": "Carbon Monoxide (CO)" },
    "nitrogen_dioxide": { "value": 32.1, "unit": "µg/m³", "displayName": "Nitrogen Dioxide (NO₂)" },
    "sulphur_dioxide": { "value": 11.4, "unit": "µg/m³", "displayName": "Sulphur Dioxide (SO₂)" },
    "ozone": { "value": 54.0, "unit": "µg/m³", "displayName": "Ground-Level Ozone (O₃)" }
  },
  "weather": {
    "temperatureC": 27.4,
    "relativeHumidity": 48,
    "precipitationMm": 0,
    "windSpeedKmh": 11.2,
    "windDirectionDeg": 160,
    "weatherCode": 1,
    "conditionDescription": "Mainly clear"
  },
  "hourlyForecast": [ ... ],
  "dataFreshness": "Live",
  "isDemo": false
}
```

---

## 3. Outdoor Forecast Window

### `GET /api/v1/environment/forecast`
Evaluates the upcoming 24-hour atmospheric curves to recommend the safest continuous 2-hour window for outdoor activities.

**Query Parameters:**
- `lat` (number): Latitude.
- `lon` (number): Longitude.
- `activity` (string): `"running"` | `"cycling"` | `"walking"` | `"commuting"` | `"errands"`.
- `range` (string, optional): `"morning"` | `"afternoon"` | `"evening"` | `"any"`.

**Response (`200 OK`):**
```json
{
  "activity": "Running / Jogging",
  "timeRange": "NEXT 24 HOURS",
  "suggestedWindow": "1:30 PM – 3:30 PM",
  "score": 68,
  "forecastAqi": 82,
  "primaryConcern": "Moderate particle load",
  "reasoning": "The window around 1:30 PM – 3:30 PM presents comparatively cleaner air...",
  "confidence": "High",
  "allWindowsPoor": false,
  "hourlyFitness": [ ... ]
}
```

---

## 4. AI Daily Planner

### `POST /api/v1/plans/generate`
Generates a structured 4-phase daily routine (Morning, Afternoon, Evening, Night) conditioned upon live air conditions and user commute/lifestyle.

**Request Body:**
```json
{
  "city": "Jaipur",
  "lat": 26.9124,
  "lon": 75.7873,
  "lifestyle": "Moderate",
  "commuteType": "Metro / Train",
  "priorities": ["Air Quality Protection", "Carbon Reduction"],
  "preferredStandard": "US"
}
```

---

## 5. AERIS AI Assistant

### `POST /api/v1/assistant/chat`
Conversational endpoint grounded in live environmental context. Uses Google Gemini GenAI SDK when `GEMINI_API_KEY` is provided, with graceful fallback to the local AERIS Context Engine when unconfigured.

**Request Body:**
```json
{
  "message": "Should I go running right now?",
  "history": [],
  "environmentalContext": {
    "city": "Jaipur",
    "aqi": 135,
    "aqiStandard": "US",
    "category": "Unhealthy for Sensitive Groups",
    "dominantPollutant": "PM2.5",
    "pm2_5": 48.5,
    "temperatureC": 28
  }
}
```

---

## 6. Indoor Guidance & CADR

### `POST /api/v1/indoor/guidance`
Calculates required purifier CADR based on room dimensions (5 Air Changes per Hour) and ventilation schedules.

**Request Body:**
```json
{
  "roomType": "Bedroom",
  "roomAreaSqMeters": 20,
  "ceilingHeightMeters": 2.8,
  "occupancyCount": 2,
  "ventilationType": "Natural (Windows)",
  "hasAirPurifier": false,
  "cookingFuel": "LPG / Induction",
  "roadProximity": "Residential street",
  "indoorSmokeSources": false,
  "outdoorAqi": 128
}
```

---

## 7. Sustainable Impact Ledger

### `GET /api/v1/impact/actions`
Returns the verified low-carbon alternative actions catalog.

### `POST /api/v1/impact/actions`
Logs a completed green activity and returns calculated CO₂e savings.
