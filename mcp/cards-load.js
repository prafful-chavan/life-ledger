/**
 * Reads the credit card workbook and puts statements, bills and known gaps into the vault. Pure: bytes and vault data in,
 * new vault data out. Only cardStatements, cardBills and cardGaps change; the household's own ticks (cardPaid) are never touched.
 * Transactions are used here to check each statement and are not stored.
 */
const C = require("../cards-core.js");
const X = require("./xlsx-read.js");

const CARD_NAMES = [[/^IDFC/i, "IDFC FIRST Select"], [/^ICICI/i, "ICICI Platinum Chip"], [/^YES/i, "YES FinBooster"], [/^(AU|Kiwi)/i, "Kiwi (AU KOSMO RuPay)"], [/^(SBI|CASHBACK SBI)/i, "SBI Cashback Card"]];
const cardName = (s) => { const hit = CARD_NAMES.find(([re]) => re.test(String(s).trim())); return hit ? hit[1] : ""; };
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const n = (v) => { const x = Number(v); return v === "" || v == null || !Number.isFinite(x) ? 0 : x; };
const isNum = (v) => v !== "" && v != null && Number.isFinite(Number(v));
const round = (v) => Math.round(v * 100) / 100;

/** "03 Sep 2024", "20-Nov-2026" or an Excel day number → YYYY-MM-DD; "" when it is none of these. */
function day(v) {
  const m = /^(\d{1,2})[ -]([A-Za-z]{3})[ -](\d{4})/.exec(String(v).trim());
  if (m && MONTHS[m[2].toLowerCase()]) return `${m[3]}-${String(MONTHS[m[2].toLowerCase()]).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return X.excelDate(v) || "";
}

/** { monthly, tx, sbiMonthly, sbiTx, bills } (rows of cells) → { statements, bills, gaps, skipped } */
function parse(sheets) {
  const statements = [], skipped = [];
  const purchases = new Map();
  for (const r of sheets.tx) if (r[4] === "Purchase" && isNum(r[5])) { const k = r[0] + "|" + day(r[1]); purchases.set(k, (purchases.get(k) || 0) + Number(r[5])); }
  const hasTx = new Set(sheets.tx.map((r) => r[0] + "|" + day(r[1])));
  // Combined tab: A card, B date, C opening, D purchases, E..K other charges and credits, L payments, M refund payout, O closing.
  for (const r of sheets.monthly) {
    const card = cardName(r[0] || ""), date = day(r[1]);
    if (!card || !date) continue;
    if (!isNum(r[14])) { skipped.push(card + " " + date); continue; }
    const movement = [3, 4, 5, 6, 7, 8, 9, 10, 12].reduce((a, i) => a + n(r[i]), 0);
    const key = r[0] + "|" + date;
    statements.push({ card, date, opening: n(r[2]), movement: round(movement), payments: n(r[11]), closing: Number(r[14]), txDiff: hasTx.has(key) ? round((purchases.get(key) || 0) - n(r[3])) : null,
      purchases: n(r[3]), emi: n(r[4]), refunds: n(r[5]), fees: n(r[6]), gst: n(r[7]), interest: n(r[8]), fuel: n(r[9]), cashback: round(-n(r[10])), points: isNum(r[17]) ? Number(r[17]) : null });
  }
  // SBI lists refunds, cashback and payments together as credits; only rows marked "payment" count as paying a bill.
  const debits = new Map(), paidBy = new Map();
  for (const r of sheets.sbiTx) {
    if (!/^\d{4}-\d{2}$/.test(r[0]) || !isNum(r[3])) continue;
    if (r[4] === "D") debits.set(r[0], (debits.get(r[0]) || 0) + Number(r[3]));
    else if (r[4] === "C" && r[5] === "payment") paidBy.set(r[0], (paidBy.get(r[0]) || 0) + Number(r[3]));
  }
  // SBI tab: A date, B month, C previous balance, D debits, E credits, F fees, G total outstanding.
  for (const r of sheets.sbiMonthly) {
    const date = day(r[0] || "");
    if (!date || !/^\d{4}-\d{2}$/.test(r[1] || "")) continue;
    if (!isNum(r[6])) { skipped.push("SBI " + date); continue; }
    const paid = Math.min(paidBy.get(r[1]) || 0, n(r[4]));
    statements.push({ card: "SBI Cashback Card", date, opening: n(r[2]), movement: round(n(r[3]) + n(r[5]) - n(r[4]) + paid), payments: paid ? round(-paid) : 0, closing: Number(r[6]), txDiff: debits.has(r[1]) ? round(debits.get(r[1]) - n(r[3]) - n(r[5])) : null,
      purchases: n(r[3]), refunds: n(r[4]), fees: n(r[5]), cashback: n(r[7]) });   // SBI prints fee, taxes and interest as one figure
  }
  const bills = [], gaps = [];
  let part = "";
  for (const r of sheets.bills) {
    const head = /^([A-E])\. /.exec(String(r[0] || ""));
    if (head) { part = head[1]; continue; }
    const card = cardName(r[0] || "");
    if (!card) continue;
    if (part === "A") {
      const statementDate = day(r[1] || ""), due = day(r[2] || "");
      const last4 = (/(?:XX|··)(\d{4})/.exec(r[0]) || [])[1] || "";
      if (statementDate && due && isNum(r[3])) bills.push({ card, last4, statementDate, due, amount: Number(r[3]), min: isNum(r[4]) ? Number(r[4]) : null });
      else skipped.push("bill " + card);
    } else if (part === "C" && r[1]) gaps.push({ card, cycle: String(r[1]), note: String(r[3] || "") });
  }
  return { statements, bills, gaps, skipped };
}

function readWorkbook(buf) {
  const get = (name) => X.readSheet(buf, name);
  return parse({ monthly: get("Monthly"), tx: get("Transactions"), sbiMonthly: get("SBI Monthly"), sbiTx: get("SBI Transactions"), bills: get("Bills & Gaps") });
}

/** → { ok:true, after, report } | { ok:false, error }. A statement already in the app may not disappear unless allowRemoval. */
function build(before, parsed, opts) {
  const statements = C.cleanStatements(parsed.statements), bills = C.cleanBills(parsed.bills), gaps = C.cleanGaps(parsed.gaps);
  if (!statements.length) return { ok: false, error: "No statement could be read from the workbook." };
  const old = C.cleanStatements(before.cardStatements), now = new Set(statements.map((s) => s.id));
  const removed = old.filter((s) => !now.has(s.id));
  if (removed.length && !(opts && opts.allowRemoval)) return { ok: false, error: `${removed.length} statements already in the app are not in this workbook (first: ${removed[0].id}).` };
  // A bill stays on record when a newer workbook no longer lists it.
  const merged = C.cleanBills([...C.cleanBills(before.cardBills), ...bills]);
  const after = { ...before, cardStatements: statements, cardBills: merged, cardGaps: gaps };
  const had = new Set(old.map((s) => s.id));
  const checked = C.checkStatements(statements);
  return { ok: true, after, report: { statements: statements.length, added: statements.filter((s) => !had.has(s.id)).length, removed: removed.length, bills: merged.length, gaps: gaps.length, skipped: (parsed.skipped || []).length, duplicates: parsed.statements.length - statements.length, flagged: checked.filter((s) => s.problems.length).length, bytes: JSON.stringify({ s: statements, b: merged, g: gaps }).length } };
}

function guard(before, after) {
  const mine = ["cardStatements", "cardBills", "cardGaps"];
  for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) if (!mine.includes(k) && JSON.stringify(before[k]) !== JSON.stringify(after[k])) return false;
  return Array.isArray(after.cardStatements) && after.cardStatements.length > 0 && C.cleanStatements(after.cardStatements).length === after.cardStatements.length;
}

module.exports = { cardName, day, parse, readWorkbook, build, guard };
