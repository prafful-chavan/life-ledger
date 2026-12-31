#!/usr/bin/env node
/**
 * End-to-end regression check. Run it before every push:   node tests/e2e/run.js
 *
 * Starts a local copy of the app, opens it in headless Chrome (no npm packages needed), creates a THROWAWAY vault with
 * made-up data (tests/e2e/fixture.js) and checks the things that have gone wrong before:
 *   • no JavaScript errors, every page renders, nothing overflows sideways on a phone
 *   • the same net worth everywhere, rebuilt independently from the raw records
 *   • savings compare income and spending from the same month; spelling variants of a category merge
 *   • goals that follow holdings, Data health (clean data passes, deliberately broken data is caught)
 *   • heavy files load only when needed
 *   • text contrast in light and dark mode, on desktop and phone
 * It never touches your real vault: it uses its own temporary Chrome profile.
 */
const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
const { build } = require("./fixture");

const ROOT = process.env.SITE_ROOT ? path.resolve(process.env.SITE_ROOT) : path.join(__dirname, "..", "..");   // SITE_ROOT: test the folder that will be published
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml" };
const VIEWS = ["dashboard", "finance", "advisor", "goals", "protection", "documents", "tax", "exercise", "habits", "career", "todo"];
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: Boolean(ok), detail }); console.log(`${ok ? "  ✓" : "  ✗"} ${name}${!ok && detail ? "\n      " + String(detail).slice(0, 400) : ""}`); };
const near = (a, b, tol = 1) => Math.abs(a - b) <= tol;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── tiny static server ────────────────────────────────────────────────────
function serve() {
  const requested = [];
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    requested.push(url.pathname);
    let file = path.join(ROOT, decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end("not found"); return; }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port, requested })));
}

// ── minimal Chrome DevTools client ────────────────────────────────────────
class CDP {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map(); this.handlers = [];
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.id && this.pending.has(msg.id)) { const { resolve, reject } = this.pending.get(msg.id); this.pending.delete(msg.id); msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result); }
      else if (msg.method) this.handlers.forEach((h) => h(msg));
    });
  }
  send(method, params = {}) { const id = ++this.id; this.ws.send(JSON.stringify({ id, method, params })); return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject })); }
  on(fn) { this.handlers.push(fn); }
  async eval(expression) {
    const r = await this.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text);
    return r.result.value;
  }
}

// Chrome now and then fails to open its debugging port on a busy CI machine; one failed start must not fail the whole run
async function launchChrome() {
  let last;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try { return await launchChromeOnce(); } catch (e) { last = e; console.log(`  (Chrome did not start, attempt ${attempt} of 3)`); }
  }
  throw last;
}

async function launchChromeOnce() {
  const port = 9300 + Math.floor(Math.random() * 500);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ll-e2e-"));
  const proc = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, "--no-first-run", "--no-default-browser-check", "--disable-gpu", "--hide-scrollbars", ...(process.env.CI ? ["--no-sandbox", "--disable-dev-shm-usage"] : []), "about:blank"], { stdio: "ignore" });
  for (let i = 0; i < 60; i++) {
    try { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const page = list.find((t) => t.type === "page"); if (page) return { proc, dir, wsUrl: page.webSocketDebuggerUrl }; } catch { /* not up yet */ }
    await sleep(250);
  }
  proc.kill(); throw new Error("Chrome did not start");
}

