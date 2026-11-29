import { NextRequest, NextResponse } from "next/server";
import { EnvironmentQuerySchema } from "@/lib/validation/schemas";
import { getEnvironmentalSnapshot } from "@/services/environment/normalizer";
import { LocationInfo } from "@/types/environment";
import { getErrorMessage } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawLat = searchParams.get("lat");
    const rawLon = searchParams.get("lon");
    const standard = searchParams.get("standard") || "US";
    const cityName = searchParams.get("cityName") || "Custom Location";
    const forceFresh = searchParams.get("fresh") === "true";

    if (!rawLat?.trim() || !rawLon?.trim()) {
      return NextResponse.json(
        { error: "Missing required lat and lon query parameters" },
        { status: 400 }
      );
    }

    const parsed = EnvironmentQuerySchema.safeParse({
      lat: Number(rawLat),
      lon: Number(rawLon),
      standard,
      cityName,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid coordinates or standard", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const location: LocationInfo = {
      name: parsed.data.cityName || "Selected City",
      country: "India",
      latitude: parsed.data.lat,
      longitude: parsed.data.lon,
    };

    const snapshot = await getEnvironmentalSnapshot(location, parsed.data.standard, forceFresh);

    return NextResponse.json(snapshot);
  } catch (error: unknown) {
    console.error("Environment API route error:", error);
    return NextResponse.json(
      { error: "Failed to retrieve environmental data", message: getErrorMessage(error) },
      { status: 500 }
    );
  }
}
