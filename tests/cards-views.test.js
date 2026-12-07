// Credit cards page markup: wording of each bill state, escaping, buttons. Made-up figures only.
const assert = require("assert");
const C = require("../cards-core.js"), V = require("../cards-views.js");
const text = (h) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const st = (card, date, o = {}) => ({ card, date, opening: 0, movement: 100, payments: 0, closing: 100, txDiff: 0, ...o });
const bill = (card, due, o = {}) => ({ card, last4: "1111", statementDate: "2030-01-01", due, amount: 100, min: null, ...o });
const html = (d, today = "2030-01-20") => V.panel(C.summary(d, today));

assert.match(html({}), /No card statements are loaded yet/);
const d = { cardStatements: [st("<img src=x>", "2030-01-01"), st("P", "2030-01-01"), st("P", "2030-02-01", { opening: 100, movement: 0, payments: -100, closing: 0 }), st("M", "2030-01-01", { closing: 150, txDiff: 5 }), st("M", "2030-02-01", { opening: 400, movement: 0, closing: 400, txDiff: null })],
  cardBills: [bill("O", "2030-01-19"), bill("T", "2030-01-20"), bill("S", "2030-01-21", { min: 10 }), bill("F", "2030-02-20"), bill("P", "2030-01-25"), bill("K", "2030-01-25"), bill("Z", "2030-01-25", { amount: 0 })],
  cardPaid: { "K|2030-01-01": { done: true } }, cardGaps: [{ card: "G", cycle: "Mar cycle", note: "<script>" }] };
const out = html(d), t = text(out);
assert.ok(!/<img src=x>|<script>/.test(out), "data is escaped");
for (const re of [/past due by 1 day, no payment seen/, /due today/, /due in 1 day(?!s)/, /due in 31 days/, /paid: seen on the 1 Feb 2030 statement/, /you marked it paid/, /nothing to pay/, /minimum ₹10/, /₹400 in 4 unpaid bills · 1 past due/, /Settled \(3\)/, /do not add up to the closing balance \(off by ₹50\)/, /differ from the statement total by ₹5/, /opening balance differs from the 1 Jan 2030 closing balance by ₹250/, /Statements to review \(2\)/, /1 without a transaction check/, /Mar cycle/, /Due date not recorded/, /do not change your expenses or net worth/]) assert.match(t, re);
assert.match(out, /data-id="K\|2030-01-01"[\s\S]*?data-v="0">Undo/);
assert.match(out, /data-act="card-paid" data-id="O\|2030-01-01" data-v="1">Mark paid/);
assert.ok(!/data-act="card-paid" data-id="(P|Z)\|/.test(out), "no button once the statement proves it or nothing is owed");
assert.match(text(html({ cardStatements: [st("A", "2030-01-01", { closing: 100 })], cardBills: [bill("A", "2030-01-25", { amount: 0 })] })), /No unpaid bill is recorded.*Nothing waiting.*None noticed.*all totals agree/);
console.log("cards-views: all passed");
