const test = require("node:test"), assert = require("node:assert/strict");
const I = require("../mcp/statements-ingest.js");

const parsed = (over) => ({
  statement: { card: "Test Card", stmt: "2026-11-24", opening: 1000, closing: 250, points: 3 },
  lines: [
    { date: "2026-11-07", text: "BillDesk BBPS CC Payment", amount: -1000 },
    { date: "2026-11-08", text: "SHOP ONE", amount: 200 },
    { date: "2026-11-09", text: "UPICC/REV/123/SHOP", amount: -50 },
    { date: "2026-11-10", text: "Late payment fee", amount: 80 },
    { date: "2026-11-10", text: "IGST on fee", amount: 20 },
  ].concat(over || []),
});

test("kindOf sorts lines the way the card pages expect", () => {
  assert.equal(I.kindOf({ text: "BBPS Payment received", amount: -5 }), "Payment");
  assert.equal(I.kindOf({ text: "UPICC/REV/1/X", amount: -5 }), "Refund/Reversal");
  assert.equal(I.kindOf({ text: "Cashback credit", amount: -5 }), "Cashback/offer credit");
  assert.equal(I.kindOf({ text: "Interest charged", amount: 5 }), "Interest");
  assert.equal(I.kindOf({ text: "IGST 18%", amount: 5 }), "GST on fees");
  assert.equal(I.kindOf({ text: "SWIGGY BENGALURU", amount: 5 }), "Purchase");
});
test("cardRecord splits payments, refunds and charges and keeps the statement arithmetic", () => {
  const { statement: s, lines } = I.cardRecord(parsed());
  assert.equal(s.payments, -1000);
  assert.equal(s.refunds, -50);
  assert.equal(s.fees, 80);
  assert.equal(s.gst, 20);
  assert.equal(s.purchases, 200);
  assert.equal(s.opening + s.movement + s.payments, s.closing);
  assert.equal(lines.length, 5);
  assert.equal(lines[1].kind, "Purchase");
});
test("mergeCard: new, same, differs, and a missing statement in between", () => {
  const rec = I.cardRecord(parsed());
  assert.equal(I.mergeCard({ statements: [], lines: [] }, rec).status, "new");
  const have = { statements: [rec.statement], lines: rec.lines };
  assert.equal(I.mergeCard(have, rec).status, "same");
  const changed = I.cardRecord(parsed([{ date: "2026-11-11", text: "EXTRA", amount: 1 }]));
  assert.equal(I.mergeCard(have, changed).status, "differs");
  const later = I.cardRecord({ ...parsed(), statement: { card: "Test Card", stmt: "2026-12-24", opening: 999, closing: 999, points: 0 }, lines: [] });
  const gap = I.mergeCard(have, later);
  assert.equal(gap.status, "gap");
  assert.match(gap.problems[0], /missing/);
});

const acct = () => ({ id: "x", lines: [{ d: "2026-11-01", t: "a", a: 100, b: 600 }, { d: "2026-11-02", t: "b", a: -50, b: 550 }], closing: 550 });
const stmt = (lines) => ({ lines: lines.map((l) => ({ gap: 0, text: "t", ...l })) });

test("appendBank adds a statement that continues from the loaded balance", () => {
  const r = I.appendBank(acct(), stmt([{ date: "2026-12-01", amount: 10, balance: 560 }, { date: "2026-12-02", amount: -60, balance: 500 }]));
  assert.equal(r.status, "new");
  assert.equal(r.added, 2);
  assert.equal(r.account.closing, 500);
  assert.equal(r.account.lines.length, 4);
});
test("appendBank is harmless to repeat", () => {
  const r = I.appendBank(acct(), stmt([{ date: "2026-11-01", amount: 100, balance: 600 }, { date: "2026-11-02", amount: -50, balance: 550 }]));
  assert.equal(r.status, "same");
  assert.equal(r.added, 0);
});
test("appendBank refuses a statement that skips a month, or whose own arithmetic is off", () => {
  const gap = I.appendBank(acct(), stmt([{ date: "2027-01-01", amount: 10, balance: 999 }]));
  assert.equal(gap.status, "gap");
  assert.equal(gap.account.lines.length, 2);
  assert.equal(I.appendBank(acct(), stmt([{ date: "2026-12-01", amount: 10, balance: 560, gap: 5 }])).status, "bad");
  assert.equal(I.appendBank(acct(), stmt([])).status, "bad");
});
test("appendBank treats lines split differently, with the same daily balances, as already loaded", () => {
  const r = I.appendBank(acct(), stmt([{ date: "2026-11-01", amount: 90, balance: 590 }, { date: "2026-11-01", amount: 10, balance: 600 }, { date: "2026-11-02", amount: -50, balance: 550 }]));
  assert.equal(r.status, "same");
});
test("appendBank refuses a partial overlap that disagrees", () => {
  const r = I.appendBank(acct(), stmt([{ date: "2026-11-01", amount: 100, balance: 600 }, { date: "2026-11-02", amount: -49, balance: 551 }]));
  assert.equal(r.status, "differs");
});
test("appendBank takes only the new tail of a statement that repeats the whole history", () => {
  const r = I.appendBank(acct(), stmt([{ date: "2026-11-01", amount: 100, balance: 600 }, { date: "2026-11-02", amount: -50, balance: 550 }, { date: "2026-12-05", amount: 25, balance: 575 }]));
  assert.equal(r.status, "new");
  assert.equal(r.added, 1);
  assert.equal(r.account.lines.length, 3);
  assert.equal(r.account.closing, 575);
});
test("mergeCard allows SBI's rupee rounding between months but not a real gap", () => {
  const have = { statements: [{ card: "SBI Cashback Card", date: "2026-11-03", closing: 12740 }], lines: [] };
  const rec = (opening) => ({ statement: { card: "SBI Cashback Card", date: "2026-12-03", opening, closing: 1 }, lines: [] });
  assert.equal(I.mergeCard(have, rec(12739.9)).status, "new");
  assert.equal(I.mergeCard(have, rec(12741)).status, "new");
  assert.equal(I.mergeCard(have, rec(12741.5)).status, "gap");
  assert.equal(I.mergeCard(have, rec(12000)).status, "gap");
});
test("cardRecord records fees that the statement shows only in its summary", () => {
  const r = I.cardRecord({ statement: { card: "SBI Cashback Card", stmt: "2026-12-03", opening: 0, closing: 217, feesOutsideLines: 117, points: null }, lines: [{ date: "2026-12-01", text: "SHOP", amount: 100 }] });
  assert.equal(r.statement.fees, 117);
  assert.equal(r.statement.purchases, 100);
});
