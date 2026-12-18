import { NextResponse, type NextRequest } from "next/server";
import { authDestination, mobileOnboardingPath, needsMobileVerification, normalizeContactEmail, normalizePhone } from "@/lib/auth-flow";
import { consumeOtpQuota, otpCookie, readOtpChallenge, resendSeconds, setOtpChallenge, type OtpMode } from "@/lib/auth-otp";
import { createClient } from "@/lib/supabase/server";

const unavailable = "This sign-in method is temporarily unavailable.";
const invalidCode = "That code couldn’t be verified. Check the code or request a new one.";

function json(data: object, status = 200, headers?: HeadersInit) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function limited(retryAfter: number) {
  return json({ error: "Too many attempts. Please wait before trying again.", retryAfter }, 429, { "Retry-After": String(retryAfter) });
}

function clearChallenge(response: NextResponse) {
  response.cookies.set(otpCookie, "", { httpOnly: true, path: "/auth/session", maxAge: 0, sameSite: "lax" });
  return response;
}

export async function POST(request: NextRequest) {
  const origin = process.env.OCTEWE_AUTH_ORIGIN || request.nextUrl.origin;
  if (request.headers.get("origin") !== origin || !request.headers.get("content-type")?.startsWith("application/json")) {
    return json({ error: "Invalid request." }, 403);
  }

  let body: Record<string, unknown>;
  try {
    // Limit the parsed payload even when Content-Length is missing.
    const raw = await request.text();
    if (raw.length > 8192) return json({ error: "Invalid request." }, 413);
    body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw Error();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  try {
    const action = body.action;
    const next = authDestination(body.next);
    const supabase = await createClient();

    if (action === "sign-out") {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      return error
        ? json({ error: "Unable to sign out. Please try again." }, 503)
        : clearChallenge(json({ next: "/login" }));
    }

    if (action === "google") {
      if (process.env.OCTEWE_GOOGLE_AUTH_ENABLED !== "true" || process.env.OCTEWE_PHONE_AUTH_ENABLED !== "true") {
        return json({ error: unavailable }, 503);
      }
      const callback = new URL("/auth/callback", origin);
      callback.searchParams.set("next", next);
      callback.searchParams.set("flow", "google");
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callback.href, skipBrowserRedirect: true },
      });
      if (error || !data.url) return json({ error: unavailable }, 503);
      return json({ authorizationUrl: data.url });
    }

    const captchaToken = typeof body.captchaToken === "string" ? body.captchaToken : undefined;
    if (action === "password" || action === "resend-email") {
      const email = normalizeContactEmail(body.email);
      if (!email) return json({ error: "Enter a valid email address." }, 400);
      if (action === "resend-email") {
        const callback = new URL("/auth/callback?next=/coming-soon", origin);
        await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: callback.href, captchaToken } });
        return json({ message: "If the address is eligible, a new confirmation link has been requested." });
      }
      if (typeof body.password !== "string" || !body.password || body.password.length > 4096) {
        return json({ error: "Enter your password." }, 400);
      }
      const { data, error } = await supabase.auth.signInWithPassword({ email, password: body.password, options: { captchaToken } });
      if (error || !data.user || !data.session) return json({ error: "Couldn’t sign in. Check your email, password, and email confirmation." }, 401);
      return clearChallenge(json({ next: needsMobileVerification(data.user) ? mobileOnboardingPath(next) : next }));
    }

    if (action !== "send" && action !== "resend" && action !== "verify") return json({ error: "Invalid request." }, 400);
    if (process.env.OCTEWE_PHONE_AUTH_ENABLED !== "true") return json({ error: unavailable }, 503);

    const challenge = action !== "send" ? readOtpChallenge(request.cookies.get(otpCookie)?.value) : null;
    if (action !== "send" && !challenge) return json({ error: "This code request expired. Start again.", expired: true }, 400);
    const mode = (challenge?.mode || body.mode) as OtpMode;
    const phone = normalizePhone(challenge?.phone || body.phone);
    if (!phone || !["login", "signup", "onboarding"].includes(mode)) {
      return json({ error: "Enter a mobile number with its country code." }, 400);
    }

    let userId: string | undefined;
    if (mode === "onboarding") {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) return json({ error: "Sign in again to verify your mobile number." }, 401);
      if (challenge && challenge.userId !== user.id) return json({ error: "Restart mobile verification.", expired: true }, 400);
      if (!needsMobileVerification(user)) return clearChallenge(json({ next }));
      userId = user.id;
    }

    if (action === "verify") {
      if (typeof body.code !== "string" || !/^\d{6}$/.test(body.code)) return json({ error: "Enter the six-digit code." }, 400);
      const retry = await consumeOtpQuota(phone, "verify");
      if (retry) return limited(retry);
      const { data, error } = await supabase.auth.verifyOtp({
        phone, token: body.code, type: mode === "onboarding" ? "phone_change" : "sms",
      });
      if (error || !data.user || !data.session ||
          !data.user.phone_confirmed_at || "+" + data.user.phone?.replace(/^\+/, "") !== phone ||
          (userId && data.user.id !== userId)) {
        if (data.session) await supabase.auth.signOut({ scope: "local" });
        return json({ error: invalidCode }, 400);
      }
      return clearChallenge(json({ next: needsMobileVerification(data.user) ? mobileOnboardingPath(next) : next }));
    }

    if (challenge && challenge.resendAt > Date.now()) return limited(Math.ceil((challenge.resendAt - Date.now()) / 1000));
    const fullName = typeof body.fullName === "string" ? body.fullName.trim().replace(/\s+/g, " ") : "";
    const contactEmail = normalizeContactEmail(body.email);
    const newSignup = mode === "signup" && action === "send";
    if (newSignup && (!fullName || fullName.length > 100 || !contactEmail)) {
      return json({ error: "Enter your full name and a valid contact email." }, 400);
    }

    const retry = await consumeOtpQuota(phone, "send");
    if (retry) return limited(retry);

    // Use identical responses for absent, existing and conflicting identities.
    const result = mode === "onboarding"
      ? action === "send"
        ? await supabase.auth.updateUser({ phone })
        : await supabase.auth.resend({ type: "phone_change", phone, options: { captchaToken } })
      : await supabase.auth.signInWithOtp({
        phone,
        options: {
          shouldCreateUser: newSignup,
          channel: "sms",
          captchaToken,
          data: newSignup ? { full_name: fullName, contact_email: contactEmail } : undefined,
        },
      });
    if (result.error?.code === "captcha_failed") return json({ error: "Complete the security check and try again." }, 400);

    const response = json({ retryAfter: resendSeconds, message: "If this number is eligible, an SMS code has been requested." });
    const cookie = setOtpChallenge(phone, mode, userId);
    response.cookies.set(otpCookie, cookie.value, { ...cookie.options, secure: new URL(origin).protocol === "https:" });
    return response;
  } catch {
    return json({ error: unavailable }, 503);
  }
}
