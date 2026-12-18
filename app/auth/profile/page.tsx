import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthForm from "@/components/auth/auth-form";
import { authDestination, authStepPath } from "@/lib/auth-flow";
import { emailSessionStatus } from "@/lib/email-session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Complete your profile" };

export default async function AuthProfilePage({ searchParams }: PageProps<"/auth/profile">) {
  const next = authDestination((await searchParams).next);
  const client = await createClient();
  const status = await emailSessionStatus(client);
  if (status === "verified") redirect(next);
  if (status !== "profile") redirect(authStepPath("verify", next));
  const { data: { user } } = await client.auth.getUser();
  if (!user) redirect("/login");
  const name = [user.user_metadata.full_name, user.user_metadata.name].find((value): value is string => typeof value === "string" && value.trim() !== "");
  return <AuthForm mode="profile" next={next} initialName={name?.slice(0, 100)} />;
}
