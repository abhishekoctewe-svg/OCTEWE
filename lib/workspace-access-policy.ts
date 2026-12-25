const stagingOrigin = "https://staging.octewe.com";
const stagingUrl = "https://suyasdiuwujyssndlrqq.supabase.co";

// Next inlines direct reads of NODE_ENV and the public project URL. Private
// flags stay runtime-only. Netlify Edge also exposes Functions scope via env.get.
function workspaceEnvironment() {
  const edge = (globalThis as typeof globalThis & {
    Netlify?: { env?: { get(key: string): string | undefined } };
  }).Netlify?.env;
  return {
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    OCTEWE_AUTH_ORIGIN: process.env.OCTEWE_AUTH_ORIGIN ?? edge?.get("OCTEWE_AUTH_ORIGIN"),
    OCTEWE_STAGING_WORKSPACE_ENABLED: process.env.OCTEWE_STAGING_WORKSPACE_ENABLED ??
      edge?.get("OCTEWE_STAGING_WORKSPACE_ENABLED"),
  };
}

export function isWorkspaceRestricted(env: Record<string, string | undefined> = workspaceEnvironment()): boolean {
  const production = env.NODE_ENV === "production";
  const enabled = env.OCTEWE_STAGING_WORKSPACE_ENABLED === "true";
  const project = env.NEXT_PUBLIC_SUPABASE_URL === stagingUrl;
  const origin = env.OCTEWE_AUTH_ORIGIN === stagingOrigin;
  if ((env.NODE_ENV === "development" || env.NODE_ENV === "test") &&
      env.OCTEWE_STAGING_WORKSPACE_ENABLED === undefined &&
      /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(env.NEXT_PUBLIC_SUPABASE_URL ?? "") &&
      /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(env.OCTEWE_AUTH_ORIGIN ?? "")) return false;

  const restricted = !(production && enabled && project && origin);
  if (restricted && (project || (origin && enabled))) {
    console.warn("Staging workspace gate", { production, enabled, project, origin });
  }
  return restricted;
}

// A runtime-only credential must never activate paid generation on staging.
export function generationKey(env: Record<string, string | undefined> = { ...workspaceEnvironment(), OPENAI_API_KEY: process.env.OPENAI_API_KEY }) {
  if (
    env.OCTEWE_STAGING_WORKSPACE_ENABLED === "true" ||
    env.NEXT_PUBLIC_SUPABASE_URL === stagingUrl ||
    env.OCTEWE_AUTH_ORIGIN === stagingOrigin
  ) return undefined;

  return env.OPENAI_API_KEY?.trim();
}
