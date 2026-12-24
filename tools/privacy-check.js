#!/usr/bin/env node
/**
 * Stops private data from being published. The GitHub repository and the live site are PUBLIC.
 *   node tools/privacy-check.js            shapes only: PAN, Aadhaar, phone, email, keys, Drive files, home folders (also runs in CI)
 *   node tools/privacy-check.js --private  also compares every file with the household's own vault (this Mac only; runs before each push)
 * The private list is read from the vault each time, kept in memory and never written anywhere. A finding names the file, the line
 * and the kind of data, never the value itself.
 */
const fs = require("fs"), path = require("path");
const { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, "..");
const TEXT = /\.(js|mjs|json|md|html|css|gs|sh|yml|yaml|txt|csv|webmanifest)$|^\.githooks\/|^\.gitignore$/;
const SKIP = /^(vendor|icons)\/|^(package-lock|version-lock)\.json$|^tools\/privacy-allow\.json$/;

const SHAPES = [
  ["PAN", /\b[A-Z]{3}[PCHFT][A-Z]\d{4}[A-Z]\b/g],
  ["Aadhaar", /(?<![\d.,-])[2-9]\d{3}[ -]\d{4}[ -]\d{4}(?![\d-])/g],
  ["phone number", /(?:\+91[- ]?|(?<![\w.]))[6-9]\d{9}(?![\w.])/g],
  ["email address", /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g],
  ["home folder path", /\/Users\/(?!you\b|name\b|user\b)[A-Za-z][\w.-]*/g],
  ["birth year", /\(b\. ?(?:19|20)\d\d\)/g],
  ["Google file", /(?:docs|drive)\.google\.com\/[\w/]*\/d\/[\w-]{20,}|["'`]1[A-Za-z0-9_-]{32,43}["'`]/g],
  ["gateway address", /script\.google\.com\/macros\/s\/[\w-]{20,}/g],
  ["secret key", /AIza[0-9A-Za-z_-]{35}|\bsk-[A-Za-z0-9_-]{20,}|\bgh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|xox[abpr]-[\w-]{10,}|AKIA[0-9A-Z]{16}|GOCSPX-[\w-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY/g],
  ["card number", /(?<!\d)[2-6]\d{3}[Xx*]{8}(?!0000|1111|2222)\d{4}(?!\d)/g],
];
// Published addresses and obvious examples
const FINE = [/@(?:[\w-]+\.)*example\.(?:com|org)$/i, /@(?:x|y|evil|b|d|c|domain|company)\.com$/i, /@[\w-]+\.internal$/i, /@(?:users\.noreply\.github|anthropic)\.com$/i,
  /@(?:[\w-]+\.)*(?:bank\.in|sbicard\.com|zerodha\.com|aubank\.in|sbi\.co\.in|groww\.in|indmoney\.com|upstox\.com|icicibank\.com|yesbank\.in)$/i,
  /@(?:[\w-]+\.)*gserviceaccount\.com$/i, /^(?:git|token|user|x-access-token|oauth2accesstoken)@/i,
  /^\+?(?:91[- ]?)?(9876543210|99999\d{5})$/, /example/i, /^sk-or-v1-test/, /^["'`]?1A{4}/];

const lineOf = (text, i) => { let n = 1; for (let p = text.indexOf("\n"); p >= 0 && p < i; p = text.indexOf("\n", p + 1)) n++; return n; };

/** Private-looking text in one file: [{ kind, line }]. */
function findShapes(text) {
  const out = [];
  for (const [kind, re] of SHAPES) for (const m of text.matchAll(re)) if (!FINE.some((f) => f.test(m[0]))) out.push({ kind, line: lineOf(text, m.index) });
  return out;
}

/** What the vault holds that must never appear in a public file: exact figures and names. */
function markersFrom(state) {
  const nums = [], units = new Set(), words = new Map();
  const NOT_PRIVATE = new Set(["id", "date", "time", "timestamp", "at", "importedAt", "fetchedAt", "navFetchedAt", "avFetchedAt", "latestNav", "prevNav", "currentPrice", "prevClose", "schemeCode", "sizeKb", "brokerUid", "updatedAt", "price", "dayChange"]);
  const digits = (s) => s.replace(/\D/g, "").replace(/^0+|0+$/g, "").length;
  const num = (v) => {
    v = Math.abs(v); if (!Number.isFinite(v) || !v) return;
    if (v >= 10000 && v < 1e10 && Math.round(v) % 50 && !/^12345/.test(String(v))) nums.push(v);
    if (v % 1) for (let d = 2; d <= 8; d++) { const x = String(+v.toFixed(d)); if (digits(x) >= 5 && x.includes(".")) units.add(x); }
  };
  const walk = (v) => { if (typeof v === "number") num(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object") for (const k in v) if (!NOT_PRIVATE.has(k)) walk(v[k]); };
  for (const [k, v] of Object.entries(state || {})) if (!["taxRules", "ruleSettings", "fx", "goldPrice"].includes(k)) walk(v);
  const word = (s, kind, min) => { s = String(s || "").trim().toLowerCase(); if (s.length >= min) words.set(s, kind); };
  const list = (k) => (Array.isArray(state && state[k]) ? state[k] : []);
  const GENERIC = /^(emergency fund|mutual fund portfolio|home|car|retirement)$/i, LISTED = /^(tcs|infosys|wipro|salary|accenture)$/i;
  for (const d of list("documents")) { word(String(d.id || "").replace("doc:", ""), "Drive file", 20); word(d.name, "document name", 16); }
  for (const g of list("goals")) if (!GENERIC.test(String(g.name).trim())) word(g.name, "goal", 10);
  for (const i of list("income")) if (!LISTED.test(String(i.organization || "").trim())) word(i.organization, "employer", 6);
  for (const e of list("expenses")) word(e.note, "expense note", 24);
  for (const t of list("tasks")) word(t.text, "task", 16);
  for (const x of list("taxFamily")) for (const f of ["from", "to"]) if (!/^(me|wife|other)$/i.test(String(x[f] || "").trim())) word(x[f], "family name", 5);
  const people = (state && state.people) || {}, days = [((state && state.taxProfile) || {}).marriageDate, ...Object.values(people).map((x) => x && (x.dob || x.birthDate))];
  for (const d of days) word(/^\d{4}-\d\d-\d\d/.test(String(d || "")) ? String(d).slice(0, 10) : "", "personal date", 10);
  nums.sort((a, b) => a - b);
  return { nums, units, words };
}

function findPrivate(text, m) {
  const out = [], near = (x) => { let a = 0, z = m.nums.length; while (a < z) { const k = (a + z) >> 1; if (m.nums[k] < x - 0.51) a = k + 1; else z = k; } return a < m.nums.length && m.nums[a] <= x + 0.51; };
  for (const h of text.matchAll(/(?<![\w.#])\d[\d,]*(?:\.\d+)?(?![\w%])/g)) {
    const v = Number(h[0].replace(/,/g, ""));
    if ((v >= 10000 && Math.round(v) % 50 && near(v)) || (h[0].includes(".") && m.units.has(String(v)))) out.push({ kind: "a figure from the vault", line: lineOf(text, h.index), value: String(v) });
  }
  const low = text.toLowerCase();
  for (const [w, kind] of m.words) for (let i = low.indexOf(w); i >= 0; i = low.indexOf(w, i + 1)) out.push({ kind, line: lineOf(text, i), value: w });
  return out;
}

function files() {
  let list;
  try { list = execFileSync("git", ["-C", ROOT, "ls-files", "-z"], { maxBuffer: 1e8 }).toString().split("\0").filter(Boolean); } catch { list = []; }
  return list.filter((f) => TEXT.test(f) && !SKIP.test(f) && fs.existsSync(path.join(ROOT, f)) && fs.lstatSync(path.join(ROOT, f)).isFile());
}

module.exports = { findShapes, markersFrom, findPrivate, files, ROOT };

if (require.main === module) (async () => {
  const found = [];
  let markers = null;
  if (process.argv.includes("--private")) {
    try {
      const V = require("../mcp/vault-client.js"), K = require("../mcp/keychain.js");
      const cfg = JSON.parse(fs.readFileSync(path.join(require("os").homedir(), ".life-ledger-mcp", "config.json"), "utf8"));
      const r = await V.fetchState({ gatewayUrl: cfg.gatewayUrl, password: K.read() });
      markers = markersFrom(r.data);
    } catch (e) { console.error("privacy-check: the vault could not be read (" + (e && e.message) + "), so the comparison with your own data was NOT done."); process.exit(2); }
    if (markers.nums.length < 100 || markers.words.size < 100) { console.error("privacy-check: the vault looks empty, so the comparison was NOT done."); process.exit(2); }
  }
  // Coincidences looked at by a person: "file|value"
  const allow = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, "privacy-allow.json"), "utf8")));
  const list = files();
  if (!list.length) { console.error("privacy-check: no files to check."); process.exit(2); }
  for (const f of list) {
    const t = fs.readFileSync(path.join(ROOT, f), "utf8");
    for (const x of findShapes(t)) found.push(`${f}:${x.line}  ${x.kind}`);
    if (markers) for (const x of findPrivate(t, markers)) if (!allow.has(f + "|" + x.value)) found.push(`${f}:${x.line}  ${x.kind}`);
  }
  if (found.length) { console.error("privacy-check: BLOCKED. This looks private and the repository is public:\n  " + [...new Set(found)].join("\n  ")); process.exit(1); }
  console.log(`privacy-check: ${list.length} files clean${markers ? " (also compared with your own data)" : ""}.`);
})();
