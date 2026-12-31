// New expenses and fund prices without a device: pure rules, then the whole step against a made-up household and a stand-in gateway.
const test = require("node:test"), assert = require("node:assert/strict"), http = require("http"), path = require("path"), crypto = require("crypto");
const D = require("../mcp/daily-refresh.js"), V = require("../mcp/vault-client.js"), Core = require("../spending-core.js");
const PW = "test-only-password", NOW = Date.parse("2026-03-10T14:30:00Z"), TODAY = "2026-03-10";
const LIST = "Scheme Code;ISIN;ISIN2;Scheme Name;Net Asset Value;Date\n\nOpen Ended\n101;INF1;-;Alpha Fund;110.5;09-Mar-2026\r\n102;INF2;-;Beta Fund;Direct;Growth;20;06-Mar-2026\n103;INF3;-;Gamma;N.A.;09-Mar-2026\n104;INF4;-;Delta;200;09-Mar-2026\n";
const row = (id, code, nav, date, units = 10) => ({ id, fundName: "F" + code, schemeCode: code, units, nav: 90, latestNav: nav, navDate: date, navFetchedAt: 1, prevNav: 1, currentValue: units * nav });

test("AMFI's list: extra columns, line ends and rows without a price", () => {
  const m = D.parseAmfi(LIST);
  assert.deepEqual([...m.keys()], [101, 102, 104]); assert.deepEqual(m.get(101), { nav: 110.5, date: "09-03-2026" }); assert.equal(m.get(102).nav, 20);
});
test("a newer NAV is taken; the same, an older, a future or an unbelievable one is not", () => {
  const m = D.parseAmfi(LIST), plan = (r, today = TODAY) => D.planNavs([r], m, { now: NOW, today });
  assert.deepEqual(plan(row("a", 101, 108, "06-03-2026")).rows[0], { ...row("a", 101, 108, "06-03-2026"), latestNav: 110.5, navDate: "09-03-2026", navFetchedAt: NOW, prevNav: 108, currentValue: 1105 });
  assert.equal(plan(row("a", 101, 108, "04-03-2026")).rows[0].prevNav, null, "after a gap the day's change is not known");
  for (const d of ["09-03-2026", "10-03-2026"]) assert.equal(plan(row("a", 101, 108, d)).updated, 0);
  assert.equal(plan(row("a", 101, 108, "05-03-2026"), "2026-03-08").updated, 0, "dated after today");
  const odd = plan(row("a", 104, 100, "06-03-2026")); assert.equal(odd.updated, 0); assert.deepEqual(odd.refused, ["F104"]);
  assert.equal(plan(row("a", 999, 100, "06-03-2026")).updated, 0);
});
const HIST = "Scheme Code;Scheme Name;Plan;Option;ISIN;ISIN2;Net Asset Value;Date\n\nSome House\n101;Alpha;Direct;Growth;INF1;;107;05-Mar-2026\n101;Alpha;Direct;Growth;INF1;;109.5;06-Mar-2026\r\n101;Alpha;Direct;Growth;INF1;;110.5;09-Mar-2026\n104;Delta;Direct;Growth;INF4;;100;06-Mar-2026\n";
test("a missing previous price is filled with the official one of the day before, and only then", () => {
  const h = D.parseAmfiHistory(HIST), fill = (r) => D.fillPrevNavs([r], h).rows[0].prevNav, r = (x) => ({ ...row("a", 101, 110.5, "09-03-2026"), prevNav: null, ...x });
  assert.deepEqual([...h.keys()], [101, 104]); assert.equal(h.get(101).length, 3);
  assert.equal(fill(r()), 109.5); assert.equal(fill(r({ navDate: "06-03-2026" })), 107, "before the day shown, not the newest"); assert.equal(fill(r({ prevNav: 108 })), 108, "one already there is kept");
  assert.equal(fill(r({ navDate: "05-03-2026" })), null, "nothing earlier is known"); assert.equal(fill(r({ navDate: "" })), null); assert.equal(fill(r({ schemeCode: 999 })), null); assert.equal(fill(r({ schemeCode: 104, latestNav: 200 })), null, "an unbelievable move is left blank");
  const out = D.fillPrevNavs([r(), r({ id: "b" })], h); assert.equal(out.filled, 1, "funds, not rows"); assert.deepEqual({ ...out.rows[0], prevNav: null }, r(), "nothing else moves");
  assert.equal(D.historyUrl("x", Date.parse("2026-03-10T20:00:00Z")), "x?frmdt=27-Feb-2026&todt=11-Mar-2026", "the Indian date");
});
test("working days between two dates", () => { assert.equal(D.weekdaysBetween(D.dayNo("06-03-2026"), D.dayNo("09-03-2026")), 1); assert.equal(D.weekdaysBetween(D.dayNo("05-03-2026"), D.dayNo("10-03-2026")), 3); });

