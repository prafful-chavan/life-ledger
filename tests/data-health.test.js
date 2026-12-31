const assert = require("assert");
const H = require("../data-health.js");

const key = (c) => String(c).toLowerCase().replace(/\s*-\s*/g, "-").replace(/\s+/g, " ").trim();
const base = () => ({
  mutualFunds: [{ fundName: "A", owner: "Me", units: 100, latestNav: 50, navDate: "16-10-2026", transactionType: "PURCHASE" }, { fundName: "A", owner: "Me", units: 20, latestNav: 50, transactionType: "REDEMPTION" }],
  stocks: [{ symbol: "X", quantity: 10, currentPrice: 100, priceDate: "17 Oct 2026, 09:10 PM" }],
  usstocks: [], gold: [{ value: 10000 }], fd: [{ value: 20000 }], epf: [], ppf: [], bonds: [], silver: [], crypto: [], banksaving: [], others: [],
  liabilities: [{ name: "Car", value: 1000, rate: 8 }],
  expenses: [{ date: "2026-10-01", amount: 100, category: "Food", note: "a", paidBy: "Me" }],
  income: [{ person: "Me", date: "2026-08-01" }, { person: "Me", date: "2026-09-01" }],
  goals: [], netWorthHistory: [],
});
const run = (s, reported, extra = {}) => H.run({ state: s, now: "2026-10-17", reported, categoryKey: key, ...extra });
const get = (r, id) => r.checks.find((c) => c.id === id);
const assets = 80 * 50 + 10 * 100 + 10000 + 20000; // 35000

// healthy data: everything passes
let r = run(base(), { netWorth: assets - 1000, totalAssets: assets, advisorTotal: assets });
assert.strictEqual(r.counts.warn, 0, JSON.stringify(r.checks.filter((c) => c.status === "warn")));
assert.strictEqual(get(r, "networth").status, "ok");

// reported net worth that disagrees with the records
r = run(base(), { netWorth: assets - 1000 + 3249, totalAssets: assets + 3249, advisorTotal: assets });
assert.strictEqual(get(r, "networth").status, "warn");
assert.strictEqual(get(r, "advisor-total").status, "warn");

// holdings without a price / out-of-date prices
let s = base(); s.stocks.push({ symbol: "NOPRICE", quantity: 1, currentPrice: 0 }); s.stocks[0].priceDate = "01 Oct 2026, 09:10 PM";
r = run(s, { netWorth: 0, totalAssets: 0, advisorTotal: 0 });
assert.deepStrictEqual(get(r, "prices-missing").items, ["NOPRICE"]);
assert.strictEqual(get(r, "prices-old").status, "warn");

// history rows that do not add up
s = base(); s.netWorthHistory = [{ date: "2026-10-16", mutualFunds: 10, totalAssets: 99, liabilities: 0, netWorth: 99 }];
assert.deepStrictEqual(get(run(s, {}), "history").items, ["2026-10-16"]);

// expenses: bad rows, repeats, spelling variants
s = base(); s.expenses.push({ date: "", amount: 5 }, { date: "2026-10-02", amount: 0 }, { date: "2026-10-01", amount: 100, category: "Food", note: "a", paidBy: "Me" }, { category: "EMI - Car" }, { category: "EMI- Car" });
r = run(s, {});
assert.strictEqual(get(r, "expense-rows").status, "warn");
assert.strictEqual(get(r, "expense-dups").status, "info");
assert.deepStrictEqual(get(r, "categories").items, ["EMI - Car  ≈  EMI- Car"]);

// salary gap
s = base(); s.income.push({ person: "Me", date: "2026-10-01" }, { person: "Me", date: "2026-12-01" });
assert.ok(/2026-11/.test(get(run(s, {}), "income-gaps").items[0]));

