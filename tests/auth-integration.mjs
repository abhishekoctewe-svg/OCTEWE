import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import { randomInt, randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";

const app = "http://127.0.0.1:3111";
const provider = "http://127.0.0.1:3110";
const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: provider,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "fixture-publishable",
  NEXT_PUBLIC_OCTEWE_TURNSTILE_SITE_KEY: "",
  SUPABASE_AUTH_LIMITER_KEY: "fixture-limiter",
  OCTEWE_AUTH_HMAC_KEY: randomUUID() + randomUUID(),
  OCTEWE_AUTH_ORIGIN: app,
  OCTEWE_PHONE_AUTH_ENABLED: "true",
  OCTEWE_GOOGLE_AUTH_ENABLED: "true",
};
const existingPhone = "+12025550101", newPhone = "+12025550102", newGooglePhone = "+12025550104", missingPhone = "+12025550105";
const otp = String(randomInt(100000, 1000000));
const people = new Map(), byPhone = new Map(), sessions = new Map(), pending = new Map(), outstanding = new Set(), quotas = new Map();
const calls = [];
let quotaUnavailable = false;
const timestamp = new Date().toISOString();
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
function person(provider, email="", phone="") {
  const id = randomUUID();
  const u = { id, aud: "authenticated", role: "authenticated", email, phone: phone.replace(/^\+/,""),
    created_at: timestamp, phone_confirmed_at: phone ? timestamp : undefined,
    app_metadata: { provider, providers: [provider] }, user_metadata: {full_name: "Fixture seller"},
    identities: [{ id, user_id: id, identity_id: id, provider, identity_data: {} }] };
  people.set(id,u);
  if(phone) byPhone.set(phone,u);
  return u;
}
const passwordUser = person("email","seller@example.invalid");
const known = person("phone","",existingPhone);
const google = person("google","google@example.invalid");
function token(user) {
  const b64 = obj => Buffer.from(JSON.stringify(obj)).toString("base64url");
  const access_token = [b64({alg:"HS256",typ:"JWT"}), b64({sub:user.id, exp:Math.floor(Date.now()/1000)+3600, sid:randomUUID()}), "c2ln"].join(".");
  sessions.set(access_token,user);
  return { access_token, refresh_token: randomUUID(), token_type:"bearer", expires_in:3600, user };
}
function send(res,status,body) {
  res.writeHead(status,{"content-type":"application/json","x-supabase-api-version":"2024-01-01"});
  res.end(JSON.stringify(body));
}
const mock = http.createServer(async (req,res)=>{
  const url = new URL(req.url,provider);
  let raw="";
  for await(const c of req) raw+=c;
  const b=raw ? JSON.parse(raw) : {};
  const currentToken=req.headers.authorization?.replace(/^Bearer /,"");
  const current=sessions.get(currentToken);
  const path=url.pathname;
  calls.push({path, query:url.searchParams, body:b, user:current?.id});
  if(path.endsWith("/consume_auth_otp_quota")){
    assert.equal(req.headers.apikey,"fixture-limiter");
    assert.match(b.p_subject,/^[a-f0-9]{64}$/);
    if(quotaUnavailable) return send(res,500,{message:"fixture unavailable"});
    const key=b.p_operation+b.p_subject, state=quotas.get(key)||{counts:0, last:0};
    if(b.p_operation==="send" && Date.now()-state.last<60000) return send(res,200,60);
    if(b.p_operation==="verify" && state.counts>=5) return send(res,200,600);
    quotas.set(key,{counts: state.counts+1,last:Date.now()});
    return send(res,200,0);
  }
  if(path==="/auth/v1/otp"){
    let receiver=byPhone.get(b.phone);
    if(!receiver && !b.create_user) return send(res,400,{code:"user_not_found",message:"no account"});
    if(!receiver){
      receiver=person("phone","",b.phone);
      receiver.phone_confirmed_at=undefined;
      receiver.user_metadata=b.data;
    }
    outstanding.add(b.phone);
    return send(res,200,{message_id:randomUUID()});
  }
  if(path==="/auth/v1/verify"){
    const u=b.type==="phone_change" ? pending.get(b.phone) : byPhone.get(b.phone);
    if(!u || b.token!==otp || !outstanding.delete(b.phone)) return send(res,403,{code:"otp_expired",message:"invalid code"});
    u.phone=b.phone.replace(/^\+/,""); u.phone_confirmed_at=timestamp;
    byPhone.set(b.phone,u); pending.delete(b.phone);
    return send(res,200,token(u));
  }
  if(path==="/auth/v1/authorize"){
    const redirect=new URL(url.searchParams.get("redirect_to"));
    assert.equal(redirect.origin,app);
    redirect.searchParams.set("code","mock-google-code");
    res.writeHead(302,{location:redirect.href});
    return res.end();
  }
  if(path==="/auth/v1/token"){
    if(url.searchParams.get("grant_type")==="pkce" && b.auth_code==="mock-google-code" && b.code_verifier) return send(res,200,token(google));
    if(url.searchParams.get("grant_type")==="password" && b.email===passwordUser.email && b.password==="fixture password") return send(res,200,token(passwordUser));
    return send(res,400,{code:"invalid_credentials",message:"invalid login"});
  }
  if(path==="/auth/v1/user"){
    if(!current) return send(res,401,{code:"bad_jwt",message:"invalid token"});
    if(req.method==="PUT"){
      if(byPhone.has(b.phone)) return send(res,422,{code:"phone_exists",message:"number in use"});
      pending.set(b.phone,current); outstanding.add(b.phone);
    }
    return send(res,200,current);
  }
  if(path==="/auth/v1/logout"){
    assert.equal(url.searchParams.get("scope"),"local");
    sessions.delete(currentToken);
    return send(res,200,{});
  }
  if(path==="/auth/v1/resend"){
    if(b.type==="phone_change" && pending.has(b.phone)) outstanding.add(b.phone);
    return send(res,200,{});
  }
  if(path==="/auth/v1/settings") return send(res,200,{external:{google:true,phone:true}});
  return send(res,404,{message:"unexpected fixture request"});
});
await new Promise(resolve=>mock.listen(3110,"127.0.0.1",resolve));

