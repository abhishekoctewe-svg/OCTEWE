import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export const otpCookie = "octewe-otp";
export const resendSeconds = 60;
const challengeSeconds = 300;

export type OtpMode = "login" | "signup" | "onboarding";
type Challenge = { phone: string; mode: OtpMode; userId?: string; expires: number; resendAt: number };

function signingKey() {
  const key = process.env.OCTEWE_AUTH_HMAC_KEY;
  if (!key || key.length < 32) throw Error("OTP signing is unavailable");
  return key;
}

function digest(value: string) {
  return createHmac("sha256", signingKey()).update(value).digest("hex");
}

export function setOtpChallenge(phone: string, mode: OtpMode, userId?: string) {
  const now = Date.now();
  const challenge = { phone, mode, userId, expires: now + challengeSeconds * 1000, resendAt: now + resendSeconds * 1000 };
  const payload = Buffer.from(JSON.stringify(challenge)).toString("base64url");
  return {
    value: payload + "." + digest("challenge:" + payload),
    options: { httpOnly: true, sameSite: "lax" as const, path: "/auth/session", maxAge: challengeSeconds },
  };
}

export function readOtpChallenge(cookie?: string): Challenge | null {
  if (!cookie) return null;
  const [payload, signature, extra] = cookie.split(".");
  if (extra !== undefined || !payload || !signature || !/^[a-f0-9]{64}$/.test(signature)) return null;
  if (!timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(digest("challenge:" + payload), "hex"))) return null;
  const challenge = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Challenge;
  return challenge.expires > Date.now() ? challenge : null;
}

export async function consumeOtpQuota(phone: string, operation: "send" | "verify") {
  const secret = process.env.SUPABASE_AUTH_LIMITER_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!secret || !url) throw Error("OTP limits are unavailable");
  const client = createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(5000) }) },
  });
  const { data, error } = await client.rpc("consume_auth_otp_quota", {
    p_subject: digest("phone:" + phone),
    p_operation: operation,
  });
  if (error || !Number.isSafeInteger(data) || data < 0) throw Error("OTP limits are unavailable");
  return data as number;
}
