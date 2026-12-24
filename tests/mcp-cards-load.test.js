// Card workbook loader: reading rows, SBI payments, what may change in the vault. Made-up figures only.
const assert = require("assert");
const L = require("../mcp/cards-load.js"), C = require("../cards-core.js");

assert.strictEqual(L.day("03 Sep 2030"), "2030-09-03"); assert.strictEqual(L.day("3-Nov-2030"), "2030-11-03");
assert.strictEqual(L.day("47484"), "2030-01-01"); assert.strictEqual(L.day("soon"), ""); assert.strictEqual(L.day("03 Xxx 2030"), "");
assert.strictEqual(L.cardName("AU Bank KOSMO XX0000"), "Kiwi (AU KOSMO RuPay)"); assert.strictEqual(L.cardName("SBI Card XX0000"), "SBI Cashback Card"); assert.strictEqual(L.cardName("Card"), "");

const row = (o) => { const r = Array(15).fill(""); for (const [i, v] of Object.entries(o)) r[i] = v; return r; };
const sheets = () => ({
  // opening 100, purchases 200, fees 10, payments -100 → 210
  monthly: [["title"], row({ 0: "IDFC FIRST Select", 1: "47484", 2: "100", 3: "200", 6: "10", 11: "-100", 14: "210" }), row({ 0: "IDFC FIRST Select", 1: "47515" }), row({ 0: "ICICI Platinum Chip", 1: "47484", 2: "0", 3: "50", 14: "50" })],
  tx: [["IDFC FIRST Select", "47484", "", "shop", "Purchase", "150"], ["IDFC FIRST Select", "47484", "", "shop", "Purchase", "45"], ["IDFC FIRST Select", "47484", "", "x", "Fee", "10"]],
  // previous 1000, debits 300, credits 1050 (1000 payment + 50 refund), fees 20 → 270
  sbiMonthly: [["Statement date"], ["03 Jan 2030", "2030-01", "1000", "300", "1050", "20", "270"], ["03 Feb 2030", "2030-02", "270"]],
  sbiTx: [["2030-01", "", "a", "320", "D", "online"], ["2030-01", "", "b", "1000", "C", "payment"], ["2030-01", "", "c", "50", "C", "online"]],
  bills: [["Bills"], ["A. Bills to pay"], ["Card", "Statement"], ["SBI Card XX0000", "03-Jan-2030", "47506", "270", "", "Open"], ["YES FinBooster XX1111", "bad", "47506", "5"], ["Total of open bills", "270"], ["B. Charged after"], ["SBI XX0000", "4-Jan-2030", "shop", "9"], ["C. Statements still missing"], ["Card", "Cycle"], ["YES FinBooster XX1111", "Feb cycle", "x", "none found"], ["E. Next expected"], ["YES FinBooster", "x"]],
});
const p = L.parse(sheets());
assert.strictEqual(p.statements.length, 3);
const idfc = p.statements[0];
assert.deepStrictEqual([idfc.date, idfc.opening, idfc.movement, idfc.payments, idfc.closing, idfc.txDiff], ["2030-01-01", 100, 210, -100, 210, -5]);
assert.strictEqual(p.statements[1].txDiff, null, "no transactions listed: not checked");
const sbi = p.statements[2];
assert.deepStrictEqual([sbi.movement, sbi.payments, sbi.txDiff], [270, -1000, 0], "a refund is not counted as paying the bill");
assert.strictEqual(sbi.opening + sbi.movement + sbi.payments, sbi.closing);
assert.deepStrictEqual(p.bills, [{ card: "SBI Cashback Card", last4: "0000", statementDate: "2030-01-03", due: "2030-01-23", amount: 270, min: null }]);
assert.deepStrictEqual(p.gaps, [{ card: "YES FinBooster", cycle: "Feb cycle", note: "none found" }]);
assert.deepStrictEqual(p.skipped, ["IDFC FIRST Select 2030-02-01", "SBI 2030-02-03", "bill YES FinBooster"]);

