import type { SupabaseClient } from "@supabase/supabase-js";

export async function emailSessionStatus(client: SupabaseClient) {
  const { data, error } = await client.rpc("octewe_email_session_status");
  if (error) return "unavailable";
  if (data === "verified" || data === "profile" || data === "pending") return data;
  return "missing";
}
