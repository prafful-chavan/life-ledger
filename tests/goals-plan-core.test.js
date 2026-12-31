const assert = require("assert");
const G = require("../goals-plan-core.js");
const TODAY = "2026-11-02";

// ── kinds ──
assert.strictEqual(G.kindOf({}), "save");
assert.strictEqual(G.kindOf({ kind: "income" }), "income");
assert.strictEqual(G.kindOf({ kind: "score" }), "score");
assert.strictEqual(G.kindOf({ kind: "networth" }), "networth");
assert.strictEqual(G.kindOf({ kind: "nonsense" }), "save", "an unknown kind is a normal money goal");
assert.strictEqual(G.kindOf(null), "save");
assert.strictEqual(G.isMoney({ kind: "income" }), false);
assert.strictEqual(G.isMoney({ kind: "score" }), false);
assert.strictEqual(G.isMoney({ kind: "networth" }), true);

// ── days left ──
assert.strictEqual(G.daysLeft("2026-11-03", TODAY), 1);
assert.strictEqual(G.daysLeft("2026-11-02", TODAY), 0);
assert.strictEqual(G.daysLeft("2026-11-01", TODAY), -1);
assert.strictEqual(G.daysLeft("2030-12-31", TODAY), 1520);
assert.strictEqual(G.daysLeft("garbage", TODAY), null);
assert.strictEqual(G.daysLeft(undefined, TODAY), null);

// ── one goal, no growth: remainder spread over the days ──
const farm = G.perDay({ target: 14000000, saved: 0, dueDate: "2030-12-31" }, TODAY);
assert.strictEqual(farm.remaining, 14000000);
assert.strictEqual(farm.days, 1520);
assert.strictEqual(farm.perDay, Math.ceil((14000000 / 1520 * 30.4375) / 30.4375));   // 9,211
assert.strictEqual(farm.perDay, 9211);
assert.strictEqual(farm.perMonth, Math.ceil(14000000 / 50), "whole months, rounded up: the same as the goal card");
// saved reduces it
assert.strictEqual(G.perDay({ target: 100000, saved: 40000, dueDate: "2027-11-02" }, TODAY).remaining, 60000);
// done at exactly the target and above it
assert.strictEqual(G.perDay({ target: 100, saved: 100, dueDate: "2027-01-01" }, TODAY).done, true);
assert.strictEqual(G.perDay({ target: 100, saved: 101, dueDate: "2027-01-01" }, TODAY).done, true);
assert.strictEqual(G.perDay({ target: 100, saved: 99, dueDate: "2027-01-01" }, TODAY).done, false);
// due today or late: the whole remainder is due now
const late = G.perDay({ target: 5000, saved: 1000, dueDate: "2026-11-01" }, TODAY);
assert.strictEqual(late.overdue, true); assert.strictEqual(late.perDay, 4000);
const dueToday = G.perDay({ target: 5000, saved: 1000, dueDate: TODAY }, TODAY);
assert.strictEqual(dueToday.overdue, true);
// one day left: not overdue, one day's worth is the whole remainder
const tomorrow = G.perDay({ target: 5000, saved: 1000, dueDate: "2026-11-03" }, TODAY);
assert.strictEqual(tomorrow.overdue, undefined); assert.strictEqual(tomorrow.perDay, 4000);
// no due date or no amount: not counted, and said why
const noDate = G.perDay({ target: 5000, saved: 0 }, TODAY);
assert.strictEqual(noDate.counted, false); assert.strictEqual(noDate.needsDate, true); assert.strictEqual(noDate.remaining, 5000);
const noAmount = G.perDay({ target: 0, saved: 0, dueDate: "2030-12-31" }, TODAY);
assert.strictEqual(noAmount.needsAmount, true); assert.strictEqual(noAmount.counted, false);
assert.strictEqual(G.perDay({ kind: "score", target: 100, dueDate: "2030-12-31" }, TODAY).counted, false);
assert.strictEqual(G.perDay({ kind: "score", target: 100, dueDate: "2030-12-31" }, TODAY).needsAmount, false);
assert.strictEqual(G.perDay({ kind: "income", target: 400000, dueDate: "2030-12-31" }, TODAY).counted, false);
// bad input never throws
assert.strictEqual(G.perDay(null, TODAY).counted, false);
assert.strictEqual(G.perDay({ target: "abc", saved: "x" }, TODAY).counted, false);
assert.strictEqual(G.perDay({ target: 1000, saved: -50, dueDate: "2027-11-02" }, TODAY).remaining, 1000, "negative progress counts as nothing saved");

