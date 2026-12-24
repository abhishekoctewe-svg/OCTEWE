import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import http from "node:http";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { unzipSync } from "fflate";
import sharp from "sharp";
import { validateShippingImage, MAX_UPLOAD_BYTES } from "../lib/shipping-images.ts";

const fixture = process.env.OCTEWE_SHIPPING_FIXTURE_DIR;
const app = "http://127.0.0.1:3151";
const provider = "http://127.0.0.1:3150";
assert(fixture && resolve(fixture) !== process.cwd(), "Use an isolated copy with the app files and dependencies.");
const artifacts = resolve("coverage/shipping-optimizer");
await mkdir(artifacts + "/downloads", { recursive: true });

const width = 1800, height = 1200;
const pixels = Buffer.alloc(width * height * 3);
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 3;
    const subject = (x - 900) ** 2 + (y - 600) ** 2 < 340 ** 2;
    pixels[i] = subject ? 203 : 237 - ((x + y) % 19);
    pixels[i + 1] = subject ? 52 + (x % 25) : 234 - (y % 24);
    pixels[i + 2] = subject ? 44 + (y % 20) : 232 - (x % 20);
  }
}
const source = await sharp(pixels, { raw: { width, height, channels: 3 } }).png().toBuffer();
for (const [format, buffer] of [
  ["png", source],
  ["jpeg", await sharp(source).jpeg().toBuffer()],
  ["webp", await sharp(source).webp().toBuffer()],
]) {
  assert.deepEqual(await validateShippingImage(new Blob([buffer], { type: "image/" + format })),
    { width, height, format: "image/" + format });
}
const largeHeader = Buffer.from(source.subarray(0, 33));
largeHeader.writeUInt32BE(8192, 16);
largeHeader.writeUInt32BE(8192, 20);
await assert.rejects(validateShippingImage(new Blob([largeHeader])), /megapixels/);
await assert.rejects(validateShippingImage(new Blob([Buffer.alloc(MAX_UPLOAD_BYTES + 1)])), /20 MiB/);
await assert.rejects(validateShippingImage(new Blob([source], { type: "image/jpeg" })), /declared image format/);
await assert.rejects(validateShippingImage(new Blob(["not an image"], { type: "image/png" })), /PNG, JPEG or WebP/);
const animationHeader = Buffer.from(source);
animationHeader.write("acTL", 37);
await assert.rejects(validateShippingImage(new Blob([animationHeader])), /Animated/);
console.log("PNG, JPEG, WebP, byte limit, decoded-pixel cap, animation and file signature checks passed.");

