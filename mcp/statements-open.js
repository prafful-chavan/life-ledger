/**
 * Opens statement PDFs downloaded from Gmail and writes their text to a folder.
 *   node mcp/statements-open.js MANIFEST.json OUTDIR [--mobile DIGITS]
 * MANIFEST: [{ source, file, messageId?, name? }]  (name = greeting name from the email body)
 * Passwords are built in memory from the vault birth date; never printed or written.
 */
const fs = require("fs"), path = require("path"), { spawnSync } = require("child_process");
const V = require("./vault-client.js"), C = require("./cloud-common.js"), M = require("./statement-mail.js");

const PDFTOTEXT = process.env.PDFTOTEXT || "/opt/homebrew/bin/pdftotext";

function openPdf(file, candidates) {
  for (const pw of candidates.concat([""])) {
    const args = pw ? ["-upw", pw, "-layout", file, "-"] : ["-layout", file, "-"];
    const x = spawnSync(PDFTOTEXT, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    if (x.status === 0 && x.stdout.trim().length > 50) return x.stdout;
  }
  return null;
}

async function main() {
  const [manifestPath, outDir] = process.argv.slice(2);
  if (!manifestPath || !outDir) { console.error("usage: statements-open.js MANIFEST.json OUTDIR [--mobile DIGITS]"); process.exit(2); }
  const mi = process.argv.indexOf("--mobile");
  const given = mi > 0 ? process.argv[mi + 1] : process.env.LL_MOBILE || "";
  const l = C.login(process.env);
  const r = await V.fetchState({ gatewayUrl: l.gatewayUrl, password: l.password });
  const dob = r.data.people && r.data.people.me && r.data.people.me.dob;
  const mobile = given || (r.data.people && r.data.people.me && r.data.people.me.mobileLast5) || "";   // SBI savings needs it
  const last4Of = (src) => { const b = (r.data.cardBills || []).filter((x) => x.last4 && (src === "sbi-card" ? /^SBI/i.test(x.card) : false)).pop(); return b ? b.last4 : ""; };
  fs.mkdirSync(outDir, { recursive: true });
  const rows = JSON.parse(fs.readFileSync(manifestPath, "utf8")), report = [];
  for (const it of rows) {
    const cands = M.passwordCandidates(it.source, { dob, name: it.name, mobile, cardLast4: last4Of(it.source) });
    const text = openPdf(it.file, cands);
    const base = (it.source + "-" + (it.messageId || path.basename(it.file, ".pdf"))).replace(/[^\w.-]/g, "_");
    if (text) fs.writeFileSync(path.join(outDir, base + ".txt"), text);
    report.push({ source: it.source, id: it.messageId || "", opened: !!text, chars: text ? text.length : 0 });
  }
  fs.writeFileSync(path.join(outDir, "_opened.json"), JSON.stringify(report));   // statements-run.js reports the ones that stayed shut
  console.log(JSON.stringify(report, null, 1));
}
if (require.main === module) main().catch((e) => { console.error(String(e.message || e)); process.exit(1); });
module.exports = { openPdf };