const exp = (i, extra = {}) => ({ id: "sp-r" + i, date: "2026-02-" + String((i % 27) + 1).padStart(2, "0"), category: "Food", paidBy: "Me", amount: 10 + i, note: "n" + i, ...extra });
const many = (n) => Array.from({ length: n }, (_, i) => exp(i));
const base = (n = 60) => ({ expenses: many(n), spendingImport: { ids: many(n).map((e) => e.id), file: "h0", importedAt: "x", sources: { meFileHash: "h0", meDevices: 1 }, tagMigrated: true } });
const go = (data, incoming, files = [{ hash: "h1" }]) => D.planExpenses(data, D.SOURCES[0], files, incoming, { today: TODAY, at: "now" });

test("expenses: new rows are added once, tomorrow's wait, a few edits are mirrored", () => {
  const fresh = exp(900, { date: TODAY }), p = go(base(), many(60).concat(fresh, exp(901, { date: "2026-03-11" })));
  assert.equal(p.added, 1); assert.equal(p.data.expenses.length, 61); assert.equal(p.data.spendingImport.file, "h1"); assert.equal(p.data.spendingImport.tagMigrated, true);
  assert.equal(go(p.data, many(60).concat(fresh)).data, undefined, "a second run changes nothing");
  const lost = base(); lost.expenses.push(fresh); assert.equal(go(lost, many(60).concat(fresh)).added, 0, "a row that is already there is never doubled, even if its id was forgotten");
  const e = go(base(), many(60).slice(2).concat(fresh)); assert.equal(e.removed, 2); assert.ok(!e.data.spendingImport.ids.includes("sp-r0"));
});
test("expenses: anything doubtful is left and counted", () => {
  const big = go(base(200), many(200).slice(30)); assert.equal(big.removed, 0); assert.equal(big.waiting, 30);
  const half = go(base(), many(10)); assert.equal(half.removed, 0); assert.match(half.why, /incomplete/);
  const two = base(); two.spendingImport.sources.meDevices = 2; assert.match(go(two, many(59)).why, /device/);
  assert.match(go({ expenses: [], spendingImport: { ids: [] } }, many(5)).why, /never imported/);
  const same = base(); same.expenses.push({ ...exp(1), id: "spw-x", paidBy: "Wife" });
  assert.match(D.planExpenses(same, D.SOURCES[1], [{ hash: "h0" }], many(60), { today: TODAY, at: "now" }).why, /other person/);
});
test("expenses: a big re-sort is followed in one go, and a damaged file still cannot empty the app", () => {
  const resorted = many(60).map((e, i) => (i < 45 ? { ...e, id: "sp-n" + i, category: "Home" } : e));
  const p = go(base(), resorted); assert.deepEqual([p.added, p.removed, p.waiting, p.app, p.backup], [45, 45, 0, 60, 60]);
  assert.deepEqual(p.data.expenses.map((e) => e.id).sort(), resorted.map((e) => e.id).sort()); assert.equal(go(p.data, resorted).data, undefined);
  const stuck = base(); stuck.expenses.push(...resorted.slice(0, 45)); stuck.spendingImport.ids.push(...resorted.slice(0, 45).map((e) => e.id));   // both copies already here
  const s = go(stuck, resorted); assert.deepEqual([s.added, s.removed, s.waiting], [0, 45, 0]); assert.equal(s.data.expenses.length, 60);
  const bad = go(base(200), many(200).slice(30).map((e, i) => (i < 40 ? { ...e, id: "sp-n" + i, category: "Home" } : e)));
  assert.deepEqual([bad.added, bad.removed, bad.waiting, bad.app, bad.backup], [40, 40, 30, 200, 170]); assert.match(bad.why, /gone from the backup/);
});
test("expenses: what is only in the backup is counted, and the backup's time is kept", () => {
  const d = base(); d.expenses = d.expenses.slice(1);   // deleted in Life Ledger, still in the Spending app
  const p = go(d, many(60), [{ hash: "h1", modified: "2026-03-09T03:00:00Z" }, { hash: "h2", modified: "2026-03-10T03:00:00Z" }]);
  assert.deepEqual([p.added, p.absent, p.savedAt], [0, 1, "2026-03-10T03:00:00Z"]); assert.equal(go(base(), many(60).concat(exp(901, { date: "2026-03-11" }))).absent, 0, "tomorrow's is not missing");
});
test("the guard: only imported expenses and price fields may change", () => {
  const b = { ...base(3), goals: [1], mutualFunds: [row("a", 101, 100, "06-03-2026")] }; b.expenses.push({ id: "typed-1", amount: 5 });
  const but = (o) => D.onlyRefreshed(b, { ...b, ...o });
  assert.ok(but({ expenses: b.expenses.slice(1) })); assert.ok(but({ mutualFunds: [{ ...b.mutualFunds[0], latestNav: 5 }] }));
  assert.ok(!but({ expenses: b.expenses.slice(0, 3) }), "a typed row is never removed"); assert.ok(!but({ expenses: b.expenses.concat({ id: "typed-2" }) }));
  assert.ok(!but({ expenses: b.expenses.map((e, i) => (i ? e : { ...e, amount: 1 })) })); assert.ok(!but({ expenses: b.expenses.concat(b.expenses[0]) }));
  assert.ok(!but({ mutualFunds: [{ ...b.mutualFunds[0], units: 11 }] })); assert.ok(!but({ mutualFunds: [] })); assert.ok(!but({ goals: [2] }));
});

