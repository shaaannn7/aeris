import { AQI_CATEGORIES, AQICategory, AQIStandard } from "@/types/environment";
import {
  CPCB_AQI_BANDS,
  computeBandSpectrumPercent,
  getCPCBBand,
  getCPCBSpectrumPercent,
  toCpcbEquivalentAqi,
} from "./cpcb-aqi";

export interface ScaleBandItem {
  id: string;
  label: string;
  shortLabel: string;
  rangeLabel: string;
  min: number;
  max: number;
  colorHex: string;
}

export interface AQIStandardConfig {
  standard: AQIStandard;
  displayName: string;
  shortName: string;
  maxScale: number;
  bands: ScaleBandItem[];
}

export const US_SCALE_BANDS: ScaleBandItem[] = [
  {
    id: "US_GOOD",
    label: "Good",
    shortLabel: "Good",
    rangeLabel: "0–50",
    min: 0,
    max: 50,
    colorHex: "#6EE7B7",
  },
  {
    id: "US_MOD",
    label: "Moderate",
    shortLabel: "Moderate",
    rangeLabel: "51–100",
    min: 51,
    max: 100,
    colorHex: "#F5C26B",
  },
  {
    id: "US_USG",
    label: "Unhealthy for Sensitive Groups",
    shortLabel: "Sensitive",
    rangeLabel: "101–150",
    min: 101,
    max: 150,
    colorHex: "#F49D60",
  },
  {
    id: "US_UNH",
    label: "Unhealthy",
    shortLabel: "Unhealthy",
    rangeLabel: "151–200",
    min: 151,
    max: 200,
    colorHex: "#F08080",
  },
  {
    id: "US_VUNH",
    label: "Very Unhealthy",
    shortLabel: "Very Unh.",
    rangeLabel: "201–300",
    min: 201,
    max: 300,
    colorHex: "#C084FC",
  },
  {
    id: "US_HAZ",
    label: "Hazardous",
    shortLabel: "Hazardous",
    rangeLabel: "301–500",
    min: 301,
    max: 500,
    colorHex: "#FB7185",
  },
];

export const EU_SCALE_BANDS: ScaleBandItem[] = [
  {
    id: "EU_GOOD",
    label: "Good",
    shortLabel: "Good",
    rangeLabel: "0–20",
    min: 0,
    max: 20,
    colorHex: "#6EE7B7",
  },
  {
    id: "EU_FAIR",
    label: "Moderate",
    shortLabel: "Fair",
    rangeLabel: "21–40",
    min: 21,
    max: 40,
    colorHex: "#F5C26B",
  },
  {
    id: "EU_MOD",
    label: "Unhealthy for Sensitive Groups",
    shortLabel: "Moderate",
    rangeLabel: "41–60",
    min: 41,
    max: 60,
    colorHex: "#F49D60",
  },
  {
    id: "EU_POOR",
    label: "Unhealthy",
    shortLabel: "Poor",
    rangeLabel: "61–80",
    min: 61,
    max: 80,
    colorHex: "#F08080",
  },
  {
    id: "EU_VPOOR",
    label: "Very Unhealthy",
    shortLabel: "Very Poor",
    rangeLabel: "81–100",
    min: 81,
    max: 100,
    colorHex: "#C084FC",
  },
  {
    id: "EU_EXT",
    label: "Hazardous",
    shortLabel: "Ext. Poor",
    rangeLabel: "101+",
    min: 101,
    max: 150,
    colorHex: "#FB7185",
  },
];

export function getAQIStandardConfig(standard: AQIStandard = "CPCB"): AQIStandardConfig {
  if (standard === "US") {
    return {
      standard: "US",
      displayName: "US AQI",
      shortName: "US AQI",
      maxScale: 500,
      bands: US_SCALE_BANDS,
    };
  }
  if (standard === "EU") {
    return {
      standard: "EU",
      displayName: "European AQI",
      shortName: "EU AQI",
      maxScale: 120,
      bands: EU_SCALE_BANDS,
    };
  }
  return {
    standard: "CPCB",
    displayName: "Indian AQI (CPCB)",
    shortName: "CPCB AQI",
    maxScale: 500,
    bands: CPCB_AQI_BANDS.map((b) => ({
      id: b.id,
      label: b.label,
      shortLabel: b.shortLabel,
      rangeLabel: b.rangeLabel,
      min: b.min,
      max: b.max,
      colorHex: b.colorHex,
    })),
  };
}

