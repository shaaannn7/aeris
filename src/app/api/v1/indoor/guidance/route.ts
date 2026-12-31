import { NextRequest, NextResponse } from "next/server";
import { IndoorAssessmentRequestSchema } from "@/lib/validation/schemas";
import { calculateIndoorGuidance } from "@/services/indoor-air/indoor-engine";
import { getErrorMessage } from "@/lib/errors";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = IndoorAssessmentRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid indoor assessment input", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const guidance = calculateIndoorGuidance(parsed.data, parsed.data.outdoorAqi);
    return NextResponse.json(guidance);
  } catch (error: unknown) {
    return NextResponse.json(
      { error: "Failed to generate indoor guidance", message: getErrorMessage(error) },
      { status: 500 }
    );
  }
}
