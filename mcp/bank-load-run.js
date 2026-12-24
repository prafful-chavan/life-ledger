#!/usr/bin/env node
/**
 * Writes the bank accounts file to Google Drive (through the synced Mac folder), encrypted with the vault's own key.
 *   node mcp/bank-load-run.js --idfc DIR --idfc-yearly FILE --idfc-april FILE.xlsx --icici DIR --icici-history FILE
 *                             --sbi FILE.json --federal FILE --bom FILE [--bom FILE ...] [--write]
 * DIR holds one text file per monthly statement (pdftotext -layout). Without --write it only proves the accounts and says what it would write.
 */
const fs = require("fs"), os = require("os"), path = require("path");
const L = require("./bank-load.js"), V = require("./vault-client.js"), Common = require("./cloud-common.js"), X = require("./xlsx-read.js");
const FOLDER = "Life-Ledger-Data", NAME = "bank-lines.enc.json";
const argv = process.argv.slice(2);
const get = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const all = (k) => argv.flatMap((a, i) => (a === k ? [argv[i + 1]] : []));
const dirTexts = (d) => (d ? fs.readdirSync(d).filter((f) => f.endsWith(".txt")).map((f) => ({ name: f, text: fs.readFileSync(path.join(d, f), "utf8") })) : []);
(async () => {
  const write = argv.includes("--write");
  const src = {
    idfc: { monthly: dirTexts(get("--idfc")), yearly: get("--idfc-yearly") && fs.readFileSync(get("--idfc-yearly"), "utf8"), april: get("--idfc-april") && X.readSheet(fs.readFileSync(get("--idfc-april")), "Account Statement") },
    icici: { monthly: dirTexts(get("--icici")).filter((f) => /^[A-Z][a-z]{2}-\d{4}_/.test(f.name)), history: get("--icici-history") && fs.readFileSync(get("--icici-history"), "utf8") },
    sbi: get("--sbi") && JSON.parse(fs.readFileSync(get("--sbi"), "utf8")),
    federal: get("--federal") && fs.readFileSync(get("--federal"), "utf8"),
    bom: all("--bom").map((f) => fs.readFileSync(f, "utf8")),
  };
  const built = L.assemble(src);
  let bad = 0;
  for (const r of built.report) { bad += r.ok ? 0 : 1; console.log(`${r.ok ? "OK  " : "FAIL"} ${r.label}: ${r.lines} lines, ${r.first} to ${r.last}, closing ${r.closing}${r.breaks ? `, ${r.breaks} problems` : ""}`); for (const n of r.notes.slice(0, 3)) console.log("      " + n); }
  if (bad) { console.error("Stopped: an account does not add up."); process.exit(2); }
  if (!write) { console.log("Dry run: nothing written. Add --write to save."); return; }
  const login = Common.login(process.env);
  const got = await V.fetchState({ gatewayUrl: login.gatewayUrl, password: login.password });
  const sealed = await L.seal(built, login.password, got.vault.salt);
  const drive = fs.readdirSync(path.join(os.homedir(), "Library/CloudStorage")).find((n) => n.startsWith("GoogleDrive-"));
  if (!drive) { console.error("Stopped: Google Drive for desktop is not set up on this Mac."); process.exit(2); }
  const dir = path.join(os.homedir(), "Library/CloudStorage", drive, "My Drive", FOLDER);
  fs.mkdirSync(dir, { recursive: true });
  const out = path.join(dir, NAME), tmp = out + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(sealed), { mode: 0o600 }); fs.renameSync(tmp, out);
  console.log(`Written, encrypted: ${out} (${Math.round(fs.statSync(out).size / 1024)} KB, ${sealed.count} lines).`);
})().catch((e) => { console.error(e.message); process.exit(1); });
