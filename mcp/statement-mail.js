/**
 * Statement emails: which mail is which statement, and which PDF passwords to try.
 * Pure. Passwords are built in memory from the vault's birth date (and a name / mobile
 * hint passed in at run time); nothing here stores or logs a password.
 */
const RULES = [
  { source: "idfc-card",     kind: "card", from: /statement@idfcfirst\.bank\.in/i, subject: /credit card statement/i },
  { source: "icici-card",    kind: "card", from: /credit_cards@icici\.bank\.in/i, subject: /credit card statement/i },
  { source: "yes-card",      kind: "card", from: /estatement@yes\.bank\.in/i, subject: /credit card e-statement/i },
  { source: "au-card",       kind: "card", from: /estatements@aubank\.in/i, subject: /credit card statement/i },
  { source: "sbi-card",      kind: "card", from: /statements@sbicard\.com/i, subject: /monthly statement/i },
  { source: "idfc-bank",     kind: "bank", from: /statement@idfcfirst\.bank\.in/i, subject: /account statement/i },
  { source: "icici-bank",    kind: "bank", from: /estatement@icici\.bank\.in/i, subject: /bank statement/i },
  { source: "federal-bank",  kind: "bank", from: /transactions@transactions\.indmoney\.com/i, subject: /federal bank savings a\/c statement/i },
  { source: "bom-bank",      kind: "bank", from: /mahaalert@(bankofmaharashtra\.bank\.in|mahabank\.co\.in)/i, subject: /statement/i },
  { source: "sbi-bank",      kind: "bank", from: /cbssbi\.?cas@alerts\.sbi\.(bank|co)\.in/i, subject: /e-account statement/i },
  { source: "federal-bank",  kind: "bank", from: /fedmail@federal\.bank\.in/i, subject: /statement of a\/c/i },
];

/** { sender, subject } -> { source, kind } or null (offers, alerts, broker statements...). */
function classify(mail) {
  const from = String((mail && mail.sender) || ""), subject = String((mail && mail.subject) || "");
  for (const r of RULES) if (r.from.test(from) && r.subject.test(subject)) return { source: r.source, kind: r.kind };
  return null;
}

/** "1992-01-05" -> { d: "05", m: "01", y: "1992", yy: "92" } or null. */
function dobParts(dob) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dob || ""));
  return m ? { y: m[1], m: m[2], d: m[3], yy: m[1].slice(2) } : null;
}

/**
 * Passwords to try for a source, best guess first. hints: { dob, name, cardLast4, mobile (optional, older SBI format) }.
 * Banks differ: IDFC = DDMMYYYY (bank) or DDMM (card); ICICI card = first 4 letters (lowercase) + DDMM;
 * AU = first 4 letters (UPPER) + DDMM; SBI card = DDMMYYYY + last 4 digits of the card (since late 2026; before that mobile last 5 + DDMMYY). Federal (via INDmoney) = first 4 letters UPPER + DDMM; Bank of Maharashtra = first 4 letters lowercase + DDMM.
 */
function passwordCandidates(source, hints) {
  const p = dobParts(hints && hints.dob);
  if (!p) return [];
  const name4 = String((hints && hints.name) || "").replace(/[^a-z]/gi, "").slice(0, 4);
  const mob = String((hints && (hints.mobile || hints.mobile5)) || "").replace(/\D/g, ""), mob5 = mob.length >= 5 ? mob.slice(-5) : "", mob4 = mob.length >= 4 ? mob.slice(-4) : "";
  const out = [];
  const add = (v) => { if (v && !out.includes(v)) out.push(v); };
  if (source === "idfc-card") { add(p.d + p.m); add(p.d + p.m + p.y); }
  else if (source === "idfc-bank") { add(p.d + p.m + p.y); add(p.d + p.m); }
  else if (source === "icici-card" || source === "icici-bank") { if (name4) { add(name4.toLowerCase() + p.d + p.m); add(name4.toUpperCase() + p.d + p.m); } add(p.d + p.m + p.y); }
  else if (source === "yes-card") { add(p.d + p.m + p.y); }
  else if (source === "au-card") { if (name4) { add(name4.toUpperCase() + p.d + p.m); add(name4.toLowerCase() + p.d + p.m); } add(p.d + p.m); }
  else if (source === "sbi-card" || source === "sbi-bank") { const c4 = String((hints && hints.cardLast4) || "").replace(/\D/g, "").slice(-4); if (c4.length === 4) add(p.d + p.m + p.y + c4); if (mob4) add(p.d + p.m + p.y + mob4); if (mob5) add(mob5 + p.d + p.m + p.yy); add(p.d + p.m + p.y); }
  else if (source === "federal-bank") { if (name4) { add(name4.toUpperCase() + p.d + p.m); add(name4.toLowerCase() + p.d + p.m); } add(p.d + p.m + p.y); }
  else if (source === "bom-bank") { if (name4) { add(name4.toLowerCase() + p.d + p.m); add(name4.toUpperCase() + p.d + p.m); } add(p.d + p.m + p.y); }
  else { add(""); add(p.d + p.m + p.y); }
  return out;
}

/** The name a greeting or password hint carries: "Dear PRAFFUL SHANKAR ..." -> "PRAFFUL SHANKAR ...". */
function nameFromBody(text) {
  const m = /Dear\s+([A-Za-z][A-Za-z .]{2,60}?)(?:,|\n|\s{2,}|Here|We )/.exec(String(text || ""));
  return m ? m[1].trim() : "";
}

module.exports = { classify, passwordCandidates, dobParts, nameFromBody, RULES };
