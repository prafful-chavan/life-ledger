#!/usr/bin/env node
/**
 * Loads the credit card workbook into the vault (see cards-load.js).
 *   node mcp/cards-load-run.js WORKBOOK.xlsx [--write] [--allow-removal]
 * Without --write it only shows what would happen. --file-only checks the workbook without opening the vault.
 */
const fs = require("fs");
const L = require("./cards-load.js"), C = require("../cards-core.js"), V = require("./vault-client.js"), Common = require("./cloud-common.js");
(async () => {
  const argv = process.argv.slice(2), file = argv.find((a) => !a.startsWith("--"));
  const write = argv.includes("--write"), opts = { allowRemoval: argv.includes("--allow-removal") };
  if (!file) { console.error("Give the workbook file."); process.exit(1); }
  const parsed = L.readWorkbook(fs.readFileSync(file));
  const fileOnly = argv.includes("--file-only");
  const login = fileOnly ? null : Common.login(process.env);
  const data = fileOnly ? {} : (await V.fetchState({ gatewayUrl: login.gatewayUrl, password: login.password })).data;
  const out = L.build(data, parsed, opts);
  if (!out.ok) { console.error("Stopped: " + out.error); process.exit(2); }
  const r = out.report;
  console.log(`Statements: ${r.statements} (${r.added} new, ${r.removed} removed, ${r.duplicates} duplicates, ${r.skipped} unreadable rows)`);
  console.log(`Bills: ${r.bills}. Known missing statements: ${r.gaps}. Statements to review: ${r.flagged}. Size: about ${Math.round(r.bytes / 1024)} KB.`);
  for (const s of C.checkStatements(out.after.cardStatements).filter((x) => x.problems.length)) console.log(`  review ${s.card} ${s.date}: ${s.problems.map((p) => p.kind + " " + p.diff).join(", ")}`);
  if (!L.guard(data, out.after)) { console.error("Stopped: the change is more than was allowed."); process.exit(2); }
  if (!write || fileOnly) { console.log("Dry run: nothing written. Add --write to save."); return; }
  const res = await V.updateWith({ gatewayUrl: login.gatewayUrl, password: login.password, make: (b) => { const o = L.build(b, parsed, opts); if (!o.ok) throw new Error(o.error); return o.after; }, guard: L.guard });
  console.log(`Saved to the vault (rev ${res.rev}).`);
})().catch((e) => { console.error(e.message); process.exit(1); });
