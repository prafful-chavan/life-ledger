/**
 * Builds the bank accounts file from the statements: parses each bank's text, joins the pieces of an account in date order, and
 * proves every account (each line moves the balance by exactly its amount; each statement opens where the last one closed).
 * Pure except seal(). No account number is kept: an account is identified by its bank alone.
 */
const P = require("./bank-parsers.js");
const B = require("../bank-core.js");
const V = require("./vault-client.js");

const r2 = P.r2;
const short = (l) => ({ d: l.date, t: l.text, a: l.amount, b: l.balance });

/** The pieces of one account, oldest first. Adjacent pieces must meet: each opening equals the balance before it. */
function join(label, pieces) {
  const lines = [], notes = [];
  let prev = null;
  for (const p of pieces) {
    if (prev != null && p.opening != null && Math.abs(prev - p.opening) > 0.011) notes.push(`${p.name || "a statement"} opens at ${p.opening} but the one before closed at ${prev}`);
    for (const l of p.lines) { lines.push(l); prev = l.balance; }
    if (!p.lines.length && p.closing != null) prev = p.closing;
  }
  return { lines, notes };
}

function rowsToLines(rows, cols) {
  // spreadsheet rows (IDFC download): date, value date, text, cheque, debit, credit, balance
  const out = []; let prev = null;
  for (const r of rows) {
    const dm = /^(\d{2})-([A-Za-z]{3})-(\d{4})$/.exec(String(r[cols.date] || ""));
    const MN = { jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06", jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12" };
    const d = dm && MN[dm[2].toLowerCase()] ? `${dm[3]}-${MN[dm[2].toLowerCase()]}-${dm[1]}` : String(r[cols.date] || ""), deb = Number(r[cols.debit] || 0), cre = Number(r[cols.credit] || 0), bal = Number(r[cols.balance]);
    if (!/^\d{4}-\d{2}-\d{2}/.test(d) || !Number.isFinite(bal)) continue;
    const amount = r2(cre - deb);
    out.push({ date: d.slice(0, 10), text: String(r[cols.text] || ""), amount, balance: bal, gap: prev == null ? 0 : r2(bal - prev - amount) });
    prev = bal;
  }
  return out;
}

