# Private Netlify authentication staging

This is a founder-only Netlify Free site for `staging-auth-netlify-20261219`, based on the approved auth release. The staging database is `OCTEWE-STAGING` (`suyasdiuwujyssndlrqq)). The database is already migrated. The Vercel deployment interlock covers both staging branches.

## Before authorizing a deployment

1. Create a dedicated empty Netlify Free project. Use `octewe-auth-staging-20261219` if the name is available. Set **Project configuration → General → Visitor access → Project visibility** to **Private** for both **Production and previews**. On Free, the team owner is the sole viewer. Keep the Netlify-provided hostname and leave DNS alone.
2. Use only the variables below in the dedicated project's environment. Confirm both Supabase keys belong to OCTEWE-STAGING in its dashboard. The build guard validates key format and target, but it cannot verify credential ownership or the Netlify visibility setting.
3. In **OCTEWE-STAGING → Authentication → URL Configuration**, set **Site URL** to `https://octewe-auth-staging-20261219.netlify.app` and replace the old staging callback with exactly `https://octewe-auth-staging-20261219.netlify.app/auth/callback`. If the proposed site name is unavailable, use the actual stable Netlify site origin in both entries and in `OCTEWE_AUTH_ORIGIN`. Keep email confirmation, OTP templates and SMTP as configured. The existing signup and recovery flows submit codes in the app.
4. Wait for separate approval before publishing the branch or triggering a deploy. When authorized, connect the existing repository with `staging-auth-netlify-20261219` as the only build branch and disable other branch deploys and pull-request previews. Netlify calls the site's primary deploy the **Production** context. Here that context belongs to the private staging site. Netlify's automatic OpenNext adapter runs the Next.js build on Node 22 and uses the build major for its Node functions. Keep the repository guard active.

## Environment variables

Set the following on the dedicated site for its primary deploy. Only the two `NEXT_PUBLIC_` variables go into the browser.

| Name | Configure |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://suyasdiuwujyssndlrqq.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | OCTEWE-STAGING publishable key |
| `SUPABASE_AUTH_LIMITER_KEY` | Named OCTEWE-STAGING secret API key |
| `OCTEWE_STAGING_SUPABASE_REF` | `suyasdiuwujyssndlrqq` |
| `OCTEWE_AUTH_HMAC_KEY` | Independent, securely generated staging secret of at least 32 characters |
| `OCTEWE_AUTH_ORIGIN` | Exact stable Netlify HTTPS origin, with no trailing slash |
| `OCTEWE_EMAIL_API_KEY` | Existing staging Resend API key |
| `OCTEWE_EMAIL_FROM` | Exact approved staging Resend sender |
| `OCTEWE_EMAIL_API_URL` | Optional. Leave unset for the official Resend endpoint. |
| `OCTEWE_GOOGLE_AUTH_ENABLED` | Already set to `false` by the build configuration. |
| `OPENAI_API_KEY` | Leave unset. |

Netlify supplies `NETLIFY`, `CONTEXT`, `BRANCH` and `URL` automatically. Do not override them.

## First protected acceptance check

After deployment approval, use a signed-out browser and a fresh direct HTTP client against the stable hostname and any generated deployment URL. Check the home page, login, callback, a protected page and a direct API POST. Expect Netlify's access denial before the request reaches Octewe. Stop if an anonymous request reaches the app. Then use the owner's Netlify login to verify the app's redirects, secure cookies, sign-out and production-mode workspace restrictions with synthetic accounts. Obtain separate live-email approval before tests that send OTPs. Google and paid AI remain disabled.
