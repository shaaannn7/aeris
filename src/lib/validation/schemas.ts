import { z } from "zod";

export const CoordinatesSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export const GeocodeQuerySchema = z.object({
  name: z.string().min(1).max(100),
  count: z.coerce.number().min(1).max(10).optional().default(5),
});

export const EnvironmentQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  standard: z.enum(["CPCB", "US", "EU"]).optional().default("CPCB"),
  cityName: z.string().optional(),
});

export const PlanGenerateRequestSchema = z.object({
  city: z.string().min(1),
  lat: z.number(),
  lon: z.number(),
  lifestyle: z.string().optional(),
  commuteType: z.string().optional(),
  commuteDistanceKm: z.number().nonnegative().max(150).optional(),
  areaType: z.enum(["near main road", "residential", "near industry"]).optional(),
  householdSize: z.number().int().min(1).max(20).optional(),
  householdFocus: z.string().optional(),
  healthFlags: z.array(z.string()).optional(),
  cookingFuel: z.string().optional(),
  hasPurifier: z.boolean().optional(),
  purifierRoomSizeSqm: z.number().positive().max(300).optional(),
  budgetLevel: z.enum(["low", "medium", "high"]).optional(),
  morningWalkHabit: z.boolean().optional(),
  morningWalkTime: z.string().optional(),
  schoolRunTime: z.string().optional(),
  language: z.enum(["en", "hi"]).optional().default("en"),
  familyStatus: z.enum(["Everyone home", "Kids at school", "Someone unwell"]).optional(),
  priorities: z.array(z.string()).optional(),
  preferredStandard: z.enum(["CPCB", "US", "EU"]).optional().default("CPCB"),
});

export const MAX_CHAT_MESSAGE_LENGTH = 500;
export const MAX_CHAT_HISTORY_ITEMS = 4;

export const AssistantChatRequestSchema = z.object({
  message: z.string().min(1).max(MAX_CHAT_MESSAGE_LENGTH),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })
    )
    .optional()
    .default([])
    .transform((items) => items.slice(-MAX_CHAT_HISTORY_ITEMS)),
  userPreferences: z
    .object({
      city: z.string().optional(),
      lifestyle: z.string().optional(),
      householdSize: z.number().optional(),
      householdFocus: z.string().optional(),
      commuteType: z.string().optional(),
      commuteDistanceKm: z.number().optional(),
      areaType: z.string().optional(),
      healthFlags: z.array(z.string()).optional(),
      cookingFuel: z.string().optional(),
      hasPurifier: z.boolean().optional(),
      purifierRoomSizeSqm: z.number().optional(),
      budgetLevel: z.string().optional(),
      language: z.enum(["en", "hi"]).optional(),
      familyStatus: z.enum(["Everyone home", "Kids at school", "Someone unwell"]).optional(),
      environmentalPriorities: z.array(z.string()).optional(),
    })
    .optional(),
  environmentalContext: z
    .object({
      city: z.string(),
      aqi: z.number(),
      aqiStandard: z.enum(["CPCB", "US", "EU"]),
      category: z.string(),
      dominantPollutant: z.string().optional(),
      pm2_5: z.number().optional(),
      pm10: z.number().optional(),
      temperatureC: z.number().optional(),
      humidity: z.number().optional(),
      windSpeedKmh: z.number().optional(),
      weatherCondition: z.string().optional(),
    })
    .optional(),
});

export const IndoorAssessmentRequestSchema = z.object({
  roomType: z.enum(["Bedroom", "Living Room", "Home Office", "Kitchen", "General"]),
  roomAreaSqMeters: z.number().positive().max(500),
  ceilingHeightMeters: z.number().positive().max(10).default(2.8),
  occupancyCount: z.number().int().min(1).max(50),
  ventilationType: z.enum(["Natural (Windows)", "Mechanical / AC", "Mixed", "Closed / Minimal"]),
  hasAirPurifier: z.boolean(),
  cookingFuel: z.enum(["LPG / Induction", "Solid Fuel / Wood", "Other"]),
  roadProximity: z.enum(["Near busy arterial road", "Residential street", "Away from roads"]),
  indoorSmokeSources: z.boolean(),
  outdoorAqi: z.number().optional().default(120),
});

export const LogImpactActionSchema = z.object({
  actionId: z.string().min(1),
  title: z.string().min(1),
  category: z.enum(["Transportation", "Energy", "Household"]),
  quantity: z.number().positive(),
  unit: z.string().min(1),
  savedKgCO2e: z.number().nonnegative(),
});
