// Bank accounts: cleaning, categories, the balance proof, search, roll-ups. Made-up values only.
const assert = require("assert");
const B = require("../bank-core.js");
const acct = (o = {}) => ({ id: "a1", bank: "Bank A", label: "Bank A Savings ··1111", opening: 1000, closing: 1500, lines: [{ d: "2030-01-05", t: "UPI/ZOMATO/payment", a: -200, b: 800 }, { d: "2030-01-06", t: "NEFT SALARY ACME", a: 700, b: 1500 }], ...o });

// cleaning
const c = B.cleanAccounts([acct(), null, { id: "", bank: "x" }, acct({ id: "a2", lines: [{ d: "2030-02-30", t: "x", a: 1, b: 1 }, { d: "2030-01-01", t: "x", a: "1", b: 1 }, { d: "2030-01-01", t: "ok", a: 1, b: 1 }, null] })]);
assert.strictEqual(c.length, 2); assert.strictEqual(c[1].lines.length, 1, "bad dates and amounts are left out");
assert.strictEqual(B.cleanAccounts("x").length, 0);
assert.strictEqual(B.cleanAccounts([acct({ lines: [{ d: "2030-01-01", t: "REF 1234567890123 PAY", a: 1, b: 1 }] })])[0].lines[0].t, "REF … PAY", "long numbers never kept");
assert.strictEqual(B.cleanAccounts([acct({ lines: [{ d: "2030-01-01", t: "x".repeat(400), a: 1, b: 1 }] })])[0].lines[0].t.length, 160);
assert.strictEqual(B.cleanAccounts([acct({ lines: [{ d: "2030-01-01", t: "a", a: 1, b: 1, c: "Mine" }] })])[0].lines[0].c, "Mine", "a category already set is kept");

// categories: each rule, and direction-only rules
const cat = (t, a) => B.categoryOf(t, a);
assert.strictEqual(cat("NEFT-ACME SALARY", 5000), "Salary & income");
assert.notStrictEqual(cat("SALARY", -5), "Salary & income");
assert.strictEqual(cat("CEMTEX DEP ITDTAX RE FUND 123", 20000), "Tax refund"); assert.strictEqual(cat("MONTHLY SAVINGS INTEREST CRE", 40), "Interest earned");
assert.strictEqual(cat("b Int.Pd TATA CONSULTANCY", 40), "Interest earned", "interest wins over an employer name inside it");
assert.strictEqual(cat("FD Closure Proceeds", 396000), "Investments"); assert.strictEqual(cat("IFT/1/Ms. Someone", -1400000), "Transfers"); assert.strictEqual(cat("123 Internet Banking", -5), "Transfers");
assert.strictEqual(cat("UPI/PhonePe payment", -50), "UPI payments"); assert.strictEqual(cat("UPI/BHARATPE", -50), "UPI payments");
assert.strictEqual(cat("BY INTT", 12), "Interest earned"); assert.notStrictEqual(cat("BY INTT", -12), "Interest earned");
assert.strictEqual(cat("CRED.ccbp@yesba", -7000), "Card bill payment");
assert.strictEqual(cat("INDMONEY US STO", -20000), "Investments"); assert.strictEqual(cat("Trf to PPF 0004", -5000), "Investments");
assert.strictEqual(B.categoryOf("NEFT-BIGCO LTD-PAYMENT", 5000, { employers: ["BigCo"] }), "Salary & income", "money in from a named employer is salary");
assert.notStrictEqual(B.categoryOf("NEFT-BIGCO LTD-PAYMENT", -5000, { employers: ["BigCo"] }), "Salary & income", "money out to it is not");
assert.notStrictEqual(B.categoryOf("NEFT-BIGCO LTD-PAYMENT", 5000, { employers: ["Bi"] }), "Salary & income", "a name under 3 letters is ignored");
assert.strictEqual(B.categoryOf("X (BIG.CO)", 5, { employers: ["(BIG.CO)"] }), "Salary & income", "names are matched as written, not as patterns");
assert.strictEqual(B.categoryOf("NEFT BIGCO", 5, { employers: [null, "", 5] }) !== "Salary & income", true);
assert.strictEqual(B.cleanAccounts([{ id: "a", bank: "B", lines: [{ d: "2030-01-01", t: "BIGCO PAY", a: 5, b: 5 }] }], { employers: ["BigCo"] })[0].lines[0].c, "Salary & income");
assert.strictEqual(cat("IMPS/Rent/Raina", -18000), "Rent");
assert.strictEqual(cat("NEW INDIA ASSURANCE", -1000), "Insurance");
assert.strictEqual(cat("ATM WDL", -2000), "Cash");
assert.strictEqual(cat("MONTHLY SMS CHA", -1.8), "Bank charges");
assert.strictEqual(cat("UPI/ZOMATO ONLINE", -300), "Shopping & food");
assert.strictEqual(cat("NEFT to someone", -300), "Transfers");
assert.strictEqual(cat("UPI/DR/1/NINAD/Payment", -50), "UPI payments");
assert.strictEqual(cat("random thing", 5), "Other"); assert.strictEqual(cat("", 5), "Other"); assert.strictEqual(cat(null, -5), "Other");
assert.strictEqual(B.cleanAccounts([acct()])[0].lines[1].c, "Salary & income");

