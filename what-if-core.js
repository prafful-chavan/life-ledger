/**
 * Life Ledger — "What if": where the money could be if the monthly investing or an EMI changes (pure; no DOM, no clock).
 * It is arithmetic on the household's own figures and a growth rate they type: an illustration, never a forecast.
 *
 *   value(plan, months)          → invested holdings grown monthly at plan.rate, plus the new money, plus what stays flat
 *   reachIn(plan, target)        → months until the value reaches target (0 = already), or null within 50 years
 *   compare(input)               → { rows: [{ years, base, changed, diff }], goal: { base, changed } | null } or { error }
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LifeLedgerWhatIf = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const YEARS = [1, 3, 5, 10], LIMIT = 600;
  const num = (v) => (v === "" || v == null ? NaN : Number(v));

  /** plan: { invested, flat, monthly, rate (% a year) }. New money goes in at each month's end. */
  function value(plan, months) {
    const g = Math.pow(1 + plan.rate / 100, 1 / 12) - 1;
    const grown = Math.pow(1 + g, months);
    const added = g === 0 ? plan.monthly * months : plan.monthly * ((grown - 1) / g);
    return Math.round(plan.flat + plan.invested * grown + added);
  }

  function reachIn(plan, target) {
    for (let m = 0; m <= LIMIT; m++) if (value(plan, m) >= target) return m;
    return null;
  }

  /** input: { invested, flat, monthly, newMonthly, emi, rate, target }. An EMI comes out of the monthly investing. */
  function compare(input) {
    const i = input || {};
    const invested = num(i.invested), flat = num(i.flat), monthly = num(i.monthly), rate = num(i.rate);
    const next = i.newMonthly === "" || i.newMonthly == null ? monthly : num(i.newMonthly), emi = i.emi === "" || i.emi == null ? 0 : num(i.emi);
    if (![invested, flat, monthly].every(Number.isFinite)) return { error: "Your figures are not ready yet." };
    if (!(next >= 0 && next <= 1e8)) return { error: "Enter a monthly amount of 0 or more." };
    if (!(emi >= 0 && emi <= 1e8)) return { error: "Enter an EMI of 0 or more." };
    if (!(rate >= 0 && rate <= 30)) return { error: "Enter a growth rate from 0 to 30 per cent." };
    const base = { invested, flat, monthly, rate }, changed = { invested, flat, monthly: Math.max(0, next - emi), rate };
    const target = num(i.target);
    return {
      monthly: changed.monthly, short: emi > next ? emi - next : 0,
      rows: YEARS.map((years) => { const a = value(base, years * 12), b = value(changed, years * 12); return { years, base: a, changed: b, diff: b - a }; }),
      goal: target > 0 ? { base: reachIn(base, target), changed: reachIn(changed, target) } : null,
    };
  }

  return { YEARS, LIMIT, value, reachIn, compare };
});
