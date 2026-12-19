// "Everything" on Home: one line per part of the app. Made-up household (no real data).
const assert = require("assert");
const fs = require("fs"), path = require("path");
const G = require("../glance-views.js");

const TODAY = "2026-03-16";
const data = {
  snapshot: { totalAssets: 1000000, mutualFunds: 400000, stocks: 100000, usStocks: 0, gold: 50000, fd: 100000, epf: 60000, ppf: 30000, bonds: 10000, bankSaving: 250000 },
  month: { expenses: 40000, income: 150000, savingsRate: 73, incomeLabel: "latest, Feb 2026" },
  cards: { total: 3, unpaidTotal: 4600, overdue: 2 }, dayMeter: { need: 9000, have: 4000 }, taxText: "Prafful ₹1,000 this year", advisorScore: 88,
  sales: 3, salesPending: 1, stale: 2,
  goals: [{ name: "Later", dueDate: "2027-01-01" }, { name: "Trip", dueDate: "2026-09-16" }, { name: "Past", dueDate: "2025-01-01" }, { name: "" }],
  activities: [{ type: "cycling", date: "2026-03-07" }, { type: "steps", date: "2026-03-16" }], workouts: [{ date: "2026-03-01" }],
  body: [{ date: "2026-01-01", weight: 82 }, { date: "2026-03-01", weight: 80 }, { date: "2026-03-10", weight: 0 }],
  tasks: [{ done: false }, { done: true }, { done: false }], habits: [{ name: "SECRET", streak: 4 }, { streak: 9 }], policies: 2, documents: 1148,
};
const rows = (d) => Object.fromEntries(G.build(d, TODAY).flatMap((g) => g.rows).map((r) => [r.key, r]));
const r = rows(data);

assert.deepStrictEqual(G.build(data, TODAY).map((g) => g.title), ["Money", "Investments", "Life", "More"]);
assert.strictEqual(G.money(12345678), "₹1.23 Cr"); assert.strictEqual(G.money(250000), "₹2.5 L"); assert.strictEqual(G.money(-4600), "−₹4,600"); assert.strictEqual(G.money(100000), "₹1 L");
assert.deepStrictEqual([r.spending.value, r.spending.sub, r.spending.go], ["₹40,000", "73% of salary left", "finance:expenses"]);
assert.deepStrictEqual([r.salary.value, r.salary.sub], ["₹1.5 L", "latest, Feb 2026"]);
assert.deepStrictEqual([r.cards.value, r.cards.sub, r.cards.tone], ["₹4,600", "2 bills past due, no payment seen yet", "warn"]);
assert.deepStrictEqual([r.mf.value, r.mf.sub], ["₹4 L", "40% of what you own"]);
assert.strictEqual(r.safe.value, "₹2 L", "FD + EPF + PPF + bonds");
assert.ok(!r.us, "nothing held: no line");
assert.deepStrictEqual([r.perday.value, r.perday.sub], ["₹9,000 needed", "you take home ₹4,000 a day"]);
assert.deepStrictEqual([r.sold.value, r.sold.sub, r.sold.tone], ["1 to fill in", "3 sales recorded", "warn"]);
assert.strictEqual(r.goals.value, "3 goals", "a goal without a name is not counted");
assert.ok(/^next: Trip, 16 Sep/.test(r.goals.sub), r.goals.sub);
assert.deepStrictEqual([r.health.value, r.health.sub, r.health.tone], ["80 kg", "last exercise 9 days ago", "warn"], "steps are not exercise; a zero weight is skipped");
assert.strictEqual(r.habits.value, "9 days");
assert.strictEqual(r.todo.value, "2 tasks");
assert.strictEqual(r.advisor.value, "88 of 100");
assert.strictEqual(r.documents.value, "1,148");
assert.strictEqual(r.stale.value, "2 values");

// an empty app: no invented figures, no broken words
{
  const e = rows({});
  for (const k of ["spending", "salary", "cards", "mf", "stocks", "safe", "perday", "stale"]) assert.ok(!e[k], k + " needs data");
  assert.strictEqual(e.health.sub, "no exercise logged yet");
  assert.strictEqual(e.advisor.value, ""); assert.strictEqual(e.todo.value, "Nothing open");
  assert.ok(!/NaN|undefined|null|\[object/.test(G.html(G.build({}, TODAY), new Set())));
}

// markup: every line goes somewhere that exists
const h = G.html(G.build(data, TODAY), new Set(["pnlPanel"]));
assert.ok(!/SECRET/.test(h), "habit names are never shown");
assert.ok(/data-open="pnlPanel" aria-expanded="true"/.test(h) && /data-open="salesPanel" aria-expanded="false"/.test(h));
assert.ok(/&lt;x&gt;/.test(G.html([{ title: "<x>", rows: [{ key: "a", label: "<x>", value: "", sub: "", go: "goals" }] }], null)));
const index = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
for (const row of Object.values(r)) {
  if (row.go) { const [view, tab] = row.go.split(":"); assert.ok(index.includes(`data-view="${view}"`), "page " + view); if (tab) assert.ok(index.includes(`data-finance-tab="${tab}"`), "tab " + tab); }
  else assert.ok(new RegExp(`id="${row.open}"|class="${row.open}"`).test(index), "card " + row.open);
}

console.log("glance-views: ok");

// Health row: newest weigh-in wins (even when appended last, or two on one day), and overweight is flagged in red words
{
  const body = [{ date: "2026-12-19", time: "11:34", weight: 84.5 }, { date: "2026-12-19", time: "07:00", weight: 85.1 }, { date: "2026-10-19", weight: 83.9 }];
  const mixed = [body[2], body[0], body[1]];
  const h = rows({ ...data, body: mixed, bodyBand: { label: "Overweight", tone: "bad", bmi: 29.2 }, activities: [], workouts: [] }).health;
  assert.strictEqual(h.value, "84.5 kg", "the 11:34 reading beats the 07:00 one the same day");
  assert.strictEqual(h.tone, "warn", "overweight shows red");
  assert.ok(/^Overweight, BMI 29\.2 · /.test(h.sub), h.sub);
  const ok = rows({ ...data, body: mixed, bodyBand: { label: "Healthy weight", tone: "", bmi: 23 }, activities: [{ type: "walk", date: "2026-03-16" }], workouts: [] }).health;
  assert.strictEqual(ok.tone, ""); assert.strictEqual(ok.sub, "you moved today");
  assert.strictEqual(rows({ ...data, body: mixed, activities: [{ type: "walk", date: "2026-03-16" }], workouts: [] }).health.sub, "you moved today", "no band known: no warning text");
}
