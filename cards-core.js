/**
 * Life Ledger — credit card statements and bills (pure: no DOM, no network).
 * Card data is kept apart from expenses: nothing here reads or changes expenses, debts or net worth.
 *   cleanStatements / cleanBills / cleanGaps — records as the app keeps them
 *   checkStatements(list)          — does each statement add up, match its listed transactions and follow the one before
 *   billStatus(bills, list, paid, today) — paid (with the proof), past due, due soon or open
 *   lateStatements(list, today)    — cards whose next statement should be here by now but is not loaded
 *   summary(data, today)           — everything the page shows
 * Nothing is guessed: a due date comes only from a bill record, and a bill is "paid" only when a later statement shows
 * payments of at least that amount or the household ticked it.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LifeLedgerCards = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const TOLERANCE = 1;        // rupees: banks print rounded totals
  const SOON_DAYS = 7;        // a bill this close to its due date is "due soon"
  const GRACE_DAYS = 7;       // wait this long after the expected date before calling a statement late

  // purchases, refunds, emi (net), fees, gst (on fees), interest, fuel (surcharge net of waiver), cashback (benefit, positive), points earned
  const PARTS = ["purchases", "refunds", "emi", "fees", "gst", "interest", "fuel", "cashback", "points"];
  const str = (v, max) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").replace(/\d{7,}/g, "…").replace(/\s+/g, " ").trim().slice(0, max || 120);
  const money = (v) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v * 100) / 100 : null);
  const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v)) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
  const dayNo = (iso) => Math.round(Date.parse(iso) / 86400000);
  const daysBetween = (from, to) => dayNo(to) - dayNo(from);
  const addMonth = (iso) => {
    const [y, m, d] = iso.split("-").map(Number);
    const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m, Math.min(d, last))).toISOString().slice(0, 10);
  };

  function cleanStatements(rows) {
    const seen = new Map();
    for (const r of Array.isArray(rows) ? rows : []) {
      if (!r) continue;
      const card = str(r.card, 60), opening = money(r.opening), closing = money(r.closing), movement = money(r.movement), payments = money(r.payments);
      if (!card || !isDate(r.date) || opening == null || closing == null || movement == null || payments == null) continue;
      const rec = { id: card + "|" + r.date, card, date: r.date, opening, movement, payments, closing, txDiff: money(r.txDiff) };
      for (const k of PARTS) rec[k] = money(r[k]);   // what the movement was made of; null when the statement does not say
      seen.set(rec.id, rec);
    }
    return [...seen.values()].sort((a, b) => a.card.localeCompare(b.card) || a.date.localeCompare(b.date));
  }
  function cleanBills(rows) {
    const seen = new Map();
    for (const r of Array.isArray(rows) ? rows : []) {
      if (!r) continue;
      const card = str(r.card, 60), amount = money(r.amount), min = money(r.min);
      if (!card || !isDate(r.statementDate) || !isDate(r.due) || amount == null || amount < 0) continue;
      const id = card + "|" + r.statementDate;
      seen.set(id, { id, card, last4: /^\d{4}$/.test(r.last4) ? r.last4 : "", statementDate: r.statementDate, due: r.due, amount, min });
    }
    return [...seen.values()].sort((a, b) => a.due.localeCompare(b.due) || a.card.localeCompare(b.card));
  }
  function cleanGaps(rows) {
    return (Array.isArray(rows) ? rows : []).map((r) => ({ card: str(r && r.card, 60), cycle: str(r && r.cycle, 80), note: str(r && r.note, 240) })).filter((r) => r.card && r.cycle).map((r) => ({ id: r.card + "|" + r.cycle, ...r })).slice(0, 100);
  }

  /** One result per statement; `problems` is empty when everything that could be checked agrees. */
  function checkStatements(list) {
    const prev = new Map();
    return cleanStatements(list).map((s) => {
      const problems = [];
      const calc = s.opening + s.movement + s.payments;
      if (Math.abs(calc - s.closing) > TOLERANCE) problems.push({ kind: "math", diff: money(s.closing - calc) });
      if (s.txDiff != null && Math.abs(s.txDiff) > TOLERANCE) problems.push({ kind: "lines", diff: s.txDiff });
      const p = prev.get(s.card);
      if (p && Math.abs(s.opening - p.closing) > TOLERANCE) problems.push({ kind: "chain", diff: money(s.opening - p.closing), after: p.date });
      prev.set(s.card, s);
      return { ...s, problems, linesChecked: s.txDiff != null };
    });
  }

  /** What each card cost and gave back, per card and per year. Only statements that state a figure count toward it. */
  function costs(list) {
    const out = new Map();
    for (const s of cleanStatements(list)) {
      const key = s.card + "|" + s.date.slice(0, 4);
      const c = out.get(key) || { card: s.card, year: s.date.slice(0, 4), statements: 0, spend: 0, fees: 0, gst: 0, interest: 0, cashback: 0, points: 0 };
      c.statements++;
      c.spend += s.purchases || 0; c.fees += s.fees || 0; c.gst += s.gst || 0; c.interest += s.interest || 0; c.cashback += s.cashback || 0; c.points += s.points || 0;
      out.set(key, c);
    }
    return [...out.values()].map((c) => {
      const r = (v) => money(v);
      const charges = r(c.fees + c.gst + c.interest);
      return { ...c, spend: r(c.spend), fees: r(c.fees), gst: r(c.gst), interest: r(c.interest), cashback: r(c.cashback), charges, net: r(charges - c.cashback) };
    }).sort((a, b) => a.card.localeCompare(b.card) || a.year.localeCompare(b.year));
  }

  function billStatus(bills, statements, paid, today) {
    const list = cleanStatements(statements), ticks = paid && typeof paid === "object" ? paid : {};
    return cleanBills(bills).map((b) => {
      const later = list.filter((s) => s.card === b.card && s.date > b.statementDate);
      const next = later[0];
      const days = daysBetween(today, b.due);
      let status, proof = "";
      if (b.amount === 0) status = "nothing";
      else if (next && -next.payments >= b.amount - TOLERANCE) { status = "paid"; proof = next.date; }
      else if (ticks[b.id] && ticks[b.id].done) status = "ticked";
      else if (days < 0) status = "overdue";
      else if (days <= SOON_DAYS) status = "soon";
      else status = "open";
      return { ...b, status, proof, days };
    });
  }

  /** The statement after the latest one is expected a month later; after a week's grace it is reported. */
  function lateStatements(statements, today) {
    const latest = new Map();
    for (const s of cleanStatements(statements)) latest.set(s.card, s.date);
    return [...latest.entries()].map(([card, last]) => ({ card, last, expected: addMonth(last) }))
      .filter((x) => daysBetween(x.expected, today) > GRACE_DAYS);
  }

  /** A card whose latest statement shows money owed but has no bill record: its due date is unknown, so say so. */
  function noDueDate(statements, bills) {
    const latest = new Map();
    for (const s of cleanStatements(statements)) latest.set(s.card, s);
    const known = new Set(cleanBills(bills).map((b) => b.id));
    return [...latest.values()].filter((s) => s.closing > TOLERANCE && !known.has(s.id)).map((s) => ({ card: s.card, date: s.date, closing: s.closing }));
  }

  function summary(data, today) {
    const d = data || {};
    const checked = checkStatements(d.cardStatements);
    const bills = billStatus(d.cardBills, d.cardStatements, d.cardPaid, today);
    const unpaid = bills.filter((b) => b.status === "overdue" || b.status === "soon" || b.status === "open");
    const cards = new Map();
    for (const s of checked) {
      const c = cards.get(s.card) || { card: s.card, count: 0, first: s.date, last: s.date, flagged: 0, notCompared: 0 };
      c.count++; c.last = s.date; if (s.problems.length) c.flagged++; if (!s.linesChecked) c.notCompared++;
      cards.set(s.card, c);
    }
    return {
      total: checked.length,
      cards: [...cards.values()],
      flagged: checked.filter((s) => s.problems.length).sort((a, b) => b.date.localeCompare(a.date)),
      unpaid,
      settled: bills.filter((b) => !unpaid.includes(b)),
      unpaidTotal: money(unpaid.reduce((a, b) => a + b.amount, 0)),
      overdue: unpaid.filter((b) => b.status === "overdue").length,
      late: lateStatements(d.cardStatements, today),
      undated: noDueDate(d.cardStatements, d.cardBills),
      gaps: cleanGaps(d.cardGaps),
      costs: costs(d.cardStatements),
    };
  }

  return { TOLERANCE, SOON_DAYS, GRACE_DAYS, cleanStatements, cleanBills, cleanGaps, checkStatements, costs, PARTS, billStatus, lateStatements, noDueDate, summary, addMonth };
});
