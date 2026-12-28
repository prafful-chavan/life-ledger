#!/usr/bin/env node
/**
 * Loads opened statement texts (from statements-open.js) into the app: card statements and bills into the vault,
 * card line items and bank lines into the encrypted Drive files. Nothing is changed unless a statement proves itself
 * and fits what is already there; a statement already loaded is reported as "same" and left alone.
 * Each statement stands alone: one that cannot be read or does not add up is left out, and the good ones are still saved.
 *   node mcp/statements-run.js TEXTDIR [--write] [--email]
 * --email sends the household a mail when a statement could not be opened or loaded, is overdue, or the run itself failed.
 * Files in TEXTDIR are named <source>-<id>.txt (sources: idfc-card icici-card yes-card au-card idfc-bank icici-bank).
 */
const fs = require("fs"), os = require("os"), path = require("path");
const CP = require("./card-parsers.js"), BP = require("./bank-parsers.js"), I = require("./statements-ingest.js");
const CL = require("../card-lines-core.js"), CC = require("../cards-core.js"), B = require("../bank-core.js");
const R = require("./statements-report.js");
const V = require("./vault-client.js"), Common = require("./cloud-common.js"), CLL = require("./card-lines-load.js"), BL = require("./bank-load.js");

const CARD = { "idfc-card": CP.idfcCard, "icici-card": CP.iciCard, "yes-card": CP.yesCard, "au-card": CP.auCard, "sbi-card": CP.sbiCard };
const FOLDER = "Life-Ledger-Data";
const driveDir = () => {
  const root = path.join(os.homedir(), "Library/CloudStorage"), d = fs.readdirSync(root).find((n) => n.startsWith("GoogleDrive-"));
  if (!d) throw new Error("Google Drive for desktop is not set up on this Mac.");
  return path.join(root, d, "My Drive", FOLDER);
};

