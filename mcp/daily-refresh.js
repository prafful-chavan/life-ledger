/**
 * Keeps two things current without any device being open (called by the nightly balance sync and the morning brief):
 *   expenses   the newest Spending-app backup of each person in Dropbox, read through the gateway, same rules as the app
 *   fund NAVs  AMFI's official daily list (mfapi.in, which the app reads, can stop updating for days)
 * plan functions are pure. One guarded write; each half fails on its own, and a failure never stops the caller.
 * Nothing here guesses: a backup that looks incomplete, or many rows that differ, is reported and left for the household.
 */
const fs = require("node:fs"), path = require("node:path");
const Core = require("../spending-core.js");
const AMFI_URL = "https://portal.amfiindia.com/spages/NAVAll.txt";
const AMFI_HISTORY_URL = "https://portal.amfiindia.com/DownloadNAVHistoryReport_Po.aspx";   // ?frmdt=23-Dec-2026&todt=30-Dec-2026
const HISTORY_DAYS = 12;   // long enough to reach the working day before, over any run of holidays
const MAX_NAV_MOVE = 0.15;   // a bigger move than this since the last NAV is not believed
const SOURCES = [
  { key: "me", name: "Prafful", paidBy: "Me", idPrefix: "sp-", poolFilter: (e) => !/wife/i.test(e.paidBy || "") },
  { key: "wife", name: "Archana", paidBy: "Wife", idPrefix: "spw-", poolFilter: (e) => /wife/i.test(e.paidBy || "") },
];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const NAV_FIELDS = ["currentValue", "latestNav", "navDate", "navFetchedAt", "prevNav"];

/** "24-12-2026" -> days since 1970; NaN when it is not a date. */
const dayNo = (d) => { const m = /^(\d\d)-(\d\d)-(\d{4})$/.exec(String(d || "")); return m ? Date.UTC(+m[3], m[2] - 1, +m[1]) / 864e5 : NaN; };
const weekday = (n) => new Date(n * 864e5).getUTCDay();
/** Monday-to-Friday days after `from` up to and including `to`. */
function weekdaysBetween(from, to) { let c = 0; for (let n = from + 1; n <= to; n++) { const w = weekday(n); if (w && w !== 6) c++; } return c; }

/** AMFI's list: Scheme Code;ISIN;ISIN;Name;...;Net Asset Value;Date (the columns between have changed over the years). */
function parseAmfi(text) {
  const out = new Map();
  for (const line of String(text || "").split("\n")) {
    const p = line.trim().split(";");
    if (p.length < 6 || !/^\d+$/.test(p[0])) continue;
    const m = /^(\d\d)-([A-Za-z]{3})-(\d{4})$/.exec(p[p.length - 1].trim()), mon = m ? MONTHS.indexOf(m[2].toLowerCase()) : -1, nav = Number(p[p.length - 2]);
    if (mon >= 0 && nav > 0) out.set(Number(p[0]), { nav, date: `${m[1]}-${String(mon + 1).padStart(2, "0")}-${m[3]}` });
  }
  return out;
}

/** AMFI's history report: the same kind of rows as the daily list, one per scheme per day. -> Map(code, [{ nav, date }]) */
function parseAmfiHistory(text) {
  const out = new Map();
  for (const line of String(text || "").split("\n")) for (const [code, a] of parseAmfi(line)) { if (!out.has(code)) out.set(code, []); out.get(code).push(a); }
  return out;
}
const historyUrl = (base, now) => { const f = (t) => { const d = new Date(t + 5.5 * 3600e3), m = MONTHS[d.getUTCMonth()]; return `${String(d.getUTCDate()).padStart(2, "0")}-${m[0].toUpperCase()}${m.slice(1)}-${d.getUTCFullYear()}`; }; return `${base}?frmdt=${f(now - HISTORY_DAYS * 864e5)}&todt=${f(now)}`; };

