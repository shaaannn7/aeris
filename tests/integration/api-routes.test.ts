import { describe, it, expect } from "vitest";
import {
  EnvironmentQuerySchema,
  AssistantChatRequestSchema,
  IndoorAssessmentRequestSchema,
  LogImpactActionSchema,
} from "@/lib/validation/schemas";
import { fallbackAERISResponse } from "@/services/ai/gemini-provider";
import { NextRequest } from "next/server";
import { GET as environmentHandler } from "@/app/api/v1/environment/route";
import { GET as forecastHandler } from "@/app/api/v1/environment/forecast/route";

describe("API Validation & AI Safety Constraints", () => {
  it("validates environmental query bounds", () => {
    const valid = EnvironmentQuerySchema.safeParse({ lat: 26.9124, lon: 75.7873, standard: "US" });
    expect(valid.success).toBe(true);

    const invalidLat = EnvironmentQuerySchema.safeParse({ lat: 105, lon: 75.7873 });
    expect(invalidLat.success).toBe(false);
  });

  it("validates assistant chat request schema", () => {
    const valid = AssistantChatRequestSchema.safeParse({
      message: "Should I go running now?",
      environmentalContext: {
        city: "Jaipur",
        aqi: 135,
        aqiStandard: "US",
        category: "Unhealthy for Sensitive Groups",
      },
    });
    expect(valid.success).toBe(true);

    const empty = AssistantChatRequestSchema.safeParse({ message: "" });
    expect(empty.success).toBe(false);
  });

  it("validates indoor room assessment schema", () => {
    const valid = IndoorAssessmentRequestSchema.safeParse({
      roomType: "Bedroom",
      roomAreaSqMeters: 25,
      ceilingHeightMeters: 2.8,
      occupancyCount: 2,
      ventilationType: "Natural (Windows)",
      hasAirPurifier: true,
      cookingFuel: "LPG / Induction",
      roadProximity: "Residential street",
      indoorSmokeSources: false,
    });
    expect(valid.success).toBe(true);

    const negativeArea = IndoorAssessmentRequestSchema.safeParse({
      roomType: "Bedroom",
      roomAreaSqMeters: -10,
      occupancyCount: 1,
      ventilationType: "Mixed",
      hasAirPurifier: false,
      cookingFuel: "LPG / Induction",
      roadProximity: "Residential street",
      indoorSmokeSources: false,
    });
    expect(negativeArea.success).toBe(false);
  });

  it("validates impact log schema", () => {
    const valid = LogImpactActionSchema.safeParse({
      actionId: "act-transit-metro",
      title: "Metro Commute",
      category: "Transportation",
      quantity: 15,
      unit: "km",
      savedKgCO2e: 2.1,
    });
    expect(valid.success).toBe(true);
  });

  it("AERIS fallback assistant handles exercise query with protective safety logic", () => {
    const response = fallbackAERISResponse({
      message: "Should I go for an outdoor run?",
      history: [],
      environmentalSnapshot: {
        location: { name: "Jaipur", country: "India", latitude: 26.91, longitude: 75.78 },
        observedAt: new Date().toISOString(),
        provider: "Open-Meteo",
        aqi: 175, // Unhealthy
        aqiStandard: "US",
        category: "Unhealthy",
        dominantPollutant: "PM2.5",
        pollutants: {
          pm2_5: { value: 65, unit: "µg/m³", displayName: "PM2.5" },
          pm10: { value: 120, unit: "µg/m³", displayName: "PM10" },
          carbon_monoxide: { value: 400, unit: "µg/m³", displayName: "CO" },
          nitrogen_dioxide: { value: 30, unit: "µg/m³", displayName: "NO2" },
          sulphur_dioxide: { value: 10, unit: "µg/m³", displayName: "SO2" },
          ozone: { value: 50, unit: "µg/m³", displayName: "O3" },
        },
        weather: {
          temperatureC: 28,
          relativeHumidity: 45,
          precipitationMm: 0,
          windSpeedKmh: 10,
          windDirectionDeg: 120,
          weatherCode: 1,
          conditionDescription: "Clear",
        },
        hourlyForecast: [],
        dataFreshness: "Live",
        isDemo: false,
      },
    });

    expect(response.reply).toContain("Shift workouts indoors");
    expect(response.reply).toContain("Jaipur");
    expect(response.reply).toContain("175");
    expect(response.source).toBe("AERIS Context Engine (Local Intelligence)");
  });

  it("rejects missing or non-numeric coordinates cleanly on environment & forecast routes", async () => {
    const missingEnvRes = await environmentHandler(
      new NextRequest("http://localhost:3000/api/v1/environment")
    );
    expect(missingEnvRes.status).toBe(400);

    const invalidForecastRes = await forecastHandler(
      new NextRequest("http://localhost:3000/api/v1/environment/forecast?lat=999&lon=77")
    );
    expect(invalidForecastRes.status).toBe(400);
  });
});
