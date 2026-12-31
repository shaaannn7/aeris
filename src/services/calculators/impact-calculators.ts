import { ImpactCalculationProof, UserPreferences } from "@/types/environment";

export interface EmissionFactorEntry {
  co2eKgPerUnit: number | null;
  pm25GramsPerUnit: number | null;
  unitLabel: string;
  source: string;
}

/**
 * Single authoritative configuration for Indian urban transport & household emission factors.
 * Every numeric value cites a published benchmark. Where a pollutant factor lacks a reliable
 * source for a scenario, it is kept null so the UI omits it rather than guessing.
 */
export const EMISSION_FACTORS: Record<string, EmissionFactorEntry> = {
  carToMetroPerKm: {
    co2eKgPerUnit: 0.145, // Petrol hatch/sedan (~0.192 kg/km) minus urban metro/rail (~0.047 kg/km). Source: WRI India GHG Program Road & Rail Transport Factors.
    pm25GramsPerUnit: 0.018, // Tailpipe + non-exhaust urban petrol car PM2.5 delta vs rail. Source: TERI / ARAI Urban Transport Emission Inventory.
    unitLabel: "km shifted from petrol car to metro/rail",
    source: "WRI India GHG Program & TERI/ARAI",
  },
  twoWheelerToTransitPerKm: {
    co2eKgPerUnit: 0.038, // Indian petrol 2-wheeler (~0.062 kg/km) minus public transit/bus (~0.024 kg/km). Source: ICCT India & WRI India.
    pm25GramsPerUnit: 0.015, // Urban 2-wheeler exhaust PM2.5 relative to shared metro/electric transit. Source: ARAI / CPCB Source Apportionment.
    unitLabel: "km shifted from two-wheeler to transit",
    source: "ICCT India & ARAI/CPCB",
  },
  carpoolPassengerPerKm: {
    co2eKgPerUnit: 0.096, // 2-person carpool halves ~0.192 kg CO2e/km single-occupant petrol car emissions. Source: WRI India GHG Program.
    pm25GramsPerUnit: 0.009, // Half the vehicle-km per commuter for urban petrol passenger car. Source: TERI/ARAI.
    unitLabel: "km shared carpool ride",
    source: "WRI India GHG Program & TERI",
  },
  combineErrandsCarPerKm: {
    co2eKgPerUnit: 0.192, // Cold-start + short petrol car trip eliminated. Source: WRI India GHG Program.
    pm25GramsPerUnit: 0.02, // Avoided petrol car cold-start & urban brake/tyre PM2.5. Source: ARAI / CPCB.
    unitLabel: "km combined trip",
    source: "WRI India GHG Program & ARAI",
  },
  combineErrandsTwoWheelerPerKm: {
    co2eKgPerUnit: 0.062, // Eliminated short two-wheeler errand trip. Source: ICCT India Two-Wheeler Lifecycle Benchmark.
    pm25GramsPerUnit: 0.016, // Avoided short two-wheeler exhaust PM2.5. Source: ARAI/CPCB.
    unitLabel: "km combined trip",
    source: "ICCT India & ARAI/CPCB",
  },
  avoidOpenWasteBurningPerKg: {
    co2eKgPerUnit: 1.45, // Open residential mixed garden/leaf waste combustion factor. Source: IPCC 2006 Vol. 5 Waste Guidelines (Ch. 5).
    pm25GramsPerUnit: 8.5, // Uncontrolled dry leaf & backyard waste smoke PM2.5 factor. Source: USEPA AP-42 / Akagi et al. Biomass Burning.
    unitLabel: "kg waste unburned",
    source: "IPCC Vol. 5 & USEPA AP-42",
  },
  cleanCookingSwitchPerDay: {
    co2eKgPerUnit: 1.1, // Daily household displacement of solid biomass cookstove with LPG/induction. Source: CEEW Clean Cooking Assessment.
    pm25GramsPerUnit: 12.0, // Indoor/neighbourhood solid biomass PM2.5 exposure reduction per household-day. Source: WHO Household Air Pollution Guidelines.
    unitLabel: "household-day",
    source: "CEEW India & WHO HAP Benchmark",
  },
};

export type ExposureActivityType = "rest" | "school_commute" | "walk" | "run";

/**
 * Breathing rate multipliers relative to quiet seated rest (~0.45 m³/hr adult average),
 * derived from USEPA Exposure Factors Handbook Chapter 6 (Inhalation Rates).
 */
export const ACTIVITY_BREATHING_MULTIPLIERS: Record<
  ExposureActivityType,
  { multiplier: number; rateM3PerHour: number; label: string }
> = {
  rest: { multiplier: 1.0, rateM3PerHour: 0.45, label: "Quiet indoor/outdoor rest (1.0x)" },
  school_commute: { multiplier: 1.6, rateM3PerHour: 0.72, label: "Light walk / school run (1.6x)" },
  walk: { multiplier: 2.2, rateM3PerHour: 0.99, label: "Brisk outdoor walk (2.2x)" },
  run: { multiplier: 4.8, rateM3PerHour: 2.16, label: "Vigorous run / sports (4.8x)" },
};