/** Fills a missing previous-day price: the official NAV of the last day before the one shown. A price already there is kept. */
function fillPrevNavs(funds, history) {
  const filled = new Set();
  const rows = (funds || []).map((r) => {
    const code = parseInt(r.schemeCode || r.amfiCode, 10), day = dayNo(r.navDate), nav = Number(r.latestNav);
    if (Number(r.prevNav) > 0 || !(nav > 0) || !Number.isFinite(day)) return r;
    let p = null; for (const a of history.get(code) || []) { const n = dayNo(a.date); if (n < day && (!p || n > dayNo(p.date))) p = a; }
    if (!p || Math.abs(nav / p.nav - 1) > MAX_NAV_MOVE) return r;
    filled.add(code); return { ...r, prevNav: p.nav };
  });
  return { rows, filled: filled.size };
}

function planNavs(funds, amfi, { now, today }) {
  const limit = Date.parse(today) / 864e5, done = new Set(), refused = new Set(); let newest = "";
  const rows = (funds || []).map((r) => {
    const code = parseInt(r.schemeCode || r.amfiCode, 10), a = amfi.get(code), old = Number(r.latestNav);
    if (!a || !(dayNo(a.date) <= limit) || dayNo(a.date) <= dayNo(r.navDate)) return r;
    if (old > 0 && Math.abs(a.nav / old - 1) > MAX_NAV_MOVE) { refused.add(r.fundName); return r; }
    done.add(code); if (!newest || dayNo(a.date) > dayNo(newest)) newest = a.date;
    // the "today" change needs the NAV of the working day just before; after a longer gap that is not known, so it is left blank
    const next = weekdaysBetween(dayNo(r.navDate), dayNo(a.date)) === 1;
    return { ...r, latestNav: a.nav, navDate: a.date, navFetchedAt: now, prevNav: next && old > 0 ? old : null, currentValue: Number(r.units || 0) * a.nav };
  });
  return { rows, updated: done.size, newest, refused: [...refused] };
}

/** files: the backup's own list, incoming: its rows. The same decisions the app's import takes, minus the questions it can ask. */
function planExpenses(data, src, files, incoming, { today, at }) {
  const imp = data.spendingImport || { ids: [], file: "", importedAt: null }, expenses = data.expenses || [], sources = imp.sources || {};
  const mine = expenses.filter((e) => String(e.id).startsWith(src.idPrefix)), out = { name: src.name, added: 0, removed: 0, waiting: 0, why: "" };
  if (!mine.length) return { ...out, why: "never imported in the app yet" };   // the first import is the household's to start
  const fileKey = files.map((f) => f.hash).sort().join("+");
  if (src.key !== "me" && (fileKey === sources.meFileHash || Core.overlapRatio(incoming, (imp.ids || []).filter((id) => id.startsWith("sp-"))) >= 0.8)) return { ...out, why: "this backup is the other person's" };
  const plan = Core.planImport(expenses, incoming, [...new Set([...(imp.ids || []), ...mine.map((e) => e.id)])], { matchExisting: true, poolFilter: src.poolFilter, today });
  const rem = Core.planRemovals(expenses, incoming, src.idPrefix), had = src.key === "me" ? sources.meDevices : (sources.wife || {}).devices;
  let gone = new Set();
  if (rem.stale.length) {
    if (had && files.length < had) out.why = "a device's backup is missing";
    else if (rem.tooFewRows) out.why = "the backup looks incomplete";
    else {
      if (rem.large) out.why = "many rows are gone from the backup, so the household decides";
      gone = new Set(rem.auto.map((e) => e.id));   // old copies of edited rows always go; a few deletions too
    }
    out.waiting = rem.stale.length - gone.size;
  }
  out.added = plan.toAdd.length; out.removed = gone.size;
  out.app = mine.length + out.added - out.removed; out.backup = incoming.filter((e) => e.date <= today).length;
  const held = new Set(mine.map((e) => e.id).concat(plan.toAdd.map((e) => e.id)));
  out.absent = incoming.filter((e) => e.date <= today && !held.has(e.id)).length;   // e.g. deleted by hand in Life Ledger only
  out.savedAt = files.map((f) => f.modified || "").sort().pop();
  if (!plan.handledIds.length && !gone.size) return out;
  const next = { ...imp, ids: (imp.ids || []).filter((id) => !gone.has(id)).concat(plan.handledIds) };
  if (src.key === "me") Object.assign(next, { file: fileKey, importedAt: at, sources: { ...sources, meFileHash: fileKey, meDevices: files.length } });
  else next.sources = { ...sources, wife: { file: fileKey, importedAt: at, devices: files.length } };
  return { ...out, data: { ...data, expenses: expenses.filter((e) => !gone.has(e.id)).concat(plan.toAdd), spendingImport: next } };
}

