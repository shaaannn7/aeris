import { NextRequest, NextResponse } from "next/server";
import { PlanGenerateRequestSchema } from "@/lib/validation/schemas";
import { getEnvironmentalSnapshot } from "@/services/environment/normalizer";
import { generateDailyPlan } from "@/services/planner/daily-planner-engine";
import { explainDailyPlanWithGemini } from "@/services/ai/gemini-provider";
import { LocationInfo, UserPreferences } from "@/types/environment";
import { getErrorMessage } from "@/lib/errors";
import { enforceIpRateLimit, planRateLimiter } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const rateLimitedResponse = enforceIpRateLimit(
      planRateLimiter,
      req,
      "Too many daily plan refreshes right now. Please wait a minute before regenerating again."
    );
    if (rateLimitedResponse) return rateLimitedResponse;

    const body = await req.json();
    const parsed = PlanGenerateRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid plan request", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const location: LocationInfo = {
      name: d.city,
      country: "India",
      latitude: d.lat,
      longitude: d.lon,
    };

    const standard = d.preferredStandard || "CPCB";
    const snapshot = await getEnvironmentalSnapshot(location, standard);

    const user: Partial<UserPreferences> = {
      city: d.city,
      latitude: d.lat,
      longitude: d.lon,
      lifestyle: (d.lifestyle as UserPreferences["lifestyle"]) || "Moderate",
      commuteType: (d.commuteType as UserPreferences["commuteType"]) || "Two-Wheeler",
      commuteDistanceKm: d.commuteDistanceKm ?? 12,
      householdSize: d.householdSize ?? 4,
      householdFocus: d.householdFocus as UserPreferences["householdFocus"],
      areaType: d.areaType as UserPreferences["areaType"],
      healthFlags: (d.healthFlags as UserPreferences["healthFlags"]) || [],
      cookingFuel:
        d.cookingFuel === "biomass"
          ? "Solid Fuel / Wood"
          : d.cookingFuel === "other"
            ? "Other"
            : "LPG / Induction",
      hasPurifier: d.hasPurifier ?? false,
      purifierRoomSizeSqm: d.purifierRoomSizeSqm ?? 18,
      morningWalkTime: d.morningWalkTime ?? "06:30 AM",
      schoolRunTime: d.schoolRunTime ?? "07:45 AM",
      budgetLevel: d.budgetLevel ?? "medium",
      language: d.language ?? "en",
      familyStatus: d.familyStatus || "Everyone home",
      environmentalPriorities: d.priorities || ["Family health"],
      preferredAQIStandard: standard,
    };

    const deterministicPlan = generateDailyPlan(snapshot, user, standard);
    const explained = await explainDailyPlanWithGemini({
      snapshot,
      user,
      deterministicPlan,
    });

    return NextResponse.json({
      ...explained.plan,
      provider: explained.provider,
      modelUsed: explained.modelUsed,
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: "Failed to generate daily routine", message: getErrorMessage(error) },
      { status: 500 }
    );
  }
}
