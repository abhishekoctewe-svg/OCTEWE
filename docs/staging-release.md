# Octewe staging release

The local release branch is `staging-auth-release-20261219`, based on authentication checkpoint `7e68a50`. It includes the auth follow-up, runtime-only AI key checks, and staging preparation. The working legal drafts, Shipping Optimizer changes, local Supabase port changes and unrelated marketing edits stay in the development worktree. The existing workspace gate remains active in production-mode builds. Google remains off in Production.

The founder reports that the dedicated staging Supabase project, API and SMTP credentials, SMTP templates and Vercel Standard Deployment Protection are set up. The branch scope, stable origin, live delivery and hosted protection still require verification. Keep the staging project reference and credentials in their designated stores. No test here needs the production values.

## Branch and protected preview

There is no local remote-tracking ref for the new staging branch. Vercel’s connected repository cannot offer a branch that exists only in a local worktree. The hosted branch list was not queried. If other expected remote branches are also missing, check the connected repository owner/name and the Git integration’s repository access in the dashboard before reconnecting anything.

Only after separate approval to publish the branch:

1. Confirm the Vercel project is `octewe`. Leave its Production Git branch, Production variables and both aliases on `octewe-coming-soon` as they are. Confirm the exact Git repository matches the local remote. Check the release commit and branch status before publication.
2. Confirm the branch's first commit includes `vercel.json` with Git deployments disabled specifically for `staging-auth-release-20261219`. This is the first-push interlock. Vercel normally creates Preview deployments on pushes to non-production branches. If the project has additional build hooks or CI deployments, pause their staging trigger before publishing. [Vercel Git deployments](https://vercel.com/docs/git)
3. From the staging worktree, after approval, publish only that ref using `git push -u origin staging-auth-release-20261219`. Keep the deployment interlock in effect. Confirm the selector now offers the branch, the Production branch is unchanged, and no preview build was triggered.
4. Scope the eight app variables and `OCTEWE_STAGING_SUPABASE_REF` to the approved preview. Use the isolated project's URL, distinct staging keys, and the exact staging HTTPS origin without a trailing slash. The ref is a validation value. Use `docs/auth-staging.env.example` as a checklist. Local validation is `node scripts/check-auth-staging.mjs .env.staging.local`; do not use the production environment file. The preview build runs the same validation plus project/origin pairing and the exact branch and environment checks. It cannot prove that the keys were issued by the selected project. Confirm that in the provider dashboards.
5. Resolve the exact protected stable preview origin before sending auth traffic. Use the Vercel-generated branch URL shown in the project or a separately approved staging hostname. Never guess a generated URL. Set the same origin in Supabase staging Site URL and Vercel Preview `OCTEWE_AUTH_ORIGIN`. Allow the exact `/auth/callback` path when starting the Google test. If Vercel only exposes the stable URL after the first build, authorize a protected discovery build with a separate fail-closed configuration before serving authentication, or approve an explicit staging hostname first. Verify protection on any custom alias independently. [Vercel Deployment Protection](https://vercel.com/docs/deployment-protection) · [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
6. Obtain separate deploy approval once branch scope, staging database, origin and protection are verified. In a reviewed follow-up commit, remove only the staging branch entry under `git.deploymentEnabled` and keep the preview build validation. The approved push of that follow-up can trigger the first staging deployment. Keep OpenAI, Turnstile and Google unset or disabled as appropriate for the first canary. Google uses a separate testing OAuth client and approval.

## Empty Supabase staging project

Use a fresh, provider-initialized Supabase project. Its managed Auth schemas and API roles are provisioned by Supabase. The sequence expects an empty **application** schema, with no imported accounts, backup rows or production policies. Confirm the target ref in the staging dashboard before approving SQL. Do not run the waitlist bootstrap against production.

| Order | File | Purpose |
| --- | --- | --- |
| 1 | `supabase/migrations/20261125233023_octewe_api_rate_limits.sql` | Quota table and authenticated quota RPC |
| 2 | `supabase/migrations/20261218090000_octewe_auth_otp_limits.sql` | Service-only OTP abuse controls |
| 3 | `supabase/migrations/20261218110000_octewe_email_session_gate.sql` | Session-bound proof, private tables and quota gate |
| 4 | `supabase/staging/empty-project-waitlist.sql` | Staging-only waitlist, with email-column insert permission and RLS |

After remote migration approval, use the supported Supabase migration workflow for the three versioned files, explicitly targeting the staging ref. Review the dry-run output before applying, confirm the migration ledger, then apply the standalone waitlist bootstrap separately in the staging SQL Editor. The bootstrap intentionally fails if a waitlist table already exists. Apply only after confirming it is an empty application schema. Run `tests/auth-otp-quota.sql`, `tests/auth-email-gate.sql` and `tests/auth-staging-db.sql` on approved staging only. The tests roll back synthetic rows. Confirm that direct API privileges match the SQL grants, including an insert-only waitlist and service-only OTP RPCs. Do not seed other workspace tables for the auth rehearsal.

## Acceptance checklist

First test protection in a clean browser and a new curl process with no Vercel cookies or bypass header. The browser must see Vercel’s sign-in challenge on the preview homepage and login page. Repeat the checks against every approved alias and direct API path. A challenge or redirect to Vercel authentication is expected. A public app page or Octewe JSON response indicates the request reached the app and fails the protection check.

```sh
curl -sS -o /dev/null -w '%{http_code}\n' "$STAGING_ORIGIN/"
curl -sS -o /dev/null -w '%{http_code}\n' "$STAGING_ORIGIN/login"
curl -sS -o /dev/null -w '%{http_code}\n' -H 'Content-Type: application/json' \
  -d '{}' "$STAGING_ORIGIN/api/ai-images/generate"
```

Then use the authorized Vercel browser session and two synthetic Octewe identities. Keep recipient addresses, codes, cookies and provider tokens out of logs and screenshots. Record only outcome, browser, and delivery timing.

- [ ] After Vercel sign-in, verify the Octewe login renders. The local legal drafts remain unpublished. The workspace redirects unauthenticated users, and direct requests to protected APIs are denied.
- [ ] With approval for named recipients, sign up with a synthetic address and verify via the six-digit SMTP message. Before verification, check direct dashboard and tool API denial. Confirm the valid code grants only the issuing session proof.
- [ ] Check a wrong and an already-used code, a resend inside 60 seconds, and expiry after five minutes. Confirm legitimate resend works after the cooldown. Spread these cases across synthetic inboxes rather than exhausting the shared application send budget.
- [ ] Sign in with a password and verify the additional code sent via Resend API, including usable HTML and text versions. Reload and reopen the browser tab to check the session. A second browser session for the same user and a separate account must each verify independently.
- [ ] Complete password recovery via the six-digit SMTP code. Confirm the old password fails, the user UUID stays the same, and the prior workspace session loses access. Check logout and a subsequent protected request.
- [ ] For the separately approved Google window, use only the staging OAuth client and named users. Test cancel behavior, the exact callback, PKCE, the additional email code, and any profile completion. Disable the staging flag after testing if that window expires. Production remains disabled.
- [ ] In the production-mode preview, a verified user reaches `/coming-soon`. Tool APIs stay closed. Check Secure cookies and private no-store response headers without saving their values. Repeat the protected/unverified checks in the local development fixture to distinguish session proof from the production gate.
- [ ] Review aggregate delivery failures and throttling. Obtain founder acceptance of the tested commit and environment. Stop for any unexpected exposure, wrong target, delivery failure or access grant.

## Rollback

Keep the live landing project and its aliases untouched throughout staging. If a preview fails, keep deployment protection in place, stop test delivery, disable staging Google if relevant, and suspend that branch’s deployment trigger under separate approval. Redeploy or promote only a separately approved known-good **staging** build. Treat any reset or inverse migration as a separate approval. Empty staging can be rebuilt from a pristine, approved staging baseline after preserving evidence. The production rollback plan and backups are independent of this rehearsal.
