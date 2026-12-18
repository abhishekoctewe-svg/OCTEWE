import type { Metadata } from "next";
import AuthForm from "@/components/auth/auth-form";
import { authDestination } from "@/lib/auth-flow";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Octewe account.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error } = await searchParams;
  return <AuthForm mode="login" next={authDestination(next)} initialError={typeof error === "string" ? error : undefined} />;
}
