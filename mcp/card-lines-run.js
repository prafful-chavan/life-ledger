#!/usr/bin/env node
/**
 * Writes the card line items file to Google Drive (through the synced Mac folder), encrypted with the vault's own key.
 *   node mcp/card-lines-run.js WORKBOOK.xlsx [--write]
 * Without --write it only reads the workbook and says what it would write. Nothing readable is ever written to disk.
 */
const fs = require("fs"), os = require("os"), path = require("path");
const L = require("./card-lines-load.js"), V = require("./vault-client.js"), Common = require("./cloud-common.js");
const FOLDER = "Life-Ledger-Data", NAME = "card-lines.enc.json";
(async () => {
  const argv = process.argv.slice(2), file = argv.find((a) => !a.startsWith("--")), write = argv.includes("--write");
  if (!file) { console.error("Give the workbook file."); process.exit(1); }
  const { lines, dropped } = L.readWorkbook(fs.readFileSync(file));
  const d = L.describe(lines);
  console.log(`Lines: ${d.count} (${dropped} unreadable rows left out)`);
  for (const [c, v] of Object.entries(d.cards)) console.log(`  ${c}: ${v.count} lines, ${v.first} to ${v.last}`);
  if (!lines.length) { console.error("Stopped: no lines could be read."); process.exit(2); }
  if (!write) { console.log("Dry run: nothing written. Add --write to save."); return; }
  const login = Common.login(process.env);
  const got = await V.fetchState({ gatewayUrl: login.gatewayUrl, password: login.password });
  const sealed = await L.seal(lines, login.password, got.vault.salt);
  const drive = fs.readdirSync(path.join(os.homedir(), "Library/CloudStorage")).find((n) => n.startsWith("GoogleDrive-"));
  if (!drive) { console.error("Stopped: Google Drive for desktop is not set up on this Mac."); process.exit(2); }
  const dir = path.join(os.homedir(), "Library/CloudStorage", drive, "My Drive", FOLDER);
  fs.mkdirSync(dir, { recursive: true });
  const out = path.join(dir, NAME), tmp = out + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(sealed), { mode: 0o600 }); fs.renameSync(tmp, out);
  console.log(`Written, encrypted: ${out} (${Math.round(fs.statSync(out).size / 1024)} KB). Drive uploads it by itself.`);
})().catch((e) => { console.error(e.message); process.exit(1); });
