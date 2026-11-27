import { describe, expect, it } from "vitest";
import {
  CPCB_AQI_BANDS,
  computeCPCBNationalAqi,
  getCPCBBand,
  getVentilationAdvice,
} from "@/services/environment/cpcb-aqi";
import { evaluateOutdoorWindows } from "@/services/environment/outdoor-window-engine";
import {
  EMISSION_FACTORS,
  NO_HOUSEPLANT_PURIFIER_NOTE,
  calculateCommuteSavings,
  calculateExposureComparison,
  calculatePurifierSizing,
} from "@/services/calculators/impact-calculators";
import {
  StructuredDailyPlanOutputSchema,
  containsUrgentSymptoms,
  mentionsHouseplantPurifiers,
} from "@/services/ai/plan-schema";
import { askGeminiAssistant, fallbackAERISResponse } from "@/services/ai/gemini-provider";
import { generateRealisticDemoSnapshot } from "@/services/environment/normalizer";
import { generateDailyPlan } from "@/services/planner/daily-planner-engine";

describe("India CPCB 6-Band AQI, Safety Rules, Calculators & GenAI Guardrails", () => {
  it("defines all 6 official India CPCB AQI bands accurately", () => {
    expect(CPCB_AQI_BANDS).toHaveLength(6);
    expect(getCPCBBand(42).label).toBe("Good");
    expect(getCPCBBand(88).label).toBe("Satisfactory");
    expect(getCPCBBand(160).label).toBe("Moderate");
    expect(getCPCBBand(255).label).toBe("Poor");
    expect(getCPCBBand(360).label).toBe("Very Poor");
    expect(getCPCBBand(445).label).toBe("Severe");
  });

  it("computes CPCB sub-indices correctly from pollutant concentrations (including CO µg->mg conversion)", () => {
    const clean = computeCPCBNationalAqi({ pm2_5: 25, pm10: 45, no2: 20, coUgM3: 600 });
    expect(clean.aqi).toBeLessThanOrEqual(50);
    expect(clean.band.label).toBe("Good");

    const winterDelhi = computeCPCBNationalAqi({ pm2_5: 190, pm10: 290, no2: 75, coUgM3: 2200 });
    expect(winterDelhi.aqi).toBeGreaterThanOrEqual(301);
    expect(winterDelhi.aqi).toBeLessThanOrEqual(400);
    expect(winterDelhi.band.label).toBe("Very Poor");
    expect(winterDelhi.dominantPollutant).toBe("PM2.5");
  });

  it("enforces strict rule-based home ventilation advice (never open windows > 200)", () => {
    const goodVent = getVentilationAdvice(75);
    expect(goodVent.canOpenWindows).toBe(true);
    expect(goodVent.level).toBe("safe");

    const modVent = getVentilationAdvice(155);
    expect(modVent.level).toBe("caution");
    expect(modVent.shortAdvice.toLowerCase()).toContain("best window");

    const severeVent = getVentilationAdvice(245);
    expect(severeVent.canOpenWindows).toBe(false);
    expect(severeVent.level).toBe("seal");
    expect(severeVent.shortAdvice).toContain("Do not ventilate");
  });

  it("computes contiguous >=1h daytime Best Outdoor Window matching the lowest daytime AQI", () => {
    const snap = generateRealisticDemoSnapshot(
      { name: "New Delhi", country: "India", latitude: 28.6139, longitude: 77.209 },
      "CPCB"
    );
    const rec = evaluateOutdoorWindows(snap, "Moderate", "any");
    expect(rec.bestStartIndex).toBeDefined();
    expect(rec.bestEndIndex).toBeDefined();
    expect((rec.bestEndIndex ?? 0) - (rec.bestStartIndex ?? 0)).toBeGreaterThanOrEqual(1);
    const startHour = new Date(snap.hourlyForecast[rec.bestStartIndex!].time).getHours();
    expect(startHour).toBeGreaterThanOrEqual(7);
    expect(startHour).toBeLessThanOrEqual(18);
  });

  it("calculates deterministic exposure comparisons, commute savings, and CADR sizing with citations", () => {
    const exposure = calculateExposureComparison({
      peakPm25UgM3: 210,
      optimalPm25UgM3: 105,
      durationMinutes: 30,
      activity: "walk",
      peakTimeLabel: "6:30 AM",
      optimalTimeLabel: "2:00 PM",
    });
    expect(exposure.reductionPercent).toBe(50);
    expect(exposure.proof.inputs.length).toBeGreaterThanOrEqual(3);

    const scooterSavings = calculateCommuteSavings({
      currentMode: "Two-Wheeler",
      roundTripKm: 12,
    });
    expect(scooterSavings.co2SavedKgPerDay).toBeCloseTo(
      12 * (EMISSION_FACTORS.twoWheelerToTransitPerKm.co2eKgPerUnit ?? 0),
      2
    );

    const cadr = calculatePurifierSizing(20);
    expect(cadr.recommendedCadrM3h).toBe(280); // ceil(20 * 2.75 * 5 = 275 -> 280)
  });

  it("produces all 3 problem-statement plan sections with Exposure & Emission calculations", () => {
    const snap = generateRealisticDemoSnapshot(
      { name: "New Delhi", country: "India", latitude: 28.6139, longitude: 77.209 },
      "CPCB"
    );
    const plan = generateDailyPlan(snap, {
      commuteType: "Two-Wheeler",
      commuteDistanceKm: 14,
      budgetLevel: "low",
      healthFlags: ["asthma_copd"],
    });

    const sections = new Set(plan.items.map((i) => i.section));
    expect(sections.has("routine")).toBe(true);
    expect(sections.has("hacks")).toBe(true);
    expect(sections.has("alternatives")).toBe(true);
    expect(plan.items.every((i) => Boolean(i.calculationDetail?.formula))).toBe(true);
    expect(plan.items.some((i) => i.explanation.includes(NO_HOUSEPLANT_PURIFIER_NOTE))).toBe(true);
  });

  it("validates Gemini JSON output schema and triggers urgent clinical symptom triage BEFORE other advice", async () => {
    expect(containsUrgentSymptoms("My father has chest pain and breathlessness")).toBe(true);
    expect(mentionsHouseplantPurifiers("Can a snake plant purify indoor smog?")).toBe(true);

    const urgentResp = await askGeminiAssistant({
      message: "My child has severe wheezing and bluish lips",
      userPreferences: { city: "New Delhi" },
    });
    expect(urgentResp.urgentMedicalCare).toBe(true);
    expect(urgentResp.reply.startsWith("SEEK MEDICAL CARE NOW")).toBe(true);

    const plantResp = fallbackAERISResponse({
      message: "Do houseplants purify PM2.5 during Delhi smog?",
      userPreferences: { city: "New Delhi" },
    });
    expect(plantResp.reply).toContain("No, houseplants cannot clean winter smog");

    const schemaOk = StructuredDailyPlanOutputSchema.safeParse({
      headline: "Smog Shield Plan",
      summary: "Keep windows closed today and run HEPA or DIY filtration.",
      airAdvisory: "Indian AQI is Very Poor (>200). Do not ventilate.",
      actions: [
        {
          id: "routine-morning-inversion",
          section: "routine",
          title: "Move walk indoors",
          description: "Avoid 6:30 AM inversion smoke and exercise indoors.",
          reason: "AQI 360 Very Poor",
        },
        {
          id: "hack-ventilation-wet-mop",
          section: "hacks",
          title: "Seal windows",
          description: "Wet mop instead of dry broom to reduce dust.",
          reason: "Prevent >200 AQI entry",
        },
        {
          id: "alt-commute-carpool-metro",
          section: "alternatives",
          title: "Ride Metro today",
          description: "Switch scooter commute to Delhi Metro.",
          reason: "Cuts tailpipe emissions",
        },
      ],
    });
    expect(schemaOk.success).toBe(true);
  });
});