// ── growth only moves the portfolio goal, and only when set ──
const nw = { kind: "networth", target: 90000000, saved: 8000000, dueDate: "2030-12-31" };
const flat = G.perDay(nw, TODAY, { growthPct: 0 });
const grown = G.perDay(nw, TODAY, { growthPct: 12 });
assert.strictEqual(flat.remaining, 82000000);
assert.ok(grown.perDay < flat.perDay, "growth lowers the saving needed");
assert.ok(grown.remaining < flat.remaining, "what is held grows");
assert.ok(grown.perDay > 0);
assert.deepStrictEqual(G.perDay(nw, TODAY), G.perDay(nw, TODAY, { growthPct: 0 }), "no setting means no growth");
assert.deepStrictEqual(G.perDay(nw, TODAY, { growthPct: -5 }), flat, "negative growth is ignored");
const ordinary = { target: 90000000, saved: 8000000, dueDate: "2030-12-31" };
assert.deepStrictEqual(G.perDay(ordinary, TODAY, { growthPct: 12 }), G.perDay(ordinary, TODAY, { growthPct: 0 }), "growth never applies to an ordinary goal");
// growth far enough ahead can finish the goal on its own
assert.strictEqual(G.perDay({ kind: "networth", target: 1000, saved: 900, dueDate: "2030-12-31" }, TODAY, { growthPct: 50 }).done, true);

// ── all goals together ──
const goals = [
  { id: "a", name: "Land", target: 14000000, saved: 0, dueDate: "2030-12-31" },
  { id: "b", name: "Gaming", target: 0, saved: 0, dueDate: "2030-12-31" },
  { id: "c", name: "Open", target: 5000, saved: 0 },
  { id: "d", name: "Done", target: 100, saved: 100, dueDate: "2027-01-01" },
  { id: "e", name: "Salary", kind: "income", target: 2000000, saved: 0 },
  { id: "f", name: "Weight", kind: "score", target: 100, saved: 10 },
];
const P = G.plan(goals, TODAY, { takeHomeMonthly: 300000, spendMonthly: 100000 });
assert.deepStrictEqual(P.items.map((x) => x.id), ["a", "d"]);
assert.deepStrictEqual(P.needsAmount.map((x) => x.id), ["b"]);
assert.deepStrictEqual(P.needsDate.map((x) => x.id), ["c"]);
assert.deepStrictEqual(P.notMoney.map((x) => x.id), ["e", "f"]);
assert.strictEqual(P.savePerDay, 9211, "the done goal asks for nothing");
assert.strictEqual(P.earn.needPerMonth, 100000 + P.savePerMonth);
assert.strictEqual(P.earn.needPerDay, Math.ceil(100000 / 30.4375 + P.savePerDay), "living costs a day plus what the goals ask a day");
assert.strictEqual(P.earn.havePerDay, Math.round(300000 / 30.4375));
assert.strictEqual(P.earn.gapPerDay, Math.max(0, P.earn.needPerDay - P.earn.havePerDay));
assert.strictEqual(P.earn.canSavePerMonth, 200000);
assert.strictEqual(P.earn.coveragePct, Math.round(200000 / P.savePerMonth * 100));
// covered goals show 100%, never above
const small = G.plan([{ id: "x", target: 30000, saved: 0, dueDate: "2027-11-02" }], TODAY, { takeHomeMonthly: 300000, spendMonthly: 100000 });
assert.strictEqual(small.earn.coveragePct, 100);
assert.strictEqual(small.earn.gapPerDay, 0);
// without income or spending the earn figure is withheld, never guessed
assert.strictEqual(G.plan(goals, TODAY, {}).earn, null);
assert.strictEqual(G.plan(goals, TODAY, { takeHomeMonthly: 300000 }).earn, null);
assert.strictEqual(G.plan(goals, TODAY, { spendMonthly: 100000 }).earn, null);
assert.strictEqual(G.plan(null, TODAY, {}).savePerDay, 0);
// nothing owed means nothing to earn beyond living costs
const none = G.plan([], TODAY, { takeHomeMonthly: 300000, spendMonthly: 100000 });
assert.strictEqual(none.earn.needPerMonth, 100000);
assert.strictEqual(none.earn.coveragePct, 100);
// spending above take-home: nothing can be saved, coverage 0
const broke = G.plan([{ id: "x", target: 30000, saved: 0, dueDate: "2027-11-02" }], TODAY, { takeHomeMonthly: 90000, spendMonthly: 100000 });
assert.strictEqual(broke.earn.canSavePerMonth, 0);
assert.strictEqual(broke.earn.coveragePct, 0);

