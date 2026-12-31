/**
 * Goal planning, pure (no page, no clock, no storage): what each money goal needs per day, what the household must earn per day
 * to fund all of them on their dates, and the import of the goals written in the household's salary sheet ("Our Goals - Needs").
 *
 * A goal may carry a `kind`: "save" (default; a pile of money by a date), "networth" (follows holdings, the big portfolio
 * target), "income" (target is a monthly or yearly income, not a pile), "measure" (not money: kg, hours a week, days a week,
 * counts; worked out in goals-measure-core.js) or "score" (older goals with progress typed in 0-100).
 * Only "save" and "networth" goals with an amount and a due date ask for money; the others are listed, never added in.
 *
 * Numbers that are not in the household's own data are never made up: growth on the portfolio is 0 unless the household
 * sets it, and a goal with no amount is reported as "needs an amount" instead of being counted as zero.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LifeLedgerGoalsPlan = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const MONTH_DAYS = 30.4375, YEAR_DAYS = 365.25, DAY = 86400000;
  const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  const iso = (s) => (/^\d{4}-\d{2}-\d{2}/.test(String(s || "")) ? String(s).slice(0, 10) : null);
  const dayNumber = (s) => { const d = iso(s); if (!d) return null; const t = Date.parse(d + "T00:00:00Z"); return Number.isFinite(t) ? t / DAY : null; };

  function kindOf(goal) {
    const k = goal && goal.kind;
    return k === "income" || k === "score" || k === "measure" || k === "networth" ? k : "save";
  }
  const isMoney = (goal) => { const k = kindOf(goal); return k === "save" || k === "networth"; };

  /** Whole days from `today` to the due date; null with no usable date; 0 or below means it is due now or late. */
  function daysLeft(dueDate, today) {
    const a = dayNumber(dueDate), b = dayNumber(today);
    return a == null || b == null ? null : Math.round(a - b);
  }

  /**
   * What one money goal needs. `growthPct` (yearly) is used only for "networth" goals: what is held today grows, and the
   * regular saving needed is what the growth does not cover. Everything else needs the plain remainder spread over the days.
   */
  function perDay(goal, today, opts) {
    const g = goal || {}, growth = Math.max(0, num(opts && opts.growthPct));
    const target = num(g.target), saved = Math.max(0, num(g.saved));
    if (!isMoney(g) || !(target > 0)) return { counted: false, needsAmount: isMoney(g) && !(target > 0), remaining: 0, done: false, days: null, perDay: null, perMonth: null };
    const days = daysLeft(g.dueDate, today);
    const grows = kindOf(g) === "networth" && growth > 0 && days != null && days > 0;
    const future = grows ? saved * Math.pow(1 + growth / 100, days / YEAR_DAYS) : saved;
    const remaining = Math.max(0, Math.round(target - future));
    if (remaining === 0) return { counted: true, remaining: 0, done: true, days, perDay: 0, perMonth: 0 };
    if (days == null) return { counted: false, needsDate: true, remaining, done: false, days: null, perDay: null, perMonth: null };
    if (days <= 0) return { counted: true, remaining, done: false, overdue: true, days: 0, perDay: remaining, perMonth: remaining };
    if (!grows) {
      // The same rule as the goal's own card and the advisor: whole months, rounded up. The daily figure spreads it over the days.
      const months = Math.max(1, Math.ceil(days / MONTH_DAYS));
      return { counted: true, remaining, done: false, days, perDay: Math.ceil(remaining / days), perMonth: Math.ceil(remaining / months) };
    }
    let monthly;
    {
      const r = Math.pow(1 + growth / 100, 1 / 12) - 1, n = days / MONTH_DAYS;
      monthly = (remaining * r) / (Math.pow(1 + r, n) - 1);
    }
    return { counted: true, remaining, done: false, days, perDay: Math.ceil(monthly / MONTH_DAYS), perMonth: Math.ceil(monthly) };
  }

  /**
   * All goals together. `takeHomeMonthly` is what the household takes home in a month and `spendMonthly` what it spends (both
   * from the household's own payslips and expenses). The save-per-day figure is what the goals ask for; the earn-per-day figure
   * is that plus what already goes on living costs, set against what comes in today.
   */
  function plan(goals, today, opts) {
    const o = opts || {};
    const items = [], needsAmount = [], needsDate = [], notMoney = [];
    for (const g of goals || []) {
      if (!isMoney(g)) { notMoney.push({ id: g.id, name: g.name, kind: kindOf(g) }); continue; }
      const p = perDay(g, today, o);
      const row = { id: g.id, name: g.name, kind: kindOf(g), dueDate: g.dueDate || null, ...p };
      if (p.needsAmount) needsAmount.push(row);
      else if (p.needsDate) needsDate.push(row);
      else items.push(row);
    }
    // A net-worth goal ("reach X in total") is the same money as the saving goals, so it is shown on its own and left out of the totals
    const networth = items.filter((x) => x.kind === "networth");
    const open = items.filter((x) => !x.done && x.kind !== "networth");
    const savePerMonth = open.reduce((s, x) => s + x.perMonth, 0);
    const savePerDay = open.reduce((s, x) => s + x.perDay, 0);
    const totalRemaining = open.reduce((s, x) => s + x.remaining, 0);
    const take = Math.max(0, num(o.takeHomeMonthly)), spend = Math.max(0, num(o.spendMonthly));
    const haveInputs = take > 0 && spend > 0;
    const needMonthly = spend + savePerMonth, needPerDay = Math.ceil(spend / MONTH_DAYS + savePerDay);
    const canSaveMonthly = haveInputs ? Math.max(0, take - spend) : null;
    return {
      items: items.sort((a, b) => (b.perDay || 0) - (a.perDay || 0)),
      needsAmount, needsDate, notMoney, networth,
      savePerDay, savePerMonth, totalRemaining,
      earn: !haveInputs ? null : {
        needPerDay, needPerMonth: Math.ceil(needMonthly),
        havePerDay: Math.round(take / MONTH_DAYS), havePerMonth: Math.round(take),
        spendPerDay: Math.round(spend / MONTH_DAYS), spendPerMonth: Math.round(spend),
        gapPerDay: Math.max(0, needPerDay - Math.round(take / MONTH_DAYS)),
        canSavePerMonth: Math.round(canSaveMonthly),
        // how long everything would take if the household kept saving what it saves now (no growth), in years
        yearsAtCurrentSaving: totalRemaining > 0 && canSaveMonthly > 0 ? Math.round((totalRemaining / (canSaveMonthly * 12)) * 10) / 10 : null,
        coveragePct: savePerMonth > 0 ? Math.min(100, Math.round((canSaveMonthly / savePerMonth) * 100)) : 100,
      },
    };
  }

  // ── starter goals: neutral examples anyone can add once and then edit. A household's own goals live only in its vault. ──
  const BY = "2030-12-31";
  const L = 100000, CR = 10000000;
  const M = (cat, unit, target, extra) => ({ kind: "measure", cat, unit, target, ...(extra || {}) });
  const STARTER_GOALS = [
    // body and health (heights are examples; each is edited on its card)
    { key: "health-checks", name: "Yearly health check-ups for the family", category: "Health", owner: "Both", ...M("body", "check-ups/year", 2) },
    { key: "weight-me", name: "Healthy weight (me)", category: "Health", owner: "Me", ...M("body", "kg", 65, { direction: "down", heightCm: 170, track: "Body measurements" }) },
    { key: "weight-partner", name: "Healthy weight (partner)", category: "Health", owner: "Wife", ...M("body", "kg", 55, { direction: "down", heightCm: 160 }) },
    { key: "self-care", name: "Self-care for both", category: "Health", owner: "Both", ...M("body", "days/week", 5) },
    { key: "home-food", name: "Eat home-cooked food", category: "Health", owner: "Both", ...M("body", "days/week", 6) },
    // time with people
    { key: "couple-time", name: "Time together", category: "Family", owner: "Both", ...M("people", "hours/week", 7) },
    { key: "late-nights", name: "At most 2 late work nights a month", category: "Family", owner: "Both", ...M("people", "count/month", 2, { direction: "atMost" }) },
    { key: "family-time", name: "More time with family", category: "Family", owner: "Both", ...M("people", "hours/week", 3) },
    // skills and work
    { key: "reading", name: "Read more books", category: "Personal", owner: "Both", ...M("skills", "hours/week", 2) },
    { key: "speaking", name: "Public speaking practice", category: "Personal", owner: "Both", ...M("skills", "hours/week", 2) },
    { key: "new-skill", name: "Learn a new skill", category: "Career", owner: "Both", ...M("skills", "hours/week", 5) },
    { key: "side-project", name: "Work on a side project", category: "Career", owner: "Both", ...M("skills", "hours/week", 5) },
    // income targets: the target is a monthly or yearly income, not a pile of money
    { key: "partner-salary", name: "Partner: salary target for the next job", category: "Career", owner: "Wife", kind: "income", cat: "income", unit: "₹/year", target: 10 * L, track: "Salary (yearly gross)" },
    { key: "partner-side-income", name: "Partner: side income", category: "Career", owner: "Wife", kind: "income", cat: "income", unit: "₹/month", target: 0.5 * L },
    { key: "my-side-income", name: "Me: side income", category: "Career", owner: "Me", kind: "income", cat: "income", unit: "₹/month", target: 0.25 * L },
    // money goals: round example amounts, not quotes
    { key: "net-worth", name: "Net worth of ₹5 Cr", category: "Finance", owner: "Both", kind: "networth", track: "All my assets", target: 5 * CR },
    { key: "second-home", name: "Second home", category: "Finance", owner: "Both", target: 50 * L },
    { key: "land", name: "Plot of land", category: "Finance", owner: "Both", target: 25 * L },
    { key: "car", name: "Car", category: "Finance", owner: "Both", target: 12 * L },
    { key: "education", name: "Higher education", category: "Finance", owner: "Both", target: 20 * L },
    { key: "renovation", name: "Home renovation", category: "Finance", owner: "Both", target: 8 * L },
    { key: "laptop", name: "New laptop", category: "Finance", owner: "Me", target: 1 * L },
    { key: "furniture", name: "Furniture", category: "Finance", owner: "Both", target: 2 * L },
    { key: "camera", name: "Camera", category: "Finance", owner: "Me", target: 0.8 * L },
    { key: "trip-abroad", name: "A trip abroad", category: "Travel", owner: "Both", target: 4 * L },
    { key: "trips-near", name: "Weekend trips", category: "Travel", owner: "Both", target: 1.5 * L },
    { key: "festival", name: "Festival shopping", category: "Personal", owner: "Both", target: 0.6 * L },
    { key: "gifts", name: "Gifts", category: "Personal", owner: "Me", target: 0.5 * L },
    { key: "bicycle", name: "Bicycle", category: "Personal", owner: "Both", target: 0.3 * L },
  ];
  /** The "Home" goal's example price; an existing Home goal below it is raised to it (asked first). */
  const HOME_TARGET = 0.5 * CR;
  const isHome = (g) => /^\s*home\s*$/i.test(String(g && g.name || ""));
  const MEASURED = (s) => s.kind === "measure" || s.kind === "income";

  /**
   * What adding the starter goals would do to the goals already there: add what is missing, raise "Home" to its example price once,
   * and give the starter list's earlier "progress out of 100" goals their category and unit (kg, hours a week, income). Safe to run
   * twice: a goal that already has its category and unit, or the same name, is left alone.
   * A household that brought its own list (goals carrying a key this list does not know) is never touched.
   * `ctx.weightKg` may carry the latest measured weight per person ({ Me: 72 }) for the goals that follow body measurements.
   */
  function planStarterGoals(existing, today, idMaker, ctx) {
    const have = existing || [];
    const bySheetKey = new Map(have.filter((g) => g && g.sheetKey).map((g) => [g.sheetKey, g]));
    const known = new Set(["sheet:home", ...STARTER_GOALS.map((s) => "sheet:" + s.key)]);
    if ([...bySheetKey.keys()].some((k) => !known.has(k))) return { add: [], update: [], skipped: [], ownList: true };
    const names = new Set(have.map((g) => String(g && g.name || "").trim().toLowerCase()));
    const make = idMaker || ((k) => "sheet-" + k);
    const weights = (ctx && ctx.weightKg) || {};
    const add = [], update = [], skipped = [];
    const fields = (s) => {
      const { key, name, category, owner, ...rest } = s;
      if (s.track === "Body measurements" && s.heightCm && num(weights[s.owner]) > 0) { rest.current = weights[s.owner]; rest.start = weights[s.owner]; }
      return rest;
    };
    for (const s of STARTER_GOALS) {
      const existingGoal = bySheetKey.get("sheet:" + s.key) || (names.has(s.name.toLowerCase()) ? have.find((g) => String(g.name || "").trim().toLowerCase() === s.name.toLowerCase()) : null);
      if (existingGoal) {
        if (MEASURED(s) && !existingGoal.cat) update.push({ id: existingGoal.id, name: existingGoal.name, measure: true, changes: { ...fields(s), saved: 0, sheetKey: "sheet:" + s.key } });
        else skipped.push(s.name);
        continue;
      }
      add.push({ id: make(s.key), name: s.name, category: s.category, owner: s.owner, ...fields(s), saved: 0, dueDate: BY, sheetKey: "sheet:" + s.key });
    }
    const home = have.find((g) => isHome(g) && !g.sheetKey);
    if (home && num(home.target) < HOME_TARGET) update.push({ id: home.id, name: home.name, from: num(home.target), changes: { target: HOME_TARGET, sheetKey: "sheet:home" } });
    else if (!home && !bySheetKey.has("sheet:home") && !names.has("home")) {
      add.push({ id: make("home"), name: "Home", category: "Finance", owner: "Both", target: HOME_TARGET, saved: 0, dueDate: "2028-06-30", sheetKey: "sheet:home" });
    }
    return { add, update, skipped };
  }

  return { MONTH_DAYS, kindOf, isMoney, daysLeft, perDay, plan, STARTER_GOALS, HOME_TARGET, planStarterGoals };
});
