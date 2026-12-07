// Card line items: cleaning, merchant names, search, roll-ups. Made-up values only.
const assert = require("assert");
const CL = require("../card-lines-core.js");
const ln = (o = {}) => ({ card: "Card A", stmt: "2030-02-10", date: "2030-01-15", text: "ZOMATO ONLINE IND", kind: "Purchase", category: "Food", amount: 100, ...o });

assert.strictEqual(CL.cleanLines([ln(), ln({ date: "2030-02-30" }), ln({ stmt: "x" }), ln({ amount: "1" }), ln({ card: "" }), null]).length, 1);
assert.strictEqual(CL.cleanLines("x").length, 0);
assert.strictEqual(CL.cleanLines([ln({ text: "PAY 123456789012 SHOP" })])[0].text, "PAY … SHOP", "long numbers never kept");
assert.deepStrictEqual(CL.cleanLines([ln({ date: "2030-01-01" }), ln({ date: "2030-03-01" })]).map((l) => l.date), ["2030-03-01", "2030-01-01"], "newest first");
assert.strictEqual(CL.cleanLines([ln({ kind: "", category: "" })])[0].category, "Other");
assert.strictEqual(CL.cleanLines([ln({ text: "x".repeat(500) })])[0].text.length, 160);

assert.strictEqual(CL.merchantOf("UPI/ZOMATO ONLINE ORD IND"), "ZOMATO ONLINE ORD");
assert.strictEqual(CL.merchantOf("CRED Visa Direct IN - Ref No: VT222610284003120000020"), "CRED Visa Direct");
assert.strictEqual(CL.merchantOf("Infiniti Retail Ltd, PUNE Convert PURCHASES"), "Infiniti Retail Ltd");
assert.strictEqual(CL.merchantOf("RAZ*INDmoney"), "INDmoney");
assert.strictEqual(CL.merchantOf(""), "");

const L = CL.cleanLines([ln(), ln({ text: "AMAZON PAY", category: "Online", amount: 250, date: "2030-02-02" }), ln({ card: "Card B", kind: "Payment", category: "Payment", amount: -300, date: "2030-02-05", text: "PAYMENT RECEIVED" }), ln({ kind: "Refund/Reversal", amount: -40, text: "ZOMATO ONLINE IND", date: "2030-02-20" })]);
const n = (f) => CL.search(L, f).length;
assert.strictEqual(n({}), 4); assert.strictEqual(n(null), 4);
assert.strictEqual(n({ q: "zomato" }), 2); assert.strictEqual(n({ q: "  AMAZON " }), 1);
assert.strictEqual(n({ card: "Card B" }), 1); assert.strictEqual(n({ category: "Online" }), 1); assert.strictEqual(n({ kind: "Payment" }), 1);
assert.strictEqual(n({ from: "2030-02-02" }), 3, "from day is included"); assert.strictEqual(n({ to: "2030-02-02" }), 2, "to day is included");
assert.strictEqual(n({ from: "2030-02-03", to: "2030-02-04" }), 0);
assert.strictEqual(n({ q: "zomato", card: "Card B" }), 0, "every condition must match");
assert.strictEqual(CL.search("x", {}).length, 0);

const r = CL.rollup(L, "merchant");
assert.deepStrictEqual(r.map((e) => [e.key, e.spend, e.count]), [["AMAZON PAY", 250, 1], ["ZOMATO ONLINE", 60, 2]], "refund takes off; payment is not spend");
assert.deepStrictEqual(CL.rollup(L, "month").map((e) => e.key), ["2030-02", "2030-01"]);
assert.strictEqual(CL.rollup(L, "card").length, 1, "a card with only a payment has no spend row");
assert.strictEqual(CL.rollup(L, "nope").length, 0);
assert.strictEqual(CL.rollup(null, "card").length, 0);
console.log("card-lines-core: all passed");
assert.strictEqual(CL.merchantOf("X".repeat(80)).length, 48, "a long name is cut at 48");
assert.strictEqual(CL.merchantOf("SHOP MUMBAI IN"), "SHOP MUMBAI");
assert.strictEqual(CL.merchantOf("BBPS/ELECTRICITY BOARD"), "ELECTRICITY BOARD");
assert.strictEqual(CL.merchantOf("PAYU*BIGBASKET"), "BIGBASKET");
// length limits, exactly at the edge
assert.strictEqual(CL.cleanLines([ln({ kind: "k".repeat(60) })])[0].kind.length, 40);
assert.strictEqual(CL.cleanLines([ln({ category: "c".repeat(90) })])[0].category.length, 60);
assert.strictEqual(CL.cleanLines([ln({ merchant: "m".repeat(90) })])[0].merchant.length, 48);
assert.strictEqual(CL.search([ln({ text: "a".repeat(80) + "b" })], { q: "a".repeat(80) + "b" }).length, 1, "only the first 80 characters of a search are used");
assert.strictEqual(CL.search([ln({ text: "a".repeat(81) })], { q: "a".repeat(81) }).length, 1);
assert.strictEqual(CL.search([ln({ text: "a".repeat(80) + "z" })], { q: "a".repeat(80) + "q" }).length, 1, "text past 80 characters is ignored");
assert.strictEqual(CL.merchantOf("a".repeat(100) + " Ref No: 1").length, 48);
assert.strictEqual(CL.merchantOf("a".repeat(159) + "bbbb").slice(0, 48).length, 48);
