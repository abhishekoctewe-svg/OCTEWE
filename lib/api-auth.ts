import { isWorkspaceRestricted } from "@/lib/workspace-access-policy";

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { emailSessionStatus } from "@/lib/email-session";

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
    if (isWorkspaceRestricted()) {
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

    if (await emailSessionStatus(supabase) !== "verified") {
      return {
        user: null,
        response: NextResponse.json({ success: false, error: "Complete email verification before accessing the workspace." }, { status: 403 }),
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
