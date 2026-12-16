const assert = require("assert");
const H = require("../trade-history-core.js");
const t = (owner, demat, symbol, date, side, qty, price) => ({ owner, demat, symbol, date, time: date + "T10:00:00", side, qty, price });
const trades = [t("Me", "BrokerA", "AAA", "2026-01-05", "buy", 10, 100), t("Me", "BrokerA", "AAA", "2026-02-05", "sell", 4, 120), t("Wife", "BrokerB", "BBB", "2026-03-05", "buy", 2, 50)];

const all = H.list(trades, {});
assert.deepStrictEqual(all.rows.map((r) => r.date), ["2026-03-05", "2026-02-05", "2026-01-05"], "newest first");
assert.deepStrictEqual([all.count, all.bought, all.sold, all.from, all.to], [3, 1100, 480, "2026-01-05", "2026-03-05"]);
assert.strictEqual(H.list(trades, { owner: "Me" }).count, 2);
assert.strictEqual(H.list(trades, { owner: "Both" }).count, 3);
assert.strictEqual(H.list(trades, { broker: "BrokerB" }).count, 1);
assert.strictEqual(H.list(trades, { broker: "All", q: "aaa" }).count, 2);
assert.strictEqual(H.list(trades, { q: "sell" }).count, 1);
assert.strictEqual(H.list(trades, { q: "2026-03" }).count, 1);

const hold = (owner, demat, symbol, quantity) => ({ owner, demat, symbol, quantity });
assert.deepStrictEqual(H.gaps(trades, [hold("Me", "BrokerA", "AAA", 6), hold("Wife", "BrokerB", "BBB", 2)]), [], "everything explained");
const g = H.gaps(trades, [hold("Me", "BrokerA", "AAA", 9), hold("Wife", "BrokerB", "BBB", 2), hold("Me", "BrokerA", "NEW", 1)]);
assert.deepStrictEqual(g.map((x) => [x.symbol, x.diff, x.lastTrade]), [["AAA", 3, "2026-02-05"], ["NEW", 1, "2026-02-05"]]);
assert.strictEqual(H.gaps(trades, [hold("Me", "BrokerA", "AAA", 6)])[0].diff, -2, "files show shares that are no longer held");
assert.deepStrictEqual(H.gaps(trades, [hold("Me", "BrokerA", "AAA", 6.0004), hold("Wife", "BrokerB", "BBB", 2)]), [], "rounding dust is not a gap");
assert.deepStrictEqual(H.gaps(trades, [hold("Me", "BrokerA", "AAA", 12)], new Map([["Me|BrokerA|AAA", { qty: 12 }]])), [], "a replay (splits, bonus) is used when given");

const msg = H.reminders(g, { Me: "Asha" }, (d) => "D" + d);
assert.strictEqual(msg.length, 1, "one line per account");
assert.ok(/^Asha, BrokerA: add the trade file \(newest trade kept is D2026-02-05\)\. AAA 3 more held than bought in the files; NEW 1 more/.test(msg[0]), msg[0]);
console.log("trade-history-core: ok");

// INDmoney US trades: title lines above the header, fractional shares, dollar prices
const usCsv = 'Total Trades,2\n\nTrade Date,Ticker,Side,Quantity,($) Price,($) Amount,($) Commission,Status,Broker\n2026-11-24,QQQ,Buy,0.313,260.4,81.5,0.25,FILLED,X\n2026-11-03,QQQ,Sell,0.1,250,25,0,FILLED,X\n2026-11-02,QQQ,Buy,1,250,250,0,REJECTED,X\n* a note under the table\n';
const us = require("../broker-trades-core.js").parseFile(usCsv, { owner: "Me" });
require("assert").strictEqual(us.format, "indmoney-us-trades");
require("assert").deepStrictEqual(us.trades.map((t) => [t.symbol, t.side, t.qty, t.price, t.currency, t.demat]), [["QQQ", "buy", 0.313, 260.4, "USD", "INDmoney"], ["QQQ", "sell", 0.1, 250, "USD", "INDmoney"]]);
require("assert").strictEqual(us.skipped, 1, "a rejected order is not a trade");
require("assert").deepStrictEqual(us.errors, []);

// an order email and the later report are one trade, whichever arrives first
{
  const C = require("../broker-trades-core.js"), A = require("assert");
  const base = { currency: "USD", owner: "Me", demat: "INDmoney", symbol: "QQQ", side: "buy", date: "2026-12-10", time: "2026-12-10T00:00:00" };
  const mail = { ...base, id: "ius-mail:t1", qty: 0.351411, price: 263.42 };
  const report = { ...base, id: "ius:r1", qty: 0.351411218, price: 263.421 };
  const a = C.mergeTrades([mail], [report]);
  A.deepStrictEqual([a.trades.map((t) => t.id), a.added, a.duplicates], [["ius:r1"], 0, 1], "the report's row replaces the email's");
  const b = C.mergeTrades([report], [mail]);
  A.deepStrictEqual([b.trades.map((t) => t.id), b.duplicates], [["ius:r1"], 1], "an email for a trade already reported adds nothing");
  A.strictEqual(C.mergeTrades([mail], [report, { ...report, id: "ius:r2" }]).trades.length, 2, "two equal fills stay two trades");
  A.strictEqual(C.mergeTrades([report], [{ ...report, id: "ius:r2" }]).trades.length, 2, "two report rows are never folded");
  for (const [name, other] of [["another share count", { qty: 0.36 }], ["another price", { price: 270 }], ["another day", { date: "2026-12-14" }], ["a sale", { side: "sell" }], ["another share", { symbol: "VVV" }], ["another person", { owner: "Wife" }]])
    A.strictEqual(C.mergeTrades([mail], [{ ...report, ...other }]).trades.length, 2, name);
  A.strictEqual(C.mergeTrades([report], [mail, { ...mail, id: "ius-mail:t2" }]).trades.length, 2, "one report row covers one email, not two");
  console.log("us email/report dedupe: ok");
}

// a Groww spreadsheet: title rows above the headings, and only executed orders are trades
{
  const C = require("../broker-trades-core.js"), A = require("assert");
  const g = 'Name,Some Person,,,,,,\nUnique Client Code,000,,,,,,\n,,,,,,,\n"Order history for stocks from a to b",,,,,,,\nStock name,Symbol,ISIN,Type,Quantity,Value,Exchange,Execution date and time,Order status\n"EX, LTD",EXL,INE000,BUY,2,"1,000",NSE,23-09-2024 11:06 AM,Executed\nEX,EXL,INE000,BUY,2,1000,NSE,24-09-2024 11:06 AM,Cancelled\n';
  const r = C.parseFile(g, { owner: "Wife" });
  A.deepStrictEqual([r.format, r.errors, r.skipped, r.trades.length, r.trades[0].qty, r.trades[0].price, r.trades[0].name], ["groww-history", [], 1, 1, 2, 500, "EX, LTD"]);
  A.strictEqual(C.parseFile("a,b\nc,d\n", {}).format, null, "an unrelated file is still refused");
  console.log("groww spreadsheet: ok");
}
