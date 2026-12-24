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
  assert.equal(isWorkspaceRestricted({ NODE_ENV: "development" }), false);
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
