import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { emailSessionStatus } from "@/lib/email-session";

export const getVerifiedWorkspaceUser = cache(async () => {
  const supabase = await createClient();
  const result = await supabase.auth.getUser();
  if (result.error || !result.data.user) return result;
  if (await emailSessionStatus(supabase) !== "verified") {
    return { data: { user: null }, error: new Error("Email verification required.") };
  }
  return result;
});
