// Card notices for the morning email: each rule on both sides of its limit. Made-up figures only.
const assert = require("assert");
const N = require("../mcp/card-notices.js");
const st = (date, o = {}) => ({ card: "Card A", date, opening: 0, movement: 1000, payments: 0, closing: 1000, txDiff: 0, ...o });
const bill = (o = {}) => ({ card: "Card A", last4: "1234", statementDate: "2030-01-10", due: "2030-01-28", amount: 1000, min: 100, ...o });
const run = (state, today) => N.cardNotices(state, today);
const kinds = (state, today) => run(state, today).map((n) => n.kind).join(",");

assert.deepStrictEqual(run({}, "2030-01-20"), []); assert.deepStrictEqual(run(null, "2030-01-20"), []); assert.deepStrictEqual(run({ cardStatements: [] }, "2030-01-20"), []);
const base = { cardStatements: [st("2030-01-10")], cardBills: [bill()] };

// bills: open until 7 days before the due date, then "due", then "overdue"
assert.strictEqual(kinds(base, "2030-01-20"), "new", "8 days before the due date: nothing about the bill");
assert.strictEqual(kinds(base, "2030-01-21"), "due", "7 days before: due (and the statement is 11 days old, so no longer new)");
assert.ok(run(base, "2030-01-28").some((n) => /is due today/.test(n.text)));
assert.ok(run(base, "2030-01-27")[0].text.includes("in 1 day."), "singular day");
assert.ok(/Minimum ₹100/.test(run(base, "2030-01-27")[0].text));
const od = run(base, "2030-01-30")[0];
assert.ok(od.kind === "overdue" && /2 days ago/.test(od.text) && !/Minimum/.test(od.text));
// paid by the next statement, or ticked by the household: no notice
assert.ok(!run({ ...base, cardStatements: [st("2030-01-10"), st("2030-02-10", { opening: 1000, movement: 0, payments: -1000, closing: 0 })] }, "2030-01-27").some((n) => n.kind === "due"));
assert.ok(!run({ ...base, cardPaid: { "Card A|2030-01-10": { done: true } } }, "2030-01-27").some((n) => n.kind === "due"));
assert.ok(!run({ cardStatements: [st("2030-01-10", { closing: 0, movement: 0 })], cardBills: [bill({ amount: 0 })] }, "2030-01-27").some((n) => n.kind === "due"), "nothing to pay");

// late statements: a month later plus a week's grace
assert.ok(!run(base, "2030-02-17").some((n) => n.kind === "late"));
assert.ok(run(base, "2030-02-18").some((n) => n.kind === "late" && /No Card A statement since 10 Jan 2030/.test(n.text)));
// owed with no due date
assert.ok(run({ cardStatements: [st("2030-01-10")], cardBills: [] }, "2030-01-15").some((n) => n.kind === "undated"));

// new statements: within 10 days of the statement date, with what they cost and gave back
const costly = { cardStatements: [st("2030-01-10", { interest: 50, fees: 100, gst: 18, cashback: 30 })], cardBills: [] };
const nw = run(costly, "2030-01-20").find((n) => n.kind === "new");
assert.ok(nw && nw.tone === "warn" && /₹50 interest and ₹118 in fees and tax/.test(nw.text) && /Cashback ₹30/.test(nw.text) && /₹1,000 owed/.test(nw.text), nw && nw.text);
assert.ok(run(costly, "2030-01-21").every((n) => n.kind !== "new"), "11 days after: no longer new");
assert.ok(run(costly, "2030-01-09").every((n) => n.kind !== "new"), "a statement dated in the future is not new");
assert.ok(/No fees or interest/.test(run(base, "2030-01-12").find((n) => n.kind === "new").text));
assert.strictEqual(run(base, "2030-01-12").find((n) => n.kind === "new").tone, "info");
assert.ok(/nothing owed/.test(run({ cardStatements: [st("2030-01-10", { closing: 0, movement: 0 })] }, "2030-01-12").find((n) => n.kind === "new").text));
const nw1 = run({ cardStatements: [st("2030-01-10", { fees: 100 })], cardBills: [] }, "2030-01-12").find((n) => n.kind === "new");
assert.ok(/₹100 in fees and tax/.test(nw1.text) && !/interest/.test(nw1.text), "fees alone, no interest wording");
// a new statement whose totals do not agree is said so
const bad = run({ cardStatements: [st("2030-01-10", { closing: 5000 })], cardBills: [] }, "2030-01-12").find((n) => n.kind === "new");
assert.ok(bad.tone === "warn" && /entries do not add up/.test(bad.text));
// only the newest statement of each card
assert.strictEqual(run({ cardStatements: [st("2030-01-10"), st("2030-01-20", { opening: 1000, closing: 2000 })] }, "2030-01-22").filter((n) => n.kind === "new").length, 1);
// never more than the limit
const many = { cardStatements: Array.from({ length: 12 }, (_, i) => st("2030-01-10", { card: "C" + i })), cardBills: [] };
assert.strictEqual(run(many, "2030-01-12").length, N.MAX);
console.log("mcp-card-notices: all passed");
// edges
{
  const one = (o, today) => run({ cardStatements: [st("2030-01-10", o)], cardBills: [] }, today || "2030-01-10").find((n) => n.kind === "new");
  assert.ok(one({}, "2030-01-10"), "a statement dated today is new"); assert.ok(one({}, "2030-01-11"), "and the day after");
  assert.ok(/₹1 interest/.test(one({ interest: 1 }).text) && one({ interest: 1 }).tone === "warn", "₹1 of interest counts");
  assert.ok(!/Charged/.test(one({ interest: 0 }).text) && one({ interest: 0 }).tone === "info");
  assert.ok(/₹1 in fees/.test(one({ fees: 1 }).text));
  assert.ok(/Cashback ₹1\./.test(one({ cashback: 1 }).text)); assert.ok(!/Cashback/.test(one({ cashback: 0 }).text), "no cashback line when there is none");
}
console.log("mcp-card-notices edges: all passed");
