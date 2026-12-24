const stagingBranch = "staging-auth-netlify-20261219";
const stagingRef = "suyasdiuwujyssndlrqq";
const stagingSupabaseUrl = `https://${stagingRef}.supabase.co`;
const stagingSite = "octewe-auth-staging-20261219";
const stagingOrigin = "https://staging.octewe.com";

export function checkNetlifyStaging(env) {
  const issues = [];

  if (env.NETLIFY !== "true" || env.SITE_NAME !== stagingSite || env.CONTEXT !== "production" ||
      env.BRANCH !== stagingBranch || env.PULL_REQUEST === "true" || env.NETLIFY_PREVIEW_SERVER === "true") {
    issues.push("Build only the dedicated staging branch on the primary deploy of the private Netlify project.");
  }
  if (env.NEXT_PUBLIC_SUPABASE_URL !== stagingSupabaseUrl ||
      (env.OCTEWE_STAGING_SUPABASE_REF !== undefined && env.OCTEWE_STAGING_SUPABASE_REF !== stagingRef)) {
    issues.push("The Supabase project reference and API URL must match the approved staging project.");
  }
  if (env.OCTEWE_AUTH_ORIGIN !== stagingOrigin || env.URL !== stagingOrigin) {
    issues.push("OCTEWE_AUTH_ORIGIN and the Netlify primary URL must both match the approved HTTPS staging domain.");
  }
  if (env.NETLIFY_NEXT_PLUGIN_SKIP === "true") {
    issues.push("The Netlify Next.js adapter must remain enabled.");
  }
  if (!/^sb_publishable_\S+$/.test(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "")) {
    issues.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be a staging publishable key.");
  }
  if (!/^sb_secret_\S+$/.test(env.SUPABASE_AUTH_LIMITER_KEY ?? "")) {
    issues.push("SUPABASE_AUTH_LIMITER_KEY must be a staging server secret key.");
  }
  if ((env.OCTEWE_AUTH_HMAC_KEY?.trim().length ?? 0) < 32) {
    issues.push("OCTEWE_AUTH_HMAC_KEY must be an independent staging secret of at least 32 characters.");
  }
  if (!env.OCTEWE_EMAIL_API_KEY?.trim() || !env.OCTEWE_EMAIL_FROM?.trim()) {
    issues.push("Configure the approved staging email API key and sender.");
  }
  if (env.OCTEWE_EMAIL_API_URL && env.OCTEWE_EMAIL_API_URL !== "https://api.resend.com/emails") {
    issues.push("Leave OCTEWE_EMAIL_API_URL unset or use the official Resend endpoint.");
  }
  if (env.OCTEWE_GOOGLE_AUTH_ENABLED !== "false" || env.OPENAI_API_KEY?.trim()) {
    issues.push("Google authentication must be disabled and OPENAI_API_KEY must be unset.");
  }
  if (env.OCTEWE_STAGING_WORKSPACE_ENABLED !== "true") {
    issues.push("Enable the workspace only for the approved private staging release.");
  }

  return issues;
}

export async function verifyStagingSupabaseKeys(env, request = fetch) {
  // The Auth settings endpoint authenticates API keys at the gateway and returns no user records.
  const labels = ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_AUTH_LIMITER_KEY"];
  const accepted = await Promise.all(labels.map(async (name) => {
    try {
      const response = await request(`${stagingSupabaseUrl}/auth/v1/settings`, {
        headers: { apikey: env[name] },
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      });
      await response.body?.cancel();
      return response.status === 200;
    } catch {
      return false;
    }
  }));
  return labels.filter((_, index) => !accepted[index])
    .map((name) => `${name} could not be verified by the staging Supabase gateway.`);
}

if (import.meta.main) {
  const issues = checkNetlifyStaging(process.env);
  if (!issues.length) issues.push(...await verifyStagingSupabaseKeys(process.env));
  if (issues.length) {
    issues.forEach((issue) => console.error(issue));
    process.exitCode = 1;
  } else {
    console.log("Netlify staging build guard passed.");
  }
}
