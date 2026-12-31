import type {
  AreaType,
  BudgetLevel,
  HealthFlag,
  HomeVentilationLevel,
  MaskType,
  UserPreferences,
} from "@/types/environment";

export const TOTAL_ONBOARDING_STEPS = 4;

export const HEALTH_FLAG_OPTIONS: Array<{ id: HealthFlag; label: string }> = [
  { id: "asthma_copd", label: "Asthma / COPD" },
  { id: "heart_condition", label: "Heart condition" },
  { id: "pregnancy", label: "Pregnancy" },
  { id: "elderly", label: "Elderly (60+)" },
  { id: "young_child", label: "Young child (<12)" },
];

export const AGE_GROUP_OPTIONS = ["Infants & Kids (<12)", "Teens & Adults", "Seniors (60+)"];

export const AREA_TYPE_OPTIONS: Array<{ id: AreaType; label: string }> = [
  { id: "near main road", label: "Near Main Road" },
  { id: "residential", label: "Residential Colony / RWA" },
  { id: "near industry", label: "Near Industry / Construction" },
];

export const VENTILATION_OPTIONS: HomeVentilationLevel[] = [
  "Sealed / Low",
  "Moderate Windows",
  "Open Cross-Breeze",
];

export const COOKING_FUEL_OPTIONS: NonNullable<UserPreferences["cookingFuel"]>[] = [
  "LPG / Induction",
  "Solid Fuel / Wood",
  "Other",
];

export const BOOLEAN_PURIFIER_OPTIONS = [
  { val: true, label: "Yes" },
  { val: false, label: "No purifier" },
] as const;

export const BOOLEAN_WALK_OPTIONS = [
  { val: true, label: "Yes" },
  { val: false, label: "No" },
] as const;

export const MASK_OPTIONS: MaskType[] = [
  "None",
  "Cloth / Surgical",
  "N95 / FFP2",
  "N95 Kids + Adult",
];

export const COMMUTE_MODE_OPTIONS: Array<{
  value: NonNullable<UserPreferences["commuteType"]>;
  label: string;
}> = [
  { value: "Two-Wheeler", label: "Two-Wheeler (Scooter / Bike)" },
  { value: "Car / Cab", label: "Car / Cab" },
  { value: "Metro / Train", label: "Metro / Train" },
  { value: "Bus", label: "City Bus" },
  { value: "Walking / Cycling", label: "Walking / Cycling" },
  { value: "Remote Work", label: "Work from Home" },
];

export const BUDGET_OPTIONS: Array<{ id: BudgetLevel; label: string }> = [
  { id: "low", label: "Low / Zero-Cost" },
  { id: "medium", label: "Medium" },
  { id: "high", label: "High / Full HEPA" },
];

export const ONBOARDING_COPY = {
  subBadge: "Skippable • Saved locally",
  introDescription:
    "Used strictly to calculate safe outdoor windows, indoor purifier/DIY CADR sizing, and commute exposure impact.",
  medicalDisclaimer: "Environmental wellness guidance only — not medical advice.",
} as const;