// the balance proof
assert.ok(B.check(acct()).ok);
assert.deepStrictEqual([B.check(acct()).lines, B.check(acct()).first, B.check(acct()).last], [2, "2030-01-05", "2030-01-06"]);
const brk = B.check(acct({ lines: [{ d: "2030-01-05", t: "a", a: -200, b: 800 }, { d: "2030-01-06", t: "b", a: 700, b: 1600 }], closing: 1600 }));
assert.ok(!brk.ok && brk.breaks.length === 1 && brk.breaks[0].diff === 100 && brk.breaks[0].date === "2030-01-06", "a line that does not move the balance by its amount");
assert.ok(!B.check(acct({ closing: 1499 })).ok, "ends away from the closing balance");
assert.ok(B.check(acct({ closing: 1500.01 })).ok, "a cent of rounding is allowed"); assert.ok(!B.check(acct({ closing: 1500.02 })).ok);
assert.ok(!B.check(acct({ opening: 900 })).ok, "starts from the wrong opening balance");
assert.ok(B.check(acct({ opening: null, closing: null })).ok);
assert.ok(!B.check(null).ok);

// search and roll-ups
const L = B.allLines([acct(), acct({ id: "a2", label: "B", lines: [{ d: "2030-02-01", t: "ATM WDL", a: -500, b: 500 }], opening: 1000, closing: 500 })]);
assert.deepStrictEqual(L.map((l) => l.d), ["2030-02-01", "2030-01-06", "2030-01-05"], "newest first"); assert.strictEqual(L[0].acct, "a2");
const n = (f) => B.search(L, f).length;
assert.strictEqual(n({}), 3); assert.strictEqual(n(null), 3);
assert.strictEqual(n({ q: "zomato" }), 1); assert.strictEqual(n({ account: "a2" }), 1); assert.strictEqual(n({ category: "Cash" }), 1);
assert.strictEqual(n({ direction: "in" }), 1); assert.strictEqual(n({ direction: "out" }), 2);
assert.strictEqual(n({ from: "2030-01-06" }), 2); assert.strictEqual(n({ to: "2030-01-05" }), 1); assert.strictEqual(n({ min: 500 }), 2, "min amount counts both ways and includes the limit");
assert.strictEqual(n({ q: "zomato", account: "a2" }), 0);
assert.strictEqual(B.search("x", {}).length, 0);
const m = B.rollup(L, "month"); assert.deepStrictEqual(m.map((e) => [e.key, e.in, e.out, e.count]), [["2030-01", 700, 200, 2], ["2030-02", 0, 500, 1]].sort((a, b) => (b[2] + b[1]) - (a[2] + a[1])));
assert.strictEqual(B.rollup(L, "category").length, 3); assert.strictEqual(B.rollup(L, "account").length, 2);
assert.strictEqual(B.rollup(L, "nope").length, 0); assert.strictEqual(B.rollup(null, "month").length, 0);
// edges: limits, zero and one-rupee lines, ordering
const long = B.cleanAccounts([{ id: "i".repeat(60), bank: "b".repeat(90), label: "l".repeat(120), opening: 0, closing: 0, lines: [{ d: "2030-01-01", t: "x", a: 1, b: 1, c: "c".repeat(60) }] }])[0];
assert.deepStrictEqual([long.id.length, long.bank.length, long.label.length, long.lines[0].c.length], [40, 60, 80, 40]);
assert.strictEqual(B.cleanAccounts([{ id: "a", bank: "Bank" }])[0].label, "Bank", "no label: the bank's name");
assert.strictEqual(B.cleanAccounts([{ id: "a", bank: "b".repeat(90) }])[0].label.length, 60);
assert.strictEqual(B.check(undefined).lines, 0);
assert.strictEqual(cat("SALARY", 1), "Salary & income"); assert.notStrictEqual(cat("SALARY", 0), "Salary & income", "no money moved is not income");
const Z = B.allLines([{ id: "z", bank: "Z", opening: 0, closing: 1, lines: [{ d: "2030-01-01", t: "nil", a: 0, b: 0 }, { d: "2030-01-02", t: "one", a: 1, b: 1 }, { d: "2030-01-03", t: "two", a: -1, b: 0 }] }]);
assert.deepStrictEqual([B.search(Z, { direction: "in" }).length, B.search(Z, { direction: "out" }).length], [1, 1], "a line that moved nothing is in neither direction");
const zr = B.rollup(Z, "account")[0]; assert.deepStrictEqual([zr.in, zr.out, zr.count], [1, 1, 3]);
const big = B.allLines([{ id: "z", bank: "Z", opening: 0, closing: 0, lines: [{ d: "2030-01-01", t: "in big", a: 900, b: 900, c: "Big in" }, { d: "2030-01-02", t: "out small", a: -100, b: 800, c: "Small out" }, { d: "2030-01-03", t: "out mid", a: -300, b: 500, c: "Mid out" }] }]);
assert.deepStrictEqual(B.rollup(big, "category").map((e) => e.key), ["Big in", "Mid out", "Small out"], "biggest movement first, money in and out both count");
assert.strictEqual(B.search(B.allLines([{ id: "z", bank: "Z", opening: 0, closing: 0, lines: [{ d: "2030-01-01", t: "a".repeat(80) + "b", a: 1, b: 1 }] }]), { q: "a".repeat(80) + "b" }).length, 1);
// a loan instalment collected by auto-debit is a loan payment, whatever neighbouring text the statement ran into it
assert.strictEqual(cat("ACH/BANKOFEXAMPLE/ICIC…/0232 1740 UPSTOX SECURITIES PVT LTD", -16300), "Loan & EMI");
assert.strictEqual(cat("ACH/BANKOFEXAMPLE/ICIC…/2470 7851 MUTUAL FUNDS NCL", -16300), "Loan & EMI");
assert.strictEqual(cat("ACH/BANK OF EXAMPLE/ICIC…/0226 3744 UPI/THE SHOP", -1200), "Loan & EMI");
assert.notStrictEqual(cat("ACH/BANKOFEXAMPLE/refund", 500), "Loan & EMI", "money in is not an instalment");
assert.notStrictEqual(cat("UPI/DR/1234/SOMEONE/BANK OF EXAMPLE", -150), "Loan & EMI", "only a line that starts as an auto-debit");
assert.strictEqual(cat("ACH D- ICICI PRUDENTIAL MF-SIP", -5000), "Investments", "other auto-debits are unchanged");
console.log("bank-core: all passed");
