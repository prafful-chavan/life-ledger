/**
 * Card statement text -> { statement, lines, ok, problems }. Pure.
 * Each parser proves itself: opening + debits - credits must equal the closing balance printed on the statement.
 * Lines are signed as on the statement: a debit is positive, a credit (payment, refund) negative.
 */
const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const r2 = (v) => Math.round(v * 100) / 100;
const num = (s) => Number(String(s).replace(/[^\d.]/g, ""));
const iso = (d, mon, y) => {
  const m = MON[String(mon).slice(0, 3).toLowerCase()], yy = String(y).length === 2 ? 2000 + Number(y) : Number(y);
  return m ? `${yy}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}` : "";
};
const clean = (s) => String(s).replace(/\s+/g, " ").trim();

/** IDFC FIRST credit card. */
function idfcCard(text) {
  const t = String(text || ""), problems = [];
  const per = /(\d{1,2})\/([A-Za-z]{3})\/(\d{4})\s*-\s*(\d{1,2})\/([A-Za-z]{3})\/(\d{4})/.exec(t);
  const sd = /Statement Date:[\s\S]{0,120}?(\d{1,2})\/([A-Za-z]{3})\/(\d{4})/.exec(t);
  const due = /Payment Due Date[\s\S]{0,300}?(\d{1,2})\/([A-Za-z]{3})\/(\d{4})/.exec(t);
  const amt = (re) => { const m = re.exec(t); return m ? num(m[1]) : null; };
  const opening = amt(/Opening Balance\s+[^\d\n]{0,3}([\d,]+\.\d\d)/), purchases = amt(/Purchases\s+\+\s+[^\d\n]{0,3}([\d,]+\.\d\d)/);
  const emi = amt(/EMI & Other Debits\s+\+\s+[^\d\n]{0,3}([\d,]+\.\d\d)/), credits = amt(/Payments & Refunds\s+-\s+[^\d\n]{0,3}([\d,]+\.\d\d)/);
  const closing = amt(/Total Amount Due\s+=\s+[^\d\n]{0,3}([\d,]+\.\d\d)/), minDue = amt(/Total Amount Due\s+Minimum[\s\S]{0,200}?\n[^\d\n]*[^\d\n]{1,3}[\d,]+\.\d\d\s*DR\s+[^\d\n]{1,3}([\d,]+\.\d\d)\s*DR/);
  const points = amt(/Earned this Month\s+\+\s+([\d,]+)/);
  if (!per || !sd || opening == null || closing == null) return { statement: null, lines: [], ok: false, problems: ["not an IDFC card statement layout"] };
  const stmt = iso(sd[1], sd[2], sd[3]);
  const rows = t.split("\n"), lines = [];
  let sec = "";
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (/^Payments & Other Credits\s*$/.test(row.trim())) sec = "cr";
    else if (/^Purchases, EMIs & Other Debits\s*$/.test(row.trim())) sec = "dr";
    const m = /(\d{1,2}) ([A-Za-z]{3}) (\d{2})\s{2,}.*?([\d,]+\.\d\d) (DR|CR)\s*$/.exec(row) || /^\s*(\d{1,2}) ([A-Za-z]{3}) (\d{2})\s{2,}([\d,]+\.\d\d) (DR|CR)\s*$/.exec(row);
    if (!m) continue;
    const parts = [];
    const head = row.slice(0, row.indexOf(m[1] + " " + m[2] + " " + m[3])).trim();
    if (head) parts.push(head);
    const mid = row.slice(row.indexOf(m[3]) + 2, row.lastIndexOf(m[4])).trim();
    if (mid) parts.push(mid);
    for (const k of [i - 1, i + 1]) {
      const near = (rows[k] || "").trim();
      if (near && !/^(Payments & Other|Purchases, EMIs|Card Number:|Transaction|Date|Credit Card Statement)/.test(near) && !/\d{1,2} [A-Za-z]{3} \d{2}\s{2,}/.test(near) && !/[\d,]+\.\d\d (DR|CR)\s*$/.test(near)) parts.push(near.replace(/\s{2,}.*$/, ""));
    }
    const amount = (m[5] === "DR" ? 1 : -1) * num(m[4]);
    lines.push({ card: "IDFC FIRST Select", stmt, date: iso(m[1], m[2], m[3]), text: clean(parts.join(" ")), amount: r2(amount), sec });
  }
  const debits = r2(lines.filter((l) => l.amount > 0).reduce((s, l) => s + l.amount, 0));
  const cr = r2(-lines.filter((l) => l.amount < 0).reduce((s, l) => s + l.amount, 0));
  const expect = r2(opening + debits - cr);
  if (expect !== closing) problems.push(`lines give ${expect} but the statement closes at ${closing}`);
  if (purchases != null && emi != null && credits != null && r2(opening + purchases + emi - credits) !== closing) problems.push("summary box does not add up");
  return {
    statement: { card: "IDFC FIRST Select", stmt, from: iso(per[1], per[2], per[3]), to: iso(per[4], per[5], per[6]), dueDate: due ? iso(due[1], due[2], due[3]) : "", opening, purchases, emi, credits, closing, minDue, points },
    lines: lines.map(({ sec, ...l }) => l), ok: problems.length === 0, problems,
  };
}