// ── the sheet's goals ──
const sheetKeys = G.STARTER_GOALS.map((s) => s.key);
assert.strictEqual(new Set(sheetKeys).size, sheetKeys.length, "keys are unique");
assert.strictEqual(new Set(G.STARTER_GOALS.map((s) => s.name.toLowerCase())).size, G.STARTER_GOALS.length, "names are unique");
const home = { id: "goal-1", name: "Home", category: "Finance", owner: "Both", target: 4000000, saved: 500000, dueDate: "2028-06-30" };
const first = G.planStarterGoals([home], TODAY);
assert.strictEqual(first.add.length, G.STARTER_GOALS.length, "every sheet goal is added once");
assert.deepStrictEqual(first.update, [{ id: "goal-1", name: "Home", from: 4000000, changes: { target: 5000000, sheetKey: "sheet:home" } }]);
assert.ok(first.add.every((g) => g.dueDate === "2030-12-31" && g.sheetKey && g.id), "all carry the due date, a key and an id");
assert.ok(first.add.filter((g) => g.kind === "measure").every((g) => g.cat && g.unit && g.target > 0 && g.saved === 0), "every measured goal has a category, a unit and a target");
assert.strictEqual(first.add.filter((g) => g.kind === "measure").length, 12);
assert.strictEqual(first.add.find((g) => g.sheetKey === "sheet:net-worth").track, "All my assets");
assert.strictEqual(first.add.find((g) => g.sheetKey === "sheet:my-side-income").target, 25000);
assert.strictEqual(first.add.find((g) => g.sheetKey === "sheet:second-home").target, 5000000);
// the money goals' total (without Home and the net-worth goal)
const spendTotal = first.add.filter((g) => G.kindOf(g) === "save").reduce((s, g) => s + g.target, 0);
assert.strictEqual(spendTotal, 5000000 + 2500000 + 1200000 + 2000000 + 800000 + 100000 + 200000 + 80000 + 400000 + 150000 + 60000 + 50000 + 30000);
// running it again changes nothing
const applied = [home, ...first.add].map((g) => (first.update.find((u) => u.id === g.id) ? { ...g, ...first.update[0].changes } : g));
const second = G.planStarterGoals(applied, TODAY);
assert.strictEqual(second.add.length, 0); assert.strictEqual(second.update.length, 0);
assert.strictEqual(second.skipped.length, G.STARTER_GOALS.length);
// a goal the household typed with the same name is not duplicated
const typed = G.planStarterGoals([home, { id: "t", name: "Plot of land", target: 1 }], TODAY);
assert.strictEqual(typed.add.length, G.STARTER_GOALS.length - 1);
// Home already at or above the flat's price is not lowered
assert.strictEqual(G.planStarterGoals([{ ...home, target: 5000000 }], TODAY).update.length, 0);
assert.strictEqual(G.planStarterGoals([{ ...home, target: 6000000 }], TODAY).update.length, 0);
assert.strictEqual(G.planStarterGoals([{ ...home, target: 4999999 }], TODAY).update.length, 1);
// no Home at all: it is added
assert.ok(G.planStarterGoals([], TODAY).add.some((g) => g.sheetKey === "sheet:home" && g.target === 5000000));
assert.strictEqual(G.planStarterGoals(null, TODAY).add.length, G.STARTER_GOALS.length + 1);

