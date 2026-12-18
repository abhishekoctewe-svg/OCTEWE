import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthForm from "@/components/auth/auth-form";
import { authDestination, mobileOnboardingPath, needsMobileVerification } from "@/lib/auth-flow";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Verify your mobile number" };

export default async function MobileOnboardingPage({ searchParams }: PageProps<"/auth/mobile">) {
  const next = authDestination((await searchParams).next);
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  if (!needsMobileVerification(user)) redirect(next);
  return <AuthForm key={mobileOnboardingPath(next)} mode="onboarding" next={next} />;
}
