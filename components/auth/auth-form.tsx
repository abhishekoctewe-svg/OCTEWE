"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import ThemeSwitcher from "@/components/theme-switcher";
import { authDestination } from "@/lib/auth-flow";
import styles from "./auth-form.module.css";

type Mode = "login" | "signup" | "onboarding";
type SessionResponse = {
  error?: string;
  message?: string;
  next?: string;
  authorizationUrl?: string;
  retryAfter?: number;
  expired?: boolean;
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

export default function AuthForm({ mode, next = authDestination(undefined), initialError }: { mode: Mode; next?: string; initialError?: string }) {
  const [method, setMethod] = useState<"mobile" | "password">(initialError === "confirmation" ? "password" : "mobile");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deadline, setDeadline] = useState(0);
  const [clock, setClock] = useState(0);
  const [message, setMessage] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaReset, setCaptchaReset] = useState(0);
  const [error, setError] = useState(initialError === "confirmation"
    ? "That confirmation link couldn’t be verified. You can request a fresh one below."
    : initialError === "google" ? "Google sign-in couldn’t be completed. Please try again." : "");
  const inFlight = useRef(false);
  const otpInput = useRef<HTMLInputElement>(null);
  const onboarding = mode === "onboarding";
  const isSignup = mode === "signup";
  const password = method === "password";
  const retry = Math.max(0, Math.ceil((deadline - clock) / 1000));
  const requiresCaptcha = !!captchaSiteKey && (!onboarding || sent);

  useEffect(() => {
    if (!deadline) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setClock(now);
      if (now >= deadline) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [deadline]);

  useEffect(() => {
    if (sent) otpInput.current?.focus();
  }, [sent]);

  function resetForm() {
    setSent(false);
    setCode("");
    setDeadline(0);
    setMessage("");
    setError("");
  }

  async function run(action: string, fields: object = {}) {
    if (inFlight.current) return;
    const usesCaptcha = requiresCaptcha && ["password", "resend-email", "send", "resend"].includes(action);
    if (usesCaptcha && !captchaToken) {
      setError("Complete the security check and try again.");
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await sessionRequest({ action, mode, next, ...(usesCaptcha ? { captchaToken } : {}), ...fields });
      if (result.authorizationUrl || result.next) {
        window.location.assign(result.authorizationUrl || result.next!);
        return;
      }
      if (result.expired) resetForm();
      if (result.retryAfter) {
        const now = Date.now();
        setClock(now);
        setDeadline(now + result.retryAfter * 1000);
      }
      if (result.error) setError(result.error);
      else if (action === "send" || action === "resend") {
        setSent(true);
        setCode("");
        if (action === "resend") otpInput.current?.focus();
      }
      if (result.message) setMessage(result.message);
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      if (usesCaptcha) {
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
    void run(password ? "password" : sent ? "verify" : "send", fields);
  }

  const heading = sent ? "Enter your code" : onboarding ? "Verify your mobile number" : isSignup ? "Create your account" : "Sign in to Octewe";
  const subheading = sent ? `Enter the six-digit SMS code requested for ${phone}.`
    : onboarding ? "Add a verified mobile number to finish setting up your Google account."
    : isSignup ? "Verify your mobile number to get started."
    : password ? "Use your existing email and password." : "Use a one-time code sent to your mobile.";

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
        <h1 id="auth-title">{heading}</h1>
        <p className={styles.description}>{subheading}</p>

        {mode === "login" && !sent && <div className={styles.methods} role="group" aria-label="Sign-in method">
          <button type="button" aria-pressed={!password} disabled={busy} onClick={() => { setMethod("mobile"); resetForm(); }}>Mobile OTP</button>
          <button type="button" aria-pressed={password} disabled={busy} onClick={() => { setMethod("password"); resetForm(); }}>Email &amp; password</button>
        </div>}

        <form key={sent ? "code" : method} className={styles.form} method="post" onSubmit={submit} aria-busy={busy}>
          {sent ? <div className={styles.field}>
            <label htmlFor="auth-code">Verification code</label>
            <input ref={otpInput} id="auth-code" name="code" className={styles.otp} type="text" inputMode="numeric" autoComplete="one-time-code"
              pattern="[0-9]{6}" maxLength={6} placeholder="000000" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} required />
          </div> : <>
            {isSignup && <div className={styles.field}>
              <label htmlFor="auth-name">Full name</label>
              <input id="auth-name" name="fullName" type="text" autoComplete="name" maxLength={100} placeholder="Your full name" required />
            </div>}
            {(isSignup || password) && <div className={styles.field}>
              <label htmlFor="auth-email">{isSignup ? "Contact email" : "Email address"}</label>
              <input id="auth-email" name="email" type="email" autoComplete={password ? "username" : "email"} maxLength={254}
                aria-describedby={isSignup ? "contact-note" : undefined} placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
              {isSignup && <p id="contact-note" className={styles.help}>Used as contact information. It won’t be verified during mobile signup.</p>}
            </div>}
            {password ? <div className={styles.field}>
              <label htmlFor="auth-password">Password</label>
              <input id="auth-password" name="password" type="password" autoComplete="current-password" required />
            </div> : <div className={styles.field}>
              <label htmlFor="auth-phone">Mobile number</label>
              <input id="auth-phone" name="phone" type="tel" autoComplete="tel" aria-describedby="phone-note"
                placeholder="+91 98765 43210" maxLength={40} value={phone} onChange={(event) => setPhone(event.target.value)} required />
              <p id="phone-note" className={styles.help}>Include your country code, such as +91 for India.</p>
            </div>}
          </>}
          {requiresCaptcha && <SecurityCheck onToken={setCaptchaToken} reset={captchaReset} />}
          {error && <p className={styles.error} role="alert">{error}</p>}
          {message && <p className={styles.success} role="status">{message}</p>}
          <button className={styles.primary} type="submit" disabled={busy || (!sent && !password && retry > 0)}>
            {busy ? "Please wait…" : sent ? "Verify code" : password ? "Sign in" : retry ? `Try again in ${retry}s` : "Send verification code"}
          </button>
        </form>

        {sent ? <div className={styles.codeActions}>
          <button type="button" className={styles.textButton} disabled={busy} onClick={resetForm}>Change number</button>
          <button type="button" className={styles.textButton} disabled={busy || retry > 0} onClick={() => void run("resend")}>
            {retry ? `Resend in ${retry}s` : "Resend code"}
          </button>
        </div> : <>
          {password && <button type="button" className={styles.textButton} disabled={busy} onClick={() => void run("resend-email", { email })}>Resend confirmation email</button>}
          {!onboarding && <>
            <div className={styles.divider}><span>or</span></div>
            <button type="button" className={styles.secondary} disabled={busy} onClick={() => void run("google")}>
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#4285f4" d="M46 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h12.3a10.5 10.5 0 0 1-4.6 6.9V41H39c4.3-3.9 7-9.7 7-16.5Z" />
                <path fill="#34a853" d="M24 47c6.2 0 11.4-2 15-6l-7.3-5.6a13.9 13.9 0 0 1-20.6-7.3H3.5v5.8A23 23 0 0 0 24 47Z" />
                <path fill="#fbbc05" d="M11.1 28.1a13.8 13.8 0 0 1 0-8.2v-5.8H3.5a23 23 0 0 0 0 19.8l7.6-5.8Z" />
                <path fill="#ea4335" d="M24 10.8c3.4 0 6.4 1.2 8.8 3.4l6.5-6.5A22 22 0 0 0 24 1 23 23 0 0 0 3.5 14.1l7.6 5.8a13.7 13.7 0 0 1 12.9-9.1Z" />
              </svg>
              Continue with Google
            </button>
          </>}
        </>}
        <div className={styles.alternative}>{onboarding ? <AuthSignOut /> : <>
          {isSignup ? "Already have an account?" : "New to Octewe?"}{" "}
          <Link href={`${isSignup ? "/login" : "/signup"}?next=${encodeURIComponent(next)}`}>{isSignup ? "Sign in" : "Create an account"}</Link>
        </>}</div>
      </section>
    </div>
  </main>;
}
