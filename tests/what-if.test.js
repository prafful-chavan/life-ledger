const assert = require("assert"), W = require("../what-if-core.js");
const flat = { invested: 1000, flat: 500, monthly: 100, rate: 0 };
assert.strictEqual(W.value(flat, 0), 1500);
assert.strictEqual(W.value(flat, 12), 2700, "no growth: just what is added");
assert.strictEqual(W.value({ invested: 1000, flat: 500, monthly: 0, rate: 12 }, 12), 1620, "a year at 12% grows only what is invested");
// month by month, the long way, must agree with the formula
for (const rate of [6, 10]) { let v = 250000; const g = Math.pow(1 + rate / 100, 1 / 12) - 1; for (let m = 0; m < 37; m++) v = v * (1 + g) + 5000; assert.ok(Math.abs(W.value({ invested: 250000, flat: 0, monthly: 5000, rate }, 37) - v) < 1); }
assert.strictEqual(W.reachIn(flat, 1500), 0);
assert.strictEqual(W.reachIn(flat, 1501), 1);
assert.strictEqual(W.reachIn(flat, 1500 + 600 * 100), 600);
assert.strictEqual(W.reachIn(flat, 1501 + 600 * 100), null, "beyond 50 years");
const r = W.compare({ invested: "1000", flat: 500, monthly: 100, newMonthly: 300, emi: 50, rate: 0, target: 3900 });
assert.strictEqual(r.monthly, 250);
assert.deepStrictEqual(r.rows.map((x) => x.years), [1, 3, 5, 10]);
assert.deepStrictEqual(r.rows[0], { years: 1, base: 2700, changed: 4500, diff: 1800 });
assert.deepStrictEqual(r.goal, { base: 24, changed: 10 });
assert.strictEqual(r.short, 0);
const same = W.compare({ invested: 1, flat: 0, monthly: 100, newMonthly: "", emi: "", rate: 0 });
assert.deepStrictEqual([same.monthly, same.rows[0].diff, same.goal], [100, 0, null]);
const over = W.compare({ invested: 0, flat: 0, monthly: 100, newMonthly: 40, emi: 100, rate: 0 });
assert.deepStrictEqual([over.monthly, over.short], [0, 60], "an EMI larger than the investing is said, not turned negative");
const ok = { invested: 1, flat: 1, monthly: 1, rate: 10 };
for (const edge of [{ newMonthly: 0 }, { newMonthly: 1e8 }, { emi: 0 }, { emi: 1e8 }, { rate: 0 }, { rate: 30 }]) assert.ok(!W.compare({ ...ok, ...edge }).error, JSON.stringify(edge));
for (const bad of [{ newMonthly: -1 }, { newMonthly: 1e8 + 1 }, { newMonthly: "x" }, { emi: -1 }, { emi: 1e8 + 1 }, { rate: -1 }, { rate: 31 }, { rate: "" }, { invested: undefined }, { flat: "x" }, { monthly: null }]) assert.ok(W.compare({ ...ok, ...bad }).error, JSON.stringify(bad));
console.log("what-if: ok");