/** Only imported expense rows may come or go, only price fields may move on a fund, nothing else may change. */
function onlyRefreshed(before, after) {
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (k === "spendingImport" || eq(before[k], after[k])) continue;
    if (k === "mutualFunds") {
      const bare = (r) => { const c = { ...r }; for (const f of NAV_FIELDS) delete c[f]; return c; };
      if (!Array.isArray(after[k]) || after[k].length !== before[k].length || !after[k].every((r, i) => eq(bare(r), bare(before[k][i])))) return false;
    } else if (k === "expenses") {
      const b = new Map(before[k].map((e) => [e.id, e])), a = new Map(after[k].map((e) => [e.id, e])), imported = (id) => /^spw?-/.test(String(id));
      if (a.size !== after[k].length) return false;
      for (const [id, e] of a) if (b.has(id) ? !eq(e, b.get(id)) : !imported(id)) return false;
      for (const id of b.keys()) if (!a.has(id) && !imported(id)) return false;
    } else return false;
  }
  return true;
}

async function readBackup(gateway, SQL, query, src) {
  const meta = await gateway("spendingMeta", { source: src.key });
  if (meta.source !== src.key && src.key !== "me") throw new Error("the gateway answered for another person");
  const files = meta.files && meta.files.length ? meta.files : [meta.file], byId = new Map();
  for (const f of files) {
    const got = await gateway("spendingLatest", { source: src.key, fileId: f.id }), db = new SQL.Database(Buffer.from(got.data, "base64"));
    let rows = []; try { const r = db.exec(query)[0]; if (r) rows = r.values.map((v) => Object.fromEntries(r.columns.map((c, i) => [c, v[i]]))); } finally { db.close(); }
    for (const e of Core.rowsToExpenses(rows, { paidBy: src.paidBy, idPrefix: src.idPrefix })) if (!byId.has(e.id)) byId.set(e.id, e);
  }
  return { files, rows: [...byId.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)) };
}