const accounts = Array.from({ length: 2 }, (_, i) => {
  const user = {
    id: randomUUID(), email: `seller-${i}@example.invalid`, aud: "authenticated", role: "authenticated",
    email_confirmed_at: new Date().toISOString(), app_metadata: { provider: "email" },
    user_metadata: { full_name: `Seller ${i}` },
  };
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const expires_at = Math.floor(Date.now() / 1000) + 3600;
  const access_token = [encode({ alg: "HS256", typ: "JWT" }), encode({ sub: user.id, session_id: randomUUID(), exp: expires_at }), "c2ln"].join(".");
  return { access_token, refresh_token: randomUUID(), expires_at, expires_in: 3600, token_type: "bearer", user };
});
const revoked = new Set();
const providerRequests = [];
const server = http.createServer((req, res) => {
  res.setHeader("access-control-allow-origin", app);
  res.setHeader("access-control-allow-headers", "*");
  res.setHeader("access-control-allow-methods", "GET,POST,OPTIONS");
  if (req.method === "OPTIONS") return res.writeHead(204).end();
  const path = new URL(req.url, provider).pathname;
  providerRequests.push(path);
  const account = accounts.find(({ access_token }) => req.headers.authorization === "Bearer " + access_token);
  const reply = (status, value) => res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(value));
  if (!account || revoked.has(account.user.id)) return reply(401, { message: "Invalid session" });
  if (path === "/auth/v1/user") return reply(200, account.user);
  if (path === "/rest/v1/rpc/octewe_email_session_status") return reply(200, "verified");
  if (path === "/auth/v1/logout") { revoked.add(account.user.id); return reply(200, {}); }
  if (path.startsWith("/rest/v1/")) return reply(200, []);
  return reply(404, { message: "Fixture route unavailable" });
});
await new Promise((done, reject) => server.on("error", reject).listen(3150, "127.0.0.1", done));
let child, chrome, chromeProfile;
try {
  child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--webpack", "-H", "127.0.0.1", "-p", "3151"], {
    cwd: fixture,
    env: { PATH: process.env.PATH, NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_SUPABASE_URL: provider, OCTEWE_AUTH_ORIGIN: app,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "fixture-public", OPENAI_API_KEY: "disabled-fixture" },
    stdio: ["ignore", "ignore", "inherit"],
  });
  for (let i = 0; ; i++) {
    if (await fetch(app + "/login").then((r) => r.ok).catch(() => false)) break;
    assert(i < 100 && child.exitCode === null, "Fixture did not start");
    await delay(250);
  }
  assert.equal((await fetch(app + "/api/shipping-optimizer/generate", { method: "POST" })).status, 410);

  const realModel = process.argv.includes("--webgpu");
  chromeProfile = await mkdtemp(artifacts + "/chrome-");
  chrome = spawn(process.env.AUTH_TEST_CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
    "--headless", "--remote-debugging-pipe", "--no-first-run", "--disable-background-networking", "--disable-sync",
    "--user-data-dir=" + chromeProfile,
    ...(realModel ? ["--enable-unsafe-webgpu"] : []),
  ], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
  let number = 0, sessionId, buffer = "";
  const commands = new Map(), issues = [], requests = [], downloaded = [], navigation = [];
  const suggestedNames = new Map();
  function call(method, params = {}, target = sessionId) {
    return new Promise((done, reject) => {
      const id = ++number;
      const timer = setTimeout(() => reject(Error("Timed out: " + method)), 90_000);
      commands.set(id, (message) => {
        clearTimeout(timer);
        if (message.error) reject(Error(method + ": " + message.error.message));
        else done(message.result);
      });
      chrome.stdio[3].write(JSON.stringify({ id, method, params, ...(target ? { sessionId: target } : {}) }) + "\0");
    });
  }
  chrome.stdio[4].setEncoding("utf8").on("data", (chunk) => {
    buffer += chunk;
    for (let i; (i = buffer.indexOf("\0")) >= 0;) {
      const message = JSON.parse(buffer.slice(0, i));
      buffer = buffer.slice(i + 1);
      if (message.id) {
        commands.get(message.id)?.(message);
        commands.delete(message.id);
      }
      if (message.method === "Runtime.exceptionThrown") issues.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
      if (message.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(message.params.type)) {
        issues.push(message.params.args.map((arg) => arg.value ?? arg.description).join(" "));
      }
      if (message.method === "Network.requestWillBeSent") requests.push(message.params.request.url);
      if (message.method === "Browser.downloadWillBegin") suggestedNames.set(message.params.guid, message.params.suggestedFilename);
      if (message.method === "Browser.downloadProgress" && message.params.state === "completed") {
        downloaded.push(message.params.filePath ?? resolve(artifacts, "downloads", suggestedNames.get(message.params.guid)));
      }
      if (message.method === "Page.javascriptDialogOpening") void call("Page.handleJavaScriptDialog", { accept: true });
      if (message.method === "Page.frameNavigated" && !message.params.frame.parentId) navigation.push(message.params.frame.url);
    }
  });
  const root = (method, args) => call(method, args, null);
  const { targetId } = await root("Target.createTarget", { url: "about:blank" });
  ({ sessionId } = await root("Target.attachToTarget", { targetId, flatten: true }));
  await call("Page.enable");
  await call("Runtime.enable");
  await call("Network.enable");
  await root("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: artifacts + "/downloads", eventsEnabled: true });
  await call("Page.addScriptToEvaluateOnNewDocument", { source: `
    globalThis.marketplaceCalls = 0;
    globalThis.originalGpu = navigator.gpu;
    Object.defineProperty(navigator, "gpu", { configurable: true, value: undefined });
    if (window.chrome?.runtime?.sendMessage) window.chrome.runtime.sendMessage = () => ++globalThis.marketplaceCalls;
  ` });
  const run = async (expression) => {
    const data = await call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (data.exceptionDetails) throw Error(data.exceptionDetails.exception?.description ?? data.exceptionDetails.text);
    return data.result.value;
  };
  async function until(expression, attempts = 180) {
    for (let i = 0; i < attempts; i++) {
      try { if (await run(`Boolean(${expression})`)) return; } catch (error) {
        if (!/context|navigated|target closed/i.test(error.message)) throw error;
      }
      await delay(100);
    }
    const status = await run(`[...document.querySelectorAll('main [role="alert"], main [role="status"]')].map(e=>e.innerText)`);
    throw Error("Browser condition not reached: " + expression + " · " + JSON.stringify(status) + " · " + JSON.stringify(issues));
  }
  const quote = JSON.stringify;
  const q = (selector) => `document.querySelector(${quote(selector)})`;
  const including = (snippet) => `document.body.innerText.includes(${quote(snippet)})`;
  const button = (text) => `[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${quote(text)})`;
  const click = (text) => run(button(text) + ".click()");
  const visit = async (path) => {
    await call("Page.navigate", { url: app + path });
    await until(`location.pathname===${quote(path)} && document.readyState==='complete'`);
  };
  const setAccount = (index) => call("Network.setCookie", {
    name: "sb-127-auth-token", value: "base64-" + Buffer.from(JSON.stringify(accounts[index])).toString("base64url"),
    url: app, path: "/", sameSite: "Lax",
  });
  const upload = (bytes, name) => run(`(()=>{
    const e=${q('input[type=file]')}, d=new DataTransfer();
    d.items.add(new File([Uint8Array.from(atob(${quote(bytes.toString("base64"))}),c=>c.charCodeAt(0))],
      ${quote(name)},{type:"image/png"})); e.files=d.files; e.dispatchEvent(new Event("change",{bubbles:true}));
  })()`);
  const setCount = (count) => run(`(()=>{
    const input=document.querySelector('#shipping-count');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,${count});
    input.dispatchEvent(new Event('input',{bubbles:true}));
  })()`);
  async function waitDownload(count) {
    for (let index = 0; index < 180 && downloaded.length < count; index++) await delay(100);
    assert(downloaded.length >= count, "Expected a completed browser download");
    return readFile(downloaded[count - 1]);
  }
  async function rendererRssMiB() {
    const pids = (await root("SystemInfo.getProcessInfo")).processInfo.filter((p) => p.type === "renderer").map((p) => p.id);
    return execFileSync("ps", ["-o", "rss=", "-p", pids.join(",")], { encoding: "utf8" })
      .trim().split(/\s+/).reduce((total, rss) => total + Number(rss), 0) / 1024;
  }

  await setAccount(0);
  await visit("/shipping-optimizer");
  await until(including("No saved batches"));
  await upload(Buffer.from("bad"), "invalid.png");
  await until(including("Choose a PNG, JPEG or WebP"));
  await upload(source, "synthetic-product.png");
  await until(including("1800 × 1200"));
  console.log("Browser upload and validation passed.");
  await setCount(1);
  await until(button("Generate 1 variation"));
  await click("Generate 1 variation");
  await until(including("1 variation ready."));
  assert(await run(including("keep the original scene")));
  await run(q('[aria-label="Preview variation 1"]') + ".click()");
  await until("document.querySelector('dialog').open");
  await click("Close");
  await run(q('[aria-label="Select variation 1"]') + ".click()");
  await click("Download selected");
  const single = await waitDownload(1);
  assert.equal((await sharp(single).metadata()).width, 1024);
  const image = await sharp(single).raw().toBuffer();
  const middle = (512 * 1024 + 512) * 3;
  assert(Math.abs(image[middle] - 203) < 6 && image[middle + 1] < 83, "Product colors should be retained");
  console.log("Product fallback, preview and individual download passed.");

  await run(q('input[name="shipping-mode"]:nth-of-type(1)') + " && document.querySelectorAll('input[name=shipping-mode]')[1].click()");
  await setCount(40);
  await run(`globalThis.normalEncode=HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob=function(...args){setTimeout(()=>normalEncode.apply(this,args),80)};`);
  await until(button("Generate 40 variations"));
  await click("Generate 40 variations");
  await until("document.querySelectorAll('[aria-label^=\"Select variation\"]').length >= 4");
  await click("Cancel generation");
  await until(including("Stopped after"));
  const partial = await run("document.querySelectorAll('[aria-label^=\"Select variation\"]').length");
  assert(partial >= 4 && partial < 40);
  console.log("Cancellation preserved the partial batch.");

  await visit("/shipping-optimizer");
  await until(including(`${partial}/40 images`));
  await run(`[...document.querySelectorAll('li')].find(e=>e.innerText.includes(${quote(`${partial}/40 images`)})).querySelector('button').click()`);
  await until(including("Saved batch restored."));
  // Measure a complete 40-image batch on a warmed browser, separately from cancellation.
  await run("document.querySelectorAll('input[name=shipping-mode]')[0].click()");
  await run(`(()=>{const checkbox=[...document.querySelectorAll('label')].find(e=>e.innerText.includes('Remove background')).querySelector('input');if(checkbox.checked)checkbox.click()})()`);
  await until(button("Generate 40 variations"));
  const before = await rendererRssMiB();
  const began = performance.now();
  await click("Generate 40 variations");
  let peak = before;
  for (let i = 0; i < 240; i++) {
    peak = Math.max(peak, await rendererRssMiB());
    if (await run(including("40 variations ready."))) break;
    await delay(100);
  }
  const elapsed = performance.now() - began;
  assert(await run(including("40 variations ready.")));
  await click("Download all ZIP");
  const zip = unzipSync(new Uint8Array(await waitDownload(2)));
  assert.equal(Object.keys(zip).length, 40);
  assert.equal((await sharp(zip["octewe-variation-40.jpg"]).metadata()).height, 1024);
  await run(q('[aria-label="Select variation 1"]') + ".click()");
  await run(q('[aria-label="Select variation 2"]') + ".click()");
  await click("Download selected");
  assert.deepEqual(Object.keys(unzipSync(new Uint8Array(await waitDownload(3)))).sort(),
    ["octewe-variation-01.jpg", "octewe-variation-02.jpg"]);
  console.log(`40-image batch, including history save: ${Math.round(elapsed)} ms; Chromium renderer RSS ${before.toFixed(1)} → ${peak.toFixed(1)} MiB sampled peak; ZIP payload ${Object.values(zip).reduce((bytes, blob) => bytes + blob.length, 0)} bytes.`);

  await run(`[...document.querySelectorAll('li')].find(e=>e.innerText.includes(${quote(`${partial}/40 images`)})).querySelector('button').click()`);
  await until(button(`Continue generation (${partial}/40)`));
  await until("!"+ button(`Continue generation (${partial}/40)`) + ".disabled");
  await click(`Continue generation (${partial}/40)`);
  await until(including("40 variations ready."));
  await until("document.querySelectorAll('#shipping-history li').length === 3");
  for (const [viewport, height] of [[320, 730], [390, 844], [768, 1024], [1440, 1000]]) {
    await call("Emulation.setDeviceMetricsOverride", { width: viewport, height, deviceScaleFactor: 1, mobile: viewport < 500 });
    for (const theme of ["light", "dark"]) {
      await run(`localStorage.setItem("octewe-theme",${quote(theme)});dispatchEvent(new Event("storage"));window.scrollTo(0,0)`);
      await until(`document.documentElement.dataset.theme===${quote(theme)}`);
      assert(await run("document.documentElement.scrollWidth===document.documentElement.clientWidth"));
      if ((viewport === 390 && theme === "dark") || (viewport === 1440 && theme === "light")) {
        const { data } = await call("Page.captureScreenshot", { format: "png" });
        await writeFile(`${artifacts}/${viewport}-${theme}.png`, Buffer.from(data, "base64"));
      }
    }
  }
  await setCount(19);
  await click("Generate 19 variations");
  await until(including("19 variations ready."));
  assert.equal(await run("globalThis.marketplaceCalls"), 0);
  assert(!requests.some((url) => /meesho|openai|huggingface/.test(new URL(url).host)), "Default verification must not call marketplace or AI providers");
  console.log("100 generated images checked across browser batches with zero paid generation or inference requests.");

  if (realModel) {
    await run('Object.defineProperty(navigator,"gpu",{value:globalThis.originalGpu, configurable:true})');
    const canUseGPU = await run('navigator.gpu?.requestAdapter().then(a=>!!a?.features.has("shader-f16"))');
    if (canUseGPU) {
      await run("document.querySelectorAll('input[name=shipping-mode]')[0].click()");
      await run(`(()=>{const checkbox=[...document.querySelectorAll('label')].find(e=>e.innerText.includes('Remove background')).querySelector('input');if(!checkbox.checked)checkbox.click()})()`);
      await setCount(1);
      await click("Generate 1 variation");
      await until(including("1 variation ready."), 720);
      assert(!(await run(including("keep the original scene"))), "WebGPU was available but the real model fell back");
      console.log("Pinned WebGPU model executed on the synthetic product image.");
    } else {
      console.log("This Chrome environment has no FP16 WebGPU adapter. Real model inference unverified.");
    }
  }

  await setAccount(1);
  await visit("/shipping-optimizer");
  await until(including("No saved batches"));
  assert(!(await run(including("synthetic-product.png"))), "The second account saw the first account's file");
  await setAccount(0);
  await visit("/shipping-optimizer");
  await until("document.querySelectorAll('#shipping-history li').length >= 4");
  const historyEntries = await run("document.querySelectorAll('#shipping-history li').length");
  await run(q('#shipping-history button[aria-label^="Delete batch"]') + ".click()");
  await until("document.querySelectorAll('#shipping-history li').length === " + (historyEntries - 1));
  await click("Clear all");
  await until(including("No saved batches"));
  async function seedHistory(count, large = false) {
    await run(`new Promise((done,reject)=>{
      const request=indexedDB.open(${quote("octewe-shipping-history-v2-" + accounts[0].user.id)},1);
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const db=request.result, tx=db.transaction("batches","readwrite"), store=tx.objectStore("batches");
        const original=new Blob([Uint8Array.from(atob(${quote(source.toString("base64"))}),x=>x.charCodeAt(0))],{type:"image/png"});
        const dataUrl=${quote("data:image/png;base64," + source.toString("base64"))};
        const oversized=${large} ? new Blob([new Uint8Array(42*1024*1024)],{type:"image/png"}) : null;
        for(let i=0;i<${count};i++) store.put({
          id:"legacy-"+i,createdAt:Date.now()-86400000+i,fileName:"legacy-"+i+".png",
          originalFile:oversized??original,originalPreview:"",mode:"model",variationCount:1,
          images:[{id:"legacy-image-"+i,variation:1,mimeType:"image/png",dataUrl}],
        });
        tx.oncomplete=()=>{db.close();done(true)};
        tx.onabort=()=>{db.close();reject(tx.error)};
      };
    })`);
    await visit("/shipping-optimizer");
    await until("document.querySelectorAll('#shipping-history li').length===" + count);
  }
  await seedHistory(20);
  await run(`[...document.querySelectorAll('#shipping-history li')].find(e=>e.innerText.includes('legacy-19.png')).querySelector('button').click()`);
  await until(including("Saved batch restored."));
  await until('!document.querySelector("#shipping-count").disabled');
  await run(q('[aria-label="Preview variation 1"]') + ".click()");
  await until("document.querySelector('dialog img').naturalWidth>0");
  await click("Close");
  await upload(source, "retention-check.png");
  await until(including("retention-check.png") + " && !document.querySelector('#shipping-count').disabled");
  await click("Generate 1 variation");
  await until(including("1 variation ready."));
  assert.equal(await run("document.querySelectorAll('#shipping-history li').length"), 20);
  assert(!(await run(including("legacy-0.png"))), "The oldest batch should have been pruned");
  await click("Clear all");
  await until(including("No saved batches"));
  await seedHistory(2, true);
  await upload(source, "byte-limit-check.png");
  await until(including("byte-limit-check.png") + " && !document.querySelector('#shipping-count').disabled");
  await setCount(1);
  await until(button("Generate 1 variation"));
  await click("Generate 1 variation");
  await until(including("1 variation ready."));
  assert.equal(await run("document.querySelectorAll('#shipping-history li').length"), 2);
  assert(!(await run(including("legacy-0.png"))), "The oldest large batch should have been pruned");
  await click("Clear all");
  await until(including("No saved batches"));
  console.log("Existing base64 history, 20-batch retention and the 80 MiB data budget passed.");
  await run(q('button[aria-label="Account options"]') + ".click()");
  await until(button("Sign out"));
  await click("Sign out");
  await until("location.pathname==='/login'");
  await call("Page.navigate", { url: app + "/shipping-optimizer" });
  await until("location.pathname==='/login'");
  assert(navigation.some((url) => url.includes("/login")));
  assert(providerRequests.includes("/auth/v1/logout"));
  assert.deepEqual(issues, []);
  const directNetwork = new Set(requests.filter((url) => /^https?:/.test(url)).map((url) => new URL(url).host));
  console.log("Browser passed: fallback/model-worn, single/ZIP downloads, interruption/resume, history, account switching, logout, four viewports, both themes, zero console errors/warnings.");
  console.log("Browser request hosts:", [...directNetwork].sort().join(", "));
} finally {
  if (chrome && chrome.exitCode === null && !chrome.signalCode) {
    const stopped = new Promise((done) => chrome.once("exit", done));
    chrome.kill();
    await stopped;
  }
  if (chromeProfile) await rm(chromeProfile, { recursive: true, force: true, maxRetries: 3 });
  child?.kill();
  server.closeAllConnections();
  server.close();
}