const vault = { expenses: [{ id: "e1", amount: 5 }], liabilities: [{ id: "l" }], netWorthHistory: [{ date: "2030-01-01" }], cardPaid: { x: { done: true } } };
const keep = JSON.stringify(vault);
const out = L.build(vault, p);
assert.ok(out.ok); assert.strictEqual(JSON.stringify(vault), keep, "input untouched");
assert.deepStrictEqual([out.report.statements, out.report.added, out.report.removed, out.report.bills, out.report.flagged], [3, 3, 0, 1, 1]);
assert.ok(L.guard(vault, out.after));
for (const k of ["expenses", "liabilities", "netWorthHistory", "cardPaid"]) assert.deepStrictEqual(out.after[k], vault[k]);
assert.ok(!L.guard(vault, { ...out.after, expenses: [] })); assert.ok(!L.guard(vault, { ...out.after, cardPaid: {} }));
assert.ok(!L.guard(vault, { ...out.after, cardStatements: [] })); assert.ok(!L.guard(vault, { ...out.after, cardStatements: [{ card: "x" }] }));
// loading again adds nothing; a statement may not silently disappear; an older bill stays
const again = L.build(out.after, p); assert.strictEqual(again.report.added, 0);
const fewer = { ...p, statements: p.statements.slice(1), bills: [] };
assert.strictEqual(L.build(out.after, fewer).ok, false);
const forced = L.build(out.after, fewer, { allowRemoval: true });
assert.strictEqual(forced.report.removed, 1); assert.strictEqual(forced.after.cardBills.length, 1);
assert.strictEqual(L.build({}, { statements: [], bills: [], gaps: [] }).ok, false);
assert.strictEqual(C.cleanStatements(out.after.cardStatements).length, 3);

// a second device merging keeps one copy of each record
const S = require("../sync-engine.js");
const m = S.merge({ data: out.after, meta: S.emptyMeta() }, { data: out.after, meta: S.emptyMeta() });
for (const k of ["cardStatements", "cardBills", "cardGaps"]) assert.strictEqual(m.data[k].length, out.after[k].length);
console.log("mcp-cards-load: all passed");

// minimum due is read when there, SBI without a listed payment shows none, blank gap lines are skipped, one statement is enough
{
  const s = sheets();
  s.sbiTx = s.sbiTx.filter((r) => r[4] !== "payment" && r[5] !== "payment");
  s.bills = [["A. Bills to pay"], ["IDFC FIRST XX2222", "03-Jan-2030", "47506", "270", "100"], ["C. Statements still missing"], ["YES FinBooster", "", "x", "n"], ["YES FinBooster", "Mar cycle"]];
  const q = L.parse(s);
  assert.strictEqual(q.statements[2].payments, 0); assert.strictEqual(q.statements[2].movement, -730);
  assert.deepStrictEqual([q.bills[0].amount, q.bills[0].min], [270, 100]);
  assert.deepStrictEqual(q.gaps, [{ card: "YES FinBooster", cycle: "Mar cycle", note: "" }]);
  const one = L.build({}, { statements: [p.statements[0], p.statements[0]], bills: [], gaps: [] });
  assert.deepStrictEqual([one.report.statements, one.report.duplicates], [1, 1]); assert.ok(L.guard({}, one.after));
}
console.log("mcp-cards-load limits: all passed");

// every charge and credit column counts once, payments only as payments, and no other column counts
{
  const s = sheets();
  s.monthly = [row({ 0: "IDFC FIRST Select", 1: "47484", 2: "1", 3: "2", 4: "4", 5: "8", 6: "16", 7: "32", 8: "64", 9: "128", 10: "256", 11: "-512", 12: "1024", 13: "2048", 14: "4096" })];
  const q = L.parse(s).statements[0];
  assert.deepStrictEqual([q.opening, q.movement, q.payments, q.closing], [1, 2 + 4 + 8 + 16 + 32 + 64 + 128 + 256 + 1024, -512, 4096]);
  assert.strictEqual(L.day("13 Sep 2030"), "2030-09-13"); assert.strictEqual(L.day("x 13 Sep 2030"), "");
  const t = sheets(); t.sbiTx = [["2030-01", "", "a", "300", "D", "x"], ["2030-01", "", "a", "20", "D", "fee"], ["2030-01", "", "z", "7", "?", "payment"]];
  assert.deepStrictEqual([L.parse(t).statements[2].txDiff, L.parse(t).statements[2].payments], [0, 0]);
}
console.log("mcp-cards-load columns: all passed");
