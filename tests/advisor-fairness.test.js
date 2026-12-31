// The advisor judges each thing by the right yardstick: metal ETFs as metal, sector funds as sector funds, tax-saver units as locked,
// returns up to the holding's own latest price, and how much new money a plan really needs. All figures are made up.
const assert = require("assert");
const A = require("../advisor-engine.js"), AI = require("../advisor-ai.js"), app = require("../app.js");
const NOW = "2026-10-15", DAY = 864e5, iso = (t) => new Date(t).toISOString().slice(0, 10);
const line = (a, b, back = 0, n = 400) => ({ dates: Array.from({ length: n }, (_, i) => iso(Date.parse(NOW) - (n - 1 - i + back) * DAY)), closes: Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1)) });
const H = (o) => ({ cls: "stock", owner: "Me", invested: o.value, ...o });
const run = (holdings, extra = {}) => A.analyze({ now: NOW, holdings, cash: {}, liabilities: [], goals: [], series: {}, benchmarks: { nifty: line(100, 101), gold: line(100, 96) }, ...extra });
const one = (h, s, extra) => run([H(h)], { series: { [h.key]: s }, ...extra }).holdings[0];

// gold and silver ETFs
let h = one({ key: "in:XG", name: "Sample Gold ETF", symbol: "XG", value: 1000 }, line(150, 141));
assert.strictEqual(h.verdict.status, "ok"); assert.strictEqual(h.verdict.move, "hold"); assert.ok(/^Gold has moved/.test(h.verdict.headline)); assert.ok(!/Nifty|Indian market/.test(h.verdict.reasons.join()));
h = one({ key: "in:XS", name: "Sample Silver ETF", symbol: "XS", value: 1000 }, line(150, 90));
assert.deepStrictEqual([h.verdict.status, h.verdict.move], ["weak", "watch"]); assert.ok(/^Silver has moved −/.test(h.verdict.headline)); assert.ok(/below its highest/.test(h.verdict.reasons.join()));
h = one({ key: "in:XG", name: "Sample Gold ETF", symbol: "XG", value: 1000 }, line(100, 130)); assert.strictEqual(h.verdict.status, "good");
h = one({ key: "in:SH", name: "Sample Shares Ltd", symbol: "SH", value: 1000 }, line(150, 90)); assert.strictEqual(h.verdict.status, "poor", "a share is still judged as a share");

// a Sovereign Gold Bond is gold; another bond is safe money
const b = run([H({ key: "b1", cls: "bonds", name: "BONDS", isGold: true, value: 100 }), H({ key: "b2", cls: "bonds", name: "BONDS", value: 300 })]);
assert.strictEqual(b.metrics.allocation.gold, 25); assert.strictEqual(b.metrics.allocation.debt, 75); assert.deepStrictEqual(b.holdings.map((x) => x.groupKey), ["gold", "safe"]);

// the latest price closes the gap when the history source is behind
const s = { dates: ["2026-10-01", "2026-10-08"], closes: [100, 110] }, last = (d, p) => A.withLatest(s, { date: d, price: p });
assert.deepStrictEqual(last("2026-10-14", 121), { dates: ["2026-10-01", "2026-10-08", "2026-10-14"], closes: [100, 110, 121] });
assert.deepStrictEqual(last("2026-10-08", 111).closes, [100, 111]); assert.strictEqual(s.closes.length, 2, "the cached history is not touched");
for (const [d, p] of [["2026-10-07", 121], ["", 121], ["2026-10-14", 0], ["2026-10-14", 200], ["2026-10-14", 60]]) assert.strictEqual(last(d, p), s, `${d} ${p}: kept as it was`);
assert.strictEqual(A.withLatest(null, { date: NOW, price: 1 }), null);
h = one({ key: "mf:F", cls: "mf", name: "Sample Fund", value: 1000, latest: { date: NOW, price: 110 } }, line(100, 100, 6)); assert.strictEqual(h.r1y, 10, "the year's return ends on today's price");