// ── a made-up household's goals planned with the starter goals ──
const mixed = [
  { ...home, target: 5000000 },
  { id: "mf", name: "Mutual Fund Portfolio", target: 10000000, saved: 3000000, dueDate: "2027-10-22", track: "Mutual funds" },
  { id: "em", name: "Emergency fund", target: 200000, saved: 150000, dueDate: "2027-03-31" },
  ...first.add.map((g) => (g.kind === "networth" ? { ...g, saved: 9000000 } : g)),
];
const R = G.plan(mixed, TODAY, { takeHomeMonthly: 0, spendMonthly: 0 });
const byName = (n) => R.items.find((x) => x.name === n);
assert.strictEqual(byName("Home").remaining, 4500000);
assert.strictEqual(byName("Home").days, G.daysLeft("2028-06-30", TODAY));
assert.strictEqual(byName("Net worth of ₹5 Cr").remaining, 50000000 - 9000000);
assert.strictEqual(R.notMoney.length, 15, "twelve measured goals and three income goals are listed, not added in");
assert.strictEqual(R.needsAmount.length, 0, "every money goal in the sheet now has an amount");

// ── blind spots closed after the mutation run ──
// a ₹1 goal is a real goal; a goal with no amount, or not a money goal, reports exactly what it should
assert.strictEqual(G.perDay({ target: 1, saved: 0, dueDate: "2026-12-12" }, TODAY).counted, true);
assert.strictEqual(G.perDay({ target: 1, saved: 0, dueDate: "2026-12-12" }, TODAY).perMonth, 1);
assert.strictEqual(G.perDay({ target: 1 }, TODAY).needsDate, true);
assert.deepStrictEqual(G.perDay({ target: 0, dueDate: "2030-12-31" }, TODAY), { counted: false, needsAmount: true, remaining: 0, done: false, days: null, perDay: null, perMonth: null });
assert.deepStrictEqual(G.perDay({ kind: "income", target: 5 }, TODAY), { counted: false, needsAmount: false, remaining: 0, done: false, days: null, perDay: null, perMonth: null });
assert.deepStrictEqual(G.perDay({ target: 100, saved: 100, dueDate: "2027-01-01" }, TODAY), { counted: true, remaining: 0, done: true, days: 60, perDay: 0, perMonth: 0 });
assert.deepStrictEqual(G.perDay({ target: 5000, saved: 1000, dueDate: "2026-11-01" }, TODAY), { counted: true, remaining: 4000, done: false, overdue: true, days: 0, perDay: 4000, perMonth: 4000 });

// growth, checked against the formula written out independently
(function () {
  const target = 100000000, saved = 10000000, days = 1000, pct = 12;
  const r = Math.pow(1 + pct / 100, 1 / 12) - 1, n = days / 30.4375;
  const remaining = Math.round(target - saved * Math.pow(1 + pct / 100, days / 365.25));
  const monthly = remaining * r / (Math.pow(1 + r, n) - 1);
  const got = G.perDay({ kind: "networth", target, saved, dueDate: "2029-07-29" }, "2026-11-02", { growthPct: pct });
  assert.strictEqual(G.daysLeft("2029-07-29", "2026-11-02"), days);
  assert.strictEqual(got.remaining, remaining);
  assert.strictEqual(got.perMonth, Math.ceil(monthly));
  assert.strictEqual(got.perDay, Math.ceil(monthly / 30.4375));
  // 1% growth already counts; one day left with growth still uses the growth formula
  assert.ok(G.perDay({ kind: "networth", target, saved, dueDate: "2029-07-29" }, "2026-11-02", { growthPct: 1 }).remaining < target - saved);
  const oneDay = G.perDay({ kind: "networth", target: 1000000000, saved: 500000000, dueDate: "2026-11-03" }, TODAY, { growthPct: 12 });
  assert.ok(oneDay.remaining < 500000000, "growth over a single day is counted");
  assert.ok(G.perDay({ kind: "networth", target, saved, dueDate: TODAY }, TODAY, { growthPct: 12 }).overdue, "due today is overdue even with growth");
})();

