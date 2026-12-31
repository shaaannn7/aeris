import {
  CalendarCheck,
  Home,
  LayoutGrid,
  Leaf,
  MessageCircle,
  Sparkles,
  Sun,
  Users,
  Wind,
} from "lucide-react";
import type { ComponentType } from "react";
import type { FamilyStatus, HealthFlag } from "@/types/environment";
import type { getLocaleStrings } from "@/lib/i18n/strings";

export type ExpandableSheet = "city" | "family" | "more" | null;

export const HEALTH_FLAG_LABELS: Record<HealthFlag, string> = {
  asthma_copd: "Asthma / COPD",
  heart_condition: "Heart care",
  pregnancy: "Pregnancy",
  elderly: "Senior (60+)",
  young_child: "Child (<12)",
};

export const FAMILY_STATUS_OPTIONS: Array<{
  value: FamilyStatus;
  sublabel: string;
}> = [
  { value: "Everyone home", sublabel: "Keep windows shut, run the exhaust while cooking" },
  { value: "Kids at school", sublabel: "N95 for the school run, indoor play after" },
  { value: "Someone unwell", sublabel: "Rest indoors, purifier in their room" },
];

export interface MoreGridItem {
  key: keyof ReturnType<typeof getLocaleStrings>["nav"];
  href: string;
  icon: ComponentType<{ className?: string }>;
  hint: string;
}

export const MORE_GRID_ITEMS: MoreGridItem[] = [
  {
    key: "airQuality",
    href: "/dashboard/air-quality",
    icon: Wind,
    hint: "PM2.5, PM10 & toxins",
  },
  {
    key: "indoorCare",
    href: "/dashboard/indoor-air",
    icon: Home,
    hint: "CADR & window rules",
  },
  {
    key: "cleanHabits",
    href: "/dashboard/sustainable-living",
    icon: Leaf,
    hint: "Swaps & emission cuts",
  },
  {
    key: "impact",
    href: "/dashboard/impact",
    icon: Sparkles,
    hint: "Your avoided CO₂e",
  },
];

export const MORE_PATHS = new Set(MORE_GRID_ITEMS.map((item) => item.href));

export const MORE_TRIGGER_ICON = LayoutGrid;

export const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const MORPH_SPRING = {
  type: "spring" as const,
  stiffness: 410,
  damping: 33,
  mass: 0.85,
};

export const MOBILE_DOCK_COPY = {
  moreSectionsTitle: "More sections",
  moreAriaLabel: "More sections: Air Quality, Indoor Care, Clean Habits, Impact",
  aqiStandardHeading: "AQI Reporting Standard",
  switchCityHeading: "Switch city",
  searchAllLabel: "Search all",
  sensitiveFlagsLabel: "Sensitive flags",
  noFlagsLabel: "No sensitive respiratory flags set",
  homeSummaryLabel: "Home",
  todayStatusLabel: "Today's household status",
  editProfileLabel: "Edit family profile",
} as const;

export const PRIMARY_NAV_ICONS = {
  today: Sun,
  plan: CalendarCheck,
  coach: MessageCircle,
  society: Users,
} as const;
