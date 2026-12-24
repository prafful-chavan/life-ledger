// Credit card checks: statements that add up or not, bill status on both sides of each limit, late statements. Made-up figures only.
const assert = require("assert");
const C = require("../cards-core.js");
const st = (date, o = {}) => ({ card: "Card A", date, opening: 100, movement: 500, payments: -100, closing: 500, txDiff: 0, ...o });
const bill = (o = {}) => ({ card: "Card A", last4: "1234", statementDate: "2030-01-10", due: "2030-01-28", amount: 500, min: 50, ...o });
const kinds = (list) => C.checkStatements(list).map((s) => s.problems.map((p) => p.kind).join(","));

// cleaning
assert.strictEqual(C.cleanStatements([st("2030-01-10"), st("2030-01-10")]).length, 1, "same statement twice is kept once");
for (const bad of [null, st("2030-02-30"), st("10-01-2030"), st("2030-01-10", { card: "" }), st("2030-01-10", { opening: "1" }), st("2030-01-10", { closing: null }), st("2030-01-10", { movement: NaN }), st("2030-01-10", { payments: undefined })]) assert.strictEqual(C.cleanStatements([bad]).length, 0);
assert.strictEqual(C.cleanStatements("x").length, 0);
assert.strictEqual(C.cleanStatements([st("2030-01-10", { card: "Card 123456789012" })])[0].card, "Card …", "long numbers never kept");
assert.strictEqual(C.cleanStatements([st("2030-01-10", { txDiff: undefined })])[0].txDiff, null);
assert.deepStrictEqual(C.cleanStatements([st("2030-02-10"), st("2030-01-10"), st("2030-01-10", { card: "B" })]).map((s) => s.id), ["B|2030-01-10", "Card A|2030-01-10", "Card A|2030-02-10"]);
for (const bad of [null, bill({ amount: -1 }), bill({ amount: null }), bill({ due: "" }), bill({ statementDate: "x" }), bill({ card: " " })]) assert.strictEqual(C.cleanBills([bad]).length, 0);
assert.strictEqual(C.cleanBills([bill({ last4: "123456" })])[0].last4, "");
assert.strictEqual(C.cleanBills([bill({ amount: 0 })]).length, 1);
assert.strictEqual(C.cleanGaps([{ card: "A", cycle: "Mar" }, { card: "A" }, { cycle: "x" }, null]).length, 1);
assert.strictEqual(C.cleanGaps([{ card: "A", cycle: "Mar" }])[0].id, "A|Mar");

// statement checks, both sides of the ₹1 tolerance
assert.deepStrictEqual(kinds([st("2030-01-10")]), [""]);
assert.deepStrictEqual(kinds([st("2030-01-10", { closing: 501 })]), [""]);
assert.deepStrictEqual(kinds([st("2030-01-10", { closing: 499 })]), [""]);
assert.deepStrictEqual(kinds([st("2030-01-10", { closing: 501.01 })]), ["math"]);
assert.deepStrictEqual(kinds([st("2030-01-10", { closing: 498.99 })]), ["math"]);
assert.strictEqual(C.checkStatements([st("2030-01-10", { closing: 510 })])[0].problems[0].diff, 10);
assert.deepStrictEqual(kinds([st("2030-01-10", { txDiff: 1 })]), [""]);
assert.deepStrictEqual(kinds([st("2030-01-10", { txDiff: -1.01 })]), ["lines"]);
assert.strictEqual(C.checkStatements([st("2030-01-10", { txDiff: null })])[0].linesChecked, false);
const next = (opening) => st("2030-02-10", { opening, movement: 0, payments: 0, closing: opening });
assert.deepStrictEqual(kinds([st("2030-01-10"), next(501)]), ["", ""]);
assert.deepStrictEqual(kinds([st("2030-01-10"), next(499)]), ["", ""]);
assert.deepStrictEqual(kinds([st("2030-01-10"), next(502)]), ["", "chain"]);
assert.deepStrictEqual(kinds([st("2030-01-10"), next(498)]), ["", "chain"]);
assert.deepStrictEqual(kinds([st("2030-01-10"), { ...next(900), card: "Card B" }]), ["", ""], "another card does not chain");

// bill status
const one = (b, list = [], paid = {}, today = "2030-01-20") => C.billStatus([b], list, paid, today)[0];
assert.strictEqual(one(bill()).status, "open"); assert.strictEqual(one(bill()).days, 8);
assert.strictEqual(one(bill(), [], {}, "2030-01-21").status, "soon");
assert.strictEqual(one(bill(), [], {}, "2030-01-28").status, "soon");
assert.strictEqual(one(bill(), [], {}, "2030-01-29").status, "overdue");
assert.strictEqual(one(bill({ amount: 0 })).status, "nothing");
const later = (payments) => [st("2030-02-10", { payments })];
assert.strictEqual(one(bill(), later(-500)).status, "paid"); assert.strictEqual(one(bill(), later(-500)).proof, "2030-02-10");
assert.strictEqual(one(bill(), later(-499)).status, "paid");
assert.strictEqual(one(bill(), later(-498.99)).status, "open");
assert.strictEqual(one(bill(), later(500)).status, "open", "a debit is not a payment");
assert.strictEqual(one(bill(), [st("2030-01-10", { payments: -9999 })]).status, "open", "the bill's own statement is no proof");
assert.strictEqual(one(bill(), [{ ...later(-500)[0], card: "Card B" }]).status, "open");
assert.strictEqual(one(bill(), [], { "Card A|2030-01-10": { done: true } }).status, "ticked");
assert.strictEqual(one(bill(), [], { "Card A|2030-01-10": { done: false } }).status, "open");

