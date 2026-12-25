import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { authDestination, authStepPath, normalizeContactEmail, normalizeFullName, normalizePhone, validNewPassword } from "@/lib/auth-flow";
import { confirmSignupSession, consumeEmailQuota, otpCookie, readFlow, resendSeconds, sendSessionCode, sessionIdentity, signedFlow, verifySessionCode, type AuthFlow } from "@/lib/auth-otp";
import { emailSessionStatus } from "@/lib/email-session";
import { createClient } from "@/lib/supabase/server";

const unavailable = "Email verification is temporarily unavailable. Please try again.";
const invalidCode = "That code couldn’t be verified. Check it or request a new one.";
const genericSent = "If this address is eligible, a code has been requested.";

function json(data: object, status = 200, headers?: HeadersInit) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function limited(retryAfter: number) {
  return json({ error: "Too many attempts. Please wait before trying again.", retryAfter }, 429, { "Retry-After": String(retryAfter) });
}

function withFlow(response: NextResponse, flow: AuthFlow, origin: string) {
  const cookie = signedFlow(flow, new URL(origin).protocol === "https:");
  response.cookies.set(otpCookie, cookie.value, cookie.options);
  return response;
}

function sentFlow(response: NextResponse, flow: AuthFlow, origin: string, retryAfter = resendSeconds) {
  return withFlow(response, { ...flow, resendAt: Date.now() + retryAfter * 1000 }, origin);
}

function clearFlow(response: NextResponse) {
  response.cookies.set(otpCookie, "", { httpOnly: true, path: "/auth", maxAge: 0, sameSite: "lax" });
  return response;
}

async function currentIdentity(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;
  const { data: { user }, error } = await supabase.auth.getUser(session.access_token);
  return user && !error ? sessionIdentity(session, user) : null;
}

