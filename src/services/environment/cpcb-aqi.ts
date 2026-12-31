export type CPCBBandId = "GOOD" | "SATISFACTORY" | "MODERATE" | "POOR" | "VERY_POOR" | "SEVERE";

export type CPCBBandLabel = "Good" | "Satisfactory" | "Moderate" | "Poor" | "Very Poor" | "Severe";

export interface CPCBBandDefinition {
  id: CPCBBandId;
  band: 1 | 2 | 3 | 4 | 5 | 6;
  min: number;
  max: number;
  label: CPCBBandLabel;
  shortLabel: string;
  rangeLabel: string;
  colorHex: string;
  bgHex: string;
  healthMessage: string;
  sensitiveMessage: string;
}

/**
 * Single source of truth for India CPCB National Air Quality Index (6 bands).
 * All UI badges, spectrum bars, chart segments, and advisories derive from this list.
 */
export const CPCB_AQI_BANDS: CPCBBandDefinition[] = [
  {
    id: "GOOD",
    band: 1,
    min: 0,
    max: 50,
    label: "Good",
    shortLabel: "Good",
    rangeLabel: "0–50",
    colorHex: "#6EE7B7",
    bgHex: "rgba(110, 231, 183, 0.14)",
    healthMessage: "Minimal health impact; outdoor air feels crisp for families and commutes.",
    sensitiveMessage:
      "Safe for children, elders, and residents managing asthma or heart conditions.",
  },
  {
    id: "SATISFACTORY",
    band: 2,
    min: 51,
    max: 100,
    label: "Satisfactory",
    shortLabel: "Satisfactory",
    rangeLabel: "51–100",
    colorHex: "#9AE68C",
    bgHex: "rgba(154, 230, 140, 0.14)",
    healthMessage: "Minor breathing discomfort only for unusually sensitive people.",
    sensitiveMessage:
      "Children and elders can stay active outside; monitor asthma symptoms near busy roads.",
  },
  {
    id: "MODERATE",
    band: 3,
    min: 101,
    max: 200,
    label: "Moderate",
    shortLabel: "Moderate",
    rangeLabel: "101–200",
    colorHex: "#F5C26B",
    bgHex: "rgba(245, 194, 107, 0.15)",
    healthMessage:
      "Breathing discomfort possible for children, elders, and people with lung or heart issues.",
    sensitiveMessage:
      "Keep kids, elders, pregnant members, and asthma patients indoors during peak haze; wear fitted N95 masks outdoors.",
  },
  {
    id: "POOR",
    band: 4,
    min: 201,
    max: 300,
    label: "Poor",
    shortLabel: "Poor",
    rangeLabel: "201–300",
    colorHex: "#F49D60",
    bgHex: "rgba(244, 157, 96, 0.16)",
    healthMessage: "Breathing discomfort for most people on prolonged exposure.",
    sensitiveMessage:
      "Avoid outdoor exertion for sensitive family members. Move kids' sports inside and seal leaky windows.",
  },
  {
    id: "VERY_POOR",
    band: 5,
    min: 301,
    max: 400,
    label: "Very Poor",
    shortLabel: "Very Poor",
    rangeLabel: "301–400",
    colorHex: "#F08080",
    bgHex: "rgba(240, 128, 128, 0.17)",
    healthMessage:
      "High risk of respiratory illness across all age groups during winter smog episodes.",
    sensitiveMessage:
      "Strict indoor shelter for children, elders, pregnancy, and asthma/COPD. N95/FFP2 mandatory for unavoidable trips.",
  },
  {
    id: "SEVERE",
    band: 6,
    min: 401,
    max: 500,
    label: "Severe",
    shortLabel: "Severe",
    rangeLabel: "401–500",
    colorHex: "#FB7185",
    bgHex: "rgba(251, 113, 133, 0.2)",
    healthMessage:
      "Health emergency: affects healthy individuals and seriously impacts sensitive households.",
    sensitiveMessage:
      "Stay indoors with continuous filtration and sealed doors. Keep emergency inhalers/medication handy.",
  },
];

export function getCPCBBand(aqi: number): CPCBBandDefinition {
  const safe = Math.max(0, Math.min(500, Math.round(aqi)));
  return (
    CPCB_AQI_BANDS.find((b) => safe >= b.min && safe <= b.max) ||
    CPCB_AQI_BANDS[CPCB_AQI_BANDS.length - 1]
  );
}

/**
 * Computes position percentage (2% - 98%) across an equal-segment band spectrum bar.
 */
