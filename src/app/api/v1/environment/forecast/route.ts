import { NextRequest, NextResponse } from "next/server";
import { getEnvironmentalSnapshot } from "@/services/environment/normalizer";
import { evaluateOutdoorWindows } from "@/services/environment/outdoor-window-engine";
import { LocationInfo } from "@/types/environment";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const lat = Number(searchParams.get("lat") || 26.9124);
    const lon = Number(searchParams.get("lon") || 75.7873);
    const activity = searchParams.get("activity") || "running";
    const range = searchParams.get("range") as "morning" | "afternoon" | "evening" | "any" | undefined;
    const cityName = searchParams.get("cityName") || "Jaipur";

    const location: LocationInfo = {
      name: cityName,
      country: "India",
      latitude: lat,
      longitude: lon,
    };

    const snapshot = await getEnvironmentalSnapshot(location, "US");
    const recommendation = evaluateOutdoorWindows(snapshot, activity, range);

    return NextResponse.json(recommendation);
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to evaluate outdoor forecast", message: error.message },
      { status: 500 }
    );
  }
}
