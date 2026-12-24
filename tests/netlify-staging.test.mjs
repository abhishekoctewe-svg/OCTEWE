import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { checkNetlifyStaging, verifyStagingSupabaseKeys } from "../scripts/check-netlify-staging.mjs";

const origin = "https://staging.octewe.com";
const env = {
  NETLIFY: "true",
  SITE_NAME: "octewe-auth-staging-20261219",
  CONTEXT: "production",
  BRANCH: "staging-auth-netlify-20261219",
  URL: origin,
  OCTEWE_AUTH_ORIGIN: origin,
  NEXT_PUBLIC_SUPABASE_URL: "https://suyasdiuwujyssndlrqq.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_synthetic_fixture",
  SUPABASE_AUTH_LIMITER_KEY: "sb_secret_synthetic_fixture",
  OCTEWE_AUTH_HMAC_KEY: "synthetic-fixture-not-a-deployed-key",
  OCTEWE_EMAIL_API_KEY: "synthetic-email-fixture",
  OCTEWE_EMAIL_FROM: "Octewe <auth@example.invalid>",
  OCTEWE_GOOGLE_AUTH_ENABLED: "false",
  OCTEWE_STAGING_WORKSPACE_ENABLED: "true",
};

test("accepts the dedicated Netlify staging configuration", () => {
  assert.deepEqual(checkNetlifyStaging(env), []);
  assert.deepEqual(checkNetlifyStaging({ ...env, OCTEWE_EMAIL_API_URL: "https://api.resend.com/emails" }), []);
  assert.deepEqual(checkNetlifyStaging({ ...env, OCTEWE_STAGING_SUPABASE_REF: "suyasdiuwujyssndlrqq" }), []);
});

const rejected = {
  "missing workspace flag": {
    OCTEWE_STAGING_WORKSPACE_ENABLED: undefined
  },
  "disabled workspace flag": {
    OCTEWE_STAGING_WORKSPACE_ENABLED: "false"
  },
  "invalid workspace flag": {
    OCTEWE_STAGING_WORKSPACE_ENABLED: "yes"
  },

  "other platform": { NETLIFY: "" },
  "other site": { SITE_NAME: "another-netlify-site" },
  "other branch": { BRANCH: "main" },
  "original Vercel branch": { BRANCH: "staging-auth-release-20261219" },
  "pull request preview": { CONTEXT: "deploy-preview" },
  "pull request on the primary context": { PULL_REQUEST: "true" },
  "Netlify Preview Server": { NETLIFY_PREVIEW_SERVER: "true" },
  "production Supabase": {
    OCTEWE_STAGING_SUPABASE_REF: "wujsvmmpibzeswtkuhss",
    NEXT_PUBLIC_SUPABASE_URL: "https://wujsvmmpibzeswtkuhss.supabase.co",
  },
  "mismatched Supabase URL": { NEXT_PUBLIC_SUPABASE_URL: "https://wujsvmmpibzeswtkuhss.supabase.co" },
  "mismatched optional Supabase reference": { OCTEWE_STAGING_SUPABASE_REF: "wujsvmmpibzeswtkuhss" },
  "production origin": { URL: "https://www.octewe.com", OCTEWE_AUTH_ORIGIN: "https://www.octewe.com" },
  "insecure origin": { URL: origin.replace("https:", "http:"), OCTEWE_AUTH_ORIGIN: origin.replace("https:", "http:") },
  "origin with a path": { URL: `${origin}/login`, OCTEWE_AUTH_ORIGIN: `${origin}/login` },
  "different Netlify origin": { OCTEWE_AUTH_ORIGIN: "https://other-site.netlify.app" },
  "default domain as primary": { URL: "https://octewe-auth-staging-20261219.netlify.app" },
  "disabled Next.js adapter": { NETLIFY_NEXT_PLUGIN_SKIP: "true" },
  "missing server key": { SUPABASE_AUTH_LIMITER_KEY: "" },
  "server key in public config": { NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: env.SUPABASE_AUTH_LIMITER_KEY },
  "missing auth secret": { OCTEWE_AUTH_HMAC_KEY: "" },
  "missing delivery key": { OCTEWE_EMAIL_API_KEY: "" },
  "other delivery endpoint": { OCTEWE_EMAIL_API_URL: "https://other-mail.example.invalid/emails" },
  "Google enabled": { OCTEWE_GOOGLE_AUTH_ENABLED: "true" },
  "OpenAI configured": { OPENAI_API_KEY: "synthetic-openai-fixture" },
};

for (const [name, overrides] of Object.entries(rejected)) {
  test(`rejects ${name}`, () => {
    assert.notEqual(checkNetlifyStaging({ ...env, ...overrides }).length, 0);
  });
}

test("checks both keys only against the read-only staging Auth gateway", async () => {
  const keys = [];
  const issues = await verifyStagingSupabaseKeys(env, async (url, options) => {
    assert.equal(url, "https://suyasdiuwujyssndlrqq.supabase.co/auth/v1/settings");
    assert.equal(options.method ?? "GET", "GET");
    assert.equal(options.redirect, "error");
    assert.deepEqual(Object.keys(options.headers), ["apikey"]);
    keys.push(options.headers.apikey);
    return new Response(null, { status: 200 });
  });
  assert.deepEqual(issues, []);
  assert.deepEqual(keys, [env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, env.SUPABASE_AUTH_LIMITER_KEY]);
});

test("fails on a rejected key or gateway error without leaking key values", async () => {
  const issues = await verifyStagingSupabaseKeys(env, async (_url, { headers }) => {
    if (headers.apikey === env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return new Response(null, { status: 401 });
    throw new Error(headers.apikey);
  });
  assert.deepEqual(issues, [
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY could not be verified by the staging Supabase gateway.",
    "SUPABASE_AUTH_LIMITER_KEY could not be verified by the staging Supabase gateway.",
  ]);
});

test("build command exits nonzero without printing supplied values", () => {
  const script = fileURLToPath(new URL("../scripts/check-netlify-staging.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [script], {
    env: { ...env, OPENAI_API_KEY: rejected["OpenAI configured"].OPENAI_API_KEY },
    encoding: "utf8",
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /OPENAI_API_KEY must be unset/);
  assert.doesNotMatch(result.stdout + result.stderr, /synthetic-/);
});