const LONG = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
const longDate = (name, d, y) => iso(d, String(name).slice(0, 3), y);
const check = (opening, add, sub, closing, lines, problems, tol) => {
  const t = tol || 0;
  const sum = r2(lines.reduce((t, l) => t + l.amount, 0));
  const expect = r2(opening + sum);
  if (Math.abs(expect - closing) > t) problems.push(`lines give ${expect} but the statement closes at ${closing}`);
  if (add != null && Math.abs(r2(opening + add - sub) - closing) > t) problems.push("summary box does not add up");
};

/**
 * From December 2026 ICICI's PDF draws its amounts with a font whose letters B..K stand for 1..9 and 0, so the text comes out as
 * "B,CDE.FG" for 1,234.56. Plain numbers on such rows are NOT the bill's amounts and are dropped. The result is still proven by the
 * statement's own sums like any other, so a changed font is reported as unreadable and never guessed.
 */
const LETTERED = /`\s?[B-K][B-K,]*\.[B-K]{2}(?![A-Za-z])/;
const unletter = (s) => s.replace(/[B-K]/g, (c) => String((c.charCodeAt(0) - 65) % 10));
function plainIcici(t) {
  const start = t.indexOf("Previous Balance"), end = t.indexOf("CREDIT SUMMARY");
  if (start < 0 || end < start || !LETTERED.test(t.slice(start, end))) return t;
  const amounts = (part) => part.split("\n").flatMap((row) => [...row.matchAll(/`([B-K][B-K,]*\.[B-K]{2})(?![A-Za-z])/g)].map((m) => ({ at: m.index, v: unletter(m[1]) }))).sort((a, b) => a.at - b.at).map((x) => x.v);
  const five = amounts(t.slice(start, end)), min = amounts(t.slice(end, end + 700))[0];
  if (five.length !== 5) return t;   // each figure must be there exactly once, left to right
  const rows = t.slice(end).split("\n"), lines = [];
  for (let i = 0; i < rows.length; i++) {
    const m = /^\s*(\d{2}\/\d{2}\/\d{4}\s+\d{9,}\s+.+?\s{2,}-?\d+)(?=\s|$)/.exec(rows[i]);
    if (!m) continue;
    let found = null;                // the amount is on the row itself or on the next line that has any text
    for (let k = i; k < rows.length && !found; k++) {
      if (k > i && /^\s*\d{2}\/\d{2}\/\d{4}\s/.test(rows[k])) break;
      const rest = k === i ? rows[k].slice(m[0].length) : rows[k];
      found = /(?:^|\s)([B-K][B-K,]*\.[B-K]{2})( CR)?\s*$/.exec(rest);
      if (k > i && rest.trim()) break;
    }
    lines.push(found ? `${m[1]}    ${unletter(found[1])}${found[2] || ""}` : "");
  }
  return `${t.slice(0, start)}Previous Balance\n${five.join("   ")}\n${min ? `Minimum Amount due\n${min}\n` : ""}${lines.join("\n")}\n${t.slice(end).split("\n").filter((r) => !/^\s*\d{2}\/\d{2}\/\d{4}\s+\d{9,}/.test(r)).join("\n")}`;
}

