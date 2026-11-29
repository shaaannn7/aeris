import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const generateContentMock = vi.fn();

vi.mock("@google/generative-ai", () => {
  return {
    SchemaType: {
      OBJECT: "OBJECT",
      STRING: "STRING",
      ARRAY: "ARRAY",
    },
    GoogleGenerativeAI: vi.fn().mockImplementation(() => ({
      getGenerativeModel: () => ({
        generateContent: generateContentMock,
      }),
    })),
  };
});

import { askGeminiAssistant, explainDailyPlanWithGemini } from "@/services/ai/gemini-provider";
import { generateRealisticDemoSnapshot } from "@/services/environment/normalizer";
import { generateDailyPlan } from "@/services/planner/daily-planner-engine";

describe("Gemini Provider Mocked Paths (Success, Retry, Guardrail)", () => {
  const originalKey = process.env.GEMINI_API_KEY;
  const delhiSnap = generateRealisticDemoSnapshot(
    { name: "New Delhi", country: "India", latitude: 28.6139, longitude: 77.209 },
    "CPCB"
  );

  beforeEach(() => {
    process.env.GEMINI_API_KEY = "test-valid-mock-key-12345";
    generateContentMock.mockReset();
  });

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
  });

  it("short-circuits urgent clinical symptoms without calling Gemini", async () => {
    const res = await askGeminiAssistant({
      message: "My child has difficulty breathing and bluish lips",
      environmentalSnapshot: delhiSnap,
    });
    expect(res.urgentMedicalCare).toBe(true);
    expect(res.reply).toContain("SEEK MEDICAL CARE NOW");
    expect(generateContentMock).not.toHaveBeenCalled();
  });

  it("handles Gemini structured JSON success and houseplant myth guardrail append", async () => {
    generateContentMock.mockResolvedValueOnce({
      response: {
        text: () =>
          JSON.stringify({
            urgency: "normal",
            reply: "No, indoor potted plants cannot clear winter smog effectively inside homes.",
            actionBullets: ["Run HEPA purifier cleanly", "Seal window gaps"],
          }),
      },
    });

    const res = await askGeminiAssistant({
      message: "Do snake plants purify smog indoors?",
      history: [{ role: "user", content: "Hello AERIS" }],
      environmentalSnapshot: delhiSnap,
    });

    expect(res.provider).toBe("gemini");
    expect(res.reply).toContain("under 2%");
    expect(res.reply).toContain("Run HEPA purifier cleanly");
  });

  it("retries once on malformed Gemini output and falls back cleanly when retries fail", async () => {
    generateContentMock
      .mockResolvedValueOnce({ response: { text: () => "not-json" } })
      .mockResolvedValueOnce({
        response: { text: () => JSON.stringify({ urgency: "normal", reply: "ok" }) },
      });

    const fallbackRes = await askGeminiAssistant({
      message: "Should we open windows right now?",
      environmentalSnapshot: delhiSnap,
    });
    expect(fallbackRes.provider).toBe("fallback");
    expect(generateContentMock).toHaveBeenCalledTimes(2);
  });

  it("enhances deterministic Daily Plan via Gemini JSON response and falls back on parse failure", async () => {
    const detPlan = generateDailyPlan(delhiSnap, { language: "en" });

    generateContentMock.mockResolvedValueOnce({
      response: {
        text: () =>
          JSON.stringify({
            headline: "Stay indoors today",
            summary: "Elevated winter smog across Delhi — shift walks indoors.",
            airAdvisory: "Keep windows closed all day.",
            actions: detPlan.items.slice(0, 3).map((item) => ({
              id: item.id,
              section: item.section || "routine",
              title: `AI: ${item.activity.slice(0, 60)}`,
              description: "Warm plain explanation grounded in telemetry values.",
              reason: "Backed by CPCB index computation.",
            })),
          }),
      },
    });

    const enhanced = await explainDailyPlanWithGemini({
      snapshot: delhiSnap,
      user: { language: "en", healthFlags: ["elderly"] },
      deterministicPlan: detPlan,
    });
    expect(enhanced.provider).toBe("gemini");
    expect(enhanced.plan.isAiGenerated).toBe(true);
    expect(enhanced.plan.items[0].activity).toMatch(/^AI:/);

    generateContentMock.mockRejectedValue(new Error("API outage"));
    const degraded = await explainDailyPlanWithGemini({
      snapshot: delhiSnap,
      user: { language: "en" },
      deterministicPlan: detPlan,
    });
    expect(degraded.provider).toBe("fallback");
  });
});
