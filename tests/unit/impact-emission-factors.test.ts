import { describe, it, expect } from "vitest";
import { SUSTAINABLE_ACTIONS } from "@/services/impact/emission-factors";

describe("Sustainable Actions & Emission Factors", () => {
  it("contains verified action items across Transportation, Energy, and Household", () => {
    const categories = new Set(SUSTAINABLE_ACTIONS.map((a) => a.category));
    expect(categories.has("Transportation")).toBe(true);
    expect(categories.has("Energy")).toBe(true);
    expect(categories.has("Household")).toBe(true);
  });

  it("verifies positive emission factor and savings calculation", () => {
    SUSTAINABLE_ACTIONS.forEach((action) => {
      expect(action.emissionFactorKgCO2e).toBeGreaterThan(0);
      expect(action.defaultQuantity).toBeGreaterThan(0);
      const expectedSavings =
        Math.round(action.defaultQuantity * action.emissionFactorKgCO2e * 100) / 100;
      expect(action.estimatedSavingsKgCO2e).toBeCloseTo(expectedSavings, 1);
    });
  });

  it("verifies Metro transit savings factor", () => {
    const metro = SUSTAINABLE_ACTIONS.find((a) => a.id === "act-transit-metro");
    expect(metro).toBeDefined();
    // 15 km * 0.14 = 2.1 kg CO2e
    expect(metro?.estimatedSavingsKgCO2e).toBe(2.1);
  });
});