export function computeBandSpectrumPercent(
  aqi: number,
  bands: ReadonlyArray<{ min: number; max: number }>
): number {
  if (bands.length === 0) return 50;
  const clamped = Math.max(0, Math.min(bands[bands.length - 1].max, aqi));
  const segWidth = 100 / bands.length;
  for (let i = 0; i < bands.length; i++) {
    const b = bands[i];
    if (clamped <= b.max || i === bands.length - 1) {
      const span = Math.max(1, b.max - b.min);
      const localRatio = Math.max(0, Math.min(1, (clamped - b.min) / span));
      return Math.max(2, Math.min(98, i * segWidth + localRatio * segWidth));
    }
  }
  return 98;
}

/**
 * Computes position percentage (2% - 98%) across the equal-segment 6-band CPCB bar.
 */
export function getCPCBSpectrumPercent(aqi: number): number {
  return computeBandSpectrumPercent(aqi, CPCB_AQI_BANDS);
}

/**
 * Safety-critical rule-based home ventilation advice derived strictly from outdoor CPCB AQI.
 * NEVER recommends opening windows when outdoor AQI > 200.
 */
export function formatStandardName(standard: "CPCB" | "US" | "EU"): string {
  if (standard === "US") return "US EPA AQI";
  if (standard === "EU") return "European AQI";
  return "Indian AQI (CPCB)";
}

/**
 * Converts US EPA or European AQI values into CPCB-equivalent safety tier bands
 * when the underlying CPCB value isn't passed directly.
 */
export function toCpcbEquivalentAqi(
  aqi: number,
  standard: "CPCB" | "US" | "EU" = "CPCB",
  explicitCpcbAqi?: number | null
): number {
  if (standard === "CPCB") return Math.round(aqi);
  if (explicitCpcbAqi != null && Number.isFinite(explicitCpcbAqi)) {
    return Math.round(explicitCpcbAqi);
  }
  if (standard === "EU") {
    if (aqi <= 20) return Math.round((aqi / 20) * 50);
    if (aqi <= 40) return Math.round(51 + ((aqi - 20) / 20) * 49);
    if (aqi <= 80) return Math.round(101 + ((aqi - 40) / 40) * 99);
    if (aqi <= 100) return Math.round(201 + ((aqi - 80) / 20) * 99);
    return 350;
  }
  // US EPA bands mapped cleanly to CPCB risk tiers:
  // Good/Mod (0–100) -> <=100 | USG/Unhealthy (101–200) -> 101–200 | Very Unhealthy+ (>200) -> >200
  return Math.round(aqi);
}

export interface IndoorRoomState {
  canOpenWindows: boolean;
  level: "safe" | "caution" | "seal";
  windowStatus: string;
  badgeText: string;
}

export function getIndoorRoomState(
  cpcbEquivalentAqi: number,
  hasAirPurifier: boolean = false
): IndoorRoomState {
  if (cpcbEquivalentAqi <= 100) {
    return {
      canOpenWindows: true,
      level: "safe",
      windowStatus: "Open",
      badgeText: hasAirPurifier
        ? "Windows open / Purifier optional"
        : "Windows open / Cross-breeze ready",
    };
  }
  if (cpcbEquivalentAqi <= 200) {
    return {
      canOpenWindows: true,
      level: "caution",
      windowStatus: "Brief best window",
      badgeText: "Brief airing in best window",
    };
  }
  return {
    canOpenWindows: false,
    level: "seal",
    windowStatus: "Closed",
    badgeText: "Windows closed / Purifier on",
  };
}

export interface VentilationAdviceResult {
  canOpenWindows: boolean;
  level: "safe" | "caution" | "seal";
  shortAdvice: string;
  detailedAdvice: string;
}

export function getVentilationAdvice(outdoorCpcbEquivalentAqi: number): VentilationAdviceResult {
  if (outdoorCpcbEquivalentAqi <= 100) {
    return {
      canOpenWindows: true,
      level: "safe",
      shortAdvice: "Ventilate: open windows for cross-breeze ~15 min",
      detailedAdvice:
        "Outdoor air is Good/Satisfactory. Open opposite windows for a ~15-minute cross-breeze to clear stale indoor CO2 and kitchen fumes.",
    };
  }
  if (outdoorCpcbEquivalentAqi <= 200) {
    return {
      canOpenWindows: true,
      level: "caution",
      shortAdvice: "Brief airing only in the best window; keep sensitive members inside",
      detailedAdvice:
        "Moderate pollution outdoors. Limit window opening to 10–15 minutes strictly inside the cleanest midday window, while keeping children and sensitive family members in filtered spaces.",
    };
  }
  return {
    canOpenWindows: false,
    level: "seal",
    shortAdvice: "Keep windows closed, run purifier, seal gaps. Do not ventilate.",
    detailedAdvice:
      "CRITICAL: Outdoor AQI exceeds 200 (Poor/Very Poor/Severe). Keep windows closed, run a HEPA or DIY box-fan purifier, and seal door/window gaps with damp towels. Do not ventilate.",
  };
}

