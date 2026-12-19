import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { parseEnv } from "node:util";

const productionRef = "wujsvmmpibzeswtkuhss";
const productionHosts = new Set(["octewe.com", "www.octewe.com"]);
const file = process.argv[2];
const preview = file === "--preview";
const stagingBranch = "staging-auth-release-20261219";

function checkStaging(env) {
  const issues = [];
  const ref = env.OCTEWE_STAGING_SUPABASE_REF;
  if (!/^[a-z0-9]{20}$/.test(ref ?? "") || ref === productionRef) {
    issues.push("OCTEWE_STAGING_SUPABASE_REF must identify a separate Supabase project.");
  }
  if (env.NEXT_PUBLIC_SUPABASE_URL !== `https://${ref}.supabase.co` || ref === productionRef) {
    issues.push("NEXT_PUBLIC_SUPABASE_URL must match that staging project exactly.");
  }

  const origin = URL.canParse(env.OCTEWE_AUTH_ORIGIN ?? "") ? new URL(env.OCTEWE_AUTH_ORIGIN) : null;
  if (origin?.protocol !== "https:" || origin.origin !== env.OCTEWE_AUTH_ORIGIN ||
    productionHosts.has(origin.hostname.replace(/[.]$/, "")) || /(?:^|[.])(?:example|invalid|localhost)$/.test(origin.hostname)) {
    issues.push("OCTEWE_AUTH_ORIGIN must be the exact approved staging HTTPS origin.");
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
  if (!env.OCTEWE_EMAIL_API_KEY?.trim()) issues.push("OCTEWE_EMAIL_API_KEY is required for the approved delivery test.");
  if (!env.OCTEWE_EMAIL_FROM?.trim()) issues.push("OCTEWE_EMAIL_FROM must be the approved staging sender.");
  if (!["false", "true"].includes(env.OCTEWE_GOOGLE_AUTH_ENABLED)) {
    issues.push("OCTEWE_GOOGLE_AUTH_ENABLED must be false or true for the approved staging test.");
  }
  return issues;
}

if (!file || [".env", ".env.local", ".env.production", ".env.production.local"].includes(basename(file))) {
  console.error("Pass a separate staging environment file, such as .env.staging.local.");
  process.exitCode = 1;
} else {
  let issues;
  try {
    const env = preview ? process.env : parseEnv(readFileSync(file, "utf8"));
    issues = checkStaging(env);
    if (preview && (env.VERCEL_ENV !== "preview" || env.VERCEL_GIT_COMMIT_REF !== stagingBranch)) {
      issues.unshift("This release may build only in the dedicated Vercel Preview branch.");
    }
  } catch {
    issues = ["Could not read the staging configuration."];
  }
  if (issues.length) {
    issues.forEach((issue) => console.error(issue));
    process.exitCode = 1;
  } else {
    console.log("Staging configuration passed local checks. Confirm credential ownership in the staging provider dashboards.");
  }
}