export async function POST(request: NextRequest) {
  const origin = process.env.OCTEWE_AUTH_ORIGIN || request.nextUrl.origin;
  if (request.headers.get("origin") !== origin || request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return json({ error: "Invalid request." }, 403);
  }

  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 8192) return json({ error: "Invalid request." }, 413);
    body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw Error();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  try {
    const { action } = body;
    const next = authDestination(body.next);
    const supabase = await createClient();
    const captchaToken = typeof body.captchaToken === "string" ? body.captchaToken : undefined;

    if (action === "sign-out") {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      return error
        ? json({ error: "Unable to sign out. Please try again." }, 503)
        : clearFlow(json({ next: "/login" }));
    }

    if (action === "google") {
      if (process.env.OCTEWE_GOOGLE_AUTH_ENABLED !== "true") return json({ error: "Google sign-in is temporarily unavailable." }, 503);
      const callback = new URL("/auth/callback", origin);
      callback.searchParams.set("next", next);
      callback.searchParams.set("flow", "google");
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google", options: { redirectTo: callback.href, skipBrowserRedirect: true },
      });
      return error || !data.url ? json({ error: "Google sign-in is temporarily unavailable." }, 503) : json({ authorizationUrl: data.url });
    }

    if (action === "profile") {
      const status = await emailSessionStatus(supabase);
      if (status !== "profile") return json({ error: "Verify your email before completing your profile." }, 403);
      const fullName = normalizeFullName(body.fullName);
      const phone = normalizePhone(body.phone);
      if (!fullName || !phone) return json({ error: "Enter your full name and mobile number with country code." }, 400);
      const { error } = await supabase.auth.updateUser({ data: { full_name: fullName, contact_phone: phone } });
      if (error || await emailSessionStatus(supabase) !== "verified") return json({ error: "Couldn’t save your profile. Please try again." }, 503);
      return clearFlow(json({ next }));
    }

    if (action === "password" || action === "signup" || action === "forgot") {
      const email = normalizeContactEmail(body.email);
      if (!email) return json({ error: "Enter a valid email address." }, 400);

      if (action === "password") {
        if (typeof body.password !== "string" || !body.password || body.password.length > 4096) return json({ error: "Enter your password." }, 400);
        const { data, error } = await supabase.auth.signInWithPassword({ email, password: body.password, options: { captchaToken } });
        if (error || !data.user || !data.session || !data.user.email_confirmed_at) {
          return json({ error: "Couldn’t sign in. Check your email and password, or verify your email if you just signed up." }, 401);
        }
        const flow: AuthFlow = { purpose: "password", ...sessionIdentity(data.session, data.user), next };
        let retry = 0;
        let failed = false;
        try { retry = await sendSessionCode(flow); } catch { failed = true; }
        return sentFlow(json({ next: authStepPath("verify", next), delivery: failed ? "unavailable" : retry ? "wait" : "requested" }), flow, origin, retry || resendSeconds);
      }

      const fullName = normalizeFullName(body.fullName);
      const phone = normalizePhone(body.phone);
      if (action === "signup" && (!fullName || !phone || !validNewPassword(body.password, body.confirmPassword))) {
        return json({ error: "Enter your full name, a mobile number with country code, and matching passwords of at least 8 characters and at most 72 bytes." }, 400);
      }
      const retry = await consumeEmailQuota("send", email);
      if (retry) return limited(retry);

      if (action === "forgot") {
        const result = await supabase.auth.resetPasswordForEmail(email, { captchaToken });
        if (result.error?.code === "captcha_failed") return json({ error: "Complete the security check and try again." }, 400);
        return sentFlow(json({ next: authStepPath("verify", next) }), { purpose: "recovery", email, next }, origin);
      }

      const { data, error } = await supabase.auth.signUp({
        email, password: body.password as string,
        options: { captchaToken, data: { full_name: fullName, contact_phone: phone } },
      });
      if (error?.code === "captcha_failed") return json({ error: "Complete the security check and try again." }, 400);
      if (error?.code === "weak_password") return json({ error: "Choose a stronger password." }, 400);
      if (data.session) {
        await supabase.auth.signOut({ scope: "local" });
        return json({ error: unavailable }, 503);
      }
      const flow: AuthFlow = { purpose: "signup", email, userId: data.user?.id || randomUUID(), next };
      return sentFlow(json({ next: authStepPath("verify", next) }), flow, origin);
    }

    const flow = readFlow(request.cookies.get(otpCookie)?.value);
    if (!flow) return json({ error: "This verification request expired. Please start again." }, 400);
    const sessionFlow = flow.purpose === "password" || flow.purpose === "google" || flow.purpose === "reset";
    if (sessionFlow) {
      const identity = await currentIdentity(supabase);
      if (!identity || identity.userId !== flow.userId || identity.sessionId !== flow.sessionId || identity.email !== flow.email) {
        return clearFlow(json({ error: "Your sign-in session changed. Please start again." }, 401));
      }
    }

    if (action === "reset" && flow.purpose === "reset") {
      if (!validNewPassword(body.password, body.confirmPassword)) return json({ error: "Enter matching passwords of at least 8 characters and at most 72 bytes." }, 400);
      const { error } = await supabase.auth.updateUser({ password: body.password });
      if (error) return json({ error: "Couldn’t set that password. Choose a new password and try again." }, 400);
      const { error: logoutError } = await supabase.auth.signOut({ scope: "global" });
      return clearFlow(json({ next: logoutError ? "/login" : "/login?reset=success" }));
    }
    if (flow.purpose === "reset") return json({ error: "Restart password recovery to request a new code." }, 400);

    if (action === "resend") {
      if (sessionFlow) {
        const retry = await sendSessionCode(flow);
        return retry ? limited(retry) : sentFlow(json({ message: "A new email code was requested.", retryAfter: resendSeconds }), flow, origin);
      }
      const retry = await consumeEmailQuota("send", flow.email);
      if (retry) return limited(retry);
      const { error } = flow.purpose === "recovery"
        ? await supabase.auth.resetPasswordForEmail(flow.email, { captchaToken })
        : await supabase.auth.resend({ type: "signup", email: flow.email, options: { captchaToken } });
      if (error?.code === "captcha_failed") return json({ error: "Complete the security check and try again." }, 400);
      return sentFlow(json({ message: genericSent, retryAfter: resendSeconds }), flow, origin);
    }

    if (action !== "verify" || typeof body.code !== "string" || !/^\d{6}$/.test(body.code)) {
      return json({ error: "Enter the six-digit code." }, 400);
    }

    if (sessionFlow) {
      const result = await verifySessionCode(flow, body.code);
      if (result.retry) return limited(result.retry);
      if (!result.verified) return json({ error: invalidCode }, 400);
    } else {
      const retry = await consumeEmailQuota("verify", flow.email);
      if (retry) return limited(retry);
      const { data, error } = await supabase.auth.verifyOtp({
        email: flow.email, token: body.code, type: flow.purpose === "recovery" ? "recovery" : "signup",
        options: { captchaToken },
      });
      if (error || !data.user || !data.session || !data.user.email_confirmed_at) return json({ error: invalidCode }, 400);
      const identity = sessionIdentity(data.session, data.user);
      if (identity.email !== flow.email || (flow.purpose === "signup" && identity.userId !== flow.userId)) {
        await supabase.auth.signOut({ scope: "local" });
        return clearFlow(json({ error: invalidCode }, 400));
      }
      if (flow.purpose === "recovery") {
        return withFlow(json({ next: "/auth/verify" }), { purpose: "reset", ...identity, next: flow.next }, origin);
      }
      await confirmSignupSession({ purpose: "signup", ...identity, next: flow.next });
    }

    const status = await emailSessionStatus(supabase);
    if (status === "profile") return clearFlow(json({ next: authStepPath("profile", flow.next) }));
    if (status === "verified") return clearFlow(json({ next: authDestination(flow.next) }));
    return json({ error: unavailable }, 503);
  } catch {
    return json({ error: unavailable }, 503);
  }
}
