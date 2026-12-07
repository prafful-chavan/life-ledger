/**
 * Puts one freshly parsed statement into what the app already holds, without ever overwriting or double-counting. Pure.
 *   cardRecord(parsed)            parsed card statement -> { statement (vault record), lines (card line items) }
 *   mergeCard(have, rec)          -> { status: "new" | "same" | "differs", problems }  have = { statements, lines }
 *   appendBank(account, parsed)   -> { status: "new" | "same" | "differs" | "gap" | "bad", added, account, problems }
 * "same" means the statement is already loaded and agrees line for line, so loading it again changes nothing.
 */
const r2 = (v) => Math.round(v * 100) / 100;
const PAYMENT = /payment|bbps|billdesk|autopay|neft|imps|nach|received/i, REVERSAL = /\bREV\b|refund|reversal/i;

function kindOf(line) {
  const t = String(line.text || "");
  if (line.amount < 0) return REVERSAL.test(t) ? "Refund/Reversal" : /cashback/i.test(t) ? "Cashback/offer credit" : PAYMENT.test(t) ? "Payment" : "Refund/Reversal";
  if (/interest|finance charge/i.test(t)) return "Interest";
  if (/\bi?gst\b|cgst|sgst/i.test(t)) return "GST on fees";
  if (/\bfee\b|annual|late payment|charges?\b/i.test(t) && !/upi|pos|ecom/i.test(t)) return "Fee";
  if (/\bemi\b/i.test(t)) return "EMI principal";
  return "Purchase";
}

function cardRecord(parsed) {
  const s = parsed.statement, sum = (k, sign) => r2(parsed.lines.filter((l) => kindOf(l) === k).reduce((t, l) => t + l.amount, 0) * (sign || 1));
  const lines = parsed.lines.map((l) => { const kind = kindOf(l); return { card: s.card, stmt: s.stmt, date: l.date, text: l.text, kind, category: kind === "Purchase" ? "Other" : kind, amount: l.amount }; });
  const payments = sum("Payment"), refunds = r2(parsed.lines.filter((l) => l.amount < 0 && kindOf(l) !== "Payment").reduce((t, l) => t + l.amount, 0));
  const fees = r2(sum("Fee") + (s.feesOutsideLines || 0)), gst = sum("GST on fees"), interest = sum("Interest"), emi = sum("EMI principal");
  const purchases = r2(parsed.lines.filter((l) => kindOf(l) === "Purchase").reduce((t, l) => t + l.amount, 0));
  const statement = { card: s.card, date: s.stmt, opening: s.opening, payments, movement: r2(s.closing - s.opening - payments), closing: s.closing, txDiff: 0, purchases, refunds, emi, fees, gst, interest, fuel: 0, cashback: s.cashback || 0, points: s.points };
  return { statement, lines };
}

const multiset = (rows) => rows.map((l) => `${l.date}|${l.amount}`).sort().join(";");

function mergeCard(have, rec) {
  const id = rec.statement.card + "|" + rec.statement.date, problems = [];
  const old = (have.statements || []).find((s) => s.card === rec.statement.card && s.date === rec.statement.date);
  const oldLines = (have.lines || []).filter((l) => l.card === rec.statement.card && l.stmt === rec.statement.date);
  if (old || oldLines.length) {
    const same = (!old || (old.opening === rec.statement.opening && old.closing === rec.statement.closing)) && multiset(oldLines) === multiset(rec.lines);
    return { status: same ? "same" : "differs", problems: same ? [] : [`${id} is already loaded and does not agree with the new statement`] };
  }
  const prev = (have.statements || []).filter((s) => s.card === rec.statement.card && s.date < rec.statement.date).sort((a, b) => a.date.localeCompare(b.date)).pop();
  // Within a rupee: SBI prints the total rounded and opens the next month at the exact figure (the app's own checks allow the same).
  if (prev && Math.abs(prev.closing - rec.statement.opening) > 1) problems.push(`opens at ${rec.statement.opening} but the ${prev.date} statement closed at ${prev.closing} (a statement is missing between them)`);
  return { status: problems.length ? "gap" : "new", problems };
}

/** account: { lines:[{d,t,a,b}], closing }; parsed: one bank statement { lines:[{date,text,amount,balance,gap}] }. */
function appendBank(account, parsed) {
  const lines = (parsed && parsed.lines) || [], problems = [];
  if (!lines.length) return { status: "bad", added: 0, account, problems: ["no lines were read from the statement"] };
  if (lines.some((l) => Math.abs(l.gap || 0) > 0.011)) return { status: "bad", added: 0, account, problems: ["a line's amount does not match the balance movement in the statement"] };
  const key = (d, a, b) => `${d}|${a}|${b}`, have = new Set(account.lines.map((l) => key(l.d, l.a, l.b)));
  const fresh = lines.filter((l) => !have.has(key(l.date, l.amount, l.balance)));
  if (!fresh.length) return { status: "same", added: 0, account, problems };
  const last = account.lines.length ? account.lines[account.lines.length - 1].b : null;
  // Some banks (Federal) always send the whole history: loaded lines first, then the new ones. Take the new tail if it carries on.
  const tail = lines.slice(lines.length - fresh.length);
  const carriesOn = tail.every((l, i) => l === fresh[i]) && fresh.every((l, i) => { const prev = i ? fresh[i - 1].balance : last; return prev == null || Math.abs(prev + l.amount - l.balance) <= 0.011; });
  if (fresh.length !== lines.length && !carriesOn) {
    // One statement can split or net transactions differently from another (a 0.01 credit and a 220 debit shown as one 219.99 debit).
    // Equal if on every day both show, they end on the same balance, and the last day agrees.
    const endBal = (rows, d, b) => { const m = new Map(); for (const l of rows) m.set(d(l), b(l)); return m; };
    const mine = endBal(lines, (l) => l.date, (l) => l.balance), theirs = endBal(account.lines, (l) => l.d, (l) => l.b);
    const common = [...mine.keys()].filter((d) => theirs.has(d));
    const lastMine = [...mine.keys()].sort().pop();
    if (common.length && common.every((d) => mine.get(d) === theirs.get(d)) && theirs.has(lastMine)) return { status: "same", added: 0, account, problems: ["same balances on the same days; lines are split differently"] };
  }
  if (fresh.length !== lines.length && !carriesOn) return { status: "differs", added: 0, account, problems: ["the statement partly overlaps what is loaded; nothing was changed"] };
  let prev = last;
  for (const l of fresh) { if (prev != null && Math.abs(prev + l.amount - l.balance) > 0.011) { problems.push(`${l.date}: the statement does not continue from the loaded balance ${prev}`); break; } prev = l.balance; }
  if (problems.length) return { status: "gap", added: 0, account, problems };
  const added = fresh.map((l) => ({ d: l.date, t: l.text, a: l.amount, b: l.balance }));
  return { status: "new", added: added.length, account: { ...account, lines: account.lines.concat(added), closing: prev }, problems };
}

module.exports = { kindOf, cardRecord, mergeCard, appendBank };
