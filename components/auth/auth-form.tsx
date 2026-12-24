"use client";

import { type ClipboardEvent, type FormEvent, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import ThemeSwitcher from "@/components/theme-switcher";
import { authDestination } from "@/lib/auth-flow";
import styles from "./auth-form.module.css";

type Mode = "login" | "signup" | "forgot" | "verify" | "reset" | "profile" | "expired";
type SessionResponse = {
  error?: string;
  message?: string;
  next?: string;
  authorizationUrl?: string;
  retryAfter?: number;
  delivery?: "unavailable" | "wait" | "requested";
};

async function sessionRequest(payload: object): Promise<SessionResponse> {
  const response = await fetch("/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = await response.json();
  if (!response.ok && !result.error) return { error: "Unable to continue. Please try again." };
  return result;
}

export function AuthSignOut() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function signOut() {
    setPending(true);
    setError("");
    try {
      const result = await sessionRequest({ action: "sign-out" });
      if (result.next) {
        window.location.replace(result.next);
        return;
      }
      setError(result.error || "Unable to sign out. Please try again.");
    } catch {
      setError("Unable to sign out. Please try again.");
    }
    setPending(false);
  }
  return <div>
    <button type="button" className={styles.textButton} disabled={pending} onClick={signOut}>{pending ? "Signing out…" : "Sign out"}</button>
    {error && <p className={styles.error} role="alert">{error}</p>}
  </div>;
}

const captchaSiteKey = process.env.NEXT_PUBLIC_OCTEWE_TURNSTILE_SITE_KEY;
type Turnstile = {
  render(element: HTMLElement, options: {
    sitekey: string;
    callback: (token: string) => void;
    "expired-callback": () => void;
    "error-callback": () => void;
    theme: "auto";
    size: "flexible";
  }): string;
  reset(id: string): void;
  remove(id: string): void;
};

function SecurityCheck({ onToken, reset }: { onToken: (value: string) => void; reset: number }) {
  const root = useRef<HTMLDivElement>(null);
  const widget = useRef<{ api: Turnstile; id: string } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!captchaSiteKey) return;
    const win = window as Window & { turnstile?: Turnstile };
    const sitekey = captchaSiteKey;
    function render() {
      if (!root.current || !win.turnstile || widget.current) return;
      const api = win.turnstile;
      widget.current = { api, id: api.render(root.current, {
        sitekey, callback: onToken, "expired-callback": () => onToken(""),
        "error-callback": () => { onToken(""); setFailed(true); }, theme: "auto", size: "flexible",
      }) };
    }
    function onError() { setFailed(true); }

    let script = document.querySelector<HTMLScriptElement>("script[data-octewe-turnstile]");
    if (!script) {
      script = document.createElement("script");
      script.dataset.octeweTurnstile = "";
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      document.head.append(script);
    }
    script.addEventListener("load", render);
    script.addEventListener("error", onError);
    render();
    return () => {
      script.removeEventListener("load", render);
      script.removeEventListener("error", onError);
      if (widget.current) widget.current.api.remove(widget.current.id);
      widget.current = null;
      onToken("");
    };
  }, [onToken]);

  useEffect(() => {
    if (reset && widget.current) widget.current.api.reset(widget.current.id);
  }, [reset]);

  return <div><div ref={root} />{failed && <p className={styles.help} role="status">The security check couldn’t load. Reload the page to try again.</p>}</div>;
}

const copy: Record<Mode, { title: string; description: string; button: string }> = {
  login: { title: "Sign in to Octewe", description: "Use your email and password, then verify a code sent to your inbox.", button: "Sign in" },
  signup: { title: "Create your account", description: "Enter your details. We’ll send a code to confirm your email.", button: "Create account" },
  forgot: { title: "Reset your password", description: "Enter your email to request a password reset code.", button: "Send reset code" },
  verify: { title: "Check your email", description: "Enter the six-digit code sent to", button: "Verify code" },
  reset: { title: "Set a new password", description: "Choose a new password for your Octewe account.", button: "Update password" },
  profile: { title: "Complete your profile", description: "Add your name and a contact number to finish setting up your Google account.", button: "Save and continue" },
  expired: { title: "Verify your email", description: "Start a new sign-in to request a verification code for this session.", button: "" },
};