export function getStandardSpectrumPercent(aqi: number, standard: AQIStandard = "CPCB"): number {
  if (standard === "CPCB") {
    return getCPCBSpectrumPercent(aqi);
  }
  return computeBandSpectrumPercent(aqi, getAQIStandardConfig(standard).bands);
}

export interface AQICategoryDetail {
  category: AQICategory;
  label: string;
  colorHex: string;
  bgHex: string;
  description: string;
  healthGuidance: string;
  outdoorGuidance: string;
  ventilateGuidance: string;
}

export const US_AQI_CATEGORIES: Record<string, AQICategoryDetail> = {
  GOOD: {
    category: "Good",
    label: "Good (0–50)",
    colorHex: "#6EE7B7",
    bgHex: "rgba(110, 231, 183, 0.14)",
    description: "Minimal health impact; air quality feels crisp and clean.",
    healthGuidance: "Air quality is clean for all individuals and sensitive members.",
    outdoorGuidance: "Great time for any outdoor activities and aerobic exercise.",
    ventilateGuidance: "Ventilate: open windows for cross-breeze ~15 min",
  },
  MODERATE: {
    category: "Moderate",
    label: "Moderate (51–100)",
    colorHex: "#F5C26B",
    bgHex: "rgba(245, 194, 107, 0.15)",
    description:
      "Acceptable air quality with minor discomfort possible for unusually sensitive groups.",
    healthGuidance:
      "Unusually sensitive people should consider reducing prolonged outdoor exertion.",
    outdoorGuidance: "Suitable for most people; monitor kids and elders near heavy traffic.",
    ventilateGuidance: "Ventilate: open windows for cross-breeze ~15 min",
  },
  UNHEALTHY_SENSITIVE: {
    category: "Unhealthy for Sensitive Groups",
    label: "Unhealthy for Sensitive Groups (101–150)",
    colorHex: "#F49D60",
    bgHex: "rgba(244, 157, 96, 0.16)",
    description: "Members of sensitive groups may experience breathing discomfort.",
    healthGuidance:
      "Children, elderly, pregnant women, and asthma/heart patients should limit outdoor exertion.",
    outdoorGuidance: "Move strenuous workouts indoors or shift walks to the midday best window.",
    ventilateGuidance: "Brief airing only in the best window; keep sensitive members inside",
  },
  UNHEALTHY: {
    category: "Unhealthy",
    label: "Unhealthy (151–200)",
    colorHex: "#F08080",
    bgHex: "rgba(240, 128, 128, 0.16)",
    description:
      "Everyone may begin to experience irritation; sensitive groups should remain inside.",
    healthGuidance:
      "Sensitive members avoid outdoor exertion; wear a well-fitted N95/FFP2 respirator outdoors.",
    outdoorGuidance: "Move workouts indoors and consolidate essential travel.",
    ventilateGuidance: "Brief airing only in the best window; keep sensitive members inside",
  },
  VERY_UNHEALTHY: {
    category: "Very Unhealthy",
    label: "Very Unhealthy (201–300)",
    colorHex: "#F08080",
    bgHex: "rgba(240, 128, 128, 0.18)",
    description: "Significant respiratory alert for families across the city.",
    healthGuidance: "Avoid prolonged outdoor exposure. Kids and elders remain inside.",
    outdoorGuidance: "Avoid all outdoor athletics; reschedule non-essential trips.",
    ventilateGuidance: "Keep windows closed, run purifier, seal gaps. Do not ventilate.",
  },
  HAZARDOUS: {
    category: "Hazardous",
    label: "Hazardous (301+)",
    colorHex: "#FB7185",
    bgHex: "rgba(251, 113, 133, 0.2)",
    description: "Emergency winter smog conditions: serious risk across all age groups.",
    healthGuidance: "Remain indoors with filtration; keep emergency medication within reach.",
    outdoorGuidance: "Remain indoors. Fitted N95 mask mandatory if stepping outside.",
    ventilateGuidance: "Keep windows closed, run purifier, seal gaps. Do not ventilate.",
  },
};

