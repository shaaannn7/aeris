export type AQIStandard = "CPCB" | "US" | "EU";

export const AQI_CATEGORIES = [
  "Good",
  "Satisfactory",
  "Moderate",
  "Poor",
  "Very Poor",
  "Severe",
  "Unhealthy for Sensitive Groups",
  "Unhealthy",
  "Very Unhealthy",
  "Hazardous",
] as const;

export type AQICategory = (typeof AQI_CATEGORIES)[number];

export type AreaType = "near main road" | "residential" | "near industry";
export type HealthFlag =
  "asthma_copd" | "heart_condition" | "pregnancy" | "elderly" | "young_child";
export type BudgetLevel = "low" | "medium" | "high";
export type HomeVentilationLevel = "Sealed / Low" | "Moderate Windows" | "Open Cross-Breeze";
export type MaskType = "None" | "Cloth / Surgical" | "N95 / FFP2" | "N95 Kids + Adult";
export type AppLanguage = "en" | "hi";
export type FamilyStatus = "Everyone home" | "Kids at school" | "Someone unwell";

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface LocationInfo {
  name: string;
  region?: string;
  country: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export interface PollutantMeasurement {
  value: number | null;
  unit: string;
  displayName: string;
}

export interface PollutantBreakdown {
  pm2_5: PollutantMeasurement;
  pm10: PollutantMeasurement;
  carbon_monoxide: PollutantMeasurement;
  nitrogen_dioxide: PollutantMeasurement;
  sulphur_dioxide: PollutantMeasurement;
  ozone: PollutantMeasurement;
  dust?: number | null;
  aerosol_optical_depth?: number | null;
  cpcb_aqi?: number | null;
  european_aqi?: number | null;
  us_aqi?: number | null;
}

export interface CurrentWeather {
  temperatureC: number;
  apparentTemperatureC?: number;
  relativeHumidity: number;
  surfacePressureHpa?: number;
  uvIndex?: number;
  precipitationMm: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  weatherCode: number;
  conditionDescription: string;
}

export interface HourlyForecastItem {
  time: string; // ISO string
  cpcbAqi?: number;
  usAqi: number;
  europeanAqi: number;
  pm2_5: number;
  pm10: number;
  o3?: number | null;
  o3_8h?: number | null;
  co?: number | null;
  co_8h?: number | null;
  no2?: number | null;
  so2?: number | null;
  dominantPollutant?: string;
  temperatureC: number;
  relativeHumidity: number;
  windSpeedKmh: number;
  weatherCode: number;
}

export interface EnvironmentalSnapshot {
  location: LocationInfo;
  observedAt: string;
  provider: "Open-Meteo" | "Demo/Fallback" | "Sample/Fallback";
  aqi: number;
  aqiStandard: AQIStandard;
  category: AQICategory;
  dominantPollutant: string;
  pollutants: PollutantBreakdown;
  weather: CurrentWeather;
  hourlyForecast: HourlyForecastItem[];
  dataFreshness: "Live" | "Cached" | "Simulated Demo";
  isDemo: boolean;
}

export interface OutdoorWindowRecommendation {
  activity: string;
  timeRange: string;
  suggestedWindow: string; // e.g., "01:00 PM - 03:00 PM"
  score: number; // 0 - 100 comparative suitability score
  forecastAqi: number;
  bestStartIndex?: number;
  bestEndIndex?: number;
  primaryConcern: string;
  reasoning: string;
  confidence: "High" | "Medium" | "Low";
  allWindowsPoor: boolean;
  hourlyFitness: Array<{
    time: string;
    score: number;
    aqi: number;
    category: AQICategory;
    isOptimal: boolean;
  }>;
}

export interface ImpactCalculationProof {
  formula: string;
  inputs: Array<{ label: string; value: string }>;
  explanation: string;
  sourceNote?: string;
}

export interface DailyPlanItem {
  id: string;
  period: "Morning" | "Afternoon" | "Evening" | "Night";
  section?: "routine" | "hacks" | "alternatives";
  activity: string;
  suggestedTiming: string;
  explanation: string;
  environmentalContext: string;
  directImpact?: string;
  exposureImpact?: string;
  emissionImpact?: string;
  calculationDetail?: ImpactCalculationProof;
  impactBadge?: string;
  difficulty: "Easy" | "Moderate" | "Challenging";
  estimatedCost: "Free" | "Low" | "Moderate";
  completed: boolean;
  saved: boolean;
}

export interface DailyPlan {
  id: string;
  date: string;
  city: string;
  generalSummary: string;
  items: DailyPlanItem[];
  generatedAt: string;
  isAiGenerated: boolean;
}

export interface IndoorRoomAssessment {
  roomType: "Bedroom" | "Living Room" | "Home Office" | "Kitchen" | "General";
  roomAreaSqMeters: number;
  ceilingHeightMeters: number;
  occupancyCount: number;
  ventilationType: "Natural (Windows)" | "Mechanical / AC" | "Mixed" | "Closed / Minimal";
  hasAirPurifier: boolean;
  cookingFuel: "LPG / Induction" | "Solid Fuel / Wood" | "Other";
  roadProximity: "Near busy arterial road" | "Residential street" | "Away from roads";
  indoorSmokeSources: boolean;
}

export interface IndoorGuidanceResult {
  roomVolumeM3: number;
  recommendedCADR: number; // m3/hour required for 4-5 air changes/hr
  optimalVentilationWindow: string;
  ventilationWarning: string;
  purifierPlacementTip: string;
  filterMaintenanceAdvice: string;
  recommendations: Array<{
    title: string;
    details: string;
    importance: "High" | "Medium" | "Informational";
  }>;
}

export interface IndoorHackItem {
  id: string;
  category: "Zero Cost" | "DIY & Sealing" | "Kitchen & Habits";
  title: string;
  costLabel: string;
  howTo: string;
  directImpact: string;
  smogPriority: boolean;
}

export interface WinterSmogAssessment {
  severity:
    "Clear Dispersion" | "Mild Evening Haze" | "Elevated Urban Smog" | "Severe Smog Inversion";
  isWinterSmogAlert: boolean;
  thermalExplanation: string;
  familyAdvisory: string;
  communityActionTip: string;
  directChoiceImpact: string;
  bestOutdoorWindow: string;
  shareableBulletin: string;
}

export interface SustainableActionItem {
  id: string;
  category: "Transportation" | "Energy" | "Household";
  title: string;
  description: string;
  baseline: string;
  alternative: string;
  emissionFactorKgCO2e: number; // per unit
  quantityUnit: string;
  defaultQuantity: number;
  estimatedSavingsKgCO2e: number;
  difficulty: "Easy" | "Medium" | "High";
  timeRequirement: string;
  assumptions: string;
  directAirImpact?: string;
  familyBenefit?: string;
  winterSmogRelevant?: boolean;
  tailoredForCommutes?: UserPreferences["commuteType"][];
  tailoredForFocus?: HouseholdFocus[];
}

export interface CompletedImpactAction {
  id: string;
  actionId: string;
  title: string;
  category: "Transportation" | "Energy" | "Household";
  quantity: number;
  unit: string;
  savedKgCO2e: number;
  completedAt: string;
}

export type HouseholdFocus =
  | "Family with Children"
  | "Seniors & Respiratory Care"
  | "Neighborhood / Community Hub"
  | "General Household";

export interface UserPreferences {
  name: string;
  city: string;
  latitude: number;
  longitude: number;
  areaType?: AreaType;
  lifestyle: "Sedentary" | "Moderate" | "Highly Active" | "Outdoor Athlete";
  householdSize: number;
  householdFocus?: HouseholdFocus;
  ageGroups?: string[];
  healthFlags?: HealthFlag[];
  ventilationLevel?: HomeVentilationLevel;
  cookingFuel?: "LPG / Induction" | "Solid Fuel / Wood" | "Other";
  hasPurifier?: boolean;
  purifierRoomSizeSqm?: number;
  masksOwned?: MaskType;
  commuteType:
    "Metro / Train" | "Bus" | "Two-Wheeler" | "Car / Cab" | "Walking / Cycling" | "Remote Work";
  commuteDistanceKm?: number;
  morningWalkHabit?: boolean;
  morningWalkTime?: string;
  schoolRunTime?: string;
  budgetLevel?: BudgetLevel;
  language?: AppLanguage;
  familyStatus?: FamilyStatus;
  societyCode?: string;
  outdoorPreferences: string[];
  environmentalPriorities: string[];
  preferredAQIStandard: AQIStandard;
  isDemoUser: boolean;
}

export interface CommunityReport {
  id: string;
  societyCode: string;
  reporterName: string;
  category:
    "Garbage Burning" | "Leaf Burning" | "Construction Dust" | "Diesel / Generator Plume" | "Other";
  areaLabel: string;
  description: string;
  latOffset: number;
  lonOffset: number;
  reportedAt: string;
  flaggedAbuseCount: number;
  status: "Active" | "Resolved" | "Under Review";
}

export interface SocietyGroup {
  code: string;
  name: string;
  city: string;
  memberCount: number;
  alertThresholdAqi: number;
  collectiveKgCO2eSaved: number;
  recentSharedActions: number;
}
