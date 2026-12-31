import { NextRequest, NextResponse } from "next/server";
import { AssistantChatRequestSchema, MAX_CHAT_HISTORY_ITEMS } from "@/lib/validation/schemas";
import { askGeminiAssistant } from "@/services/ai/gemini-provider";
import { EnvironmentalSnapshot, UserPreferences } from "@/types/environment";
import { getCPCBBand } from "@/services/environment/cpcb-aqi";
import { normalizeAQICategory } from "@/services/environment/aqi-standards";
import { getErrorMessage } from "@/lib/errors";
import { chatRateLimiter, enforceIpRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const rateLimitedResponse = enforceIpRateLimit(
      chatRateLimiter,
      req,
      "You've reached the AI Coach limit of 10 questions per minute. Please wait a moment before asking again."
    );
    if (rateLimitedResponse) return rateLimitedResponse;

    const body = await req.json();
    const parsed = AssistantChatRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid assistant payload", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const ctx = parsed.data.environmentalContext;
    const standard = (ctx?.aqiStandard as "CPCB" | "US" | "EU") || "CPCB";
    const fallbackAqi = ctx?.aqi ?? 360;
    const band = getCPCBBand(fallbackAqi);

    const snapshot: EnvironmentalSnapshot = {
      location: {
        name: ctx?.city || "New Delhi",
        country: "India",
        latitude: 28.6139,
        longitude: 77.209,
      },
      observedAt: new Date().toISOString(),
      provider: "Open-Meteo",
      aqi: fallbackAqi,
      aqiStandard: standard,
      category: normalizeAQICategory(ctx?.category, band.label),
      dominantPollutant: ctx?.dominantPollutant || "PM2.5",
      pollutants: {
        pm2_5: { value: ctx?.pm2_5 ?? 165, unit: "µg/m³", displayName: "PM2.5" },
        pm10: { value: ctx?.pm10 ?? 255, unit: "µg/m³", displayName: "PM10" },
        carbon_monoxide: { value: 1850, unit: "µg/m³", displayName: "CO" },
        nitrogen_dioxide: { value: 64, unit: "µg/m³", displayName: "NO2" },
        sulphur_dioxide: { value: 16, unit: "µg/m³", displayName: "SO2" },
        ozone: { value: 38, unit: "µg/m³", displayName: "O3" },
      },
      weather: {
        temperatureC: ctx?.temperatureC ?? 22,
        relativeHumidity: ctx?.humidity ?? 58,
        precipitationMm: 0,
        windSpeedKmh: ctx?.windSpeedKmh ?? 4.2,
        windDirectionDeg: 310,
        weatherCode: 45,
        conditionDescription: ctx?.weatherCondition || "Dense smog, low wind",
      },
      hourlyForecast: [],
      dataFreshness: "Simulated Demo",
      isDemo: true,
    };

    const rawPrefs = (parsed.data.userPreferences || {}) as Partial<UserPreferences>;
    const result = await askGeminiAssistant({
      message: parsed.data.message,
      history: parsed.data.history.slice(-MAX_CHAT_HISTORY_ITEMS),
      environmentalSnapshot: snapshot,
      userPreferences: rawPrefs,
      aqiStandard: standard,
    });

    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error("Assistant chat error:", error);
    return NextResponse.json(
      { error: "Assistant execution failed", message: getErrorMessage(error) },
      { status: 500 }
    );
  }
}