async function openSql() {
  const dir = path.join(__dirname, "../vendor/sqljs-1.8.0/");
  // the one query, kept in the app's importer so both read the backup the same way
  const m = /const QUERY =\s*((?:"[^"]*"(?:\s*\+\s*)?)+);/.exec(fs.readFileSync(path.join(__dirname, "../spending-import.js"), "utf8"));
  if (!m) throw new Error("the backup query was not found");
  return { SQL: await require(dir + "sql-wasm.js")({ locateFile: (f) => dir + f }), query: [...m[1].matchAll(/"([^"]*)"/g)].map((x) => x[1]).join("") };
}

async function refresh({ gatewayUrl, password, fetchImpl = fetch, now = Date.now(), log = console.log, dry = false, amfiUrl = AMFI_URL, historyBase = AMFI_HISTORY_URL }) {
  const V = require("./vault-client.js"), token = await V.authToken(password), today = new Date(now + 5.5 * 3600e3).toISOString().slice(0, 10);
  const gateway = async (op, extra) => {
    let last;
    for (let i = 0; i < 3; i++) { try { const j = JSON.parse(await (await V.postFollow(gatewayUrl, JSON.stringify({ op, token, ...extra }), fetchImpl, V.ANSWER_MS)).text()); if (j.ok) return j; last = j.error; } catch (e) { last = e.message; } }
    throw new Error(last || "the gateway did not answer");
  };
  const amfi = (async () => { const r = await fetchImpl(amfiUrl, { signal: AbortSignal.timeout(45000) }); if (!r.ok) throw new Error("HTTP " + r.status); const m = parseAmfi(await r.text()); if (m.size < 1000 && !dry && amfiUrl === AMFI_URL) throw new Error("the list looks incomplete"); return m; })().catch((e) => { log(`fund prices: AMFI could not be read (${e.message})`); return null; });
  const history = (async () => { const r = await fetchImpl(historyUrl(historyBase, now), { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error("HTTP " + r.status); return parseAmfiHistory(await r.text()); })().catch((e) => { log(`fund prices: the day before could not be read (${e.message})`); return null; });
  const sql = await openSql().catch((e) => { log(`expenses: ${e.message}`); return null; });
  const backups = await Promise.all(SOURCES.map((s) => (sql ? readBackup(gateway, sql.SQL, sql.query, s).catch((e) => { log(`${s.name} expenses: could not be read (${e.message})`); return null; }) : null)));
  const navs = await amfi, past = await history; let last, saved = false;
  const make = (before) => {
    let data = before; last = { spend: [], nav: null };
    SOURCES.forEach((s, i) => { if (!backups[i]) return; const p = planExpenses(data, s, backups[i].files, backups[i].rows, { today, at: new Date(now).toISOString() }); if (p.data) data = p.data; last.spend.push(p); });
    if (navs) { last.nav = planNavs(data.mutualFunds, navs, { now, today }); if (last.nav.updated) data = { ...data, mutualFunds: last.nav.rows }; }
    if (past) { const f = fillPrevNavs(data.mutualFunds, past); last.filled = f.filled; if (f.filled) data = { ...data, mutualFunds: f.rows }; }
    const waiting = last.spend.reduce((t, p) => t + p.waiting, 0), imp = data.spendingImport;
    if (imp && last.spend.length === SOURCES.length && (imp.waiting || 0) !== waiting) data = { ...data, spendingImport: { ...imp, waiting } };
    // what the evening health check reads: does each person's app match, and is the phone still backing up?
    if (data.spendingImport) {
      const seen = { ...(data.spendingImport.seen || {}) };
      for (const p of last.spend) if (p.savedAt) seen[p.name] = { savedAt: p.savedAt, absent: p.absent };
      if (JSON.stringify(seen) !== JSON.stringify(data.spendingImport.seen || {})) data = { ...data, spendingImport: { ...data.spendingImport, seen } };
    }
    return data === before ? null : data;
  };
  if (dry) make((await V.fetchState({ gatewayUrl, password, fetchImpl })).data);
  else {
    const willRemove = make((await V.fetchState({ gatewayUrl, password, fetchImpl })).data) && last.spend.some((p) => p.removed);
    if (willRemove) await gateway("snapshotNow");   // a restore point before any row is removed; without it nothing is written
    const r = await V.updateWith({ gatewayUrl, password, fetchImpl, now, make, guard: onlyRefreshed, expectCount: (b) => V.countEntries(b) + last.spend.reduce((t, p) => t + p.added - p.removed, 0) });
    saved = !r.unchanged;
  }
  for (const p of last.spend) log(`${p.name} expenses: ${p.added} new, ${p.removed} removed${p.waiting ? `, ${p.waiting} waiting (${p.why})` : p.why ? ` (${p.why})` : ""}${p.backup === undefined ? "" : p.app === p.backup ? `; app and Dropbox both have ${p.app}` : `; app has ${p.app}, Dropbox has ${p.backup}`}`);
  if (last.nav) log(`fund prices: ${last.nav.updated ? `${last.nav.updated} funds moved to ${last.nav.newest}` : "already the newest"}${last.nav.refused.length ? `; not believed: ${last.nav.refused.join(", ")}` : ""}`);
  if (last.filled) log(`fund prices: the day before was missing for ${last.filled} funds, now filled`);
  log(dry ? "Dry run, nothing saved." : saved ? "Saved to the vault." : "Nothing to save.");
  return last;
}

/** For the callers: never throws and never takes more than two minutes. */
async function safely(login, log = console.log) {
  let t; const limit = new Promise((_, no) => { t = setTimeout(() => no(new Error("took too long")), 120000); });
  try { return await Promise.race([refresh({ ...login, log }), limit]); } catch (e) { log(`Expenses and fund prices were not refreshed: ${e.message}`); return null; } finally { clearTimeout(t); }
}

module.exports = { parseAmfi, parseAmfiHistory, historyUrl, fillPrevNavs, planNavs, planExpenses, onlyRefreshed, weekdaysBetween, dayNo, refresh, safely, SOURCES };

if (require.main === module) {
  const { gatewayUrl, password } = require("./cloud-common.js").login(process.env);
  refresh({ gatewayUrl, password, dry: process.argv.includes("--dry-run") }).then(() => process.exit(0), (e) => { console.error(e.message); process.exit(1); });
}
