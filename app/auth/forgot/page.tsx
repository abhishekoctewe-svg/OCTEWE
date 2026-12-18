import type { Metadata } from "next";
import AuthForm from "@/components/auth/auth-form";
import { authDestination } from "@/lib/auth-flow";

export const metadata: Metadata = { title: "Reset your password" };

export default async function ForgotPage({ searchParams }: PageProps<"/auth/forgot">) {
  return <AuthForm mode="forgot" next={authDestination((await searchParams).next)} />;
}
