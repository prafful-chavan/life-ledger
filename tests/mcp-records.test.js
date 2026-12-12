const assert = require("assert");
const R = require("../mcp/records.js");
const S = require("../mcp/server.js");

const today = "2026-12-11";
const vault = {
  expenses: [
    { id: "e1", date: "2026-11-03", category: "Eating Out", paidBy: "Me", amount: 450, note: "Swiggy" },
    { id: "e2", date: "2026-11-09", category: "Clothes", paidBy: "Me", amount: 320, note: "Swiggy" },
    { id: "e3", date: "2026-10-20", category: "Clothes", paidBy: "Wife", amount: 2500, note: "Myntra" },
    { id: "e4", date: "2025-01-15", category: "Eating Out", paidBy: "Me", amount: 600, note: "Zomato" },
  ],
  people: { me: { dob: "1990-06-15", mobileLast5: "12345" }, wife: { dob: "1992-12-20" } },
  insurance: [{ id: "i1", person: "Me", type: "Term", insurer: "X", cover: 1e7, nominee: "Someone" }],
  advisor: { profile: { risk: "high" }, aiKeys: { gemini: "SECRET-KEY" } },
  spendingImport: { ids: ["a", "b", "c"], file: "f.xlsx" },
  fx: { usdInr: 90 },
  protectionSeeded: true,
};
const bankFile = { accounts: [{ id: "idfc", bank: "IDFC", label: "IDFC savings", lines: [{ d: "2026-11-01", t: "UPI SWIGGY", a: -300, b: 1000, c: "Food" }, { d: "2026-11-30", t: "SALARY", a: 50000, b: 51000 }] }] };
const cardFile = { lines: [{ card: "ICICI Amazon", stmt: "2026-11-15", date: "2026-11-02", text: "AMAZON", merchant: "Amazon", kind: "Purchase", category: "Shopping", amount: 999 }] };
const cols = R.collections({ vault, bankFile, cardFile }, today);

// Secrets never leave: AI key, DOB (age only), mobile digits, nominee; input untouched
const sent = JSON.stringify(cols);
for (const bad of ["SECRET-KEY", "1990-06-15", "12345", "Someone", "aiKeys", "mobileLast5", "nominee"]) assert.ok(!sent.includes(bad), "leaked " + bad);
assert.deepStrictEqual(cols.people, { me: { age: 36 }, wife: { age: 33 } });
assert.strictEqual(vault.advisor.aiKeys.gemini, "SECRET-KEY", "input not changed");
assert.strictEqual(vault.insurance[0].nominee, "Someone");
assert.strictEqual(cols.spendingImport.ids, 3, "id lists become a count");

// Catalog lists every collection, including the statement lines, with counts and date spans
const cat = R.catalog(cols), byName = Object.fromEntries(cat.map((c) => [c.name, c]));
for (const n of Object.keys(vault).concat(["bankLines", "cardLines"])) assert.ok(byName[n], "missing " + n);
assert.deepStrictEqual([byName.expenses.rows, byName.expenses.from, byName.expenses.to], [4, "2025-01-15", "2026-11-09"]);
assert.strictEqual(byName.bankLines.rows, 2); assert.strictEqual(byName.bankLines.fields.includes("account"), true);
assert.strictEqual(byName.protectionSeeded.kind, "value"); assert.strictEqual(byName.fx.kind, "record");
// Without the line files the vault still lists fine
assert.ok(!R.catalog(R.collections({ vault }, today)).some((c) => c.name === "bankLines"));