// Official India CPCB National AQI Breakpoints Table (IND-AQI)
// CO breakpoint input expected in mg/m3; gas & PM concentrations in ug/m3.
interface BreakpointRow {
  bpLo: number;
  bpHi: number;
  iLo: number;
  iHi: number;
}

const CPCB_BREAKPOINTS: Record<"pm2_5" | "pm10" | "no2" | "so2" | "o3" | "coMg", BreakpointRow[]> =
  {
    pm2_5: [
      { bpLo: 0, bpHi: 30, iLo: 0, iHi: 50 },
      { bpLo: 30.01, bpHi: 60, iLo: 51, iHi: 100 },
      { bpLo: 60.01, bpHi: 90, iLo: 101, iHi: 200 },
      { bpLo: 90.01, bpHi: 120, iLo: 201, iHi: 300 },
      { bpLo: 120.01, bpHi: 250, iLo: 301, iHi: 400 },
      { bpLo: 250.01, bpHi: 500, iLo: 401, iHi: 500 },
    ],
    pm10: [
      { bpLo: 0, bpHi: 50, iLo: 0, iHi: 50 },
      { bpLo: 50.01, bpHi: 100, iLo: 51, iHi: 100 },
      { bpLo: 100.01, bpHi: 250, iLo: 101, iHi: 200 },
      { bpLo: 250.01, bpHi: 350, iLo: 201, iHi: 300 },
      { bpLo: 350.01, bpHi: 430, iLo: 301, iHi: 400 },
      { bpLo: 430.01, bpHi: 800, iLo: 401, iHi: 500 },
    ],
    no2: [
      { bpLo: 0, bpHi: 40, iLo: 0, iHi: 50 },
      { bpLo: 40.01, bpHi: 80, iLo: 51, iHi: 100 },
      { bpLo: 80.01, bpHi: 180, iLo: 101, iHi: 200 },
      { bpLo: 180.01, bpHi: 280, iLo: 201, iHi: 300 },
      { bpLo: 280.01, bpHi: 400, iLo: 301, iHi: 400 },
      { bpLo: 400.01, bpHi: 800, iLo: 401, iHi: 500 },
    ],
    o3: [
      { bpLo: 0, bpHi: 50, iLo: 0, iHi: 50 },
      { bpLo: 50.01, bpHi: 100, iLo: 51, iHi: 100 },
      { bpLo: 100.01, bpHi: 168, iLo: 101, iHi: 200 },
      { bpLo: 168.01, bpHi: 208, iLo: 201, iHi: 300 },
      { bpLo: 208.01, bpHi: 748, iLo: 301, iHi: 400 },
      { bpLo: 748.01, bpHi: 1200, iLo: 401, iHi: 500 },
    ],
    coMg: [
      { bpLo: 0, bpHi: 1.0, iLo: 0, iHi: 50 },
      { bpLo: 1.01, bpHi: 2.0, iLo: 51, iHi: 100 },
      { bpLo: 2.01, bpHi: 10.0, iLo: 101, iHi: 200 },
      { bpLo: 10.01, bpHi: 17.0, iLo: 201, iHi: 300 },
      { bpLo: 17.01, bpHi: 34.0, iLo: 301, iHi: 400 },
      { bpLo: 34.01, bpHi: 68.0, iLo: 401, iHi: 500 },
    ],
    so2: [
      { bpLo: 0, bpHi: 40, iLo: 0, iHi: 50 },
      { bpLo: 40.01, bpHi: 80, iLo: 51, iHi: 100 },
      { bpLo: 80.01, bpHi: 380, iLo: 101, iHi: 200 },
      { bpLo: 380.01, bpHi: 800, iLo: 201, iHi: 300 },
      { bpLo: 800.01, bpHi: 1600, iLo: 301, iHi: 400 },
      { bpLo: 1600.01, bpHi: 2400, iLo: 401, iHi: 500 },
    ],
  };

export function calculateCPCBSubIndex(
  pollutant: keyof typeof CPCB_BREAKPOINTS,
  concentration: number
): number {
  const val = Math.max(0, concentration);
  const rows = CPCB_BREAKPOINTS[pollutant];
  for (const row of rows) {
    if (val <= row.bpHi) {
      const sub = ((row.iHi - row.iLo) / (row.bpHi - row.bpLo)) * (val - row.bpLo) + row.iLo;
      return Math.max(0, Math.min(500, Math.round(sub)));
    }
  }
  return 500;
}

