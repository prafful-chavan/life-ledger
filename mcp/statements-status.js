#!/usr/bin/env node
/** Shows, per bank account, the last day loaded and how old that is — to know which statements to download by hand. */
const fs = require("fs"), os = require("os"), path = require("path");
const V = require("./vault-client.js"), Common = require("./cloud-common.js");
const MANUAL = { federal: "Federal Bank (INDmoney/app)", bom: "Bank of Maharashtra (app)", sbi: "SBI savings (app)" };
(async () => {
  const login = Common.login(process.env), root = path.join(os.homedir(), "Library/CloudStorage"), d = fs.readdirSync(root).find((n) => n.startsWith("GoogleDrive-"));
  const f = await V.decryptVault(JSON.parse(fs.readFileSync(path.join(root, d, "My Drive/Life-Ledger-Data/bank-lines.enc.json"), "utf8")), login.password);
  const today = new Date().toISOString().slice(0, 10);
  for (const a of f.accounts) {
    const last = a.lines.length ? a.lines[a.lines.length - 1].d : "";
    const days = last ? Math.round((Date.parse(today) - Date.parse(last)) / 864e5) : null;
    const key = Object.keys(MANUAL).find((k) => a.id.startsWith(k));
    console.log(`${(a.label || a.id).padEnd(30)} last line ${last || "none"} (${days} days ago)${key && (key === "sbi" || days == null || days > 45) ? "  <- download by hand: " + MANUAL[key] : ""}`);
  }
})().catch((e) => { console.error(String(e.message || e)); process.exit(1); });