function jar() {
  const cookies = new Map();
  return async (path, body, origin=app, verb=body===undefined?"GET":"POST") => {
    const headers={cookie:[...cookies].map(([key,value])=>key+"="+value).join("; ")};
    if(verb==="POST") Object.assign(headers,{"content-type":"application/json",origin});
    const r=await fetch(app+path,{method:verb,headers,body:body===undefined?undefined:JSON.stringify(body),redirect:"manual"});
    for(const c of r.headers.getSetCookie()){
      const item=c.split(";")[0], eq=item.indexOf("="), name=item.slice(0,eq), value=item.slice(eq+1);
      if(value) cookies.set(name,value); else cookies.delete(name);
    }
    return { status:r.status, loc:r.headers.has("location") ? new URL(r.headers.get("location"),app).href : null, cookies:r.headers.getSetCookie(),
      body:r.headers.get("content-type")?.includes("json") ? await r.json() : await r.text() };
  };
}
const command = ["node_modules/next/dist/bin/next","build","--webpack"];
let work, browser;
try{
  work=spawn(process.execPath,command,{env,stdio:"inherit"});
  assert.equal(await new Promise(resolve=>work.on("exit",resolve)),0,"fixture production build failed");
  work=spawn(process.execPath,["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p","3111"],{env,stdio:"inherit"});
  for(let i=0; ;i++){
    if(await fetch(app+"/login").then(r=>r.ok).catch(()=>false))break;
    assert(i<50); await sleep(200);
  }
  const fresh = jar(), endpoint="/auth/session";
  const signup = {action:"send",mode:"signup",phone:newPhone,fullName:"  Test   Seller ",email:passwordUser.email};
  const missing = {action:"send",mode:"login",phone:missingPhone};
  const noChallenge = await fresh(endpoint,{action:"verify",code:otp});
  assert.equal(noChallenge.status,400);
  assert.equal((await fresh(endpoint,signup,"https://untrusted.invalid")).status,403);
  quotaUnavailable=true;
  const otpCalls=()=>calls.filter(c=>c.path==="/auth/v1/otp").length;
  const before=otpCalls();
  assert.equal((await fresh(endpoint,signup)).status,503);
  assert.equal(otpCalls(),before);
  quotaUnavailable=false;
  assert.equal((await fresh(endpoint,{...signup,phone:"invalid"})).status,400);
  const request=await fresh(endpoint,signup);
  assert.equal(request.status,200);
  assert.match(request.cookies.find(c=>c.startsWith("octewe-otp=")),/HttpOnly/i);
  const providerSignup=calls.filter(c=>c.path==="/auth/v1/otp").at(-1).body;
  assert.deepEqual(providerSignup.data,{full_name:"Test Seller",contact_email:passwordUser.email});
  assert(!("email" in providerSignup));
  assert.equal((await fresh(endpoint,{action:"resend"})).status,429);
  const duplicate=await jar()(endpoint,signup);
  assert.equal(duplicate.status,429);
  assert.equal(otpCalls(),before+1);
  const absent=await jar()(endpoint,missing);
  assert.deepEqual(absent.body,request.body);
  assert.equal(calls.filter(c=>c.path==="/auth/v1/otp").at(-1).body.create_user,false);
  const verification=await fresh(endpoint,{action:"verify",code:otp,phone:existingPhone,next:"//untrusted.invalid"});
  assert.equal(verification.body.next,"/coming-soon");
  assert.match(await fresh("/coming-soon").then(x=>x.body),/12025550102/);
  assert.equal((await fresh("/dashboard")).loc,app+"/coming-soon");
  assert.equal((await fresh("/api/generate-catalog",{})).status,403);
  assert.equal((await fresh(endpoint,{action:"sign-out"})).body.next,"/login");
  assert.match((await fresh("/coming-soon")).loc,/\/login/);
  assert.equal((await fresh(endpoint,{action:"verify",code:otp})).status,400);
  assert.notEqual(byPhone.get(newPhone).id,passwordUser.id);
  assert.equal(byPhone.get(newPhone).email,"");

  const failed = jar();
  assert.equal((await failed(endpoint,{action:"send",mode:"login",phone:existingPhone})).status,200);
  let start=calls.filter(c=>c.path==="/auth/v1/verify").length;
  for(let i=0;i<5;i++) assert.equal((await failed(endpoint,{action:"verify",code:otp==="000000"?"000001":"000000"})).status,400);
  assert.equal((await failed(endpoint,{action:"verify",code:otp})).status,429);
  assert.equal(calls.filter(c=>c.path==="/auth/v1/verify").length,start+5);
  assert.equal(byPhone.get(existingPhone).id,known.id);

  const legacy=jar();
  const bad=await legacy(endpoint,{action:"password",email:passwordUser.email,password:"incorrect"});
  const unknown=await legacy(endpoint,{action:"password",email:"missing@example.invalid",password:"incorrect"});
  assert.deepEqual(bad.body,unknown.body);
  const password=await legacy(endpoint,{action:"password",email:passwordUser.email,password:"fixture password",next:"/\\evil.invalid"});
  assert.equal(password.body.next,"/coming-soon");
  assert.match((await legacy("/coming-soon")).body,/seller@example.invalid/);
  assert.equal((await legacy("/dashboard")).loc,app+"/coming-soon");
  assert.match((await legacy("/auth/callback?next=%2f%5cevil.invalid")).loc,new RegExp("^"+app+"/login"));
  assert.equal((await legacy(endpoint,{action:"resend-email",email:passwordUser.email})).status,200);

  const oauth=jar();
  const startGoogle=await oauth(endpoint,{action:"google",next:"https://untrusted.invalid/"});
  assert.match(startGoogle.body.authorizationUrl,/code_challenge=/);
  const callback=await fetch(startGoogle.body.authorizationUrl,{redirect:"manual"}).then(r=>r.headers.get("location"));
  const signed=await oauth(callback.slice(app.length));
  assert.match(signed.loc,/\/auth\/mobile\?/);
  assert.match((await oauth("/dashboard")).loc,/\/auth\/mobile\?/);
  assert.match((await oauth("/auth/mobile")).body,/Verify your mobile number/);
  assert.equal((await oauth(endpoint,{action:"send",mode:"onboarding",phone:existingPhone})).status,429);
  assert.equal((await oauth(endpoint,{action:"send",mode:"onboarding",phone:newGooglePhone})).status,200);
  assert.equal((await oauth(endpoint,{action:"verify",code:otp})).body.next,"/coming-soon");
  assert.equal(byPhone.get(newGooglePhone).id,google.id);
  assert.equal((await oauth("/dashboard")).loc,app+"/coming-soon");
  assert.match((await oauth("/coming-soon")).body,/google@example.invalid/);
  console.log("HTTP: signup, masked responses, OTP throttles, verified identity, fail-closed limits, legacy login, safe redirects, Google PKCE/mobile onboarding, local sign-out and production gates passed.");

  if (process.argv.includes("--browser")) {
    const fs = await import("node:fs/promises");
    await fs.mkdir("coverage/phase-02/screenshots",{recursive:true});
    browser=spawn(process.env.AUTH_TEST_CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",["--headless","--remote-debugging-pipe","--no-first-run","--disable-background-networking","--disable-sync","--disable-component-update","--user-data-dir="+process.cwd()+"/coverage/phase-02/chrome","about:blank"],{stdio:["ignore","ignore","ignore","pipe","pipe"]});
    let id=0, sessionId, buffer="";
    const waiting=new Map(), consoleErrors=[];
    const cdp=(method,params={})=>new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error("CDP timeout: "+method)),13000);
      waiting.set(++id,msg=>{clearTimeout(timer);msg.error?reject(Error(JSON.stringify(msg.error))):resolve(msg.result);});
      browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+"\0");
    });
    browser.stdio[4].on("data",chunk=>{
      buffer+=chunk;
      for(let n;(n=buffer.indexOf("\0"))>=0;){
        const msg=JSON.parse(buffer.slice(0,n)); buffer=buffer.slice(n+1);
        if(msg.id){waiting.get(msg.id)?.(msg);waiting.delete(msg.id);}
        if(msg.method==="Runtime.exceptionThrown") consoleErrors.push(msg.params.exceptionDetails.text);
        if(msg.method==="Runtime.consoleAPICalled" && msg.params.type==="error") consoleErrors.push(msg.params.args.map(a=>a.value??a.description).join(" "));
      }
    });
    const {targetId}=await cdp("Target.createTarget",{url:"about:blank"});
    ({sessionId}=await cdp("Target.attachToTarget",{targetId,flatten:true}));
    await cdp("Page.enable"); await cdp("Runtime.enable");
    const run=async expression=>{
      const result=await cdp("Runtime.evaluate",{expression,awaitPromise:true,returnByValue:true,userGesture:true});
      if(result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description??result.exceptionDetails.text);
      return result.result.value;
    };
    const wait=async expression=>{
      for(let i=0;i<90;i++){if(await run(expression))return;await sleep(100);}
      throw Error("Browser condition failed: "+expression);
    };
    const q=selector=>"document.querySelector("+JSON.stringify(selector)+")";
    const click=selector=>run(q(selector)+".click()");
    const fill=(selector,value)=>run("(()=>{const el="+q(selector)+";Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,"+JSON.stringify(value)+");el.dispatchEvent(new Event('input',{bubbles:true}));})()");
    const view=async(width,height)=>{
      await cdp("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:width<500});
    };
    const visit=async path=>{
      await cdp("Page.navigate",{url:app+path});
      await wait("document.readyState==='complete' && location.pathname==="+JSON.stringify(path));
      await run("document.fonts.ready.then(()=>true)");
    };
    const snapshot=async name=>{
      const {data}=await cdp("Page.captureScreenshot",{format:"png"});
      await writeFile("coverage/phase-02/screenshots/"+name+".png",Buffer.from(data,"base64"));
    };
    for(const [width,height] of [[1440,960],[768,1024],[390,844],[320,720]]){
      await view(width,height);
      for(const page of ["/signup","/login"]){
        await visit(page);
        assert(await run("document.documentElement.scrollWidth===document.documentElement.clientWidth"));
        assert(await run("document.querySelectorAll('h1').length===1 && /Manrope/.test(getComputedStyle(document.querySelector('h1')).fontFamily)"));
        assert(await run("[...document.querySelectorAll('form input')].every(input=>input.labels.length===1)"));
        if(width===1440 && page==="/login") await snapshot("desktop-login");
        if(width===390 && page==="/signup") await snapshot("mobile-signup");
      }
    }
    await view(390,844);
    await visit("/signup");
    await fill("#auth-name","Browser Fixture");
    await fill("#auth-email","browser@example.invalid");
    await fill("#auth-phone","+12025550106");
    await click('button[type="submit"]');
    await wait("document.querySelector('#auth-code')===document.activeElement");
    assert(await run("document.querySelector('#auth-code').autocomplete==='one-time-code'"));
    assert(await run("[...document.querySelectorAll('button')].some(b=>b.disabled && b.textContent.startsWith('Resend in'))"));
    await snapshot("mobile-otp");
    await fill("#auth-code",otp);
    await click('button[type="submit"]');
    await wait('location.pathname==="/coming-soon"');
    await cdp("Page.reload");
    await wait('document.readyState==="complete" && location.pathname==="/coming-soon"');
    await click('button[class*="textButton"]');
    await wait('location.pathname==="/login"');
    await click('button[aria-label="Change appearance"]');
    await click('[aria-label="Appearance"] button:nth-of-type(2)');
    await wait('document.documentElement.dataset.theme==="dark"');
    await cdp("Page.reload");
    await wait('document.readyState==="complete" && document.documentElement.dataset.theme==="dark"');
    await click('button[aria-pressed="false"]');
    await wait('!!document.querySelector("#auth-password")');
    await snapshot("mobile-dark-password");
    assert.deepEqual(consoleErrors,[]);
    console.log("Chrome: 320/390/768/1440px, labelled forms, mobile signup/OTP keyboard focus, reload persistence, sign-out, password mode, dark theme, and no console or hydration exceptions.");

  }
} finally {
  browser?.kill();
  work?.kill();
  mock.close();
}
