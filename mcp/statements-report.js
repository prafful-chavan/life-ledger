/**
 * The email about statements that could not be loaded. Pure: buildMail(input) -> { subject, text, html } or null when all is well.
 *   report  one row per statement from statements-run.js { file, card|account, date, status, closing, problems }
 *   opened  one row per PDF from statements-open.js { source, id, opened }
 *   late    cards whose next statement should be here by now { card, last, expected }
 * It never holds a password or an account number, and it states only what the run itself found.
 */
const LABEL = { "idfc-card": "IDFC FIRST card", "icici-card": "ICICI card", "yes-card": "YES Bank card", "au-card": "Kiwi (AU) card", "sbi-card": "SBI card", "idfc-bank": "IDFC FIRST savings", "icici-bank": "ICICI savings", "federal-bank": "Federal Bank savings", "bom-bank": "Bank of Maharashtra savings", "sbi-bank": "SBI savings" };
const FAILED = ["unreadable", "differs", "gap", "bad", "no account", "skipped"];
const WHY = {
  unreadable: "the PDF opened, but its figures could not be read or did not add up",
  differs: "it does not agree with the copy already in the app",
  gap: "an earlier statement is missing before it",
  bad: "its figures did not add up",
  "no account": "the app has no account for it",
  skipped: "the app does not know this kind of statement",
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (iso) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String(iso || "")); return m ? `${Number(m[3])} ${MONTHS[m[2] - 1]} ${m[1]}` : ""; };
const sourceOf = (file) => String(file || "").split("-").slice(0, 2).join("-");
const nameOf = (r) => r.card || r.account || LABEL[sourceOf(r.file)] || "A statement";
const tidy = (s) => String(s || "").replace(/\d{7,}/g, "…").replace(/\s+/g, " ").trim().slice(0, 200);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

function buildMail({ report = [], opened = [], late = [], wrote = true } = {}) {
  const bad = [];
  for (const o of opened) if (!o.opened) bad.push(`${LABEL[o.source] || "A statement"}: the locked PDF could not be opened. The bank may have changed its password rule.`);
  for (const r of report) if (FAILED.includes(r.status)) {
    const detail = (r.problems || []).map(tidy).filter(Boolean).join("; ");
    bad.push(`${nameOf(r)}${day(r.date) ? `, ${day(r.date)}` : ""}: ${WHY[r.status]}${detail ? ` (${detail})` : ""}.`);
  }
  const missing = late.map((l) => `${l.card}: no statement since ${day(l.last)}; the next was expected about ${day(l.expected)}.`);
  if (!bad.length && !missing.length) return null;
  const good = wrote ? report.filter((r) => r.status === "new").map((r) => `${nameOf(r)}${day(r.date) ? `, ${day(r.date)}` : ""}${typeof r.closing === "number" ? `: ₹${r.closing.toLocaleString("en-IN")}` : ""}`) : [];
  const parts = [["Not loaded", bad], ["Expected but not found", missing], ["Loaded without a problem", good]].filter((p) => p[1].length);
  const todo = "What to do: check the amount and due date in the bank's own app and pay as usual. Then ask Claude to look at the statement loader.";
  const count = bad.length + missing.length;
  return {
    subject: `Life Ledger — ${plural(count, "statement")} not in the app`,
    text: ["LIFE LEDGER — STATEMENTS", ...parts.map(([h, list]) => `${h}:\n${list.map((x) => "- " + x).join("\n")}`), todo].join("\n\n"),
    html: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:21px;color:#1d2330;max-width:600px"><h2 style="font-size:18px">${plural(count, "statement")} not in the app</h2>${parts.map(([h, list]) => `<p style="margin:14px 0 4px"><b>${h}</b></p><ul style="margin:0;padding-left:20px">${list.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`).join("")}<p>${esc(todo)}</p></div>`,
  };
}

module.exports = { buildMail, FAILED, LABEL };
