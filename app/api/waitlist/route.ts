import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    // Honeypot field for basic bot protection
    if (body.website) {
      return NextResponse.json({
        success: true,
        message: "Thanks for your interest in Octewe!",
      });
    }

    if (
      !email ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
    ) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      console.error("Waitlist Supabase configuration is missing.");

      return NextResponse.json(
        { success: false, message: "Service temporarily unavailable." },
        { status: 503 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const { error } = await supabase
      .from("waitlist")
      .insert({ email });

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          {
            success: false,
            message: "This email is already on our early access list.",
          },
          { status: 409 }
        );
      }

      console.error("Waitlist submission failed:", error.code);

      return NextResponse.json(
        { success: false, message: "Unable to submit right now. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "You're on the Octewe early access list!",
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid request. Please try again." },
      { status: 400 }
    );
  }
}