// goals: stale hand-typed MF goal, placeholder amounts; a tracked goal is fine
s = base(); s.mutualFunds[0].units = 100000;
s.goals = [{ name: "Mutual Fund Portfolio", target: 1e7, saved: 2000000 }, { name: "Home", target: 2e7, saved: 2000000 }];
r = run(s, {});
assert.strictEqual(get(r, "goals").status, "warn");
assert.ok(get(r, "goals").items.some((x) => /Set .Progress comes from. to Mutual funds/.test(x)));
assert.ok(get(r, "goals").items.some((x) => /exactly the same saved amount/.test(x)));
s.goals = [{ name: "Mutual Fund Portfolio", target: 1e7, saved: 5, track: "Mutual funds" }];
assert.strictEqual(get(run(s, {}), "goals").status, "ok");

// a loan with no rate
s = base(); s.liabilities = [{ name: "Car", value: 40000, rate: 0 }];
assert.strictEqual(get(run(s, {}), "liabilities").status, "info");

// never throws on empty / bad input
assert.doesNotThrow(() => H.run({}));
assert.doesNotThrow(() => H.run(null));

// dismissing a note: hidden from the counts until what it says changes; problems cannot be dismissed
{
  const s = base(); s.liabilities = [{ name: "Car", value: 40000, rate: 0 }];
  const first = get(run(s, {}), "liabilities");
  assert.strictEqual(first.status, "info");
  const r1 = H.run({ state: s, now: "2026-10-17", reported: {}, categoryKey: key, dismissed: { liabilities: first.signature } });
  assert.strictEqual(get(r1, "liabilities").snoozed, true);
  assert.strictEqual(r1.counts.snoozed, 1);
  assert.strictEqual(r1.counts.info, run(s, {}).counts.info - 1, "one fewer note once dismissed");
  s.liabilities = [{ name: "Car", value: 40000, rate: 0 }, { name: "Bike", value: 9000, rate: 0 }];
  const r2 = H.run({ state: s, now: "2026-10-17", reported: {}, categoryKey: key, dismissed: { liabilities: first.signature } });
  assert.strictEqual(get(r2, "liabilities").snoozed, false, "the note changed, so it is back");
  const w = base(); w.stocks.push({ symbol: "NOPRICE", quantity: 1, currentPrice: 0 });
  const wr = H.run({ state: w, now: "2026-10-17", reported: {}, categoryKey: key });
  const prob = get(wr, "prices-missing");
  const wr2 = H.run({ state: w, now: "2026-10-17", reported: {}, categoryKey: key, dismissed: { "prices-missing": prob.signature } });
  assert.strictEqual(get(wr2, "prices-missing").snoozed, false, "a real problem is never snoozed");
}

// doubled holdings are flagged with a fix action; a few genuine twin lots are not
{
  const lots = Array.from({ length: 12 }, (_, i) => ({ id: "mf-" + i, fundName: "F" + i, owner: "Me", demat: "G", units: 10 + i, invested: 1000 + i, purchaseDate: "2026-01-01", transactionType: "PURCHASE", latestNav: 10, navDate: "16-10-2026" }));
  const healthy = Object.assign(base(), { mutualFunds: [...lots, { ...lots[0], id: "mf-twin" }] });
  const h1 = run(healthy, {}), c1 = h1.checks.find((c) => c.id === "duplicate-holdings");
  assert.strictEqual(c1.status, "ok", "one genuine twin lot is not an alarm");
  const doubled = Object.assign(base(), { mutualFunds: [...lots, ...lots.map((l) => ({ ...l, id: l.id + "-copy" }))] });
  const h2 = run(doubled, {}), c2 = h2.checks.find((c) => c.id === "duplicate-holdings");
  assert.strictEqual(c2.status, "warn"); assert.strictEqual(c2.action, "remove-duplicate-holdings");
  assert.ok(/mutual fund rows: 24/.test(c2.items[0]), c2.items[0]);
  assert.ok(h2.counts.warn >= 1, "it counts as something to fix");
}

