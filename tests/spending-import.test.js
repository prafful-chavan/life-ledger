const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");
const { DatabaseSync } = require("node:sqlite");
const Core = require("../spending-core.js");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

// Synthetic Spending-app backup (same Core Data schema, made-up rows)
function makeBackup(rows) {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "ll-spend-")), "b.sqlite");
  const db = new DatabaseSync(file);
  db.exec("CREATE TABLE ZCATEGORY (Z_PK INTEGER PRIMARY KEY, ZNAME VARCHAR);");
  db.exec("CREATE TABLE ZTRANSACTION (Z_PK INTEGER PRIMARY KEY, ZAMOUNT FLOAT, ZDATE TIMESTAMP, ZDISPLAYNAME VARCHAR, ZNOTE VARCHAR, ZTYPE VARCHAR, ZCATEGORY INTEGER);");
  db.exec("INSERT INTO ZCATEGORY VALUES (1,'Groceries'),(2,'Travel');");
  const ins = db.prepare("INSERT INTO ZTRANSACTION (ZAMOUNT,ZDATE,ZDISPLAYNAME,ZNOTE,ZTYPE,ZCATEGORY) VALUES (?,?,?,?, 'Expense', ?)");
  for (const r of rows) ins.run(r.amount, r.date, r.name, "", r.cat);
  db.close();
  return fs.readFileSync(file);
}
const day = (iso) => (Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) - 330 * 60000) / 1000 - 978307200;

function harness(files, opts) {
  const state = { expenses: [], spendingImport: { ids: [], file: "", importedAt: null } };
  const status = { text: "" };
  const handlers = {};
  const els = {};
  const getEl = (id) => (els[id] ||= { id, textContent: "", addEventListener: (t, fn) => { handlers[id + ":" + t] = fn; } });
  const win = {
    addEventListener: (t, fn) => { if (t === "load") win.__load = fn; },
    LifeLedgerAuth: { isUnlocked: () => true },
    LifeLedgerSync: {
      isConfigured: () => true,
      snapshotNow: async () => { if (opts && opts.failSnapshot) throw new Error("drive busy"); win.__snapshots = (win.__snapshots || 0) + 1; },
      onStatus() {},
      call: async (op, extra) => {
        const f = files[(extra && extra.source) || "me"];
        if (!f) throw new Error("Dropbox source 'wife' is not connected yet.");
        if (f.devices) {
          // several active devices: meta lists them all, latest downloads one by id
          const metas = f.devices.map((d, i) => ({ id: "d" + i, name: "Auto " + i, hash: d.hash, modified: new Date().toISOString() }));
          if (op === "spendingMeta") return { ok: true, source: (extra && extra.source) || "me", file: metas[0], files: metas };
          const d = f.devices[Number(String(extra.fileId).slice(1))];
          return { ok: true, source: (extra && extra.source) || "me", file: metas[0], data: d.bytes.toString("base64") };
        }
        const source = (opts && opts.oldGateway) ? undefined : ((extra && extra.source) || "me");
        // an outdated gateway ignores `source` and always answers with the first account
        const g = (opts && opts.oldGateway) ? files.me : f;
        if (op === "spendingMeta") return { ok: true, source, file: { name: "Auto", hash: g.hash } };
        return { ok: true, source, file: { name: "Auto", hash: g.hash }, data: g.bytes.toString("base64") };
      },
    },
    LifeLedgerApp: {
      getState: () => state,
      renderAll() {},
      saveData: async () => {},
    },
  };
  const ctx = {
    window: win, console, setInterval: () => 0, setTimeout: (opts && opts.setTimeout) || setTimeout, atob: (s) => Buffer.from(s, "base64").toString("binary"), confirm: () => true,
    localStorage: (() => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; })(), Date, Math, JSON, Promise, Uint8Array, Object, Error, String, Number, Array, Set, Map, RegExp,
    document: {
      hidden: false, activeElement: null, addEventListener() {}, querySelector: () => null,
      getElementById: getEl,
      createElement: () => ({}),
      head: { appendChild(el) { setTimeout(() => el.onload(), 0); } },
    },
  };
  // sql.js stand-in backed by node:sqlite
  win.initSqlJs = async () => ({
    Database: class {
      constructor(bytes) {
        this.file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "ll-db-")), "x.sqlite");
        fs.writeFileSync(this.file, Buffer.from(bytes));
        this.db = new DatabaseSync(this.file, { readOnly: true });
      }
      exec(q) {
        const stmt = this.db.prepare(q);
        const rows = stmt.all();
        if (!rows.length) return [];
        const columns = Object.keys(rows[0]);
        return [{ columns, values: rows.map((r) => columns.map((c) => r[c])) }];
      }
      close() { this.db.close(); }
    },
  });
  ctx.self = win;
  vm.createContext(ctx);
  vm.runInContext(read("spending-core.js"), ctx);
  win.LifeLedgerSpendingCore = ctx.LifeLedgerSpendingCore || win.LifeLedgerSpendingCore;
  vm.runInContext(read("spending-import.js"), ctx);
  win.__load();
  return { win, state, status, els, handlers, ls: ctx.localStorage };
}

