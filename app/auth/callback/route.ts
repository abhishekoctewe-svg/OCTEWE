import { NextResponse, type NextRequest } from "next/server";
import { authDestination, mobileOnboardingPath, needsMobileVerification } from "@/lib/auth-flow";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const origin = process.env.OCTEWE_AUTH_ORIGIN || request.nextUrl.origin;
  const params = request.nextUrl.searchParams;
  const next = authDestination(params.get("next") || "/coming-soon");
  const code = params.get("code");
  const failed = params.get("flow") === "google" ? "google" : "confirmation";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code, { flowId: params.get("sb_flow_id") ?? undefined });
    if (!error && data.user && data.session) {
      const location = needsMobileVerification(data.user) ? mobileOnboardingPath(next) : next;
      return NextResponse.redirect(new URL(location, origin), { headers: { "Cache-Control": "no-store" } });
    }
  }

  const login = new URL("/login", origin);
  login.searchParams.set("error", failed);
  login.searchParams.set("next", next);
  return NextResponse.redirect(login, { headers: { "Cache-Control": "no-store" } });
}