async function main() {
  const argv = process.argv.slice(2), dir = argv.find((a) => !a.startsWith("--")), write = argv.includes("--write"), email = argv.includes("--email");
  if (!dir) { console.error("usage: statements-run.js TEXTDIR [--write] [--email]"); process.exit(2); }
  let opened = []; try { opened = JSON.parse(fs.readFileSync(path.join(dir, "_opened.json"), "utf8")); } catch { /* texts made another way */ }
  const login = Common.login(process.env);
  const got = await V.fetchState({ gatewayUrl: login.gatewayUrl, password: login.password });
  const D = driveDir(), read = async (name) => V.decryptVault(JSON.parse(fs.readFileSync(path.join(D, name), "utf8")), login.password);
  const cardFile = await read("card-lines.enc.json"), bankFile = await read("bank-lines.enc.json");
  let cardLines = cardFile.lines.slice(), statements = CC.cleanStatements(got.data.cardStatements), bills = CC.cleanBills(got.data.cardBills);
  let accounts = bankFile.accounts.map((a) => ({ ...a, lines: a.lines.slice() }));
  const report = [], newBills = [], newStatements = [];
  let cardsChanged = false, bankChanged = false;

  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".txt")).sort()) {
    const source = f.split("-").slice(0, 2).join("-"), text = fs.readFileSync(path.join(dir, f), "utf8");
    if (CARD[source]) {
      const p = CARD[source](text);
      if (!p.ok) { report.push({ file: f, status: "unreadable", problems: p.problems }); continue; }
      const rec = I.cardRecord(p), m = I.mergeCard({ statements, lines: cardLines }, rec);
      if (m.status === "new") {
        const chk = CC.checkStatements(statements.concat([rec.statement])).find((s) => s.card === rec.statement.card && s.date === rec.statement.date);
        if (!chk || chk.problems.length) { report.push({ file: f, card: p.statement.card, date: p.statement.stmt, status: "bad", lines: rec.lines.length, problems: chk ? chk.problems.map((x) => `${x.kind} check, off by ${x.diff}`) : ["not a complete statement"] }); continue; }
        statements = statements.concat([rec.statement]); cardLines = cardLines.concat(rec.lines); newStatements.push(rec.statement); cardsChanged = true;
        const old = bills.find((b) => b.card === p.statement.card);
        newBills.push({ card: p.statement.card, last4: old ? old.last4 : "", statementDate: p.statement.stmt, due: p.statement.dueDate, amount: p.statement.closing, min: p.statement.minDue });
      }
      report.push({ file: f, card: p.statement.card, date: p.statement.stmt, status: m.status, lines: rec.lines.length, closing: p.statement.closing, problems: m.problems });
    } else if (["idfc-bank", "icici-bank", "federal-bank", "bom-bank", "sbi-bank"].includes(source)) {
      const parts = source === "idfc-bank" ? [["idfc", BP.idfc(text)]] : source === "federal-bank" ? [["federal", BP.federal(text)]] : source === "bom-bank" ? [["bom", BP.bom(text, null)]] : source === "sbi-bank" ? [["sbi", BP.sbi(text)]] : BP.icici(text).map((s) => [s.bank === "ICICI PPF" ? "ppf" : "sav", s]);
      for (const [key, p] of parts) {
        const i = accounts.findIndex((a) => (key === "idfc" || key === "federal" || key === "bom" || key === "sbi" ? a.id.startsWith(key) : key === "ppf" ? a.id.includes("ppf") : a.id.startsWith("icici-") && !a.id.includes("ppf")));
        if (i < 0) { report.push({ file: f, status: "no account", problems: [key] }); continue; }
        const r = I.appendBank(accounts[i], p);
        if (r.status === "new" && !B.check(r.account).ok) { report.push({ file: f, account: accounts[i].label || accounts[i].id, status: "bad", lines: p.lines.length, problems: ["the account would no longer add up"] }); continue; }
        if (r.status === "new") { accounts[i] = r.account; bankChanged = true; }
        report.push({ file: f, account: accounts[i].label || accounts[i].id, status: r.status, lines: p.lines.length, added: r.added, problems: r.problems });
      }
    } else report.push({ file: f, status: "skipped", problems: ["no parser for " + source] });
  }

  for (const r of report) console.log(`${r.status.toUpperCase().padEnd(10)} ${r.card || r.account || r.file} ${r.date || ""} lines=${r.lines ?? ""}${r.added != null ? " added=" + r.added : ""}${r.problems && r.problems.length ? " — " + r.problems.join("; ") : ""}`);
  for (const o of opened) if (!o.opened) console.log(`NOT OPENED ${R.LABEL[o.source] || o.source}`);
  const bad = report.filter((r) => R.FAILED.includes(r.status));
  if (bad.length) console.log(`${bad.length} statement(s) need a look; they were not loaded.`);
  const tell = async () => {
    if (!email) return;
    const mail = R.buildMail({ report, opened, late: CC.lateStatements(statements, Common.todayISO()), wrote: write });
    if (!mail) { console.log("Nothing to report by email."); return; }
    const d = await Common.deliverer(process.env)(mail); console.log(`Email sent: ${mail.subject} (${d.accepted})`);
  };
  if (!write) { console.log("Dry run: nothing written. Add --write to save."); await tell(); return; }
  if (!cardsChanged && !bankChanged) { console.log("Nothing new to load."); await tell(); return; }
  const out = (name, sealed) => { const f = path.join(D, name), tmp = f + ".tmp"; fs.writeFileSync(tmp, JSON.stringify(sealed), { mode: 0o600 }); fs.renameSync(tmp, f); };
  if (cardsChanged) {
    const res = await V.updateWith({ gatewayUrl: login.gatewayUrl, password: login.password, make: (b) => ({ ...b, cardStatements: CC.cleanStatements(newStatements.concat(CC.cleanStatements(b.cardStatements))), cardBills: CC.cleanBills([...CC.cleanBills(b.cardBills), ...newBills]) }),
      guard: (b, a) => Object.keys({ ...b, ...a }).every((k) => ["cardStatements", "cardBills"].includes(k) || JSON.stringify(b[k]) === JSON.stringify(a[k])) && a.cardStatements.length === CC.cleanStatements(b.cardStatements).length + newStatements.length });
    out("card-lines.enc.json", await CLL.seal(CL.cleanLines(cardLines), login.password, got.vault.salt));
    console.log(`Cards saved (vault rev ${res.rev}): ${newStatements.length} statement(s).`);
  }
  if (bankChanged) { out("bank-lines.enc.json", await BL.seal({ accounts: B.cleanAccounts(accounts), made: new Date().toISOString() }, login.password, got.vault.salt)); console.log("Bank lines saved."); }
  await tell();
}
if (require.main === module) main().catch(async (e) => {
  console.error(String(e.message || e));
  if (process.argv.includes("--email")) { try { await Common.deliverer(process.env)(Common.failureMail("statement loader", Common.todayISO(), e.message)); console.error("Sent the 'could not run' email."); } catch (e2) { console.error("The 'could not run' email failed too: " + e2.message); } }
  process.exit(1);
});