// sector and theme funds are not "market-wide"
for (const n of ["Nippon India ETF IT BeES", "Sample Bank ETF", "Sample Pharma Index Fund", "Sample EV Index Fund", "Nifty200 Momentum 30 Index Fund"]) assert.strictEqual(A.isBroad({ name: n }), false, n);
for (const n of ["Sample Nifty 50 Index Fund", "Sample Nasdaq 100 ETF", "Sample Smallcap 250 ETF", "Sample Nifty Midcap 150 ETF"]) assert.strictEqual(A.isBroad({ name: n }), true, n);
assert.strictEqual(A.isBroad({ name: "XLK", symbol: "XLK" }), false); assert.strictEqual(A.isBroad({ name: "VOO", symbol: "VOO" }), true);
const dip = (name) => run([H({ key: "in:D", name, symbol: "D", value: 1000 })], { series: { "in:D": { ...line(100, 100), closes: line(100, 100).closes.map((v, i) => (i < 300 ? 100 : 85)) } }, profile: { target: { equity: 100 } } }).signals.some((x) => x.id === "dip-in:D");
assert.strictEqual(dip("Sample Nifty 50 ETF"), true); assert.strictEqual(dip("Sample IT ETF"), false, "no 'adding is a calm way to buy' for one industry");

// how much new money the plan needs: 40 of 100 in shares, plan 60 -> x where (40 + x) / (100 + x) = 60%
const drift = run([H({ key: "s", name: "Sample Shares Ltd", value: 40000 }), H({ key: "f", cls: "fd", name: "FD", value: 60000 })], { profileSet: true, profile: { target: { equity: 60, gold: 0, debt: 40, cash: 0 } } }).signals.find((x) => x.id === "drift-equity");
assert.ok(/about ₹50,000 to reach/.test(drift.why[1]), drift.why[1]); assert.strictEqual((40000 + 50000) / (100000 + 50000), 0.6);

// tax-saver lock-in: 3 years from each purchase, the newest units are what is left
const lot = (units, d, type = "PURCHASE") => ({ units, purchaseDate: d, transactionType: type }), dateOf = (t) => t.purchaseDate, lock = (rows, net, name = "Sample ELSS Fund") => app.elssLock(name, rows, net, 10, NOW, dateOf);
const rows = [lot(5, "2020-01-01"), lot(3, "2023-10-15"), lot(2, "2023-10-16"), lot(4, "2026-02-01")];
assert.deepStrictEqual(lock(rows, 14), { units: 6, value: 60, next: "2026-10-16", last: "2029-02-01" }, "the lot of exactly 3 years ago is open");
assert.strictEqual(lock(rows, 4).units, 4, "never more than what is held"); assert.strictEqual(lock(rows, 14, "Sample Flexi Cap"), null); assert.strictEqual(lock([lot(5, "2020-01-01")], 5), null);
assert.strictEqual(lock([lot(1, "2025-01-01"), lot(9, "2026-01-01", "REDEMPTION")], 1).units, 1);

// card names come from the entry's own note; the AI brief never gets them
assert.strictEqual(app.advisorCardName("bank", { note: "Sample savings account (as told)", owner: "Wife" }), "Sample savings account · Archana");
assert.strictEqual(app.advisorCardName("fd", { note: "", owner: "Me" }), "Fixed deposit · Prafful"); assert.strictEqual(app.advisorCardName("epf", { note: "Long statement text", owner: "Me" }), "EPF · Prafful");
const r = run([H({ key: "k", cls: "bank", name: "BANK", display: "Sample savings account · Archana", value: 10 })]);
assert.strictEqual(r.holdings[0].display, "Sample savings account · Archana"); assert.ok(!JSON.stringify(AI.buildBrief(r, {})).includes("Sample savings"));
console.log("advisor-fairness tests passed");