// the inputs for the earn figure: any positive amount counts
assert.notStrictEqual(G.plan([], TODAY, { takeHomeMonthly: 1, spendMonthly: 100 }).earn, null);
assert.notStrictEqual(G.plan([], TODAY, { takeHomeMonthly: 100, spendMonthly: 1 }).earn, null);
assert.strictEqual(G.plan([], TODAY, { takeHomeMonthly: 0, spendMonthly: 100 }).earn, null);
// biggest ask first
const order = G.plan([
  { id: "small", target: 10000, saved: 0, dueDate: "2027-11-02" },
  { id: "big", target: 9000000, saved: 0, dueDate: "2027-11-02" },
  { id: "mid", target: 300000, saved: 0, dueDate: "2027-11-02" },
  { id: "done", target: 5, saved: 5, dueDate: "2027-11-02" },
], TODAY, {}).items.map((x) => x.id);
assert.deepStrictEqual(order, ["big", "mid", "small", "done"]);
// coverage: equal to what the household can save over what the goals ask, exactly
(function () {
  const g = [{ id: "x", target: 1200000, saved: 0, dueDate: "2027-11-02" }];
  const sp = G.plan(g, TODAY, {}).savePerMonth;
  const can = Math.round(sp * 0.9);
  const res = G.plan(g, TODAY, { takeHomeMonthly: 100000 + can, spendMonthly: 100000 });
  assert.strictEqual(res.earn.coveragePct, Math.round(can / sp * 100));
  assert.strictEqual(res.earn.canSavePerMonth, can);
})();
// take-home equal to spending: nothing is saved, and a tiny goal is not covered
assert.strictEqual(G.plan([{ id: "x", target: 1, saved: 0, dueDate: "2026-12-12" }], TODAY, { takeHomeMonthly: 100000, spendMonthly: 100000 }).earn.coveragePct, 0);
assert.strictEqual(G.plan([], TODAY, { takeHomeMonthly: 100000, spendMonthly: 100000 }).earn.coveragePct, 100, "nothing owed is fully covered");

// import: a renamed goal that carries the sheet key is not added again; a renamed Home is not re-added
const renamed = G.planStarterGoals([{ id: "r", name: "My farm", sheetKey: "sheet:land" }, { id: "h", name: "Flat", sheetKey: "sheet:home", target: 5000000 }], TODAY);
assert.ok(!renamed.add.some((g) => g.sheetKey === "sheet:land"));
assert.ok(!renamed.add.some((g) => g.sheetKey === "sheet:home"));
assert.strictEqual(G.planStarterGoals([{ id: "h", name: "Flat", sheetKey: "sheet:home", target: 5000000 }], TODAY).add.some((g) => g.sheetKey === "sheet:home"), false);
assert.deepStrictEqual(G.planStarterGoals([], TODAY, (k) => "id-" + k).add.find((g) => g.sheetKey === "sheet:home"), { id: "id-home", name: "Home", category: "Finance", owner: "Both", target: 5000000, saved: 0, dueDate: "2028-06-30", sheetKey: "sheet:home" });

// how long at today's saving: remaining over what can be saved each year, one decimal; none when nothing is saved or nothing is owed
(function () {
  const g = [{ id: "x", target: 2400000, saved: 0, dueDate: "2027-11-02" }];
  const r = G.plan(g, TODAY, { takeHomeMonthly: 300000, spendMonthly: 200000 });
  assert.strictEqual(r.totalRemaining, 2400000);
  assert.strictEqual(r.earn.yearsAtCurrentSaving, 2);          // 2,400,000 / (100,000 x 12)
  assert.strictEqual(G.plan(g, TODAY, { takeHomeMonthly: 200000, spendMonthly: 200000 }).earn.yearsAtCurrentSaving, null, "nothing saved: no answer");
  assert.strictEqual(G.plan([], TODAY, { takeHomeMonthly: 300000, spendMonthly: 200000 }).earn.yearsAtCurrentSaving, null, "nothing owed: no answer");
  const odd = G.plan([{ id: "y", target: 3500000, saved: 0, dueDate: "2027-11-02" }], TODAY, { takeHomeMonthly: 300000, spendMonthly: 200000 });
  assert.strictEqual(odd.earn.yearsAtCurrentSaving, 2.9);
  assert.strictEqual(G.plan([{ id: "z", target: 1, saved: 0, dueDate: "2027-11-02" }], TODAY, { takeHomeMonthly: 300000, spendMonthly: 200000 }).earn.yearsAtCurrentSaving, 0, "a rupee left is under a tenth of a year, not 'no answer'");
  assert.strictEqual(G.plan(g, TODAY, { takeHomeMonthly: 200001, spendMonthly: 200000 }).earn.yearsAtCurrentSaving, 200000, "saving a single rupee a month still gives an answer");      // 35 / 12 = 2.916 -> 2.9
})();