const actions = { login: "password", signup: "signup", forgot: "forgot", verify: "verify", reset: "reset", profile: "profile", expired: "" };

function CodeInputs({ digits, onDigits }: { digits: string[]; onDigits: (digits: string[]) => void }) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => { inputs.current[0]?.focus(); }, []);

  function change(index: number, raw: string) {
    const value = raw.replace(/\D/g, "");
    const next = [...digits];
    const target = value.length === 6 ? 0 : index;
    if (!value) next[index] = "";
    else value.slice(0, 6 - target).split("").forEach((digit, offset) => { next[target + offset] = digit; });
    onDigits(next);
    if (value) inputs.current[Math.min(target + value.length, 5)]?.focus();
  }

  function paste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    change(index, event.clipboardData.getData("text"));
  }

  return <fieldset className={styles.field}>
    <legend>Verification code</legend>
    <div className={styles.codeGrid}>
      {digits.map((digit, index) => <input key={index} ref={(node) => { inputs.current[index] = node; }}
        value={digit} aria-label={`Digit ${index + 1} of 6`} type="text" inputMode="numeric"
        autoComplete={index === 0 ? "one-time-code" : "off"} onFocus={(event) => event.target.select()}
        onChange={(event) => change(index, event.target.value)} onPaste={(event) => paste(index, event)}
        onKeyDown={(event) => {
          if (event.key === "Backspace" && !digit && index > 0) inputs.current[index - 1]?.focus();
          if (event.key === "ArrowLeft" && index > 0) inputs.current[index - 1]?.focus();
          if (event.key === "ArrowRight" && index < 5) inputs.current[index + 1]?.focus();
        }} />)}
    </div>
  </fieldset>;
}

function GoogleIcon() {
  return <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#4285f4" d="M46 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h12.3a10.5 10.5 0 0 1-4.6 6.9V41H39c4.3-3.9 7-9.7 7-16.5Z" />
    <path fill="#34a853" d="M24 47c6.2 0 11.4-2 15-6l-7.3-5.6a13.9 13.9 0 0 1-20.6-7.3H3.5v5.8A23 23 0 0 0 24 47Z" />
    <path fill="#fbbc05" d="M11.1 28.1a13.8 13.8 0 0 1 0-8.2v-5.8H3.5a23 23 0 0 0 0 19.8l7.6-5.8Z" />
    <path fill="#ea4335" d="M24 10.8c3.4 0 6.4 1.2 8.8 3.4l6.5-6.5A22 22 0 0 0 24 1 23 23 0 0 0 3.5 14.1l7.6 5.8a13.7 13.7 0 0 1 12.9-9.1Z" />
  </svg>;
}

