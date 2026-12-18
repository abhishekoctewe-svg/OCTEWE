import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    {
      success: false,
      error: "Diagnostic endpoint disabled.",
    },
    { status: 410 }
  );
}
