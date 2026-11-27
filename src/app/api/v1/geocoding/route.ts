import { NextRequest, NextResponse } from "next/server";
import { searchLocations } from "@/services/environment/open-meteo-client";
import { GeocodeQuerySchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("name") || "";
    const count = searchParams.get("count") ? Number(searchParams.get("count")) : 5;

    const parsed = GeocodeQuerySchema.safeParse({ name: query, count });
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid query parameters", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const locations = await searchLocations(parsed.data.name, parsed.data.count);
    return NextResponse.json({ results: locations });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Geocoding failed", message: error.message },
      { status: 500 }
    );
  }
}