// late statements: expected a month on, reported only after a week's grace
assert.strictEqual(C.addMonth("2030-01-31"), "2030-02-28");
assert.strictEqual(C.addMonth("2030-12-15"), "2031-01-15");
assert.strictEqual(C.lateStatements([st("2030-01-10")], "2030-02-17").length, 0);
assert.deepStrictEqual(C.lateStatements([st("2029-12-10"), st("2030-01-10")], "2030-02-18"), [{ card: "Card A", last: "2030-01-10", expected: "2030-02-10" }]);

// owed but no due date on record
assert.strictEqual(C.noDueDate([st("2030-01-10")], []).length, 1);
assert.strictEqual(C.noDueDate([st("2030-01-10")], [bill()]).length, 0);
assert.strictEqual(C.noDueDate([st("2030-01-10", { closing: 1 })], []).length, 0);
assert.strictEqual(C.noDueDate([st("2030-01-10", { closing: 1.01 })], []).length, 1);
assert.strictEqual(C.noDueDate([st("2030-01-10"), st("2030-02-10", { closing: 0 })], []).length, 0, "only the latest statement matters");

// summary
const data = { cardStatements: [st("2030-01-10"), st("2030-02-10", { opening: 900, closing: 1300, txDiff: null }), st("2030-01-05", { card: "Card B", closing: 0, movement: 0 })], cardBills: [bill({ amount: 700.1 }), bill({ card: "Card B", statementDate: "2030-01-05", due: "2030-01-15", amount: 20.2 }), bill({ card: "Card C", amount: 0 })], cardGaps: [{ card: "A", cycle: "x" }] };
const s = C.summary(data, "2030-01-20");
assert.strictEqual(s.total, 3); assert.strictEqual(s.unpaid.length, 2); assert.strictEqual(s.unpaidTotal, 720.3); assert.strictEqual(s.overdue, 1);
assert.strictEqual(s.unpaid[0].card, "Card B", "earliest due first"); assert.strictEqual(s.settled.length, 1);
assert.deepStrictEqual(s.cards.map((c) => [c.card, c.count, c.first, c.last, c.flagged, c.notCompared]), [["Card A", 2, "2030-01-10", "2030-02-10", 1, 1], ["Card B", 1, "2030-01-05", "2030-01-05", 0, 0]]);
assert.strictEqual(s.flagged.length, 1); assert.strictEqual(s.gaps.length, 1);
assert.strictEqual(C.summary({}, "2030-01-01").total, 0); assert.strictEqual(C.summary(null, "2030-01-01").unpaidTotal, 0);

// nothing is changed in place
const before = JSON.stringify(data); C.summary(data, "2030-01-20"); assert.strictEqual(JSON.stringify(data), before);
console.log("cards-core: all passed");

// length limits
{
  const long = "a".repeat(300);
  const b = C.cleanBills([bill({ card: long, last4: "12345" })])[0];
  assert.strictEqual(b.card.length, 60); assert.strictEqual(b.last4, "");
  assert.strictEqual(C.cleanStatements([st("2030-01-10", { card: long })])[0].card.length, 60);
  const g = C.cleanGaps([{ card: long, cycle: long, note: long }])[0];
  assert.deepStrictEqual([g.card.length, g.cycle.length, g.note.length], [60, 80, 240]);
  assert.strictEqual(C.cleanGaps(Array.from({ length: 120 }, (_, i) => ({ card: "A", cycle: "c" + i }))).length, 100);
}
console.log("cards-core limits: all passed");

// costs: per card and year, charges against cashback; a statement that states nothing adds nothing
{
  const a = st("2030-01-10", { purchases: 1000, fees: 100, gst: 18, interest: 50, cashback: 30, points: 40 });
  const b = st("2030-06-10", { opening: 500, movement: 0, payments: -500, closing: 0, purchases: 200, fees: 0, cashback: 100 });
  const c = st("2031-01-10", {});
  const r = C.costs([a, b, c]);
  assert.strictEqual(r.length, 2);
  assert.deepStrictEqual([r[0].year, r[0].statements, r[0].spend, r[0].charges, r[0].cashback, r[0].net, r[0].points], ["2030", 2, 1200, 168, 130, 38, 40]);
  assert.deepStrictEqual([r[1].spend, r[1].charges, r[1].net], [0, 0, 0], "no stated figures, nothing counted");
  assert.strictEqual(C.costs([st("2030-01-10", { cashback: 500, fees: 100 })])[0].net, -400, "cashback above charges is a gain");
  assert.strictEqual(C.costs("x").length, 0);
  assert.strictEqual(C.summary({ cardStatements: [a] }, "2030-02-01").costs.length, 1);
}
