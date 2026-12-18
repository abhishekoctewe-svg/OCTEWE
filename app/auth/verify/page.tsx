import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AuthForm from "@/components/auth/auth-form";
import { authDestination, authStepPath, maskEmail } from "@/lib/auth-flow";
import { otpCookie, readFlow, remainingResendSeconds } from "@/lib/auth-otp";
import { emailSessionStatus } from "@/lib/email-session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Verify your email" };

export default async function VerifyPage({ searchParams }: PageProps<"/auth/verify">) {
  const params = await searchParams;
  const flow = readFlow((await cookies()).get(otpCookie)?.value);
  if (!flow) {
    const client = await createClient();
    const status = await emailSessionStatus(client);
    if (status === "profile") redirect(authStepPath("profile", params.next));
    if (status === "verified") redirect(authDestination(params.next));
    return <AuthForm mode="expired" next={authDestination(params.next)} />;
  }
  return <AuthForm mode={flow.purpose === "reset" ? "reset" : "verify"} next={flow.next}
    maskedEmail={maskEmail(flow.email)} verificationPurpose={flow.purpose}
    retrySeconds={remainingResendSeconds(flow)}
    initialError={params.delivery === "unavailable" ? "The code couldn’t be sent. Wait a minute and try again." : undefined}
    initialMessage={params.delivery === "wait" ? "Please wait before requesting another code." : undefined} />;
}
