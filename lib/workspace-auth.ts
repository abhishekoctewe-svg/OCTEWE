import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export const getVerifiedWorkspaceUser = cache(async () => {
  const supabase = await createClient();
  return supabase.auth.getUser();
});