/** ICICI Bank credit card. */
function iciCard(text) {
  const t = plainIcici(String(text || "")), problems = [], bad = (m) => ({ statement: null, lines: [], ok: false, problems: [m] });
  const per = /Statement period\s*:\s*([A-Za-z]+) (\d{1,2}), (\d{4}) to ([A-Za-z]+) (\d{1,2}), (\d{4})/.exec(t);
  const sd = /STATEMENT DATE[\s\S]{0,400}?([A-Z][a-z]+) (\d{1,2}), (\d{4})/.exec(t);
  const due = /PAYMENT DUE DATE[\s\S]{0,900}?([A-Z][a-z]+) (\d{1,2}), (\d{4})/.exec(t);
  const head = t.indexOf("Previous Balance"), five = head < 0 ? null : t.slice(head).split("\n").map((r) => r.match(/[\d,]+\.\d\d/g)).find((x) => x && x.length === 5);
  const sum = five ? [null].concat(five) : null;
  if (!per || !sd || !sum) return bad("not an ICICI card statement layout");
  const [closing, opening, purchases, cash, credits] = sum.slice(1).map(num);
  const mn = /Minimum Amount due[\s\S]{0,300}?([\d,]+\.\d\d)/.exec(t);
  const pts = /Total Points earned\*?\s+(\d+)/.exec(t);
  const stmt = longDate(sd[1], sd[2], sd[3]), lines = [];
  for (const row of t.split("\n")) {
    const m = /^\s*(\d{2})\/(\d{2})\/(\d{4})\s+(\d{9,})\s+(.+?)\s+(-?\d+)\s+(?:[\d,]+\.\d\d\s+)?([\d,]+\.\d\d)( CR)?\s*$/.exec(row);
    if (!m) continue;
    lines.push({ card: "ICICI Platinum Chip", stmt, date: `${m[3]}-${m[2]}-${m[1]}`, text: clean(m[5]), amount: r2((m[8] ? -1 : 1) * num(m[7])) });
  }
  check(opening, purchases + cash, credits, closing, lines, problems);
  return { statement: { card: "ICICI Platinum Chip", stmt, from: longDate(per[1], per[2], per[3]), to: longDate(per[4], per[5], per[6]), dueDate: due ? longDate(due[1], due[2], due[3]) : "", opening, purchases, emi: 0, credits, closing, minDue: mn ? num(mn[1]) : null, points: pts ? Number(pts[1]) : null }, lines, ok: problems.length === 0, problems };
}