export interface ExposureComparisonResult {
  reductionPercent: number;
  avoidedUgPm25: number;
  summaryText: string;
  proof: ImpactCalculationProof;
}

export function calculateExposureComparison(params: {
  peakPm25UgM3: number;
  optimalPm25UgM3: number;
  durationMinutes: number;
  activity: ExposureActivityType;
  peakTimeLabel: string;
  optimalTimeLabel: string;
}): ExposureComparisonResult {
  const peak = Math.max(0, params.peakPm25UgM3);
  const optimal = Math.max(0, params.optimalPm25UgM3);
  const hours = Math.max(0.25, params.durationMinutes / 60);
  const act =
    ACTIVITY_BREATHING_MULTIPLIERS[params.activity] || ACTIVITY_BREATHING_MULTIPLIERS.walk;

  const peakInhaledUg = Math.round(peak * hours * act.rateM3PerHour * 10) / 10;
  const optInhaledUg = Math.round(optimal * hours * act.rateM3PerHour * 10) / 10;
  const avoidedUgPm25 = Math.max(0, Math.round((peakInhaledUg - optInhaledUg) * 10) / 10);

  const reductionPercent =
    peak > 0 && optimal < peak
      ? Math.max(1, Math.min(95, Math.round(((peak - optimal) / peak) * 100)))
      : 0;

  const summaryText =
    reductionPercent > 0
      ? `Shifting ${params.durationMinutes} min to ${params.optimalTimeLabel} instead of ${params.peakTimeLabel} → ~${reductionPercent}% less PM2.5 inhaled (~${avoidedUgPm25} µg avoided).`
      : `PM2.5 stays nearly flat across hours (${Math.round(optimal)} vs ${Math.round(peak)} µg/m³) — shorten outdoor duration today.`;

  return {
    reductionPercent,
    avoidedUgPm25,
    summaryText,
    proof: {
      formula: "Inhaled PM2.5 (µg) = Avg PM2.5 (µg/m³) × Duration (hr) × Breathing rate (m³/hr)",
      inputs: [
        { label: params.peakTimeLabel, value: `${peak.toFixed(0)} µg/m³ PM2.5` },
        { label: params.optimalTimeLabel, value: `${optimal.toFixed(0)} µg/m³ PM2.5` },
        {
          label: "Activity & ventilation",
          value: `${act.label} · ${act.rateM3PerHour.toFixed(2)} m³/hr × ${params.durationMinutes} min`,
        },
        { label: "Estimated lung load", value: `${optInhaledUg} µg vs ${peakInhaledUg} µg` },
      ],
      explanation: summaryText,
      sourceNote: "USEPA Exposure Factors Handbook inhalation rates + Hourly PM2.5 forecast",
    },
  };
}

export interface EmissionSavingsResult {
  co2SavedKgPerDay: number;
  pm25AvoidedGramsPerDay: number | null;
  summaryText: string;
  proof: ImpactCalculationProof;
}

