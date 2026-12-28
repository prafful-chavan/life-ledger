// The statement loader end to end, against a made-up household, a throwaway home folder and a local stand-in for the gateway.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("fs"), os = require("os"), path = require("path"), http = require("http"), crypto = require("crypto");
const { spawn } = require("child_process");
const V = require("../mcp/vault-client.js"), CLL = require("../mcp/card-lines-load.js"), BL = require("../mcp/bank-load.js"), CC = require("../cards-core.js");
const PW = "test-only-password", RUN = path.join(__dirname, "../mcp/statements-run.js");

const AU = (total) => `
Statement for your credit card ending with 1234 (24 Oct - 23 Nov 2026)
                                                                                                      ₹1,000.00
                                                                                                      Opening balance
                                                                                                      Total spends                          ₹300.00
                                                                                                      Payments & Refunds                  ₹500.00
  Payment due date 13 Dec 2026                                                                        EMIs                                      ₹0.00
                                                                                                      Total amount due                      ₹${total}.00
     24         UPI/SHOP ONE IND                                                                                                     ₹300.00
   Oct 26        Dr
     27         UPI/REFUND IND                                                                                                     +₹500.00
   Oct 26        Cr
`;

async function world(files, args, { failPush = false } = {}) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "ll-run-")), drive = path.join(home, "Library/CloudStorage/GoogleDrive-test/My Drive/Life-Ledger-Data"), texts = path.join(home, "texts");
  fs.mkdirSync(drive, { recursive: true }); fs.mkdirSync(texts);
  for (const [n, t] of Object.entries(files)) fs.writeFileSync(path.join(texts, n), t);
  const start = { goals: [{ id: "g1", name: "Trip" }], cardStatements: [], cardBills: [] }, salt = crypto.randomBytes(16);
  const sealed = await V.encryptVault({ data: start, sync: { v: 1, k: {}, r: {}, d: {} } }, PW, salt.toString("base64"));
  const gate = { rev: 4, vault: { ...sealed, entryCount: V.countEntries(start) }, mails: [] };
  fs.writeFileSync(path.join(drive, "card-lines.enc.json"), JSON.stringify(await CLL.seal([], PW, salt.toString("base64"))));
  fs.writeFileSync(path.join(drive, "bank-lines.enc.json"), JSON.stringify(await BL.seal({ accounts: [], made: "2026-01-01T00:00:00Z" }, PW, salt.toString("base64"))));
  const server = http.createServer((q, r) => { let b = ""; q.on("data", (c) => (b += c)).on("end", () => {
    const m = JSON.parse(b); let out = { ok: false, error: "?" };
    if (m.op === "pull") out = { ok: true, rev: gate.rev, vault: gate.vault, updatedAt: "2026-01-01T00:00:00Z" };
    if (m.op === "push") { if (failPush) out = { ok: false, error: "disk full" }; else { gate.vault = m.vault; out = { ok: true, rev: ++gate.rev }; } }
    if (m.op === "mail") { gate.mails.push(m); out = { ok: true, sent: true }; }
    r.setHeader("content-type", "application/json"); r.end(JSON.stringify(out));
  }); });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const p = spawn(process.execPath, [RUN, texts, ...args], { env: { ...process.env, HOME: home, LL_DIR: home, LL_VAULT_PASSWORD: PW, LL_GATEWAY_URL: `http://127.0.0.1:${server.address().port}/` } });
  let log = ""; p.stdout.on("data", (d) => (log += d)); p.stderr.on("data", (d) => (log += d));
  const code = await new Promise((ok) => p.on("close", ok)); server.close();
  const inner = await V.decryptVault(gate.vault, PW), lines = (await V.decryptVault(JSON.parse(fs.readFileSync(path.join(drive, "card-lines.enc.json"), "utf8")), PW)).lines;
  fs.rmSync(home, { recursive: true, force: true });
  return { code, log, data: inner.data, lines, mails: gate.mails, rev: gate.rev };
}
const OPENED = JSON.stringify([{ source: "au-card", opened: true }, { source: "sbi-card", opened: false }]);

test("a good bill is saved although another cannot be read and a third stayed locked, and one email says so", async () => {
  const w = await world({ "au-card-a.txt": AU(800), "icici-card-b.txt": "not a statement", "_opened.json": OPENED }, ["--write", "--email"]);
  assert.equal(w.code, 0, w.log);
  assert.deepEqual(CC.cleanStatements(w.data.cardStatements).map((s) => s.closing), [800], w.log);
  assert.equal(w.data.cardBills[0].due, "2026-12-13"); assert.equal(w.lines.length, 2); assert.deepEqual(w.data.goals, [{ id: "g1", name: "Trip" }]);
  assert.equal(w.mails.length, 1); assert.match(w.mails[0].text, /ICICI card: the PDF opened/); assert.match(w.mails[0].text, /SBI card: the locked PDF/);
});
test("a bill whose sums are wrong is never saved, but is reported", async () => {
  const w = await world({ "au-card-a.txt": AU(801) }, ["--write", "--email"]);
  assert.equal(w.rev, 4, "nothing written"); assert.equal(w.lines.length, 0); assert.equal(w.mails.length, 1);
});
test("a dry run writes nothing, and without --email nobody is mailed", async () => {
  const w = await world({ "au-card-a.txt": AU(800), "icici-card-b.txt": "x" }, []);
  assert.equal(w.rev, 4); assert.equal(w.mails.length, 0); assert.match(w.log, /Dry run/);
});
test("when the save itself fails, the household is told and the Drive file is left alone", async () => {
  const w = await world({ "au-card-a.txt": AU(800) }, ["--write", "--email"], { failPush: true });
  assert.equal(w.code, 1); assert.equal(w.lines.length, 0); assert.equal(w.mails.length, 1); assert.match(w.mails[0].subject, /could not run/);
});
