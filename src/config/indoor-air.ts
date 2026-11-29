import type { IndoorHackItem, IndoorRoomAssessment } from "@/types/environment";

export const INDOOR_ROOM_TYPES: IndoorRoomAssessment["roomType"][] = [
  "Bedroom",
  "Living Room",
  "Home Office",
  "Kitchen",
  "General",
];

export const ROAD_PROXIMITY_OPTIONS: Array<{
  value: IndoorRoomAssessment["roadProximity"];
  label: string;
}> = [
  { value: "Away from roads", label: "Quiet park" },
  { value: "Residential street", label: "Calm street" },
  { value: "Near busy arterial road", label: "Main road" },
];

export const INDOOR_COOKING_FUEL_OPTIONS: Array<{
  value: IndoorRoomAssessment["cookingFuel"];
  label: string;
}> = [
  { value: "LPG / Induction", label: "Gas / Induction" },
  { value: "Solid Fuel / Wood", label: "Solid Fuel" },
  { value: "Other", label: "Other" },
];

export const HACK_FILTER_CATEGORIES: Array<"All" | IndoorHackItem["category"]> = [
  "All",
  "Zero Cost",
  "DIY & Sealing",
  "Kitchen & Habits",
];

export const INDOOR_AIR_COPY = {
  sectionKicker: "Home Sanctuary",
  formTitle: "About Your Room",
  formSubtitle: "Adjust values to see live sizing",
  hacksKicker: "No Purifier Required • Community-Tested",
  recommendationsHeading: "Practical Room Recommendations",
  filterCareTitle: "Filter & Placement Care",
} as const;

export function createDefaultIndoorAssessment(householdSize?: number): IndoorRoomAssessment {
  return {
    roomType: "Bedroom",
    roomAreaSqMeters: 20,
    ceilingHeightMeters: 2.9,
    occupancyCount: householdSize || 2,
    ventilationType: "Natural (Windows)",
    hasAirPurifier: false,
    cookingFuel: "LPG / Induction",
    roadProximity: "Residential street",
    indoorSmokeSources: false,
  };
}
