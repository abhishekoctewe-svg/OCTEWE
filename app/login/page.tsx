import type { Metadata } from "next";
import AuthForm from "@/components/auth/auth-form";
import { authDestination } from "@/lib/auth-flow";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Octewe account.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error, reset } = await searchParams;
  return <AuthForm mode="login" next={authDestination(next)} googleEnabled={process.env.OCTEWE_GOOGLE_AUTH_ENABLED === "true"} initialError={error === "google" ? "Google sign-in couldn’t be completed. Please try again." : error === "confirmation" ? "Sign in or request a new email verification code." : undefined}
    initialMessage={reset === "success" ? "Password updated. Sign in with your new password." : undefined} />;
}