(async () => {
  const mine = makeBackup([
    { amount: 100, date: day("2026-10-01"), name: "Milk", cat: 1 },
    { amount: 250, date: day("2026-10-02"), name: "Bus", cat: 2 },
  ]);
  const hers = makeBackup([
    { amount: 400, date: day("2026-10-03"), name: "Veg", cat: 1 },
    { amount: 999, date: day("2099-01-01"), name: "Future rent", cat: 2 }, // recurring, in the future
  ]);
  const h = harness({ me: { hash: "h1", bytes: mine }, wife: { hash: "w1", bytes: hers } });
  const run = () => h.win.LifeLedgerSpending.run({ manual: true });

  await run();
  const mineRows = h.state.expenses.filter((e) => e.id.startsWith("sp-"));
  const wifeRows = h.state.expenses.filter((e) => e.id.startsWith("spw-"));
  assert.strictEqual(mineRows.length, 2);
  assert.strictEqual(wifeRows.length, 1, "future-dated row is held back");
  assert.strictEqual(wifeRows[0].paidBy, "Wife");

  // Re-running adds nothing
  await run();
  assert.strictEqual(h.state.expenses.length, 3);

  // User resets all expenses in the app (stale remembered ids must not block a fresh import)
  h.state.expenses = [];
  await run();
  assert.strictEqual(h.state.expenses.filter((e) => e.id.startsWith("sp-")).length, 2, "mine re-imported after reset");
  assert.strictEqual(h.state.expenses.filter((e) => e.id.startsWith("spw-")).length, 1, "wife's re-imported after reset");
  assert.strictEqual(h.state.spendingImport.ids.length, 3, "ids not duplicated");

  // A single deleted row stays deleted
  h.state.expenses = h.state.expenses.filter((e) => e.amount !== 100);
  await run();
  assert.ok(!h.state.expenses.some((e) => e.amount === 100));

  // Wife earlier entered by hand: not duplicated; yours (tagged Me) never matched against hers
  const h2 = harness({ me: { hash: "h1", bytes: mine }, wife: { hash: "w1", bytes: hers } });
  h2.state.expenses = [
    { id: "exp-1", date: "2026-10-03", amount: 400, paidBy: "Wife", category: "Groceries" },
    { id: "exp-2", date: "2026-10-03", amount: 400, paidBy: "Me", category: "Groceries" },
  ];
  await h2.win.LifeLedgerSpending.run({ manual: true });
  assert.strictEqual(h2.state.expenses.filter((e) => e.id.startsWith("spw-")).length, 0, "her earlier manual entry absorbed the row");

  // Separate datasets: hers imports as Wife, yours as Me, even if one row matches
  const herOwn = makeBackup([
    { amount: 100, date: day("2026-10-01"), name: "Milk", cat: 1 }, // coincidentally same as mine
    { amount: 77, date: day("2026-10-04"), name: "Her own", cat: 1 },
    ...Array.from({ length: 30 }, (_, i) => ({ amount: 10 + i, date: day("2026-09-" + String((i % 27) + 1).padStart(2, "0")), name: "Her " + i, cat: 2 })),
  ]);
  const h4 = harness({ me: { hash: "h1", bytes: mine }, wife: { hash: "w2", bytes: herOwn } });
  await h4.win.LifeLedgerSpending.run({ manual: true });
  assert.strictEqual(h4.state.expenses.filter((e) => e.id.startsWith("sp-") && e.paidBy === "Me").length, 2);
  assert.strictEqual(h4.state.expenses.filter((e) => e.id.startsWith("spw-") && e.paidBy === "Wife").length, 32, "her rows are all hers, including the coincidental match");

  // An outdated gateway (ignores `source`) must NOT import your data as hers
  const h5 = harness({ me: { hash: "h1", bytes: mine }, wife: { hash: "w2", bytes: herOwn } }, { oldGateway: true });
  await h5.win.LifeLedgerSpending.run({ manual: true });
  assert.strictEqual(h5.state.expenses.filter((e) => e.id.startsWith("spw-")).length, 0);
  assert.strictEqual(h5.state.expenses.filter((e) => e.id.startsWith("sp-")).length, 2);
  assert.ok(/outdated/.test(h5.els.spendingSyncStatus.textContent), "user is told to update the gateway");

  // The same account linked twice (≥80% identical rows) is refused
  const bigMine = makeBackup(Array.from({ length: 40 }, (_, i) => ({ amount: 5 + i, date: day("2026-08-" + String((i % 27) + 1).padStart(2, "0")), name: "Row " + i, cat: 1 })));
  const h6 = harness({ me: { hash: "h1", bytes: bigMine }, wife: { hash: "w3", bytes: bigMine } });
  await h6.win.LifeLedgerSpending.run({ manual: true });
  assert.strictEqual(h6.state.expenses.filter((e) => e.id.startsWith("spw-")).length, 0);
  assert.strictEqual(h6.state.expenses.filter((e) => e.id.startsWith("sp-")).length, 40);

  // Earlier imports tagged "Both" are switched to "Me" once
  const h7 = harness({ me: { hash: "h1", bytes: mine } });
  const milkId = Core.rowsToExpenses([{ amount: 100, date: day("2026-10-01"), name: "Milk", category: "Groceries" }])[0].id;
  h7.state.expenses = [{ id: milkId, date: "2026-10-01", amount: 100, paidBy: "Both" }, { id: "exp-x", date: "2026-10-01", amount: 2, paidBy: "Both" }];
  h7.state.spendingImport = { ids: [milkId], file: "", importedAt: null };
  await h7.win.LifeLedgerSpending.run({ manual: false });
  assert.strictEqual(h7.state.expenses.find((e) => e.id === milkId).paidBy, "Me");
  assert.strictEqual(h7.state.expenses.find((e) => e.id === "exp-x").paidBy, "Both", "manual entries untouched");

  // Rebuild: wipes every expense (any origin, any duplicates) and imports both sources fresh
  const h8 = harness({ me: { hash: "h1", bytes: mine }, wife: { hash: "w2", bytes: herOwn } });
  await h8.win.LifeLedgerSpending.run({ manual: true });
  h8.state.expenses = h8.state.expenses.concat(h8.state.expenses.map((e) => ({ ...e, id: "exp-dup-" + e.id, paidBy: "Me" }))); // simulate CSV duplicates
  assert.strictEqual(h8.state.expenses.length, 68);
  await h8.win.LifeLedgerSpending.rebuild();
  assert.strictEqual(h8.win.__snapshots, 1, "snapshot taken first");
  assert.strictEqual(h8.state.expenses.length, 34, "exactly the two backups, no duplicates");
  assert.strictEqual(h8.state.expenses.filter((e) => e.paidBy === "Me").length, 2);
  assert.strictEqual(h8.state.expenses.filter((e) => e.paidBy === "Wife").length, 32);

  // Two active devices whose backups lag each other: rows from BOTH are imported, once each
  const devA = makeBackup([
    { amount: 100, date: day("2026-10-01"), name: "Milk", cat: 1 },
    { amount: 250, date: day("2026-10-02"), name: "Bus", cat: 2 },
    { amount: 40, date: day("2026-10-12"), name: "Only on A", cat: 1 },
  ]);
  const devB = makeBackup([
    { amount: 100, date: day("2026-10-01"), name: "Milk", cat: 1 },
    { amount: 250, date: day("2026-10-02"), name: "Bus", cat: 2 },
    { amount: 90, date: day("2026-10-13"), name: "Only on B (newest day)", cat: 1 },
  ]);
  const h9 = harness({ me: { devices: [{ hash: "a1", bytes: devA }, { hash: "b1", bytes: devB }] } });
  await h9.win.LifeLedgerSpending.run({ manual: true });
  const got = h9.state.expenses.filter((e) => e.id.startsWith("sp-")).map((e) => e.amount).sort((x, y) => x - y);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(got)), [40, 90, 100, 250], "rows from both devices, shared rows once");
  await h9.win.LifeLedgerSpending.run({ manual: true });
  assert.strictEqual(h9.state.expenses.filter((e) => e.id.startsWith("sp-")).length, 4, "re-running adds nothing");

  // Automatic checks: pick up new rows on their own, but throttled, and never while hidden or typing
  const devA2 = makeBackup([{ amount: 100, date: day("2026-10-01"), name: "Milk", cat: 1 }]);
  const files = { me: { hash: "x1", bytes: devA2 } };
  const h10 = harness(files);
  await h10.win.LifeLedgerSpending.run({ manual: true });          // first import (manual, confirmed)
  assert.strictEqual(h10.state.expenses.length, 1);
  files.me = { hash: "x2", bytes: makeBackup([
    { amount: 100, date: day("2026-10-01"), name: "Milk", cat: 1 },
    { amount: 55, date: day("2026-10-13"), name: "New today", cat: 1 },
  ]) };
  h10.ls.setItem("lifeLedgerSpendingLastCheck", "0");               // pretend the last check was long ago
  h10.win.LifeLedgerSpending.autoCheck();                           // not hidden, unlocked, due → imports
  await new Promise((r) => setTimeout(r, 300));
  assert.strictEqual(h10.state.expenses.length, 2, "automatic check imported the new row");
  files.me = { hash: "x3", bytes: makeBackup([
    { amount: 100, date: day("2026-10-01"), name: "Milk", cat: 1 },
    { amount: 55, date: day("2026-10-13"), name: "New today", cat: 1 },
    { amount: 12, date: day("2026-10-14"), name: "Even newer", cat: 1 },
  ]) };
  h10.win.LifeLedgerSpending.autoCheck();                           // inside the 30-minute throttle
  await new Promise((r) => setTimeout(r, 300));
  assert.strictEqual(h10.state.expenses.length, 2, "throttled: no second Dropbox check so soon");

  // ── Mirror: whatever the Spending app has is what Life Ledger has ──
  const two = makeBackup([{ amount: 100, date: day("2026-10-01"), name: "Milk", cat: 1 }, { amount: 250, date: day("2026-10-02"), name: "Bus", cat: 2 }, { amount: 75, date: day("2026-10-03"), name: "Tea", cat: 1 }]);
  const mf = { me: { hash: "m1", bytes: two } };
  const hm = harness(mf);
  await hm.win.LifeLedgerSpending.run({ manual: true });
  hm.state.expenses.push({ id: "exp-mine", date: "2026-10-04", amount: 9, paidBy: "Me", category: "Other", note: "typed by hand" });
  // In the Spending app: Milk edited (100 → 120), Bus deleted, Tea untouched
  mf.me = { hash: "m2", bytes: makeBackup([{ amount: 120, date: day("2026-10-01"), name: "Milk", cat: 1 }, { amount: 75, date: day("2026-10-03"), name: "Tea", cat: 1 }]) };
  await hm.win.LifeLedgerSpending.run({ manual: true });
  const amounts = hm.state.expenses.filter((e) => e.id.startsWith("sp-")).map((e) => e.amount).sort((a, b) => a - b);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(amounts)), [75, 120], "edit replaced the old row, deletion removed it");
  assert.ok(hm.state.expenses.some((e) => e.id === "exp-mine"), "what you typed in yourself is never removed");
  assert.strictEqual(hm.win.__snapshots, 1, "a restore point is saved before removing");
  assert.ok(/1 new expense, 2 removed/.test(hm.els.spendingSyncStatus.textContent), hm.els.spendingSyncStatus.textContent);
  assert.strictEqual(hm.state.spendingImport.ids.length, 2, "removed rows are forgotten, not remembered forever");
  // the deleted row comes back in the Spending app later → it is imported again
  mf.me = { hash: "m3", bytes: makeBackup([{ amount: 120, date: day("2026-10-01"), name: "Milk", cat: 1 }, { amount: 75, date: day("2026-10-03"), name: "Tea", cat: 1 }, { amount: 250, date: day("2026-10-02"), name: "Bus", cat: 2 }]) };
  await hm.win.LifeLedgerSpending.run({ manual: true });
  assert.strictEqual(hm.state.expenses.filter((e) => e.id.startsWith("sp-")).length, 3, "a row that reappears is added again");
  // an automatic check mirrors small changes too, silently
  mf.me = { hash: "m4", bytes: makeBackup([{ amount: 120, date: day("2026-10-01"), name: "Milk", cat: 1 }, { amount: 75, date: day("2026-10-03"), name: "Tea", cat: 1 }]) };
  hm.ls.setItem("lifeLedgerSpendingLastCheck", "0");
  hm.win.LifeLedgerSpending.autoCheck();
  await new Promise((r) => setTimeout(r, 300));
  assert.strictEqual(hm.state.expenses.filter((e) => e.id.startsWith("sp-")).length, 2, "automatic check removed the deleted row");

  // A deleted-here row stays deleted even though it is still in the backup (unchanged behaviour)
  const hd = harness({ me: { hash: "d1", bytes: two } });
  await hd.win.LifeLedgerSpending.run({ manual: true });
  hd.state.expenses = hd.state.expenses.filter((e) => e.amount !== 250);
  await hd.win.LifeLedgerSpending.run({ manual: true });
  assert.ok(!hd.state.expenses.some((e) => e.amount === 250));

  // A backup that looks incomplete never wipes your data (e.g. half the rows missing)
  const bigRows = Array.from({ length: 60 }, (_, i) => ({ amount: 10 + i, date: day("2026-09-" + String((i % 27) + 1).padStart(2, "0")), name: "Row " + i, cat: 1 }));
  const bf = { me: { hash: "b1", bytes: makeBackup(bigRows) } };
  const hb = harness(bf);
  await hb.win.LifeLedgerSpending.run({ manual: true });
  bf.me = { hash: "b2", bytes: makeBackup(bigRows.slice(0, 20)) };   // 40 rows "missing"
  await hb.win.LifeLedgerSpending.run({ manual: true });
  assert.strictEqual(hb.state.expenses.length, 60, "nothing removed from a suspiciously small backup");
  assert.ok(/incomplete/.test(hb.els.spendingSyncStatus.textContent), hb.els.spendingSyncStatus.textContent);

  // Many differences found by an automatic check wait for you; a manual check asks (confirm is yes in this test)
  const mid = Array.from({ length: 100 }, (_, i) => ({ amount: 10 + i, date: day("2026-08-" + String((i % 27) + 1).padStart(2, "0")), name: "M" + i, cat: 1 }));
  const mf2 = { me: { hash: "c1", bytes: makeBackup(mid) } };
  const hc = harness(mf2);
  await hc.win.LifeLedgerSpending.run({ manual: true });
  mf2.me = { hash: "c2", bytes: makeBackup(mid.slice(30)) };          // 30 rows gone (> 20 limit), 70 remain
  hc.ls.setItem("lifeLedgerSpendingLastCheck", "0");
  hc.win.LifeLedgerSpending.autoCheck();
  await new Promise((r) => setTimeout(r, 300));
  assert.strictEqual(hc.state.expenses.length, 100, "automatic check does not remove a large batch");
  assert.ok(/Import now/.test(hc.els.spendingSyncStatus.textContent));
  await hc.win.LifeLedgerSpending.run({ manual: true });
  assert.strictEqual(hc.state.expenses.length, 70, "after you confirm, the 30 are removed");

  // Re-sorting any number of expenses into other categories is followed at once, without asking
  const resort = { me: { hash: "r1", bytes: makeBackup(mid) } };
  const hr = harness(resort);
  await hr.win.LifeLedgerSpending.run({ manual: true });
  resort.me = { hash: "r2", bytes: makeBackup(mid.map((r, i) => (i < 50 ? { ...r, cat: 2 } : r))) };
  hr.ls.setItem("lifeLedgerSpendingLastCheck", "0");
  hr.win.LifeLedgerSpending.autoCheck();
  await new Promise((r) => setTimeout(r, 300));
  assert.strictEqual(hr.state.expenses.length, 100, "50 edits replace 50 old copies, nothing is counted twice");
  assert.strictEqual(hr.state.expenses.filter((e) => e.category === "Travel").length, 50);
  assert.strictEqual(hr.win.__snapshots, 1, "one restore point first");
  assert.ok(/50 removed/.test(hr.els.spendingSyncStatus.textContent), hr.els.spendingSyncStatus.textContent);
  // so are many changed amounts, as long as the backup is as big as before
  resort.me = { hash: "r2b", bytes: makeBackup(mid.map((r, i) => ({ ...r, cat: i < 50 ? 2 : 1, amount: i >= 60 ? r.amount + 1000 : r.amount }))) };
  hr.ls.setItem("lifeLedgerSpendingLastCheck", "0");
  hr.win.LifeLedgerSpending.autoCheck();
  await new Promise((r) => setTimeout(r, 300));
  assert.deepStrictEqual([hr.state.expenses.length, hr.state.expenses.filter((e) => e.amount > 1000).length], [100, 40], "40 changed amounts replace 40 old copies");
  resort.me = { hash: "r2c", bytes: makeBackup(mid.map((r, i) => (i < 50 ? { ...r, cat: 2 } : r))) };
  hr.ls.setItem("lifeLedgerSpendingLastCheck", "0");
  hr.win.LifeLedgerSpending.autoCheck();
  await new Promise((r) => setTimeout(r, 300));
  // edits together with too many vanished rows: the edits go through, the vanished ones wait for a yes
  resort.me = { hash: "r3", bytes: makeBackup(mid.slice(30).map((r) => ({ ...r, cat: r.amount < 50 ? 1 : 2 }))) };
  hr.ls.setItem("lifeLedgerSpendingLastCheck", "0");
  hr.win.LifeLedgerSpending.autoCheck();
  await new Promise((r) => setTimeout(r, 300));
  assert.strictEqual(hr.state.expenses.length, 100, "70 in the backup and the 30 that wait");
  assert.ok(/30 expenses are gone/.test(hr.els.spendingSyncStatus.textContent), hr.els.spendingSyncStatus.textContent);

  // A device whose backup went missing must not look like "everything there was deleted"
  const da = makeBackup([{ amount: 100, date: day("2026-10-01"), name: "Milk", cat: 1 }, { amount: 40, date: day("2026-10-12"), name: "Only on A", cat: 1 }]);
  const db2 = makeBackup([{ amount: 100, date: day("2026-10-01"), name: "Milk", cat: 1 }, { amount: 90, date: day("2026-10-13"), name: "Only on B", cat: 1 }]);
  const mfd = { me: { devices: [{ hash: "a1", bytes: da }, { hash: "b1", bytes: db2 }] } };
  const hdv = harness(mfd);
  await hdv.win.LifeLedgerSpending.run({ manual: true });
  mfd.me = { devices: [{ hash: "a2", bytes: da }] };                 // device B stopped backing up
  await hdv.win.LifeLedgerSpending.run({ manual: true });
  assert.strictEqual(hdv.state.expenses.length, 3, "rows that only device B had are kept");
  assert.ok(/missing/.test(hdv.els.spendingSyncStatus.textContent), hdv.els.spendingSyncStatus.textContent);

  // If the restore point cannot be saved, nothing is removed
  const sf = { me: { hash: "s1", bytes: two } };
  const hs = harness(sf, { failSnapshot: true });
  await hs.win.LifeLedgerSpending.run({ manual: true });
  sf.me = { hash: "s2", bytes: makeBackup([{ amount: 100, date: day("2026-10-01"), name: "Milk", cat: 1 }]) };
  await hs.win.LifeLedgerSpending.run({ manual: true });
  assert.strictEqual(hs.state.expenses.length, 3);
  assert.ok(/restore point/.test(hs.els.spendingSyncStatus.textContent));
  // … and the very next check tries the same backup again
  hs.win.LifeLedgerSync.snapshotNow = async () => {};
  hs.ls.setItem("lifeLedgerSpendingLastCheck", String(Date.now() - 4 * 60000));   // four minutes later
  hs.win.LifeLedgerSpending.autoCheck();
  await new Promise((r) => setTimeout(r, 300));
  assert.strictEqual(hs.state.expenses.length, 1, "removed as soon as the restore point works");

  // ── Google slow or dropping a request: asked again by itself, and never shown as a raw technical error ──
  const named = (name, msg) => Object.assign(new Error(msg || "signal is aborted without reason"), { name });
  const flaky = (fail) => {
    const waits = [];   // every wait the app asks for; the one-minute follow-up is kept aside so the test can fire it
    const later = [];
    const h = harness({ me: { hash: "f1", bytes: mine }, wife: { hash: "fw", bytes: hers } }, { setTimeout: (fn, ms) => {
      waits.push(ms || 0);
      if (ms >= 60000) { later.push(fn); return 0; }
      return setTimeout(fn, 0);
    } });
    const real = h.win.LifeLedgerSync.call;
    const calls = [];
    h.win.LifeLedgerSync.call = async (op, extra, timeoutMs) => {
      calls.push({ op, source: extra.source, timeoutMs });
      const err = fail(op, extra.source, calls);
      if (err) throw err;
      return real(op, extra);
    };
    return { h, calls, waits, later, text: () => h.els.spendingSyncStatus.textContent, mine: () => h.state.expenses.filter((e) => e.id.startsWith("sp-")).length };
  };

  for (const e of [named("AbortError"), named("TimeoutError"), named("TypeError"), named("SyntaxError"), new Error("Gateway HTTP 503"), new Error("Gateway HTTP 429")]) {
    for (const where of ["spendingMeta", "spendingLatest"]) {
      let left = 2;
      const f = flaky((op, src) => (op === where && src === "me" && left-- > 0 ? e : null));
      await f.h.win.LifeLedgerSpending.run({ manual: true });
      assert.strictEqual(f.mine(), 2, where + " " + e.name + " twice, then an answer: the expenses still arrive");
      assert.ok(!/failed|in time/.test(f.text()), f.text());
      assert.strictEqual(f.later.length, 0, "no follow-up needed");
      assert.ok(f.calls.every((c) => c.timeoutMs === 60000), "Google gets a full minute to answer");
      assert.deepStrictEqual(f.waits.filter((w) => w >= 1000), [2000, 4000], "a short, growing pause between tries");
    }
  }

  // No answer at all: three tries, plain words, her side still runs, and a fresh check one minute later brings the rows
  let down = true;
  const out = flaky((op, src) => (down && src === "me" ? named("AbortError") : null));
  await out.h.win.LifeLedgerSpending.run({ manual: true });
  assert.strictEqual(out.calls.filter((c) => c.source === "me").length, 3);
  assert.ok(/Google did not answer in time, trying again by itself/.test(out.text()) && !/signal|aborted/.test(out.text()), out.text());
  assert.ok(out.h.state.expenses.some((e) => e.id.startsWith("spw-")), "her expenses are not held up by mine");
  assert.strictEqual(out.later.length, 1);
  out.h.state.expenses.push({ id: "sp-old", amount: 1, date: "2026-09-01", paidBy: "Me" });   // an automatic check needs an earlier import
  out.h.state.spendingImport.ids.push("sp-old");
  down = false;
  out.later.shift()();
  await new Promise((r) => setTimeout(r, 300));
  assert.ok(out.h.state.expenses.some((e) => e.amount === 250), "the follow-up check brought them in: " + out.text());
  assert.strictEqual(out.later.length, 0, "and then stops");

  // Down for long: three quick follow-ups, then only the normal timer
  const long = flaky((op, src) => (src === "me" ? named("AbortError") : null));
  await long.h.win.LifeLedgerSpending.run({ manual: false });
  for (let i = 0; i < 3; i++) { assert.strictEqual(long.later.length, 1, "follow-up " + (i + 1)); long.later.shift()(); await new Promise((r) => setTimeout(r, 120)); }
  assert.strictEqual(long.later.length, 0, "no endless hammering");

  // A real refusal is not repeated
  const no = flaky((op, src) => (src === "me" ? new Error("unauthorized") : null));
  await no.h.win.LifeLedgerSpending.run({ manual: true });
  assert.strictEqual(no.calls.filter((c) => c.source === "me").length, 1);
  assert.ok(/failed: unauthorized/.test(no.text()), no.text());
  assert.strictEqual(no.later.length, 0);

  // The real sync client hands the time limit to the request; without one it leaves the limit to script-gate.js
  const inits = [];
  const w = { addEventListener() {} };
  const cx = vm.createContext({ window: w, document: { addEventListener() {} }, AbortSignal, JSON, Error, Date, localStorage: { getItem: () => "https://example.test/exec" },
    fetch: async (u, init) => { inits.push(init); return { ok: true, json: async () => ({ ok: true }) }; } });
  vm.runInContext(read("sync-client.js"), cx);
  w.LifeLedgerSync.init({ getToken: () => "t" });
  await w.LifeLedgerSync.call("spendingMeta", { source: "me" }, 60000);
  await w.LifeLedgerSync.call("spendingMeta", { source: "me" });
  assert.ok(inits[0].signal instanceof AbortSignal && !("signal" in inits[1]));

  console.log("spending-import tests passed");
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
