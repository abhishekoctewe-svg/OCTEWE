import assert from "node:assert/strict";
import http from "node:http";
import { spawn, execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const app = "http://127.0.0.1:3131";
const provider = "http://127.0.0.1:3130";
const fixture = process.env.OCTEWE_CATALOG_FIXTURE_DIR;
assert(fixture, "Use an isolated Next.js copy for the catalog test");
const source = "app/(workspace)/catalog-generator/page.tsx";
const before = execFileSync("git", ["show", "6a6587a27818b0a36e7160de95e5f4928ceff0c9:" + source], { encoding: "utf8" });
const after = await readFile("lib/catalog-categories.ts", "utf8");
const literal = (text) => text.match(/(?:export )?const categories = (\{[\s\S]+?\}) as const;/)?.[1];
assert(literal(before) && literal(before) === literal(after), "An active category or product changed");
execFileSync("git", ["diff", "--exit-code", "6a6587a27818b0a36e7160de95e5f4928ceff0c9", "--", "lib/catalog-schema.ts", "lib/meesho-schema.ts", "extension", "meesho-extension", "octewe-extension"]);
const hierarchy = Function("return (" + literal(after) + ")")();
let leaves = 0, products = 0, empty = 0;
for (const subcategories of Object.values(hierarchy)) {
  for (const branch of Object.values(subcategories)) {
    if (Array.isArray(branch)) {
      leaves += branch.length;
    } else {
      leaves += Object.keys(branch).length;
      for (const list of Object.values(branch)) {
        products += list.length;
        if (!list.length) empty++;
      }
    }
  }
}
console.log("Preserved:", Object.keys(hierarchy).length, "root categories,", leaves, "leaf choices,", products, "fourth-level products,", empty, "empty terminal lists");

const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: provider,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "fixture-public",
  NEXT_PUBLIC_OCTEWE_TURNSTILE_SITE_KEY: "",
  OCTEWE_AUTH_ORIGIN: app,
  OCTEWE_AUTH_HMAC_KEY: randomUUID() + randomUUID(),
  SUPABASE_AUTH_LIMITER_KEY: "fixture-private",
  OCTEWE_EMAIL_API_KEY: "fixture-mail",
  OCTEWE_EMAIL_FROM: "Octewe <fixture@example.invalid>",
  OCTEWE_EMAIL_API_URL: provider + "/mail",
  OPENAI_API_KEY: "fixture-only",
  OPENAI_BASE_URL: provider + "/v1",
  NEXT_TELEMETRY_DISABLED: "1",
};
const user = {
  id: randomUUID(), email: "catalog-fixture@example.invalid", phone: "",
  email_confirmed_at: new Date().toISOString(), aud: "authenticated", role: "authenticated",
  app_metadata: { provider: "email" }, user_metadata: { full_name: "Catalog Fixture" },
};
const sessionId = randomUUID();
const encoded = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const accessToken = [encoded({ alg: "HS256", typ: "JWT" }), encoded({
  sub: user.id, session_id: sessionId, exp: Math.floor(Date.now() / 1000) + 3600, amr: [{ method: "password" }],
}), "c2ln"].join(".");
let verified = false;
let mailCode = "";
let quotaAllowed = true;
let generationMode = "valid";
let callCount = 0;
let started;
let release;
const aiInputs = [];
const delay = (ms) => new Promise((done) => setTimeout(done, ms));
const reply = (res, status, result) => {
  res.writeHead(status, { "content-type": "application/json", "x-supabase-api-version": "2024-01-01" });
  res.end(JSON.stringify(result));
};
const mock = http.createServer(async (req, res) => {
  const url = new URL(req.url, provider);
  let raw = "";
  for await (const part of req) raw += part;
  const body = raw ? JSON.parse(raw) : {};
  if (url.pathname === "/auth/v1/token" && body.email === user.email && body.password === "fixture password") {
    return reply(res, 200, { access_token: accessToken, refresh_token: randomUUID(), token_type: "bearer", expires_in: 3600, user });
  }
  if (url.pathname === "/auth/v1/user" && req.headers.authorization === "Bearer " + accessToken) return reply(res, 200, user);
  if (url.pathname === "/mail") {
    mailCode = body.text.match(/\b[0-9]{6}\b/)[0];
    return reply(res, 200, { id: randomUUID() });
  }
  if (url.pathname.startsWith("/rest/v1/rpc/")) {
    const rpc = url.pathname.split("/").at(-1);
    if (rpc === "octewe_email_session_status") return reply(res, 200, verified ? "verified" : "pending");
    if (rpc === "consume_auth_otp_quota" || rpc === "octewe_issue_email_challenge") return reply(res, 200, 0);
    if (rpc === "octewe_redeem_email_challenge") { verified = true; return reply(res, 200, true); }
    if (rpc === "consume_api_quota") return reply(res, 200, quotaAllowed);
  }
  if (url.pathname === "/v1/responses") {
    callCount++;
    aiInputs.push(body);
    const { variationCount } = JSON.parse(body.input);
    if (generationMode === "hold") {
      started();
      await new Promise((done) => { release = done; });
    }
    if (generationMode === "provider-limit") return reply(res, 429, { error: { message: "Fixture rate limit" } });
    if (generationMode === "timeout") return;
    const settings = Array.from({ length: variationCount }, (_, index) => ({
      title: generationMode === "invalid" ? 999 : index,
      description: generationMode === "duplicate" ? 0 : index,
      keywords: index,
    }));
    return reply(res, 200, { id: "resp_fixture", object: "response", status: generationMode === "incomplete" ? "incomplete" : "completed",
      output: [{ type: "message", role: "assistant", status: "completed", content: [
        { type: "output_text", text: JSON.stringify({ catalogs: settings }), annotations: [] },
      ] }],
    });
  }
  return reply(res, 401, { message: "Unexpected fixture request" });
});
await new Promise((done) => mock.listen(3130, "127.0.0.1", done));
const dev = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--webpack", "-H", "127.0.0.1", "-p", "3131"],
  { cwd: fixture, env, stdio: "inherit" });
