import { NextRequest, NextResponse } from "next/server";
import { SUSTAINABLE_ACTIONS } from "@/services/impact/emission-factors";
import { LogImpactActionSchema } from "@/lib/validation/schemas";
import { getErrorMessage } from "@/lib/errors";

export async function GET() {
  return NextResponse.json({ actions: SUSTAINABLE_ACTIONS });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = LogImpactActionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid impact logging data", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const record = {
      ...parsed.data,
      id: `impact-server-${Date.now()}`,
      completedAt: new Date().toISOString(),
    };

    return NextResponse.json({ success: true, record });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: "Failed to log impact", message: getErrorMessage(error) },
      { status: 500 }
    );
  }
}
