import type { Metadata } from "next";
import AuthForm from "@/components/auth/auth-form";
import { authDestination } from "@/lib/auth-flow";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create your Octewe account.",
};

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  return <AuthForm mode="signup" next={authDestination((await searchParams).next)} googleEnabled={process.env.OCTEWE_GOOGLE_AUTH_ENABLED === "true"} />;
}
