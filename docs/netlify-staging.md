# Private Netlify authentication staging

The approved auth baseline is `staging-auth-release-20261219` at `d3d7979`. Its hosting configuration targets Vercel. Use the separately reviewed `staging-auth-netlify-20261219` branch for Netlify. Both branches remain excluded from Vercel Git deployments. OCTEWE-STAGING (`suyasdiuwujyssndlrqq`) already has the three approved migrations and the waitlist bootstrap.

## Prepare and deploy after approval

1. In the dedicated Netlify Free project `octewe-auth-staging-20261219`, confirm **Project configuration → General → Visitor access → Project visibility** is **Private** for **Production and previews**. Only the team owner can view a private Free project. Under **Domain management**, confirm `staging.octewe.com` is the primary domain, DNS verification has cleared and HTTPS presents a valid certificate. Keep the default Netlify hostname as an alias and use the custom domain for auth testing.
2. Confirm the names and scopes below in the site's environment. Keep all production credentials out of the site. In **OCTEWE-STAGING → Authentication → URL Configuration**, confirm **Site URL** is exactly `https://staging.octewe.com` and the allowlist contains `https://staging.octewe.com/auth/callback`. Keep signup confirmation, OTP templates and SMTP configured. Do not add wildcard or deployment-alias redirects.
3. Approve the exact Netlify commit for publication and separately approve the first private deployment. Before publishing, confirm the site is disconnected from Git or its builds are stopped. Once approved, connect GitHub repository `abhishekoctewe-svg/OCTEWE` with `staging-auth-netlify-20261219` as the sole production branch. Disable branch deploys and pull-request Deploy Previews. Recheck visibility before enabling builds. Connecting a repository can trigger the first build.
4. Allow the locked build command in `netlify.toml` to run through Netlify's automatic Next.js adapter on Node 22. Netlify calls the site's primary deploy the `production` context. Check the deploy SHA and successful staging guard before testing. The guard uses read-only GETs with the two configured Supabase keys and logs only the variable names on failure.

## Environment variables

Use dedicated staging values in the site's primary deploy context. The seven required dashboard values and the configured Google flag below are sufficient. The Supabase reference is pinned in the guard. The older reference variable remains optional and must agree with that pin if present.

| Name | Configure |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://suyasdiuwujyssndlrqq.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | OCTEWE-STAGING publishable key |
| `SUPABASE_AUTH_LIMITER_KEY` | Named OCTEWE-STAGING secret API key |
| `OCTEWE_AUTH_HMAC_KEY` | Independent staging secret of at least 32 characters |
| `OCTEWE_AUTH_ORIGIN` | `https://staging.octewe.com` |
| `OCTEWE_EMAIL_API_KEY` | Existing staging Resend API key |
| `OCTEWE_EMAIL_FROM` | Exact verified staging Resend sender |
| `OCTEWE_GOOGLE_AUTH_ENABLED` | `false`. The build configuration also sets it to `false`. |

`OCTEWE_EMAIL_API_URL` can stay unset for the official Resend endpoint. Leave `OPENAI_API_KEY` unset. Keep the required server variables available to both build and Functions, and the two `NEXT_PUBLIC_` names available at build time. Netlify supplies `NETLIFY`, `SITE_NAME`, `CONTEXT`, `BRANCH`, and `URL`. Use site-level values and do not override Netlify metadata.

## Acceptance after deployment

1. From a signed-out browser and a fresh HTTP client with no Netlify session, test the default hostname, custom hostname and deploy permalink. Probe `/`, `/login`, `/auth/callback`, `/dashboard` and direct empty POSTs to `/auth/session`, `/api/waitlist` and `/api/generate-catalog`. Also test any actual direct `/.netlify/functions/` routes listed by the deploy. Expect Netlify sign-in or access denial before Octewe responds. A redirect to the custom hostname must terminate at the Netlify access gate. An empty-site or missing-route 404 does not prove protection.
2. Sign in to Netlify as the owner and use the custom hostname. Verify login and signup load, Google is absent or denied, the callback stays on the custom origin, and cross-origin auth POSTs are denied. Check that workspace pages and AI APIs still enforce the coming-soon restriction. Treat a public response on any alias or function route as a failed deployment.
3. After separate live-email approval, use synthetic staging accounts to test signup OTP, password login OTP and password recovery. Check resend cooldown, incorrect and expired codes, replay rejection, safe redirects, secure cookies, refresh and logout, and account/session isolation. Confirm direct API requests cannot bypass verification. Keep Google, paid AI and marketplace automation disabled.

## Rollback after approval

If the first deploy fails, stop builds and keep both visibility scopes Private. If an accepted private deploy already exists, lock publishing first, then use **Deploys → accepted deploy → Publish Deploy**. Recheck access denial on the aliases and the exact previously accepted SHA. If access protection fails and no safe rollback exists, stop testing and have the founder take the staging site offline. The approved database migrations stay in place throughout.
