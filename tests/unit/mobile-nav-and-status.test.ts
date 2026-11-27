import { describe, expect, it } from "vitest";
import { generateRealisticDemoSnapshot } from "@/services/environment/normalizer";
import { generateDailyPlan } from "@/services/planner/daily-planner-engine";
import { fallbackAERISResponse } from "@/services/ai/gemini-provider";

describe("Household status plan context integration", () => {
  const delhi = {
    name: "New Delhi",
    country: "India",
    latitude: 28.6139,
    longitude: 77.209,
  };

  it("updates Daily Plan summary and guidance across Everyone home / Kids at school / Someone unwell", () => {
    const snap = generateRealisticDemoSnapshot(
      delhi,
      "CPCB",
      new Date("2026-11-26T11:30:00+05:30")
    );

    const homePlan = generateDailyPlan(snap, { familyStatus: "Everyone home" }, "CPCB");
    const schoolPlan = generateDailyPlan(snap, { familyStatus: "Kids at school" }, "CPCB");
    const unwellPlan = generateDailyPlan(snap, { familyStatus: "Someone unwell" }, "CPCB");

    expect(homePlan.generalSummary).toContain("Everyone home");
    expect(schoolPlan.generalSummary).toContain("Kids at school");
    expect(unwellPlan.generalSummary).toContain("Someone unwell");
    expect(homePlan.items.length).toBeGreaterThanOrEqual(6);
  });

  it("treats Someone unwell safely in fallback AI Coach response", () => {
    const snap = generateRealisticDemoSnapshot(
      delhi,
      "CPCB",
      new Date("2026-11-26T15:00:00+05:30")
    );

    const res = fallbackAERISResponse({
      message: "Can my kid play cricket outside today?",
      environmentalSnapshot: snap,
      userPreferences: { familyStatus: "Someone unwell" },
      aqiStandard: "CPCB",
    });

    expect(res.reply).toContain("New Delhi");
    expect(res.reply.length).toBeGreaterThan(40);
  });
});