// get_records: every row by default, filters, sort, paging that ends
let r = R.getRecords(cols, { collection: "expenses" });
assert.strictEqual(r.total, 4); assert.strictEqual(r.nextOffset, null);
assert.deepStrictEqual(r.columns, ["id", "date", "category", "paidBy", "amount", "note"]);
assert.deepStrictEqual(R.getRecords(cols, { collection: "expenses", month: "2026-11" }).rows.map((x) => x[0]), ["e1", "e2"]);
assert.deepStrictEqual(R.getRecords(cols, { collection: "expenses", from: "2026-10-01", to: "2026-10-31" }).rows.map((x) => x[0]), ["e3"]);
assert.deepStrictEqual(R.getRecords(cols, { collection: "expenses", where: { category: "clothes" } }).rows.map((x) => x[0]), ["e2", "e3"], "where ignores case");
assert.deepStrictEqual(R.getRecords(cols, { collection: "expenses", search: "swig" }).rows.map((x) => x[0]), ["e1", "e2"]);
assert.deepStrictEqual(R.getRecords(cols, { collection: "expenses", sort: "-amount", fields: ["id", "amount"] }).rows, [["e3", 2500], ["e4", 600], ["e1", 450], ["e2", 320]]);
const seen = []; let off = 0;
for (let guard = 0; off !== null && guard < 10; guard++) { const p = R.getRecords(cols, { collection: "expenses", limit: 3, offset: off }); seen.push(...p.rows.map((x) => x[0])); off = p.nextOffset; }
assert.deepStrictEqual(seen.sort(), ["e1", "e2", "e3", "e4"], "paging reads every row exactly once");
assert.strictEqual(R.getRecords(cols, { collection: "expenses", limit: 1e9 }).returned, 4);
{ const big = { many: Array.from({ length: 2500 }, (_, i) => ({ id: i, date: "2026-01-01", amount: 1 })) };
  const p = R.getRecords(big, { collection: "many", limit: 99999 });
  assert.strictEqual(p.returned, R.MAX_LIMIT); assert.strictEqual(p.nextOffset, R.MAX_LIMIT); assert.strictEqual(p.total, 2500);
  assert.strictEqual(R.getRecords(big, { collection: "many" }).returned, R.DEFAULT_LIMIT);
  assert.strictEqual(R.MAX_LIMIT, 500);
  const wide = { many: Array.from({ length: 1500 }, (_, i) => ({ k: "g" + i, amount: i })) };
  const gg = R.groupRecords(wide, { collection: "many", by: ["k"], limit: 99999 });
  assert.strictEqual(gg.groups, 1500); assert.strictEqual(gg.returned, R.MAX_GROUPS); assert.strictEqual(gg.rows[0][0], "g1499", "biggest first");
  assert.strictEqual(R.groupRecords(wide, { collection: "many", by: ["k"] }).returned, 300); }
assert.deepStrictEqual(R.getRecords(cols, { collection: "fx" }).rows, [[90]]);
assert.deepStrictEqual(R.getRecords(cols, { collection: "protectionSeeded" }).rows, [[true]]);
assert.deepStrictEqual(R.getRecords(cols, { collection: "bankLines", search: "swiggy" }).rows[0].slice(0, 4), ["IDFC savings", "2026-11-01", "UPI SWIGGY", -300]);
assert.throws(() => R.getRecords(cols, { collection: "nope" }), /list_data/);
assert.throws(() => R.getRecords(cols, { collection: "fx", month: "2026-11" }), /no date field/);

// group_records: the misfiled Swiggy shows up as its own group; totals cover every matching row
const g = R.groupRecords(cols, { collection: "expenses", by: ["category", "note"] });
const rows = Object.fromEntries(g.rows.map((x) => [x[0] + "|" + x[1], x]));
assert.deepStrictEqual(rows["Clothes|Swiggy"].slice(2), [1, 320, "2026-11-09", "2026-11-09"]);
assert.strictEqual(g.sum, "amount"); assert.strictEqual(g.groups, 4);
const m = R.groupRecords(cols, { collection: "expenses", by: ["month"] });
assert.deepStrictEqual(m.rows.map((x) => x.slice(0, 3)), [["2026-10", 1, 2500], ["2026-11", 2, 770], ["2025-01", 1, 600]]);
assert.throws(() => R.groupRecords(cols, { collection: "expenses" }), /group by/);

// Wired into the server as read-only tools with the line files passed through the context
(async () => {
  const loader = async () => JSON.parse(JSON.stringify(vault));
  const ctx = () => ({ lineFiles: async () => ({ bankFile, cardFile, notes: [] }) });
  const call = async (name, args) => JSON.parse((await S.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }, loader, ctx)).result.content[0].text);
  const list = await call("list_data", {});
  assert.ok(list.collections.some((c) => c.name === "cardLines"));
  assert.ok(!JSON.stringify(list).includes("SECRET-KEY"));
  assert.strictEqual((await call("get_records", { collection: "cardLines" })).rows.length, 1);
  assert.strictEqual((await call("group_records", { collection: "expenses", by: ["paidBy"] })).groups, 2);
  const err = await S.handle({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "get_records", arguments: { collection: "nope" } } }, loader, ctx);
  assert.strictEqual(err.result.isError, true);
  console.log("mcp-records: ok");
})().catch((e) => { console.error(e); process.exit(1); });
