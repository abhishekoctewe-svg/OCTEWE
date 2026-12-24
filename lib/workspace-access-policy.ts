export function isWorkspaceRestricted(
  env = process.env
): boolean {
  if (env.NODE_ENV === "development" || env.NODE_ENV === "test") return false;
  if (env.NODE_ENV !== "production") return true;

  const approvedStaging =
    env.OCTEWE_STAGING_WORKSPACE_ENABLED === "true" &&
    env.NEXT_PUBLIC_SUPABASE_URL ===
      "https://suyasdiuwujyssndlrqq.supabase.co" &&
    env.OCTEWE_AUTH_ORIGIN ===
      "https://staging.octewe.com";

  return !approvedStaging;
}

// A runtime-only credential must never activate paid generation on staging.
export function generationKey(env = process.env) {
  if (
    env.OCTEWE_STAGING_WORKSPACE_ENABLED === "true" ||
    env.NEXT_PUBLIC_SUPABASE_URL === "https://suyasdiuwujyssndlrqq.supabase.co" ||
    env.OCTEWE_AUTH_ORIGIN === "https://staging.octewe.com"
  ) return undefined;

  return env.OPENAI_API_KEY?.trim();
}