// ── categories, units, heights and the upgrade of goals saved before units existed ──
(function () {
  const sheet = (k) => G.STARTER_GOALS.find((x) => x.key === k);
  assert.strictEqual(sheet("weight-me").heightCm, 170);
  assert.strictEqual(sheet("weight-partner").heightCm, 160);
  assert.strictEqual(sheet("weight-partner").current, undefined, "no weight is made up");
  assert.strictEqual(sheet("weight-partner").target, 55);
  assert.strictEqual(sheet("weight-me").target, 65);
  // the default targets
  const want = { "family-time": ["people", "hours/week", 3], "couple-time": ["people", "hours/week", 7], "new-skill": ["skills", "hours/week", 5], speaking: ["skills", "hours/week", 2], reading: ["skills", "hours/week", 2], "side-project": ["skills", "hours/week", 5], "home-food": ["body", "days/week", 6], "self-care": ["body", "days/week", 5], "health-checks": ["body", "check-ups/year", 2], "late-nights": ["people", "count/month", 2] };
  for (const [k, [cat, unit, target]] of Object.entries(want)) { const x = sheet(k); assert.deepStrictEqual([x.cat, x.unit, x.target], [cat, unit, target], k); }
  assert.strictEqual(sheet("late-nights").direction, "atMost");
  assert.strictEqual(sheet("partner-salary").unit, "₹/year");
  assert.strictEqual(sheet("partner-side-income").unit, "₹/month");
  // My weight comes from his measurements when given, and is left unset when not
  const withW = G.planStarterGoals([home], TODAY, null, { weightKg: { Me: 72.5 } }).add.find((g) => g.sheetKey === "sheet:weight-me");
  assert.strictEqual(withW.current, 72.5); assert.strictEqual(withW.start, 72.5);
  const noW = G.planStarterGoals([home], TODAY, null, {}).add.find((g) => g.sheetKey === "sheet:weight-me");
  assert.strictEqual(noW.current, undefined, "no measurement means no weight is made up");
  assert.strictEqual(G.planStarterGoals([home], TODAY, null, { weightKg: { Me: 0 } }).add.find((g) => g.sheetKey === "sheet:weight-me").current, undefined, "a zero weight is not a weight");

  // goals saved by the first version (kind score, target 100) are upgraded in place, once
  const legacy = [home,
    { id: "o1", name: "Eat home-cooked food", kind: "score", target: 100, saved: 0, sheetKey: "sheet:home-food", dueDate: "2030-12-31" },
    { id: "o2", name: "Healthy weight (partner)", kind: "score", target: 100, saved: 0, sheetKey: "sheet:weight-partner", dueDate: "2030-12-31" },
    { id: "o3", name: "Partner: salary target for the next job", kind: "income", target: 1000000, saved: 0, sheetKey: "sheet:partner-salary" },
    { id: "o4", name: "Second home", target: 20000000, saved: 0, sheetKey: "sheet:second-home" }];
  const up = G.planStarterGoals(legacy, TODAY, null, { weightKg: { Me: 72.5 } });
  const upd = (id) => up.update.find((u) => u.id === id);
  assert.strictEqual(upd("o1").changes.unit, "days/week"); assert.strictEqual(upd("o1").changes.target, 6); assert.strictEqual(upd("o1").changes.kind, "measure");
  assert.strictEqual(upd("o2").changes.unit, "kg"); assert.strictEqual(upd("o2").changes.heightCm, 160);
  assert.strictEqual(upd("o3").changes.unit, "₹/year");
  assert.strictEqual(upd("o4"), undefined, "a money goal needs no upgrade");
  assert.ok(up.update.find((u) => u.id === home.id), "Home is still raised");
  assert.ok(up.add.some((g) => g.sheetKey === "sheet:late-nights"), "the missing goals are added");
  // applying the upgrade makes a second run a no-op
  const after = legacy.map((g) => { const u = up.update.find((x) => x.id === g.id); return u ? { ...g, ...u.changes } : g; }).concat(up.add);
  const again = G.planStarterGoals(after, TODAY, null, { weightKg: { Me: 72.5 } });
  assert.strictEqual(again.add.length, 0); assert.strictEqual(again.update.length, 0);
  assert.strictEqual(G.kindOf({ kind: "measure" }), "measure"); assert.strictEqual(G.isMoney({ kind: "measure" }), false);
  assert.strictEqual(G.perDay({ kind: "measure", target: 5, dueDate: "2030-12-31" }, TODAY).counted, false);
})();

