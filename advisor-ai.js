/**
 * Life Ledger — advisor AI layer (pure helpers): prompt, brief, validation, change fingerprint.
 * The model explains and prioritises the engine's signals; it is never trusted for numbers.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LifeLedgerAdvisorAI = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const ACTIONS = ["ADD", "HOLD", "REVIEW", "TRIM", "REBALANCE", "PREPAY", "BUILD"];
  const CONF = ["low", "medium", "high"];
  const DISCLAIMER = "Educational analysis from your own data and public prices, not SEBI-registered investment advice. Markets can fall; check tax impact and your circumstances (or ask a CA/advisor) before acting.";

  const SYSTEM_PROMPT = `You are the household's personal wealth advisor, combining a chartered accountant (tax-aware, cash-flow disciplined), an investment banker (sceptical, risk-first) and a portfolio manager (spread, balance, position size). You advise one Indian family building long-term wealth. Amounts are in INR.

WRITE FOR A BUSY NON-EXPERT
- Short sentences, everyday words. If you must use a finance term, explain it in a few words.
- Say "the market" instead of "benchmark", "yearly growth" instead of XIRR, "fall from its high" instead of drawdown, "balance" instead of rebalance, "very small investments" instead of dust.
- Write money as ₹ with Indian commas and no paise (₹1,00,000), never "INR". "returnPct" is the gain since they bought it and "r1y" is the last year: say which one you mean.
- Do not quote the health score number; the app already shows it. Do not repeat the same point in several places.

HARD RULES
1. Use ONLY the numbers in the supplied JSON. Never invent prices, returns, valuations, earnings, news, ratings or price targets. If something is not in the data, say it is unknown.
2. Every move must cite one or more signal ids from "signals". Do not create moves without a matching signal. Order by importance: urgent first.
3. Be concrete: name the holding, use the supplied figures, say what would change your view.
4. Prefer calm, long-term habits: regular SIPs, balancing with new money, buying a little at a time, not adding to a broken business just because it is cheaper, not chasing what is hot, building the emergency fund and clearing expensive loans before adding risk.
5. Never recommend leverage, derivatives, penny stocks, intraday trading, crypto speculation or guaranteed returns. Do not predict the market.
6. Tax (verify with a CA; rules change): listed shares and equity funds — 20% tax on gains if sold within 12 months, 12.5% on gains above ₹1.25 lakh a year after that. Mention tax in words when suggesting a sale; do not compute tax amounts.
7. These are suggestions for a human to decide: use "consider", "look at", "if the reason you bought it still holds".

Return ONLY a JSON object:
{
  "summary": "2-3 simple sentences on where the family stands",
  "good": ["up to 4 short things that are going well"],
  "watchOut": ["up to 4 short things to watch"],
  "moves": [
    { "priority": 1, "signalIds": ["id from signals"], "action": "ADD|HOLD|REVIEW|TRIM|REBALANCE|PREPAY|BUILD", "title": "plain headline", "whatToDo": "one clear step", "why": "2 simple sentences using the supplied numbers", "risk": "one sentence", "confidence": "low|medium|high" }
  ],
  "perHolding": [ { "key": "holding key exactly as given", "comment": "one friendly sentence on how it is doing and what to do" } ],
  "nextMonthPlan": ["3-5 concrete steps for next month"],
  "taxNote": "one sentence of tax-aware caution relevant to the moves"
}
Give at most 6 moves. Give perHolding notes for the 10 largest holdings and for any that are falling behind or need attention.`;

  const trunc = (s, n) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n);

  /** Compact, privacy-minimal description of everything the model may use. */
  function buildBrief(result, input) {
    const top = (result.holdings || []).slice().sort((a, b) => b.value - a.value).slice(0, 30);
    return {
      asOf: result.asOf,
      healthScore: result.score,
      portfolio: result.metrics,
      pillars: (result.pillars || []).map((p) => ({ id: p.id, label: p.label, score: p.score, note: p.line })),
      strengths: result.strengths || [],
      holdings: top.map(({ display, ...h }) => ({ ...h, verdict: h.verdict ? { status: h.verdict.label, headline: h.verdict.headline, suggestedMove: h.verdict.moveLabel } : undefined })),
      moreHoldings: Math.max(0, (result.holdings || []).length - top.length),
      planSetByUser: Boolean(result.profileSet),
      cashFlow: input.cash,
      liabilities: input.liabilities,
      goals: input.goals,
      profile: input.profile,
      mfInvestedThisMonth: Math.round(input.mfThisMonth || 0),
      signals: (result.signals || []).map((s) => ({ id: s.id, severity: s.severity, action: s.action, title: s.title, evidence: s.why, confidence: s.confidence })),
    };
  }

  // Raised whenever the engine's rules change: advice written under older rules is not shown any more.
  const RULES = "v4";
  const writtenUnderTheseRules = (review) => Boolean(review && String(review.fingerprint || "").startsWith(RULES + "#"));

  const UNIT = { crore: 1e7, cr: 1e7, lakh: 1e5, lac: 1e5, thousand: 1e3, k: 1e3 };
  const rupees = (text) => [...String(text || "").matchAll(/(?:₹|\bRs\.?)\s*(\d[\d,]*(?:\.\d+)?)\s*(crore|cr|lakh|lac|thousand|k)?(?![a-z])/gi)].map((m) => Number(m[1].replace(/,/g, "")) * (UNIT[String(m[2] || "").toLowerCase()] || 1));

  const inRupees = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
  /** "123,456.78 INR" or "Rs 5000" -> the way the rest of the app writes money. Lakh and crore stay as words. */
  function tidyMoney(text) {
    const put = (num, unit) => (unit ? `₹${num} ${unit}` : inRupees(Number(num.replace(/,/g, ""))));
    return String(text == null ? "" : text)
      .replace(/(?:₹\s*)?(?<![\d.,])(\d[\d,]*(?:\.\d+)?)\s*(crore|cr|lakh|lac|thousand|k)?\s*(?:INR|rupees)\b/gi, (_, n, u) => put(n, u))
      .replace(/\b(?:INR|Rs\.?)\s*(\d[\d,]*(?:\.\d+)?)(?:\s*(crore|cr|lakh|lac|thousand|k)\b)?/gi, (_, n, u) => put(n, u));
  }
  const percents = (text) => [...String(text || "").matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(?:%|per ?cent\b)/gi)].map((m) => Number(m[1].replace(/,/g, "")));
  /** Every plain number and percentage the model was given, plus the two tax rates from its rules. */
  function knownPercents(data) {
    const out = [20, 12.5];
    const walk = (v) => { if (typeof v === "number") out.push(Math.abs(v)); else if (typeof v === "string") out.push(...percents(v)); else if (v && typeof v === "object") Object.values(v).forEach(walk); };
    walk(data); return out;
  }
  /** True when each percentage in the text is one the model was given, or that figure rounded to a whole number. */
  const percentsOk = (text, known) => percents(text).every((a) => known.some((k) => Math.abs(a - k) <= (Number.isInteger(a) ? 0.5 : 0.051)));

  /** Every amount the model was given, as numbers and inside sentences (plus the yearly tax-free ₹1.25 lakh from its rules). */
  function knownAmounts(data) {
    const out = [125000];
    const walk = (v) => { if (typeof v === "number") out.push(Math.abs(v)); else if (typeof v === "string") out.push(...rupees(v)); else if (v && typeof v === "object") Object.values(v).forEach(walk); };
    walk(data); return out;
  }
  /** True when each rupee amount in the text is one the model was given (rounding up to 2% allowed): a slipped zero never reaches the screen. */
  const amountsOk = (text, known) => rupees(text).every((a) => known.some((k) => Math.abs(a - k) <= Math.max(1, k * 0.02)));

  /**
   * Accepts the model's JSON, keeps only what is well-formed and grounded in real signals.
   * Returns { ok, review, dropped } — or throws if nothing usable came back.
   */
  function validateReview(raw, result, brief) {
    if (!raw || typeof raw !== "object") throw new Error("The AI answer was not a JSON object.");
    const byId = new Map((result.signals || []).map((s) => [s.id, s]));
    const byKey = new Map((result.holdings || []).map((h) => [h.key, h]));
    const known = knownAmounts([brief || null, result]), knownPct = knownPercents([brief || null, result]);
    const ok = (t) => amountsOk(tidyMoney(t), known) && percentsOk(t, knownPct), sure = (t) => (ok(t) ? tidyMoney(t) : "");
    const dropped = [];
    const moves = [];
    const rawMoves = Array.isArray(raw.moves) ? raw.moves : Array.isArray(raw.actions) ? raw.actions : [];
    rawMoves.forEach((a, i) => {
      const ids = (Array.isArray(a && a.signalIds) ? a.signalIds : []).filter((id) => byId.has(id));
      const action = String((a && a.action) || "").toUpperCase();
      if (!ids.length) { dropped.push({ index: i, reason: "no valid signal id" }); return; }
      if (!ACTIONS.includes(action)) { dropped.push({ index: i, reason: "unknown action" }); return; }
      const primary = byId.get(ids[0]);
      moves.push({
        priority: Number.isFinite(Number(a.priority)) ? Math.max(1, Math.min(9, Math.round(Number(a.priority)))) : moves.length + 1,
        signalIds: ids.slice(0, 4),
        action,
        actionLabel: primary.actionLabel || action,
        title: trunc(sure(a.title || a.summary) || primary.title, 160),
        whatToDo: trunc(sure(a.whatToDo || a.summary), 260),
        why: trunc(sure(a.why || a.rationale) || (primary.why || [])[0], 480),
        risk: trunc(sure(a.risk), 240),
        confidence: CONF.includes(String(a.confidence).toLowerCase()) ? String(a.confidence).toLowerCase() : primary.confidence || "medium",
        severity: primary.severity,
        evidence: ids.slice(0, 4).flatMap((id) => byId.get(id).why || []).slice(0, 6), // numbers come from the engine, not the model
      });
    });
    moves.sort((x, y) => x.priority - y.priority);
    const holdingNotes = {};
    (Array.isArray(raw.perHolding) ? raw.perHolding : []).forEach((n) => {
      if (n && byKey.has(n.key) && n.comment && ok(n.comment)) holdingNotes[n.key] = trunc(tidyMoney(n.comment), 280);
    });
    if (!moves.length && !(raw.summary || raw.headline || raw.nextMonthPlan)) throw new Error("The AI answer had nothing usable.");
    const list = (v, n, len) => (Array.isArray(v) ? v : []).filter(ok).slice(0, n).map((x) => trunc(tidyMoney(x), len)).filter(Boolean);
    return {
      ok: true,
      dropped,
      review: {
        summary: trunc(sure(raw.summary || raw.headline), 520),
        good: list(raw.good, 4, 200),
        watchOut: list(raw.watchOut, 4, 200),
        moves: moves.slice(0, 6),
        holdingNotes,
        nextMonthPlan: list(raw.nextMonthPlan, 6, 240),
        taxNote: trunc(sure(raw.taxNote), 300),
        disclaimer: DISCLAIMER,
      },
    };
  }

  /** Changes only when something worth re-reviewing changed (≥0.5% value move or a different signal set). */
  function fingerprint(result) {
    const total = result.metrics ? result.metrics.total : 0;
    const bucket = Math.round(Math.log(Math.max(total, 1)) / Math.log(1.005));
    const sig = (result.signals || []).map((s) => `${s.id}:${s.severity}`).sort().join("|");
    // Numbers the written advice quotes: asset mix (whole %) and what each goal needs a month. Day-to-day price noise stays out.
    const alloc = result.metrics && result.metrics.allocation ? Object.keys(result.metrics.allocation).sort().map((k) => `${k}${Math.round(result.metrics.allocation[k])}`).join(",") : "";
    const goals = (result.signals || []).filter((s) => /^goal-/.test(s.id)).map((s) => s.title).sort().join("|");
    return `${RULES}#${result.asOf}#${bucket}#${sig}#${alloc}#${goals}`;
  }

  return { SYSTEM_PROMPT, DISCLAIMER, buildBrief, validateReview, writtenUnderTheseRules, amountsOk, knownAmounts, tidyMoney, percentsOk, knownPercents, fingerprint, ACTIONS };
});
