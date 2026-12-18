"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ThemeSwitcher from "@/components/theme-switcher";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AuthFormProps = {
  mode: "login" | "signup";
};

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isLogin = mode === "login";

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("error") === "confirmation") {
      setError("Your confirmation link could not be verified. Request a fresh confirmation email below.");
    }
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    const supabase = createClient();
    const normalizedEmail = email.trim().toLowerCase();

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

        if (error) throw error;

        const requestedNext = new URLSearchParams(window.location.search).get("next");
        const defaultNext =
          process.env.NODE_ENV === "production"
            ? "/coming-soon"
            : "/dashboard";

        const allowedRoutes = [
          "/dashboard",
          "/catalog-generator",
          "/shipping-optimizer",
          "/ai-images",
          "/product-details",
          "/coming-soon",
        ];

        const next =
          requestedNext && allowedRoutes.includes(requestedNext)
            ? requestedNext
            : defaultNext;

        router.replace(next);
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/coming-soon`,
          },
        });

        if (error) throw error;

        if (data.session) {
          router.replace("/coming-soon");
          router.refresh();
        } else {
          setMessage("Account created. Check your email to confirm your account. If the link expires, request a fresh one below.");
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function resendConfirmation() {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError("Enter your email address first.");
      return;
    }

    setResending(true);
    setError("");
    setMessage("");

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: normalizedEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/coming-soon`,
        },
      });

      if (error) throw error;

      setMessage("If this account can receive a confirmation email, a fresh link has been requested. Check your inbox.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to resend the email. Please try again.");
    } finally {
      setResending(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-[var(--workspace)] px-5 pb-12 pt-20">
      <div className="absolute right-5 top-5 z-50 sm:right-8 sm:top-8">
        <ThemeSwitcher />
      </div>
      <div className="w-full max-w-md">
        <Link href="/" className="mb-10 block text-center font-[var(--font-manrope)] text-3xl font-bold tracking-tight text-[color:var(--foreground)]">
          octewe<span className="text-[color:var(--feature-text-3285a5)]">.</span>
        </Link>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 shadow-sm sm:p-10">
          <p className="mb-2 text-sm font-medium text-[color:var(--feature-text-3285a5)]">
            {isLogin ? "WELCOME BACK" : "GET STARTED"}
          </p>

          <h1 className="font-[var(--font-lora)] text-3xl font-semibold text-[color:var(--foreground)]">
            {isLogin ? "Sign in to Octewe" : "Create your account"}
          </h1>

          <p className="mt-3 text-sm leading-6 text-[color:var(--muted)]">
            {isLogin
              ? "Sign in to continue to your Octewe account."
              : "Create your account to get ready for the Octewe launch."}
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium text-[color:var(--foreground)]">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--card)] px-4 py-3 text-sm text-[color:var(--foreground)] outline-none transition focus:border-[#3285A5] focus:ring-2 focus:ring-[#3285A5]/15"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium text-[color:var(--foreground)]">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete={isLogin ? "current-password" : "new-password"}
                required
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--card)] px-4 py-3 text-sm text-[color:var(--foreground)] outline-none transition focus:border-[#3285A5] focus:ring-2 focus:ring-[#3285A5]/15"
              />
            </div>

            {error && (
              <p role="alert" className="rounded-lg bg-[var(--danger-soft)] p-3 text-sm text-[color:var(--danger)]">
                {error}
              </p>
            )}

            {message && (
              <p role="status" className="rounded-lg bg-[#3285A5]/10 p-3 text-sm text-[color:var(--foreground)]">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || resending}
              className="w-full rounded-lg bg-[#20242A] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#3285A5] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Please wait..." : isLogin ? "Sign in" : "Create account"}
            </button>
          </form>

          <button
            type="button"
            onClick={resendConfirmation}
            disabled={resending || loading}
            className="mt-4 w-full text-center text-sm font-semibold text-[color:var(--feature-text-3285a5)] hover:underline disabled:opacity-60"
          >
            {resending ? "Requesting new email..." : "Resend confirmation email"}
          </button>

          <p className="mt-7 text-center text-sm text-[color:var(--muted)]">
            {isLogin ? "New to Octewe?" : "Already have an account?"}{" "}
            <Link
              href={isLogin ? "/signup" : "/login"}
              className="font-semibold text-[color:var(--feature-text-3285a5)] hover:underline"
            >
              {isLogin ? "Create an account" : "Sign in"}
            </Link>
          </p>
        </section>

        <p className="mt-6 text-center text-xs text-[color:var(--muted)]">
          © {new Date().getFullYear()} Octewe. All rights reserved.
        </p>
      </div>
    </main>
  );
}