/** AU Small Finance Bank KOSMO credit card. */
function auCard(text) {
  const t = String(text || ""), problems = [], bad = (m) => ({ statement: null, lines: [], ok: false, problems: [m] });
  const per = /\((\d{1,2}) ([A-Za-z]{3}) - (\d{1,2}) ([A-Za-z]{3}) (\d{4})\)/.exec(t);
  const due = /Payment due date\s+(\d{1,2}) ([A-Za-z]{3}) (\d{4})/.exec(t);
  const m$ = (label) => { const m = new RegExp(label + "\\s+\u20b9([\\d,]+\\.\\d\\d)").exec(t); return m ? num(m[1]) : null; };
  const opening = (/\u20b9([\d,]+\.\d\d)\s*\n\s*Opening balance/.exec(t) || /Opening balance[\s\S]{0,80}?\u20b9([\d,]+\.\d\d)/.exec(t) || [])[1];
  const spends = m$("Total spends"), credits = m$("Payments & Refunds"), emi = m$("EMIs"), closing = m$("Total amount due");
  if (!per || opening == null || spends == null || closing == null) return bad("not an AU card statement layout");
  const fees = m$("Fee & Charges \\(Including") ;
  const stmt = iso(per[3], per[4], per[5]), rows = t.split("\n"), lines = [];
  for (let i = 0; i < rows.length - 1; i++) {
    const a = /^\s*(\d{1,2})\s{2,}(.+?)\s{2,}(\+?)\u20b9([\d,]+\.\d\d)\s*$/.exec(rows[i]);
    const b = /^\s*([A-Za-z]{3}) (\d{2})\s+(Dr|Cr)\b/.exec(rows[i + 1] || "");
    if (!a || !b) continue;
    lines.push({ card: "Kiwi (AU KOSMO RuPay)", stmt, date: iso(a[1], b[1], 2000 + Number(b[2])), text: clean(a[2]), amount: r2((b[3] === "Cr" ? -1 : 1) * num(a[4])) });
  }
  const open = num(opening), minDue = ((/Minimum amount due[\s\S]{0,200}?\u20b9[\d,]+\.\d\d\s+\u20b9([\d,]+\.\d\d)/.exec(t)) || [])[1];
  check(open, spends + (emi || 0) + (fees || 0), credits, closing, lines, problems);
  return { statement: { card: "Kiwi (AU KOSMO RuPay)", stmt, from: iso(per[1], per[2], MON[per[2].toLowerCase()] > MON[per[4].toLowerCase()] ? Number(per[5]) - 1 : per[5]), to: stmt, dueDate: due ? iso(due[1], due[2], due[3]) : "", opening: open, purchases: spends, emi: emi || 0, fees: fees || 0, credits, closing, minDue: minDue ? num(minDue) : null, points: null }, lines, ok: problems.length === 0, problems };
}

/** YES Bank FinBooster credit card. */
function yesCard(text) {
  const t = String(text || ""), problems = [];
  const per = /Statement Period:[\s\S]{0,200}?(\d{2})\/(\d{2})\/(\d{4}) To (\d{2})\/(\d{2})\/(\d{4})/.exec(t);
  const sd = /Statement Date\s*:\s*(\d{2})\/(\d{2})\/(\d{4})/.exec(t), due = /Payment Due Date:\s*(\d{2})\/(\d{2})\/(\d{4})/.exec(t);
  const rs = (re) => { const m = re.exec(t); return m ? num(m[1]) : null; };
  const closing = rs(/Total Amount Due:[\s\S]{0,120}?Rs\.\s*([\d,]+\.\d\d)/), minDue = (() => { const rows = t.split("\n"), i = rows.findIndex((r) => /Minimum Amount Due:/.test(r)); for (let k = i + 1; i >= 0 && k < i + 3; k++) { const m = /Rs\.\s*([\d,]+\.\d\d)/.exec(rows[k] || ""); if (m) return num(m[1]); } return null; })();
  const opening = rs(/Previous Balance\s*:\s*Rs\.\s*([\d,]+\.\d\d)/), credits = rs(/Payment & Credits Received\s*:\s*Rs\.\s*([\d,]+\.\d\d)/);
  const charges = rs(/Other Charges\s*:[\s\S]{0,160}?Rs\.\s*([\d,]+\.\d\d)\s*Dr/), points = rs(/Points Earned\s*:\s*([\d,]+)/);
  if (!per || !sd || closing == null || opening == null) return { statement: null, lines: [], ok: false, problems: ["not a YES card statement layout"] };
  const stmt = `${sd[3]}-${sd[2]}-${sd[1]}`, lines = [];
  for (const row of t.split("\n")) {
    const m = /^\s*(\d{2})\/(\d{2})\/(\d{4})\s+(.+?)\s{2,}.*?([\d,]+\.\d\d)\s+(Dr|Cr)\s*$/.exec(row);
    if (!m) continue;
    lines.push({ card: "YES FinBooster", stmt, date: `${m[3]}-${m[2]}-${m[1]}`, text: clean(m[4]).replace(/\s*- Ref No:.*$/, ""), amount: r2((m[6] === "Cr" ? -1 : 1) * num(m[5])) });
  }
  check(opening, charges, credits || 0, closing, lines, problems);
  return { statement: { card: "YES FinBooster", stmt, from: `${per[3]}-${per[2]}-${per[1]}`, to: `${per[6]}-${per[5]}-${per[4]}`, dueDate: due ? `${due[3]}-${due[2]}-${due[1]}` : "", opening, purchases: charges, emi: 0, credits: credits || 0, closing, minDue, points }, lines, ok: problems.length === 0, problems };
}