// ── contrast scanner that runs inside the page ────────────────────────────
const SCANNER = `(${function scan() {
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] }; };
  const over = (t, b) => ({ r: t.r * t.a + b.r * (1 - t.a), g: t.g * t.a + b.g * (1 - t.a), b: t.b * t.a + b.b * (1 - t.a), a: 1 });
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const bgOf = (el) => { const chain = []; for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a > 0) { chain.push(c); if (c.a >= 1) break; } } let base = { r: 255, g: 255, b: 255, a: 1 }; if (!chain.length || chain[chain.length - 1].a < 1) { const bb = parse(getComputedStyle(document.body).backgroundColor); base = bb && bb.a > 0 ? bb : base; } for (let i = chain.length - 1; i >= 0; i--) base = over(chain[i], base); return base; };
  const roots = [document.querySelector(".view.active"), document.querySelector(".topbar"), document.querySelector(".mobile-tabs, .tabbar")].filter(Boolean);
  const out = []; const seen = new Set();
  for (const root of roots) for (const el of root.querySelectorAll("*")) {
    if (seen.has(el)) continue; seen.add(el);
    const cs = getComputedStyle(el); if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) === 0) continue;
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    if (!Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    if (/activity-type-icon-pill|quick-act-icon/.test(String(el.className))) continue;   // emoji glyphs, not text
    let fg = parse(cs.color); if (!fg) continue; const bg = bgOf(el);
    let op = 1; for (let n = el; n && n !== document.body; n = n.parentElement) op *= Number(getComputedStyle(n).opacity);
    fg = { ...fg, a: fg.a * op }; const f = over(fg, bg);
    const size = parseFloat(cs.fontSize), bold = Number(cs.fontWeight) >= 700; const need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
    const cr = ratio(f, bg); if (cr < need && !el.disabled) out.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]} "${el.textContent.trim().slice(0, 24)}" ${cr.toFixed(2)}<${need}`);
  }
  return out;
}})()`;

(async () => {
  const { server, port, requested } = await serve();
  const base = `http://127.0.0.1:${port}/`;
  const { proc, wsUrl } = await launchChrome();
  const ws = new WebSocket(wsUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  const cdp = new CDP(ws);

  const errors = [];
  cdp.on((m) => {
    if (m.method === "Runtime.exceptionThrown") errors.push("exception: " + ((m.params.exceptionDetails.exception || {}).description || m.params.exceptionDetails.text));
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") {
      const t = m.params.args.map((a) => a.value || a.description || "").join(" ");
      if (!/Failed to load resource|net::ERR|ERR_INTERNET|gsi|fonts\.g/i.test(t)) errors.push("console.error: " + t);
    }
  });
  await Promise.all([cdp.send("Page.enable"), cdp.send("Runtime.enable"), cdp.send("Network.enable")]);
  // Live market prices would change the made-up household's numbers in the middle of a run (and differ from day to day), so the
  // price services are blocked: the fixture's own gold rate and prices stay in force and the totals can be checked exactly.
  await cdp.send("Network.setBlockedURLs", { urls: ["*://api.gold-api.com/*", "*://open.er-api.com/*", "*://api.frankfurter.dev/*", "*://query1.finance.yahoo.com/*", "*://query2.finance.yahoo.com/*", "*://groww.in/*"] });
  const viewport = (width, height) => cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: width < 700 });
  const goto = async (url) => { await cdp.send("Page.navigate", { url }); await sleep(2500); };
  const noAnim = () => cdp.eval(`(()=>{let s=document.getElementById('__noanim');if(!s){s=document.createElement('style');s.id='__noanim';s.textContent='*,*::before,*::after{animation:none!important;transition:none!important}';document.head.appendChild(s)}})()`);
  // Home folds its cards behind one-line rows; the older Home checks open them all first, as a user tapping each row would
  const unfoldHome = () => cdp.eval(`document.querySelectorAll('#dashboard > :is(#dayMeterPanel,#advisorCard,#taxCard,#metricGrid,#stalePanel,#portfolioPanel,#breakdownPanel,#pnlPanel,#salesPanel,.dashboard-layout)').forEach((e)=>e.classList.add('dash-open')); LifeLedgerApp.renderAll(); 0`);
  const view = async (v) => { await cdp.eval(`LifeLedgerNav.goToView(${JSON.stringify(v)})`); if (v === "dashboard") await unfoldHome(); await sleep(700); };
  const theme = async (t) => { await cdp.eval(`document.body.dataset.theme=${JSON.stringify(t)};document.documentElement.dataset.theme=${JSON.stringify(t)};0`); await sleep(250); };

  try {
    console.log("\nLife Ledger end-to-end check\n");
    await viewport(1280, 900);
    await goto(base);

    // 1. create a throwaway vault through the real screen
    console.log("Start-up");
    await cdp.eval(`(()=>{document.getElementById('setupPassword').value='e2e-throwaway-pass-1';document.getElementById('setupPasswordConfirm').value='e2e-throwaway-pass-1';document.getElementById('createVaultButton').click()})()`);
    let ready = false;
    for (let i = 0; i < 40 && !ready; i++) { await sleep(500); ready = await cdp.eval(`Boolean(window.LifeLedgerApp && document.getElementById('appShell') && !document.getElementById('appShell').classList.contains('hidden'))`); }
    check("a new vault is created and the app opens", ready);
    check("the heavy files are not loaded at start-up", !requested.some((p) => /interview-db|xlsx/.test(p)), requested.filter((p) => /interview-db|xlsx/.test(p)).join(", "));

    // 1a. "Remember this device" never keeps the password: a non-extractable key does the remembering
    console.log("\nRemember this device");
    const PW = "e2e-throwaway-pass-1";
    const waitReady = async () => { let ok = false; for (let i = 0; i < 40 && !ok; i++) { await sleep(500); ok = await cdp.eval(`Boolean(window.LifeLedgerApp && document.getElementById('appShell') && !document.getElementById('appShell').classList.contains('hidden'))`); } return ok; };
    const rememberLook = () => cdp.eval(`(async()=>{ const all=[]; for (const st of [localStorage, sessionStorage]) for (let i=0;i<st.length;i++) all.push(st.key(i)+'='+st.getItem(st.key(i)));
      const rec = await new Promise((res)=>{ const r=indexedDB.open('lifeLedgerRemember',1); r.onupgradeneeded=()=>r.result.createObjectStore('k'); r.onsuccess=()=>{ const g=r.result.transaction('k').objectStore('k').get('v2'); g.onsuccess=()=>res(g.result||null); g.onerror=()=>res(null); }; r.onerror=()=>res(null); });
      return {leak: all.some((x)=>x.includes(${JSON.stringify(PW)})), marker: localStorage.getItem('lifeLedgerRemember:v2'), legacy: localStorage.getItem('lifeLedgerRemember:v1'), rec: rec && {v: rec.v, type: rec.key && rec.key.type, extractable: rec.key && rec.key.extractable, days: Math.round((rec.expiresAt-Date.now())/86400000), token: /^[0-9a-f]{64}$/.test(rec.token||''), hasPassword: JSON.stringify(Object.keys(rec)).includes('password')} }; })()`);
    const rem1 = await rememberLook();
    check("remembering this device keeps no copy of the password in browser storage", !rem1.leak && rem1.rec && !rem1.rec.hasPassword && !rem1.legacy, JSON.stringify(rem1));
    check("what is kept is a non-extractable key, valid for 30 days, and the sync token", rem1.rec && rem1.rec.v === 2 && rem1.rec.type === "secret" && rem1.rec.extractable === false && rem1.rec.days >= 29 && rem1.rec.days <= 30 && rem1.rec.token && rem1.marker, JSON.stringify(rem1));
    await goto(base);
    check("reopening the app unlocks it from the remembered key, no password typed", await waitReady());
    // saving after a remembered unlock works without the password, and the change survives another reopen
    await cdp.eval(`(async()=>{ const s=LifeLedgerApp.getState(); s.taxProfile={...(s.taxProfile||{}), e2eRemember: 'kept'}; await LifeLedgerAuth.saveAppData(s); await new Promise(r=>setTimeout(r,1500)); return 1; })()`);
    await goto(base); await waitReady();
    check("a change saved after a remembered unlock is still there after reopening", await cdp.eval(`(LifeLedgerApp.getState().taxProfile||{}).e2eRemember === 'kept'`));
    // an old record that held the password in plain text is converted and deleted
    await cdp.eval(`(async()=>{ await new Promise((res)=>{ const r=indexedDB.open('lifeLedgerRemember',1); r.onsuccess=()=>{ const t=r.result.transaction('k','readwrite'); t.objectStore('k').delete('v2'); t.oncomplete=()=>res(); }; });
      localStorage.removeItem('lifeLedgerRemember:v2'); localStorage.setItem('lifeLedgerRemember:v1', JSON.stringify({expiresAt: Date.now()+5*86400000, password: ${JSON.stringify(PW)}, ok:true})); return 1; })()`);
    await goto(base);
    check("an old plain-text record still unlocks once, then is converted", await waitReady());
    const rem2 = await rememberLook();
    check("the plain-text password is gone after the conversion; the safe key is in its place", !rem2.leak && !rem2.legacy && rem2.rec && rem2.rec.extractable === false && rem2.rec.days >= 4 && rem2.rec.days <= 5, JSON.stringify(rem2));
    // a bad remembered record (an extractable key) is refused and the app asks for the password
    await cdp.eval(`(async()=>{ const k = await crypto.subtle.generateKey({name:'AES-GCM',length:256}, true, ['encrypt','decrypt']);
      await new Promise((res)=>{ const r=indexedDB.open('lifeLedgerRemember',1); r.onsuccess=()=>{ const t=r.result.transaction('k','readwrite'); t.objectStore('k').put({v:2, expiresAt:Date.now()+86400000, key:k, salt:'AAAA', token:'a'.repeat(64)}, 'v2'); t.oncomplete=()=>res(); }; }); return 1; })()`);
    await goto(base); await sleep(1500);
    check("a remembered record with a readable key is refused: the password screen shows", await cdp.eval(`document.getElementById('appShell').classList.contains('hidden')`) && (await rememberLook()).rec === null);
    await cdp.eval(`(()=>{document.getElementById('loginPassword').value=${JSON.stringify(PW)}; document.getElementById('loginForm')?.requestSubmit?.() || document.getElementById('loginButton')?.click(); return 1})()`);
    check("typing the password still unlocks, and remembers safely again", await waitReady() && (await rememberLook()).rec && (await rememberLook()).rec.extractable === false);
    await cdp.eval(`LifeLedgerAuth.logout(); 0`); await sleep(800);
    const rem3 = await rememberLook();
    check("signing out forgets the remembered key", rem3.rec === null && !rem3.marker, JSON.stringify(rem3));
    await cdp.eval(`(()=>{document.getElementById('loginPassword').value=${JSON.stringify(PW)}; document.getElementById('loginForm')?.requestSubmit?.() || document.getElementById('loginButton')?.click(); return 1})()`);
    check("after signing out, typing the password unlocks again", await waitReady());

    // 1b. Protection on a brand-new vault: the empty ₹0 rows are put in place once
    console.log("\nProtection");
    // made-up birth dates: the app has none of its own
    await cdp.eval(`(()=>{ LifeLedgerApp.getState().people={me:{dob:'1990-10-15'},wife:{dob:'1992-05-15'}}; LifeLedgerApp.renderAll(); return 0; })()`);
    await view("protection");
    await sleep(800);
    const seeded = await cdp.eval(`({cards:document.querySelectorAll('#protectionBody .prot-card').length, empty:document.querySelectorAll('#protectionBody .prot-card.is-empty').length, state:{v:LifeLedgerApp.getState().vehicles.length,i:LifeLedgerApp.getState().insurance.length,s:LifeLedgerApp.getState().protectionSeeded}})`);
    check("first visit puts in 1 vehicle and 4 policies, all at ₹0 for you to fill", seeded.state.v === 1 && seeded.state.i === 4 && seeded.state.s && seeded.empty === 5, JSON.stringify(seeded));
    const people = await cdp.eval(`document.querySelector('#protectionBody .prot-people').innerText.split(String.fromCharCode(10)).join(' | ')`);
    check("both birth dates show an age and a birthday countdown", /Prafful[\s\S]*years old[\s\S]*turns/.test(people) && /Archana[\s\S]*years old[\s\S]*turns/.test(people) && (await cdp.eval(`[...document.querySelectorAll('[data-dob]')].map(i=>i.value).join(',')`)) === "1990-10-15,1992-05-15", people);

    // 2. load the made-up household
    const { state, expected } = build(new Date());
    // keep the day's first snapshot (made at start-up, when no gold existed) so the "first holding added later the same day" case is exercised
    state.netWorthHistory = await cdp.eval(`JSON.parse(JSON.stringify(LifeLedgerApp.getState().netWorthHistory || []))`);
    await cdp.eval(`LifeLedgerApp.applyRemoteData(${JSON.stringify(state)}); 0`);
    await sleep(1500);
    await noAnim();

    // 3. numbers
    console.log("\nNumbers");
    const snap = await cdp.eval(`LifeLedgerApp.getNetWorthSnapshot()`);
    check("gold added after the day's first snapshot is counted at weight × rate", near(snap.gold, expected.goldLive, 1), `gold: ${snap.gold} vs ${expected.goldLive}`);
    const expectedAssets = expected.assetsWithoutUs - expected.goldTyped + snap.gold + snap.usStocks;
    const expectedNW = expectedAssets - expected.liabilities;
    check("net worth equals an independent sum of the raw records", near(snap.netWorth, expectedNW), `app ${snap.netWorth} vs expected ${expectedNW}`);
    check("mutual funds count redemptions (net units × NAV)", near(snap.mutualFunds, expected.mfNet), `app ${snap.mutualFunds} vs ${expected.mfNet}`);
    // A doubled value that was locked into today's record must be recomputed once the rows are corrected (19 Oct incident)
    const relock = await cdp.eval(`(()=>{const s=LifeLedgerApp.getState(); const today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'}); const live=LifeLedgerApp.getNetWorthSnapshot().mutualFunds;
      let rec=(s.netWorthHistory||[]).find(e=>e.date===today); const orig=rec?JSON.stringify(rec):null; if(!rec){rec={id:'nwh-e2e',date:today}; s.netWorthHistory=[...(s.netWorthHistory||[]),rec]}
      rec.mutualFunds=live*2; rec.settled={...(rec.settled||{}),mutualFunds:true}; rec.asOf={...(rec.asOf||{}),mutualFunds:new Date(Date.now()+3600000).toISOString()}; delete rec.holdSig;
      const after=LifeLedgerApp.getNetWorthSnapshot().mutualFunds; if(orig){const i=s.netWorthHistory.findIndex(e=>e.date===today); s.netWorthHistory[i]=JSON.parse(orig)} else {s.netWorthHistory=s.netWorthHistory.filter(e=>e.id!=='nwh-e2e')}; return JSON.stringify({live,locked:live*2,after})})()`);
    const rl = JSON.parse(relock);
    check("a doubled value locked into today's record is recomputed from the current rows", near(rl.after, rl.live, 1), JSON.stringify(rl));
    if (process.env.DEBUG) { const s2 = await cdp.eval(`(()=>{const s=LifeLedgerApp.getNetWorthSnapshot(); return JSON.stringify({nw:s.netWorth,mf:s.mutualFunds,st:s.stocks,us:s.usStocks,gold:s.gold,settled:s.settled,asOf:s.asOf, rec:(LifeLedgerApp.getState().netWorthHistory||[]).map(h=>({d:h.date,nw:h.netWorth,mf:h.mutualFunds,gold:h.gold,settled:h.settled}))})})()`); console.log('SNAP-BEFORE-VIEW', s2); }
    await view("dashboard");
    const hero = await cdp.eval(`document.getElementById('heroValue').textContent`);
    if (process.env.DEBUG) console.log('HERO', hero, await cdp.eval(`JSON.stringify(LifeLedgerApp.getNetWorthSnapshot().netWorth)`));
    const parseINR = (s) => Number(String(s).replace(/[^\d.]/g, ""));
    check("dashboard net worth matches", near(parseINR(hero), snap.netWorth, 1), `${hero} vs snapshot ${snap.netWorth} (us ${snap.usStocks})`);
    await view("finance");
    const cards = await cdp.eval(`Array.from(document.querySelectorAll('#financeSummary .metric-card')).map(c=>c.innerText.replace(/\\n+/g,' | '))`);
    const fNW = cards.find((c) => /NET WORTH/i.test(c)) || "";
    check("finance net worth matches the dashboard", near(parseINR(fNW.split("|")[1]), snap.netWorth, 1), fNW);
    const saved = cards.find((c) => /SAVED|LEFT FROM/i.test(c)) || "";
    check("savings = latest salary minus this month's spending (salary lands at month end, pays next month)", near(parseINR(saved.split("|")[1]), expected.savedCycle, 1) && saved.includes(expected.savingsRatePct + "%"), saved);
    const advTotal = await cdp.eval(`LifeLedgerAdvisor.analyze(LifeLedgerApp.getAdvisorInput()).metrics.total`);
    check("advisor total equals finance total assets", near(advTotal, snap.totalAssets, 150), `advisor ${advTotal} vs ${snap.totalAssets}`);
    await view("dashboard");
    const mix = await cdp.eval(`(Array.from(document.querySelectorAll('#dashboard .panel')).find(p=>/Expense mix/.test(p.innerText))||{innerText:''}).innerText`);
    check("spelling variants of a category are merged (EMI = 25,000 in one row)", /25,000\.00/.test(mix) && !/EMI-\s/.test(mix.replace(/EMI - /g, "")), mix.replace(/\n+/g, " | ").slice(0, 200));
    await view("goals");
    const goalsText = await cdp.eval(`document.querySelectorAll('#goalsGrid .goal-row[aria-expanded="false"]').forEach(b=>b.click()); document.getElementById('goals').innerText`);
    check("a goal that follows mutual funds shows the live value and says so", /Follows your mutual funds automatically/i.test(goalsText) && goalsText.includes(String(expected.mfNet).replace(/(\d)(?=(\d\d)+\d$)/g, "$1,").replace(/^(\d+),(\d{3})$/, "$1,$2")), goalsText.slice(0, 200));

    // 3a2. Goals plan: what the goals ask per day, the sheet import (asks first, runs once), goals that are not money, every width
    const gpBefore = JSON.parse(await cdp.eval(`JSON.stringify({n:LifeLedgerApp.getState().goals.length, panel:document.getElementById('goalsPlanPanel').innerText})`));
    check("goals: the plan panel says what the goals ask per day and per month", /What your goals ask each day/.test(gpBefore.panel) && /a day/.test(gpBefore.panel) && /a month/.test(gpBefore.panel), gpBefore.panel.slice(0, 200));
    const imp1 = JSON.parse(await cdp.eval(`(async()=>{ const asked=[]; window.confirm=(m)=>{asked.push(m); return true;}; document.getElementById('goalsSheetImportBtn').click(); await new Promise(r=>setTimeout(r,600)); const S=LifeLedgerApp.getState(); Object.assign(S.goals.find(g=>g.sheetKey==='sheet:weight-partner'),{current:58,start:58,target:46}); LifeLedgerApp.renderAll(); await new Promise(r=>setTimeout(r,300)); document.querySelectorAll('#goalsGrid .goal-row[aria-expanded="false"]').forEach(b=>b.click()); const txt=document.getElementById('goals').innerText;
      return JSON.stringify({asked:asked.length, msg:asked[0]||'', n:S.goals.length, keys:S.goals.filter(g=>g.sheetKey).length, measure:S.goals.filter(g=>g.kind==='measure').length, income:S.goals.filter(g=>g.kind==='income').length, nw:(S.goals.find(g=>g.kind==='networth')||{}).track, groups:[...document.querySelectorAll('#goalsGrid .goal-group-head h3')].map(h=>h.innerText).join('|'), kgCard:/58 kg now, target 46 kg/.test(txt)&&/BMI 22.7 now, 18 at target/.test(txt)&&/under the usual 18.5 floor/.test(txt)&&/47.4 to 63.7 kg/.test(txt), hoursCard:/0 h of 3 h this week/.test(txt)&&/0 h of 5 h this week/.test(txt), fightsCard:/None logged this month, at most 2/.test(txt), incomeCard:/Now ₹0 a month, target ₹50,000\.00/.test(txt)||/a month still to add/.test(txt), overall:document.getElementById('goalStatProgress').innerText, monthly:document.getElementById('goalStatMonthly').innerText, panel:document.getElementById('goalsPlanPanel').innerText}); })()`));
    check("goals: importing the sheet asks first and adds every goal", imp1.asked === 1 && /Add 30 goals/.test(imp1.msg) && imp1.n === gpBefore.n + 30 && imp1.keys === 30 && imp1.measure === 12 && imp1.income === 3 && imp1.nw === "All my assets", JSON.stringify(imp1).slice(0, 300));
    check("goals: they are grouped by category, each in its own unit (kg with BMI from height, hours a week, a ceiling, income)", /^Money\|Income\|Body and health\|Time with people\|Skills and work$/.test(imp1.groups) && imp1.kgCard && imp1.hoursCard && imp1.fightsCard && imp1.incomeCard, JSON.stringify([imp1.groups, imp1.kgCard, imp1.hoursCard, imp1.fightsCard, imp1.incomeCard]));
    check("goals: the overall progression does not add in the portfolio or income goals", !/5,00,00,000/.test(imp1.overall) && imp1.monthly !== "—", imp1.overall + " | " + imp1.monthly);
    check("goals: the panel lists the personal and income goals as not added in", /15 income and personal goals/.test(imp1.panel), imp1.panel.slice(0, 400));
    const imp2 = JSON.parse(await cdp.eval(`(async()=>{ let asked=0; window.confirm=()=>{asked++; return true;}; const before=LifeLedgerApp.getState().goals.length; document.getElementById('goalsSheetImportBtn').click(); await new Promise(r=>setTimeout(r,400)); return JSON.stringify({asked, same:LifeLedgerApp.getState().goals.length===before}); })()`));
    check("goals: importing the sheet again changes nothing and does not ask", imp2.asked === 0 && imp2.same, JSON.stringify(imp2));
    const rows = JSON.parse(await cdp.eval(`(async()=>{ const cards=()=>[...document.querySelectorAll('#goalsGrid .goal-card')];
      cards().forEach(c=>{ if(!c.querySelector('.goal-body').hidden) c.querySelector('.goal-row').click(); });
      const shut=cards().every(c=>c.querySelector('.goal-body').hidden); const short=Math.max(...cards().map(c=>c.offsetHeight));
      cards()[0].querySelector('.goal-row').click(); const one=cards().filter(c=>!c.querySelector('.goal-body').hidden).length; const tall=cards()[0].offsetHeight;
      LifeLedgerApp.renderAll(); await new Promise(r=>setTimeout(r,300)); const stays=!cards()[0].querySelector('.goal-body').hidden;
      cards()[0].querySelector('.goal-row').click(); const closed=cards()[0].querySelector('.goal-body').hidden; cards().forEach(c=>c.querySelector('.goal-row').click()); return JSON.stringify({shut,short,one,tall,stays,closed}); })()`));
    check("goals: each is a short line that opens on tap, stays open after a redraw and closes again", rows.shut && rows.short < 130 && rows.one === 1 && rows.tall > rows.short && rows.stays && rows.closed, JSON.stringify(rows));
    const logt = JSON.parse(await cdp.eval(`(async()=>{ const card=[...document.querySelectorAll('#goalsGrid .goal-card')].find(c=>/More time with family/.test(c.innerText)); const f=card.querySelector('.measure-form'); f.querySelector('input').value='1.5'; f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})); await new Promise(r=>setTimeout(r,500)); const c2=[...document.querySelectorAll('#goalsGrid .goal-card')].find(c=>/More time with family/.test(c.innerText)); const wcard=[...document.querySelectorAll('#goalsGrid .goal-card')].find(c=>/Healthy weight \\(partner\\)/.test(c.innerText)); const wf=wcard.querySelector('.measure-form'); wf.querySelector('input').value='56.5'; wf.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})); await new Promise(r=>setTimeout(r,500)); const w2=[...document.querySelectorAll('#goalsGrid .goal-card')].find(c=>/Healthy weight \\(partner\\)/.test(c.innerText)); const g=LifeLedgerApp.getState().goals; return JSON.stringify({time:c2.innerText.replace(/\\n+/g,' | ').match(/[0-9.]+ h of 3 h this week/)[0], weight:w2.innerText.match(/[0-9.]+ kg now, target 46 kg/)[0], logged:(g.find(x=>x.sheetKey==='sheet:family-time')||{}).log, wlog:(g.find(x=>x.sheetKey==='sheet:weight-partner')||{}).current}); })()`));
    check("goals: logging hours moves the weekly bar, and a typed weight is saved and shown", logt.time === "1.5 h of 3 h this week" && logt.weight === "56.5 kg now, target 46 kg" && logt.logged && logt.logged.length === 1 && logt.wlog === 56.5, JSON.stringify(logt));
    const grow = JSON.parse(await cdp.eval(`(async()=>{ const sel=()=>{ const n=[...document.querySelectorAll('#goalsPlanPanel .goals-plan-note')].find(x=>/net-worth goal/.test(x.innerText)); return n.querySelectorAll('b')[1].innerText; }; const a=sel(); const i=document.getElementById('goalGrowthInput'); i.value='12'; i.dispatchEvent(new Event('change',{bubbles:true})); await new Promise(r=>setTimeout(r,500)); const b=sel(); const saved=LifeLedgerApp.getState().ruleSettings.goalGrowthPct; return JSON.stringify({a,b,saved}); })()`));
    check("goals: setting growth on the portfolio goal lowers the daily ask and is saved", grow.saved === 12 && grow.a !== grow.b, JSON.stringify(grow));
    const honest = JSON.parse(await cdp.eval(`(()=>{ const t=e=>e?e.innerText:''; const cards=[...document.querySelectorAll('#goalsGrid .goal-card')]; const cap=cards.find(c=>/late work nights/.test(c.innerText)); const money=(x)=>x.replace(/[^0-9]/g,'');
      const rows=[...document.querySelectorAll('.goals-plan-table tbody tr')].map(r=>[r.cells[0].innerText.trim(), money(r.cells[3].innerText)]);
      const differ=rows.filter(([n,m])=>{ const c=cards.find(x=>x.querySelector('.goal-card-title').innerText.trim().endsWith(n)); const b=c&&c.querySelectorAll('.goal-need b'); return !b||money(b[2].innerText)!==m; });
      const n=Number((t(document.getElementById('goalStatMonthlySub')).match(/for (\\d+) goal/)||[])[1]); const S=LifeLedgerApp.getState(); const saving=S.goals.filter(g=>!g.kind&&Number(g.target)>Number(g.saved||0)&&g.dueDate).length;
      return JSON.stringify({cap:t(cap&&cap.querySelector('.goal-time-left')), rows:rows.length, differ, n, saving, paise:/\\.00\\b/.test(document.getElementById('goals').innerText)}); })()`));
    check("goals: a habit is never 'Completed', the table and the cards ask the same a month, only the goals added up are counted, whole rupees", /Within the limit this month/.test(honest.cap) && honest.rows > 0 && honest.differ.length === 0 && honest.n === honest.saving && !honest.paise, JSON.stringify(honest));
    await cdp.eval(`(()=>{const S=LifeLedgerApp.getState(); S.ruleSettings={}; S.goals=S.goals.filter(g=>!g.sheetKey); LifeLedgerApp.renderAll();})()`);
    for (const w of [390, 768, 1280]) {
      await viewport(w, 900); await sleep(300);
      const fit = await cdp.eval(`(async()=>{ const S=LifeLedgerApp.getState(); document.getElementById('goalsSheetImportBtn').click(); await new Promise(r=>setTimeout(r,500)); const page=document.documentElement.scrollWidth-document.documentElement.clientWidth; const bad=[]; document.querySelectorAll('#goalsPlanPanel, #goalsPlanPanel table, #goalsGrid .goal-card').forEach(e=>{ if (e.scrollWidth>e.clientWidth+1) bad.push((e.id||e.className||e.tagName)+' client '+e.clientWidth+' scroll '+e.scrollWidth+' view '+getComputedStyle(document.getElementById('goals')).display); }); const pr=document.getElementById('goalsPlanPanel').getBoundingClientRect().right; const wide=[...document.querySelectorAll('#goalsPlanPanel *')].filter(x=>x.getBoundingClientRect().right>pr+1).slice(0,4).map(x=>x.tagName+'.'+x.className+' '+Math.round(x.getBoundingClientRect().right-pr)); S.goals=S.goals.filter(g=>!g.sheetKey); S.ruleSettings={}; LifeLedgerApp.renderAll(); return JSON.stringify({w:innerWidth,page,bad,wide}); })()`);
      const fj = JSON.parse(fit); check(`goals at ${w}px: the plan panel, its table, every card and the page fit`, fj.bad.length === 0 && fj.page <= 1, fit);
    }
    await viewport(1280, 900); await sleep(300);

    // goals saved by the first version (progress out of 100) are upgraded in place, not duplicated
    const upg = JSON.parse(await cdp.eval(`(async()=>{ const S=LifeLedgerApp.getState(); const keep=S.goals; S.goals=[{id:'h',name:'Home',category:'Finance',owner:'Both',target:4000000,saved:500000,dueDate:'2028-06-30'},{id:'o1',name:'Eat home-cooked food',category:'Health',owner:'Both',kind:'score',target:100,saved:0,sheetKey:'sheet:home-food',dueDate:'2030-12-31'},{id:'o2',name:'Healthy weight (partner)',category:'Health',owner:'Wife',kind:'score',target:100,saved:0,sheetKey:'sheet:weight-partner',dueDate:'2030-12-31'}]; LifeLedgerApp.renderAll(); const asked=[]; window.confirm=(m)=>{asked.push(m); return true;}; document.getElementById('goalsSheetImportBtn').click(); await new Promise(r=>setTimeout(r,600)); const g=LifeLedgerApp.getState().goals; const hf=g.filter(x=>x.name==='Eat home-cooked food'); const out={msg:asked[0]||'', hfCount:hf.length, unit:hf[0]&&hf[0].unit, target:hf[0]&&hf[0].target, kind:hf[0]&&hf[0].kind, cur:(g.find(x=>x.id==='o2')||{}).current, h:(g.find(x=>x.id==='o2')||{}).heightCm, home:(g.find(x=>x.id==='h')||{}).target, fights:g.filter(x=>x.sheetKey==='sheet:late-nights').length}; LifeLedgerApp.getState().goals=keep; LifeLedgerApp.getState().ruleSettings={}; LifeLedgerApp.renderAll(); return JSON.stringify(out); })()`));
    check("goals: earlier goals get their unit and category in place (no duplicates), and a missing goal is added", /Give 2 goals their own unit/.test(upg.msg) && upg.hfCount === 1 && upg.unit === "days/week" && upg.target === 6 && upg.kind === "measure" && upg.cur === undefined && upg.h === 160 && upg.home === 5000000 && upg.fights === 1, JSON.stringify(upg));

    // 3b. Protection with data: totals, renewals, adding a policy, marking one paid
    await view("protection");
    await sleep(800);
    const prot = JSON.parse(await cdp.eval(`(()=>{const stats=[...document.querySelectorAll('#protectionBody .prot-stat')].map(s=>s.innerText.split(String.fromCharCode(10)).join(' | ')); return JSON.stringify({stats:stats, hasAlert:!!document.querySelector('#protectionBody .prot-alert'), text:document.getElementById('protectionBody').innerText})})()`));
    check("vehicle value, yearly premiums and renewals-soon add up", /Vehicles worth \| ₹1,00,000/i.test(prot.stats[0]) && /₹42,000/.test(prot.stats[1]) && /Renewals soon \| 1/i.test(prot.stats[2]) && prot.hasAlert, JSON.stringify(prot.stats));
    check("term cover below/above the 10–15× guide is judged (₹3 crore is in the guide)", /Term life · Prafful[\s\S]*In the guide/.test(prot.text), prot.text.slice(0, 200));
    const before = await cdp.eval(`LifeLedgerApp.getState().insurance.length`);
    await cdp.eval(`(()=>{document.querySelector('#protectionBody [data-act="add"][data-kind="insurance"]').click(); const f=document.getElementById('protectionForm'); f.querySelector('[name=type]').value='Accident'; f.querySelector('[name=insurer]').value='Test Insurer'; f.querySelector('[name=cover]').value='500000'; f.querySelector('[name=premium]').value='1000'; f.querySelector('[name=frequency]').value='Monthly'; f.querySelector('[name=nextDue]').value='2030-01-31'; f.requestSubmit(); return 0})()`);
    await sleep(700);
    const added = await cdp.eval(`({n:LifeLedgerApp.getState().insurance.length, shown:document.getElementById('protectionBody').innerText.includes('Test Insurer'), closed:document.getElementById('protectionModal').hidden})`);
    check("adding a policy saves it, shows it and closes the dialog", added.n === before + 1 && added.shown && added.closed, JSON.stringify(added));
    await cdp.eval(`(()=>{const id=LifeLedgerApp.getState().insurance.find(p=>p.insurer==='Test Insurer').id; document.querySelector('[data-act="paid"][data-id="'+id+'"]').click(); return 0})()`);
    await sleep(500);
    // Employer group cover: the form has the field; meeting the guide only through it gets its own status, then back to own
    const setEmployer = (v) => cdp.eval(`(()=>{document.querySelector('[data-act="edit"][data-kind="insurance"][data-id="ins-test-1"]').click(); const f=document.getElementById('protectionForm'); const s=f.querySelector('[name=employer]'); if(!s) return 'no field'; s.value='${v}'; f.requestSubmit(); return 'ok'})()`);
    const empSet = await setEmployer("Yes"); await sleep(600);
    const emp = JSON.parse(await cdp.eval(`JSON.stringify({stored: LifeLedgerApp.getState().insurance.find(p=>p.id==='ins-test-1').employer, text: document.getElementById('protectionBody').innerText})`));
    check("health cover only through the employer is shown apart and asks for your own", empSet === "ok" && emp.stored === "Yes" && /Health cover \(family\)[\s\S]*employer group cover ₹10,00,000[\s\S]*Only through the employer/i.test(emp.text) && /Employer cover/.test(emp.text), emp.text.slice(emp.text.indexOf("Health cover"), emp.text.indexOf("Health cover") + 260));
    await setEmployer("No"); await sleep(600);
    check("marking it an own policy again puts it back in the guide", /Health cover \(family\)[\s\S]{0,120}In the guide/.test(await cdp.eval(`document.getElementById('protectionBody').innerText`)));

    // 3b-2. Tax is woven into the rest of the app: dashboard card, Wealth Advisor, Hey Prafful
    await view("dashboard"); await sleep(900);
    const tcard = await cdp.eval(`(()=>{const c=document.getElementById('taxCard'); return JSON.stringify({shown: !!c && !c.hidden, text: c ? c.innerText : ''})})()`);
    const tc = JSON.parse(tcard);
    check("dashboard shows a tax card with this year's tax and the next date", tc.shown && /Tax this year/.test(tc.text) && /₹[\d,]+/.test(tc.text) && /Open tax plan/.test(tc.text), tc.text.slice(0, 200));
    await cdp.eval(`document.getElementById('taxOpenBtn').click()`); await sleep(600);
    check("the tax card opens the Tax page", await cdp.eval(`!document.getElementById('tax').hidden`));
    const taxInAdvisor = await cdp.eval(`(()=>{const inp=LifeLedgerApp.getAdvisorInput(); return !!(inp.tax && inp.tax.taxIfSold && inp.tax.brief && /=== TAX/.test(inp.tax.brief))})()`);
    check("the Wealth Advisor receives the tax engine's figures", taxInAdvisor);
    check("Hey Prafful can read a 'tax' briefing", await cdp.eval(`(()=>{try{return !!(window.LifeLedgerKnowledge && LifeLedgerKnowledge.runTool && /=== TAX/.test(String((LifeLedgerKnowledge.runTool('get_module',{id:'tax'},LifeLedgerApp.getState())||{}).text)))}catch(e){return String(e)}})()`));

    // 3c. Tax page: tabs, plan numbers, audit of a filed return, family money, data round-trip
    await view("tax");
    await sleep(900);
    const tax = JSON.parse(await cdp.eval(`(()=>{const b=document.getElementById('taxBody'); return JSON.stringify({tabs:[...b.querySelectorAll('.tax-tab')].map(t=>t.innerText), text:b.innerText, stats:b.querySelectorAll('.prot-stat').length})})()`));
    check("tax page shows its seven tabs and the two people", tax.tabs.join(",") === "Today,Plan,Savings,Returns,Family money,Rules,Data" && tax.stats >= 2 && /Prafful/.test(tax.text) && /Archana/.test(tax.text), JSON.stringify(tax.tabs));
    check("tax page lists what to do next, including a user checklist item", /What to do next/.test(tax.text) && /Make a will/.test(tax.text), tax.text.slice(0, 300));
    await cdp.eval(`document.querySelector('[data-tax-tab="plan"]').click()`); await sleep(300);
    const plan = await cdp.eval(`document.getElementById('taxBody').innerText`);
    check("plan compares both regimes with rupee amounts", /new regime/i.test(plan) && /old regime/i.test(plan) && /ways to pay less/i.test(plan) && /₹[\d,]+/.test(plan), plan.slice(0, 300));
    await cdp.eval(`(()=>{const i=document.querySelector('[data-tax-field="employerNps"][data-who="Me"]'); i.value='120000'; i.dispatchEvent(new Event('change',{bubbles:true})); return 0})()`); await sleep(400);
    check("changing an input saves it to the vault state", (await cdp.eval(`LifeLedgerApp.getState().taxProfile.employerNps.Me`)) === 120000);
    await cdp.eval(`document.querySelector('[data-tax-tab="savings"]').click()`); await sleep(400);
    const sav = await cdp.eval(`document.getElementById('taxBody').innerText`);
    check("savings tab ranks moves with this-year and every-year amounts", /could save this year/i.test(sav) && /the moves, biggest first/i.test(sav) && /this year/i.test(sav) && /every year/i.test(sav), JSON.stringify(sav.slice(0, 400)));
    check("savings tab compares regimes, family income, side business and next year", /old or new regime/i.test(sav) && /who should earn/i.test(sav) && /side business/i.test(sav) && /next year/i.test(sav));
    await cdp.eval(`(()=>{const i=document.querySelector('[data-tax-num="sideBusinessProfit"]'); i.value='300000'; i.dispatchEvent(new Event('change',{bubbles:true})); return 0})()`); await sleep(500);
    check("a side-business profit is saved and shown in the table", (await cdp.eval(`LifeLedgerApp.getState().taxProfile.sideBusinessProfit`)) === 300000 && /₹3,00,000/.test(await cdp.eval(`document.getElementById('taxBody').innerText`)));
    await cdp.eval(`document.querySelector('[data-tax-tab="returns"]').click()`); await sleep(300);
    const rets = await cdp.eval(`document.getElementById('taxBody').innerText`);
    check("returns tab flags the unsupported claims and the unfiled year", /Exempt allowances above Form 16/i.test(rets) && /Employer NPS \(80CCD\(2\)\) without an NPS contribution/i.test(rets) && /No return filed/.test(rets), rets.slice(0, 400));
    // add, edit and delete a year's return through the dialog
    const nBefore = await cdp.eval(`LifeLedgerApp.getState().taxReturns.length`);
    await cdp.eval(`document.querySelector('[data-tax-ret="add"]').click()`); await sleep(300);
    check("'Add a year' opens the return dialog", await cdp.eval(`!document.getElementById('taxReturnModal').hidden && !!document.querySelector('#taxReturnForm [name="f:filed.grossSalary"]')`));
    await cdp.eval(`(()=>{const f=document.getElementById('taxReturnForm'); const set=(n,v)=>{f.querySelector('[name="f:'+n+'"]').value=v}; set('person','Wife'); set('fy','2024-25'); set('filed.form','ITR-2'); set('filed.regime','new'); set('filed.grossSalary','400000'); set('filed.totalTax','0'); set('filed.taxesPaid','0'); document.getElementById('taxPrefill').click(); f.requestSubmit(); return 0})()`); await sleep(700);
    const added2 = await cdp.eval(`(()=>{const s=LifeLedgerApp.getState(); const r=s.taxReturns.find(x=>x.fy==='2024-25'&&x.person==='Wife'); return JSON.stringify({n:s.taxReturns.length, r, closed:document.getElementById('taxReturnModal').hidden, shown:/Archana · FY 2024-25/.test(document.getElementById('taxBody').innerText)})})()`);
    const a2 = JSON.parse(added2);
    check("saving the dialog stores the year (empty fields are not stored as zero) and shows it", a2.n === nBefore + 1 && a2.r && a2.r.filed.grossSalary === 400000 && a2.r.filed.deductions === undefined && a2.closed && a2.shown, added2.slice(0, 300));
    await cdp.eval(`(()=>{const id=LifeLedgerApp.getState().taxReturns.find(x=>x.fy==='2024-25'&&x.person==='Wife').id; document.querySelector('[data-tax-ret="edit"][data-id="'+id+'"]').click(); return 0})()`); await sleep(300);
    await cdp.eval(`(()=>{const f=document.getElementById('taxReturnForm'); f.querySelector('[name="f:filed.totalTax"]').value='1500'; f.requestSubmit(); return 0})()`); await sleep(700);
    check("editing a year updates it in place", (await cdp.eval(`(()=>{const s=LifeLedgerApp.getState(); const r=s.taxReturns.filter(x=>x.fy==='2024-25'&&x.person==='Wife'); return r.length===1 && r[0].filed.totalTax===1500})()`)));
    await cdp.eval(`(()=>{const id=LifeLedgerApp.getState().taxReturns.find(x=>x.fy==='2024-25'&&x.person==='Wife').id; document.querySelector('[data-tax-ret="del"][data-id="'+id+'"]').click(); return 0})()`); await sleep(300);
    await cdp.eval(`document.querySelector('#taxAsk [data-tax-ask="yes"]').click()`); await sleep(500);
    check("deleting a year asks in the page and removes it", (await cdp.eval(`LifeLedgerApp.getState().taxReturns.length`)) === nBefore);
    await cdp.eval(`(()=>{const c=document.querySelector('[data-tax-file="form16"]'); c.click(); return 0})()`); await sleep(400);
    check("ticking a filing-checklist item saves it", Boolean((await cdp.eval(`(LifeLedgerApp.getState().taxProfile.filingDone||{})[Object.keys(LifeLedgerApp.getState().taxProfile.filingDone||{})[0]]`)||{}).form16));
    await cdp.eval(`document.querySelector('[data-tax-tab="family"]').click()`); await sleep(300);
    const fam = await cdp.eval(`document.getElementById('taxBody').innerText`);
    check("family money explains the pre-wedding transfer", /before the wedding/i.test(fam), fam.slice(0, 300));
    await cdp.eval(`(()=>{const f=document.getElementById('taxFamilyForm'); f.querySelector('[name=date]').value='2025-01-10'; f.querySelector('[name=amount]').value='200000'; f.querySelector('[name=relation]').value='parent'; f.requestSubmit(); return 0})()`); await sleep(500);
    check("adding a transfer saves it", (await cdp.eval(`LifeLedgerApp.getState().taxFamily.length`)) === 2 && /parent/i.test(await cdp.eval(`document.getElementById('taxBody').innerText`)));
    await cdp.eval(`document.querySelector('[data-tax-tab="rules"]').click()`); await sleep(300);
    check("rules tab shows sources and flags rules that rest on commentary", /Commentary: confirm/.test(await cdp.eval(`document.getElementById('taxBody').innerText`)));
    await cdp.eval(`document.querySelector('[data-tax-tab="data"]').click()`); await sleep(300);
    await cdp.eval(`(()=>{const file=new File([JSON.stringify({taxProfile:{marriageDate:'2024-08-10',checklist:[{id:'imp',title:'Imported item'}]},taxReturns:[{id:'imp-1',fy:'2024-25',person:'Wife',filed:{form:'ITR-2',regime:'new',grossSalary:500000,totalTax:0,taxesPaid:0}}],taxFamily:[]})],'tax.json',{type:'application/json'}); const dt=new DataTransfer(); dt.items.add(file); const i=document.getElementById('taxImportFile'); i.files=dt.files; i.dispatchEvent(new Event('change',{bubbles:true})); return 0})()`); await sleep(500);
    check("importing a file asks in the page (not a pop-up that some browsers block)", await cdp.eval(`!!document.querySelector('#taxAsk [data-tax-ask="yes"]')`));
    await cdp.eval(`document.querySelector('#taxAsk [data-tax-ask="yes"]').click()`); await sleep(900);
    check("after confirming, the imported data is stored and the page says so", (await cdp.eval(`(()=>{const s=LifeLedgerApp.getState(); return s.taxReturns.length===1 && s.taxFamily.length===0 && s.taxProfile.checklist[0].id==='imp'})()`)) && /Imported: 1 returns/.test(await cdp.eval(`(document.getElementById('taxAsk')||{innerText:''}).innerText`)));
    await cdp.eval(`document.querySelector('#taxAsk [data-tax-ask="yes"]').click()`); await sleep(300);
    await cdp.eval(`document.querySelector('[data-tax-tab="data"]').click()`); await sleep(300);
    check("data tab shows counts and import/export", /Import tax data/.test(await cdp.eval(`document.getElementById('taxBody').innerText`)) && (await cdp.eval(`!!document.getElementById('taxExport')`)));
    if (process.env.TAX_SHOTS) {   // optional: save pictures of the tax page (made-up data) for a visual check
      for (const [w, h, label] of [[1280, 1000, "desktop"], [430, 932, "phone"]]) {
        await viewport(w, h); await sleep(500);
        for (const t of ["today", "plan", "savings", "returns", "family"]) {
          await cdp.eval(`document.querySelector('[data-tax-tab="${t}"]').click()`); await sleep(400);
          const shot = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
          fs.writeFileSync(path.join(process.env.TAX_SHOTS, `tax-${t}-${label}.png`), Buffer.from(shot.data, "base64"));
        }
      }
      for (const [w, h, label] of [[1280, 1000, "desktop"], [430, 932, "phone"]]) {
        await viewport(w, h); await sleep(400);
        await cdp.eval(`document.querySelector('[data-tax-tab="returns"]').click()`); await sleep(300);
        await cdp.eval(`document.querySelector('[data-tax-ret="add"]').click()`); await sleep(400);
        const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
        fs.writeFileSync(path.join(process.env.TAX_SHOTS, `tax-return-dialog-${label}.png`), Buffer.from(shot.data, "base64"));
        await cdp.eval(`document.querySelector('#taxReturnModal [data-close-modal]').click()`); await sleep(300);
      }
      await viewport(1280, 900); await sleep(300);
    }
    await cdp.eval(`document.querySelector('[data-tax-tab="today"]').click()`); await sleep(200);
    const paid = await cdp.eval(`LifeLedgerApp.getState().insurance.find(p=>p.insurer==='Test Insurer').nextDue`);
    check("“Mark paid” moves a monthly premium on by a month (31 Jan → 28 Feb)", paid === "2030-02-28", paid);
    await cdp.eval(`(()=>{const id=LifeLedgerApp.getState().insurance.find(p=>p.insurer==='Test Insurer').id; window.confirm=()=>true; document.querySelector('[data-act="delete"][data-id="'+id+'"]').click(); return 0})()`);
    await sleep(400);
    check("deleting it removes it again", (await cdp.eval(`LifeLedgerApp.getState().insurance.length`)) === before);

    // 3c. "How was this calculated?": each explanation opens, shows its steps, and its lines add up (no warning)
    console.log("\nHow was this calculated");
    const explainOpen = async (view_, sel) => { await view(view_); await sleep(600); return JSON.parse(await cdp.eval(`(async()=>{const b=document.querySelector(${JSON.stringify(sel)}); if(!b) return JSON.stringify({missing:true}); b.click(); await new Promise(r=>setTimeout(r,300)); const m=document.getElementById('explainModal'); const out={open:!m.hidden, title:document.getElementById('explainTitle').textContent, rows:m.querySelectorAll('.explain-row').length, warn:!!m.querySelector('.explain-warn'), total:(m.querySelector('.explain-total b')||{}).textContent||''}; m.querySelector('[data-close-modal]').click(); return JSON.stringify(out)})()`)); };
    const exNw = await explainOpen("dashboard", '#heroCard [data-explain="networth"], [data-explain="networth"]');
    const heroNw = await cdp.eval(`document.getElementById('heroValue').textContent`);
    check("net worth: How? lists the classes and they add up to the figure shown", exNw.open && exNw.rows >= 3 && !exNw.warn && exNw.total.replace(/\.00$/, "") === heroNw.replace(/\.00$/, ""), JSON.stringify({ ...exNw, heroNw }));
    const exSav = await explainOpen("dashboard", '[data-explain="savings"]');
    check("savings rate: How? shows the salary, the spending and the rate, consistently", exSav.open && exSav.rows >= 2 && !exSav.warn && /%/.test(exSav.total), JSON.stringify(exSav));
    const exTax = await explainOpen("tax", '[data-explain="tax:Me"]');
    check("tax: How? shows the engine's steps and they reproduce the tax", exTax.open && exTax.rows >= 4 && !exTax.warn && /Tax ·/.test(exTax.title), JSON.stringify(exTax));
    const exGoal = await explainOpen("goals", '[data-explain^="goal:"]');
    check("goal: How? shows what is left over the months", exGoal.open && exGoal.rows >= 2 && !exGoal.warn && /a month/.test(exGoal.total), JSON.stringify(exGoal));

    // 3d. Rules edited in the app: tax rates by year (Tax → Rules) and the rules of thumb (Protection)
    console.log("\nEditable rules");
    await view("tax"); await sleep(500);
    await cdp.eval(`[...document.querySelectorAll('#tax .tax-tab')].find(b=>b.dataset.taxTab==='rules').click()`); await sleep(500);
    const fyNow = await cdp.eval(`LifeLedgerTaxUI.model().fy`);
    const rulesSeen = JSON.parse(await cdp.eval(`JSON.stringify({years:[...document.querySelectorAll('[data-tax-rates-edit]')].map(b=>b.dataset.taxRatesEdit), assumed:/Assumed: same as the year before/.test(document.getElementById('taxBody').innerText), assumedFlag:LifeLedgerTaxUI.model().people[0].plan.assumedRules})`));
    check("Tax → Rules lists the years with their rates, this year marked as assumed", rulesSeen.years.includes(fyNow) && rulesSeen.assumed && rulesSeen.assumedFlag === true, JSON.stringify({ fyNow, ...rulesSeen }));
    const submitRates = (fields) => cdp.eval(`(async()=>{document.querySelector('[data-tax-rates-edit="${fyNow}"]').click(); await new Promise(r=>setTimeout(r,300)); const f=document.getElementById('taxRatesForm'); const F=${JSON.stringify(fields)}; for (const k in F) { f.elements[k].value = F[k]; } f.requestSubmit(); await new Promise(r=>setTimeout(r,400)); return JSON.stringify({err:(document.querySelector('.tax-rates-form .explain-warn')||{}).innerText||'', asking:!!document.getElementById('taxAsk')})})()`);
    const ratesBad = JSON.parse(await submitRates({ slabs: "400000 5\nabove 30", std: "75000", rebateUpTo: "1200000", rebateMax: "60000", cap: "14", oldStd: "50000", oldRebateUpTo: "500000", oldRebateMax: "12500", source: "Test Budget", confirmedOn: "2027-02-01" }));
    const ratesUnchanged = await cdp.eval(`Object.keys(LifeLedgerApp.getState().taxRules||{}).length`);
    check("a mistaken slab table is explained and not saved", /first slab/.test(ratesBad.err) && !ratesBad.asking && ratesUnchanged === 0, JSON.stringify({ ratesBad, ratesUnchanged }));
    const kept = JSON.parse(await cdp.eval(`(()=>{const f=document.getElementById('taxRatesForm'); return JSON.stringify({source:f.elements.source.value, slabs:f.elements.slabs.value, date:f.elements.confirmedOn.value})})()`));
    check("after a mistake the form keeps what was typed (source, slabs, date)", kept.source === "Test Budget" && kept.slabs === "400000 5\nabove 30" && kept.date === "2027-02-01", JSON.stringify(kept));
    const taxBefore = await cdp.eval(`LifeLedgerTaxUI.model().people[0].plan.regimes.new.tax`);
    const ratesGood = JSON.parse(await submitRates({ slabs: "400000 0\n800000 5\n1200000 10\n1600000 15\n2000000 20\n2400000 25\nabove 30", std: "100000", rebateUpTo: "1200000", rebateMax: "60000", cap: "14", oldStd: "50000", oldRebateUpTo: "500000", oldRebateMax: "12500", source: "Test Budget speech", confirmedOn: "2027-02-01" }));
    await cdp.eval(`document.querySelector('#taxAsk [data-tax-ask="yes"]').click()`); await sleep(600);
    const ratesSaved = JSON.parse(await cdp.eval(`JSON.stringify({rules:(LifeLedgerApp.getState().taxRules||{})['${fyNow}'], card:/Confirmed: Test Budget speech/.test(document.getElementById('taxBody').innerText), assumedGone:!/Assumed: same as the year before/.test([...document.querySelectorAll('#taxBody .tax-finding')].find(e=>e.innerText.startsWith('FY ${fyNow}')).innerText), assumedFlag:LifeLedgerTaxUI.model().people[0].plan.assumedRules, after:LifeLedgerTaxUI.model().people[0].plan.regimes.new.tax})`));
    check("good rates ask for confirmation, save with their source, and the year is no longer assumed", ratesGood.asking && ratesSaved.rules && ratesSaved.rules.newRegime.std === 100000 && typeof ratesSaved.rules.newRegime.std === 'number' && ratesSaved.card && ratesSaved.assumedGone && ratesSaved.assumedFlag === false, JSON.stringify({ ratesGood, ratesSaved }));
    check("the whole app follows: a bigger standard deduction lowers this person's tax", ratesSaved.after < taxBefore, JSON.stringify({ taxBefore, after: ratesSaved.after }));
    const dhRules = JSON.parse(await cdp.eval(`(()=>{const dh=computeDataHealth(); const r=dh.checks.find(c=>c.id==='tax-engine'); return JSON.stringify({status:r&&r.status})})()`));
    check("Data Health still runs the official cases with the edited rates (this year is not one they cover)", dhRules.status === "ok", JSON.stringify(dhRules));
    await cdp.eval(`document.querySelector('[data-tax-rates-reset="${fyNow}"]').click()`); await sleep(300);
    await cdp.eval(`document.querySelector('#taxAsk [data-tax-ask="yes"]').click()`); await sleep(500);
    const ratesReset = JSON.parse(await cdp.eval(`JSON.stringify({n:Object.keys(LifeLedgerApp.getState().taxRules||{}).length, assumed:LifeLedgerTaxUI.model().people[0].plan.assumedRules, same:LifeLedgerTaxUI.model().people[0].plan.regimes.new.tax})`));
    check("'Back to built-in' removes the edit and restores the figures", ratesReset.n === 0 && ratesReset.assumed === true && ratesReset.same === taxBefore, JSON.stringify({ ratesReset, taxBefore }));

    await view("protection"); await sleep(600);
    const guideSet0 = JSON.parse(await cdp.eval(`JSON.stringify({chip:/Term life · Prafful[\\s\\S]{0,200}In the guide/.test(document.getElementById('protectionBody').innerText), has:!!document.querySelector('[data-guide="termMultipleMin"]')})`));
    await cdp.eval(`(()=>{const i=document.querySelector('[data-guide="termMultipleMin"]'); i.value='40'; i.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(500);
    const guideSet1 = JSON.parse(await cdp.eval(`JSON.stringify({set:LifeLedgerApp.getState().ruleSettings, text:document.getElementById('protectionBody').innerText.match(/Common guide: [^\\n]*/)[0], below:/Term life · Prafful[\\s\\S]{0,200}Below the guide/.test(document.getElementById('protectionBody').innerText), taxAction:LifeLedgerTaxUI.model().actions.some(a=>a.id==='term-me')})`));
    check("Protection: the term-cover multiple is a setting; the status and the Tax page follow it", guideSet0.has && guideSet0.chip && guideSet1.set.termMultipleMin === 40 && /40–40|40 ×/.test(guideSet1.text) && guideSet1.below && guideSet1.taxAction, JSON.stringify({ guideSet0, guideSet1 }));
    await cdp.eval(`(()=>{const i=document.querySelector('[data-guide="termMultipleMin"]'); i.value=''; i.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(400);
    const guideSet2 = await cdp.eval(`JSON.stringify({set:LifeLedgerApp.getState().ruleSettings, back:/Term life · Prafful[\\s\\S]{0,200}In the guide/.test(document.getElementById('protectionBody').innerText)})`);
    check("an empty box goes back to the common default", JSON.parse(guideSet2).set.termMultipleMin === undefined && JSON.parse(guideSet2).back, guideSet2);

    // 4. Data health
    console.log("\nData health");
    const health = await cdp.eval(`(()=>{document.querySelector('#topbarMore summary').click();document.querySelector('[data-open-modal="dataHealthModal"]').click();return new Promise(r=>setTimeout(()=>r({warn:document.querySelectorAll('.dh-row.warn').length,rows:document.querySelectorAll('.dh-row').length,which:[...document.querySelectorAll('.dh-row.warn')].map(x=>x.innerText.replace(/\\n+/g,' | ').slice(0,260)),summary:document.querySelector('.dh-summary')&&document.querySelector('.dh-summary').innerText.replace(/\\n+/g,' | ')}),900))})()`);
    check("clean data passes every health check", health.warn === 0, JSON.stringify(health));
    const selfCheck = await cdp.eval(`(()=>{const r=[...document.querySelectorAll('.dh-row')].find(x=>/Tax engine checked/.test(x.innerText)); return r ? r.innerText.replace(/\\n+/g,' | ') : ''})()`);
    check("Data Health shows the tax engine checked against its reference cases in this browser", /\d+ of \d+ reference cases/.test(selfCheck) && !/disagrees/.test(selfCheck), selfCheck.slice(0, 200));
    // dismissing a note hides it, keeps it out of the counts, and can be undone
    const dis = await cdp.eval(`(async()=>{const q=()=>[...document.querySelectorAll('.dh-row h3')].map(h=>h.textContent); const before=q().length; const btn=document.querySelector('.dh-dismiss'); if(!btn) return {noNote:true}; const title=btn.closest('.dh-row').querySelector('h3').textContent; btn.click(); await new Promise(r=>setTimeout(r,500)); const after=q(); const hidden=!after.includes(title)&&after.length===before-1; const toggle=document.getElementById('dhToggleDismissed'); toggle&&toggle.click(); await new Promise(r=>setTimeout(r,300)); const shown=q().includes(title); const undo=document.querySelector('.dh-row.snoozed .dh-dismiss'); undo&&undo.click(); await new Promise(r=>setTimeout(r,400)); const back=q().includes(title)&&!document.getElementById('dhToggleDismissed'); return {hidden,shown,back,title}})()`);
    check("a note can be dismissed, shown again, and restored", dis.hidden && dis.shown && dis.back, JSON.stringify(dis));
    await cdp.eval(`document.querySelector('#dataHealthModal [data-close-modal]').click()`);
    // A class locked at its close (US stocks here, 3% away from the live quote): the Advisor values it as Finance does
    const lockChk = await cdp.eval(`(()=>{const s=LifeLedgerApp.getState(); const today=istTodayISO(); const live=getNetWorthSummary().snapshot.usStocks; s.netWorthHistory=(s.netWorthHistory||[]).filter(e=>e.date!==today); s.netWorthHistory.push({id:'nwh-e2e-lock', date:today, usStocks:Math.round(live*1.03*100)/100, settled:{usStocks:true}, asOf:{usStocks:new Date(Date.now()+3600000).toISOString()}, changes:{usStocks:0}, fxRate:getUsdInrRate(), holdSig:holdingsSignature()}); const fin=getNetWorthSummary().snapshot; const adv=LifeLedgerAdvisor.analyze(LifeLedgerApp.getAdvisorInput()).metrics.total; return JSON.stringify({live:Math.round(live), lockedShown:Math.round(fin.usStocks), fin:Math.round(fin.totalAssets), adv:Math.round(adv)})})()`);
    const lk = JSON.parse(lockChk);
    check("a class locked at its close: the Advisor's total matches Finance", lk.lockedShown > lk.live && Math.abs(lk.fin - lk.adv) <= 2, lockChk);
    await cdp.eval(`LifeLedgerApp.applyRemoteData(${JSON.stringify(state)}); 0`);
    await cdp.eval(`(()=>{const s=LifeLedgerApp.getState(); s.stocks[0].currentPrice=0; s.stocks[0].currentValue=0; LifeLedgerApp.renderAll(); document.querySelector('#topbarMore summary').click(); document.querySelector('[data-open-modal="dataHealthModal"]').click(); return 0})()`);
    await sleep(900);
    const broken = await cdp.eval(`Array.from(document.querySelectorAll('.dh-row.warn h3')).map(h=>h.textContent)`);
    check("a holding with no price is caught", broken.some((t) => /no price/i.test(t)) || broken.length > 0, JSON.stringify(broken));
    await cdp.eval(`document.querySelector('#dataHealthModal [data-close-modal]').click(); LifeLedgerApp.applyRemoteData(${JSON.stringify(state)}); 0`);
    await sleep(800);

    // 4b. Doubled holdings (the 19 Oct incident): flagged with a one-tap fix that keeps one copy of each lot
    await cdp.eval(`(()=>{const s=LifeLedgerApp.getState(); window.__mfBefore=s.mutualFunds.length; const lots=Array.from({length:12},(_,i)=>({id:'mf-e2e-'+i,fundName:'E2E Fund '+i,owner:'Me',demat:'G',transactionType:'PURCHASE',units:10+i,nav:10,invested:100+i,purchaseDate:'2025-01-01',date:'2025-01-01',latestNav:10,currentValue:100+i})); s.mutualFunds.push(...lots, ...lots.map(l=>({...l,id:l.id+'-copy'}))); LifeLedgerApp.renderAll(); document.querySelector('#topbarMore summary').click(); document.querySelector('[data-open-modal="dataHealthModal"]').click(); return 0})()`);
    await sleep(1200);
    const dup = JSON.parse(await cdp.eval(`JSON.stringify({warn:[...document.querySelectorAll('.dh-row.warn h3')].map(h=>h.textContent), btn:!!document.querySelector('.dh-action[data-dh-action="remove-duplicate-holdings"]')})`));
    check("doubled holdings are flagged as something to fix, with a one-tap button", dup.warn.some((t) => /appear twice/i.test(t)) && dup.btn, JSON.stringify(dup));
    await cdp.eval(`(()=>{window.confirm=()=>true; document.querySelector('.dh-action[data-dh-action="remove-duplicate-holdings"]').click(); return 0})()`);
    await sleep(2000);
    const fixedDup = JSON.parse(await cdp.eval(`JSON.stringify({n:LifeLedgerApp.getState().mutualFunds.length, before:window.__mfBefore, stillWarn:[...document.querySelectorAll('.dh-row.warn h3')].map(h=>h.textContent)})`));
    check("one tap keeps one copy of each lot and clears the warning", fixedDup.n === fixedDup.before + 12 && !fixedDup.stillWarn.some((t) => /appear twice/i.test(t)), JSON.stringify(fixedDup));
    await cdp.eval(`document.querySelector('#dataHealthModal [data-close-modal]').click(); LifeLedgerApp.applyRemoteData(${JSON.stringify(state)}); 0`);
    await sleep(800);

    // 4c. Sync Holdings preview: a sheet that would wipe the stocks and most funds asks first; "No" changes nothing
    console.log("\nSync Holdings preview");
    await cdp.eval(fs.readFileSync(path.join(ROOT, "vendor", "xlsx-0.20.3.full.min.js"), "utf8") + "; 0");   // the page's spreadsheet reader
    const sh = JSON.parse(await cdp.eval(`(async()=>{
      const sleep=(ms)=>new Promise((r)=>setTimeout(r,ms));
      const s0=LifeLedgerApp.getState(); const before={mf:s0.mutualFunds.length, st:s0.stocks.length};
      const rows=s0.mutualFunds.slice(0,3).map((m)=>({'Scheme Name':m.fundName,'Transaction Type':m.transactionType==='REDEMPTION'?'REDEEM':'PURCHASE','Units':m.units,'NAV':m.nav,'Amount':m.invested,'Date':m.purchaseDate||m.date,'Owner (Me / Wife)':m.owner==='Wife'?'Wife':'Me'}));
      const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), '6. Mutual fund of my');
      const buffer=XLSX.write(wb,{type:'array',bookType:'xlsx'});
      window.LifeLedgerDrive={...(window.LifeLedgerDrive||{}), isConnected:()=>true, downloadMasterHoldingsFile: async()=>({buffer, filename:'test.xlsx', modifiedTime:'now'})};
      const asked=[]; window.confirm=(m)=>{asked.push(m); return false};
      document.querySelector('.sync-holdings-btn').click(); await sleep(2500);
      const afterNo={mf:LifeLedgerApp.getState().mutualFunds.length, st:LifeLedgerApp.getState().stocks.length};
      window.confirm=(m)=>{asked.push(m); return true};
      document.querySelector('.sync-holdings-btn').click(); await sleep(5000);
      const afterYes={mf:LifeLedgerApp.getState().mutualFunds.length, st:LifeLedgerApp.getState().stocks.length};
      return JSON.stringify({before, afterNo, afterYes, asked:asked.map((a)=>a.slice(0,400))});
    })()`));
    check("a sheet that would empty the stocks asks first, and says why", sh.asked.length >= 2 && /bigger change than usual/i.test(sh.asked[0]) && /the sheet has none, but you hold/i.test(sh.asked[0]), JSON.stringify(sh.asked[0]));
    check("answering No changes nothing", sh.afterNo.mf === sh.before.mf && sh.afterNo.st === sh.before.st && sh.before.st > 0, JSON.stringify(sh));
    check("answering Yes applies the sheet", sh.afterYes.st === 0 && sh.afterYes.mf === 3, JSON.stringify(sh.afterYes));
    await cdp.eval(`LifeLedgerApp.applyRemoteData(${JSON.stringify(state)}); 0`);
    await sleep(800);

    // 5. lazy loading
    console.log("\nLoading");
    await view("career");
    await cdp.eval(`Array.from(document.querySelectorAll('#career > .tabs button')).find(b=>/Interview Prep/.test(b.textContent)).click()`);
    await sleep(2500);
    const q = await cdp.eval(`window.LifeLedgerInterviewQuestions ? window.LifeLedgerInterviewQuestions.length : 0`);
    check("the interview question bank loads when Career opens", q > 100, "questions: " + q);
    const x = await cdp.eval(`(()=>{document.querySelector('#topbarMore summary').click(); document.querySelector('[data-open-modal="importModal"]').click(); return new Promise(r=>{let n=0;const t=setInterval(()=>{n++;if(typeof window.XLSX!=='undefined'&&typeof window.XLSX.read==='function'){clearInterval(t);r(true)}else if(n>40){clearInterval(t);r(false)}},500)})})()`).catch(() => false);
    check("the spreadsheet reader loads when the import dialog opens (needs internet)", x || process.env.OFFLINE === "1", "skipped if offline: OFFLINE=1");
    await cdp.eval(`document.querySelector('#importModal [data-close-modal]') && document.querySelector('#importModal [data-close-modal]').click(); 0`);

    // 6. every page, both widths: renders, no sideways overflow, readable
    // A real finger tap on ⋯ (a scripted .click() hid this bug before): the menu must be visible and its items tappable
    await viewport(440, 956); await sleep(500); await view("dashboard");
    await cdp.eval(`window.scrollTo(0,0)`);
    const pt = await cdp.eval(`(()=>{const r=document.querySelector('#topbarMore > summary').getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}})()`);
    const tap = async (x, y) => { for (const type of ["mousePressed", "mouseReleased"]) await cdp.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); await sleep(500); };
    await tap(pt.x, pt.y);
    const menu = await cdp.eval(`(()=>{const d=document.getElementById('topbarMore');const items=[...document.querySelectorAll('.topbar-menu .menu-item')].filter(b=>b.offsetParent!==null||getComputedStyle(b).display!=='none').map(b=>{const r=b.getBoundingClientRect();if(!r.width)return null;const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {t:b.textContent.trim().slice(0,18),ok:t===b||b.contains(t),x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}}).filter(Boolean);return {open:d.open,items}})()`);
    const onTop = await cdp.eval(`(()=>{const m=document.querySelector('.topbar-menu');return m.parentElement===document.body&&Number(getComputedStyle(m).zIndex)>=1000})()`);
    check("phone: the ⋯ menu is drawn above the whole page (iPhone Safari painted the page over it)", onTop);
    check("phone: tapping ⋯ opens a menu you can see and tap", menu.open && menu.items.length >= 4 && menu.items.every((i) => i.ok), JSON.stringify(menu));
    const dh = menu.items.find((i) => /Data health/.test(i.t));
    if (dh) { await tap(dh.x, dh.y); const opened = await cdp.eval(`!document.getElementById('dataHealthModal').hidden`); check("phone: tapping 'Data health' in that menu opens it", opened); await cdp.eval(`document.querySelector('#dataHealthModal [data-close-modal]').click()`); }
    // dialogs on a phone: the last button must be tappable (the bottom tab bar used to cover it)
    for (const [name, opener] of [["Settings", `document.getElementById('settingsButton').click()`], ["Add expense", `document.querySelector('[data-open-modal="quickAddModal"]').click()`]]) {
      const lastBtn = await cdp.eval(`(async()=>{${opener}; await new Promise(r=>setTimeout(r,700)); const m=[...document.querySelectorAll('.modal')].find(x=>!x.hidden); if(!m) return {noModal:true}; const card=m.querySelector('.modal-card')||m; card.scrollTop=card.scrollHeight; await new Promise(r=>setTimeout(r,400)); const bs=[...card.querySelectorAll('button')].filter(b=>b.offsetParent&&!b.hasAttribute('data-close-modal')); const b=bs[bs.length-1]; const r=b.getBoundingClientRect(); const t=document.elementFromPoint(r.left+r.width/2,Math.min(r.top+r.height/2,innerHeight-1)); const res={last:b.textContent.trim().slice(0,20),hit:t===b||b.contains(t),by:(t&&(t.className||t.tagName)+'').slice(0,30)}; const c=m.querySelector('[data-close-modal]'); c&&c.click(); return res})()`);
      check(`phone: the last button in the ${name} dialog can be tapped`, lastBtn.hit, JSON.stringify(lastBtn));
    }
    await viewport(1280, 900); await sleep(400);

    for (const [w, h, label] of [[1280, 900, "desktop"], [440, 956, "phone"]]) {
      console.log(`\nPages at ${label} width (${w}px)`);
      await viewport(w, h); await sleep(600);
      for (const v of VIEWS) {
        await view(v);
        const m = await cdp.eval(`({sw:document.documentElement.scrollWidth,w:innerWidth,text:(document.querySelector('.view.active')||{innerText:''}).innerText.length})`);
        check(`${v}: renders and fits the screen`, m.text > 40 && m.sw <= m.w + 1, JSON.stringify(m));
      }
      for (const t of ["light", "dark"]) {
        await theme(t);
        let bad = [];
        for (const v of VIEWS) { await view(v); bad = bad.concat((await cdp.eval(SCANNER)).map((s) => `${v}: ${s}`)); }
        check(`text is readable in ${t} mode (${label})`, bad.length === 0, bad.slice(0, 5).join(" ; "));
      }
      await theme("light");
    }

    // Expenses table at every screen size: Note and Edit/Delete are visible without sideways scrolling (cards below 1280px, side by side from 1280px)
    for (const [w, h, label] of [[375, 812, "small phone"], [440, 956, "large phone"], [768, 1024, "tablet"], [900, 800, "narrow laptop"], [901, 800, "smallest laptop layout"], [1024, 768, "small laptop"], [1199, 800, "laptop, stacked"], [1279, 800, "just under side-by-side"], [1280, 800, "smallest side-by-side"], [1440, 900, "large laptop"], [1920, 1080, "monitor"], [2560, 1440, "big monitor"]]) {
      await viewport(w, h); await sleep(500); await view("finance");
      const fit = await cdp.eval(`(async()=>{document.querySelector('[data-finance-tab="expenses"]').click(); await new Promise(r=>setTimeout(r,700)); const t=document.getElementById('expenseTable').closest('table'); const wr=t.parentElement; const a=t.querySelector('tbody tr td:last-child'); const side=getComputedStyle(document.querySelector('.expense-split')).gridTemplateColumns.split(' ').length>1; return {w:innerWidth, side, rows:t.querySelectorAll('tbody tr').length, table:t.scrollWidth, box:wr.clientWidth, actionRight:a?Math.round(a.getBoundingClientRect().right):0, boxRight:Math.round(wr.getBoundingClientRect().right), page:document.documentElement.scrollWidth}})()`);
      const ok = fit.rows > 0 && fit.page <= fit.w + 1 && (fit.table <= fit.box + 1 && fit.actionRight <= fit.boxRight + 1);
      check(`expenses table at ${w}px (${label}${fit.side ? ", side by side" : ", stacked"}): fits, Edit and Delete reachable`, ok, JSON.stringify(fit));
    }
    // Every Finance table on a phone: no column is pushed out of sight
    await viewport(375, 812); await sleep(500); await view("finance");
    const tabsFit = await cdp.eval(`(async()=>{const bad=[]; let n=0; for(const b of [...document.querySelectorAll('[data-finance-tab]')]){ b.hidden=false; b.click(); await new Promise(r=>setTimeout(r,450)); const tab=[...document.querySelectorAll('.finance-tab')].find(x=>!x.hidden&&getComputedStyle(x).display!=='none'); if(!tab) continue; for(const w of tab.querySelectorAll('.table-wrap')){ const t=w.querySelector('table'); if(!t||!t.offsetParent) continue; n++; const labelled=[...t.querySelectorAll('tbody tr td:not([colspan])')].filter(td=>!td.hasAttribute('data-label')).length; const th=t.querySelectorAll('thead th').length; const cnt=[...new Set([...t.querySelectorAll('tbody tr')].filter(r=>!r.querySelector('td[colspan]')).map(r=>r.children.length))]; if(cnt.length&&(cnt.length!==1||cnt[0]!==th)) bad.push(b.dataset.financeTab+': headers '+th+' but cells '+cnt.join('/')); if(t.scrollWidth>w.clientWidth+1||labelled) bad.push(b.dataset.financeTab+': table '+t.scrollWidth+' box '+w.clientWidth+' unlabelled '+labelled); } } return {tables:n, bad}})()`);
    check("phone: every Finance table fits the screen (rows are cards, every cell labelled, headers match cells)", tabsFit.tables > 5 && tabsFit.bad.length === 0, JSON.stringify(tabsFit));
    // Week by week: a purchase shows as new money (when both ends of the week carry the running total), else "with money in"
    await viewport(1280, 900); await sleep(400); await view("finance");
    const weekly = await cdp.eval(`(async()=>{const s=LifeLedgerApp.getState(); const saved=s.netWorthHistory.slice(); const live=LifeLedgerApp.getNetWorthSnapshot(); const mk=(date,o)=>({...live,id:'nwh-e2e-'+date,date,changes:{},contributed:undefined,...o});
      const run=async(recs)=>{ s.netWorthHistory=recs; const b=document.querySelector('[data-finance-tab="networthhistory"]'); b.hidden=false; b.click(); LifeLedgerApp.renderAll(); await new Promise(r=>setTimeout(r,500)); return [...document.querySelectorAll('#nwhWeeklyBody tr')].map(tr=>[...tr.children].map(td=>td.textContent.replace(/\\s+/g,' ').trim())); };
      const split=await run([mk('2026-01-02',{stocks:live.stocks-10000,netWorth:live.netWorth-10000,totalAssets:live.totalAssets-10000,contributed:{mutualFunds:0,stocks:0,usStocksUsd:0}}), mk('2026-01-08',{contributed:{mutualFunds:0,stocks:10000,usStocksUsd:0}})]);
      const unsplit=await run([mk('2026-01-02',{stocks:live.stocks-10000,netWorth:live.netWorth-10000,totalAssets:live.totalAssets-10000}), mk('2026-01-08',{contributed:{mutualFunds:0,stocks:10000,usStocksUsd:0}})]);
      const none=await run([]); s.netWorthHistory=saved; LifeLedgerApp.renderAll(); return {split,unsplit,none}; })()`);
    const sp = (weekly.split[0] || []), un = (weekly.unsplit[0] || []);
    check("weekly view: a purchase is new money and the market part is zero", /^\+₹10,000/.test(sp[2] || "") && /^₹0$/.test(sp[3] || "") && /^\+₹10,000/.test(sp[4] || ""), JSON.stringify(weekly.split));
    check("weekly view: without a running total at both ends the split is not guessed", /incl\. money in/.test(un[3] || "") && un[4] === "—", JSON.stringify(weekly.unsplit));
    check("weekly view: no records yet shows the empty message", weekly.none.length === 1 && /builds up/.test((weekly.none[0] || [""])[0]), JSON.stringify(weekly.none));
    // The weekly table fits its box at laptop widths (every column visible without sideways scrolling)
    for (const w of [1280, 1100, 1024, 901]) {
      await viewport(w, 800); await sleep(400); await view("finance");
      const fit = await cdp.eval(`(async()=>{const s=LifeLedgerApp.getState(); const saved=s.netWorthHistory.slice(); const live=LifeLedgerApp.getNetWorthSnapshot(); const mk=(date,o)=>({...live,id:'nwh-e2e-'+date,date,changes:{},contributed:undefined,...o});
        s.netWorthHistory=[mk('2026-01-02',{stocks:live.stocks-1234567,netWorth:live.netWorth-1234567,totalAssets:live.totalAssets-1234567,contributed:{mutualFunds:0,stocks:0,usStocksUsd:0}}), mk('2026-01-08',{contributed:{mutualFunds:0,stocks:1000000,usStocksUsd:0}}), mk('2026-01-12',{stocks:live.stocks-1234567,netWorth:live.netWorth-1234567,totalAssets:live.totalAssets-1234567}), mk('2026-01-16',{})];
        const b=document.querySelector('[data-finance-tab="networthhistory"]'); b.hidden=false; b.click(); LifeLedgerApp.renderAll(); await new Promise(r=>setTimeout(r,500));
        const t=document.querySelector('#nwhWeeklyPanel table'), wr=t.parentElement; const r={w:innerWidth, rows:t.querySelectorAll('tbody tr').length, table:t.scrollWidth, box:wr.clientWidth}; s.netWorthHistory=saved; LifeLedgerApp.renderAll(); return r; })()`);
      check(`weekly table at ${w}px: every column fits`, fit.rows >= 2 && fit.table <= fit.box + 1, JSON.stringify(fit));
    }
    await viewport(1280, 900); await sleep(300);
    // Salary and Spending dashboards (Finance → Overview): every tab draws, choices are saved, nothing overflows at any width
    console.log("\nSalary and Spending dashboards");
    await view("finance"); await cdp.eval(`document.querySelector('[data-finance-tab="overview"]').click(); 0`); await sleep(700);
    const dash = await cdp.eval(`(async()=>{ const out={sal:{},sp:{}}; const wait=(ms)=>new Promise(r=>setTimeout(r,ms));
      for (const t of ['timeline','hikes','takehome','household']) { document.querySelector('#salaryDash [data-act="salary-tab"][data-id="'+t+'"]').click(); await wait(150); const el=document.getElementById('salaryDash'); out.sal[t]={len:el.innerText.length, bad:/NaN|undefined|\\[object/.test(el.innerText), svg:el.querySelectorAll('svg.dc-svg').length}; }
      for (const t of ['savings','categories','budgets','unusual']) { document.querySelector('#spendingDash [data-act="spend-tab"][data-id="'+t+'"]').click(); await wait(150); const el=document.getElementById('spendingDash'); out.sp[t]={len:el.innerText.length, bad:/NaN|undefined|\\[object/.test(el.innerText), svg:el.querySelectorAll('svg.dc-svg').length}; }
      const overlaps=[]; const scan=(el)=>el.querySelectorAll('svg.dc-svg').forEach((svg)=>{ const t=[...svg.querySelectorAll('text')].map((n)=>({n,b:n.getBBox()})); for (let i=0;i<t.length;i++) for (let j=i+1;j<t.length;j++){ const a=t[i].b,b=t[j].b; if (a.x<b.x+b.width-0.5&&b.x<a.x+a.width-0.5&&a.y<b.y+b.height-0.5&&b.y<a.y+a.height-0.5) overlaps.push(t[i].n.textContent+' | '+t[j].n.textContent); } });
      for (const t of ['timeline','hikes','takehome','household']) { document.querySelector('#salaryDash [data-act="salary-tab"][data-id="'+t+'"]').click(); await wait(150); scan(document.getElementById('salaryDash')); }
      for (const r of ['5y','3y','1y','all']) { document.querySelector('#salaryDash [data-act="salary-tab"][data-id="timeline"]').click(); await wait(100); document.querySelector('#salaryDash [data-act="range"][data-id="'+r+'"]').click(); await wait(120); scan(document.getElementById('salaryDash')); }
      for (const t of ['savings','categories','budgets','unusual']) { document.querySelector('#spendingDash [data-act="spend-tab"][data-id="'+t+'"]').click(); await wait(150); scan(document.getElementById('spendingDash')); }
      out.overlaps=overlaps; return out; })()`);
    check("dashboards: no two labels overlap in any chart (measured in the browser)", dash.overlaps.length === 0, JSON.stringify(dash.overlaps.slice(0, 6)));
    check("salary dashboard: all four tabs draw readable content (no NaN / undefined)", Object.values(dash.sal).every((t) => t.len > 150 && !t.bad), JSON.stringify(dash.sal));
    check("salary dashboard: the timeline and household tabs carry a chart", dash.sal.timeline.svg === 1 && dash.sal.household.svg === 1, JSON.stringify(dash.sal));
    check("spending dashboard: all four tabs draw readable content (no NaN / undefined)", Object.values(dash.sp).every((t) => t.len > 100 && !t.bad), JSON.stringify(dash.sp));
    // household choices are kept in the vault data and change the numbers
    const choices = await cdp.eval(`(async()=>{ const wait=(ms)=>new Promise(r=>setTimeout(r,ms)); const S=()=>LifeLedgerApp.getState();
      document.querySelector('#salaryDash [data-act="salary-tab"][data-id="timeline"]').click(); await wait(150);
      const pick=document.querySelector('#salaryDash .dc-hit'); pick.dispatchEvent(new MouseEvent('click',{bubbles:true})); await wait(150);
      const ym=pick.dataset.ym; const before=document.querySelector('#salaryDash .dv-detail-head').innerText;
      const markBtn=document.querySelector('#salaryDash [data-act="mark"]'); const mark=markBtn.dataset.mark; markBtn.click(); await wait(250);
      const marks=JSON.parse(JSON.stringify((S().dashboardSettings||{}).salary||{})).marks; const after=document.querySelector('#salaryDash .dv-detail-head').innerText;
      const back=document.querySelector('#salaryDash [data-act="mark"][data-mark="auto"]'); back && back.click(); await wait(250); const cleared=((S().dashboardSettings||{}).salary||{}).marks||{};
      document.querySelector('#spendingDash [data-act="spend-tab"][data-id="budgets"]').click(); await wait(150);
      const inp=document.querySelector('#spendingDash input[data-act="budget"]'); const cat=inp.dataset.cat; inp.value='12,345'; inp.dispatchEvent(new Event('change',{bubbles:true})); await wait(300);
      const budget=(((S().dashboardSettings||{}).spending||{}).budgets||{})[cat]; const shown=document.getElementById('spendingDash').innerText.includes('12,345');
      document.querySelector('#spendingDash [data-act="budget-clear"]').click(); await wait(250); const gone=!((((S().dashboardSettings||{}).spending||{}).budgets||{})[cat]);
      document.querySelector('#salaryDash [data-act="salary-tab"][data-id="household"]').click(); await wait(150);
      const infl=document.getElementById('dvInflation'); infl.value='7'; infl.dispatchEvent(new Event('change',{bubbles:true})); await wait(300); const inflSaved=((S().dashboardSettings||{}).salary||{}).inflationPct;
      const infl2=document.getElementById('dvInflation'); infl2.value='99'; infl2.dispatchEvent(new Event('change',{bubbles:true})); await wait(300); const inflKept=((S().dashboardSettings||{}).salary||{}).inflationPct;
      return {ym,mark,before,after,marks,cleared,cat,budget,shown,gone,inflSaved,inflKept}; })()`);
    check("dashboards: marking a month saves it and flips its status; 'automatic' removes the mark", choices.marks && Object.values(choices.marks).some((m) => m[choices.ym] === choices.mark) && choices.before !== choices.after && Object.keys(choices.cleared).length === 0, JSON.stringify(choices));
    check("dashboards: a typed budget is saved and shown, and Remove clears it", choices.budget === 12345 && choices.shown && choices.gone, JSON.stringify(choices));
    check("dashboards: the price-rise setting saves a valid value and ignores an invalid one", choices.inflSaved === 7 && choices.inflKept === 7, JSON.stringify(choices));
    for (const w of [390, 768, 1024, 1280, 1600]) {
      await viewport(w, 900); await sleep(400);
      const fit = await cdp.eval(`(async()=>{ const wait=(ms)=>new Promise(r=>setTimeout(r,ms)); const bad=[]; const page=document.documentElement;
        const scan=async(root,sel,ids)=>{ for (const id of ids) { document.querySelector(sel+'[data-id="'+id+'"]').click(); await wait(120); const box=document.getElementById(root); const p=box.closest('.panel'); const r={tab:id, over:p.scrollWidth-p.clientWidth}; box.querySelectorAll('.table-wrap').forEach(t=>{ if (t.scrollWidth>t.clientWidth+1) r.table=(t.scrollWidth-t.clientWidth); }); if (r.over>1||r.table) bad.push(r); } };
        await scan('salaryDash','#salaryDash [data-act="salary-tab"]',['timeline','hikes','takehome','household']); await scan('spendingDash','#spendingDash [data-act="spend-tab"]',['savings','categories','budgets','unusual']);
        return {w:innerWidth, page:page.scrollWidth-page.clientWidth, bad}; })()`);
      check(`dashboards at ${w}px: no tab or table overflows its panel`, fit.bad.length === 0 && fit.page <= 1, JSON.stringify(fit));
    }
    await viewport(1280, 900); await sleep(300);
    // Dashboard habit "+1": logs today as a dated entry (so the streak is real), and a second tap cannot count the day twice
    console.log("\nHabits on the dashboard");
    const hab = JSON.parse(await cdp.eval(`(async()=>{ const S=LifeLedgerApp.getState(); const h=S.habits[0]; h.history=[]; h.streak=0; h.bestStreak=0; LifeLedgerApp.renderAll(); await new Promise(r=>setTimeout(r,300)); const btn=()=>document.querySelector('#dashboardHabitAnalysis .log-habit-btn'); const before=btn().innerText; btn().click(); await new Promise(r=>setTimeout(r,500)); const after=btn(); const t=new Date(); const iso=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0'); const r1={before, hist:h.history.length, hasToday:h.history.includes(iso), streak:h.streak, best:h.bestStreak, label:after.innerText, disabled:after.disabled}; after.click(); await new Promise(r=>setTimeout(r,200)); r1.afterSecond=h.history.length; r1.shown=document.querySelector('#dashboardHabitAnalysis').innerText; return JSON.stringify(r1); })()`));
    check("habits: the dashboard +1 logs today once, sets the streak to 1, and survives a redraw", hab.before === "+1" && hab.hist === 1 && hab.hasToday && hab.streak === 1 && hab.best === 1 && hab.disabled && /Today/.test(hab.label) && hab.afterSecond === 1 && /🔥 1/.test(hab.shown), JSON.stringify(hab));

    // To-dos: a task whose date has passed shows "overdue" on its card and in today's focus; a done one does not
    console.log("\nTo-do due dates");
    const due = JSON.parse(await cdp.eval(`(async()=>{ const S=LifeLedgerApp.getState(); const d=(n)=>{const t=new Date(); t.setDate(t.getDate()+n); return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');}; const keep=S.tasks.slice(); S.tasks=[{id:'t-late',text:'Late thing',date:d(-5),done:false},{id:'t-done',text:'Done late thing',date:d(-9),done:true},{id:'t-soon',text:'Soon thing',date:d(3),done:false}]; LifeLedgerApp.renderAll(); await new Promise(r=>setTimeout(r,400)); const cards=[...document.querySelectorAll('.keep-card')].map(c=>c.innerText.replace(/\\s+/g,' ')); const late=cards.find(c=>/Late thing/.test(c)&&!/Done late/.test(c)); const done=cards.find(c=>/Done late thing/.test(c)); const soon=cards.find(c=>/Soon thing/.test(c)); const focus=document.getElementById('todayFocus').innerText; S.tasks=keep; LifeLedgerApp.renderAll(); return JSON.stringify({late:/overdue 5d/.test(late||''), done:!/overdue/.test(done||''), soon:!/overdue/.test(soon||''), focusLate:/Late thing/.test(focus)&&/overdue 5 days/.test(focus), focusNoDone:!/Done late thing/.test(focus), focusNoSoon:!/Soon thing/.test(focus)}); })()`));
    check("to-do: an overdue task shows its lateness on the card and in today's focus; done and future ones do not", due.late && due.done && due.soon && due.focusLate && due.focusNoDone && due.focusNoSoon, JSON.stringify(due));

    // Interview tracker tiles: positive + hold + negative + waiting always equal the total
    console.log("\nInterview tracker tiles");
    await view("career");
    const itv = JSON.parse(await cdp.eval(`(async()=>{ const S=LifeLedgerApp.getState(); const keep=S.interviewTrackerEntries; S.interviewTrackerEntries=[{id:'i1',date:'2026-10-01',company:'A',feedback:'Positive'},{id:'i2',date:'2026-10-02',company:'B',feedback:'Hold'},{id:'i3',date:'2026-10-03',company:'C',feedback:'Negative'},{id:'i4',date:'2026-10-04',company:'D',feedback:'Pending'},{id:'i5',date:'2026-10-05',company:'E',feedback:''},{id:'i6',date:'2026-10-06',company:'F',feedback:'Offer made'}]; document.querySelector('[data-career-tab="ittracker"]').click(); await new Promise(r=>setTimeout(r,300)); const v=(id)=>Number(document.getElementById(id).textContent); const r={t:v('itvStatTotal'),p:v('itvStatPositive'),h:v('itvStatHold'),n:v('itvStatNegative'),w:v('itvStatPending')}; S.interviewTrackerEntries=keep; document.querySelector('[data-career-tab="ittracker"]').click(); return JSON.stringify(r); })()`));
    check("career: the interview tiles (positive, hold, negative, waiting) add up to the total", itv.t === 6 && itv.p === 2 && itv.h === 1 && itv.n === 1 && itv.w === 2 && itv.p + itv.h + itv.n + itv.w === itv.t, JSON.stringify(itv));

    // Portfolio mix on the Dashboard: totals match the rest of the app, the owner pivot adds up, the reference switch works, it fits every width
    console.log("\nPortfolio mix");
    await viewport(1280, 900); await sleep(300); await view("dashboard"); await sleep(600);
    const pf = JSON.parse(await cdp.eval(`(async()=>{ const w=(ms)=>new Promise(r=>setTimeout(r,ms)); const out={}; const snap=LifeLedgerApp.getNetWorthSnapshot(); const el=document.getElementById('portfolioMix');
      out.rendered=!!el&&/holding type/i.test(el.innerText)&&!!el.querySelector('svg.dc-donut'); const num=(t)=>Number(String(t).replace(/[^0-9.]/g,''));
      const totalRow=()=>[...el.querySelectorAll('tr.pf-total td')].map(td=>td.innerText.trim()); out.totalInvest=num(totalRow().slice(-2)[0]);
      const shares=[...el.querySelectorAll('tr.pf-main td:last-child span')].map(s=>num(s.textContent)); out.shareSum=Math.round(shares.reduce((a,b)=>a+b,0)*10)/10;
      const owners=[...el.querySelectorAll('tr.pf-total td')].slice(1,-2).map(td=>num(td.innerText)); out.ownerSum=owners.reduce((a,b)=>a+b,0);
      out.snapAssets=snap.totalAssets; out.otherAndVehicles=(snap.others||0);
      el.querySelector('[data-act="pf-other"]')?.click(); await w(250); out.totalAll=num([...el.querySelectorAll('tr.pf-total td')].slice(-2)[0].innerText);
      el.querySelector('[data-act="pf-other"]')?.click(); await w(250);
      out.settingSaved=((LifeLedgerApp.getState().dashboardSettings||{}).portfolio||{}).includeOther;
      const before=el.querySelector('.pf-bar-row:nth-child(2) span').textContent; el.querySelector('[data-act="pf-ref"][data-id="aggressive"]').click(); await w(250); out.refBefore=before; out.refAfter=el.querySelector('.pf-bar-row:nth-child(2) span').textContent; out.refSaved=((LifeLedgerApp.getState().dashboardSettings||{}).portfolio||{}).reference;
      el.querySelector('[data-act="pf-ref"][data-id="target"]').click(); await w(200);
      el.querySelector('[data-act="pf-open"][data-id="mf"]').click(); await w(250); out.opened=!!el.querySelector('.pf-sub'); el.querySelector('[data-act="pf-open"][data-id="mf"]').click(); await w(200);
      el.querySelector('[data-act="pf-view"][data-id="group"]').click(); await w(250); out.groupView=/what it is in/i.test(el.innerText)&&/equity/i.test(el.innerText); el.querySelector('[data-act="pf-view"][data-id="kind"]').click(); await w(200);
      out.nan=/NaN|undefined|\\[object/.test(el.innerText); return JSON.stringify(out); })()`));
    check("portfolio: the investments total is the net-worth total less other assets and vehicles; with them it equals total assets", near(pf.totalAll, pf.snapAssets, 1) && pf.totalInvest <= pf.totalAll && pf.rendered, JSON.stringify(pf));
    check("portfolio: shares add to 100% and the owner columns add to the total", Math.abs(pf.shareSum - 100) <= 0.6 && near(pf.ownerSum, pf.totalInvest, 2) && !pf.nan, JSON.stringify(pf));
    check("portfolio: choices (reference mix, other assets) are saved; rows open; the exposure view works", pf.refSaved === "aggressive" && pf.refBefore !== pf.refAfter && pf.opened && pf.groupView, JSON.stringify(pf));
    const pfk = JSON.parse(await cdp.eval(`(()=>{ const snap=LifeLedgerApp.getNetWorthSnapshot(); const m=window.portfolioModel().alloc; const by=Object.fromEntries(m.kinds.map(k=>[k.key,k.value])); const map={mf:'mutualFunds',stock:'stocks',us:'usStocks',gold:'gold',silver:'silver',crypto:'crypto',fd:'fd',epf:'epf',ppf:'ppf',bonds:'bonds',bank:'bankSaving'}; const diffs={}; for(const [k,f] of Object.entries(map)) { const a=by[k]||0, b=snap[f]||0; if (Math.abs(a-b)>1) diffs[k]=[a,b]; } return JSON.stringify({diffs, n:Object.keys(by).length}); })()`));
    check("portfolio: every kind's value equals the same figure the net-worth snapshot uses (mutual funds, stocks, US stocks, gold, FDs …)", Object.keys(pfk.diffs).length === 0 && pfk.n >= 5, JSON.stringify(pfk));
    for (const w of [390, 768, 1024, 1280, 1600]) {
      await viewport(w, 900); await sleep(400);
      const fit = await cdp.eval(`(()=>{ const p=document.getElementById('portfolioPanel'); const bad=[]; if (p.scrollWidth-p.clientWidth>1) bad.push('panel '+(p.scrollWidth-p.clientWidth)); p.querySelectorAll('.table-wrap').forEach(t=>{ if (t.scrollWidth>t.clientWidth+1) bad.push('table '+(t.scrollWidth-t.clientWidth)); });
        if (innerWidth>=1024) p.querySelectorAll('tr.pf-main').forEach(r=>{ if (r.offsetHeight>64) bad.push('a row wraps its numbers ('+r.offsetHeight+'px)'); });
        const d=p.querySelector('svg.dc-donut'); if (d && d.getBoundingClientRect().width>innerWidth) bad.push('ring wider than the screen'); return JSON.stringify({w:innerWidth, page:document.documentElement.scrollWidth-document.documentElement.clientWidth, bad}); })()`);
      const fj = JSON.parse(fit); check(`portfolio at ${w}px: fits, no wrapped numbers, ring inside the screen`, fj.bad.length === 0 && fj.page <= 1, fit);
    }
    await viewport(1280, 900); await sleep(300);
    // Values to update, Portfolio breakdown, Shares you sold (Dashboard)
    console.log("\nValues to update · Portfolio breakdown · Shares you sold");
    await viewport(1280, 900); await sleep(300); await view("dashboard"); await sleep(500);
    const up = JSON.parse(await cdp.eval(`(async()=>{ const w=(ms)=>new Promise(r=>setTimeout(r,ms)); const out={}; const S=LifeLedgerApp.getState(); const today=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
      const panel=document.getElementById('stalePanel'); const found=LifeLedgerStaleValues.find(S,today);
      out.expectRows=found.rows.length; out.shown=!panel.hidden; out.rows=panel.querySelectorAll('tr[data-id]').length; out.text=panel.innerText.slice(0,300);
      const row=panel.querySelector('tr[data-coll="crypto"]'); const input=row.querySelector('input'); input.value='12345'; row.querySelector('[data-act="stale-save"]').click(); await w(500);
      const c=S.crypto.find(x=>x.id==='crypto-1'); out.cryptoValue=c.value; out.cryptoDate=c.date; out.today=today; out.snapCrypto=LifeLedgerApp.getNetWorthSnapshot().crypto;
      out.rowsAfter=panel.querySelectorAll('tr[data-id]').length;
      const row2=panel.querySelector('tr[data-coll="silver"]'); const v0=S.silver[0].value; row2.querySelector('[data-act="stale-ok"]').click(); await w(500);
      out.silverSame=S.silver[0].value===v0; out.silverDate=S.silver[0].date;
      for (let i=0;i<20;i++) { const r=document.querySelector('#staleValues tr[data-id]'); if (!r) break; r.querySelector('[data-act="stale-ok"]').click(); await w(400); }
      out.hiddenWhenClean=document.getElementById('stalePanel').hidden; out.cleanRows=LifeLedgerStaleValues.find(LifeLedgerApp.getState(),today).rows.length;
      return JSON.stringify(out); })()`));
    check("values to update: every typed-in value older than its limit is listed, and the panel says how much rests on them", up.shown && up.expectRows >= 3 && up.rows === up.expectRows && /net worth rests on/.test(up.text), JSON.stringify(up));
    check("values to update: saving a new value changes the number and the date, and net worth follows", up.cryptoValue === 12345 && up.cryptoDate === up.today && up.snapCrypto === 12345 && up.rowsAfter === up.expectRows - 1, JSON.stringify(up));
    check("values to update: 'Still correct' moves only the date; when nothing is old the panel goes away", up.silverSame && up.silverDate === up.today && up.hiddenWhenClean && up.cleanRows === 0, JSON.stringify(up));

    const bk = JSON.parse(await cdp.eval(`(async()=>{ const w=(ms)=>new Promise(r=>setTimeout(r,ms)); const out={}; const el=document.getElementById('portfolioBreakdown');
      const num=(t)=>Number(String(t).replace(/[^0-9.]/g,'')); const m=window.breakdownModel(); const mix=window.portfolioModel().alloc.groups.find(g=>g.key==='equity');
      out.total=m.bd.total; out.mixEquity=mix?mix.value:0; out.bucketSum=Math.round(m.bd.buckets.reduce((a,b)=>a+b.value,0)*100)/100; out.keys=m.bd.buckets.map(b=>b.key);
      out.rendered=/Equity/.test(el.innerText)&&el.querySelectorAll('tr.pf-main').length===m.bd.buckets.length; out.nan=/NaN|undefined|Infinity/.test(el.innerText);
      const shares=[...el.querySelectorAll('tr.pf-main td:nth-child(3) span')].map(s=>num(s.textContent)); out.shareSum=Math.round(shares.reduce((a,b)=>a+b,0)*10)/10;
      el.querySelector('[data-act="bd-open"]').click(); await w(200); out.opened=el.querySelectorAll('tr.pf-sub').length>0;
      out.gains=m.gains.map(g=>({o:g.owner,left:g.exemptionLeft,used:g.exemptionUsed})); out.limit=m.exemption; out.hasGains=/tax-free limit/i.test(el.innerText);
      return JSON.stringify(out); })()`));
    check("breakdown: the equity total is exactly the Portfolio mix equity row and the buckets add up to it", near(bk.total, bk.mixEquity, 1) && near(bk.bucketSum, bk.total, 1) && bk.total > 0, JSON.stringify(bk));
    const bseg = JSON.parse(await cdp.eval(`(()=>{ const segs=[...document.querySelectorAll('#portfolioBreakdown .dc-stack > i')]; const painted=segs.filter(e=>{ const c=getComputedStyle(e).backgroundColor; return c && c!=='rgba(0, 0, 0, 0)' && c!=='transparent'; }).length; const sw=[...document.querySelectorAll('#portfolioBreakdown .pf-sw')]; const swPainted=sw.filter(e=>{ const c=getComputedStyle(e).backgroundColor; return c && c!=='rgba(0, 0, 0, 0)'; }).length; return JSON.stringify({segs:segs.length, painted, sw:sw.length, swPainted}); })()`));
    check("breakdown: every segment of the stacked bar and every legend swatch has a colour", bseg.segs > 0 && bseg.painted === bseg.segs && bseg.sw > 0 && bseg.swPainted === bseg.sw, JSON.stringify(bseg));
    check("breakdown: draws, shares add to 100%, rows open, no NaN, and the tax-free limit is the tax engine's", bk.rendered && Math.abs(bk.shareSum - 100) <= 0.6 && bk.opened && !bk.nan && bk.limit === 125000 && bk.hasGains, JSON.stringify(bk));

    const sl2 = JSON.parse(await cdp.eval(`(async()=>{ const w=(ms)=>new Promise(r=>setTimeout(r,ms)); const out={}; const S=LifeLedgerApp.getState(); const today=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
      window.__origStocks=S.stocks; window.confirm=()=>true; const box=document.getElementById('salesBox'); out.emptyText=/Nothing is waiting/.test(box.innerText);
      // a sync that no longer has AAA (Me): the sale is noticed, not forgotten
      const next=S.stocks.filter(r=>r.id!=='stk-1'); const found=LifeLedgerSales.detect(S.stocks,next,today); out.found=found.length; out.foundQty=found[0]&&found[0].qty; out.foundCost=found[0]&&found[0].cost;
      S.stocks=next; S.salesPending=LifeLedgerSales.mergePending(S.salesPending,found); LifeLedgerApp.renderAll(); await w(300);
      const card=box.querySelector('.up-card[data-cand]'); out.card=!!card; out.cardText=card?card.innerText.slice(0,200):'';
      // a missing price is refused, nothing is recorded
      card.querySelector('[data-field="price"]').value=''; card.querySelector('[data-act="sale-record"]').click(); await w(200);
      out.errorShown=!box.querySelector('.up-card .up-error').hidden; out.salesAfterBad=(S.sales||[]).length;
      // a real one: 10 shares at 150, ₹40 charges, the money added to the bank balance
      const bankBefore=S.banksaving.find(b=>b.owner==='Me').value;
      const c2=box.querySelector('.up-card[data-cand]'); c2.querySelector('[data-field="price"]').value='150'; c2.querySelector('[data-field="charges"]').value='40'; c2.querySelector('[data-field="credit"]').checked=true; c2.querySelector('[data-act="sale-record"]').click(); await w(600);
      const sale=(S.sales||[])[0]; out.sale=sale?{qty:sale.qty,proceeds:sale.proceeds,cost:sale.cost,gain:sale.gain,credited:sale.bankCredited}:null;
      out.pendingAfter=(S.salesPending||[]).length; out.bankDelta=S.banksaving.find(b=>b.owner==='Me').value-bankBefore;
      out.row=/AAA/.test(box.querySelector('table')?box.querySelector('table').innerText:'')&&/Short-term/.test(box.innerText);
      // the tax engine counts it this financial year
      const G=LifeLedgerTax.gains; const lots=G.buildLots(S,95); const fy=G.realisedThisFY(lots.realised,today); out.taxRows=fy.rows.filter(r=>r.name&&/AAA/.test(r.name)).map(r=>({gain:r.gain,term:r.term}));
      out.noGhostLot=lots.lots.filter(l=>l.symbol==='AAA'&&l.owner==='Me').length;
      // the same sale cannot be recorded twice, and a manual one for shares already gone is allowed; unknown buy date → term unknown
      box.querySelector('[data-act="sale-form"]').click(); await w(200); const f=box.querySelector('.up-card[data-cand="manual"]'); out.formShown=!!f;
      const set=(n,v)=>{ f.querySelector('[data-field="'+n+'"]').value=v; }; set('symbol','DEMOCO'); set('name','Democo Ltd'); set('qty','40'); set('avgCost','300'); set('price','250'); set('date',today);
      f.querySelector('[data-act="sale-record"]').click(); await w(600);
      const wip=(S.sales||[]).find(x=>x.symbol==='DEMOCO'); out.wipro=wip?{proceeds:wip.proceeds,cost:wip.cost,gain:wip.gain}:null; out.unknownText=/Term unknown/.test(box.innerText);
      const fy2=G.realisedThisFY(G.buildLots(S,95).realised,today); out.unknownBucket=Math.round((fy2.owners.Me||{}).unknownTerm||0);
      // remove
      box.querySelector('[data-act="sale-del"]').click(); await w(500); out.afterDelete=(S.sales||[]).length;
      // dismiss a pending item
      S.salesPending=[{id:'salecand-x',key:'X|Me|',symbol:'X',name:'X Ltd',owner:'Me',demat:'',qty:1,cost:10,lots:[{buyDate:'2020-01-01',buyDateKnown:true,qty:1,cost:10}],lastPrice:0,whole:true,detectedOn:today}]; LifeLedgerApp.renderAll(); await w(300);
      box.querySelector('[data-act="sale-dismiss"]').click(); await w(400); out.dismissed=(S.salesPending||[]).length===0&&(S.sales||[]).length===1;
      return JSON.stringify(out); })()`));
    check("sales: nothing waiting says so; a sync that no longer has a share raises exactly one pending item with its quantity and cost", sl2.emptyText && sl2.found === 1 && sl2.foundQty === 10 && near(sl2.foundCost, 900, 1) && sl2.card, JSON.stringify(sl2));
    check("sales: a missing price is refused with a message and records nothing", sl2.errorShown && sl2.salesAfterBad === 0, JSON.stringify(sl2));
    check("sales: recording works out proceeds after charges, gain, adds the money to the bank balance and clears the pending item", sl2.sale && sl2.sale.proceeds === 1460 && sl2.sale.cost === 900 && sl2.sale.gain === 560 && sl2.sale.credited === true && near(sl2.bankDelta, 1460, 0.01) && sl2.pendingAfter === 0 && sl2.row, JSON.stringify(sl2));
    check("sales: the tax engine counts the sale this financial year and the sold share is not left as an open lot", sl2.taxRows.length === 1 && sl2.taxRows[0].gain === 560 && sl2.taxRows[0].term === "short" && sl2.noGhostLot === 0, JSON.stringify(sl2));
    check("sales: a sale typed in by hand with no buy date is 'term unknown' and counted in neither short nor long; remove and 'not a sale' work", sl2.formShown && sl2.wipro && sl2.wipro.proceeds === 10000 && sl2.wipro.cost === 12000 && Math.abs(sl2.unknownBucket + 2000) <= 1 && sl2.unknownText && sl2.afterDelete === 1 && sl2.dismissed, JSON.stringify(sl2));
    const pn = JSON.parse(await cdp.eval(`(async()=>{ const w=(ms)=>new Promise(r=>setTimeout(r,ms)); const out={}; const S=LifeLedgerApp.getState(); const keep={s:S.sales,b:S.brokerStatements,m:S.mutualFunds}; S.mutualFunds=[];
      const mk=(i,owner,demat,soldOn,gain)=>({id:'sale-p'+i,symbol:'S'+i,name:'Share '+i,owner,demat,soldOn,qty:1,price:10,gross:10,charges:0,proceeds:10,cost:10-gain,gain,lots:[],bankCredited:false});
      S.sales=[mk(0,'Me','Groww','2025-01-10',100.25),mk(1,'Wife','Groww','2025-05-10',-40)]; for(let i=2;i<14;i++) S.sales.push(mk(i,'Me','Zerodha','2025-06-1'+(i%9),1));
      S.brokerStatements=[{id:'bst-a',owner:'Me',broker:'Groww',fy:'2024-25',realised:100.25,options:null,charges:7.5,dividends:3,to:'2025-03-31',note:'',source:'a'},{id:'bst-b',owner:'Wife',broker:'Groww',fy:'2025-26',realised:-51.47,options:null,charges:null,dividends:null,to:'2026-03-31',note:'A known reason',source:'b'}];
      LifeLedgerApp.renderAll(); await w(300); const box=document.getElementById('pnlBox'); out.text=box.innerText.replace(/\\s+/g,' '); out.brokers=box.querySelectorAll('tr.pf-main').length; out.closed=box.querySelectorAll('tr.pf-sub').length;
      box.querySelector('[data-act="pnl-open"][data-id="Wife|Groww"]').click(); await w(200); out.sub=[...box.querySelectorAll('tr.pf-sub')].map(r=>r.innerText.replace(/\\s+/g,' '));
      box.querySelector('[data-act="pnl-open"][data-id="Wife|Groww"]').click(); await w(200); out.reclosed=box.querySelectorAll('tr.pf-sub').length;
      const list=document.getElementById('salesBox'); out.rows=list.querySelectorAll('tbody tr').length; list.querySelector('[data-act="sale-all"]').click(); await w(200); out.allRows=list.querySelectorAll('tbody tr').length; list.querySelector('[data-act="sale-all"]').click(); await w(200); out.backRows=list.querySelectorAll('tbody tr').length;
      out.kept=LifeLedgerPnl.clean(S.brokerStatements).length;
      const tx=(i,type,date,units,invested)=>({id:'mf-p'+i,fundName:'Test Flexi Cap Fund Direct Growth',owner:'Me',transactionType:type,purchaseDate:date,date,units,invested,nav:invested/units,currentValue:invested,currentNav:invested/units});
      S.mutualFunds=[tx(1,'PURCHASE','2023-01-10',10,1000),tx(2,'REDEEM','2025-08-01',10,1300)];
      const st=(id,kind,broker,fy,realised,charges,dividends,to)=>({id,kind,owner:'Me',broker,fy,realised,options:null,charges,dividends,to,note:'',source:id});
      S.brokerStatements=S.brokerStatements.concat([st('bst-m','mf','Groww','2025-26',299.5,null,null,'2026-03-31'),st('bst-u','us','INDmoney','2024-25',61.5,3.25,39,'2025-03-31')]);
      LifeLedgerApp.renderAll(); await w(300); out.kinds=[...box.querySelectorAll('h4.pnl-kind')].map(e=>e.innerText); out.summary=[...box.querySelectorAll('.pnl-summary tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' '));
      box.querySelector('[data-act="pnl-open"][data-id="us:Me|INDmoney"]').click(); await w(200); out.usSub=[...box.querySelectorAll('tr.pf-sub')].map(r=>r.innerText.replace(/\\s+/g,' '));
      box.querySelector('[data-act="pnl-open"][data-id="mf:Me|Groww"]').click(); await w(200); out.bothOpen=box.querySelectorAll('tr.pf-sub').length;
      window.__pnlKeep=keep; return JSON.stringify(out); })()`));
    check("profit and loss: mutual funds and US stocks have their own sections, and one table adds up everything sold", pn.kinds.length === 4 && /All together/.test(pn.summary[pn.summary.length - 1]) && pn.summary.length === 4 && /\+₹299\.50/.test(pn.summary[1]) && /\+₹61\.50/.test(pn.summary[2]), JSON.stringify([pn.kinds, pn.summary]));
    check("profit and loss: a fund year is checked against the app's own sales; a US year says it is the broker report alone", pn.usSub.length === 1 && /app keeps no sales of this kind/.test(pn.usSub[0]) && /₹3\.25/.test(pn.usSub[0]) && pn.bothOpen === 2, JSON.stringify([pn.usSub, pn.bothOpen]));
    check("profit and loss: a row per broker per person, paise shown, years closed until tapped", pn.brokers === 3 && pn.closed === 0 && /\+₹100\.25/.test(pn.text) && /−₹51\.47/.test(pn.text) && !/NaN|undefined|Infinity/.test(pn.text), JSON.stringify(pn));
    check("profit and loss: a year that differs from the broker shows the broker's figure, says by how much and why; unknown charges stay unknown", pn.sub.length === 1 && /−₹51\.47/.test(pn.sub[0]) && /₹11\.47 above the broker/.test(pn.sub[0]) && /A known reason/.test(pn.sub[0]) && /not known/.test(pn.sub[0]) && pn.reclosed === 0, JSON.stringify(pn.sub));
    check("sales: a long list shows the latest 10 until asked for all", pn.rows === 10 && pn.allRows === 14 && pn.backRows === 10, JSON.stringify(pn));
    for (const w of [390, 768, 1280]) {
      await viewport(w, 900); await sleep(400);
      const fj = JSON.parse(await cdp.eval(`(()=>{ document.querySelectorAll('#pnlBox [data-act="pnl-open"][aria-expanded="false"]').forEach((b)=>0); const p=document.getElementById('pnlPanel'); const wide=[...p.querySelectorAll('.table-wrap')].filter(t=>t.scrollWidth>t.clientWidth+1).length; return JSON.stringify({page:document.documentElement.scrollWidth-document.documentElement.clientWidth, panel:p.scrollWidth-p.clientWidth, wide, h:p.getBoundingClientRect().height}); })()`));
      check(`profit and loss at ${w}px: fits, no sideways scroll`, fj.page <= 1 && fj.panel <= 1 && fj.wide === 0 && fj.h > 100, JSON.stringify(fj));
    }
    await cdp.eval(`(()=>{ const S=LifeLedgerApp.getState(); S.sales=window.__pnlKeep.s||[]; S.brokerStatements=window.__pnlKeep.b||[]; S.mutualFunds=window.__pnlKeep.m||[]; LifeLedgerApp.renderAll(); return 0; })()`);
    await viewport(1280, 900); await sleep(300);
    for (const w of [390, 768, 1024, 1280, 1600]) {
      await viewport(w, 900); await sleep(400);
      await cdp.eval(`(()=>{ const S=LifeLedgerApp.getState(); S.crypto[0].date='2020-01-01'; S.salesPending=[{id:'salecand-fit',key:'K|Me|',symbol:'K',name:'A Very Long Company Name Limited Of India',owner:'Me',demat:'Zerodha',qty:12345,cost:99999999,lots:[{buyDate:'2026-11-11',buyDateKnown:false,qty:12345,cost:99999999}],lastPrice:123.45,whole:true,detectedOn:'2026-11-13'}]; LifeLedgerApp.renderAll(); return 0; })()`); await sleep(300);
      const fit = await cdp.eval(`(()=>{ const bad=[]; for (const id of ['stalePanel','breakdownPanel','salesPanel']) { const p=document.getElementById(id); if (p.hidden) { bad.push(id+' hidden'); continue; } if (p.scrollWidth-p.clientWidth>1) bad.push(id+' '+(p.scrollWidth-p.clientWidth)); p.querySelectorAll('.table-wrap').forEach(t=>{ if (t.scrollWidth>t.clientWidth+1) bad.push(id+' table '+(t.scrollWidth-t.clientWidth)); }); p.querySelectorAll('input,button,select').forEach(e=>{ const r=e.getBoundingClientRect(); if (r.width>0 && (r.right>innerWidth+1 || r.left<-1)) bad.push(id+' control off screen'); }); }
        return JSON.stringify({w:innerWidth, page:document.documentElement.scrollWidth-document.documentElement.clientWidth, bad}); })()`);
      const fj = JSON.parse(fit); check(`upkeep panels at ${w}px: fit, no control off screen, no sideways scroll`, fj.bad.length === 0 && fj.page <= 1, fit);
    }
    await cdp.eval(`(()=>{ LifeLedgerApp.getState().salesPending=[]; LifeLedgerApp.getState().sales=[]; LifeLedgerApp.getState().stocks=window.__origStocks; LifeLedgerApp.renderAll(); return 0; })()`);
    await viewport(1280, 900); await sleep(300);
    // Day meter (top of the Dashboard)
    console.log("\nDay meter");
    await viewport(1280, 900); await sleep(300); await view("dashboard"); await sleep(400);
    const dm = JSON.parse(await cdp.eval(`(async()=>{ const w=(ms)=>new Promise(r=>setTimeout(r,ms)); const out={}; const S=LifeLedgerApp.getState(); const p=window.goalsPlan(); const e=p&&p.earn; out.hasPlan=!!e;
      const panel=document.getElementById('dayMeterPanel'), box=document.getElementById('dayMeter'); out.shown=!panel.hidden; const t=box.innerText.replace(/\\s+/g,' ');
      const nums=[...box.querySelectorAll('.dm-nums b')].map(b=>Number(b.textContent.replace(/[^0-9]/g,'')));
      out.need=nums[0]; out.have=nums[1]; out.third=nums[2]; if (e) { out.expNeed=e.needPerDay; out.expHave=e.havePerDay; out.expGap=Math.max(0,e.needPerDay-e.havePerDay); out.expAhead=Math.max(0,e.havePerDay-e.needPerDay); }
      out.pct=(/(Covered|Close|Short) · (\\d+)%/.exec(t)||[])[2]; out.expPct=e?String(Math.round(e.havePerDay/e.needPerDay*100)):null;
      out.fill=box.querySelector('.dm-bar > i').style.width; out.nan=/NaN|undefined|Infinity/.test(t); out.atTop=panel.compareDocumentPosition(document.getElementById('heroCard'))&Node.DOCUMENT_POSITION_FOLLOWING?true:false;
      out.painted=getComputedStyle(box.querySelector('.dm-bar > i')).backgroundColor!=='rgba(0, 0, 0, 0)';
      // with no payslips there is no figure to show, so the strip goes away
      const inc=S.income; S.income=[]; LifeLedgerApp.renderAll(); await w(300); out.hiddenNoIncome=document.getElementById('dayMeterPanel').hidden&&document.getElementById('dayMeter').innerHTML==='';
      S.income=inc; LifeLedgerApp.renderAll(); await w(300); out.backAgain=!document.getElementById('dayMeterPanel').hidden;
      return JSON.stringify(out); })()`));
    check("day meter: shown at the top of the Dashboard, and the need and take-home per day are exactly the goal plan's figures", dm.hasPlan && dm.shown && dm.atTop && dm.need === dm.expNeed && dm.have === dm.expHave && dm.pct === dm.expPct, JSON.stringify(dm));
    check("day meter: the third figure is the gap (or what is to spare), the bar is filled in colour, and there is no NaN", (dm.third === dm.expGap || dm.third === dm.expAhead) && dm.painted && !dm.nan && /%$/.test(dm.fill), JSON.stringify(dm));
    check("day meter: with no payslips the strip goes away, and comes back when there are", dm.hiddenNoIncome && dm.backAgain, JSON.stringify(dm));
    for (const w of [360, 390, 768, 1024, 1280, 1600]) {
      await viewport(w, 900); await sleep(300);
      const fit = await cdp.eval(`(()=>{ const bad=[]; const p=document.getElementById('dayMeterPanel'); if (p.hidden) bad.push('hidden'); else { if (p.scrollWidth-p.clientWidth>1) bad.push('panel overflow '+(p.scrollWidth-p.clientWidth)); p.querySelectorAll('b,span,p').forEach(e=>{ const r=e.getBoundingClientRect(); if (r.width>0&&(r.right>innerWidth+1||r.left<-1)) bad.push('off screen: '+e.textContent.slice(0,20)); }); const smallest=Math.min(...[...p.querySelectorAll('b,span,p')].map(e=>parseFloat(getComputedStyle(e).fontSize))); if (smallest<12) bad.push('font '+smallest); }
        return JSON.stringify({w:innerWidth, page:document.documentElement.scrollWidth-document.documentElement.clientWidth, h:Math.round(p.getBoundingClientRect().height), bad:bad.slice(0,4)}); })()`);
      const fj = JSON.parse(fit); check(`day meter at ${w}px: fits, text at least 12px, nothing off screen, no sideways scroll`, fj.bad.length === 0 && fj.page <= 1, fit);
    }
    await viewport(1280, 900); await sleep(300);
    // Broker trades & buy dates (Finance → Stocks)
    console.log("\nBroker trades");
    await viewport(1280, 900); await sleep(300); await view("finance"); await sleep(300);
    const bt = JSON.parse(await cdp.eval(`(async()=>{ const w=(ms)=>new Promise(r=>setTimeout(r,ms)); const out={}; const S=LifeLedgerApp.getState(); const NL=String.fromCharCode(10);
      window.__origStocksBT=S.stocks; window.__origTradesBT=S.brokerTrades; window.confirm=()=>true;
      const stamp='2026-11-11'; const row=(sym,qty,avg)=>({id:'bt-'+sym,owner:'Me',demat:'Zerodha',symbol:sym,company:sym,quantity:qty,avgPrice:avg,invested:Math.round(qty*avg*100)/100,purchaseDate:stamp,date:stamp,category:'Stock',currentPrice:avg,buyDateKnown:false});
      S.stocks=[row('AAA',10,108),row('BBB',15,100),row('CCC',5,50)]; S.brokerTrades=[]; S.brokerChoices=[];
      const tab=document.querySelector('[data-finance-tab="stocks"]'); tab.hidden=false; tab.click(); LifeLedgerApp.renderAll(); await w(500);
      const det=document.getElementById('brokerPanel'); det.open=true; const box=document.getElementById('brokerBox');
      out.emptyText=/No trade files added yet/.test(box.innerText);
      const head='symbol,isin,trade_date,exchange,segment,series,trade_type,auction,quantity,price,trade_id,order_id,order_execution_time';
      const z=(sym,d,side,q,p,id,seg)=>[sym,'INE0',d,'NSE',seg||'EQ','EQ',side,'false',q,p,id,'o'+id,d+'T10:00:00'].join(',');
      const csv=[head,z('AAA','2025-01-10','buy',6,100,'t1'),z('AAA','2025-03-10','buy',4,120,'t2'),z('BBB','2025-02-01','buy',6,100,'t3'),z('NIFTY','2025-02-01','buy',1,1,'t4','FO')].join(NL);
      const bad='Instrument,Qty.,Avg. cost'+NL+'AAA,10,108';
      const pick=(files)=>{ const dt=new DataTransfer(); files.forEach(f=>dt.items.add(f)); box.querySelector('[data-field="files"]').files=dt.files; };
      // no file chosen: a message, nothing kept
      box.querySelector('[data-act="bt-read"]').click(); await w(300); out.noFileMsg=!box.querySelector('.bt-add .up-error').hidden&&(S.brokerTrades||[]).length===0;
      pick([new File([csv],'tradebook.csv',{type:'text/csv'}),new File([bad],'holdings.csv',{type:'text/csv'})]); box.querySelector('[data-act="bt-read"]').click(); await w(900);
      out.kept=(S.brokerTrades||[]).length; out.files=box.querySelector('.bt-files')?box.querySelector('.bt-files').innerText.replace(/\\s+/g,' '):'';
      const t=box.innerText.replace(/\\s+/g,' '); out.aaaExact=/AAA[^]*?Exact/.test(t); out.bbbPartly=/BBB[^]*?Partly/.test(t); out.noTrades=/CCC[^]*?No trades/.test(t);
      out.applyText=(box.querySelector('[data-act="bt-apply"]')||{}).innerText; out.persisted=(S.brokerTrades||[]).every(x=>x.id&&x.owner==='Me');
      // the same file again adds nothing
      pick([new File([csv],'tradebook.csv',{type:'text/csv'})]); box.querySelector('[data-act="bt-read"]').click(); await w(700); out.keptAfterRepeat=(S.brokerTrades||[]).length; out.repeatText=box.querySelector('.bt-files').innerText.replace(/\\s+/g,' ');
      // tick the partly explained one
      box.querySelector('[data-act="bt-choice"][data-key="Me|Zerodha|BBB"]').click(); await w(500); out.choiceSaved=(S.brokerChoices||[]).some(c=>c.id==='Me|Zerodha|BBB'); out.applyText2=(box.querySelector('[data-act="bt-apply"]')||{}).innerText;
      const before={q:S.stocks.reduce((a,r)=>a+r.quantity,0), inv:Math.round(S.stocks.reduce((a,r)=>a+r.invested,0)*100)/100};
      box.querySelector('[data-act="bt-apply"]').click(); await w(800);
      const aaa=S.stocks.filter(r=>r.symbol==='AAA'), bbb=S.stocks.filter(r=>r.symbol==='BBB'), ccc=S.stocks.filter(r=>r.symbol==='CCC');
      out.aaa=aaa.map(r=>[r.purchaseDate,r.quantity,r.buyDateKnown]); out.bbb=bbb.map(r=>[r.purchaseDate,r.quantity,r.buyDateKnown]); out.cccKept=ccc.length===1&&ccc[0].id==='bt-CCC';
      const after={q:S.stocks.reduce((a,r)=>a+r.quantity,0), inv:Math.round(S.stocks.reduce((a,r)=>a+r.invested,0)*100)/100}; out.before=before; out.after=after;
      // the tax engine reads the dates: AAA known, the unexplained BBB shares and CCC unknown
      const lots=LifeLedgerTax.gains.buildLots(S,95).lots; const known=(sym)=>lots.filter(l=>l.symbol===sym).map(l=>l.dateKnown===false?'unknown':'known'); out.taxAAA=known('AAA'); out.taxBBB=known('BBB'); out.taxCCC=known('CCC');
      out.nowDated=/Dated/.test(box.innerText)&&!(box.querySelector('[data-act="bt-apply"]')&&!box.querySelector('[data-act="bt-apply"]').disabled&&/AAA/.test(box.querySelector('[data-act="bt-apply"]').innerText));
      // a Sync Holdings brings back the sheet's rows: every row stamped with the import date again; the kept trades give the dates back
      S.stocks=[row('AAA',10,108),row('BBB',15,100),row('CCC',5,50)]; const r=window.reapplyBrokerDates(); LifeLedgerApp.renderAll(); await w(300);
      out.resynced=S.stocks.filter(x=>x.symbol==='AAA').length===2&&S.stocks.filter(x=>x.symbol==='BBB').length===2&&r.applied.length===2;
      // remove the kept trades: the stored history goes, the dates already applied stay
      const datedRows=S.stocks.length; box.querySelector('[data-act="bt-clear"]').click(); await w(500); out.cleared=(S.brokerTrades||[]).length===0&&(S.brokerChoices||[]).length===0&&S.stocks.length===datedRows; out.emptyAgain=/No trade files added yet/.test(box.innerText);
      out.nan=/NaN|undefined|Infinity/.test(box.innerText);
      return JSON.stringify(out); })()`));
    check("broker trades: nothing is kept without a file, and a file that is not a tradebook is named as such", bt.emptyText && bt.noFileMsg && /holdings\.csv not read/.test(bt.files) && /tradebook\.csv Zerodha tradebook/.test(bt.files), JSON.stringify(bt));
    check("broker trades: the trades are kept, each holding is classed (exact, partly, no trades) and the same file again adds nothing", bt.kept === 3 && bt.persisted && bt.aaaExact && bt.bbbPartly && bt.noTrades && bt.keptAfterRepeat === 3 && /0 new trade/.test(bt.repeatText) && /3 already kept/.test(bt.repeatText), JSON.stringify(bt));
    check("broker trades: applying splits the holding by buy date; shares and money invested do not change; the unexplained shares stay unknown", /1 holding/.test(bt.applyText) && /2 holdings/.test(bt.applyText2) && bt.choiceSaved && JSON.stringify(bt.aaa) === '[["2025-01-10",6,true],["2025-03-10",4,true]]' && JSON.stringify(bt.bbb) === '[["2026-11-11",9,false],["2025-02-01",6,true]]' && bt.cccKept && bt.before.q === bt.after.q && Math.abs(bt.before.inv - bt.after.inv) < 0.02, JSON.stringify(bt));
    check("broker trades: the tax engine reads the dates (known for the dated shares, unknown for the rest), and they come back after a Sync Holdings", JSON.stringify(bt.taxAAA) === '["known","known"]' && bt.taxBBB.includes("unknown") && bt.taxBBB.includes("known") && bt.taxCCC[0] === "unknown" && bt.resynced, JSON.stringify(bt));
    check("broker trades: removing the kept trades keeps the dates already applied; no NaN", bt.cleared && bt.emptyAgain && !bt.nan, JSON.stringify(bt));
    for (const w of [390, 768, 1024, 1280, 1600]) {
      await viewport(w, 900); await sleep(300);
      const fit = await cdp.eval(`(()=>{ const S=LifeLedgerApp.getState(); const stamp='2026-11-11'; const row=(sym,qty,avg)=>({id:'bt-'+sym,owner:'Me',demat:'A Very Long Broker Name',symbol:sym,company:sym,quantity:qty,avgPrice:avg,invested:qty*avg,purchaseDate:stamp,date:stamp,category:'Stock',buyDateKnown:false}); S.stocks=[row('VERYLONGSHARENAMELTD',123456,99999.99),row('B',15,100)];
        const NL=String.fromCharCode(10); const t=(i,sym,q,p)=>[sym,'I','2025-01-0'+i,'NSE','EQ','EQ','buy','false',q,p,'id'+i,'o','2025-01-0'+i+'T10:00:00'].join(','); S.brokerTrades=[]; const head='symbol,isin,trade_date,exchange,segment,series,trade_type,auction,quantity,price,trade_id,order_id,order_execution_time';
        const r=LifeLedgerBrokerTrades.parseFile([head,t(1,'VERYLONGSHARENAMELTD',100000,99999.99),t(2,'B',6,100)].join(NL),{owner:'Me',source:'a-very-long-file-name-for-the-tradebook-export.csv'}); S.brokerTrades=r.trades; LifeLedgerApp.renderAll(); document.getElementById('brokerPanel').open=true;
        const bad=[]; const p=document.getElementById('brokerPanel'); if (p.scrollWidth-p.clientWidth>1) bad.push('panel '+(p.scrollWidth-p.clientWidth)); p.querySelectorAll('button,input,select,th,td,li').forEach(e=>{ const r=e.getBoundingClientRect(); if (r.width>0&&(r.right>innerWidth+1||r.left<-1)) bad.push((e.dataset.act||e.tagName)+' off screen'); });
        const tw=p.querySelector('table'), wr=p.querySelector('.table-wrap'); return JSON.stringify({w:innerWidth, page:document.documentElement.scrollWidth-document.documentElement.clientWidth, bad:bad.slice(0,4), dims:{panel:Math.round(p.getBoundingClientRect().width), panelLeft:Math.round(p.getBoundingClientRect().left), table:tw?Math.round(tw.getBoundingClientRect().width):0, wrap:wr?Math.round(wr.getBoundingClientRect().width):0, wrapScroll:wr?wr.scrollWidth:0, layout:tw?getComputedStyle(tw).tableLayout:'', mq:matchMedia('(min-width: 701px)').matches}}); })()`);
      const fj = JSON.parse(fit); check(`broker trades at ${w}px: fits, nothing off screen, no sideways scroll`, fj.bad.length === 0 && fj.page <= 1, fit);
    }
    await cdp.eval(`(()=>{ const S=LifeLedgerApp.getState(); S.stocks=window.__origStocksBT; S.brokerTrades=window.__origTradesBT||[]; S.brokerChoices=[]; LifeLedgerApp.renderAll(); return 0; })()`);
    await viewport(1280, 900); await sleep(300);
    // Nightly balance sync summary (written outside the app): the app must keep it through normalising and saving
    console.log("\nBalance sync summary");
    const bsk = JSON.parse(await cdp.eval(`(()=>{ const A=LifeLedgerApp; const keep=JSON.parse(JSON.stringify(A.getState())); const d=A.defaultData(); const had=Object.prototype.hasOwnProperty.call(d,'balanceSync');
      const bad=JSON.parse(JSON.stringify(keep)); bad.balanceSync=[1,2]; bad.lawWatch='x'; bad.briefRun=[1];
      A.applyRemoteData(bad); const arr=A.getState().balanceSync; const arr2=[A.getState().lawWatch,A.getState().briefRun];
      const good=JSON.parse(JSON.stringify(keep)); good.balanceSync={checkedOn:'2026-11-16',status:'ok',updated:[{owner:'Me',field:'silver',from:1,to:2}],same:3,held:[],problems:[]}; good.lawWatch={checkedOn:'2026-11-01',changes:[]}; good.briefRun={checkedOn:'2026-11-17',status:'sent'};
      A.applyRemoteData(good); const kept=A.getState().balanceSync; const kept2=[A.getState().lawWatch,A.getState().briefRun]; A.applyRemoteData(keep);
      return JSON.stringify({had, defaultNull:d.balanceSync===null&&d.lawWatch===null&&d.briefRun===null, arr, arr2, kept, kept2}); })()`));
    check("cloud-run summaries (balance sync, law check, brief receipt): the app starts with none, drops a malformed one and keeps a real one (so a save never erases it)", bsk.had && bsk.defaultNull && bsk.arr === null && bsk.arr2[0] === null && bsk.arr2[1] === null && bsk.kept && bsk.kept.checkedOn === "2026-11-16" && bsk.kept.updated.length === 1 && bsk.kept2[0].checkedOn === "2026-11-01" && bsk.kept2[1].checkedOn === "2026-11-17", JSON.stringify(bsk));
    // Outgo calendar (Finance → Outgo calendar)
    console.log("\nOutgo calendar");
    await viewport(1280, 900); await sleep(300); await view("finance"); await sleep(300);
    const oc = JSON.parse(await cdp.eval(`(async()=>{ const w=(ms)=>new Promise(r=>setTimeout(r,ms)); const out={}; const S=LifeLedgerApp.getState(); window.__origOut=S.outgoings; window.confirm=()=>true; S.outgoings=[];
      const today=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
      const tab=document.querySelector('[data-finance-tab="outgo"]'); tab.hidden=false; tab.click(); LifeLedgerApp.renderAll(); await w(500); const box=document.getElementById('outgoBox');
      out.shown=!document.getElementById('finance-outgo').hidden&&document.getElementById('finance-outgo').classList.contains('active');
      const calc=()=>LifeLedgerOutgo.build(outgoItems(today),today); const inrNum=(t)=>Number(String(t).replace(/[^0-9]/g,''));
      const c0=calc(); out.months=box.querySelectorAll('details.oc-month').length; out.expMonths=c0.months.length;
      const head0=box.querySelector('.oc-head'); out.head0=head0?inrNum(head0.querySelector('strong').textContent):0; out.exp0=Math.round(c0.total);
      out.firstOpen=box.querySelector('details.oc-month').open;
      // the employer's group cover is not a household outgoing
      out.noEmployerRow=!(S.insurance||[]).filter(p=>p.employer==='Yes').some(p=>box.innerText.includes(p.policyName||'~~none~~'));
      // add rent through the form
      const first=new Date(today+'T00:00:00Z'); const next=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,1)).toISOString().slice(0,10);
      const set=(n,v)=>{ box.querySelector('.oc-add [data-field="'+n+'"]').value=v; };
      // a refused add: nothing kept, the message shown, what was typed stays
      set('name','Rent city flat'); set('amount',''); set('nextDate',next); box.querySelector('[data-act="oc-add"]').click(); await w(300);
      out.errShown=!box.querySelector('.oc-add .up-error').hidden; out.noneAfterBad=(S.outgoings||[]).length===0; out.keptTyped=box.querySelector('.oc-add [data-field="name"]').value==='Rent city flat'&&box.querySelector('.oc-add [data-field="nextDate"]').value===next;
      set('amount','15000'); set('frequency','Monthly'); set('kind','Rent'); set('owner','Me'); box.querySelector('[data-act="oc-add"]').click(); await w(800);
      const rec=(S.outgoings||[])[0]; out.saved=!!rec&&rec.name==='Rent city flat'&&rec.amount===15000&&rec.frequency==='Monthly'&&rec.nextDate===next&&rec.kind==='Rent'&&rec.owner==='Me'&&/^out-/.test(rec.id);
      const c1=calc(); out.exp1=Math.round(c1.total); out.head1=inrNum(box.querySelector('.oc-head strong').textContent);
      out.rentRows=[...box.querySelectorAll('.oc-items li')].filter(li=>/Rent city flat/.test(li.textContent)).length; out.expRentRows=c1.months.reduce((t,m)=>t+m.items.filter(i=>i.name==='Rent city flat').length,0);
      out.diff=Math.round(c1.total-c0.total); out.expDiff=15000*out.expRentRows;
      out.inList=!!box.querySelector('.oc-table tr[data-id="'+rec.id+'"]'); out.nan=/NaN|undefined|Infinity/.test(box.innerText);
      // remove: back to the first total
      box.querySelector('[data-act="oc-del"]').click(); await w(700); out.removed=(S.outgoings||[]).length===0&&inrNum(box.querySelector('.oc-head')?box.querySelector('.oc-head strong').textContent:'0')===out.exp0;
      return JSON.stringify(out); })()`));
    check("outgo calendar: the tab opens with 12 months and the headline total is exactly what the logic works out from the recorded premiums and EMIs", oc.shown && oc.months === 12 && oc.expMonths === 12 && oc.head0 === oc.exp0 && oc.firstOpen && oc.noEmployerRow, JSON.stringify(oc));
    check("outgo calendar: an add with no amount is refused with a message, nothing is kept and what was typed stays", oc.errShown && oc.noneAfterBad && oc.keptTyped, JSON.stringify(oc));
    check("outgo calendar: a recurring outgoing is saved and appears in every month it falls due; the total rises by exactly amount × occurrences", oc.saved && oc.inList && oc.rentRows === oc.expRentRows && oc.expRentRows >= 11 && oc.diff === oc.expDiff && oc.head1 === oc.exp1 && !oc.nan, JSON.stringify(oc));
    check("outgo calendar: removing it takes it out and the total goes back", oc.removed, JSON.stringify(oc));
    for (const w of [360, 390, 768, 1024, 1280, 1600]) {
      await viewport(w, 900); await sleep(300);
      const fit = await cdp.eval(`(()=>{ const S=LifeLedgerApp.getState(); S.outgoings=[{id:'out-fit',name:'A Very Long Unbroken Name For A Recurring Payment ThatKeepsGoingAndGoing',amount:99999999,frequency:'Monthly',nextDate:'2026-12-01',endDate:'2030-01-01',kind:'Subscription',owner:'Wife'}]; LifeLedgerApp.renderAll(); document.querySelectorAll('#outgoBox details.oc-month').forEach(d=>d.open=true);
        const bad=[]; const p=document.getElementById('outgoPanel'); if (p.scrollWidth-p.clientWidth>1) bad.push('panel '+(p.scrollWidth-p.clientWidth)); p.querySelectorAll('summary,b,button,input,select,th,td,li').forEach(e=>{ const r=e.getBoundingClientRect(); if (r.width>0&&(r.right>innerWidth+1||r.left<-1)) bad.push((e.dataset.act||e.tagName)+' off screen'); }); const small=Math.min(...[...p.querySelectorAll('b,span,p,summary,li')].map(e=>parseFloat(getComputedStyle(e).fontSize))); if (small<12) bad.push('font '+small);
        return JSON.stringify({w:innerWidth, page:document.documentElement.scrollWidth-document.documentElement.clientWidth, bad:bad.slice(0,4)}); })()`);
      const fj = JSON.parse(fit); check(`outgo calendar at ${w}px: fits, text at least 12px, nothing off screen, no sideways scroll`, fj.bad.length === 0 && fj.page <= 1, fit);
    }
    await cdp.eval(`(()=>{ LifeLedgerApp.getState().outgoings=window.__origOut||[]; LifeLedgerApp.renderAll(); return 0; })()`);
    await viewport(1280, 900); await sleep(300);
    // Credit cards page: bills, checks, mark paid; card data never touches expenses or net worth
    console.log("\nCredit cards");
    await viewport(1280, 900); await sleep(300); await view("cards"); await sleep(300);
    const cc = JSON.parse(await cdp.eval(`(async()=>{ const w=(ms)=>new Promise(r=>setTimeout(r,ms)); const out={}; const S=LifeLedgerApp.getState(); window.__origCards=[S.cardStatements,S.cardBills,S.cardGaps,S.cardPaid];
      const before=JSON.stringify([S.expenses,S.liabilities,S.netWorthHistory]); const box=()=>document.getElementById('cardsBody');
      S.cardStatements=[]; S.cardBills=[]; S.cardGaps=[]; S.cardPaid={}; LifeLedgerApp.renderAll(); out.empty=/No card statements are loaded/.test(box().textContent);
      const iso=(n)=>{ const d=new Date(); d.setDate(d.getDate()+n); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
      S.cardStatements=LifeLedgerCards.cleanStatements([{card:'Alpha',date:iso(-10),opening:0,movement:1000,payments:0,closing:1000,txDiff:0},{card:'<img src=x onerror=window.__cx=1>',date:iso(-5),opening:0,movement:10,payments:0,closing:50,txDiff:0}]);
      S.cardBills=LifeLedgerCards.cleanBills([{card:'Alpha',last4:'1111',statementDate:iso(-10),due:iso(3),amount:1000},{card:'Beta',statementDate:iso(-40),due:iso(-2),amount:500}]);
      LifeLedgerApp.renderAll(); await w(200);
      out.text=box().textContent.replace(/\\s+/g,' '); out.xss=window.__cx||0; out.img=!!box().querySelector('img');
      const btn=()=>box().querySelector('[data-act="card-paid"][data-id^="Alpha"]'); btn().click(); await w(300);
      out.paid=/₹500 in 1 unpaid bill/.test(box().textContent) && /Settled \\(1\\)/.test(box().textContent) && btn().textContent==='Undo' && Object.values(S.cardPaid)[0].done===true;
      btn().click(); await w(300); out.undone=/₹1,500 in 2 unpaid bills/.test(box().textContent) && Object.values(S.cardPaid)[0].done===false;
      out.untouched=before===JSON.stringify([S.expenses,S.liabilities,S.netWorthHistory]);
      return JSON.stringify(out); })()`));
    check("cards: says so when nothing is loaded, then shows unpaid bills with the total, the past-due one and the one due soon", cc.empty && /₹1,500 in 2 unpaid bills · 1 past due/.test(cc.text) && /past due by 2 days/.test(cc.text) && /due in 3 days/.test(cc.text), JSON.stringify(cc));
    check("cards: a statement that does not add up is flagged, and markup in a name is plain text", /do not add up to the closing balance \(off by ₹40\)/.test(cc.text) && /Due date not recorded/.test(cc.text) && !cc.xss && !cc.img, JSON.stringify(cc));
    check("cards: Mark paid moves the bill to settled and Undo brings it back", cc.paid && cc.undone, JSON.stringify(cc));
    check("cards: expenses, debts and net worth history are not touched", cc.untouched, JSON.stringify(cc));
    // Card line items: opened from an encrypted Drive file on request, searchable, in memory only
    const cl = JSON.parse(await cdp.eval(`(async()=>{ const w=(ms)=>new Promise(r=>setTimeout(r,ms)); const out={}; const S=LifeLedgerApp.getState(); const box=()=>document.getElementById('cardsBody');
      const D=window.LifeLedgerDrive, A=window.LifeLedgerAuth, keep=[D.isConnected,D.downloadRemoteFileByName,A.openSideFile]; const before=JSON.stringify([S.cardStatements,S.expenses]);
      D.isConnected=()=>true; D.downloadRemoteFileByName=async()=>null; LifeLedgerApp.renderAll(); await w(150);
      out.idle=!!box().querySelector('[data-act="cl-open"]'); box().querySelector('[data-act="cl-open"]').click(); await w(300);
      out.missing=/not in your Drive yet/.test(box().textContent);
      D.downloadRemoteFileByName=async()=>({buffer:new TextEncoder().encode('{"salt":"s","iv":"i","ciphertext":"c"}').buffer});
      A.openSideFile=async()=>({kind:'card-lines',lines:[{card:'Alpha',stmt:'2030-02-10',date:'2030-01-15',text:'ZOMATO ONLINE IND',kind:'Purchase',category:'Food',amount:100},{card:'Alpha',stmt:'2030-02-10',date:'2030-01-20',text:'<img src=x onerror=window.__cl=1>',kind:'Purchase',category:'Other',amount:50},{card:'Alpha',stmt:'2030-02-10',date:'2030-01-25',text:'PAYMENT RECEIVED',kind:'Payment',category:'Payment',amount:-150}]});
      box().querySelector('[data-act="cl-open"]').click(); await w(300);
      out.shown=/3 lines/.test(box().textContent) && /Spend by category/.test(box().textContent); out.xss=window.__cl||0; out.img=!!box().querySelector('#clResults img');
      const q=document.getElementById('clQ'); q.value='zomato'; q.dispatchEvent(new Event('input',{bubbles:true})); await w(150);
      out.search=/1 line ·/.test(document.getElementById('clResults').textContent) && !/PAYMENT RECEIVED/i.test(document.getElementById('clResults').textContent);
      out.untouched=before===JSON.stringify([S.cardStatements,S.expenses]) && !JSON.stringify(S).includes('ZOMATO');
      [D.isConnected,D.downloadRemoteFileByName,A.openSideFile]=keep; return JSON.stringify(out); })()`));
    check("card lines: a button first; a missing Drive file is said plainly", cl.idle && cl.missing, JSON.stringify(cl));
    check("card lines: after opening, lines are shown, markup is plain text, and typing narrows them", cl.shown && !cl.xss && !cl.img && cl.search, JSON.stringify(cl));
    check("card lines: stay in the page only, never saved into the app's data", cl.untouched, JSON.stringify(cl));
    // Bank accounts: its own page, opened on request from an encrypted Drive file, searchable, in memory only
    await view("bank"); await sleep(300);
    const bka = JSON.parse(await cdp.eval(`(async()=>{ const w=(ms)=>new Promise(r=>setTimeout(r,ms)); const out={}; const S=LifeLedgerApp.getState(); const box=()=>document.getElementById('bankBody');
      const D=window.LifeLedgerDrive, A=window.LifeLedgerAuth, keep=[D.isConnected,D.downloadRemoteFileByName,A.openSideFile]; const before=JSON.stringify([S.expenses,S.liabilities,S.netWorthHistory]);
      D.isConnected=()=>true; D.downloadRemoteFileByName=async()=>null; LifeLedgerApp.renderAll(); await w(150);
      out.idle=!!box().querySelector('[data-act="bk-open"]'); box().querySelector('[data-act="bk-open"]').click(); await w(300);
      out.missing=/not in your Drive yet/.test(box().textContent);
      D.downloadRemoteFileByName=async()=>({buffer:new TextEncoder().encode('{"salt":"s","iv":"i","ciphertext":"c"}').buffer});
      A.openSideFile=async()=>({kind:'bank-lines',accounts:[{id:'a1',bank:'Bank A',label:'Bank A Savings',opening:1000,closing:850,lines:[{d:'2030-01-05',t:'UPI/ZOMATO ONLINE',a:-100,b:900},{d:'2030-01-06',t:'<img src=x onerror=window.__bk=1>',a:-50,b:850}]},{id:'a2',bank:'Bank B',label:'Bank B Salary',opening:0,closing:5000,lines:[{d:'2030-01-07',t:'NEFT ACME SALARY',a:5000,b:5000}]}]});
      box().querySelector('[data-act="bk-open"]').click(); await w(300);
      out.shown=/3 lines/.test(box().textContent) && /every line adds up to the balance/.test(box().textContent) && /By category/.test(box().textContent); out.xss=window.__bk||0; out.img=!!box().querySelector('img');
      const q=document.getElementById('bkQ'); q.value='zomato'; q.dispatchEvent(new Event('input',{bubbles:true})); await w(150);
      out.search=/1 line ·/.test(document.getElementById('bkResults').textContent) && !/SALARY/.test(document.getElementById('bkResults').textContent);
      q.value=''; q.dispatchEvent(new Event('input',{bubbles:true})); const dir=document.getElementById('bkDir'); dir.value='in'; dir.dispatchEvent(new Event('change',{bubbles:true})); await w(150);
      out.dir=/1 line ·/.test(document.getElementById('bkResults').textContent) && /Salary/.test(document.getElementById('bkResults').textContent);
      out.untouched=before===JSON.stringify([S.expenses,S.liabilities,S.netWorthHistory]) && !JSON.stringify(S).includes('ACME');
      [D.isConnected,D.downloadRemoteFileByName,A.openSideFile]=keep; return JSON.stringify(out); })()`));
    check("bank accounts: a button first; a missing Drive file is said plainly", bka.idle && bka.missing, JSON.stringify(bka));
    check("bank accounts: after opening, each account says it adds up, markup is plain text, and typing and the direction filter narrow the lines", bka.shown && !bka.xss && !bka.img && bka.search && bka.dir, JSON.stringify(bka));
    check("bank accounts: stay in the page only, never saved into the app's data", bka.untouched, JSON.stringify(bka));
    // The real round trip: files sealed by the Mac loaders must open in the app with the vault's own key (nothing faked but Drive)
    const salt = await cdp.eval(`(()=>{ for (let i=0;i<localStorage.length;i++){ try { const v=JSON.parse(localStorage.getItem(localStorage.key(i))); if (v && typeof v.salt==='string' && v.salt.length>10) return v.salt; } catch (e) {} } return null; })()`);
    const made = { made: "2030-01-08T00:00:00Z", accounts: [{ id: "a1", bank: "Bank A", label: "Bank A Savings", opening: 1000, closing: 900, lines: [{ d: "2030-01-05", t: "SEALED BANK LINE", a: -100, b: 900 }] }] };
    const sealedBank = salt && await require("../../mcp/bank-load.js").seal(made, PW, salt);
    const sealedCard = salt && await require("../../mcp/card-lines-load.js").seal([{ card: "Alpha", stmt: "2030-02-10", date: "2030-01-15", text: "SEALED CARD LINE", kind: "Purchase", category: "Food", amount: 100 }], PW, salt);
    const rt = JSON.parse(await cdp.eval(`(async()=>{ const w=(ms)=>new Promise(r=>setTimeout(r,ms)); const D=window.LifeLedgerDrive, keep=[D.isConnected,D.downloadRemoteFileByName]; const files={'bank-lines.enc.json':${JSON.stringify(sealedBank || null)},'card-lines.enc.json':${JSON.stringify(sealedCard || null)}};
      D.isConnected=()=>true; D.downloadRemoteFileByName=async(n)=>({buffer:new TextEncoder().encode(JSON.stringify(files[n])).buffer}); const out={};
      const open=async(view,box,act)=>{ LifeLedgerNav.goToView(view); await w(300); const b=document.getElementById(box); const btn=b.querySelector('[data-act="'+act+'"]'); if(btn){ out[act]=btn.textContent; btn.click(); await w(1500); } return b.textContent; };
      bankUi.status='idle'; cardLinesUi.status='idle'; bankUi.ui={q:'',account:'',category:'',direction:''}; cardLinesUi.ui={q:'',card:'',category:''}; LifeLedgerApp.renderAll(); await w(200);
      const bt=await open('bank','bankBody','bk-open'); out.bank=/SEALED BANK LINE/.test(bt);  out.card=/SEALED CARD LINE/.test(await open('cards','cardsBody','cl-open'));
      [D.isConnected,D.downloadRemoteFileByName]=keep; return JSON.stringify(out); })()`));
    check("bank and card files sealed by the Mac loaders open in the app with the vault's own key", rt.bank && rt.card, JSON.stringify(rt));
    check("bank accounts: the button reads 'Show my statements'", rt["bk-open"] === "Show my statements", rt["bk-open"]);
    await view("bank"); await sleep(200);
    for (const w of [360, 390, 768, 1280]) {
      await viewport(w, 900); await sleep(300);
      const fit = await cdp.eval(`(()=>{ const long='AVeryLongUnbrokenNarrationThatKeepsGoingAndGoingForeverEverAndEver'; bankUi.accounts=LifeLedgerBank.cleanAccounts([{id:'a1',bank:'B',label:long,opening:0,closing:99999999.99,lines:[{d:'2030-01-05',t:long+long,a:99999999.99,b:99999999.99}]}]); bankUi.lines=LifeLedgerBank.allLines(bankUi.accounts); bankUi.status='ready'; bankUi.ui={q:'',account:'',category:'',direction:''}; document.getElementById('bankBody').innerHTML=LifeLedgerBankViews.panel(bankUi);
        const p=document.getElementById('bankBody'); const bad=[]; if (p.scrollWidth-p.clientWidth>1) bad.push('panel '+(p.scrollWidth-p.clientWidth)); p.querySelectorAll('b,select,input,li,h4').forEach(e=>{ const r=e.getBoundingClientRect(); if (r.width>0&&(r.right>innerWidth+1||r.left<-1)) bad.push(e.tagName+' off screen'); }); return JSON.stringify({page:document.documentElement.scrollWidth-document.documentElement.clientWidth, bad:bad.slice(0,4)}); })()`);
      const fj = JSON.parse(fit); check(`bank accounts at ${w}px: fits, nothing off screen, no sideways scroll`, fj.bad.length === 0 && fj.page <= 1, fit);
    }
    await view("cards"); await sleep(200);
    for (const w of [360, 390, 1280]) {
      await viewport(w, 900); await sleep(300);
      const fit = await cdp.eval(`(()=>{ const long='AVeryLongUnbrokenNarrationThatKeepsGoingAndGoingForeverEverAndEver'; cardLinesUi.lines=LifeLedgerCardLines.cleanLines([{card:long,stmt:'2030-02-10',date:'2030-01-15',text:long+long,kind:'Purchase',category:long,amount:99999999.99}]); cardLinesUi.status='ready'; cardLinesUi.ui={q:'',card:'',category:''}; document.getElementById('cardLinesBox').innerHTML=LifeLedgerCardLinesViews.panel(cardLinesUi);
        const p=document.getElementById('cardLinesBox'); const bad=[]; if (p.scrollWidth-p.clientWidth>1) bad.push('panel '+(p.scrollWidth-p.clientWidth)); p.querySelectorAll('b,select,input,li,h4').forEach(e=>{ const r=e.getBoundingClientRect(); if (r.width>0&&(r.right>innerWidth+1||r.left<-1)) bad.push(e.tagName+' off screen'); }); return JSON.stringify({page:document.documentElement.scrollWidth-document.documentElement.clientWidth, bad:bad.slice(0,4)}); })()`);
      const fj = JSON.parse(fit); check(`card line items at ${w}px: fits, nothing off screen, no sideways scroll`, fj.bad.length === 0 && fj.page <= 1, fit);
    }
    await cdp.eval(`(()=>{ bankUi.status='idle'; bankUi.accounts=[]; bankUi.lines=[]; cardLinesUi.status='idle'; cardLinesUi.lines=[]; LifeLedgerApp.renderAll(); return 0; })()`);
    await viewport(1280, 900); await sleep(300);
    await view("cards"); await sleep(200);
    for (const w of [360, 390, 768, 1024, 1280, 1600]) {
      await viewport(w, 900); await sleep(300);
      const fit = await cdp.eval(`(()=>{ const S=LifeLedgerApp.getState(); S.cardStatements=LifeLedgerCards.cleanStatements([{card:'AVeryLongUnbrokenCardNameThatKeepsGoingAndGoingForeverEver',date:'2026-01-01',opening:0,movement:1,payments:0,closing:99999999,txDiff:0}]); S.cardBills=LifeLedgerCards.cleanBills([{card:'AVeryLongUnbrokenCardNameThatKeepsGoingAndGoingForeverEver',last4:'1111',statementDate:'2026-01-01',due:'2026-01-20',amount:99999999,min:99999}]); S.cardGaps=[{card:'G',cycle:'AnUnbrokenCycleNameThatKeepsGoingAndGoingAndGoingForever',note:'n '.repeat(60)}]; LifeLedgerApp.renderAll(); document.querySelectorAll('#cardsBody details').forEach(d=>d.open=true);
        const bad=[]; const p=document.getElementById('cardsBody'); if (p.scrollWidth-p.clientWidth>1) bad.push('panel '+(p.scrollWidth-p.clientWidth)); p.querySelectorAll('b,button,li,summary,h4').forEach(e=>{ const r=e.getBoundingClientRect(); if (r.width>0&&(r.right>innerWidth+1||r.left<-1)) bad.push((e.dataset.act||e.tagName)+' off screen'); }); const small=Math.min(...[...p.querySelectorAll('b,p,summary,li,small,button')].map(e=>parseFloat(getComputedStyle(e).fontSize))); if (small<12) bad.push('font '+small);
        return JSON.stringify({w:innerWidth, page:document.documentElement.scrollWidth-document.documentElement.clientWidth, bad:bad.slice(0,4)}); })()`);
      const fj = JSON.parse(fit); check(`cards at ${w}px: fits, text at least 12px, nothing off screen, no sideways scroll`, fj.bad.length === 0 && fj.page <= 1, fit);
    }
    await viewport(390, 844); await sleep(300);
    const cm = JSON.parse(await cdp.eval(`(async()=>{ const w=(ms)=>new Promise(r=>setTimeout(r,ms)); const out={}; LifeLedgerNav.goToView('dashboard'); await w(300); const item=[...document.querySelectorAll('#moreSheet .more-item')].find(b=>/Credit cards/.test(b.textContent)); out.has=!!item; if(item){ item.click(); await w(500); out.went=!document.getElementById('cards').hidden; } return JSON.stringify(out); })()`));
    check("cards: on a phone the page is reachable from the More sheet", cm.has && cm.went, JSON.stringify(cm));
    await cdp.eval(`(()=>{ const S=LifeLedgerApp.getState(), o=window.__origCards||[[],[],[],{}]; S.cardStatements=o[0]; S.cardBills=o[1]; S.cardGaps=o[2]; S.cardPaid=o[3]; LifeLedgerApp.renderAll(); return 0; })()`);
    await viewport(1280, 900); await sleep(300);
    // Documents page: folders like Drive, search, the collect list
    console.log("\nDocuments");
    await viewport(1280, 900); await sleep(300); await view("documents"); await sleep(300);
    const dc = JSON.parse(await cdp.eval(`(async()=>{ const w=(ms)=>new Promise(r=>setTimeout(r,ms)); const out={}; const S=LifeLedgerApp.getState(); window.__origDocs=[S.documents,S.docCollectItems,S.docCollect];
      const D=LifeLedgerDocs; const ID='1AAAAexampleFileIdExampleFileId00'; const url=(i)=>'https://drive.google.com/file/d/'+ID.slice(0,29)+String(i).padStart(4,'0')+'/view';
      const mons=['Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar']; const rows=[]; let n=0;
      mons.forEach((m,i)=>rows.push({name:m+'-'+(i<9?2019:2020)+'_AlphaWorks.pdf',type:'Salary slip / payroll',person:'Prafful',fy:'FY2019-20',status:'Readable',url:url(n++),path:'02_Tax-Documents/02_Salary-and-Form16/Payslips/AlphaWorks/FY2019-20/'+m+'-'+(i<9?2019:2020)+'_AlphaWorks.pdf'}));
      ['Dec-2020','Jan-2021'].forEach(m=>rows.push({name:m+'_BetaSoft.pdf',type:'Salary slip / payroll',person:'Prafful',status:'Readable',url:url(n++),path:'02_Tax-Documents/02_Salary-and-Form16/Payslips/BetaSoft/FY2020-21/'+m+'_BetaSoft.pdf'}));
      rows.push({name:'2030-02-11_Jeweller_diamond_ring_invoice.jpg',type:'Gold & jewellery',person:'Archana',fy:'FY2026-27',status:'Readable',about:'Diamond ring, Jeweller',url:url(n++),path:'10_Gold-and-Jewellery/Diamond-Ring_Archana_Jeweller/2030-02-11_Jeweller_diamond_ring_invoice.jpg'});
      for(let i=0;i<70;i++) rows.push({name:'Bill_'+String(i).padStart(3,'0')+'.jpeg',type:'Medical',person:i%3===0?'Archana':'Prafful',status:'Readable',url:url(n++),path:'11_Medical/Bills/Bill_'+String(i).padStart(3,'0')+'.jpeg'});
      rows.push({name:'<img src=x onerror=window.__xss=1>.pdf',type:'Other',person:'Prafful',status:'Readable',path:'99_Odd/<b onmouseover=window.__xss=1>x/<img src=x onerror=window.__xss=1>.pdf',url:'javascript:window.__xss=1'});
      rows.push({name:'hidden.docx',type:'Other',status:'Ignore (set aside)',path:'important-but-ignore-for-rearragent/hidden.docx',url:url(n++)});
      S.documents=D.clean(rows); S.docCollectItems=[{area:'Insurance',doc:'Archana term policy',status:'COLLECT',helpsApp:true,where:'Insurer'},{area:'Tax',doc:'Form 26AS',status:'HAVE'}]; S.docCollect={};
      LifeLedgerApp.renderAll(); await w(300); const box=document.getElementById('docsBody'); const click=async(sel)=>{ const e=box.querySelector(sel); if(!e) return false; e.click(); await w(150); return true; }; const names=()=>[...box.querySelectorAll('.dc-row b')].map(e=>e.textContent);
      out.view=!document.getElementById('documents').hidden; out.head=box.querySelector('.dc-head').textContent; out.expTotal=D.facets(S.documents).total;
      // the top: folders, no set-aside folder, counts equal the logic
      const top=[...box.querySelectorAll('.dc-folder')].map(e=>e.querySelector('.dc-fname').textContent+'|'+e.querySelector('small').textContent); out.top=top; out.expTop=D.browse(S.documents,[]).folders.map(f=>f.label+'|'+f.count+(f.count===1?' file':' files'));
      out.noAside=!box.textContent.includes('ignore for rearragent')&&!box.textContent.includes('hidden.docx');
      // drill down to AlphaWorks: breadcrumb, then the payslips in month order
      await click('.dc-folder[data-path="02_Tax-Documents"]'); await click('.dc-folder[data-path="02_Tax-Documents/02_Salary-and-Form16"]'); await click('.dc-folder[data-path="02_Tax-Documents/02_Salary-and-Form16/Payslips"]'); await click('.dc-folder[data-path="02_Tax-Documents/02_Salary-and-Form16/Payslips/AlphaWorks"]');
      out.crumbs=box.querySelector('.dc-crumbs').textContent.replace(/\\s+/g,' ').trim(); await click('.dc-folder[data-path="02_Tax-Documents/02_Salary-and-Form16/Payslips/AlphaWorks/FY2019-20"]');
      out.slips=names(); out.expSlips=D.browse(S.documents,['02_Tax-Documents','02_Salary-and-Form16','Payslips','AlphaWorks','FY2019-20']).files.map(f=>f.name); out.slipsFirstLast=out.slips[0]+' → '+out.slips[out.slips.length-1];
      out.open=[...box.querySelectorAll('.dc-open')].length===12&&[...box.querySelectorAll('.dc-open')].every(a=>a.target==='_blank'&&/noopener/.test(a.rel)&&/^https:\\/\\/drive\\.google\\.com\\/file\\/d\\//.test(a.href));
      // climb back with the breadcrumb
      await click('.dc-crumb[data-path="02_Tax-Documents/02_Salary-and-Form16/Payslips"]'); out.up=[...box.querySelectorAll('.dc-fname')].map(e=>e.textContent).join(','); out.upCrumb=box.querySelector('.dc-crumbs b').textContent;
      // show all files inside, jump to a file's folder from there
      await click('[data-act="docs-flat"]'); out.flatRows=box.querySelectorAll('.dc-row').length; out.flatExp=D.search(S.documents,'',{under:['02_Tax-Documents','02_Salary-and-Form16','Payslips']}).length; out.flatBack=/Back to folders/.test(box.textContent);
      await click('.dc-row .dc-where[data-path$="BetaSoft/FY2020-21"]'); out.jumped=box.querySelector('.dc-crumbs').textContent.replace(/\\s+/g,' ').trim(); out.jumpedRows=box.querySelectorAll('.dc-row').length;
      await click('.dc-crumb[data-path=""]');
      // markup in names and folders is shown as text; the non-Drive link is not a link
      await click('.dc-folder[data-path="99_Odd"]'); out.xssCrumb=!box.querySelector('.dc-crumbs img')&&!box.querySelector('img'); await click('.dc-folder[data-path="99_Odd/<b onmouseover=window.__xss=1>x"]'); const r=box.querySelector('.dc-row'); out.xssText=!!r&&r.textContent.includes('<img src=x onerror=window.__xss=1>'); out.xssNoLink=!!r&&!r.querySelector('a')&&/not linked to Drive yet/.test(r.textContent); out.xss=window.__xss||0; await click('.dc-crumb[data-path=""]');
      // long folder: 60 then more
      await click('.dc-folder[data-path="11_Medical"]'); await click('.dc-folder[data-path="11_Medical/Bills"]'); out.bills=box.querySelectorAll('.dc-row').length; await click('[data-act="docs-more"]'); out.bills2=box.querySelectorAll('.dc-row').length; await click('.dc-crumb[data-path=""]');
      // search: typing finds the paper, keeps the cursor, shows its folder; none → message; clear
      const q=box.querySelector('[data-field="q"]'); q.focus(); q.value='jeweller ring'; q.dispatchEvent(new Event('input',{bubbles:true})); await w(200);
      out.searchRows=box.querySelectorAll('.dc-row').length; out.searchName=(box.querySelector('.dc-row b')||{}).textContent; out.focusKept=document.activeElement&&document.activeElement.matches('[data-field="q"]'); out.qKept=box.querySelector('[data-field="q"]').value; out.noFolders=!box.querySelector('.dc-folders'); out.where=(box.querySelector('.dc-where[data-path]')||{}).textContent;
      { const e=box.querySelector('[data-field="q"]'); e.value='zzzz'; e.dispatchEvent(new Event('input',{bubbles:true})); await w(150); out.none=/No paper matches/.test(box.textContent); }
      await click('[data-act="docs-clear"]'); out.cleared=!!box.querySelector('.dc-folders')&&box.querySelector('[data-field="q"]').value==='';
      // filters: a kind and a person
      const ty=box.querySelector('[data-field="type"]'); ty.value='Medical'; ty.dispatchEvent(new Event('change',{bubbles:true})); await w(150); out.medical=/(\\d+) match/.exec(box.textContent)[1]; out.medicalExp=D.search(S.documents,'',{type:'Medical'}).length; out.filtersOpen=!!box.querySelector('.dc-filters[open]');
      const per=box.querySelector('[data-field="person"]'); per.value='Archana'; per.dispatchEvent(new Event('change',{bubbles:true})); await w(150); out.both=/(\\d+) match/.exec(box.textContent)[1]; out.bothExp=D.search(S.documents,'',{type:'Medical',person:'Archana'}).length;
      await click('[data-act="docs-clear"]');
      // collect tab
      await click('[data-act="docs-tab"][data-v="collect"]'); out.collectTab=!box.querySelector('.dc-folders')&&!!box.querySelector('.dc-collect'); const open0=/(\\d+) still to collect/.exec(box.textContent)[1]; const key=D.collectKey({area:'Insurance',doc:'Archana term policy'});
      const cb=box.querySelector('[data-act="docs-done"][data-key="'+key+'"]'); cb.checked=true; cb.dispatchEvent(new Event('change',{bubbles:true})); await w(200);
      out.open0=open0; out.open1=/(\\d+) still to collect/.exec(box.textContent)[1]; out.saved=(S.docCollect[key]||{}).done===true; out.tabLabel=box.querySelector('[data-act="docs-tab"][data-v="collect"]').textContent.trim();
      const nt=box.querySelector('[data-act="docs-note"][data-key="'+key+'"]'); nt.value='asked the agent'; nt.dispatchEvent(new Event('input',{bubbles:true})); await w(100); out.noteSaved=(S.docCollect[key]||{}).note==='asked the agent'&&(S.docCollect[key]||{}).done===true; out.noteShown=box.querySelector('[data-act="docs-note"][data-key="'+key+'"]').value;
      out.haveLocked=box.querySelector('[data-act="docs-done"][data-key="'+D.collectKey({area:'Tax',doc:'Form 26AS'})+'"]').disabled;
      await click('[data-act="docs-tab"][data-v="folders"]'); out.backToFolders=!!box.querySelector('.dc-folders');
      return JSON.stringify(out); })()`));
    check("documents: the top lists the folders with their file counts (as the logic works them out), and a set-aside folder is not listed", dc.view && Number(dc.head.match(/([\d,]+) paper/)[1].replace(/,/g,"")) === dc.expTotal && JSON.stringify(dc.top) === JSON.stringify(dc.expTop) && dc.noAside, JSON.stringify(dc));
    check("documents: opening folder after folder reaches AlphaWorks's payslips, shown in month order, each with an Open-in-Drive link", /All papers.*Tax.*Salary and Form16.*Payslips.*AlphaWorks/.test(dc.crumbs) && JSON.stringify(dc.slips) === JSON.stringify(dc.expSlips) && dc.slips.length === 12 && /^Apr-2019/.test(dc.slips[0]) && /^Mar-2020/.test(dc.slips[11]) && dc.open, JSON.stringify(dc));
    check("documents: the path at the top takes you back up a step, and 'show all files inside' lists every file below with its folder, which you can jump to", dc.up === "AlphaWorks,BetaSoft" && dc.upCrumb === "Payslips" && dc.flatRows === dc.flatExp && dc.flatExp === 14 && dc.flatBack && /Payslips.*BetaSoft.*FY2020-21/.test(dc.jumped) && dc.jumpedRows === 2, JSON.stringify(dc));
    check("documents: markup in a file or folder name shows as plain text, nothing runs, and a link that is not Drive is not drawn", dc.xssCrumb && dc.xssText && dc.xssNoLink && dc.xss === 0, JSON.stringify(dc));
    check("documents: a long folder shows 60 files and Show more adds the rest", dc.bills === 60 && dc.bills2 === 70, JSON.stringify(dc));
    check("documents: typing finds the paper with its folder, keeps the cursor and the words, says so when nothing matches, and Clear brings the folders back", dc.searchRows === 1 && /Jeweller/.test(dc.searchName) && dc.focusKept && dc.qKept === "jeweller ring" && dc.noFolders && /Gold and Jewellery/.test(dc.where) && dc.none && dc.cleared, JSON.stringify(dc));
    check("documents: a kind and a person filter show exactly what the logic finds", Number(dc.medical) === dc.medicalExp && dc.medicalExp === 70 && Number(dc.both) === dc.bothExp && dc.bothExp > 0 && dc.bothExp < 70 && dc.filtersOpen, JSON.stringify(dc));
    check("documents: the To collect tab: a tick is saved and lowers the open count by one (also in the tab name); the note is kept; an item already had cannot be un-ticked", dc.collectTab && Number(dc.open1) === Number(dc.open0) - 1 && dc.saved && /To collect/.test(dc.tabLabel) && dc.noteSaved && dc.noteShown === "asked the agent" && dc.haveLocked && dc.backToFolders, JSON.stringify(dc));
    for (const w of [360, 390, 768, 1024, 1280, 1600]) {
      await viewport(w, 900); await sleep(300);
      const fit = await cdp.eval(`(()=>{ const S=LifeLedgerApp.getState(); S.documents=LifeLedgerDocs.clean([{name:'AVeryLongUnbrokenFileNameThatKeepsGoingAndGoingAndGoingAndGoingForever_FY2025-26_Form16_Part-A_Final_Final.pdf',type:'Bank / FD / card statement',person:'Archana',fy:'FY2025-26',kind:'pdf',sizeKb:2048,status:'LOCKED',about:'A long note about what is inside the paper '.repeat(6),url:'https://drive.google.com/file/d/1AAAAexampleFileIdExampleFileId00/view',path:'01_A-Very-Long-Unbroken-Folder-Name-That-Keeps-Going-And-Going-Forever/AnotherVeryLongFolderNameWithoutAnySpacesAtAllToTestWrapping/AVeryLongUnbrokenFileName.pdf'},{name:'b.pdf',type:'Gold & jewellery',path:'10_Gold/b.pdf'}]);
        const bad=[]; const p=document.getElementById('docsBody'); const check1=(label)=>{ LifeLedgerApp.renderAll(); if (p.scrollWidth-p.clientWidth>1) bad.push(label+' panel '+(p.scrollWidth-p.clientWidth)); p.querySelectorAll('b,button,a,input,select,li,summary').forEach(e=>{ const r=e.getBoundingClientRect(); if (r.width>0&&(r.right>innerWidth+1||r.left<-1)) bad.push(label+' '+(e.dataset.act||e.tagName)+' off screen'); }); const small=Math.min(...[...p.querySelectorAll('b,span,p,summary,li,small,a,button')].map(e=>parseFloat(getComputedStyle(e).fontSize))); if (small<12) bad.push(label+' font '+small); };
        check1('top'); p.querySelector('.dc-folder[data-path="01_A-Very-Long-Unbroken-Folder-Name-That-Keeps-Going-And-Going-Forever"]').click(); p.querySelector('.dc-folder[data-path$="AnotherVeryLongFolderNameWithoutAnySpacesAtAllToTestWrapping"]').click(); check1('deep'); p.querySelector('[data-act="docs-tab"][data-v="collect"]').click(); check1('collect'); p.querySelector('[data-act="docs-tab"][data-v="folders"]').click(); p.querySelector('.dc-crumb[data-path=""]').click();
        return JSON.stringify({w:innerWidth, page:document.documentElement.scrollWidth-document.documentElement.clientWidth, bad:bad.slice(0,4)}); })()`);
      const fj = JSON.parse(fit); check(`documents at ${w}px: folders, a deep folder and the collect tab fit, text at least 12px, nothing off screen, no sideways scroll`, fj.bad.length === 0 && fj.page <= 1, fit);
    }
    await viewport(390, 844); await sleep(300);
    const mm = JSON.parse(await cdp.eval(`(async()=>{ const w=(ms)=>new Promise(r=>setTimeout(r,ms)); const out={}; LifeLedgerNav.goToView('dashboard'); await w(300); const item=[...document.querySelectorAll('#moreSheet .more-item')].find(b=>/Documents/.test(b.textContent)); out.has=!!item; if(item){ item.click(); await w(500); out.went=!document.getElementById('documents').hidden; } return JSON.stringify(out); })()`));
    check("documents: on a phone the page is reachable from the More sheet", mm.has && mm.went, JSON.stringify(mm));
    await cdp.eval(`(()=>{ const S=LifeLedgerApp.getState(), o=window.__origDocs||[[],[],{}]; S.documents=o[0]; S.docCollectItems=o[1]; S.docCollect=o[2]; LifeLedgerApp.renderAll(); return 0; })()`);
    await viewport(1280, 900); await sleep(300);
    // the page title is never squeezed into a column by the top-bar buttons
    for (const w of [681, 700, 768, 820, 900, 1024]) {
      await viewport(w, 900); await sleep(300);
      const tt = JSON.parse(await cdp.eval(`(()=>{ const h=document.getElementById('todayTitle').getBoundingClientRect(); return JSON.stringify({w:innerWidth, tw:Math.round(h.width), th:Math.round(h.height), page:document.documentElement.scrollWidth-document.documentElement.clientWidth}); })()`));
      check(`top bar at ${w}px: the page title stays on one line and nothing scrolls sideways`, tt.th < 50 && tt.tw > 150 && tt.page <= 1, JSON.stringify(tt));
    }
    await viewport(1280, 900); await sleep(300);
    // Job switch (Career tab)
    console.log("\nJob switch");
    await viewport(1280, 900); await sleep(300); await view("career"); await sleep(300);
    const js = JSON.parse(await cdp.eval(`(async()=>{ const w=(ms)=>new Promise(r=>setTimeout(r,ms)); const out={}; const S=LifeLedgerApp.getState(); window.__origJob=S.jobSwitch; S.jobSwitch=[];
      document.querySelector('[data-career-tab="jobswitch"]').click(); await w(300); const box=document.getElementById('jobSwitchBox'); out.shown=!document.getElementById('career-jobswitch').hidden; out.emptyText=/enter: resignation date/.test(box.innerText);
      const set=(n,v)=>{ box.querySelector('[data-field="'+n+'"]').value=v; };
      // a bad notice is refused and nothing is saved
      set('resignedOn','2026-10-05'); set('noticeDays','400'); box.querySelector('[data-act="js-save"]').click(); await w(300); out.errShown=!box.querySelector('.up-error').hidden; out.savedBad=(S.jobSwitch||[]).length; out.keptTyped=box.querySelector('[data-field="resignedOn"]').value==='2026-10-05'&&box.querySelector('[data-field="noticeDays"]').value==='400';
      set('noticeDays','90'); set('joinedOn','2024-03-01'); set('leaveDays','20'); set('leavePerDay','3000'); set('cgross','3000000'); set('cemployeePf','100000'); set('cptax','2400');
      box.querySelector('[data-act="js-add"]').click(); await w(400);
      const set2=(n,v)=>{ box.querySelector('[data-field="'+n+'"]').value=v; }; set2('o0name','Offer <b>A</b>'); set2('o0joinOn','2027-01-12'); set2('o0gross','3600000'); set2('o0employeePf','100000'); set2('o0ptax','2400');
      box.querySelector('[data-act="js-save"]').click(); await w(500);
      const rec=(S.jobSwitch||[])[0]; out.saved=!!rec&&rec.noticeDays===90&&rec.offers.length===1&&rec.offers[0].name==='Offer <b>A</b>';
      const T=LifeLedgerTax.engine.computeTax; const tax=(g)=>T({fy:'2026-27',regime:'new',grossSalary:g,employerNps:0,basic:0,professionalTax:2400}).totalTax;
      out.expCur=Math.round((3000000-100000-tax(3000000)-2400)/12); out.expOff=Math.round((3600000-100000-tax(3600000)-2400)/12);
      const txt=box.innerText; const nums=(re)=>{ const m=re.exec(txt); return m?Number(m[1].replace(/[^0-9]/g,'')):null; };
      out.cur=nums(/Current job\\s*\\n?\\s*₹([\\d,]+) a month/); out.off=nums(/Offer <b>A<\\/b>\\s*\\n?\\s*₹([\\d,]+) a month/);
      out.lastDay=/3 Jan 2027/.test(txt); out.gap=/8 days between the last day and joining/.test(txt); out.noGratuity=/None is due on leaving on this date/.test(txt); out.leave=/₹60,000/.test(txt);
      out.escaped=!box.querySelector('b b')&&txt.includes('Offer <b>A</b>'); out.nan=/NaN|undefined|Infinity/.test(txt);
      // a tick is kept
      const tick=box.querySelector('[data-act="js-tick"][data-key="docs"]'); tick.click(); await w(500); out.tickSaved=(S.jobSwitch[0].done||{}).docs===true&&box.querySelector('[data-act="js-tick"][data-key="docs"]').checked;
      // an overlap is named; remove clears the offer
      box.querySelector('[data-field="o0joinOn"]').value='2026-12-20'; box.querySelector('[data-act="js-save"]').click(); await w(400); out.overlap=/Joins 15 days before the notice ends/.test(box.innerText);
      box.querySelector('[data-act="js-remove"]').click(); await w(400); out.removed=S.jobSwitch[0].offers.length===0; out.tail=txt.slice(txt.indexOf('What it comes')).slice(0,350);
      return JSON.stringify(out); })()`));
    check("job switch: a bad notice is refused with a message, nothing is saved and what was typed is kept", js.shown && js.emptyText && js.errShown && js.savedBad === 0 && js.keptTyped, JSON.stringify(js));
    check("job switch: last day is resignation + notice, no gratuity short of 5 years, leave pay is days × the typed figure", js.saved && js.lastDay && js.noGratuity && js.leave, JSON.stringify(js));
    check("job switch: take-home of the current job and of the offer equals the tax engine's figure, and the gap to the new job is named", js.cur === js.expCur && js.off === js.expOff && js.gap && !js.nan, JSON.stringify(js));
    check("job switch: typed text is escaped, a ticked step is kept, an overlap is flagged, removing an offer works", js.escaped && js.tickSaved && js.overlap && js.removed, JSON.stringify(js));
    const hc = JSON.parse(await cdp.eval(`(async()=>{ const w=(ms)=>new Promise(r=>setTimeout(r,ms)); const out={}; const S=LifeLedgerApp.getState(); const savedIns=S.insurance;
      S.insurance=[...savedIns.filter(p=>p.type!=='Health'),{id:'ins-grp',type:'Health',person:'Both',employer:'Yes',cover:1200000,premium:0,frequency:'Yearly',nextDue:'',insurer:'X',policyName:'Group floater',note:''}];
      S.jobSwitch=[{id:'jobswitch-1',resignedOn:'2026-10-05',noticeDays:90,joinedOn:'2024-03-01',current:{},offers:[{id:'o1',name:'UST',joinOn:'2027-01-12',gross:3600000}]}]; LifeLedgerApp.renderAll(); await w(300);
      const box=document.getElementById('jobSwitchBox'); const set=(n,v)=>{ box.querySelector('[data-field="'+n+'"]').value=v; };
      out.notYet=/Health cover after the job/.test(box.innerText)&&/start of cover: not entered/.test(box.innerText);
      set('o0healthStarts','after'); set('o0healthAfterDays','30'); set('o0healthCover','500000'); set('o0healthSpouse','yes'); set('o0healthParents','no');
      box.querySelector('[data-act="js-save"]').click(); await w(500);
      const o=S.jobSwitch[0].offers[0]; out.saved=o.healthStarts==='after'&&o.healthAfterDays===30&&o.healthCover===500000&&o.healthSpouse==='yes'&&o.healthParents==='no';
      const txt=box.innerText; out.gap=/38 days with no cover/.test(txt); out.less=/7,00,000 less than the group policy/.test(txt); out.parents=/no cover after the last day/.test(txt);
      out.kept=box.querySelector('[data-field="o0healthStarts"]').value==='after'&&box.querySelector('[data-field="o0healthParents"]').value==='no';
      out.steps=/Ask the employer's HR in writing/.test(txt)&&/declare every existing condition/.test(txt);
      S.insurance=savedIns; S.jobSwitch=[]; LifeLedgerApp.renderAll(); await w(200); out.hiddenWithoutGroup=!/Health cover after the job/.test(box.innerText);
      return JSON.stringify(out); })()`));
    check("job switch cover: with a group health policy the section appears; an unanswered offer says 'not entered' instead of guessing", hc.notYet, JSON.stringify(hc));
    check("job switch cover: the five health answers are saved and shown again; the gap days, the cover difference and the parents warning are worked out", hc.saved && hc.kept && hc.gap && hc.less && hc.parents && hc.steps, JSON.stringify(hc));
    check("job switch cover: without a group policy the section is not shown", hc.hiddenWithoutGroup, JSON.stringify(hc));
    for (const w of [390, 768, 1024, 1280, 1600]) {
      await viewport(w, 900); await sleep(400);
      await cdp.eval(`(()=>{ const S=LifeLedgerApp.getState(); S.jobSwitch=[{id:'jobswitch-1',resignedOn:'2026-10-05',noticeDays:90,joinedOn:'2024-03-01',leaveDays:20,leavePerDay:3000,current:{gross:3000000,employeePf:100000},offers:[{id:'o1',name:'A Very Long Company Name Private Limited Of India',joinOn:'2027-01-12',gross:3600000,employeePf:100000},{id:'o2',name:'Second',joinOn:'2026-12-20',gross:99999999}],done:{}}]; LifeLedgerApp.renderAll(); document.querySelector('[data-career-tab="jobswitch"]').click(); return 0; })()`); await sleep(300);
      const fit = await cdp.eval(`(()=>{ const bad=[]; const p=document.getElementById('jobSwitchPanel'); if (p.scrollWidth-p.clientWidth>1) bad.push('panel '+(p.scrollWidth-p.clientWidth)); p.querySelectorAll('input,button,li').forEach(e=>{ const r=e.getBoundingClientRect(); if (r.width>0&&(r.right>innerWidth+1||r.left<-1)) bad.push((e.dataset.field||e.dataset.act||e.tagName)+' off screen'); });
        return JSON.stringify({w:innerWidth, page:document.documentElement.scrollWidth-document.documentElement.clientWidth, bad:bad.slice(0,5)}); })()`);
      const fj = JSON.parse(fit); check(`job switch at ${w}px: fits, nothing off screen, no sideways scroll`, fj.bad.length === 0 && fj.page <= 1, fit);
    }
    await cdp.eval(`(()=>{ LifeLedgerApp.getState().jobSwitch=window.__origJob||[]; LifeLedgerApp.renderAll(); return 0; })()`);
    await viewport(1280, 900); await sleep(300);
    // Salary ledger: every payslip itemised, the totals above the table, the yearly statutory summary, and the standard-ledger import
    console.log("\nSalary ledger");
    await viewport(1280, 900); await sleep(300); await view("finance");
    const sl = JSON.parse(await cdp.eval(`(async()=>{ const w=(ms)=>new Promise(r=>setTimeout(r,ms)); const out={}; const S=LifeLedgerApp.getState();
      S.income.push({id:'sl-ok',person:'Me',date:'2025-05-01',source:'TestCo',organization:'TestCo',type:'Salary',grossEarnings:100000,netSalary:80000,amount:80000,basicSalary:50000,hra:25000,specialAllowance:25000,pf:6000,professionalTax:200,taxTds:13800,grossDeductions:20000},
        {id:'sl-part',person:'Me',date:'2025-06-01',source:'TestCo',organization:'TestCo',type:'Salary',grossEarnings:100000,netSalary:80000,amount:80000,basicSalary:50000,hra:25000,pf:6000});
      document.querySelector('[data-finance-tab="income"]').hidden=false; document.querySelector('[data-finance-tab="income"]').click(); LifeLedgerApp.renderAll(); await w(500);
      const tab=document.getElementById('finance-income'); const num=(t)=>Number(String(t).replace(/[^0-9.-]/g,'')); const cellsOf=(tr)=>[...tr.children].map(td=>td.textContent.replace(/\\s+/g,' ').trim());
      const rowOf=(month)=>[...tab.querySelectorAll('#incomeTable tr:not(.sl-detail)')].find(tr=>/TestCo/.test(tr.textContent)&&tr.textContent.includes(month));
      out.headers=tab.querySelector('table').querySelectorAll('thead th').length; out.cells=rowOf('May 2025')?rowOf('May 2025').children.length:0;
      const ok=cellsOf(rowOf('May 2025')), part=cellsOf(rowOf('Jun 2025')); out.ok=ok; out.part=part;
      const keys=['pf','professionalTax','taxTds','labourWelfare','healthInsurance','employerPfDeducted','otherDeductions']; const ek=['basicSalary','hra','lta','specialAllowance','personalAllowance','pda','cityAllowance','conveyanceAllowance','foodAllowance','medicalAllowance','shiftAllowance','phoneAllowance','professionalDevelopment','fuelVehicle','performancePay','miscellaneous','leaveEncashment','arrears','employerPfEarning','otherEarnings'];
      const n=(x)=>Number(x)||0; const sal=S.income.filter(r=>/salary/i.test(r.type||'salary')||r.grossEarnings||r.netSalary||r.basicSalary);
      out.expGross=sal.reduce((t,r)=>t+(n(r.grossEarnings)||ek.reduce((a,k)=>a+n(r[k]),0)),0); out.expDed=sal.reduce((t,r)=>t+keys.reduce((a,k)=>a+n(r[k]),0),0); out.expPF=sal.reduce((t,r)=>t+n(r.pf),0); out.expPT=sal.reduce((t,r)=>t+n(r.professionalTax),0);
      out.gross=num(document.getElementById('salaryTotalGross').textContent); out.ded=num(document.getElementById('salaryTotalDeductions').textContent); out.pf=num(document.getElementById('salaryTotalPF').textContent); out.pt=num(document.getElementById('salaryTotalPT').textContent);
      const btn=()=>tab.querySelector('.salary-detail-btn[data-id="sl-ok"]'); btn().click(); await w(250);
      const det=tab.querySelector('tr.sl-detail'); out.detail=det?det.innerText.replace(/\\s+/g,' '):''; out.expanded=btn().getAttribute('aria-expanded'); btn().click(); await w(250); out.closed=!tab.querySelector('tr.sl-detail')&&btn().getAttribute('aria-expanded');
      const st=[...document.querySelectorAll('#salaryStatutory tbody tr')].map(cellsOf).find(c=>c[1]==='TestCo'); out.stat=st;
      return JSON.stringify(out); })()`));
    check("salary: the table has one cell for every heading, and each row shows gross, deductions, PF, professional tax and TDS", sl.headers === sl.cells && sl.ok[3].includes("1,00,000") && sl.ok[4].includes("20,000") && sl.ok[6].includes("6,000") && sl.ok[7].includes("200") && sl.ok[8].includes("13,800"), JSON.stringify(sl));
    check("salary: a row that adds up says so; a half-itemised row says how much is explained", /adds up/.test(sl.ok[9]) && /75%/.test(sl.part[9]) && /⚠/.test(sl.part[9]), JSON.stringify([sl.ok[9], sl.part[9]]));
    check("salary: the cards (gross, deductions, PF, professional tax) equal an independent sum of the rows", near(sl.gross, sl.expGross, 1) && near(sl.ded, sl.expDed, 1) && near(sl.pf, sl.expPF, 1) && near(sl.pt, sl.expPT, 1), JSON.stringify({ g: [sl.gross, sl.expGross], d: [sl.ded, sl.expDed], pf: [sl.pf, sl.expPF], pt: [sl.pt, sl.expPT] }));
    check("salary: opening a row lists its earnings and deductions (statutory lines marked); closing hides them", /Basic ₹50,000/.test(sl.detail) && /PF \(employee\)/.test(sl.detail) && /statutory/.test(sl.detail) && sl.expanded === "true" && sl.closed === "false", JSON.stringify(sl.detail));
    check("salary: the yearly statutory summary adds the same rows (2 months, PF ₹12,000, professional tax ₹200, TDS ₹13,800)", sl.stat && sl.stat[3] === "2" && /12,000/.test(sl.stat[5]) && /200/.test(sl.stat[6]) && /13,800/.test(sl.stat[7]) && sl.stat[2] === "FY2025-26", JSON.stringify(sl.stat));
    // the standard-ledger import: updates a half-itemised month, adds a new one, ignores a bad row and a sheet-only row, asks first, and is a no-op the second time
    const imp = JSON.parse(await cdp.eval(`(async()=>{ const w=(ms)=>new Promise(r=>setTimeout(r,ms)); const out={}; const S=LifeLedgerApp.getState();
      await new Promise((res,rej)=>{ const s=document.createElement('script'); s.src='vendor/xlsx-0.20.3.full.min.js'; s.onload=res; s.onerror=rej; document.head.appendChild(s); });
      const base=(month,o={})=>({Person:'Me',Employer:'TestCo',Month:month,'Basic':50000,'HRA':25000,'Special allowance':25000,'GROSS EARNINGS':100000,'PF (employee)':6000,'Professional tax':200,'Income tax (TDS)':13800,'TOTAL DEDUCTIONS':20000,'NET PAY':80000,Basis:'Payslip',...o});
      const send=async(rows,answer)=>{ const msgs=[]; window.confirm=(m)=>{ msgs.push(m); return answer; }; const ws=XLSX.utils.json_to_sheet(rows); const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,'Ledger');
        const file=new File([new Uint8Array(XLSX.write(wb,{type:'array',bookType:'xlsx'}))],'ledger.xlsx'); const dt=new DataTransfer(); dt.items.add(file); const inp=document.getElementById('salaryLedgerInput'); inp.files=dt.files; inp.dispatchEvent(new Event('change',{bubbles:true})); await w(1200); return {msgs, toast:document.getElementById('toast').textContent}; };
      const ledger=[base('2025-06'), base('2025-07'), base('2025-08',{'NET PAY':79000}), base('2025-09',{Basis:'Sheet only (no payslip)'})];
      let r1=await send(ledger,false); out.cancelMsg=r1.msgs[0]||''; out.afterCancel=S.income.filter(r=>r.source==='TestCo').length;
      let r2=await send(ledger,true); out.msg=r2.msgs[0]||''; out.toast2=r2.toast;
      const test=S.income.filter(r=>r.source==='TestCo'); out.count=test.length; out.months=test.map(r=>r.date.slice(0,7)).sort(); const june=test.find(r=>r.date.startsWith('2025-06')); out.juneOk=!!june&&june.id==='sl-part'&&june.specialAllowance===25000&&june.professionalTax===200&&june.taxTds===13800&&june.grossDeductions===20000;
      out.stillBadAbsent=!test.some(r=>r.date.startsWith('2025-08')||r.date.startsWith('2025-09'));
      LifeLedgerApp.renderAll(); await w(400); const june2=[...document.querySelectorAll('#incomeTable tr')].find(tr=>/TestCo/.test(tr.textContent)&&tr.textContent.includes('Jun 2025')); out.juneBadge=june2?june2.children[9].textContent:'';
      let r3=await send(ledger,true); out.again=r3.toast; out.againAsked=r3.msgs.length; out.countAfterAgain=S.income.filter(r=>r.source==='TestCo').length;
      let r4=await send([{Person:'Me',Employer:'Bad',Month:'2025-01',Basic:1000,'GROSS EARNINGS':5000,'PF (employee)':0,'NET PAY':5000,Basis:'Payslip'}],true); out.badOnly=r4.toast;
      S.income=S.income.filter(r=>r.source!=='TestCo'); LifeLedgerApp.renderAll(); await w(300);
      return JSON.stringify(out); })()`));
    check("salary import: asks first, and cancelling changes nothing", /1 month\(s\) to add/.test(imp.cancelMsg) && /1 month\(s\) to update/.test(imp.cancelMsg) && imp.afterCancel === 2, JSON.stringify([imp.cancelMsg, imp.afterCancel]));
    check("salary import: the half-itemised month is updated in place (same id), the new month added, a row that does not add up and a sheet-only row are ignored", imp.count === 3 && imp.juneOk && imp.stillBadAbsent && imp.months.join() === "2025-05,2025-06,2025-07", JSON.stringify(imp));
    check("salary import: the updated row now says it adds up", /adds up/.test(imp.juneBadge), imp.juneBadge);
    check("salary import: importing the same file again changes nothing and does not ask", /Nothing to change/.test(imp.again) && imp.againAsked === 0 && imp.countAfterAgain === 3, JSON.stringify([imp.again, imp.againAsked, imp.countAfterAgain]));
    check("salary import: a file whose rows do not add up imports nothing and says why", /did not add up|No rows imported/.test(imp.badOnly), imp.badOnly);
    for (const w of [390, 768, 1280]) {
      await viewport(w, 900); await sleep(300);
      const fit = await cdp.eval(`(async()=>{ const S=LifeLedgerApp.getState(); S.income.push({id:'sl-fit',person:'Me',date:'2025-05-01',source:'TestCo',organization:'TestCo',type:'Salary',grossEarnings:100000,netSalary:80000,amount:80000,basicSalary:50000,hra:25000,specialAllowance:25000,pf:6000,professionalTax:200,taxTds:13800,grossDeductions:20000,note:'A long note that should wrap inside the panel and not push the page sideways on a phone screen at all'});
        LifeLedgerApp.renderAll(); document.querySelector('[data-finance-tab="income"]').click(); await new Promise(r=>setTimeout(r,500)); document.querySelector('.salary-detail-btn[data-id="sl-fit"]').click(); await new Promise(r=>setTimeout(r,300));
        const tab=document.getElementById('finance-income'); const bad=[]; tab.querySelectorAll('.table-wrap').forEach(t=>{ if (t.scrollWidth>t.clientWidth+1) bad.push('table '+(t.scrollWidth-t.clientWidth)); });
        const d=tab.querySelector('tr.sl-detail'); if (d && d.scrollWidth>d.clientWidth+1) bad.push('detail row wider than its box');
        const page=document.documentElement.scrollWidth-document.documentElement.clientWidth; S.income=S.income.filter(r=>r.id!=='sl-fit'); LifeLedgerApp.renderAll(); return JSON.stringify({w:innerWidth,bad,page}); })()`);
      const fj = JSON.parse(fit); check(`salary at ${w}px: the table, an opened row and the page do not overflow`, fj.bad.length === 0 && fj.page <= 1, fit);
    }
    await viewport(1280, 900); await sleep(300);
    // The SQLite and spreadsheet readers are served from this site and still run under the Content-Security-Policy
    const vend = JSON.parse(await cdp.eval(`(async()=>{ const out={}; await new Promise((res,rej)=>{ const s=document.createElement('script'); s.src='vendor/sqljs-1.8.0/sql-wasm.js'; s.onload=res; s.onerror=rej; document.head.appendChild(s); });
      const SQL=await window.initSqlJs({locateFile:(f)=>'vendor/sqljs-1.8.0/'+f}); const db=new SQL.Database(); db.run('create table t(a); insert into t values (41),(1);'); out.sum=db.exec('select sum(a) from t')[0].values[0][0];
      await new Promise((res,rej)=>{ const s=document.createElement('script'); s.src='vendor/xlsx-0.20.3.full.min.js'; s.onload=res; s.onerror=rej; document.head.appendChild(s); }); out.xlsx=window.XLSX&&window.XLSX.version; return JSON.stringify(out); })()`));
    check("vendored SQLite reader runs a query and the spreadsheet reader loads, under the policy", vend.sum === 42 && vend.xlsx === "0.20.3", JSON.stringify(vend));
    const ask = JSON.parse(await cdp.eval(`(async()=>{ const S=LifeLedgerApp.getState(); const keep={stocks:S.stocks,usstocks:S.usstocks,banksaving:S.banksaving,tasks:S.tasks};
      const sh=(i,owner,sym,q,p)=>({id:'ask'+i,owner,symbol:sym,company:sym,quantity:q,avgPrice:p,invested:q*p,currentPrice:p,purchaseDate:'2025-01-01',date:'2025-01-01'});
      S.stocks=[sh(1,'Me','AAA',10,100),sh(2,'Wife','BBB',5,100)]; S.usstocks=[sh(3,'Me','CCC',2,10)];
      S.banksaving=[{id:'askb',owner:'Me',value:4321,date:'2026-01-01'}]; S.tasks=[{id:'askt1',text:'Fresh undated chore',done:false},{id:'askt2',text:'Old renewal',date:'2020-01-01',done:false}];
      const r={st:String(answerQuestion('show my stocks')),us:String(answerQuestion('us stocks')),bank:String(answerQuestion('what is my savings account balance')),saving:String(answerQuestion('my saving this month')),today:String(answerQuestion('what is my plan for today')),fx:calcUsStockTotalValueINR()};
      Object.assign(S,keep); return JSON.stringify(r); })()`));
    check("assistant: share values are split by person (not zero)", /Prafful: ₹1,000(\.00)? \| Wife: ₹500(\.00)?/.test(ask.st) && /AAA: ₹1,000/.test(ask.st) && ask.fx > 0 && !/Prafful: ₹0(\.00)? /.test(ask.us), JSON.stringify([ask.st, ask.us]));
    check("assistant: a savings account question gives the bank balance, a saving question the month summary", /Bank Savings/.test(ask.bank) && /4,321/.test(ask.bank) && /Monthly Finance Summary/.test(ask.saving), JSON.stringify([ask.bank.slice(0, 80), ask.saving.slice(0, 60)]));
    check("assistant: today's plan puts the overdue task first and says it is overdue", /Old renewal[^\n]*overdue/.test(ask.today), ask.today.slice(0, 200));
    const th = JSON.parse(await cdp.eval(`(async()=>{ const S=LifeLedgerApp.getState(); const keep={stocks:S.stocks,brokerTrades:S.brokerTrades,usstocks:S.usstocks,usTrades:S.usTrades};
      S.stocks=[{id:'th1',owner:'Me',demat:'Upstox',symbol:'AAA',company:'AAA',quantity:12,avgPrice:100,invested:1200,currentPrice:100,purchaseDate:'2025-01-01',date:'2025-01-01'}];
      S.brokerTrades=[{id:'tt1',owner:'Me',demat:'Upstox',broker:'Upstox',symbol:'AAA',side:'buy',qty:10,price:100,date:'2025-01-01',time:'2025-01-01T10:00:00'}];
      S.usstocks=[]; S.usTrades=[{id:'tu1',owner:'Me',demat:'INDmoney',broker:'INDmoney',symbol:'ZZZ',side:'buy',qty:0.5,price:10,date:'2025-02-01',time:'2025-02-01T00:00:00'},{id:'tu2',owner:'Me',demat:'INDmoney',broker:'INDmoney',symbol:'ZZZ',side:'sell',qty:0.5,price:12,date:'2025-03-01',time:'2025-03-01T00:00:00'}];
      const grab=(body)=>{const t=document.getElementById(body);return {rows:t.rows.length,text:t.innerText,head:t.closest('table').querySelector('thead').innerText,need:t.closest('.panel').querySelector('.trade-need')?.innerText||''}};
      document.getElementById('toggleStockViewTxns').click(); const a=grab('stocksTable');
      document.getElementById('toggleStockViewHoldings').click(); const back=grab('stocksTable');
      document.getElementById('toggleUsStockViewTxns').click(); const b=grab('usstocksTable');
      document.getElementById('toggleUsStockViewHoldings').click();
      Object.assign(S,keep); return JSON.stringify({a,back,b}); })()`));
    check("trades: the Transactions button lists the broker trades, and Holdings brings the holdings back", th.a.rows === 1 && /AAA/.test(th.a.text) && /Buy/.test(th.a.text) && /Buy \/ Sell/i.test(th.a.head) && /CMP/i.test(th.back.head), JSON.stringify([th.a, th.back.head]));
    check("trades: a holding the files do not explain asks for the trade file", /Upstox: add the trade file/.test(th.a.need) && /AAA 2 more held/.test(th.a.need), th.a.need);
    check("trades: US trades are listed, and a closed position asks for nothing", th.b.rows === 2 && /ZZZ/.test(th.b.text) && /Sell/.test(th.b.text) && th.b.need === "", JSON.stringify(th.b));
    const perShare = JSON.parse(await cdp.eval(`(async()=>{ const S=LifeLedgerApp.getState(); const keep=S.stocks;
      const mk=(id,date,qty,price)=>({id,owner:'Me',demat:'Upstox',symbol:'AAA',company:'AAA',quantity:qty,avgPrice:price,invested:qty*price,currentPrice:100,purchaseDate:date,date});
      S.stocks=[mk('sg1','2025-01-01',2,90),mk('sg2','2025-02-01',3,80)];
      document.getElementById('toggleStockViewHoldings').click(); const body=document.getElementById('stocksTable');
      const shut=[...body.rows].map(r=>r.hidden); body.rows[0].click(); const open=!body.rows[1].hidden, text=body.rows[1].textContent, first=body.rows[0].textContent;
      document.getElementById('toggleStockViewHoldings').click(); const stays=!body.rows[1].hidden; body.rows[0].click(); const closed=body.rows[1].hidden;
      S.stocks=keep; return JSON.stringify({shut,open,text,first,stays,closed}); })()`));
    check("stocks: one line per share, its buy dates open on tap, stay open after a redraw and close on a second tap", perShare.shut.length === 2 && !perShare.shut[0] && perShare.shut[1] && perShare.open && perShare.stays && perShare.closed && /2 buys/.test(perShare.first) && /01 Jan 2025/.test(perShare.text) && /01 Feb 2025/.test(perShare.text), JSON.stringify(perShare));
    const ins = await cdp.eval(`(async()=>{ const S=LifeLedgerApp.getState(); const keep=S.mutualFunds;
      S.mutualFunds=[{id:'in1',owner:'Me',fundName:'Kept Code Fund',schemeCode:999001,transactionType:'PURCHASE',units:100,nav:10,invested:1000,purchaseDate:'2025-01-01',date:'2025-01-01',demat:'Groww'},
        {id:'in2',owner:'Me',fundName:'Kept Code Fund',schemeCode:999001,transactionType:'REDEMPTION',units:40,nav:12,invested:480,purchaseDate:'2025-06-01',date:'2025-06-01',demat:'Groww'}];
      const hk='lifeLedger_mfHistoryCache'; const realFetch=window.fetch;
      window.fetch=(u,o)=>/999001/.test(String(u))?Promise.resolve(new Response(JSON.stringify({status:'SUCCESS',data:Array.from({length:40},(x,i)=>({date:String(28-(i%28)).padStart(2,'0')+'-'+String(12-Math.floor(i/28)).padStart(2,'0')+'-2025',nav:i===5?'0':'20'}))}))):realFetch(u,o);
      const tabs=[...document.querySelectorAll('.mf-view-toggle button')]; tabs.find(b=>/Insights/.test(b.textContent)).click(); await new Promise(r=>setTimeout(r,2500));
      const text=document.getElementById('mfInsightsPanel').textContent; window.fetch=realFetch; tabs.find(b=>/Holdings/.test(b.textContent)).click(); S.mutualFunds=keep; return text; })()`);
    check("insights: a sale comes off the amount invested and a zero NAV is not a 100% fall", /₹600(\.00)? \/ ₹1,200(\.00)?/.test(ins) && !/100\.0%/.test(ins), ins.slice(0, 300));
    check("insights: a fund that already carries its code is never reported as unresolved", /Kept Code Fund/.test(ins) && !/Scheme code not resolved/.test(ins), ins.slice(0, 200));
    const chart = JSON.parse(await cdp.eval(`(async()=>{ const wait=()=>new Promise(r=>setTimeout(r,500));
      const view=(v)=>document.querySelector('button[data-view="'+v+'"]').click();
      view('finance'); document.querySelector('[data-finance-tab="overview"]').click(); await wait();
      view('dashboard'); await wait();
      document.querySelector('#salaryDash [data-act="salary-tab"]')?.click(); await wait();   // redrawn while its page is hidden
      const hidden=document.querySelector('#salaryDash .dc-chart'); const before=hidden&&hidden.dataset.placed||'';
      view('finance'); await wait();
      return JSON.stringify({found:!!hidden, before, after:document.querySelector('#salaryDash .dc-chart').dataset.placed||''}); })()`));
    check("dashboard: a chart drawn while hidden is put at its latest month once it is shown", chart.found && chart.before === "" && chart.after === "1", JSON.stringify(chart));
    const amf = JSON.parse(await cdp.eval(`(async()=>{ const S=LifeLedgerApp.getState(); const keep=S.mutualFunds;
      const mk=(i,owner,fund,type,units,date)=>({id:'amf'+i,owner,fundName:fund,transactionType:type,units,nav:10,latestNav:20,invested:units*10,currentValue:units*20,purchaseDate:date,date,demat:'Groww'});
      S.mutualFunds=[mk(1,'Me','Alpha Fund','PURCHASE',100,'2025-01-01'),mk(2,'Me','Alpha Fund','REDEMPTION',40,'2026-01-01'),mk(3,'Wife','Beta Fund','PURCHASE',50,'2025-01-01'),mk(4,'Me','Gone Fund','PURCHASE',10,'2025-01-01'),mk(5,'Me','Gone Fund','REDEMPTION',10,'2026-01-01')]; S.mutualFunds.filter((r)=>r.fundName==='Gone Fund').forEach((r)=>{ r.nav=100; r.invested=1000; });
      const text=String(answerQuestion('show my mutual fund portfolio')); const net=[calcMfTotalValue(S.mutualFunds.filter(f=>f.owner==='Me')),calcMfTotalValue(S.mutualFunds)]; S.mutualFunds=keep; return JSON.stringify({text,net}); })()`));
    check("assistant: cost is worked out fund by fund (a sale never uses up another fund's units), and only funds still held are counted", /Invested: \*\*₹1,100(\.00)?\*\*/.test(amf.text) && /Funds held: \*\*2\*\*/.test(amf.text), JSON.stringify(amf));
    check("assistant: a fund sale is taken off the totals (60 units held, not 140), and a fund sold out is not listed", amf.net[0] === 1200 && amf.net[1] === 2200 && /Alpha Fund: ₹1,200(\.00)?(\n|$)/.test(amf.text) && !/Gone Fund:/.test(amf.text) && !/₹2,800|₹3,200/.test(amf.text), JSON.stringify(amf));
    // AI permission: nothing is sent to an AI service until the household says yes; it can be withdrawn in Settings
    console.log("\nAI permission");
    const ai = JSON.parse(await cdp.eval(`(async()=>{ const out={}; const sent=[]; const of=window.fetch; window.fetch=(u,o)=>{ if(/generativelanguage|openrouter/.test(String(u))) { sent.push(String(u)); return Promise.resolve(new Response(JSON.stringify({candidates:[{content:{parts:[{text:'{"summary":"ok"}'}]}}]}),{status:200})); } return of(u,o); };
      const AI=window.LifeLedgerAI; AI.setProvider('gemini'); AI.setGeminiKey('test-key'); const S=()=>LifeLedgerApp.getState();
      const asked=[]; const oc=window.confirm;
      window.confirm=(m)=>{asked.push(m); return false}; try { await AI.generateStructured({system:'s',user:'u'}); out.declined='sent' } catch(e){ out.declined=String(e.message) }
      out.sentAfterNo=sent.length; out.consentAfterNo=(S().advisor&&S().advisor.aiConsent&&S().advisor.aiConsent.gemini)||''; out.question=(asked[0]||'').slice(0,160);
      window.confirm=(m)=>{asked.push(m); return true}; try { const r=await AI.generateStructured({system:'s',user:'u'}); out.accepted=r&&r.summary } catch(e){ out.accepted='ERR '+e.message }
      out.sentAfterYes=sent.length; out.consentAfterYes=(S().advisor&&S().advisor.aiConsent&&S().advisor.aiConsent.gemini)?'saved':'';
      const n=asked.length; try { await AI.generateStructured({system:'s',user:'u'}); } catch(e){} out.askedAgain=asked.length-n;
      document.getElementById('settingsButton').click(); await new Promise(r=>setTimeout(r,700)); out.line=document.getElementById('aiConsentLine').textContent; document.getElementById('aiConsentWithdraw').click(); await new Promise(r=>setTimeout(r,400));
      out.afterWithdraw=(S().advisor.aiConsent.gemini||'')===''; out.lineAfter=document.getElementById('aiConsentLine').textContent.slice(0,40); document.querySelector('#settingsModal [data-close-modal]').click();
      window.fetch=of; window.confirm=oc; return JSON.stringify(out); })()`));
    check("AI: without a yes nothing is sent and nothing is saved, and the question names what is sent", /not approved/.test(ai.declined) && ai.sentAfterNo === 0 && !ai.consentAfterNo && /net worth, holdings, income/.test(ai.question), JSON.stringify(ai));
    check("AI: after a yes the request goes out, the permission is saved and not asked again", ai.accepted === "ok" && ai.sentAfterYes === 1 && ai.consentAfterYes === "saved" && ai.askedAgain === 0, JSON.stringify(ai));
    check("AI: Settings shows the permission and Withdraw clears it", /You allowed sending/.test(ai.line) && ai.afterWithdraw && /Nothing is sent/.test(ai.lineAfter), JSON.stringify(ai));
    // Backups: a warning before the file is saved, and no AI keys inside it
    const exp = JSON.parse(await cdp.eval(`(async()=>{ const out={}; const S=LifeLedgerApp.getState(); S.advisor={...(S.advisor||{}), aiKeys:{gemini:'SECRET-AI-KEY-123', geminiAt:1}};
      const oc=window.confirm, ou=URL.createObjectURL; let blobText=null; const asked=[];
      URL.createObjectURL=(b)=>{ b.text().then(t=>{blobText=t}); return 'blob:x'; };
      window.confirm=(m)=>{asked.push(m); return false}; document.getElementById('exportDataButton').click(); await new Promise(r=>setTimeout(r,300)); out.declinedSaved = blobText!==null; out.warning=(asked[0]||'').slice(0,60);
      window.confirm=(m)=>{asked.push(m); return true}; document.getElementById('exportDataButton').click(); await new Promise(r=>setTimeout(r,500));
      out.saved = blobText!==null; out.hasKey = /SECRET-AI-KEY-123|aiKeys/.test(blobText||''); out.hasData = /"expenses"/.test(blobText||'');
      delete S.advisor.aiKeys; window.confirm=oc; URL.createObjectURL=ou; return JSON.stringify(out); })()`));
    check("backup: asks first (warning says it is not encrypted), saves nothing on 'no'", /NOT encrypted/.test(exp.warning) && exp.declinedSaved === false, JSON.stringify(exp));
    check("backup: a saved backup holds the data but never the AI keys", exp.saved && exp.hasData && !exp.hasKey, JSON.stringify(exp));
    check("settings: a Privacy & your data section says what stays, what leaves and what is not done", await cdp.eval(`(()=>{const t=document.getElementById('privacySection').innerText; return /Encrypted before it leaves/.test(t) && /ISIN/.test(t) && /no ads, no analytics/i.test(t) && /Not financial or tax advice/.test(t)})()`));
    // Settings → This device's version: the release code, "newest" when nothing is newer, and a newer release is noticed
    await viewport(1280, 900); await sleep(300); await view("dashboard");
    const ver = await cdp.eval(`(async()=>{ document.getElementById('settingsButton').click(); await new Promise(r=>setTimeout(r,1200));
      const say=()=>({code:document.getElementById('appReleaseCode').textContent, detail:document.getElementById('appVersionDetail').textContent, status:document.getElementById('appVersionStatus').textContent, updateHidden:document.getElementById('appVersionUpdateButton').hidden, banner:!!document.getElementById('updateBanner')});
      const live=say(); const html=await (await fetch(location.pathname+'?x='+Date.now(),{cache:'no-store'})).text(); const AV=window.LifeLedgerAppVersion; const expected=AV.releaseCode(AV.fromHtml(html));
      const orig=window.fetch; window.fetch=(u,o)=>String(u).includes('?cb=') ? orig(u,o).then(r=>r.text()).then(t=>new Response(t.replace(/app\\.js\\?v=[0-9.]+/,'app.js?v=9.9.9'))) : orig(u,o);
      document.getElementById('appVersionCheckButton').click(); await new Promise(r=>setTimeout(r,1500)); const newer=say(); window.fetch=orig; document.getElementById('updateBanner')?.remove();
      document.querySelector('#settingsModal [data-close-modal]').click(); return {live, expected, newer}; })()`);
    check("settings: this device's release code is shown and is the live release's code", /^[0-9a-f]{6}$/.test(ver.live.code) && ver.live.code === ver.expected && /app \d/.test(ver.live.detail), JSON.stringify(ver.live));
    check("settings: on the newest release it says so and offers no update", /newest release/.test(ver.live.status) && ver.live.updateHidden === true && ver.live.banner === false, JSON.stringify(ver.live));
    check("settings: a newer live release is noticed (message, Update now button, banner)", /newer release is live/.test(ver.newer.status) && ver.newer.updateHidden === false && ver.newer.banner === true, JSON.stringify(ver.newer));
    const pushed = await cdp.eval(`(async()=>{ const sl=(m)=>new Promise(r=>setTimeout(r,m)); const out={};
      let sub=null; const fake={ endpoint:'https://fcm.googleapis.com/fcm/send/e2e', toJSON(){return {endpoint:this.endpoint,keys:{p256dh:'p',auth:'a'}}}, unsubscribe:async()=>{sub=null;return true} };
      const reg={ pushManager:{ getSubscription:async()=>sub, subscribe:async()=>(sub=fake) }, showNotification:async(t)=>{out.shown=t} };
      Object.defineProperty(navigator.serviceWorker,'getRegistration',{value:async()=>reg,configurable:true});
      Object.defineProperty(navigator.serviceWorker,'ready',{get:()=>Promise.resolve(reg),configurable:true});
      window.Notification.requestPermission=async()=>'granted';
      Object.defineProperty(window.Notification,'permission',{get:()=>'default',configurable:true});
      document.getElementById('settingsButton').click(); await sl(800);
      const b=document.getElementById('pushToggle'), t=()=>document.getElementById('pushStatus').textContent;
      out.before=[b.hidden,b.textContent,t()]; b.click(); await sl(900);
      out.on=[b.textContent,t(),(state.pushDevices||[]).length]; b.click(); await sl(900);
      out.off=[b.textContent,(state.pushDevices||[]).length];
      document.querySelector('#settingsModal [data-close-modal]').click(); return out; })()`);
    check("settings: phone notifications turn on (device saved, alert shown) and off again", pushed.before[0] === false && pushed.before[1] === "Turn on notifications" && pushed.on[0] === "Turn off notifications" && pushed.on[2] === 1 && /without amounts/.test(pushed.on[1]) && pushed.shown === "Notifications are on" && pushed.off[0] === "Turn on notifications" && pushed.off[1] === 0, JSON.stringify(pushed));
    // Weight: the newest reading wins even when it was added last; overweight shows in red on Health and on Home (made-up readings)
    await viewport(375, 812);
    await cdp.eval(`(()=>{ const s=LifeLedgerApp.getState(); s.goals=(s.goals||[]).filter((g)=>g.id!=="e2e-h").concat([{id:"e2e-h",name:"Weight",owner:"Me",unit:"kg",target:70,direction:"down",heightCm:168,track:"Body measurements"}]); s.bodyMetrics=[{id:"w-new",date:"2026-12-19",time:"11:34",weight:84.5,bmi:29.2},{id:"w-old",date:"2026-10-19",time:"09:09",weight:83.9,bmi:29.0}].reverse(); s.bodyMetrics.push(s.bodyMetrics.shift()); LifeLedgerApp.renderAll(); return 1; })()`);
    await view("exercise"); await sleep(500);
    const wHealth = await cdp.eval(`(()=>{ const p=document.getElementById('bodyCompositionPanel'); const a=p.querySelector('[role=alert]'); const w=[...p.querySelectorAll('.metric-card')].find(c=>/WEIGHT/i.test(c.innerText)); return { alert:a?a.innerText.slice(0,200):"", ideal:p.innerText.replace(/\\s+/g," ").slice(0,700), weight:w?w.innerText.replace(/\\s+/g," ").slice(0,30):"", red:w?getComputedStyle(w.querySelectorAll('div')[1]).color:"" }; })()`);
    check("health: overweight shows a red warning and the newest weight, whatever the row order", /Overweight: BMI 29.2/.test(wHealth.alert) && /Ideal weight for 168 cm 52\.2–70\.3 kg/i.test(wHealth.ideal) && /14\.2 kg above the top of the range/.test(wHealth.ideal) && /84\.5/.test(wHealth.weight) && (([r, g, b]) => r > 150 && g < 90 && b < 90)((wHealth.red.match(/\d+/g) || []).map(Number)), JSON.stringify(wHealth));
    await view("dashboard");
    const wHome = await cdp.eval(`(()=>{ const r=[...document.querySelectorAll('.gl-row')].find(e=>/Health/.test(e.innerText)); return r?{ text:r.innerText.replace(/\\s+/g," "), warn:r.classList.contains('gl-warn') }:null; })()`);
    check("home: the Health line shows the newest weight with an overweight warning in red", wHome && /84\.5 kg/.test(wHome.text) && /Overweight, BMI 29\.2/.test(wHome.text) && wHome.warn, JSON.stringify(wHome));
    const wToday = await cdp.eval(`(()=>{ const t=[...document.querySelectorAll('#todayBox .td-tile')].find(e=>/Health/i.test(e.innerText)); return t?{ text:t.innerText.replace(/\\s+/g," "), bad:t.classList.contains('td-bad') }:"no tile (no brief in the throwaway vault)"; })()`);
    check("home: the Today Health tile, when there is one, shows the live weight, not the morning's", typeof wToday === "string" || (/84\.5 kg/.test(wToday.text) && !/83\.9/.test(wToday.text)), JSON.stringify(wToday));
    // A company name with an ampersand is shown as written (it used to appear as "&amp;" because it was escaped twice)
    await viewport(1280, 900); await sleep(400); await view("finance");
    const amp = await cdp.eval(`(async()=>{const b=document.querySelector('[data-finance-tab="stocks"]'); b.hidden=false; b.click(); await new Promise(r=>setTimeout(r,600)); return [...document.querySelectorAll('#stocksTable td')].map(t=>t.textContent).join('|')})()`);
    check("stocks: a company name with & is shown as written, not as &amp;", /AAA & Sons Ltd/.test(amp) && !/&amp;/.test(amp), amp.slice(0, 200));
    await viewport(375, 812); await sleep(400);
    await view("exercise"); await sleep(600);
    const heat = await cdp.eval(`(()=>{const g=document.querySelector('.heatmap-grid'); return g?{wide:g.scrollWidth>g.clientWidth+2, atEnd:g.scrollLeft>=g.scrollWidth-g.clientWidth-2}:null})()`);
    check("phone: the activity heatmap opens at today, not a year ago", heat && heat.wide && heat.atEnd, JSON.stringify(heat));
    await viewport(1280, 900); await sleep(300);
    // The day's change says how much was new money: yesterday's record with ₹10,000 less in shares and ₹10,000 less put in
    await view("dashboard"); await sleep(400);
    const split = await cdp.eval(`(async()=>{const s=LifeLedgerApp.getState(); const NW=window.LifeLedgerNetWorth; const saved=s.netWorthHistory.slice(); const live=LifeLedgerApp.getNetWorthSnapshot(); const today=live.date; const c=NW.contributions(s); const yd=new Date(Date.parse(today+'T00:00:00Z')-864e5).toISOString().slice(0,10); s.netWorthHistory=[{...live, id:'nwh-e2e-y', date:yd, stocks:live.stocks-10000, netWorth:live.netWorth-10000, totalAssets:live.totalAssets-10000, changes:{}, contributed:{...c, stocks:c.stocks-10000}}]; LifeLedgerApp.renderAll(); let t=''; for(let i=0;i<30&&!/new money/.test(t);i++){ await new Promise(r=>setTimeout(r,100)); t=(document.querySelector('#heroDelta .hero-split')||{}).textContent||''; } const dbg={t, today, hist:s.netWorthHistory.map(e=>e.date+':'+Math.round(e.netWorth)+':fd'+Math.round(e.fd||0)), live:{nw:Math.round(live.netWorth),fd:Math.round(live.fd||0)}}; s.netWorthHistory=saved; LifeLedgerApp.renderAll(); return dbg})()`);
    check("dashboard: a purchase shows as new money, not as a market gain", /new money \+₹10,000/.test(split.t || "") && /^Market ₹0/.test(split.t || ""), JSON.stringify(split));
    // Home: the morning email's day model on top, then every part of the app as one line
    await view("dashboard"); await sleep(300);
    const today = await cdp.eval(`(async()=>{const s=LifeLedgerApp.getState(); const saved=s.briefRun; const d=new Date().toISOString().slice(0,10); const wait=(ms)=>new Promise(r=>setTimeout(r,ms));
      const vis=(e)=>!!e && e.offsetParent!==null; const by=(id)=>document.getElementById(id);
      document.querySelectorAll('.dash-open').forEach((e)=>e.classList.remove('dash-open'));
      s.briefRun={checkedOn:d,status:'sent',kind:'brief',subject:'x',htmlChars:1,day:{v:1,asOf:d,verdict:'Net worth up ₹5,000 today · 1 thing to do',tiles:[{label:'Wealth',big:'₹50 L',sub:'+₹5,000 today',tone:null},{label:'Saved in May',big:'60%',sub:'₹60,000 of ₹1,00,000 salary',tone:'good'},{label:'Invested this month',big:'₹20,000',sub:'of ₹50,000 target',tone:'warn'},{label:'Health',big:'72 kg',sub:'2 workouts this week',tone:'good'}],actions:[{title:'Pay the <b>card</b> bill',why:'Due tomorrow.',tag:'₹1,200',tone:'warn'}],insight:{tag:'Spending',title:'You kept more than half',lines:['May: saved 60%.']},comingUp:['1 Jun (in 3 days): Rent'],needsLook:[],needsLookMore:0,checks:['prices fresh']}};
      LifeLedgerApp.renderAll(); await wait(300);
      const a={tiles:document.querySelectorAll('#todayBox .td-tile').length, txt:by('todayBox').innerText, bold:!!document.querySelector('#todayBox b'), lines:document.querySelectorAll('#glanceBox .gl-row').length, bad:/NaN|undefined|\\[object/.test(by('glanceBox').innerText+by('todayBox').innerText), held:[...document.querySelectorAll('#glanceBox .gl-row')].map(r=>r.dataset.key).filter(k=>['mf','stocks','us','gold','safe'].includes(k)).length, owned:LifeLedgerApp.getNetWorthSnapshot().totalAssets, hero:vis(by('heroCard')), folded:!vis(by('portfolioPanel'))&&!vis(by('pnlPanel')), height:by('dashboard').offsetHeight};
      const line=(k)=>document.querySelector('#glanceBox .gl-row[data-key="'+k+'"]');
      line('pnl').click(); await wait(500); const opened={card:vis(by('pnlPanel')), other:!vis(by('portfolioPanel')), flag:line('pnl').getAttribute('aria-expanded')};
      line('charts').click(); await wait(500); const charts=vis(document.querySelector('#dashboard > .dashboard-layout')) && by('cashflowChart').getBoundingClientRect().width>100;
      line('charts').click(); await wait(200); line('pnl').click(); await wait(300); const closed=!vis(by('pnlPanel')) && !vis(document.querySelector('#dashboard > .dashboard-layout'));
      line('goals').click(); await wait(300); const gone=document.querySelector('.view.active').id;
      document.querySelector('.nav-item[data-view="dashboard"]').click(); await wait(300);
      line('spending').click(); await wait(400); const tab={view:document.querySelector('.view.active').id, on:document.querySelector('[data-finance-tab="expenses"]').classList.contains('active')};
      document.querySelector('[data-finance-tab="overview"]').click(); document.querySelector('.nav-item[data-view="dashboard"]').click(); await wait(300);
      s.briefRun=saved; LifeLedgerApp.renderAll(); await wait(300);
      const c={today:vis(by('todayPanel')), lines:document.querySelectorAll('#glanceBox .gl-row').length, folded:!vis(by('portfolioPanel'))};
      return {a,opened,charts,closed,gone,tab,c}; })()`);
    check("home: the Today panel shows the morning brief's model (verdict, 4 tiles, the action, the insight)", today.a.tiles === 4 && /Net worth up ₹5,000 today · 1 thing to do\./.test(today.a.txt) && /Pay the <b>card<\/b> bill/.test(today.a.txt) && !today.a.bold && /You kept more than half/.test(today.a.txt), JSON.stringify(today.a).slice(0, 400));
    check("home: every part is one line, the long cards folded away", today.a.lines >= 15 && !today.a.bad && today.a.hero && today.a.folded && today.a.height < 3500, JSON.stringify({ lines: today.a.lines, bad: today.a.bad, hero: today.a.hero, folded: today.a.folded, height: today.a.height }));
    check("home: what you hold shows as lines with amounts", today.a.owned > 0 && today.a.held >= 3, JSON.stringify({ held: today.a.held, owned: today.a.owned }));
    check("home: a line unfolds its card and folds it again; charts are drawn to size", today.opened.card && today.opened.other && today.opened.flag === "true" && today.charts && today.closed, JSON.stringify({ o: today.opened, charts: today.charts, closed: today.closed }));
    check("home: a line opens its page and its Finance tab", today.gone === "goals" && today.tab.view === "finance" && today.tab.on, JSON.stringify({ gone: today.gone, tab: today.tab }));
    check("home: without a morning model the lines are still there", !today.c.today && today.c.lines >= 15 && today.c.folded, JSON.stringify(today.c));
    // Speed and taps: the open screen is drawn at once, a screen opened straight away is complete, and Today's cards lead somewhere
    const fast = JSON.parse(await cdp.eval(`(async()=>{ const A=LifeLedgerApp, s=A.getState(), wait=(n)=>new Promise(r=>setTimeout(r,n)); const nav=(v)=>document.querySelector('.nav-item[data-view="'+v+'"]').click();
      nav('dashboard'); await wait(300); const keep=s.tasks; s.tasks=[{id:'t-q',text:'Queued marker',date:'',done:false}]; A.renderAll(); const todo=()=>document.getElementById('todo').textContent.includes('Queued marker');
      const before=todo(); nav('todo'); const opened=todo(); s.tasks=keep; A.renderAll(); nav('dashboard'); await wait(600);
      const saved=s.briefRun, today=istTodayISO(); s.briefRun={checkedOn:today,status:'sent',day:{v:1,asOf:today,verdict:'ok',tiles:[{key:'saved',label:'Saved',big:'1%'}],actions:[{title:'Check the term cover'}]}}; A.renderAll(); await wait(600);
      document.querySelector('#todayBox .td-act[data-go]').click(); await wait(300); const act=document.querySelector('.view.active').id; nav('dashboard'); await wait(300);
      document.querySelector('#todayBox .td-tile[data-go]').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true})); await wait(300);
      const tile={view:document.querySelector('.view.active').id, tab:document.querySelector('[data-finance-tab="income"]').classList.contains('active')};
      document.querySelector('[data-finance-tab="overview"]').click(); nav('dashboard'); s.briefRun=saved; A.renderAll(); await wait(600);
      return JSON.stringify({before,opened,act,tile}); })()`));
    check("speed: a hidden screen is drawn after the open one, and is complete the moment it is opened", fast.before === false && fast.opened === true, JSON.stringify(fast));
    check("today: an action and a card open the place that explains them, by tap or keyboard", fast.act === "protection" && fast.tile.view === "finance" && fast.tile.tab, JSON.stringify(fast));
    // Do it now: finish things from Today, undo them, refuse a bad number
    const now = JSON.parse(await cdp.eval(`(async()=>{ const A=LifeLedgerApp, s=A.getState(), wait=(n)=>new Promise(r=>setTimeout(r,n)), t=istTodayISO(); document.querySelector('.nav-item[data-view="dashboard"]').click();
      const keep={tasks:s.tasks,habits:s.habits,bodyMetrics:s.bodyMetrics,workouts:s.workouts,goals:s.goals,outgoings:s.outgoings,cardBills:s.cardBills,cardPaid:s.cardPaid,activities:s.activities};
      s.cardBills=[{id:'Test Card|2026-01-01',card:'Test Card',statementDate:'2026-01-01',due:t,amount:100}]; s.cardPaid={}; s.outgoings=[{id:'o-now',name:'Streaming',amount:99,frequency:'Monthly',nextDate:t,owner:'Me'}]; s.goals=[{id:'g-now',name:'Gym days',kind:'measure',cat:'body',unit:'days/week',target:3,owner:'Me'}]; s.activities=[];
      s.tasks=[{id:'t-now',text:'Ring the bank',date:t,done:false}]; s.habits=[{id:'h-now',name:'Stretch',owner:'Me',history:[],streak:0}]; s.bodyMetrics=[]; s.workouts=[]; A.renderAll(); await wait(500);
      const row=(k)=>document.querySelector('#nowBox .tn-row[data-kind="'+k+'"]'), press=(k)=>row(k).querySelector('[data-tn="do"]').click();
      const first=document.querySelectorAll('#nowBox .tn-row').length; document.querySelector('#nowBox [data-tn="more"]')?.click(); await wait(200); const seen=!!row('task') && row('task').offsetHeight>0;
      const shown=[...document.querySelectorAll('#nowBox .tn-row')].map(r=>r.dataset.kind);
      press('task'); await wait(400); const task={done:s.tasks[0].done, gone:!row('task')};
      document.querySelector('#nowBox [data-tn="undo"]').click(); await wait(400); task.back=!s.tasks[0].done && !!row('task');
      press('bill'); await wait(300); press('outgoing'); await wait(300); row('goal').querySelector('.tn-value').value='1'; press('goal'); await wait(300); row('workout').querySelector('.tn-value').value='20'; press('workout'); await wait(300);
      const more={bill:!!(A.getState().cardPaid['Test Card|2026-01-01']||{}).done, out:(A.getState().outgoings[0]||{}).nextDate>t, goal:((A.getState().goals[0]||{}).log||[]).length, workout:(A.getState().workouts[0]||{}).minutes};
      press('habit'); await wait(400); const habit={logged:A.getState().habits[0].history.includes(t), gone:!row('habit')};
      row('weight').querySelector('.tn-value').value='7'; press('weight'); await wait(300); const bad={saved:s.bodyMetrics.length, msg:!!row('weight').querySelector('.tn-error'), kept:row('weight').querySelector('.tn-value').value};
      row('weight').querySelector('.tn-value').value='81.5'; row('weight').querySelector('.tn-value').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true})); await wait(400); const weight={v:(A.getState().bodyMetrics[0]||{}).weight, gone:!row('weight')};
      document.querySelector('.nav-item[data-view="exercise"]').click(); await wait(600); const exBad=/NaN|undefined/.test(document.getElementById('exercise').innerText); document.querySelector('.nav-item[data-view="dashboard"]').click(); await wait(300);
      Object.assign(A.getState(), keep); A.renderAll(); await wait(400);
      return JSON.stringify({seen,first,shown,task,habit,bad,weight,exBad,more}); })()`));
    check("do it now: a card bill and a payment are marked paid, a goal and exercise are logged", now.more.bill && now.more.out && now.more.goal === 1 && now.more.workout === 20, JSON.stringify(now));
    check("do it now: only open things show; a task can be done and undone, a habit logged", now.seen && now.first <= 6 && now.first <= 6 && ["bill","outgoing","task","habit","goal","workout","weight"].every((k) => now.shown.includes(k)) && now.shown.includes("habit") && now.task.done && now.task.gone && now.task.back && now.habit.logged && now.habit.gone, JSON.stringify(now));
    check("do it now: a wrong weight is refused and kept, a right one saves, and the Exercise screen reads it", now.bad.saved === 0 && now.bad.msg && now.bad.kept === "7" && now.weight.v === 81.5 && now.weight.gone && !now.exBad, JSON.stringify(now));
    const tip = JSON.parse(await cdp.eval(`(async()=>{ const A=LifeLedgerApp, s=A.getState(), wait=(n)=>new Promise(r=>setTimeout(r,n)), keep=s.netWorthHistory; document.querySelector('.nav-item[data-view="dashboard"]').click();
      const d=(n)=>new Date(Date.parse(istTodayISO()+'T00:00:00Z')-n*86400000).toISOString().slice(0,10); s.netWorthHistory=[{id:'a',date:d(3),netWorth:100000,gold:40000,stocks:60000},{id:'b',date:d(2),netWorth:105000,gold:47000,stocks:58000}]; A.renderAll(); await wait(400);
      const w=document.getElementById('heroChartWrap'), r=w.getBoundingClientRect(); const at=(f)=>w.dispatchEvent(new PointerEvent('pointermove',{clientX:r.left+r.width*f,clientY:r.top+20,bubbles:true}));
      at(0.5); const mid=document.getElementById('heroTip').textContent; at(0); const first=document.getElementById('heroTip').textContent; s.netWorthHistory=keep; A.renderAll(); await wait(300); return JSON.stringify({mid,first}); })()`));
    check("chart: a day shows what moved since the recorded day before; the first day shows only its total", /Gold \+₹7,000.*Stocks −₹2,000/.test(tip.mid) && !/Since/.test(tip.first), JSON.stringify(tip));
    const wi = JSON.parse(await cdp.eval(`(async()=>{ const A=LifeLedgerApp, wait=(n)=>new Promise(r=>setTimeout(r,n)); document.querySelector('.nav-item[data-view="goals"]').click(); await wait(300);
      const p=document.getElementById('whatIfPanel'); p.open=true; await wait(200); const type=(id,v)=>{const e=document.getElementById(id); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true}));};
      const rows=()=>[...document.querySelectorAll('#whatIfOut tbody tr')].map(r=>r.cells[3].textContent);
      type('wiEmi',''); const same=rows(); type('wiEmi','10000'); const emi=rows(); type('wiRate','99'); const bad=document.getElementById('whatIfOut').textContent; type('wiRate','10'); type('wiEmi','');
      const wrap=document.querySelector('#whatIfOut .table-wrap'); const cut=wrap.scrollWidth-wrap.clientWidth; const visible=p.offsetHeight>100, junk=/NaN|undefined|Invalid/.test(p.innerText); p.open=false; document.querySelector('.nav-item[data-view="dashboard"]').click(); return JSON.stringify({same,emi,bad,visible,junk,cut}); })()`));
    await viewport(375, 800); await sleep(300);
    const narrow = JSON.parse(await cdp.eval(`(async()=>{ document.querySelector('.nav-item[data-view="goals"]').click(); const p=document.getElementById('whatIfPanel'); p.open=true; await new Promise(r=>setTimeout(r,300)); const w=document.querySelector('#whatIfOut .table-wrap'); const cut=w.scrollWidth-w.clientWidth; const broken=[...w.querySelectorAll('tbody td:not(:first-child)')].filter(td=>{const r=document.createRange(); r.selectNodeContents(td); return r.getClientRects().length>1 && Math.max(...[...r.getClientRects()].map(x=>x.top))-Math.min(...[...r.getClientRects()].map(x=>x.top))>6;}).length; p.open=false; document.querySelector('.nav-item[data-view="dashboard"]').click(); return JSON.stringify({cut, broken, width:innerWidth}); })()`));
    await viewport(1280, 900); await sleep(300);
    check("what if: the four columns fit a phone without scrolling or breaking a number in two", wi.cut <= 1 && narrow.cut <= 1 && narrow.broken === 0, JSON.stringify({ wide: wi.cut, narrow }));
    check("what if: no change shows no difference, an EMI lowers every year, a silly rate is refused", wi.visible && !wi.junk && wi.same.length === 4 && wi.same.every((x) => x === "—") && wi.emi.every((x) => x.startsWith("−")) && /0 to 30/.test(wi.bad), JSON.stringify(wi));
    await viewport(375, 812); await sleep(400);
    const phone = JSON.parse(await cdp.eval(`(async()=>{ const out={}; for (const v of ['dashboard','finance','goals','todo']) { document.querySelector('.nav-item[data-view="'+v+'"]').click(); await new Promise(r=>setTimeout(r,300)); const a=document.querySelector('header.topbar .topbar-actions'); out[v]=[a.scrollWidth-a.clientWidth, document.documentElement.scrollWidth-document.documentElement.clientWidth]; } document.querySelector('.nav-item[data-view="dashboard"]').click(); return JSON.stringify(out); })()`));
    await viewport(1280, 900); await sleep(300);
    check("phone: the header buttons fit without scrolling and no page is wider than the screen", Object.values(phone).every(([row, page]) => row <= 1 && page <= 0), JSON.stringify(phone));
    await viewport(375, 812); await sleep(300);
    const askUi = JSON.parse(await cdp.eval(`(async()=>{ const wait=n=>new Promise(r=>setTimeout(r,n)); document.querySelector('.nav-item[data-view="dashboard"]').click(); await wait(600);
      const p=document.getElementById('askPanel'), form=document.getElementById('chatForm'), out=document.getElementById('askAnswer'), box=document.getElementById('askInput'); let sent=[];
      const spy=e=>{ if(e.target!==form) return; e.preventDefault(); e.stopImmediatePropagation(); sent.push(document.getElementById('chatInput').value); document.getElementById('chatInput').value=''; }; window.addEventListener('submit', spy, true);
      const visible=p.offsetHeight>100, answers=[], bad=[];
      for (const chip of p.querySelectorAll('.ask-chips [data-ask]')) { chip.click(); await wait(80); const c=out.querySelector('.ask-card'); answers.push(chip.dataset.ask+':'+(c&&c.querySelector('.ask-big').textContent)); if(!c||/NaN|undefined|Invalid|null/.test(c.innerText)||p.scrollWidth-p.clientWidth>1||document.documentElement.scrollWidth>document.documentElement.clientWidth) bad.push(chip.dataset.ask); }
      const ask=async q=>{ box.value=q; p.querySelector('.ask-form').requestSubmit(); await wait(80); return out.textContent; };
      const typed=await ask('how much did I spend'); const judge=await ask('should I buy a car?'); const before=sent.length;
      out.querySelector('[data-ai]').click(); await wait(100); const view=document.querySelector('.view.active').id;
      document.querySelector('.nav-item[data-view="dashboard"]').click(); await wait(300); p.querySelector('[data-ask="invest"]').click(); await wait(80); out.querySelector('[data-open]').click(); await wait(200); const opened=document.querySelector('.view.active').id;
      document.querySelector('.nav-item[data-view="dashboard"]').click(); await wait(300); out.querySelector('[data-close]').click(); const closed=out.innerHTML==='';
      window.removeEventListener('submit', spy, true); return JSON.stringify({visible,answers,bad,typed:/Spending this month/.test(typed),judge:/needs judgement/.test(judge),before,first:sent[0]||'',view,opened,closed}); })()`));
    await viewport(1280, 900); await sleep(300);
    check("ask bar: every topic answers on Home, fits a phone, and nothing goes to the AI until it is asked", askUi.visible && askUi.answers.length === 6 && !askUi.bad.length && askUi.typed && askUi.judge && askUi.before === 0 && /buy a car/.test(askUi.first) && askUi.view === "assistant" && askUi.opened === "finance" && askUi.closed, JSON.stringify(askUi));
    // The 30-day low comes from the price history through the scheme code kept on the fund's own rows; no device-only list of codes is needed
    const low30 = JSON.parse(await cdp.eval(`(async()=>{ const S=LifeLedgerApp.getState(), wait=n=>new Promise(r=>setTimeout(r,n)), keep=S.mutualFunds, K='mfNavHistory:v1', C='lifeLedgerFundCodes:v4', h=localStorage.getItem(K), c=localStorage.getItem(C);
      localStorage.removeItem(C); localStorage.setItem(K, JSON.stringify({999002:{timestamp:Date.now(),data:Array.from({length:40},(_,i)=>({date:new Date(Date.now()-(40-i)*864e5).toISOString(),nav:50+i}))}}));
      S.mutualFunds=[{id:'lw1',owner:'Me',fundName:'Low Check Fund',schemeCode:999002,transactionType:'PURCHASE',units:10,nav:50,latestNav:88,invested:500,purchaseDate:'2025-01-01',date:'2025-01-01',demat:'Groww'}];
      document.querySelector('.nav-item[data-view="finance"]').click(); await wait(300); document.querySelector('[data-finance-tab="mutualfunds"]').click(); LifeLedgerApp.renderAll(); await wait(500);
      const row=[...document.querySelectorAll('tr')].filter(r=>/Low Check Fund/.test(r.textContent)).map(r=>r.textContent).join(' ');
      S.mutualFunds=keep; h===null?localStorage.removeItem(K):localStorage.setItem(K,h); if(c!==null) localStorage.setItem(C,c); LifeLedgerApp.renderAll(); await wait(200); return JSON.stringify({row}); })()`));
    check("mutual funds: the 30-day low is found through the code on the fund's rows", /₹60\.00/.test(low30.row), low30.row.slice(0, 300));
    // An expense reworded on another device (or by the nightly import): same date, amount and count, only the text and id differ
    const fresh = JSON.parse(await cdp.eval(`(async()=>{ const A=LifeLedgerApp, wait=n=>new Promise(r=>setTimeout(r,n)), copy=()=>JSON.parse(JSON.stringify(A.getState())), keep=copy(), out={};
      document.querySelector('.nav-item[data-view="finance"]').click(); await wait(400); document.querySelector('[data-finance-tab="expenses"]').click(); await wait(600);
      const month=document.getElementById('expenseMonthSelect').value, table=()=>document.getElementById('expenseTable').textContent;
      const reword=(list,text)=>{ const i=list.findIndex(e=>String(e.date).startsWith(month)); return list.map((e,j)=>j===i?{...e,id:'sp-e2e-'+text.length,note:text}:e); };
      const next=copy(); next.expenses=reword(next.expenses,'Reworded elsewhere'); A.applyRemoteData(next); await wait(500); out.sync=table().includes('Reworded elsewhere');
      const live=A.getState(); live.expenses=reword(live.expenses,'Reworded by the import'); A.renderAll(); await wait(500); out.imported=table().includes('Reworded by the import'); out.old=table().includes('Reworded elsewhere');
      A.applyRemoteData(keep); await wait(400); return JSON.stringify(out); })()`));
    check("expenses: a text changed on another device or by the import shows at once, without a reload", fresh.sync && fresh.imported && !fresh.old, JSON.stringify(fresh));
    check("no JavaScript errors during the whole run", errors.length === 0, errors.slice(0, 4).join(" ; "));
  } catch (e) {
    check("the check itself ran to the end", false, e.stack || e.message);
  } finally {
    try { ws.close(); } catch { /* closed */ }
    proc.kill(); server.close();
  }
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed${failed.length ? ` — ${failed.length} FAILED` : ""}\n`);
  process.exit(failed.length ? 1 : 0);
})();
