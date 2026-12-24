/**
 * Reads every line of every card statement from the credit card workbook and seals them for Google Drive. Pure except seal().
 * Same encryption as the vault and the vault's own salt, so the open app can read the file with the key it already holds.
 */
const L = require("../card-lines-core.js");
const X = require("./xlsx-read.js");
const { day, cardName } = require("./cards-load.js");
const V = require("./vault-client.js");

const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
/** ISO, "03 Sep 2024", "03 Sep 24" or an Excel day number → YYYY-MM-DD, or "". */
const dayOf = (v) => {
  const t = String(v == null ? "" : v).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  const m = /^(\d{1,2})[ -]([A-Za-z]{3})[ -](\d{2}|\d{4})$/.exec(t);
  if (m && MON[m[2].toLowerCase()]) return `${m[3].length === 2 ? "20" + m[3] : m[3]}-${String(MON[m[2].toLowerCase()]).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return day(t);
};
const num = (v) => { const x = Number(v); return v === "" || v == null || !Number.isFinite(x) ? null : x; };

/** Per-card tabs: A stmt month, B stmt serial, C txn date, D text, E amount, F Dr/Cr, G type, H category, I signed. */
function fromCardTab(rows, card) {
  const out = [];
  for (const r of rows) {
    const date = dayOf(r[2]), stmt = dayOf(r[1]), amount = num(r[8]);
    if (!date || !stmt || amount == null) continue;
    out.push({ card, stmt, date, text: r[3], kind: r[6], category: r[7], amount });
  }
  return out;
}
/** SBI tab: A stmt month (YYYY-MM), B txn date, C text, D amount, E Dr/Cr, F category, G signed. Statement date comes from SBI Monthly. */
function fromSbi(rows, stmtByMonth) {
  const out = [];
  for (const r of rows) {
    const date = dayOf(r[1]), stmt = stmtByMonth.get(r[0]), amount = num(r[6]);
    if (!date || !stmt || amount == null) continue;
    const cat = String(r[5] || ""), kind = /payment/i.test(cat) ? "Payment" : /fee/i.test(cat) ? "Fee" : /cashback/i.test(cat) ? "Cashback/offer credit" : amount < 0 ? "Refund/Reversal" : /waiver/i.test(cat) ? "Fuel surcharge waiver" : "Purchase";
    out.push({ card: "SBI Cashback Card", stmt, date, text: r[2], kind, category: cat || "Other", amount });
  }
  return out;
}

function parse(sheets) {
  const stmtByMonth = new Map();
  for (const r of sheets.sbiMonthly) { const d = dayOf(r[0]); if (d && /^\d{4}-\d{2}$/.test(r[1] || "")) stmtByMonth.set(r[1], d); }
  const rows = [
    ...fromCardTab(sheets.idfc, cardName("IDFC")), ...fromCardTab(sheets.icici, cardName("ICICI")),
    ...fromCardTab(sheets.yes, cardName("YES")), ...fromCardTab(sheets.kiwi, cardName("Kiwi")), ...fromSbi(sheets.sbi, stmtByMonth),
  ];
  const lines = L.cleanLines(rows);
  return { lines, dropped: rows.length - lines.length };
}
function readWorkbook(buf) {
  const g = (n) => X.readSheet(buf, n);
  return parse({ idfc: g("IDFC Transactions"), icici: g("ICICI Transactions"), yes: g("YES Transactions"), kiwi: g("Kiwi Transactions"), sbi: g("SBI Transactions"), sbiMonthly: X.readSheet(buf, "SBI Monthly") });
}

/** What the file says about itself, so a wrong or partial file is noticed: count per card, first and last day, total debits and credits. */
function describe(lines) {
  const cards = {};
  for (const l of lines) { const c = cards[l.card] || (cards[l.card] = { count: 0, first: l.date, last: l.date }); c.count++; if (l.date < c.first) c.first = l.date; if (l.date > c.last) c.last = l.date; }
  return { count: lines.length, cards };
}

/** → the object written to Drive: plain header (nothing private) and the encrypted body. */
async function seal(lines, password, vaultSaltB64, now = new Date()) {
  const body = await V.encryptVault({ kind: "card-lines", lines, made: now.toISOString() }, password, { salt: Buffer.from(vaultSaltB64, "base64") });
  return { app: "life-ledger", kind: "card-lines", ...body, count: lines.length };
}
module.exports = { parse, readWorkbook, describe, seal, fromCardTab, fromSbi };