/** SBI Card Cashback. The printed total is rounded to the rupee, so it may differ from the exact sum by under 50 paise. */
function sbiCard(text) {
  const t = String(text || ""), problems = [];
  const sd = /Statement Date[\s\S]{0,400}?(\d{2}) ([A-Za-z]{3}) (\d{4})/.exec(t), due = /Payment Due Date[\s\S]{0,200}?(\d{2}) ([A-Za-z]{3}) (\d{4})/.exec(t);
  const per = /Statement Period:\s*(\d{2}) ([A-Za-z]{3}) (\d{2}) to (\d{2}) ([A-Za-z]{3}) (\d{2})/.exec(t);
  const five = t.split("\n").map((r) => r.match(/\d[\d,]*\.\d\d/g)).find((x, i, all) => x && x.length === 5 && /Previous Balance/.test(t.split("\n").slice(Math.max(0, i - 8), i).join("\n")));
  if (!sd || !five) return { statement: null, lines: [], ok: false, problems: ["not an SBI card statement layout"] };
  const [opening, credits, debits, fees, closing] = five.map(num);
  const minM = /Minimum Amount Due[\s\S]{0,260}?\n[^\n\d]*([\d,]+\.\d\d)\s*\n/.exec(t) || /\*\*Minimum Amount Due[^\n]*\n[\s\S]{0,200}?([\d,]+\.\d\d)\s*$/m.exec(t);
  const cb = /CASHBACK\s+Amount[\s\S]{0,200}?\n\s*(\d[\d,]*)\s*\n/.exec(t);
  const stmt = iso(sd[1], sd[2], sd[3]), lines = [];
  for (const row of t.split("\n")) {
    const m = /^\s*(\d{2}) ([A-Za-z]{3}) (\d{2})\s+(.+?)\s{2,}([\d,]+\.\d\d)\s+([CD])\s*$/.exec(row);
    if (m) lines.push({ card: "SBI Cashback Card", stmt, date: iso(m[1], m[2], m[3]), text: clean(m[4]), amount: r2((m[6] === "C" ? -1 : 1) * num(m[5])) });
  }
  check(opening, debits + fees, credits, closing, lines, problems, 0.5);
  const dsum = r2(lines.filter((l) => l.amount > 0).reduce((a, l) => a + l.amount, 0)), csum = r2(-lines.filter((l) => l.amount < 0).reduce((a, l) => a + l.amount, 0));
  if (dsum !== r2(debits)) problems.push(`debit lines add to ${dsum} but the summary says ${debits}`);
  if (csum !== r2(credits)) problems.push(`credit lines add to ${csum} but the summary says ${credits}`);
  return { statement: { card: "SBI Cashback Card", stmt, from: per ? iso(per[1], per[2], per[3]) : "", to: per ? iso(per[4], per[5], per[6]) : stmt, dueDate: due ? iso(due[1], due[2], due[3]) : "", opening, purchases: debits, emi: 0, credits, closing, feesOutsideLines: fees, minDue: minM ? num(minM[1]) : null, points: null, cashback: cb ? num(cb[1]) : 0 }, lines, ok: problems.length === 0, problems };
}

module.exports = { idfcCard, iciCard, auCard, yesCard, sbiCard };
