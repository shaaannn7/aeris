import { NextRequest, NextResponse } from "next/server";
import { EnvironmentQuerySchema } from "@/lib/validation/schemas";
import { getEnvironmentalSnapshot } from "@/services/environment/normalizer";
import { evaluateOutdoorWindows } from "@/services/environment/outdoor-window-engine";
import { LocationInfo } from "@/types/environment";
import { getErrorMessage } from "@/lib/errors";

export const dynamic = "force-dynamic";

const VALID_RANGES = new Set(["morning", "afternoon", "evening", "any"]);

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawLat = searchParams.get("lat");
    const rawLon = searchParams.get("lon");
    const latParam = rawLat && rawLat.trim() !== "" ? Number(rawLat) : 26.9124;
    const lonParam = rawLon && rawLon.trim() !== "" ? Number(rawLon) : 75.7873;
    const activity = searchParams.get("activity") || "running";
    const rawRange = searchParams.get("range");
    const range =
      rawRange && VALID_RANGES.has(rawRange)
        ? (rawRange as "morning" | "afternoon" | "evening" | "any")
        : undefined;
    const cityName = searchParams.get("cityName") || "Jaipur";

    const parsed = EnvironmentQuerySchema.safeParse({
      lat: latParam,
      lon: lonParam,
      standard: "US",
      cityName,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid coordinates", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const location: LocationInfo = {
      name: parsed.data.cityName || cityName,
      country: "India",
      latitude: parsed.data.lat,
      longitude: parsed.data.lon,
    };

    const snapshot = await getEnvironmentalSnapshot(location, "US");
    const recommendation = evaluateOutdoorWindows(snapshot, activity, range);

    return NextResponse.json(recommendation);
  } catch (error: unknown) {
    return NextResponse.json(
      { error: "Failed to evaluate outdoor forecast", message: getErrorMessage(error) },
      { status: 500 }
    );
  }
}
