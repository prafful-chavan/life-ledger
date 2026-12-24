// "Invested this month": all investing for both people, and what came in. Made-up household throughout (no real data).
const assert = require("assert");
const { investedThisMonth: inv } = require("../mcp/invested.js");

const state = (over = {}) => ({
  mutualFunds: [
    { owner: "Me", transactionType: "PURCHASE", invested: 10000, purchaseDate: "2026-11-13" },
    { owner: "Me", transactionType: "PURCHASE", invested: 5000, purchaseDate: "2026-11-23" },
    { owner: "Wife", transactionType: "PURCHASE", invested: 20000, purchaseDate: "2026-11-23" },
    { owner: "Me", transactionType: "REDEMPTION", invested: 99999, purchaseDate: "2026-11-20" },   // a sale is not new money
    { owner: "Me", transactionType: "PURCHASE", invested: 7777, purchaseDate: "2026-10-30" },       // another month
  ],
  brokerTrades: [
    { owner: "Wife", side: "buy", qty: 10, price: 100, date: "2026-11-06" },
    { owner: "Me", side: "buy", qty: 2, price: 500, date: "2026-11-06" },
    { owner: "Me", side: "sell", qty: 5, price: 400, date: "2026-11-25" },
    { owner: "Me", side: "buy", qty: 1, price: 123, date: "2026-10-31" },
  ],
  stocks: [
    { owner: "Me", invested: 1000, purchaseDate: "2026-11-06", buyDateKnown: true },     // same day as a loaded trade: already counted
    { owner: "Wife", invested: 50000, purchaseDate: "2026-12-15", buyDateKnown: false },  // synced position, real buy date unknown
    { owner: "Me", invested: 3000, purchaseDate: "2026-11-28", buyDateKnown: true },     // after the last loaded trade: counted once
  ],
  usstocks: [{ owner: "Me", invested: 800 }],
  netWorthHistory: [
    { date: "2026-10-30", contributed: { usStocksUsd: 800 }, fxRate: 83 },
    { date: "2026-11-10", contributed: { usStocksUsd: 850 }, fxRate: 84 },
    { date: "2026-11-29", contributed: { usStocksUsd: 900 }, fxRate: 85 },
  ],
  income: [
    { person: "Me", date: "2026-10-01", netSalary: 270000 }, { person: "Me", date: "2026-11-30", netSalary: 190000 },
    { person: "Wife", date: "2026-11-30", netSalary: 57000 },
  ],
  fx: { usdInr: 80 },
  ...over,
});

const n = inv(state(), "2026-11-29");
assert.strictEqual(n.mf, 35000, "all mutual fund buys of both people, no sales, no other month");
assert.deepStrictEqual([n.byOwner.Me.mf, n.byOwner.Wife.mf], [15000, 20000]);
// Wife's 10×100 and Me's 2×500 from trades; the 3000 lot is after the last loaded trade (25 Nov) so it counts; the 1000 lot is the same buy as the trade
assert.strictEqual(n.shares, 1000 + 1000 + 3000, "trades + a newer dated lot, never the same buy twice");
assert.strictEqual(n.byOwner.Wife.shares, 1000);
assert.strictEqual(n.byOwner.Me.shares, 4000);
assert.strictEqual(n.sharesSold, 2000, "sales are reported apart, not subtracted");
assert.strictEqual(n.us, Math.round(100 * 85), "dollars added since the last record of October, at the latest rate");
assert.strictEqual(n.byOwner.Me.us, 8500);
assert.strictEqual(n.total, 35000 + 5000 + 8500);
assert.strictEqual(n.total, n.byOwner.Me.total + n.byOwner.Wife.total, "the two people add up to the total");
assert.deepStrictEqual(n.earned, { month: "2026-11", me: 190000, wife: 57000, total: 247000 });
assert.strictEqual(n.monthLabel, "Nov");

// Records after the day being asked about never count (asking about November must not see December)
const later = inv(state({ netWorthHistory: [...state().netWorthHistory, { date: "2026-12-05", contributed: { usStocksUsd: 5000 }, fxRate: 90 }] }), "2026-11-29");
assert.strictEqual(later.us, 8500, "a December record cannot change November's US figure");

// An unknown buy date is never counted as this month's money
assert.strictEqual(inv(state(), "2026-12-16").shares, 0);

// Before the month's pay has arrived, the latest month that has any is shown (pay at month end funds the next month)
const dec = inv(state(), "2026-12-16");
assert.strictEqual(dec.earned.month, "2026-11");
assert.ok(dec.notes.some((t) => /loaded only up to 2026-11-25/.test(t)), "says the share trades stop at 25 Nov");
assert.strictEqual(dec.mf, 0);

// No month-start record yet: US shares are left out and said so, not shown as zero
const noUs = inv(state({ netWorthHistory: [{ date: "2026-11-10", contributed: { usStocksUsd: 850 }, fxRate: 84 }] }), "2026-11-29");
assert.strictEqual(noUs.us, null);
assert.strictEqual(noUs.total, 35000 + 5000);
assert.ok(noUs.notes.some((t) => /US shares/.test(t)));
// A fall (a sale) never shows as negative investing
assert.strictEqual(inv(state({ netWorthHistory: [{ date: "2026-10-30", contributed: { usStocksUsd: 900 }, fxRate: 83 }, { date: "2026-11-20", contributed: { usStocksUsd: 700 }, fxRate: 83 }] }), "2026-11-29").us, 0);
// Both people hold US shares: split by what each holds
const both = inv(state({ usstocks: [{ owner: "Me", invested: 600 }, { owner: "Wife", invested: 200 }] }), "2026-11-29");
assert.strictEqual(both.byOwner.Me.us + both.byOwner.Wife.us, 8500);
assert.strictEqual(both.byOwner.Wife.us, 2125);
// Empty state: nothing breaks
const none = inv({}, "2026-11-29");
assert.strictEqual(none.total, 0); assert.strictEqual(none.earned, null);
console.log("invested tests passed");