export function getUSAQICategory(aqi: number): AQICategoryDetail {
  if (aqi <= 50) return US_AQI_CATEGORIES.GOOD;
  if (aqi <= 100) return US_AQI_CATEGORIES.MODERATE;
  if (aqi <= 150) return US_AQI_CATEGORIES.UNHEALTHY_SENSITIVE;
  if (aqi <= 200) return US_AQI_CATEGORIES.UNHEALTHY;
  if (aqi <= 300) return US_AQI_CATEGORIES.VERY_UNHEALTHY;
  return US_AQI_CATEGORIES.HAZARDOUS;
}

export function getEuropeanAQICategory(euAqi: number): AQICategoryDetail {
  if (euAqi <= 20) return US_AQI_CATEGORIES.GOOD;
  if (euAqi <= 40) return US_AQI_CATEGORIES.MODERATE;
  if (euAqi <= 60) return US_AQI_CATEGORIES.UNHEALTHY_SENSITIVE;
  if (euAqi <= 80) return US_AQI_CATEGORIES.UNHEALTHY;
  if (euAqi <= 100) return US_AQI_CATEGORIES.VERY_UNHEALTHY;
  return US_AQI_CATEGORIES.HAZARDOUS;
}

export function getCPCBAQICategory(cpcbAqi: number): AQICategoryDetail {
  const band = getCPCBBand(cpcbAqi);
  let ventilateGuidance = "Ventilate: open windows for cross-breeze ~15 min";
  let outdoorGuidance = "Comfortable for morning walks, cycling, and school play.";

  if (cpcbAqi > 200) {
    ventilateGuidance = "Keep windows closed, run purifier, seal gaps. Do not ventilate.";
    outdoorGuidance = "Move workouts inside; N95/FFP2 masks recommended for essential travel.";
  } else if (cpcbAqi > 100) {
    ventilateGuidance = "Brief airing only in the best window; keep sensitive members inside";
    outdoorGuidance = "Shift walks and outdoor errands to the cleanest midday window.";
  }

  return {
    category: band.label,
    label: `${band.label} (${band.rangeLabel})`,
    colorHex: band.colorHex,
    bgHex: band.bgHex,
    description: band.healthMessage,
    healthGuidance: band.sensitiveMessage,
    outdoorGuidance,
    ventilateGuidance,
  };
}

export function getAQIDetail(aqi: number, standard: AQIStandard = "CPCB"): AQICategoryDetail {
  if (standard === "US") return getUSAQICategory(aqi);
  if (standard === "EU") return getEuropeanAQICategory(aqi);
  return getCPCBAQICategory(aqi);
}

export function getWeatherConditionDescription(
  code: number,
  pm25UgM3?: number | null,
  aqi?: number | null,
  standard: AQIStandard = "CPCB"
): string {
  // Never report clear skies when particulates or CPCB-equivalent AQI (> 100) cause haze/smog
  if (pm25UgM3 !== undefined && pm25UgM3 !== null && pm25UgM3 >= 120) {
    return "Smog";
  }
  const cpcbEquiv = aqi !== undefined && aqi !== null ? toCpcbEquivalentAqi(aqi, standard) : null;
  if (
    (pm25UgM3 !== undefined && pm25UgM3 !== null && pm25UgM3 > 60) ||
    (cpcbEquiv !== null && cpcbEquiv > 100 && (code === 0 || code === 1))
  ) {
    return "Haze";
  }

  // WMO Weather interpretation codes
  switch (code) {
    case 0:
      return "Clear sky";
    case 1:
      return "Mainly clear";
    case 2:
      return "Partly cloudy";
    case 3:
      return "Overcast";
    case 45:
    case 48:
      return "Foggy / Hazy";
    case 51:
    case 53:
    case 55:
      return "Light drizzle";
    case 61:
    case 63:
    case 65:
      return "Rain showers";
    case 71:
    case 73:
    case 75:
      return "Snowfall";
    case 80:
    case 81:
    case 82:
      return "Rain showers";
    case 95:
    case 96:
    case 99:
      return "Thunderstorm";
    default:
      return "Atmospheric conditions variable";
  }
}

const CATEGORIES_BY_LENGTH = [...AQI_CATEGORIES].sort((a, b) => b.length - a.length);

/** Maps raw display category labels (including appended numeric ranges) back to canonical AQICategory. */
export function normalizeAQICategory(
  raw: string | undefined,
  fallback: AQICategory = "Very Poor"
): AQICategory {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  const matched = CATEGORIES_BY_LENGTH.find(
    (category) => trimmed === category || trimmed.startsWith(`${category} (`)
  );
  return matched ?? fallback;
}
