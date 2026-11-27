import { NextRequest, NextResponse } from "next/server";
import { EnvironmentQuerySchema } from "@/lib/validation/schemas";
import { getEnvironmentalSnapshot } from "@/services/environment/normalizer";
import { LocationInfo } from "@/types/environment";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const lat = searchParams.get("lat");
    const lon = searchParams.get("lon");
    const standard = searchParams.get("standard") || "US";
    const cityName = searchParams.get("cityName") || "Custom Location";
    const forceFresh = searchParams.get("fresh") === "true";

    const parsed = EnvironmentQuerySchema.safeParse({
      lat: Number(lat),
      lon: Number(lon),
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

    const snapshot = await getEnvironmentalSnapshot(
      location,
      parsed.data.standard,
      forceFresh
    );

    return NextResponse.json(snapshot);
  } catch (error: any) {
    console.error("Environment API route error:", error);
    return NextResponse.json(
      { error: "Failed to retrieve environmental data", message: error.message },
      { status: 500 }
    );
  }
}