export default function AuthForm({ mode, next = authDestination(undefined), initialError, initialMessage, initialName, maskedEmail, verificationPurpose, retrySeconds = 0, googleEnabled = false }: {
  mode: Mode;
  next?: string;
  initialError?: string;
  initialMessage?: string;
  initialName?: string;
  maskedEmail?: string;
  verificationPurpose?: string;
  retrySeconds?: number;
  googleEnabled?: boolean;
}) {
  const [digits, setDigits] = useState(Array<string>(6).fill(""));
  const [visible, setVisible] = useState(false);
  const [countryCode, setCountryCode] = useState("+91");
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(retrySeconds);
  const [message, setMessage] = useState(initialMessage || "");
  const [error, setError] = useState(initialError || "");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaReset, setCaptchaReset] = useState(0);
  const inFlight = useRef(false);
  const source = copy[mode];
  const login = mode === "login";
  const signup = mode === "signup";
  const verify = mode === "verify";
  const contactFields = signup || mode === "profile";
  const confirmPassword = signup || mode === "reset";
  const captcha = !!captchaSiteKey && (login || signup || mode === "forgot" ||
    (verify && (verificationPurpose === "signup" || verificationPurpose === "recovery")));

  useEffect(() => {
    if (!retry) return;
    const timer = window.setTimeout(() => setRetry(retry - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [retry]);

  async function run(action: string, fields: object = {}) {
    if (inFlight.current) return;
    const sendCaptcha = captcha && action !== "google";
    if (sendCaptcha && !captchaToken) {
      setError("Complete the security check and try again.");
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await sessionRequest({ action, next, ...fields, ...(sendCaptcha ? { captchaToken } : {}) });
      if (result.authorizationUrl) {
        window.location.assign(result.authorizationUrl);
        return;
      }
      if (result.next) {
        const target = new URL(result.next, window.location.origin);
        if (result.delivery === "wait" || result.delivery === "unavailable") target.searchParams.set("delivery", result.delivery);
        window.location.replace(target.href);
        return;
      }
      if (result.retryAfter) setRetry(result.retryAfter);
      if (result.message) setMessage(result.message);
      if (result.error) setError(result.error);
      if (!result.error && action === "resend") setDigits(Array<string>(6).fill(""));
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      if (sendCaptcha) {
        setCaptchaToken("");
        setCaptchaReset((value) => value + 1);
      }
      inFlight.current = false;
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setError("");

    if (contactFields) {
      const fullName = String(fields.fullName || "").trim();
      const rawPhone = String(fields.phone || "").trim();
      const localPhone = rawPhone.replace(/[\s()-]/g, "");

      if (fullName.length < 2) {
        setError("Please enter your full name.");
        document.getElementById("auth-name")?.focus();
        return;
      }

      const phone = localPhone.startsWith("+")
        ? localPhone
        : countryCode + localPhone;

      if (!/^\+[1-9]\d{7,14}$/.test(phone) ||
          (phone.startsWith("+91") && !/^\+91[6-9]\d{9}$/.test(phone))) {
        setError(phone.startsWith("+91")
          ? "Please enter a valid 10-digit Indian mobile number."
          : "Please enter a valid mobile number with country code.");
        document.getElementById("auth-phone")?.focus();
        return;
      }

      fields.phone = phone;
      fields.fullName = fullName;
    }

    if (confirmPassword) {
      const password = String(fields.password || "");
      if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
        setError("Use at least 8 characters and no more than 72 bytes for your password.");
        document.getElementById("auth-password")?.focus();
        return;
      }
    }
    if (confirmPassword && fields.password !== fields.confirmPassword) {
      setError("The passwords don’t match.");
      return;
    }
    void run(actions[mode], verify ? { code: digits.join("") } : fields);
  }

  return <main className={styles.page}>
    <header className={styles.header}>
      <Link href="/" aria-label="Octewe home" className={styles.brand}>
        <Image src="/octewe-mark.png" alt="" width={32} height={31} />
        <span className="octewe-wordmark">octewe</span>
      </Link>
      <ThemeSwitcher />
    </header>
    <div className={styles.layout}>
      <section className={styles.card} aria-labelledby="auth-title">
        <h1 id="auth-title">{source.title}</h1>
        <p className={styles.description}>{source.description}{verify && <> <strong>{maskedEmail}</strong>.</>}</p>

        {mode !== "expired" && <form className={styles.form} method="post" onSubmit={submit} aria-busy={busy}>
          {verify && <CodeInputs digits={digits} onDigits={setDigits} />}
          {contactFields && <>
            <div className={styles.field}>
              <label htmlFor="auth-name">Full name</label>
              <input id="auth-name" name="fullName" autoComplete="name" defaultValue={initialName}
                minLength={2} maxLength={100} placeholder="Your full name" required />
            </div>
            <div className={styles.field}>
              <label htmlFor="auth-phone">Mobile number</label>
              <div className={styles.phoneField}>
                <select
                  aria-label="Country calling code"
                  value={countryCode}
                  onChange={(event) => setCountryCode(event.target.value)}
                >
                  <option value="+91">IN +91</option>
                  <option value="+1">US/CA +1</option>
                  <option value="+44">UK +44</option>
                  <option value="+61">AU +61</option>
                  <option value="+971">UAE +971</option>
                  <option value="+65">SG +65</option>
                  <option value="+64">NZ +64</option>
                </select>
                <input id="auth-phone" name="phone" type="tel"
                  autoComplete="tel-national" aria-describedby="phone-note"
                  placeholder={countryCode === "+91" ? "10-digit mobile number" : "Mobile number"}
                  maxLength={40} required />
              </div>
              <p id="phone-note" className={styles.help}>For contact information only. No SMS verification. Other countries can enter their full international number.</p>
            </div>
          </>}
          {(login || signup || mode === "forgot") && <div className={styles.field}>
            <label htmlFor="auth-email">Email address</label>
            <input id="auth-email" name="email" type="email" autoComplete={login ? "username" : "email"} maxLength={254} placeholder="you@example.com" required />
          </div>}
          {(login || confirmPassword) && <div className={styles.field}>
            <label htmlFor="auth-password">Password</label>
            <div className={styles.passwordField}>
              <input id="auth-password" name="password" type={visible ? "text" : "password"}
                autoComplete={login ? "current-password" : "new-password"} minLength={confirmPassword ? 8 : undefined} required />
              <button type="button" aria-controls="auth-password" aria-pressed={visible}
                aria-label={visible ? "Hide password" : "Show password"}
                  onClick={() => setVisible(!visible)}>
                  <svg width="19" height="19" viewBox="0 0 24 24"
                    fill="none" stroke="currentColor" strokeWidth="1.7"
                    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
                    <circle cx="12" cy="12" r="3" />
                    {visible && <path d="m3 3 18 18" />}
                  </svg>
                </button>
            </div>
          </div>}
          {confirmPassword && <div className={styles.field}>
            <label htmlFor="auth-confirm">Confirm password</label>
            <input id="auth-confirm" name="confirmPassword" type={visible ? "text" : "password"} autoComplete="new-password" minLength={8} required />
          </div>}
          {login && <Link className={styles.forgot} href={`/auth/forgot?next=${encodeURIComponent(next)}`}>Forgot password?</Link>}
          {captcha && <SecurityCheck onToken={setCaptchaToken} reset={captchaReset} />}
          {error && <p className={styles.error} role="alert">{error}</p>}
          {message && <p className={styles.success} role="status">{message}</p>}
          <button className={styles.primary} type="submit" disabled={busy || (verify && digits.join("").length !== 6)}>
            {busy ? "Please wait…" : source.button}
          </button>
        </form>}

        {verify && <div className={styles.codeActions}>
          <Link href="/login" className={styles.textButton}>Back to sign in</Link>
          <button type="button" className={styles.textButton} disabled={busy || retry > 0} onClick={() => void run("resend")}>
            {retry ? `Resend in ${retry}s` : "Resend code"}
          </button>
        </div>}
        {(login || signup) && <>
          {googleEnabled && <>
            <div className={styles.divider}><span>or</span></div>
            <button type="button" className={styles.secondary} disabled={busy} onClick={() => void run("google")}><GoogleIcon /> Continue with Google</button>
          </>}
          <p className={styles.alternative}>{signup ? "Already have an account?" : "New to Octewe?"}{" "}
            <Link href={`${signup ? "/login" : "/signup"}?next=${encodeURIComponent(next)}`}>{signup ? "Sign in" : "Create an account"}</Link>
          </p>
        </>}
        {(mode === "forgot" || mode === "expired") && <p className={styles.alternative}><Link href="/login">Back to sign in</Link></p>}
        {mode === "profile" && <div className={styles.alternative}><AuthSignOut /></div>}
      </section>
    </div>
  </main>;
}
