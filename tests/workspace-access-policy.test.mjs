import assert from "node:assert/strict";
import test from "node:test";
import { generationKey, isWorkspaceRestricted } from "../lib/workspace-access-policy.ts";

const staging = {
  NODE_ENV: "production",
  OCTEWE_STAGING_WORKSPACE_ENABLED: "true",
  NEXT_PUBLIC_SUPABASE_URL: "https://suyasdiuwujyssndlrqq.supabase.co",
  OCTEWE_AUTH_ORIGIN: "https://staging.octewe.com",
};

test("private staging opens only the prelaunch gate", () => {
  assert.equal(isWorkspaceRestricted(staging), false);
  assert.equal(isWorkspaceRestricted({ NODE_ENV: "production" }), true);
  assert.equal(isWorkspaceRestricted({}), true);
  assert.equal(isWorkspaceRestricted({ NODE_ENV: "development" }), true);
  assert.equal(isWorkspaceRestricted({ NODE_ENV: "development", OCTEWE_AUTH_ORIGIN: "http://localhost:3000", NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54721" }), false);
});

for (const [name, value] of Object.entries(staging)) {
  if (name === "NODE_ENV") continue;
  test(name + " must match exactly", () => {
    for (const candidate of [undefined, "", value + "/", value.toUpperCase(), "false"]) {
      assert.equal(isWorkspaceRestricted({ ...staging, [name]: candidate }), true);
    }
  });
  test(name + " independently prevents paid generation", () => {
    assert.equal(generationKey({ [name]: value, OPENAI_API_KEY: "fixture" }), undefined);
  });
}

test("production origins stay restricted even with the workspace flag", () => {
  assert.equal(isWorkspaceRestricted({ ...staging, OCTEWE_AUTH_ORIGIN: "https://www.octewe.com" }), true);
  assert.equal(generationKey({ OPENAI_API_KEY: "fixture" }), "fixture");
});

test("invalid runtime modes cannot enable a hosted workspace", () => {
  for (const NODE_ENV of [undefined, "", "test", "development", "preview"]) {
    assert.equal(isWorkspaceRestricted({ ...staging, NODE_ENV }), true);
  }
});

test("server and Edge bindings agree and missing inputs fail closed", () => {
  const original = process.env;
  const previous = globalThis.Netlify;
  try {
    process.env = { ...staging };
    assert.equal(isWorkspaceRestricted(), false);
    delete process.env.OCTEWE_AUTH_ORIGIN;
    delete process.env.OCTEWE_STAGING_WORKSPACE_ENABLED;
    assert.equal(isWorkspaceRestricted(), true);
    globalThis.Netlify = { env: { get: key => staging[key] } };
    assert.equal(isWorkspaceRestricted(), false);
    process.env.OCTEWE_STAGING_WORKSPACE_ENABLED = "false";
    assert.equal(isWorkspaceRestricted(), true);
    assert.equal(generationKey(), undefined);
  } finally {
    process.env = original;
    if (previous === undefined) delete globalThis.Netlify;
    else globalThis.Netlify = previous;
  }
});

test("OTP destinations preserve only approved workspace routes", async () => {
  const { authDestination, authStepPath } = await import("../lib/auth-flow.ts");
  for (const next of [undefined, "/coming-soon", "//external.invalid", "https://external.invalid", "/dashboard?next=/login"]) {
    assert.equal(authDestination(next), "/dashboard");
    assert.equal(authStepPath("verify", next), "/auth/verify?next=%2Fdashboard");
  }
  assert.equal(authDestination("/shipping-optimizer"), "/shipping-optimizer");
  assert.equal(authStepPath("profile", "/account-settings"), "/auth/profile?next=%2Faccount-settings");
});
