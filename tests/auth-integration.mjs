import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import { createHmac, randomInt, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";

const app = "http://127.0.0.1:3111";
const provider = "http://127.0.0.1:3110";
const hmac = randomUUID() + randomUUID();
const env = {
  ...process.env, OCTEWE_AUTH_ORIGIN: app, OCTEWE_AUTH_HMAC_KEY: hmac,
  NEXT_PUBLIC_SUPABASE_URL: provider, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "fixture-public",
  SUPABASE_AUTH_LIMITER_KEY: "fixture-privileged", OCTEWE_EMAIL_API_KEY: "fixture-mail",
  OCTEWE_EMAIL_FROM: "Octewe <fixture@example.invalid>", OCTEWE_EMAIL_API_URL: provider + "/mail",
  OCTEWE_GOOGLE_AUTH_ENABLED: "true", NEXT_PUBLIC_OCTEWE_TURNSTILE_SITE_KEY: "",
  OPENAI_BASE_URL: provider + "/deny-openai",
};
delete env.OPENAI_API_KEY;
delete env.OPENAI_ADMIN_KEY;
const users = new Map(), sessions = new Map(), proofs = new Map(), nativeCodes = new Map(), delivery = new Map(), throttles = new Map();
const now = () => new Date().toISOString();
const newCode = () => String(randomInt(100000, 1000000));
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let fixtureTime = Date.now();
const calls = [];
function account(email, metadata = {}, google = false, confirmed = true) {
  const id = randomUUID(), provider = google ? "google" : "email";
  const user = { id, email, phone: "", aud: "authenticated", role: "authenticated", created_at: now(),
    email_confirmed_at: confirmed ? now() : undefined, user_metadata: metadata,
    app_metadata: { provider, providers: [provider] },
    identities: [{ id, user_id: id, identity_id: id, provider, identity_data: { email, email_verified: confirmed } }],
  };
  const entry = { user, password: "fixture legacy password" };
  users.set(email, entry);
  return entry;
}
const legacy = account("seller@example.invalid");
const google = account("google@example.invalid", { name: "Google Seller" }, true);
function newSession(user, method) {
  const id = randomUUID();
  const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
  const token = [b64({ alg: "HS256", typ: "JWT" }), b64({ sub: user.id, session_id: id,
    exp: Math.floor(Date.now() / 1000) + 3600, amr: [{ method }] }), "c2ln"].join(".");
  sessions.set(token, { id, user });
  return { access_token: token, refresh_token: randomUUID(), token_type: "bearer", expires_in: 3600, user };
}
const audit = [];
function reply(res, status, data) {
  res.writeHead(status, { "content-type": "application/json", "x-supabase-api-version": "2024-01-01" });
  res.end(JSON.stringify(data));
}
function native(email, type) { nativeCodes.set(type + email, { code: newCode(), expires: fixtureTime + 300000 }); }
function state(active) {
  const proof = active && proofs.get(active.id);
  if (!proof?.verified) return proof ? "pending" : "missing";
  if (proof.email !== active.user.email) return "missing";
  if (proof.operation === "google" && !active.user.user_metadata.contact_phone) return "profile";
  return "verified";
}
function handleRpc(req, res, path, body, active) {
  if (path === "octewe_email_session_status") return reply(res, 200, state(active));
  assert.equal(req.headers.apikey, "fixture-privileged");
  if (path === "consume_auth_otp_quota") {
    assert.match(body.p_subject, /^[0-9a-f]{64}$/);
    const key = body.p_operation + body.p_subject;
    const existing = throttles.get(key);
    if (body.p_operation === "send" && existing && fixtureTime - existing.last < 60000) return reply(res, 200, 60);
    if (body.p_operation === "verify" && existing?.count >= 5) return reply(res, 200, 300);
    throttles.set(key, { last: fixtureTime, count: (existing?.count || 0) + 1 });
    return reply(res, 200, 0);
  }
  const match = [...sessions.values()].find((s) => s.id === body.p_session && s.user.id === body.p_user && s.user.email === body.p_email);
  const existing = proofs.get(body.p_session);
  if (path === "octewe_confirm_signup_session") {
    if (!match || existing) return reply(res, 200, false);
    proofs.set(match.id, { email: body.p_email, verified: true, operation: "signup" });
    return reply(res, 200, true);
  }
  if (path === "octewe_issue_email_challenge") {
    if (!match || existing?.verified) return reply(res, 200, -1);
    if (existing && fixtureTime - existing.issued < 60000) return reply(res, 200, 60);
    proofs.set(match.id, { email: body.p_email, operation: body.p_operation, digest: body.p_digest, issued: fixtureTime, attempts: 0 });
    assert.match(body.p_digest, /^[0-9a-f]{64}$/);
    return reply(res, 200, 0);
  }
  if (path === "octewe_redeem_email_challenge") {
    if (!match || !existing || existing.verified || existing.email !== body.p_email ||
        existing.operation !== body.p_operation || existing.attempts >= 5 || fixtureTime - existing.issued >= 300000) return reply(res, 200, false);
    if (existing.digest !== body.p_digest) { existing.attempts++; return reply(res, 200, false); }
    existing.verified = true;
    existing.digest = null;
    return reply(res, 200, true);
  }
  return reply(res, 404, { message: "Unknown RPC" });
}
const mock = http.createServer(async (req, res) => {
  res.setHeader("access-control-allow-origin", app);
  if (req.method === "OPTIONS") {
    res.setHeader("access-control-allow-headers", req.headers["access-control-request-headers"] || "*");
    res.setHeader("access-control-allow-methods", "GET,POST,PUT,OPTIONS");
    res.writeHead(204); return res.end();
  }
  const url = new URL(req.url, provider);
  const token = req.headers.authorization?.replace(/^Bearer /, "");
  const active = sessions.get(token);
  let raw = "";
  for await (const part of req) raw += part;
  const body = raw ? JSON.parse(raw) : {};
  const path = url.pathname;
  calls.push(path);
  if (path.startsWith("/rest/v1/rpc/")) return handleRpc(req, res, path.split("/").at(-1), body, active);
  if (path === "/mail") {
    assert.equal(req.headers.authorization, "Bearer fixture-mail");
    assert.equal(body.subject, "Your Octewe sign-in code");
    const code = body.text.match(/\b[0-9]{6}\b/)?.[0];
    assert(code);
    assert(body.html.includes(`>${code}</p>`));
    assert(body.html.includes("bgcolor=\"#20242A\"") && body.html.includes("bgcolor=\"#FFFFFF\""));
    assert(body.html.includes("Team Octewe") && body.text.includes("Team Octewe"));
    assert(body.html.includes("five minutes") && body.text.includes("five minutes"));
    assert(body.html.includes(body.to[0] === google.user.email ? "Google sign-in" : "Verify your Octewe sign-in"));
    assert(!/<(?:img|a|script)\b/i.test(body.html));
    delivery.set(body.to[0], code);
    return reply(res, 200, { id: randomUUID() });
  }
  if (path === "/auth/v1/signup") {
    assert(!("phone" in body));
    const existing = users.get(body.email);
    if (existing) return reply(res, 200, { ...existing.user, id: randomUUID(), identities: [] });
    const entry = account(body.email, body.data, false, false);
    entry.password = body.password;
    native(body.email, "signup");
    return reply(res, 200, entry.user);
  }
  if (path === "/auth/v1/recover" || path === "/auth/v1/resend") {
    if (users.has(body.email)) native(body.email, path.endsWith("/recover") ? "recovery" : body.type);
    return reply(res, 200, {});
  }
  if (path === "/auth/v1/verify") {
    const key = body.type + body.email, otp = nativeCodes.get(key), entry = users.get(body.email);
    if (!entry || !otp || otp.code !== body.token || fixtureTime >= otp.expires) return reply(res, 403, { code: "otp_expired", message: "Invalid code" });
    nativeCodes.delete(key);
    entry.user.email_confirmed_at = now();
    return reply(res, 200, newSession(entry.user, body.type === "recovery" ? "recovery" : "otp"));
  }
  if (path === "/auth/v1/authorize") {
    const redirect = new URL(url.searchParams.get("redirect_to"));
    assert.equal(redirect.origin, app);
    redirect.searchParams.set("code", "fixture-google-authorization");
    res.writeHead(302, { location: redirect.href });
    return res.end();
  }
  if (path === "/auth/v1/token") {
    if (url.searchParams.get("grant_type") === "pkce" && body.auth_code === "fixture-google-authorization" && body.code_verifier) return reply(res, 200, newSession(google.user, "oauth"));
    const entry = users.get(body.email);
    if (entry && entry.password === body.password && entry.user.email_confirmed_at) return reply(res, 200, newSession(entry.user, "password"));
    return reply(res, 400, { code: "invalid_credentials", message: "Invalid login" });
  }
  if (path === "/auth/v1/user" && active) {
    if (req.method === "PUT") {
      if (body.data) Object.assign(active.user.user_metadata, body.data);
      if (body.password) users.get(active.user.email).password = body.password;
    }
    return reply(res, 200, active.user);
  }
  if (path === "/auth/v1/logout" && active) {
    const scope = url.searchParams.get("scope");
    audit.push(scope);
    for (const [key, session] of sessions) {
      if (key === token || (scope === "global" && session.user.id === active.user.id)) {
        sessions.delete(key); proofs.delete(session.id);
      }
    }
    return reply(res, 200, {});
  }
  return reply(res, 401, { code: "bad_jwt", message: "Fixture request denied" });
});
await new Promise((resolve) => mock.listen(3110, "127.0.0.1", resolve));

function jar() {
  const cookies = new Map();
  const request = async (path, body, origin = app) => {
    const headers = { cookie: [...cookies].map(([name, value]) => name + "=" + value).join("; ") };
    if (body !== undefined) Object.assign(headers, { "content-type": "application/json", origin });
    const response = await fetch(app + path, { method: body === undefined ? "GET" : "POST", headers,
      body: body === undefined ? undefined : JSON.stringify(body), redirect: "manual" });
    for (const cookie of response.headers.getSetCookie()) {
      const item = cookie.split(";")[0], eq = item.indexOf("="), name = item.slice(0, eq), value = item.slice(eq + 1);
      if (value) cookies.set(name, value); else cookies.delete(name);
    }
    return { status: response.status, cookies: response.headers.getSetCookie(), cache: response.headers.get("cache-control"),
      location: response.headers.has("location") ? new URL(response.headers.get("location"), app).href : null,
      body: response.headers.get("content-type")?.includes("json") ? await response.json() : await response.text() };
  };
  request.cookies = cookies;
  return request;
}
let work, browser;
try {
  const dev = process.argv.includes("--dev");
  if (!dev) {
    work = spawn(process.execPath, ["node_modules/next/dist/bin/next", "build", "--webpack"], { env, stdio: "inherit" });
    assert.equal(await new Promise((resolve) => work.on("exit", resolve)), 0, "fixture build failed");
  }
  const cwd = dev ? process.env.OCTEWE_AUTH_FIXTURE_DIR : process.cwd();
  if (dev && !cwd) throw Error("Set OCTEWE_AUTH_FIXTURE_DIR to an isolated copy for development testing.");
  work = spawn(process.execPath, ["node_modules/next/dist/bin/next", dev ? "dev" : "start", ...(dev ? ["--webpack"] : []), "-H", "127.0.0.1", "-p", "3111"],
    { cwd, env, stdio: "inherit" });
  for (let i = 0; ; i++) {
    if (await fetch(app + "/login").then((r) => r.ok).catch(() => false)) break;
    assert(i < 60, "Loopback site unavailable");
    await delay(250);
  }
  const endpoint = "/auth/session", signup = jar(), email = "new@example.invalid";
  const fields = { action: "signup", next: "/coming-soon", email, fullName: "Fixture Seller", phone: "+12025550110", password: "fixture signup password", confirmPassword: "fixture signup password" };
  assert.equal((await signup(endpoint, fields, "https://untrusted.invalid")).status, 403);
  assert.equal((await signup(endpoint, { ...fields, phone: "123" })).status, 400);
  assert.equal((await signup(endpoint, { ...fields, confirmPassword: "wrong" })).status, 400);
  assert.equal((await signup(endpoint, { ...fields, password: "é".repeat(37), confirmPassword: "é".repeat(37) })).status, 400);
  const started = await signup(endpoint, fields);
  assert.equal(started.status, 200);
  assert.match(started.cookies.find((cookie) => cookie.startsWith("octewe-email-flow=")), /HttpOnly/i);
  assert.equal(users.get(email).user.phone, "");
  assert.equal(users.get(email).user.user_metadata.contact_phone, fields.phone);
  assert.equal((await signup(endpoint, { action: "resend" })).status, 429);
  assert.match((await signup("/dashboard")).location, /\/login/);
  const signupCode = nativeCodes.get("signup" + email).code;
  assert.equal((await signup(endpoint, { action: "verify", code: signupCode })).body.next, "/dashboard");
  assert.equal((await signup("/coming-soon")).status, 200);
  assert.equal((await signup(endpoint, { action: "verify", code: signupCode })).status, 400);

  const password = { action: "password", email: legacy.user.email, password: legacy.password, next: "//external.invalid" };
  const login = jar();
  const bad = await login(endpoint, { ...password, password: "invalid" });
  const absent = await login(endpoint, { ...password, email: "missing@example.invalid" });
  assert.deepEqual(bad.body, absent.body);
  const pw = await login(endpoint, password);
  assert.match(pw.body.next, /^\/auth\/verify/);
  if (!dev) assert(pw.cookies.some((cookie) => /^sb-.*auth-token/i.test(cookie) && /; secure(?:;|$)/i.test(cookie)));
  const beforeProof = await login("/dashboard");
  assert.match(beforeProof.location, /\/auth\/verify/);
  assert.match(beforeProof.cache, /private, no-store/);
  const api = await login("/api/generate-catalog", {});
  assert.equal(api.status, 403);
  if (dev) assert.match(api.body.error, /Complete email verification/);
  const imageApi = await login("/api/ai-images/generate", {});
  assert.equal(imageApi.status, 403);
  if (dev) assert.match(imageApi.body.error, /Complete email verification/);
  let current = delivery.get(legacy.user.email);
  assert.equal((await login(endpoint, { action: "verify", code: current === "000000" ? "000001" : "000000" })).status, 400);
  assert.equal((await login(endpoint, { action: "resend" })).status, 429);
  fixtureTime += 301000;
  assert.equal((await login(endpoint, { action: "verify", code: current })).status, 400);
  assert.equal((await login(endpoint, { action: "resend" })).status, 200);
  current = delivery.get(legacy.user.email);
  const other = jar();
  const second = await other(endpoint, password);
  assert.equal(second.body.delivery, "wait");
  other.cookies.set("octewe-email-flow", login.cookies.get("octewe-email-flow"));
  assert.equal((await other(endpoint, { action: "verify", code: current })).status, 401);
  // The mock resets only the application-wide attempt bucket between independent scenarios.
  throttles.delete("verify" + createHmac("sha256", hmac).update("email:" + legacy.user.email).digest("hex"));
  assert.equal((await login(endpoint, { action: "verify", code: current })).body.next, "/dashboard");
  const dashboard = await login("/dashboard");
  if (dev) assert.equal(dashboard.status, 200);
  else {
    assert.equal(dashboard.status, 307);
    assert.equal(new URL(dashboard.location, app).pathname, "/coming-soon");
  }
  const missingImageKey = await login("/api/ai-images/generate", {});
  assert.equal(missingImageKey.status, dev ? 503 : 403);
  if (dev) {
    assert.equal(missingImageKey.body.error, "Image generation is temporarily unavailable.");
    const missingCatalogKey = await login("/api/generate-catalog", {
      product: { productName: "Fixture mug", genericName: "Mug", color: "White" },
    });
    assert.equal(missingCatalogKey.status, 503);
  }
  assert.equal((await login("/coming-soon")).status, 200);
  assert.match((await other("/dashboard")).location, /\/auth\/verify/);
  assert.match(await login("/coming-soon").then((r) => r.body), /seller@example.invalid/);

  const oauth = jar();
  const googleStart = await oauth(endpoint, { action: "google" });
  assert.match(googleStart.body.authorizationUrl, /code_challenge=/);
  const callback = await fetch(googleStart.body.authorizationUrl, { redirect: "manual" }).then((r) => r.headers.get("location"));
  assert.match((await oauth(callback.slice(app.length))).location, /\/auth\/verify/);
  assert.match((await oauth("/dashboard")).location, /\/auth\/verify/);
  assert.match((await oauth(endpoint, { action: "verify", code: delivery.get(google.user.email) })).body.next, /\/auth\/profile/);
  assert.match((await oauth("/dashboard")).location, /\/auth\/profile/);
  assert.equal((await oauth(endpoint, { action: "profile", fullName: "Google Seller", phone: "+12025550111" })).status, 200);
  assert.equal((await oauth("/coming-soon")).status, 200);

  fixtureTime += 61000;
  const recovery = jar();
  assert.equal((await recovery(endpoint, { action: "forgot", email: legacy.user.email })).status, 200);
  const recoveryCode = nativeCodes.get("recovery" + legacy.user.email).code;
  assert.equal((await recovery(endpoint, { action: "verify", code: recoveryCode })).body.next, "/auth/verify");
  assert.match((await recovery("/dashboard")).location, /\/auth\/verify/);
  assert.equal((await recovery(endpoint, { action: "reset", password: "new fixture password", confirmPassword: "new fixture password" })).body.next, "/login?reset=success");
  assert(audit.includes("global"));
  assert.match((await login("/dashboard")).location, /\/login/);
  assert.equal((await recovery(endpoint, { ...password, password: "new fixture password" })).status, 200);
  assert.equal(users.get(legacy.user.email).user.id, legacy.user.id);
  assert(!calls.includes("/auth/v1/otp"));
  assert(!calls.some((path) => path.startsWith("/deny-openai")));
  console.log("Loopback signup, password and Google email checks, recovery, session swapping, expiry, replay, resend cooldown, existing accounts and protected APIs passed.");

  if (process.argv.includes("--browser")) {
    await mkdir("coverage/email-auth/screenshots", { recursive: true });
    browser = spawn(process.env.AUTH_TEST_CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
      "--headless", "--remote-debugging-pipe", "--no-first-run", "--disable-background-networking", "--disable-sync",
      "--user-data-dir=" + process.cwd() + "/coverage/email-auth/chrome", "about:blank",
    ], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
    let sequence = 0, sessionId, buffer = "";
    const awaiting = new Map(), errors = [], warnings = [];
    const call = (method, params = {}) => new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error("CDP timeout: " + method)), 15000);
      awaiting.set(++sequence, (reply) => { clearTimeout(timer); if (reply.error) reject(Error(JSON.stringify(reply.error))); else resolve(reply.result); });
      browser.stdio[3].write(JSON.stringify({ id: sequence, method, params, sessionId }) + "\0");
    });
    browser.stdio[4].on("data", (chunk) => {
      buffer += chunk;
      for (let i; (i = buffer.indexOf("\0")) >= 0; ) {
        const message = JSON.parse(buffer.slice(0, i)); buffer = buffer.slice(i + 1);
        if (message.id) { awaiting.get(message.id)?.(message); awaiting.delete(message.id); }
        if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.text);
        if (message.method === "Runtime.consoleAPICalled" && ["warning", "error"].includes(message.params.type)) {
          (message.params.type === "error" ? errors : warnings).push(message.params.args.map((arg) => arg.value || arg.description).join(" "));
        }
      }
    });
    const { targetId } = await call("Target.createTarget", { url: "about:blank" });
    ({ sessionId } = await call("Target.attachToTarget", { targetId, flatten: true }));
    await call("Page.enable"); await call("Runtime.enable");
    await call("Storage.clearDataForOrigin", { origin: app, storageTypes: "all" });
    const js = async (expression) => {
      const evaluated = await call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
      if (evaluated.exceptionDetails) throw Error(evaluated.exceptionDetails.exception?.description || evaluated.exceptionDetails.text);
      return evaluated.result.value;
    };
    async function until(expression) {
      for (let i = 0; i < 100; i++) { if (await js(expression)) return; await delay(100); }
      throw Error("Browser condition failed: " + expression);
    }
    const query = (selector) => "document.querySelector(" + JSON.stringify(selector) + ")";
    const click = (selector) => js(query(selector) + ".click()");
    const fill = (selector, value) => js("(()=>{const e=" + query(selector) + ";Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e," + JSON.stringify(value) + ");e.dispatchEvent(new Event('input',{bubbles:true}));})()");
    const view = (width, height) => call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 500 });
    const visit = async (path) => {
      await call("Page.navigate", { url: app + path });
      await until("document.readyState==='complete' && location.pathname===" + JSON.stringify(path));
      await js("document.fonts.ready.then(()=>true)");
    };
    const screenshot = async (name) => {
      const { data } = await call("Page.captureScreenshot", { format: "png" });
      await writeFile("coverage/email-auth/screenshots/" + name + ".png", Buffer.from(data, "base64"));
    };
    for (const [width, height] of [[1440, 1000], [768, 1024], [390, 844], [320, 720]]) {
      await view(width, height);
      for (const path of ["/login", "/signup", "/auth/forgot"]) {
        await visit(path);
        assert(await js("document.documentElement.scrollWidth===document.documentElement.clientWidth"));
        assert(await js("[...document.querySelectorAll('form input')].every(e=>e.labels.length>0)"));
        assert.equal(await js("document.querySelector('form').method"), "post");
        if (width === 1440 && path === "/login") await screenshot("desktop-login");
        if (width === 390 && path === "/signup") await screenshot("mobile-signup");
      }
    }
    await view(390, 844);
    await visit("/login");
    await click('button[aria-controls="auth-password"]');
    await until("document.querySelector('#auth-password').type==='text'");
    await click('button[aria-controls="auth-password"]');
    await until("document.querySelector('#auth-password').type==='password'");
    await click('button[aria-label="Change appearance"]');
    await click('[aria-label="Appearance"] button:nth-of-type(2)');
    await until('document.documentElement.dataset.theme==="dark"');
    await screenshot("mobile-dark");
    await visit("/signup");
    const browserEmail = "browser@example.invalid";
    await fill("#auth-name", "Browser Tester"); await fill("#auth-phone", "+12025550112");
    await fill("#auth-email", browserEmail); await fill("#auth-password", "fixture browser password");
    await fill("#auth-confirm", "fixture browser password");
    await click('form button[type="submit"]');
    await until("location.pathname==='/auth/verify' && document.activeElement.getAttribute('aria-label')==='Digit 1 of 6'");
    assert(await js("!document.body.innerText.includes(" + JSON.stringify(browserEmail) + ")"));
    await screenshot("mobile-email-code");
    await js("(()=>{const clipboardData=new DataTransfer();clipboardData.setData('text/plain'," +
      JSON.stringify(nativeCodes.get("signup" + browserEmail).code) +
      ");document.activeElement.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData}));})()");
    await until("document.activeElement.getAttribute('aria-label')==='Digit 6 of 6'");
    await click('form button[type="submit"]');
    await until("location.pathname===" + JSON.stringify(dev ? "/dashboard" : "/coming-soon"));
    assert.deepEqual(errors, []);
    assert.deepEqual(warnings, []);
    console.log("Chrome: 320/390/768/1440px, password visibility, POST fallback, mobile code focus and paste, masked email, dark mode, zero console issues.");
  }
} finally {
  browser?.kill();
  work?.kill();
  mock.close();
}
