import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST as chatPost } from "@/app/api/v1/assistant/chat/route";
import { POST as planPost } from "@/app/api/v1/plans/generate/route";
import { chatRateLimiter, planRateLimiter } from "@/lib/rate-limit";
import {
  AssistantChatRequestSchema,
  MAX_CHAT_HISTORY_ITEMS,
  MAX_CHAT_MESSAGE_LENGTH,
} from "@/lib/validation/schemas";
import * as geminiProvider from "@/services/ai/gemini-provider";

function makeChatReq(body: unknown, ip: string = "198.51.100.1"): NextRequest {
  return new NextRequest("http://localhost:3000/api/v1/assistant/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

function makePlanReq(body: unknown, ip: string = "198.51.100.2"): NextRequest {
  return new NextRequest("http://localhost:3000/api/v1/plans/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

describe("Security Controls: Chat Caps & Rate Limiting (429)", () => {
  beforeEach(() => {
    chatRateLimiter.reset();
    planRateLimiter.reset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    chatRateLimiter.reset();
    planRateLimiter.reset();
  });

  it("rejects chat messages longer than 500 characters with HTTP 400 and accepts exactly 500 characters", async () => {
    const overLimitRes = await chatPost(
      makeChatReq({ message: "a".repeat(MAX_CHAT_MESSAGE_LENGTH + 1) }, "198.51.100.10")
    );
    expect(overLimitRes.status).toBe(400);
    const overJson = await overLimitRes.json();
    expect(overJson.error).toMatch(/Invalid assistant payload/i);

    const exactLimitRes = await chatPost(
      makeChatReq({ message: "a".repeat(MAX_CHAT_MESSAGE_LENGTH) }, "198.51.100.11")
    );
    expect(exactLimitRes.status).toBe(200);
    const exactJson = await exactLimitRes.json();
    expect(typeof exactJson.reply).toBe("string");
  });

  it("caps chat history to the last 4 messages in both Zod validation and /api/v1/assistant/chat", async () => {
    const longHistory = Array.from({ length: 8 }, (_, idx) => ({
      role: idx % 2 === 0 ? ("user" as const) : ("assistant" as const),
      content: `Turn ${idx + 1} message`,
    }));

    const parsed = AssistantChatRequestSchema.parse({
      message: "Can kids play cricket outside?",
      history: longHistory,
    });
    expect(parsed.history).toHaveLength(MAX_CHAT_HISTORY_ITEMS);
    expect(parsed.history.map((m) => m.content)).toEqual([
      "Turn 5 message",
      "Turn 6 message",
      "Turn 7 message",
      "Turn 8 message",
    ]);

    const spy = vi.spyOn(geminiProvider, "askGeminiAssistant");
    const res = await chatPost(
      makeChatReq(
        {
          message: "Can kids play cricket outside?",
          history: longHistory,
        },
        "198.51.100.12"
      )
    );
    expect(res.status).toBe(200);
    expect(spy).toHaveBeenCalledTimes(1);
    const passedHistory = spy.mock.calls[0][0].history;
    expect(passedHistory).toHaveLength(4);
    expect(passedHistory?.[0].content).toBe("Turn 5 message");
    expect(passedHistory?.[3].content).toBe("Turn 8 message");
  });

  it("enforces 10 requests/min/IP on /api/v1/assistant/chat with 429 and Retry-After", async () => {
    const blockedIp = "203.0.113.50";
    for (let i = 0; i < 10; i++) {
      const res = await chatPost(
        makeChatReq({ message: `Question ${i + 1} about indoor air` }, blockedIp)
      );
      expect(res.status).toBe(200);
    }

    const limitedRes = await chatPost(
      makeChatReq({ message: "11th request should be rate limited" }, blockedIp)
    );
    expect(limitedRes.status).toBe(429);
    const retryAfter = Number(limitedRes.headers.get("Retry-After"));
    expect(Number.isFinite(retryAfter) && retryAfter >= 1).toBe(true);
    const limitedJson = await limitedRes.json();
    expect(limitedJson.error).toMatch(/10 questions per minute|wait/i);

    const otherIpRes = await chatPost(
      makeChatReq({ message: "Different household IP" }, "203.0.113.51")
    );
    expect(otherIpRes.status).toBe(200);
  });

  it("enforces 10 requests/min/IP on /api/v1/plans/generate with 429 and Retry-After", async () => {
    const blockedIp = "203.0.113.60";
    const payload = {
      city: "New Delhi",
      lat: 28.6139,
      lon: 77.209,
      preferredStandard: "CPCB",
      commuteType: "Two-Wheeler",
      householdSize: 4,
    };

    for (let i = 0; i < 10; i++) {
      const res = await planPost(makePlanReq(payload, blockedIp));
      expect(res.status).toBe(200);
    }

    const limitedRes = await planPost(makePlanReq(payload, blockedIp));
    expect(limitedRes.status).toBe(429);
    const retryAfter = Number(limitedRes.headers.get("Retry-After"));
    expect(Number.isFinite(retryAfter) && retryAfter >= 1).toBe(true);
    const limitedJson = await limitedRes.json();
    expect(limitedJson.error).toMatch(/too many/i);

    const otherIpRes = await planPost(makePlanReq(payload, "203.0.113.61"));
    expect(otherIpRes.status).toBe(200);
  });
});