async function world({ navDate = "06-03-2026", amfiOk = true, snapshotOk = true, drop = 0 } = {}) {
  const SQL = await require("../vendor/sqljs-1.8.0/sql-wasm.js")({ locateFile: (f) => path.join(__dirname, "../vendor/sqljs-1.8.0", f) });
  const secs = (iso) => Date.parse(iso + "T06:00:00Z") / 1000 - 978307200;
  const rows = Array.from({ length: 30 }, (_, i) => [i + 1, 100 + i, secs("2026-02-" + String((i % 27) + 1).padStart(2, "0")), "Item " + i]);
  const make = (list) => { const db = new SQL.Database(); db.run("CREATE TABLE ZTRANSACTION(Z_PK,ZAMOUNT,ZDATE,ZDISPLAYNAME,ZNOTE,ZCATEGORY,ZTYPE); CREATE TABLE ZCATEGORY(Z_PK,ZNAME); INSERT INTO ZCATEGORY VALUES(1,'Food')"); for (const r of list) db.run("INSERT INTO ZTRANSACTION VALUES(?,?,?,?,'',1,'Expense')", r); return Buffer.from(db.export()).toString("base64"); };
  const asRows = (list) => Core.rowsToExpenses(list.map(([pk, amount, date, name]) => ({ pk, amount, date, name, note: "", category: "Food" })), { paidBy: "Me", idPrefix: "sp-" });
  const old = asRows(rows), backup = make(rows.slice(drop).concat([[99, 777, secs(TODAY), "New one"]]));
  const data = { expenses: old, mutualFunds: [row("a", 101, 108, navDate)], goals: [{ id: "g" }], spendingImport: { ids: old.map((e) => e.id), file: "h0", sources: { meFileHash: "h0", meDevices: 1 } } };
  const salt = crypto.randomBytes(16), gate = { rev: 4, snaps: 0, vault: { ...(await V.encryptVault({ data, sync: { v: 1, k: {}, u: {}, d: {}, p: {} } }, PW, { salt })), entryCount: V.countEntries(data) } };
  const server = http.createServer((q, r) => { let b = ""; q.on("data", (c) => (b += c)).on("end", () => {
    if (q.url.startsWith("/history")) { r.statusCode = amfiOk ? 200 : 403; return r.end(HIST); }
    if (q.url === "/amfi") { r.statusCode = amfiOk ? 200 : 403; return r.end(LIST); }
    const m = JSON.parse(b); let out = { ok: false, error: "not connected" };
    if (m.op === "pull") out = { ok: true, rev: gate.rev, vault: gate.vault };
    if (m.op === "push") { gate.vault = m.vault; out = { ok: true, rev: ++gate.rev }; }
    if (m.op === "snapshotNow" && snapshotOk) { gate.snaps++; out = { ok: true }; }
    if (m.op === "spendingMeta" && m.source === "me") out = { ok: true, source: "me", files: [{ id: "f", hash: "h1", modified: "2026-03-10T03:00:00Z" }] };
    if (m.op === "spendingLatest" && m.source === "me") out = { ok: true, source: "me", data: backup };
    r.end(JSON.stringify(out)); }); });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const u = `http://127.0.0.1:${server.address().port}/`, log = []; let error = null;
  try { await D.refresh({ gatewayUrl: u, password: PW, now: NOW, amfiUrl: u + "amfi", historyBase: u + "history", log: (l) => log.push(l) }); } catch (e) { error = e; }
  server.closeAllConnections(); server.close();
  return { log: log.join("\n"), error, gate, data: (await V.decryptVault(gate.vault, PW)).data };
}
test("whole step: the new expense and the new price are saved, the unconnected person is only reported", async () => {
  const w = await world(); assert.equal(w.error, null);
  assert.equal(w.data.expenses.length, 31, w.log); assert.equal(w.data.expenses.at(-1).amount, 777); assert.equal(w.data.mutualFunds[0].latestNav, 110.5);
  assert.deepEqual(w.data.goals, [{ id: "g" }]); assert.equal(w.gate.rev, 5); assert.deepEqual(w.data.spendingImport.seen, { Prafful: { savedAt: "2026-03-10T03:00:00Z", absent: 0 } }); assert.equal(w.gate.snaps, 0); assert.match(w.log, /Archana expenses: could not be read/);
});
test("whole step: a price that catches up after a gap still gets the day before", async () => {
  const w = await world({ navDate: "04-03-2026" }); assert.equal(w.error, null); assert.equal(w.data.mutualFunds[0].latestNav, 110.5); assert.equal(w.data.mutualFunds[0].prevNav, 109.5); assert.match(w.log, /missing for 1 funds, now filled/);
});
test("whole step: without AMFI the expenses still arrive; rows go only after a restore point", async () => {
  const [a, b, c] = await Promise.all([world({ amfiOk: false }), world({ drop: 2 }), world({ drop: 2, snapshotOk: false })]);
  assert.equal(a.data.expenses.length, 31); assert.equal(a.data.mutualFunds[0].latestNav, 108); assert.match(a.log, /AMFI could not be read/);
  assert.equal(b.data.expenses.length, 29); assert.equal(b.gate.snaps, 1); assert.match(b.log, /2 removed; app and Dropbox both have 29/);
  assert.ok(c.error); assert.equal(c.gate.rev, 4, "no restore point: nothing is written");
});