/** sources: { idfc:{monthly:[{name,text}], yearly, april:[rows]}, icici:{monthly:[{name,text}], history}, sbi:[[date,text,debit,credit,balance]], federal, bom:[text] } */
function assemble(src, now = new Date()) {
  const accounts = [], report = [];
  const add = (id, bank, label, built, opening, closing) => {
    const lines = built.lines.map(short);
    accounts.push({ id, bank, label, opening, closing, lines });
    const ck = B.check({ id, bank, label, opening, closing, lines });
    report.push({ id, label, lines: lines.length, first: ck.first, last: ck.last, ok: ck.ok && built.notes.length === 0, breaks: ck.breaks.length + built.notes.length, notes: built.notes, closing });
  };

  if (src.idfc) {
    const parsed = (src.idfc.monthly || []).map((m) => ({ ...P.idfc(m.text), name: m.name })).filter((x) => x && x.lines).sort((a, b) => a.period[0].localeCompare(b.period[0]));
    const yearly = src.idfc.yearly ? P.idfcYearly(src.idfc.yearly) : null;
    const cut = yearly ? yearly.period[0] : "9999-99-99";
    const pieces = [];
    for (const p of parsed) {
      pieces.push({ ...p, lines: p.lines.filter((l) => l.date < cut) });
      // April 2022 is only in the spreadsheet download: its rows fill the month between March and May
      if (src.idfc.april && p.period[1] === "2022-03-31") {
        const a = rowsToLines(src.idfc.april, { date: 0, text: 2, debit: 4, credit: 5, balance: 6 }).filter((l) => l.date >= "2022-04-01" && l.date <= "2022-04-30");
        pieces.push({ name: "April 2022 (spreadsheet)", opening: null, lines: a });
      }
    }
    if (yearly) pieces.push({ ...yearly, name: "Dec 2025 – Dec 2026 statement", lines: yearly.lines });
    const built = join("IDFC", pieces);
    const first = pieces[0] && pieces[0].opening;
    add("idfc", "IDFC FIRST", "IDFC FIRST Savings", built, first == null ? 0 : first, built.lines.length ? built.lines[built.lines.length - 1].balance : null);
  }
  if (src.icici) {
    const sv = [], ppf = [];
    for (const m of (src.icici.monthly || [])) for (const s of P.icici(m.text)) (s.bank === "ICICI PPF" ? ppf : sv).push({ ...s, name: m.name });
    const key = (n) => { const m = /^(\w{3})-(\d{4})/.exec(n); return m ? Number(m[2]) * 100 + ({ Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 })[m[1]] : 0; };
    sv.sort((a, b) => key(a.name) - key(b.name)); ppf.sort((a, b) => key(a.name) - key(b.name));
    // the Aug–Sep 2021 history download sits between July and October 2021
    if (src.icici.history) {
      const jul = sv.findIndex((p) => key(p.name) === 202110);
      const before = sv[jul - 1];
      if (before) sv.splice(jul, 0, { ...P.iciciHistory(src.icici.history, before.closing), name: "Aug–Sep 2021 history" });
    }
    add("icici-savings", "ICICI Bank", "ICICI Savings", join("ICICI", sv), sv[0] && sv[0].opening, sv.length ? sv[sv.length - 1].closing : null);
    add("icici-ppf", "ICICI Bank", "ICICI PPF", join("PPF", ppf), ppf[0] && ppf[0].opening, ppf.length ? ppf[ppf.length - 1].closing : null);
  }
  if (src.sbi && src.sbi.length) {
    const MON = (s) => s.split("/").reverse().join("-");
    let prev = null;
    const lines = src.sbi.map(([d, t, dr, cr, bal]) => { const amount = r2((cr || 0) - (dr || 0)); const g = prev == null ? 0 : r2(bal - prev - amount); prev = bal; return { date: MON(d), text: String(t || "").replace(/\s+/g, " ").trim(), amount, balance: bal, gap: g }; });
    add("sbi", "State Bank of India", "SBI Savings", { lines, notes: [] }, r2(src.sbi[0][4] - ((src.sbi[0][3] || 0) - (src.sbi[0][2] || 0))), prev);
  }
  if (src.federal) {
    const f = P.federal(src.federal);
    add("federal", "Federal Bank", "Federal Bank Savings", { lines: f.lines, notes: [] }, f.opening == null ? 0 : f.opening, f.closing);
  }
  if (src.bom && src.bom.length) {
    // overlapping downloads: keep each line once (same day, amount and balance)
    const seen = new Set(), lines = [];
    const parts = src.bom.map((t) => P.bom(t, null)).sort((a, b) => (a.lines[0] ? a.lines[0].date : "").localeCompare(b.lines[0] ? b.lines[0].date : ""));
    for (const p of parts) for (const l of p.lines) { const k = `${l.date}|${l.amount}|${l.balance}`; if (!seen.has(k)) { seen.add(k); lines.push(l); } }
    lines.sort((a, b) => 0);   // keep statement order
    const first = lines[0];
    add("bom", "Bank of Maharashtra", "Bank of Maharashtra Savings", { lines, notes: [] }, first ? r2(first.balance - first.amount) : 0, lines.length ? lines[lines.length - 1].balance : null);
  }
  return { accounts: B.cleanAccounts(accounts), report, made: now.toISOString() };
}

async function seal(built, password, vaultSaltB64) {
  const body = await V.encryptVault({ kind: "bank-lines", accounts: built.accounts, made: built.made }, password, { salt: Buffer.from(vaultSaltB64, "base64") });
  return { app: "life-ledger", kind: "bank-lines", ...body, count: built.accounts.reduce((a, x) => a + x.lines.length, 0) };
}
module.exports = { assemble, seal, join, rowsToLines };
