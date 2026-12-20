const stagingBranch = "staging-auth-netlify-20261219";
const stagingRef = "suyasdiuwujyssndlrqq";
const netlifyOrigin = /^https:\/\/[a-z0-9]+(?:-[a-z0-9]+)*\.netlify\.app$/;

export function checkNetlifyStaging(env) {
  const issues = [];

  if (env.NETLIFY !== "true" || env.CONTEXT !== "production" || env.BRANCH !== stagingBranch) {
    issues.push("Build only the dedicated staging branch on the primary deploy of the private Netlify project.");
  }
  if (env.OCTEWE_STAGING_SUPABASE_REF !== stagingRef ||
      env.NEXT_PUBLIC_SUPABASE_URL !== `https://${stagingRef}.supabase.co`) {
    issues.push("The Supabase project reference and API URL must match the approved staging project.");
  }
  if (!netlifyOrigin.test(env.OCTEWE_AUTH_ORIGIN ?? "") ||
      env.OCTEWE_AUTH_ORIGIN !== env.URL) {
    issues.push("OCTEWE_AUTH_ORIGIN must exactly match the primary HTTPS netlify.app site URL.");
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
  return issues;
}

if (import.meta.main) {
  const issues = checkNetlifyStaging(process.env);
  if (issues.length) {
    issues.forEach((issue) => console.error(issue));
    process.exitCode = 1;
  } else {
    console.log("Netlify staging build guard passed.");
  }
}
