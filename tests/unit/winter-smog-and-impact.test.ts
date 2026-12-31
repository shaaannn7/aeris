import { describe, it, expect } from "vitest";
import { assessWinterSmogAndCommunity } from "@/services/environment/winter-smog-engine";
import { getTailoredIndoorHacks } from "@/services/indoor-air/indoor-engine";
import { generateDailyPlan } from "@/services/planner/daily-planner-engine";
import { fallbackAERISResponse } from "@/services/ai/gemini-provider";
import { generateRealisticDemoSnapshot } from "@/services/environment/normalizer";

describe("Winter Smog, Family/Community Guidance & Direct Impact", () => {
  const delhiSnap = generateRealisticDemoSnapshot(
    { name: "New Delhi", country: "India", latitude: 28.6139, longitude: 77.209 },
    "US"
  );
  // Simulate severe stagnant winter smog inversion conditions
  delhiSnap.aqi = 215;
  delhiSnap.category = "Very Unhealthy";
  delhiSnap.pollutants.pm2_5.value = 112;
  delhiSnap.weather.temperatureC = 14;
  delhiSnap.weather.relativeHumidity = 78;
  delhiSnap.weather.windSpeedKmh = 3;

  it("identifies severe winter smog inversion and creates tailored family & shareable community bulletin", () => {
    const assessment = assessWinterSmogAndCommunity(delhiSnap, {
      householdFocus: "Family with Children",
      householdSize: 4,
    });

    expect(assessment.isWinterSmogAlert).toBe(true);
    expect(assessment.severity).toBe("Severe Smog Inversion");
    expect(assessment.familyAdvisory.toLowerCase()).toContain("kids");
    expect(assessment.shareableBulletin).toContain("New Delhi");
    expect(assessment.shareableBulletin).toContain("215");
    expect(assessment.directChoiceImpact).toContain("4-person");
  });

  it("prioritizes relevant DIY/free indoor air quality hacks with direct impact", () => {
    const hacks = getTailoredIndoorHacks(
      {
        roomType: "Bedroom",
        roomAreaSqMeters: 18,
        ceilingHeightMeters: 2.9,
        occupancyCount: 2,
        ventilationType: "Natural (Windows)",
        hasAirPurifier: false,
        cookingFuel: "LPG / Induction",
        roadProximity: "Near busy arterial road",
        indoorSmokeSources: true,
      },
      215
    );

    expect(hacks.length).toBeGreaterThanOrEqual(5);
    expect(hacks[0].id).toBe("hack-corsi-rosenthal");
    hacks.forEach((h) => {
      expect(h.directImpact.length).toBeGreaterThan(20);
      expect(h.howTo.length).toBeGreaterThan(20);
    });
  });

  it("builds low-emission daily routines tailored to commute and household with direct impact statements", () => {
    const plan = generateDailyPlan(delhiSnap, {
      commuteType: "Car / Cab",
      lifestyle: "Moderate",
      householdFocus: "Family with Children",
    });

    expect(plan.city).toBe("New Delhi");
    expect(plan.items.length).toBeGreaterThanOrEqual(5);
    expect(plan.items.some((i) => i.activity.includes("Carpool"))).toBe(true);
    expect(
      plan.items.every((i) => typeof i.directImpact === "string" && i.directImpact.length > 15)
    ).toBe(true);
  });

  it("GenAI fallback responds with family winter smog, indoor hacks, and direct community impact", () => {
    const smogResp = fallbackAERISResponse({
      message: "How do I protect my kids during severe winter smog?",
      history: [],
      environmentalSnapshot: delhiSnap,
      userPreferences: {
        city: "New Delhi",
        householdSize: 4,
        householdFocus: "Family with Children",
        commuteType: "Car / Cab",
      },
    });
    expect(smogResp.reply).toContain("Direct Impact");
    expect(smogResp.reply).toContain("New Delhi");

    const hackResp = fallbackAERISResponse({
      message: "Give me free indoor air quality hacks for my bedroom",
      history: [],
      environmentalSnapshot: delhiSnap,
      userPreferences: { householdFocus: "Family with Children" },
    });
    expect(hackResp.reply).toContain("Corsi-Rosenthal");
    expect(hackResp.reply).toContain("Wet-Mop");
  });
});
