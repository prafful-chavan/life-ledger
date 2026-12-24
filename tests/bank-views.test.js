const assert = require("assert");
const V = require("../bank-views.js"), B = require("../bank-core.js");
const accounts = B.cleanAccounts([{ id: "a1", bank: "Bank A", label: "Bank A <b>Savings</b>", opening: 1000, closing: 900, lines: [{ d: "2030-01-05", t: "<img src=x onerror=alert(1)>", a: -100, b: 900 }, { d: "2030-01-06", t: "SALARY ACME", a: 0, b: 900 }] }, { id: "a2", bank: "Bank B", label: "Broken", opening: 0, closing: 50, lines: [{ d: "2030-01-05", t: "x", a: 10, b: 99 }] }]);
const lines = B.allLines(accounts);
const ready = V.panel({ status: "ready", accounts, lines, ui: {} });
assert.ok(!ready.includes("<img") && !ready.includes("<b>Savings"), "text from the file is escaped"); assert.ok(ready.includes("&lt;img"));
assert.ok(ready.includes("every line adds up to the balance") && /1 lines do not add up/.test(ready), "each account says whether it adds up");
assert.ok(ready.includes("bkResults") && ready.includes("bkQ") && ready.includes("bkAcct") && ready.includes("bkCat") && ready.includes("bkDir"));
assert.ok(V.panel({ status: "idle", accounts: [], lines: [] }).includes('data-act="bk-open"'));
assert.ok(V.panel({ status: "error", error: "<b>x</b>", accounts: [], lines: [] }).includes("&lt;b&gt;"));
assert.ok(!V.panel({ status: "loading", accounts: [], lines: [] }).includes("data-act"));
assert.ok(V.results({ accounts, lines, ui: { q: "nothing here" } }).includes("Nothing matches"));
assert.ok(V.results({ accounts, lines, ui: {}, limit: 1 }).includes("Showing the latest 1 of 3"));
assert.ok(/money in ₹10 · money out ₹100/.test(V.results({ accounts, lines, ui: {} })), "totals of what is shown");
assert.ok(/\+₹10/.test(V.results({ accounts, lines, ui: {} })) && /−₹100/.test(V.results({ accounts, lines, ui: {} })));
// balances per bank show before any statement is opened, biggest first, with a total; names are escaped
{
  const bal = [{ bank: "Small", owner: "Wife", value: 5000 }, { bank: "Big <i>", owner: "Me", value: 150000.5 }, { bank: "Empty", owner: "Me", value: 0 }];
  for (const status of ["idle", "error", "ready"]) {
    const html = V.panel({ status, accounts: status === "ready" ? accounts : [], lines: status === "ready" ? lines : [], ui: {}, balances: bal });
    assert.ok(html.includes("Balance in each bank"), status + " shows the balances");
    assert.ok(html.indexOf("Big &lt;i&gt;") < html.indexOf("Small"), "biggest first");
    assert.ok(html.includes("₹1,55,000.5") && !html.includes("Empty") && !html.includes("<i>"), "total, no zero rows, escaped");
  }
  assert.ok(!V.panel({ status: "idle", accounts: [], lines: [], balances: [] }).includes("Balance in each bank"), "nothing to show, no card");
}
console.log("bank-views: all passed");