// The tax-engine self-check: references and filed returns, and what a disagreement looks like
{
  const O = require("../tax-oracle.js"), T = require("../tax-core.js");
  const good = run(base(), {}, { taxSelfCheck: { oracle: O.run(T.engine), returns: { total: 5, reproduced: 5, failed: [] } } }).checks.find((c) => c.id === "tax-engine");
  assert.strictEqual(good.status, "ok");
  assert.ok(new RegExp(`${O.CASES.length} of ${O.CASES.length} reference cases`).test(good.detail) && /5 of 5 filed returns/.test(good.detail), good.detail);
  const broken = { computeTax: (p) => ({ ...T.engine.computeTax(p), totalTax: T.engine.computeTax(p).totalTax + 1 }) };
  const bad = run(base(), {}, { taxSelfCheck: { oracle: O.run(broken), returns: { total: 5, reproduced: 4, failed: ["FY 2024-25 (Prafful)"] } } }).checks.find((c) => c.id === "tax-engine");
  assert.strictEqual(bad.status, "warn", "a ₹1 drift on the engine is a warning");
  assert.ok(bad.items.some((i) => /FY 2024-25/.test(i)) && bad.items.filter((i) => /Reference case/.test(i)).length >= 20, "each disagreement is listed");
  assert.ok(!run(base(), {}).checks.some((c) => c.id === "tax-engine"), "no self-check given: no row");
}
// Holdings checked against INDmoney (state.holdingsCheck, written by the weekly task)
{
  const row = (hc) => run({ ...base(), holdingsCheck: hc }, {}).checks.find((c) => c.id === "holdings-ref");
  assert.strictEqual(row(null).status, "info", "not run yet");
  const okRow = row({ checkedOn: "2026-10-15", status: "ok", matched: 56, total: 56, ignored: 1, gaps: [] });
  assert.deepStrictEqual([okRow.status, /56 of 56 holdings match INDmoney on 2026-10-15 \(2 days ago\); 1 you chose not to track/.test(okRow.detail)], ["ok", true], okRow.detail);
  const gap = { who: "Wife", cls: "MF", name: "Bandhan Small Cap", kind: "units", app: 5081.94, ref: 4820.5, diffValue: 14588 };
  assert.strictEqual(row({ checkedOn: "2026-10-15", status: "watch", matched: 55, total: 56, gaps: [{ ...gap, confirmed: false }] }).status, "info", "a first-time gap may be INDmoney lagging");
  const warnRow = row({ checkedOn: "2026-10-15", status: "gaps", matched: 55, total: 56, gaps: [{ ...gap, confirmed: true }] });
  assert.strictEqual(warnRow.status, "warn");
  assert.ok(/Still there since the last check · Archana · fund · Bandhan Small Cap: units differ \(app 5081.94, INDmoney 4820.5, about ₹14,588\)/.test(warnRow.items[0]), warnRow.items[0]);
  assert.strictEqual(row({ checkedOn: "2026-09-20", status: "ok", matched: 56, total: 56, gaps: [] }).title, "Holdings check is out of date");
}

// A price dated 1 November is yesterday on 2 November, not ten months old (dd-mm-yyyy with a day up to 12 was read as mm-dd)
(function () {
  const withNav = (d) => { const s = base(); s.stocks = []; s.mutualFunds.forEach((m) => { m.navDate = d; }); return s; };
  const fresh = H.run({ state: withNav("01-11-2026"), now: "2026-11-02", reported: null, categoryKey: key });
  assert.strictEqual(get(fresh, "prices-old").status, "ok", "01-11-2026 on 2 Nov is one day old");
  const slightly = H.run({ state: withNav("03-11-2026"), now: "2026-11-08", reported: null, categoryKey: key });
  assert.strictEqual(get(slightly, "prices-old").status, "ok", "five days old is still fine");
  const old = H.run({ state: withNav("01-11-2026"), now: "2026-11-09", reported: null, categoryKey: key });
  assert.strictEqual(get(old, "prices-old").status, "warn", "eight days old is flagged");
  assert.ok(get(old, "prices-old").items.some((t) => /^A: fund price \(NAV\) from /.test(t)), "the warning names the fund");
  const spelled = H.run({ state: withNav("2026-11-01"), now: "2026-11-02", reported: null, categoryKey: key });
  assert.strictEqual(get(spelled, "prices-old").status, "ok", "other date spellings still parse");
})();
console.log("data-health tests passed");
