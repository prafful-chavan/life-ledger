const assert = require("assert");
const app = require("../app.js");

// Household with two salaries and steady spending; goals include a portfolio goal that follows all assets
const income = [];
for (const m of ["2026-08", "2026-09", "2026-10"]) {
  income.push({ person: "Me", type: "Salary", date: m + "-28", netSalary: 200000 });
  income.push({ person: "Wife", type: "Salary", date: m + "-28", netSalary: 60000 });
}
const expenses = [];   // the six full months before whatever month it is now, so the test never depends on the date
const now = new Date(Date.now() + 5.5 * 3600e3);   // India date, as the app uses
for (let i = 1; i <= 6; i++) expenses.push({ date: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 10)).toISOString().slice(0, 10), amount: 90000, category: "Home" });
app.__setStateForTest({
  income, expenses, mutualFunds: [], stocks: [], gold: [], assets: [], liabilities: [],
  ruleSettings: {},
  goals: [
    { id: "f", name: "Farm", owner: "Both", target: 15000000, saved: 0, dueDate: "2030-12-31" },
    { id: "w", name: "Weight", owner: "Me", kind: "score", target: 100, saved: 10 },
    { id: "i", name: "Business", owner: "Wife", kind: "income", target: 400000, saved: 0 },
    { id: "g", name: "Gaming", owner: "Me", target: 0, saved: 0, dueDate: "2030-12-31" },
  ],
});
const o = app.goalsPlanOptions();
assert.strictEqual(o.takeHomeMonthly, 260000, "both salaries, the steady month");
assert.strictEqual(o.spendMonthly, 90000, "average of the last six full months");
assert.strictEqual(o.growthPct, 0, "no growth unless the household sets it");
const p = app.goalsPlan();
assert.strictEqual(p.items.length, 1);
assert.strictEqual(p.notMoney.length, 2);
assert.strictEqual(p.needsAmount.length, 1);
assert.ok(p.savePerDay > 0 && p.earn.needPerMonth === 90000 + p.savePerMonth);
assert.strictEqual(p.earn.canSavePerMonth, 170000);

// the growth setting is read from the household's settings
app.__setStateForTest({ income, expenses, mutualFunds: [], stocks: [], gold: [], assets: [], liabilities: [], ruleSettings: { goalGrowthPct: 12 }, goals: [] });
assert.strictEqual(app.goalsPlanOptions().growthPct, 12);
// the plan and the goal's own card ask for the same amount a month, whatever the date
const G = require("../goals-plan-core.js"), M = require("../goals-measure-core.js");
for (const [target, saved, dueDate] of [[9000000, 700000, "2028-04-11"], [250000, 40000, "2027-02-15"], [80000, 0, "2026-11-20"], [5000, 0, "2026-11-03"], [5000, 0, "2026-10-01"]]) {
  const g = { target, saved, dueDate }; assert.strictEqual(G.perDay(g, "2026-11-02").perMonth, app.goalNeedPerMonth(g, "2026-11-02").perMonth, dueDate);
}
// a habit is met for a while, never a completed goal; a real finish still counts
const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const cap = { kind: "measure", cat: "people", unit: "count/month", target: 3, direction: "atMost" }, hours = { kind: "measure", cat: "skills", unit: "hours/week", target: 2 };
assert.strictEqual(app.goalDone(cap), false, "nothing logged is not an achievement"); assert.strictEqual(app.goalDone({ ...hours, log: [{ date: today, value: 2 }] }), false);
assert.strictEqual(M.view({ ...hours, log: [{ date: today, value: 2 }] }, today).done, true, "this week is still met");
assert.strictEqual(M.view(cap, today).headline, "None logged this month, at most 3"); assert.strictEqual(M.view({ ...cap, log: [{ date: today, value: 1 }] }, today).headline, "1 this month, at most 3");
assert.strictEqual(app.goalDone({ kind: "measure", unit: "kg", target: 60, current: 59 }), true); assert.strictEqual(app.goalDone({ target: 10, saved: 10 }), true); assert.strictEqual(app.goalDone({ target: 10, saved: 9 }), false);
// progress for sorting is the figure on the card, in the goal's own unit
assert.strictEqual(app.goalProgressPct({ kind: "income", unit: "₹/month", target: 1000, current: 400, saved: 0 }), 40); assert.strictEqual(app.goalProgressPct({ target: 200, saved: 50 }), 25);
assert.strictEqual(app.goalProgressPct({ target: 200, saved: 900 }), 100); assert.strictEqual(app.goalProgressPct({ target: 0, saved: 0 }), 0);
// the page says how recent the income is
app.__setStateForTest({ income: [{ person: "Me", type: "Salary", date: "2026-10-28" }, { person: "Me", type: "Salary", date: "2026-09-28" }, { person: "Me", type: "Interest", date: "2026-12-01" }, { person: "Wife", type: "Salary", date: "2026-08-31" }], goals: [] });
assert.ok(/^payslips up to Oct 2026 \(.+\) and Aug 2026 \(.+\)$/.test(app.payslipMonths()), app.payslipMonths());
app.__setStateForTest({ income: [], goals: [] }); assert.strictEqual(app.payslipMonths(), "your payslips");
console.log("goals-plan-app tests passed");
