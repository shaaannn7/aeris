import type { CommunityReport, SocietyGroup } from "@/types/environment";

export interface CommunityReportItem extends CommunityReport {
  photoDataUrl?: string;
  isSample?: boolean;
}

export interface SocietyLoggedAction {
  id: string;
  societyCode: string;
  title: string;
  co2eKg: number;
  loggedAt: string;
  isSample?: boolean;
}

export interface SocietyGroupExtended extends SocietyGroup {
  isSample?: boolean;
  verifiedKgCO2eSaved?: number;
  sampleKgCO2eSaved?: number;
}

export const DEFAULT_PRESET_CODES = [
  "DELHI-VASANT-RWA",
  "JAIPUR-MALVIYA-RWA",
  "MUMBAI-BANDRA-RWA",
  "BLR-INDIRA-RWA",
];

export const QUICK_SOCIETY_ACTIONS: Array<{
  buttonLabel: string;
  actionTitle: string;
  co2eKg: number;
}> = [
  {
    buttonLabel: "+1.74 kg · Metro commute",
    actionTitle: "Metro/bus over solo drive",
    co2eKg: 1.74,
  },
  {
    buttonLabel: "+2.90 kg · Zero leaf fire",
    actionTitle: "Composted 2 kg dry leaves",
    co2eKg: 2.9,
  },
];

export const BURN_CATEGORY_OPTIONS: CommunityReport["category"][] = [
  "Leaf Burning",
  "Garbage Burning",
  "Other",
];

export const MAX_BURN_PHOTO_BYTES = 300_000;

export const COMMUNITY_COPY = {
  emptyHeading: "Join or create your society",
  emptySubheading:
    "Enter your housing society or ward code to start an empty ledger at 0.0 kg CO₂e, or preview a city sample directory below.",
  sampleDirPrefix: "Or preview a sample directory:",
  mapTitle: "Neighbourhood Smoke & Burning Map",
  mapSubtitle: "Tap inside the society grid to position a pin, or inspect flagged incidents below.",
  reportFormTitle: "Report Garbage / Leaf Burning",
  reportFormSubtitle: "Protected by cooldown moderation & community abuse reporting.",
} as const;