export interface CPCBComputationResult {
  aqi: number;
  band: CPCBBandDefinition;
  dominantPollutant: string;
  subIndices: Record<string, number>;
}

/**
 * Computes a trailing rolling mean over `windowHours` samples ending at `endIndex` (inclusive),
 * ignoring null/undefined/NaN entries (used for CPCB 8-hour O3 and CO averaging).
 */
export function computeRollingAverage(
  series: ReadonlyArray<number | null | undefined>,
  endIndex: number,
  windowHours = 8
): number | null {
  if (!Array.isArray(series) || series.length === 0 || endIndex < 0) return null;
  const clampedEnd = Math.min(series.length - 1, endIndex);
  const start = Math.max(0, clampedEnd - Math.max(1, windowHours) + 1);
  let sum = 0;
  let count = 0;
  for (let i = start; i <= clampedEnd; i++) {
    const val = series[i];
    if (typeof val === "number" && Number.isFinite(val)) {
      sum += val;
      count++;
    }
  }
  return count > 0 ? sum / count : null;
}

export interface CPCBSeriesInputs {
  pm2_5?: ReadonlyArray<number | null | undefined>;
  pm10?: ReadonlyArray<number | null | undefined>;
  no2?: ReadonlyArray<number | null | undefined>;
  so2?: ReadonlyArray<number | null | undefined>;
  o3?: ReadonlyArray<number | null | undefined>;
  coUgM3?: ReadonlyArray<number | null | undefined>;
}

/**
 * Computes India CPCB National AQI at index `idx` of an hourly series:
 * - O3 and CO use 8-hour trailing rolling averages per official CPCB NAQI methodology.
 * - PM2.5, PM10, NO2, and SO2 use the hourly concentration value reported for that slot.
 */
export function computeCPCBSeriesPointAqi(
  series: CPCBSeriesInputs,
  idx: number
): CPCBComputationResult & { o3_8hAvg: number | null; coUgM3_8hAvg: number | null } {
  const o3_8hAvg = series.o3 ? computeRollingAverage(series.o3, idx, 8) : null;
  const coUgM3_8hAvg = series.coUgM3 ? computeRollingAverage(series.coUgM3, idx, 8) : null;

  const result = computeCPCBNationalAqi({
    pm2_5: series.pm2_5?.[idx],
    pm10: series.pm10?.[idx],
    no2: series.no2?.[idx],
    so2: series.so2?.[idx],
    o3: o3_8hAvg,
    coUgM3: coUgM3_8hAvg,
  });

  return {
    ...result,
    o3_8hAvg,
    coUgM3_8hAvg,
  };
}

/**
 * Computes India CPCB National AQI as the maximum pollutant sub-index ("worst-pollutant rule").
 * Expects Open-Meteo pollutant units: PM/NO2/SO2/O3 in ug/m3, CO in ug/m3 (converted /1000 to mg/m3).
 */
export function computeCPCBNationalAqi(inputs: {
  pm2_5?: number | null;
  pm10?: number | null;
  no2?: number | null;
  so2?: number | null;
  coUgM3?: number | null;
  o3?: number | null;
}): CPCBComputationResult {
  const subIndices: Record<string, number> = {};
  const labelMap: Record<string, string> = {
    pm2_5: "PM2.5",
    pm10: "PM10",
    no2: "NO2",
    so2: "SO2",
    o3: "O3",
    coMg: "CO",
  };

  if (inputs.pm2_5 != null) subIndices.pm2_5 = calculateCPCBSubIndex("pm2_5", inputs.pm2_5);
  if (inputs.pm10 != null) subIndices.pm10 = calculateCPCBSubIndex("pm10", inputs.pm10);
  if (inputs.no2 != null) subIndices.no2 = calculateCPCBSubIndex("no2", inputs.no2);
  if (inputs.so2 != null) subIndices.so2 = calculateCPCBSubIndex("so2", inputs.so2);
  if (inputs.o3 != null) subIndices.o3 = calculateCPCBSubIndex("o3", inputs.o3);
  if (inputs.coUgM3 != null) subIndices.coMg = calculateCPCBSubIndex("coMg", inputs.coUgM3 / 1000);

  let maxVal = 0;
  let dominantKey = "pm2_5";
  Object.entries(subIndices).forEach(([k, v]) => {
    if (v >= maxVal) {
      maxVal = v;
      dominantKey = k;
    }
  });

  return {
    aqi: maxVal,
    band: getCPCBBand(maxVal),
    dominantPollutant: labelMap[dominantKey] || "PM2.5",
    subIndices,
  };
}
