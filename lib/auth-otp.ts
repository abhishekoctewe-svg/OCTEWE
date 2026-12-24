import "server-only";
import { createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { createClient, type Session, type User } from "@supabase/supabase-js";
import { normalizeContactEmail } from "./auth-flow";
import { signInEmail } from "./auth-email";

export const otpCookie = "octewe-email-flow";
export const resendSeconds = 60;
const codeLifetime = 300;
const flowLifetime = 1800;

export type AuthFlow = {
  purpose: "signup" | "password" | "google" | "recovery" | "reset";
  email: string;
  next: string;
  userId?: string;
  sessionId?: string;
  expires?: number;
  resendAt?: number;
};

function digest(value: string) {
  const key = process.env.OCTEWE_AUTH_HMAC_KEY;
  if (!key || key.length < 32) throw Error("OTP signing is unavailable");
  return createHmac("sha256", key).update(value).digest("hex");
}

export function signedFlow(flow: AuthFlow, secure: boolean) {
  const lifetime = flow.purpose === "reset" ? codeLifetime : flowLifetime;
  const payload = Buffer.from(JSON.stringify({ ...flow, expires: Date.now() + lifetime * 1000 })).toString("base64url");
  return {
    value: payload + "." + digest("email-flow:" + payload),
    options: { httpOnly: true, secure, sameSite: "lax" as const, path: "/auth", maxAge: lifetime },
  };
}

export function remainingResendSeconds(flow: AuthFlow) {
  return Math.max(0, Math.ceil(((flow.resendAt ?? 0) - Date.now()) / 1000));
}

export function readFlow(cookie?: string): AuthFlow | null {
  if (!cookie) return null;
  const [payload, signature, extra] = cookie.split(".");
  if (extra !== undefined || !payload || !signature || !/^[a-f0-9]{64}$/.test(signature)) return null;
  if (!timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(digest("email-flow:" + payload), "hex"))) return null;
  const flow = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as AuthFlow;
  return flow.expires && flow.expires > Date.now() ? flow : null;
}

function authRpcClient() {
  const secret = process.env.SUPABASE_AUTH_LIMITER_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!secret || !url) throw Error("Email verification is unavailable");
  return createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(5000) }) },
  });
}

async function quota(operation: "send" | "verify", email: string) {
  const { data, error } = await authRpcClient().rpc("consume_auth_otp_quota", {
    p_subject: digest("email:" + email), p_operation: operation,
  });
  if (error || !Number.isSafeInteger(data) || data < 0) throw Error("Email verification limits unavailable");
  return data as number;
}
export { quota as consumeEmailQuota };

export function sessionIdentity(session: Session, user: User) {
  // Only use sessions returned by Auth itself, or verified through getUser(access_token).
  const payload = JSON.parse(Buffer.from(session.access_token.split(".")[1] || "", "base64url").toString("utf8"));
  const email = normalizeContactEmail(user.email);
  if (payload.sub !== user.id || !payload.session_id ||
      !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(payload.session_id) ||
      !email || !user.email_confirmed_at || user.is_anonymous) throw Error("Unverified session identity");
  return { email, userId: user.id, sessionId: payload.session_id as string, methods: payload.amr as { method: string }[] | undefined };
}

function codeDigest(flow: AuthFlow, code: string) {
  return digest(JSON.stringify(["email-code", flow.purpose, flow.userId, flow.sessionId, flow.email, code]));
}

function emailSessionArgs(flow: AuthFlow) {
  return { p_session: flow.sessionId, p_user: flow.userId, p_email: flow.email, p_operation: flow.purpose };
}

async function deliverCode(email: string, code: string, method: "password" | "google") {
  const apiKey = process.env.OCTEWE_EMAIL_API_KEY;
  const from = process.env.OCTEWE_EMAIL_FROM;
  if (!apiKey || !from) throw Error("Email delivery is unavailable");
  const endpoint = process.env.OCTEWE_EMAIL_API_URL || "https://api.resend.com/emails";
  const result = await fetch(endpoint, {
    method: "POST",
    headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json", "Idempotency-Key": randomUUID() },
    body: JSON.stringify({ from, to: [email], ...signInEmail(code, method) }),
    cache: "no-store",
    signal: AbortSignal.timeout(7000),
  });
  if (!result.ok) throw Error("Email delivery is unavailable");
}

export async function sendSessionCode(flow: AuthFlow) {
  if (flow.purpose !== "password" && flow.purpose !== "google") throw new Error("Invalid sign-in method.");
  const retry = await quota("send", flow.email);
  if (retry) return retry;
  const code = String(randomInt(100000, 1000000));
  const { data, error } = await authRpcClient().rpc("octewe_issue_email_challenge", {
    ...emailSessionArgs(flow), p_digest: codeDigest(flow, code),
  });
  if (error || !Number.isSafeInteger(data) || data < 0) throw Error("Unable to issue email challenge");
  if (data > 0) return data as number;
  await deliverCode(flow.email, code, flow.purpose);
  return 0;
}

export async function verifySessionCode(flow: AuthFlow, code: string) {
  const retry = await quota("verify", flow.email);
  if (retry) return { retry, verified: false };
  const { data, error } = await authRpcClient().rpc("octewe_redeem_email_challenge", {
    ...emailSessionArgs(flow), p_digest: codeDigest(flow, code),
  });
  if (error || typeof data !== "boolean") throw Error("Unable to verify email challenge");
  return { retry: 0, verified: data };
}

export async function confirmSignupSession(flow: AuthFlow) {
  const { data, error } = await authRpcClient().rpc("octewe_confirm_signup_session", {
    p_session: flow.sessionId, p_user: flow.userId, p_email: flow.email,
  });
  if (error || data !== true) throw Error("Unable to authorize verified signup");
}