export function calculateCommuteSavings(params: {
  currentMode: UserPreferences["commuteType"] | string;
  roundTripKm: number;
}): EmissionSavingsResult {
  const km = Math.max(1, Math.min(120, Math.round(params.roundTripKm)));

  if (params.currentMode === "Car / Cab") {
    const factor = EMISSION_FACTORS.carToMetroPerKm;
    const co2 = Math.round((factor.co2eKgPerUnit ?? 0) * km * 100) / 100;
    const pm =
      factor.pm25GramsPerUnit !== null
        ? Math.round(factor.pm25GramsPerUnit * km * 100) / 100
        : null;
    const pmSegment = pm !== null ? ` and ~${pm} g exhaust PM2.5` : "";
    const summaryText = `Taking Metro/bus or carpooling instead of a solo car for ${km} km avoids ~${co2} kg CO2${pmSegment}/day.`;
    return {
      co2SavedKgPerDay: co2,
      pm25AvoidedGramsPerDay: pm,
      summaryText,
      proof: {
        formula: "Daily savings = Distance (km) × (Petrol car factor − Urban transit factor)",
        inputs: [
          { label: "Commute distance", value: `${km} km/day` },
          { label: "CO₂e factor delta", value: `${factor.co2eKgPerUnit} kg CO₂e/km` },
          ...(factor.pm25GramsPerUnit !== null
            ? [{ label: "Exhaust PM2.5 delta", value: `${factor.pm25GramsPerUnit} g/km` }]
            : []),
        ],
        explanation: summaryText,
        sourceNote: factor.source,
      },
    };
  }

  if (params.currentMode === "Two-Wheeler") {
    const factor = EMISSION_FACTORS.twoWheelerToTransitPerKm;
    const co2 = Math.round((factor.co2eKgPerUnit ?? 0) * km * 100) / 100;
    const pm =
      factor.pm25GramsPerUnit !== null
        ? Math.round(factor.pm25GramsPerUnit * km * 100) / 100
        : null;
    const pmSegment = pm !== null ? ` and ~${pm} g tailpipe PM2.5` : "";
    const summaryText = `Taking Metro/bus instead of a scooter for ${km} km avoids ~${co2} kg CO2${pmSegment}/day.`;
    return {
      co2SavedKgPerDay: co2,
      pm25AvoidedGramsPerDay: pm,
      summaryText,
      proof: {
        formula: "Daily savings = Distance (km) × (Two-wheeler factor − Shared transit factor)",
        inputs: [
          { label: "Commute distance", value: `${km} km/day` },
          { label: "CO₂e factor delta", value: `${factor.co2eKgPerUnit} kg CO₂e/km` },
          ...(factor.pm25GramsPerUnit !== null
            ? [{ label: "Tailpipe PM2.5 delta", value: `${factor.pm25GramsPerUnit} g/km` }]
            : []),
        ],
        explanation: summaryText,
        sourceNote: factor.source,
      },
    };
  }

  // Already low-emission commute (Metro/Bus/Walking/Remote): calculate combined-errands benefit
  const errandKm = Math.max(4, Math.round(km * 0.4));
  const factor = EMISSION_FACTORS.combineErrandsTwoWheelerPerKm;
  const co2 = Math.round((factor.co2eKgPerUnit ?? 0) * errandKm * 100) / 100;
  const pm =
    factor.pm25GramsPerUnit !== null
      ? Math.round(factor.pm25GramsPerUnit * errandKm * 100) / 100
      : null;
  const pmSegment = pm !== null ? ` and ~${pm} g PM2.5` : "";
  const summaryText = `Bundling weekly errands into 1 trip (${errandKm} km avoided) saves ~${co2} kg CO2${pmSegment} while keeping your clean commute.`;

  return {
    co2SavedKgPerDay: co2,
    pm25AvoidedGramsPerDay: pm,
    summaryText,
    proof: {
      formula: "Errand savings = Avoided short cold-start km × Local trip factor",
      inputs: [
        { label: "Current mode", value: `${params.currentMode}` },
        { label: "Avoided extra errand km", value: `${errandKm} km` },
        { label: "CO₂e factor", value: `${factor.co2eKgPerUnit} kg CO₂e/km` },
      ],
      explanation: summaryText,
      sourceNote: factor.source,
    },
  };
}

export interface PurifierSizingResult {
  roomSizeSqm: number;
  roomSizeSqFt: number;
  volumeM3: number;
  recommendedCadrM3h: number;
  lowBudgetOption: string;
  proof: ImpactCalculationProof;
}

export function calculatePurifierSizing(
  roomSizeSqm: number,
  ceilingHeightM = 2.75
): PurifierSizingResult {
  const safeSqm = Math.max(6, Math.min(120, Math.round(roomSizeSqm)));
  const volumeM3 = Math.round(safeSqm * ceilingHeightM * 10) / 10;
  // 5 air changes per hour (AHAM severe-smog bedroom target)
  const recommendedCadrM3h = Math.ceil((volumeM3 * 5) / 10) * 10;
  const roomSizeSqFt = Math.round(safeSqm * 10.764);

  return {
    roomSizeSqm: safeSqm,
    roomSizeSqFt,
    volumeM3,
    recommendedCadrM3h,
    lowBudgetOption:
      "Tight budget? Tape a true HEPA / MERV-13 filter tightly to a ₹1,200–₹2,000 box/exhaust fan (~320–400 m³/h CADR) and keep bedroom doors closed.",
    proof: {
      formula: "Target CADR (m³/h) = Room Area (m²) × Ceiling Height (2.75 m) × 5 air changes/hr",
      inputs: [
        { label: "Room size", value: `${safeSqm} m² (~${roomSizeSqFt} sq ft)` },
        { label: "Room air volume", value: `${volumeM3} m³` },
        { label: "Target turnover", value: "5× per hour (once every 12 minutes)" },
      ],
      explanation: `For a ${safeSqm} m² (${roomSizeSqFt} sq ft) sealed room, target >=${recommendedCadrM3h} m³/h Clean Air Delivery Rate.`,
      sourceNote: "AHAM AC-1 / WHO Indoor PM2.5 Filtration Turnover Standard",
    },
  };
}

export const NO_HOUSEPLANT_PURIFIER_NOTE =
  "Note on indoor plants: Research (Cummings & Waring, Drexel University) shows potted houseplants remove well under 2% of indoor PM2.5 in real rooms—you would need hundreds of plants per square meter to rival a single HEPA filter. Keep plants for wellbeing, not smog filtration.";
