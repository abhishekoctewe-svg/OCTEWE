import { NextResponse, type NextRequest } from "next/server";
import { authDestination, authStepPath, normalizeContactEmail } from "@/lib/auth-flow";
import { otpCookie, resendSeconds, sendSessionCode, sessionIdentity, signedFlow, type AuthFlow } from "@/lib/auth-otp";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const origin = process.env.OCTEWE_AUTH_ORIGIN || request.nextUrl.origin;
  const params = request.nextUrl.searchParams;
  const next = authDestination(params.get("next"));
  const code = params.get("code");

  if (code && params.get("flow") === "google" && process.env.OCTEWE_GOOGLE_AUTH_ENABLED === "true") {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase.auth.exchangeCodeForSession(code, { flowId: params.get("sb_flow_id") ?? undefined });
      if (!error && data.user && data.session) {
        const identity = sessionIdentity(data.session, data.user);
        const verifiedGoogleEmail = data.user.identities?.some(({ provider, identity_data: profile }) =>
          provider === "google" && profile?.email_verified === true && normalizeContactEmail(profile.email) === identity.email);
        if (identity.methods?.some(({ method }) => method === "oauth") && verifiedGoogleEmail) {
          const flow: AuthFlow = { purpose: "google", ...identity, next };
          const location = new URL(authStepPath("verify", next), origin);
          let retry = 0;
          try {
            retry = await sendSessionCode(flow);
            if (retry) location.searchParams.set("delivery", "wait");
          } catch {
            location.searchParams.set("delivery", "unavailable");
          }
          const response = NextResponse.redirect(location, { headers: { "Cache-Control": "no-store" } });
          const cookie = signedFlow({ ...flow, resendAt: Date.now() + (retry || resendSeconds) * 1000 }, location.protocol === "https:");
          response.cookies.set(otpCookie, cookie.value, cookie.options);
          return response;
        }
        await supabase.auth.signOut({ scope: "local" });
      }
    } catch {
      // Fall back to a generic error without exposing provider or code details.
    }
  }

  const login = new URL("/login", origin);
  login.searchParams.set("error", params.get("flow") === "google" ? "google" : "confirmation");
  login.searchParams.set("next", next);
  return NextResponse.redirect(login, { headers: { "Cache-Control": "no-store" } });
}
