import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { checkNetlifyStaging } from "../scripts/check-netlify-staging.mjs";

const origin = "https://octewe-auth-staging-20261219.netlify.app";
const env = {
  NETLIFY: "true",
  CONTEXT: "production",
  BRANCH: "staging-auth-netlify-20261219",
  URL: origin,
  OCTEWE_AUTH_ORIGIN: origin,
  OCTEWE_STAGING_SUPABASE_REF: "suyasdiuwujyssndlrqq",
  NEXT_PUBLIC_SUPABASE_URL: "https://suyasdiuwujyssndlrqq.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_synthetic_fixture",
  SUPABASE_AUTH_LIMITER_KEY: "sb_secret_synthetic_fixture",
  OCTEWE_AUTH_HMAC_KEY: "synthetic-fixture-not-a-deployed-key",
  OCTEWE_EMAIL_API_KEY: "synthetic-email-fixture",
  OCTEWE_EMAIL_FROM: "Octewe <auth@example.invalid>",
  OCTEWE_GOOGLE_AUTH_ENABLED: "false",
};

test("accepts the dedicated Netlify staging configuration", () => {
  assert.deepEqual(checkNetlifyStaging(env), []);
  assert.deepEqual(checkNetlifyStaging({ ...env, OCTEWE_EMAIL_API_URL: "https://api.resend.com/emails" }), []);
});

const rejected = {
  "other platform": { NETLIFY: "" },
  "other branch": { BRANCH: "main" },
  "pull request preview": { CONTEXT: "deploy-preview" },
  "production Supabase": {
    OCTEWE_STAGING_SUPABASE_REF: "wujsvmmpibzeswtkuhss",
    NEXT_PUBLIC_SUPABASE_URL: "https://wujsvmmpibzeswtkuhss.supabase.co",
  },
  "mismatched Supabase URL": { NEXT_PUBLIC_SUPABASE_URL: "https://wujsvmmpibzeswtkuhss.supabase.co" },
  "production origin": { URL: "https://www.octewe.com", OCTEWE_AUTH_ORIGIN: "https://www.octewe.com" },
  "insecure origin": { URL: origin.replace("https:", "http:"), OCTEWE_AUTH_ORIGIN: origin.replace("https:", "http:") },
  "origin with a path": { URL: `${origin}/login`, OCTEWE_AUTH_ORIGIN: `${origin}/login` },
  "different Netlify origin": { OCTEWE_AUTH_ORIGIN: "https://other-site.netlify.app" },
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
