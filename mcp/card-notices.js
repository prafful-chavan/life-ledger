/**
 * Life Ledger MCP — credit card notices for the morning email (pure).
 *   cardNotices(state, today) → [{ tone, kind, text }]   (only what needs attention; nothing when all is quiet)
 * Built from the vault's card statements and bills with the app's own card rules (cards-core.js), so the email and the
 * Credit cards page can never disagree. Every figure is copied from the data.
 */
const C = require("../cards-core.js");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (iso) => { const [y, m, d] = String(iso).split("-"); return `${Number(d)} ${MONTHS[m - 1]}${""}`; };
const dayY = (iso) => `${day(iso)} ${String(iso).slice(0, 4)}`;
const inr = (v) => (v < 0 ? "−" : "") + "₹" + Math.round(Math.abs(v)).toLocaleString("en-IN");
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const NEW_DAYS = 10, MAX = 6;
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

function cardNotices(state, today) {
  const s = state || {}, out = [];
  if (!Array.isArray(s.cardStatements) || !s.cardStatements.length) return out;
  const sum = C.summary(s, today);

  // 1. bills: past due first, then due within a week
  for (const b of sum.unpaid.filter((x) => x.status === "overdue").concat(sum.unpaid.filter((x) => x.status === "soon"))) {
    const when = b.days < 0 ? `was due ${dayY(b.due)}, ${plural(-b.days, "day")} ago, and no payment shows yet` : b.days === 0 ? "is due today" : `is due ${day(b.due)}, in ${plural(b.days, "day")}`;
    out.push({ tone: "warn", kind: b.status === "overdue" ? "overdue" : "due", text: `${b.card} bill of ${inr(b.amount)} ${when}.${b.min != null && b.status !== "overdue" ? ` Minimum ${inr(b.min)}.` : ""}` });
  }
  // 2. statements that should be here by now
  for (const l of sum.late) out.push({ tone: "warn", kind: "late", text: `No ${l.card} statement since ${dayY(l.last)}; the next was expected about ${day(l.expected)}. Find it in Gmail and load it.` });
  // 3. a bill with money owed but no due date on record
  for (const u of sum.undated) out.push({ tone: "warn", kind: "undated", text: `${u.card} statement of ${dayY(u.date)} shows ${inr(u.closing)} owed but no due date is recorded. Check the due date in the bank's app.` });
  // 4. statements that have just come in: what they cost and gave back
  const latest = new Map();
  for (const st of C.checkStatements(s.cardStatements)) latest.set(st.card, st);
  for (const st of latest.values()) {
    const age = daysBetween(st.date, today);
    if (age < 0 || age > NEW_DAYS) continue;
    const bits = [];
    const fees = (st.fees || 0) + (st.gst || 0);
    if (st.interest > 0) bits.push(`${inr(st.interest)} interest`);
    if (fees > 0) bits.push(`${inr(fees)} in fees and tax`);
    const cost = bits.length ? `Charged ${bits.join(" and ")}.` : "No fees or interest.";
    const gain = st.cashback > 0 ? ` Cashback ${inr(st.cashback)}.` : "";
    const check = st.problems.length ? ` The totals do not agree (${st.problems.map((p) => p.kind === "chain" ? "opening balance does not follow the last statement" : p.kind === "lines" ? "listed transactions differ" : "entries do not add up").join("; ")}): please look at it.` : "";
    out.push({ tone: st.interest > 0 || st.problems.length ? "warn" : "info", kind: "new", text: `New ${st.card} statement (${day(st.date)}): ${st.closing > 0 ? `${inr(st.closing)} owed` : "nothing owed"}. ${cost}${gain}${check}` });
  }
  return out.slice(0, MAX);
}

module.exports = { cardNotices, NEW_DAYS, MAX };
