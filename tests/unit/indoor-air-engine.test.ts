import { describe, it, expect } from "vitest";
import { calculateIndoorGuidance } from "@/services/indoor-air/indoor-engine";

describe("Indoor Air & CADR Engine", () => {
  it("calculates accurate room volume and 5 ACH CADR requirement", () => {
    const guidance = calculateIndoorGuidance(
      {
        roomType: "Bedroom",
        roomAreaSqMeters: 25,
        ceilingHeightMeters: 3.0,
        occupancyCount: 2,
        ventilationType: "Natural (Windows)",
        hasAirPurifier: false,
        cookingFuel: "LPG / Induction",
        roadProximity: "Residential street",
        indoorSmokeSources: false,
      },
      95
    );

    // Volume = 25 * 3.0 = 75 m3
    expect(guidance.roomVolumeM3).toBe(75);
    // CADR = 75 * 5 = 375 m3/h
    expect(guidance.recommendedCADR).toBe(375);
    expect(guidance.optimalVentilationWindow).not.toBe("Do not open windows");
  });

  it("strictly disables natural window ventilation when outdoor AQI > 200", () => {
    const guidance = calculateIndoorGuidance(
      {
        roomType: "Living Room",
        roomAreaSqMeters: 35,
        ceilingHeightMeters: 2.8,
        occupancyCount: 4,
        ventilationType: "Natural (Windows)",
        hasAirPurifier: true,
        cookingFuel: "LPG / Induction",
        roadProximity: "Near busy arterial road",
        indoorSmokeSources: true,
      },
      265 // Severe smog
    );

    expect(guidance.optimalVentilationWindow).toBe("Do not open windows");
    expect(guidance.ventilationWarning).toContain(
      "CRITICAL: Outdoor AQI is currently in the Very Unhealthy/Hazardous range"
    );
  });

  it("adds specific warnings for smoke and arterial roads", () => {
    const guidance = calculateIndoorGuidance(
      {
        roomType: "Bedroom",
        roomAreaSqMeters: 18,
        ceilingHeightMeters: 2.8,
        occupancyCount: 1,
        ventilationType: "Natural (Windows)",
        hasAirPurifier: false,
        cookingFuel: "Solid Fuel / Wood",
        roadProximity: "Near busy arterial road",
        indoorSmokeSources: true,
      },
      120
    );

    const titles = guidance.recommendations.map((r) => r.title);
    expect(titles.some((t) => t.includes("Solid Fuel"))).toBe(true);
    expect(titles.some((t) => t.includes("Road-Facing"))).toBe(true);
    expect(titles.some((t) => t.includes("Incense & Mosquito Coils"))).toBe(true);
  });
});
