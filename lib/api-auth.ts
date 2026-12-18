import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { needsMobileVerification } from "@/lib/auth-flow";

export async function requireWorkspaceAccess() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return {
        user: null,
        response: NextResponse.json(
          {
            success: false,
            error: "Authentication required.",
          },
          { status: 401 }
        ),
      };
    }

    // Preserve the existing production prelaunch gate.
    if (process.env.NODE_ENV === "production") {
      return {
        user: null,
        response: NextResponse.json(
          {
            success: false,
            error: "Workspace access is not available yet.",
          },
          { status: 403 }
        ),
      };
    }

    if (needsMobileVerification(user)) {
      return {
        user: null,
        response: NextResponse.json({ success: false, error: "Verify your mobile number before accessing the workspace." }, { status: 403 }),
      };
    }

    return {
      user,
      response: null,
    };
  } catch {
    return {
      user: null,
      response: NextResponse.json(
        {
          success: false,
          error: "Unable to verify account.",
        },
        { status: 503 }
      ),
    };
  }
}
