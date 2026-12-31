import { describe, expect, it } from "vitest";
import {
  getAQIDetail,
  getAQIStandardConfig,
  getStandardSpectrumPercent,
  getWeatherConditionDescription,
} from "@/services/environment/aqi-standards";
import {
  formatStandardName,
  getIndoorRoomState,
  toCpcbEquivalentAqi,
} from "@/services/environment/cpcb-aqi";
import {
  evaluateOutdoorWindows,
  getBestWindow,
  getSlotAqi,
} from "@/services/environment/outdoor-window-engine";
import { generateRealisticDemoSnapshot } from "@/services/environment/normalizer";
import { generateDailyPlan } from "@/services/planner/daily-planner-engine";
import { calculateIndoorGuidance } from "@/services/indoor-air/indoor-engine";
import { fallbackAERISResponse } from "@/services/ai/gemini-provider";
import { POST as generatePlanHandler } from "@/app/api/v1/plans/generate/route";
import { DailyPlanItem } from "@/types/environment";
import { NextRequest } from "next/server";

describe("Root-Cause Bug Verification Suite (Bugs 1–7)", () => {
  const delhi = { name: "New Delhi", country: "India", latitude: 28.6139, longitude: 77.209 };

  it("Bug 1: Daily plan API and deterministic engine produce full 3-section fallback when LLM is disabled", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/plans/generate", {
      method: "POST",
      body: JSON.stringify({
        city: "New Delhi",
        lat: 28.6139,
        lon: 77.209,
        preferredStandard: "CPCB",
        commuteType: "Two-Wheeler",
        householdSize: 4,
      }),
    });
    const res = await generatePlanHandler(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.provider).toBe("fallback");
    expect(Array.isArray(data.items)).toBe(true);
    expect(data.items.length).toBeGreaterThanOrEqual(6);
    expect(data.items.every((i: DailyPlanItem) => Boolean(i.section && i.activity))).toBe(true);
  });

  it("Bug 2: Switching CPCB / US / EU aligns badge label, scale band labels, ranges, and AI Coach text cleanly", () => {
    const cpcbConfig = getAQIStandardConfig("CPCB");
    expect(cpcbConfig.displayName).toBe("Indian AQI (CPCB)");
    expect(cpcbConfig.bands.map((b) => b.shortLabel)).toEqual([
      "Good",
      "Satisfactory",
      "Moderate",
      "Poor",
      "Very Poor",
      "Severe",
    ]);
    expect(getAQIDetail(130, "CPCB").label).toBe("Moderate (101–200)");

    const usConfig = getAQIStandardConfig("US");
    expect(usConfig.displayName).toBe("US AQI");
    expect(usConfig.bands[2].shortLabel).toBe("Sensitive");
    expect(getAQIDetail(130, "US").label).toBe("Unhealthy for Sensitive Groups (101–150)");
    expect(getStandardSpectrumPercent(130, "US")).toBeGreaterThan(30);

    const euConfig = getAQIStandardConfig("EU");
    expect(euConfig.displayName).toBe("European AQI");
    expect(euConfig.bands[1].shortLabel).toBe("Fair");
    expect(getAQIDetail(45, "EU").label).toBe("Unhealthy for Sensitive Groups (101–150)");

    // Never label a US reading "Indian AQI"
    const usSnapshot = generateRealisticDemoSnapshot(
      { name: "Jaipur", country: "India", latitude: 26.9124, longitude: 75.7873 },
      "US"
    );
    const usChat = fallbackAERISResponse({
      message: "What is my air status today?",
      environmentalSnapshot: usSnapshot,
      aqiStandard: "US",
    });
    expect(usChat.reply).toContain(formatStandardName("US"));
    expect(usChat.reply).not.toContain("Indian AQI");
  });

  it("Bug 3 & Bug 4: One canonical Best Outdoor Window & exact current AQI synced with forecast point 0", () => {
    const snap = generateRealisticDemoSnapshot(
      delhi,
      "CPCB",
      new Date("2026-11-26T11:00:00+05:30")
    );
    expect(Math.round(snap.aqi)).toBe(getSlotAqi(snap.hourlyForecast[0], "CPCB"));

    const canonical = getBestWindow(snap);
    const evalDefault = evaluateOutdoorWindows(snap, "walking", "any");
    expect(canonical.suggestedWindow).toBe(evalDefault.suggestedWindow);
    expect(canonical.bestStartIndex).toBe(evalDefault.bestStartIndex);
    expect(canonical.bestEndIndex).toBe(evalDefault.bestEndIndex);

    const plan = generateDailyPlan(snap, { commuteType: "Metro / Train" }, "CPCB");
    expect(plan.generalSummary).toContain(canonical.suggestedWindow);
    expect(plan.generalSummary).toContain(String(Math.round(snap.aqi)));
  });

  it("Bug 5: Indoor Care diagram state never shows Windows Open when CPCB-equivalent > 100", () => {
    const stateModerateUs = getIndoorRoomState(toCpcbEquivalentAqi(130, "US"), false);
    expect(stateModerateUs.canOpenWindows).toBe(true);
    expect(stateModerateUs.windowStatus).not.toBe("Open");
    expect(stateModerateUs.badgeText).toBe("Brief airing in best window");

    const stateSevere = getIndoorRoomState(toCpcbEquivalentAqi(323, "CPCB"), false);
    expect(stateSevere.canOpenWindows).toBe(false);
    expect(stateSevere.windowStatus).toBe("Closed");
    expect(stateSevere.badgeText).toBe("Windows closed / Purifier on");

    const guidance = calculateIndoorGuidance(
      {
        roomType: "Bedroom",
        roomAreaSqMeters: 20,
        ceilingHeightMeters: 2.9,
        occupancyCount: 2,
        ventilationType: "Natural (Windows)",
        hasAirPurifier: false,
        cookingFuel: "LPG / Induction",
        roadProximity: "Residential street",
        indoorSmokeSources: false,
      },
      130,
      "3:00 PM – 5:00 PM"
    );
    expect(guidance.optimalVentilationWindow).toContain("3:00 PM – 5:00 PM");
  });

  it("Bug 6: Weather condition never reads Clear sky when PM2.5 > 60 ug/m3", () => {
    expect(getWeatherConditionDescription(0, 12)).toBe("Clear sky");
    expect(getWeatherConditionDescription(0, 67.8)).toBe("Haze");
    expect(getWeatherConditionDescription(0, 149.5)).toBe("Smog");
  });
});