// matched by name when no sheet key is on the goal; progress reset; a one-kilo weight is still a weight
(function () {
  const r = G.planStarterGoals([home, { id: "z", name: "Zzz", target: 1 }, { id: "n1", name: "Eat home-cooked food", kind: "score", target: 100, saved: 40 }], TODAY);
  const u = r.update.find((x) => x.id === "n1");
  assert.ok(u, "a goal with the sheet's name but no key is upgraded, and it is the right goal");
  assert.strictEqual(u.changes.saved, 0); assert.strictEqual(u.changes.unit, "days/week"); assert.strictEqual(u.changes.sheetKey, "sheet:home-food");
  assert.ok(!r.update.some((x) => x.id === "z"));
  assert.strictEqual(G.planStarterGoals([home], TODAY, null, { weightKg: { Me: 1 } }).add.find((g) => g.sheetKey === "sheet:weight-me").current, 1);
})();
// a household with its own list (keys this list does not know) is never touched, not even its Home goal
{
  const own = [home, { id: "a", name: "Our own goal", sheetKey: "sheet:something-of-ours", target: 5 }];
  const r = G.planStarterGoals(own, TODAY);
  assert.deepStrictEqual([r.add, r.update, r.ownList], [[], [], true]);
  assert.strictEqual(G.planStarterGoals([home], TODAY).ownList, undefined);
}
console.log("goals-plan-core tests passed");

// a net-worth goal is the same money as the saving goals: listed on its own, left out of every total and of the earn line
{
  const base = [{ id: "a", name: "Land", target: 14000000, saved: 0, dueDate: "2030-12-31" }];
  const nw = { id: "n", name: "Portfolio", kind: "networth", target: 90000000, saved: 8000000, dueDate: "2030-12-31" };
  const o = { takeHomeMonthly: 300000, spendMonthly: 100000 };
  const without = G.plan(base, TODAY, o), withNw = G.plan([...base, nw], TODAY, o);
  assert.strictEqual(withNw.savePerDay, without.savePerDay); assert.strictEqual(withNw.savePerMonth, without.savePerMonth);
  assert.strictEqual(withNw.totalRemaining, without.totalRemaining);
  assert.deepStrictEqual(withNw.earn, without.earn, "the earn line ignores it");
  assert.deepStrictEqual(withNw.networth.map((x) => x.id), ["n"]); assert.ok(withNw.networth[0].perDay > 0 && withNw.networth[0].perMonth > 0);
  assert.ok(withNw.items.some((x) => x.id === "n"), "still in the list of goals");
  assert.deepStrictEqual(without.networth, []);
  // a net-worth goal on its own: nothing to put aside, but its ask is still shown
  const only = G.plan([nw], TODAY, o);
  assert.strictEqual(only.savePerDay, 0); assert.strictEqual(only.earn.needPerMonth, 100000); assert.strictEqual(only.networth.length, 1);
}