let chrome;
try {
  for (let i = 0; ; i++) {
    if (await fetch(app + "/login").then((r) => r.ok).catch(() => false)) break;
    assert(i < 60, "Catalog fixture failed to start");
    await delay(250);
  }
  const invalidPublic = await fetch(app + "/api/generate-catalog", { method: "POST", body: "{}" });
  assert.equal(invalidPublic.status, 401);
  assert.equal(callCount, 0);

  const screenshots = resolve("coverage/catalog-generator/screenshots");
  const downloads = resolve("coverage/catalog-generator/downloads", randomUUID());
  await mkdir(screenshots, { recursive: true });
  await mkdir(downloads, { recursive: true });
  chrome = spawn(process.env.AUTH_TEST_CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
    "--headless", "--remote-debugging-pipe", "--no-first-run", "--disable-background-networking",
    "--user-data-dir=" + resolve("coverage/catalog-generator/chrome"), "about:blank",
  ], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
  let sequence = 0, cdpSession, buffer = "";
  const waiting = new Map(), errors = [], warnings = [];
  const call = (method, params = {}) => new Promise((done, fail) => {
    const id = ++sequence;
    const timer = setTimeout(() => fail(Error("CDP timeout: " + method)), 45000);
    waiting.set(id, (response) => {
      clearTimeout(timer);
      if (response.error) fail(Error(JSON.stringify(response.error)));
      else done(response.result);
    });
    chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId: cdpSession }) + "\0");
  });
  chrome.stdio[4].on("data", (chunk) => {
    buffer += chunk;
    for (let index; (index = buffer.indexOf("\0")) >= 0;) {
      const message = JSON.parse(buffer.slice(0, index));
      buffer = buffer.slice(index + 1);
      if (message.id) { waiting.get(message.id)?.(message); waiting.delete(message.id); }
      if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.text);
      if (message.method === "Runtime.consoleAPICalled" && ["warning", "error"].includes(message.params.type)) {
        (message.params.type === "error" ? errors : warnings).push(message.params.args.map((arg) => arg.value || arg.description).join(" "));
      }
    }
  });
  const { targetId } = await call("Target.createTarget", { url: "about:blank" });
  ({ sessionId: cdpSession } = await call("Target.attachToTarget", { targetId, flatten: true }));
  await call("Page.enable"); await call("Runtime.enable");
  await call("Storage.clearDataForOrigin", { origin: app, storageTypes: "all" });
  await call("Browser.grantPermissions", { origin: app, permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"] });
  await call("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: downloads });
  const js = async (expression) => {
    const result = await call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };
  async function until(expression) {
    for (let i = 0; i < 150; i++) { if (await js(expression)) return; await delay(100); }
    throw Error("Condition failed: " + expression);
  }
  const q = (selector) => "document.querySelector(" + JSON.stringify(selector) + ")";
  const click = (selector) => js(q(selector) + ".click()");
  const textButton = (text) => js("[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(" + JSON.stringify(text) + ")).click()");
  const fill = (selector, value, element = "HTMLInputElement") => js(
    "(()=>{const node=" + q(selector) + ";Object.getOwnPropertyDescriptor(" + element + ".prototype,'value').set.call(node," + JSON.stringify(value) + ");node.dispatchEvent(new Event('input',{bubbles:true}));})()",
  );
  const select = (index, value) => js(
    "(()=>{const node=document.querySelectorAll('select')[" + index + "];node.value=" + JSON.stringify(value) + ";node.dispatchEvent(new Event('change',{bubbles:true}));})()",
  );
  const request = (path, body) => js("fetch(" + JSON.stringify(path) + ",{method:'POST',headers:{'Content-Type':'application/json'},body:" +
    JSON.stringify(JSON.stringify(body)) + "}).then(async r=>({status:r.status,body:await r.json()}))");
  const navigate = async (path) => {
    await call("Page.navigate", { url: app + path });
    await until("document.readyState==='complete' && location.pathname===" + JSON.stringify(path));
  };
  const view = (width, height) => call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 500 });
  const snapshot = async (name) => {
    await js("document.fonts.ready.then(()=>true)");
    const { data } = await call("Page.captureScreenshot", { format: "png" });
    await writeFile(screenshots + "/" + name + ".png", Buffer.from(data, "base64"));
  };
  await view(1440, 1000);
  await navigate("/login");
  assert.equal((await request("/auth/session", { action: "password", email: user.email, password: "fixture password" })).status, 200);
  assert.equal((await request("/api/generate-catalog", {})).status, 403);
  assert.equal(callCount, 0);
  assert.equal((await request("/auth/session", { action: "verify", code: mailCode })).status, 200);
  await navigate("/catalog-generator");

  await select(0, "Men Fashion"); await select(1, "Accessories"); await select(2, "Wallets");
  await textButton("Continue to product details");
  await until("!!document.querySelector('#catalog-field-productName')");
  assert.equal(await js("!!document.querySelector('#catalog-field-fabric')"), false);
  await textButton("Back");
  await select(0, "Women Fashion"); await select(1, "Footwear"); await select(2, "Heels");
  await textButton("Continue to product details");
  await until("!!document.querySelector('#catalog-field-shoeSize')");
  assert.equal(await js("!!document.querySelector('#catalog-field-sleeveLength')"), false);
  await textButton("Review product");
  assert.equal(await js("document.querySelector('h2').textContent"), "Product details");
  await textButton("Back");
  await fill("#catalog-search", "Mens Topwear T-Shirt");
  await until("!!document.querySelector('[aria-label=\"Matching category paths\"] button')");
  await js("[...document.querySelectorAll('[aria-label=\"Matching category paths\"] button')].find(b=>b.textContent.endsWith(' / T-Shirt')).click()");
  await until("document.querySelector('select').value==='Men Fashion'");
  await js(`(() => {
    const input=document.getElementById('catalog-image');
    const files=new DataTransfer(); files.items.add(new File(['bad image'], 'bad.png', {type:'image/png'}));
    input.files=files.files; input.dispatchEvent(new Event('change',{bubbles:true}));
  })()`);
  await until("document.body.innerText.includes('Couldn’t read this image')");
  await js(`new Promise(resolve => {
    const canvas=document.createElement('canvas'); canvas.width=220; canvas.height=160;
    const ctx=canvas.getContext('2d'); ctx.fillStyle='#e8f2f4'; ctx.fillRect(0,0,220,160);
    ctx.fillStyle='#3285a5'; ctx.beginPath(); ctx.moveTo(80,38); ctx.lineTo(55,53); ctx.lineTo(66,77); ctx.lineTo(84,69);ctx.lineTo(84,123);ctx.lineTo(136,123);ctx.lineTo(136,69);ctx.lineTo(154,77);ctx.lineTo(165,53);ctx.lineTo(140,38);ctx.quadraticCurveTo(110,58,80,38);ctx.fill();
    canvas.toBlob(blob=>{ const files=new DataTransfer(); files.items.add(new File([blob],'fixture-shirt.png',{type:'image/png'}));
    const input=document.getElementById('catalog-image'); input.files=files.files; input.dispatchEvent(new Event('change',{bubbles:true})); resolve(true); },'image/png');
  })`);
  await until("!!document.querySelector('img[alt=\"Uploaded product\"]')");
  await snapshot("desktop-category");
  await textButton("Continue to product details");
  await until("!!document.querySelector('#catalog-field-fabric') && !!document.querySelector('#catalog-field-sleeveLength')");
  await fill("#catalog-field-productName", "Ocean Crew Tee");
  await fill("#catalog-field-color", "Ocean Blue");
  await fill("#catalog-field-description", "Includes one crew-neck tee.", "HTMLTextAreaElement");
  await js(q("#catalog-field-fabric") + ".value='Cotton';" + q("#catalog-field-fabric") + ".dispatchEvent(new Event('change',{bubbles:true}))");
  await js(q("#catalog-field-fitShape") + ".value='Regular';" + q("#catalog-field-fitShape") + ".dispatchEvent(new Event('change',{bubbles:true}))");
  await textButton("Back");
  await textButton("Continue to product details");
  assert.equal(await js(q("#catalog-field-productName") + ".value"), "Ocean Crew Tee");
  await textButton("Review product");
  await until("document.querySelector('h2').textContent==='Review & generate'");
  await select(0, "2");
  const beforeUi = callCount;
  await js("(()=>{const b=document.querySelector('form button[type=submit]');b.click();b.click()})()");
  await until("document.querySelector('h2').textContent==='Catalogs'");
  assert.equal(callCount, beforeUi + 1);
  assert.equal(aiInputs.at(-1).model, "gpt-6-luna");
  assert.equal(aiInputs.at(-1).store, false);
  assert.equal(aiInputs.at(-1).text.format.strict, true);
  assert(!aiInputs.at(-1).input.includes("Includes one crew-neck tee"));
  assert(!aiInputs.at(-1).input.includes("blob:"));
  await snapshot("desktop-results");
  await fill("#catalog-title", "=1+1");
  await textButton("Copy title");
  await until("document.body.innerText.includes('Title copied.')");
  assert.equal(await js("navigator.clipboard.readText()"), "=1+1");
  await select(0, "1");
  await select(0, "0");
  assert.equal(await js(q("#catalog-title") + ".value"), "=1+1");
  await textButton("Download CSV");
  let csv;
  for (let i = 0; i < 20 && !csv; i++) {
    csv = await readFile(downloads + "/octewe-catalog.csv", "utf8").catch(() => "");
    if (!csv) await delay(100);
  }
  assert(csv.includes("\"'=1+1\"") && csv.includes("Cotton") && csv.includes('\r\n"2",'));
  const payload = { product: { productName: "Test Mug", color: "White", genericName: "Mug", material: "Ceramic" }, catalogCount: 2 };
  generationMode = "invalid";
  await textButton("Back");
  await js(q('form button[type=submit]') + ".click()");
  await until("document.body.innerText.includes('didn’t return distinct')");
  await textButton("View saved results");
  assert.equal(await js(q("#catalog-title") + ".value"), "=1+1");

  for (const [mode, status] of [["duplicate", 502], ["incomplete", 502], ["provider-limit", 429]]) {
    generationMode = mode;
    assert.equal((await request("/api/generate-catalog", payload)).status, status);
  }
  generationMode = "valid";
  quotaAllowed = false;
  const beforeQuota = callCount;
  assert.equal((await request("/api/generate-catalog", payload)).status, 429);
  assert.equal(callCount, beforeQuota);
  quotaAllowed = true;
  generationMode = "hold";
  const entered = new Promise((done) => { started = done; });
  const first = request("/api/generate-catalog", payload);
  await entered;
  assert.equal((await request("/api/generate-catalog", payload)).status, 409);
  release();
  const completed = await first;
  assert.equal(completed.body.catalogs.length, 2);
  assert.equal(completed.body.result.attributes.productName, "Test Mug");
  generationMode = "valid";
  const fullBatch = await request("/api/generate-catalog", { catalogCount: 20, product: {
    category: "Men Fashion", subCategory: "Mens Clothing", leafCategory: "Mens Topwear", selectedProduct: "T-Shirt",
    productName: "Ocean Crew Tee", brand: "Fixture Goods", color: "Blue", fabric: "Cotton", pattern: "Solid", fitShape: "Regular",
  } });
  assert.equal(fullBatch.status, 200);
  assert.equal(new Set(fullBatch.body.catalogs.map(({ title }) => title)).size, 20);
  assert.equal(fullBatch.body.result.attributes.fitShape, "Regular");
  if (process.argv.includes("--timeout")) {
    generationMode = "timeout";
    assert.equal((await request("/api/generate-catalog", payload)).status, 504);
  }

  for (const [width, height] of [[1024, 900], [768, 1024], [390, 844], [320, 740]]) {
    await view(width, height);
    assert(await js("document.documentElement.scrollWidth===document.documentElement.clientWidth"));
  }
  await view(390, 844);
  await snapshot("mobile-results");
  await click('button[aria-label="Change appearance"]');
  await click('[aria-label="Appearance"] button:nth-of-type(2)');
  await until('document.documentElement.dataset.theme==="dark"');
  await snapshot("mobile-dark");
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings, []);
  console.log("Catalog fixture passed: authorization, hierarchy, attributes, uploads, draft navigation, duplicate prevention, edited results, clipboard, safe CSV, provider errors, quota, ordered results, responsive and dark mode.");
} finally {
  chrome?.kill();
  dev.kill();
  mock.closeAllConnections();
  mock.close();
}
