const assert = require("assert");
const L = require("../mcp/card-lines-load.js"), V = require("../mcp/vault-client.js");
const tab = (stmt, date, text, amt, kind, cat) => ["2030-02", stmt, date, text, String(Math.abs(amt)), amt < 0 ? "C" : "D", kind, cat, String(amt)];
const p = L.parse({
  idfc: [tab("2030-02-10", "2030-01-15", "SHOP A", 100, "Purchase", "Food"), ["bad"], tab("2030-02-10", "not a date", "x", 1, "Purchase", "Food")], icici: [], yes: [], kiwi: [],
  sbi: [["2030-02", "15 Jan 30", "NETFLIX", "649", "D", "offline", "649"], ["2030-02", "16 Jan 30", "PAYMENT", "649", "C", "payment", "-649"], ["2030-09", "16 Jan 30", "NO STMT", "1", "D", "offline", "1"]],
  sbiMonthly: [["03 Feb 2030", "2030-02"]],
});
assert.strictEqual(p.lines.length, 3, "unreadable rows and lines with no statement are left out");
assert.deepStrictEqual(p.lines.map((l) => l.kind).sort(), ["Payment", "Purchase", "Purchase"]);
assert.strictEqual(p.lines.find((l) => l.text === "NETFLIX").stmt, "2030-02-03");
assert.strictEqual(L.describe(p.lines).count, 3);
(async () => {
  const salt = require("crypto").randomBytes(16).toString("base64");
  const sealed = await L.seal(p.lines, "pw-test", salt, new Date("2030-01-01T00:00:00Z"));
  assert.strictEqual(sealed.salt, salt, "sealed with the vault's own salt");
  assert.ok(!JSON.stringify(sealed).includes("NETFLIX"), "nothing readable in the file");
  assert.strictEqual(sealed.count, 3);
  const back = await V.decryptVault(sealed, "pw-test");
  assert.strictEqual(back.kind, "card-lines"); assert.strictEqual(back.lines.length, 3);
  await assert.rejects(() => V.decryptVault(sealed, "wrong"), "a wrong password cannot open it");
  console.log("mcp-card-lines-load: all passed");
})();
