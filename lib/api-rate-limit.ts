import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export type ApiOperation =
  | "catalog_generate"
  | "image_plan"
  | "image_generate";

export async function enforceApiRateLimit(
  operation: ApiOperation
): Promise<NextResponse | null> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase.rpc(
      "consume_api_quota",
      {
        p_operation: operation,
      }
    );

    if (error || typeof data !== "boolean") {
      return NextResponse.json(
        {
          success: false,
          error: "Usage verification temporarily unavailable.",
        },
        { status: 503 }
      );
    }

    if (!data) {
      return NextResponse.json(
        {
          success: false,
          error: "Request limit reached. Please try again later.",
        },
        { status: 429 }
      );
    }

    return null;
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Usage verification temporarily unavailable.",
      },
      { status: 503 }
    );
  }
}
