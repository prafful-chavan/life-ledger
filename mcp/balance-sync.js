/**
 * Life Ledger — daily balance sync from INDmoney, pure.
 *
 * ref = { fetchedAt, members: { Me|Wife: { savings_account, digital_assets, bond, silver } } } (current values, as INDmoney
 * reports them; written by the nightly task from get_family_portfolio). plan() says which app records to change, which
 * to leave alone and why. Only these record fields are ever touched, and only `value` and `date` on them:
 *   banksaving <- savings_account, crypto <- digital_assets, bonds <- bond, silver <- silver
 * Not synced on purpose: gold (the app prices it itself), PPF/EPF/FD/others (INDmoney only repeats what was typed in).
 */
const MAP = { banksaving: "savings_account", crypto: "digital_assets", bonds: "bond", silver: "silver" };
const FIELDS = Object.keys(MAP);
const OWNERS = ["Me", "Wife"];
const NAME = { Me: "Prafful", Wife: "Archana" };
const MAX_FALL = 0.4; // a FALL bigger than this is shown for the household to confirm, not applied (a linked account can drop off); rises are applied
const BIG_MOVE = 10000;   // rupees: a smaller rise is never held back while a fall is waiting
const MAIL_DAYS = 1;      // a balance taken from the bank's own message is kept for that day and the next; INDmoney catches up within hours
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const validISO = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || "")) && !Number.isNaN(Date.parse(s));
const num = (v) => (v === null || v === undefined || v === "" ? NaN : Number(v));

/** One key per bank, however it is written: "State Bank Of India" and an "SBI savings account" note are the same bank. */
function bankKey(name) {
  const t = String(name || "").toLowerCase().replace(/\bsavings\b.*$/, "").replace(/\(.*$/, "").trim();
  if (/\bsbi\b|state bank/.test(t)) return "sbi";
  if (/maharashtra/.test(t)) return "maharashtra";
  if (/bank of india/.test(t)) return "boi";
  return t.replace(/\b(bank|ltd|limited)\b/g, "").replace(/[^a-z0-9]/g, "");
}

/**
 * Records the household keeps itself. The note says so: "... not listed in INDmoney" (always), or "... per bank message
 * 27 Dec 2026" (for MAIL_DAYS days, while INDmoney is still behind the bank). They are left alone without a warning.
 */
function keptByHand(row, today) {
  const note = String((row && row.note) || "");
  if (/not listed in INDmoney/i.test(note)) return "not listed in INDmoney";
  const m = /per bank message (\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4})/i.exec(note), mon = m ? MONTHS.indexOf(m[2].toLowerCase()) : -1;
  if (mon < 0) return "";
  const age = (Date.parse(today) - Date.UTC(Number(m[3]), mon, Number(m[1]))) / 864e5;
  return age >= 0 && age <= MAIL_DAYS ? "the bank's own message is newer" : "";
}

/**
 * Money moved between the household's own accounts shows as a fall in one and a rise in another. Taking only the rise would
 * count it twice, so both sides are taken together when they agree, and otherwise the big rises wait with the fall.
 */
function settleTransfers(changes, skipped) {
  const isBank = (x) => x.field === "banksaving";
  const falls = skipped.filter((x) => isBank(x) && x.reason === "big-fall" && x.from - x.to >= BIG_MOVE);
  const rises = changes.filter((x) => isBank(x) && x.to - x.from >= BIG_MOVE);
  if (!falls.length || !rises.length) return { changes, skipped };
  const down = falls.reduce((t, x) => t + x.from - x.to, 0), up = rises.reduce((t, x) => t + x.to - x.from, 0);
  if (Math.abs(down - up) <= Math.max(1000, down * 0.02)) {
    return { changes: changes.concat(falls.map((x) => ({ field: x.field, owner: x.owner, id: x.id, from: Math.round(x.from), to: x.to, date: x.date }))), skipped: skipped.filter((x) => !falls.includes(x)) };
  }
  return {
    changes: changes.filter((x) => !rises.includes(x)),
    skipped: skipped.concat(rises.map((x) => ({ field: x.field, owner: x.owner, reason: "rise-waits", from: x.from, to: x.to, text: `${NAME[x.owner]} ${x.field}: ₹${x.from} to ₹${x.to} waits, because another account fell at the same time and the money must not be counted twice` }))),
  };
}

/** Why a new value must not replace the old one, or the change to make. */
function judge({ field, owner, row, raw, who, today, maxFall }) {
  const from = num(row.value), to = num(raw);
  if (!Number.isFinite(to) || to < 0) return { skip: { field, owner, reason: "no-value", text: `${who}: INDmoney gave no usable value` } };
  if (to === 0 && from > 0) return { skip: { field, owner, reason: "zero", from, text: `${who}: INDmoney shows 0 but the app has ₹${Math.round(from)}; left alone (a linked account may have dropped off)` } };
  const next = Math.round(to);
  if (Number.isFinite(from) && Math.round(from) === next) return { same: { field, owner, id: row.id, value: next } };
  // money leaves a savings account every day: a fall is only questioned when it is big in rupees too
  const everyday = field === "banksaving" && from - next < BIG_MOVE;
  if (Number.isFinite(from) && from > 0 && !everyday && (from - next) / from > maxFall) return { skip: { field, owner, id: row.id, date: today, reason: "big-fall", from, to: next, text: `${who}: ₹${Math.round(from)} to ₹${next} is a fall of more than ${Math.round(maxFall * 100)}%; not applied, please confirm` } };
  return { change: { field, owner, id: row.id, from: Math.round(from) || 0, to: next, date: today } };
}

function plan(data, ref, { today, maxFall = MAX_FALL } = {}) {
  const changes = [], skipped = [], same = [], problems = [], byHand = [];
  if (!validISO(today)) throw new Error("today must be YYYY-MM-DD");
  if (!ref || !ref.members || typeof ref.members !== "object") { problems.push("The INDmoney copy is missing"); return { changes, skipped, same, problems, byHand, status: "bad-reference" }; }
  if (ref.fetchedAt !== today) { problems.push(`The INDmoney copy is from ${ref.fetchedAt || "an unknown day"}, not today`); return { changes, skipped, same, problems, byHand, status: "bad-reference" }; }
  for (const field of FIELDS) {
    for (const owner of OWNERS) {
      const rows = ((data && data[field]) || []).filter((r) => r && r.owner === owner);
      const m = ref.members[owner];
      const raw = m ? m[MAP[field]] : undefined;
      const to = num(raw);
      const who = `${NAME[owner]} ${field}`;
      const take = (r) => { if (r.skip) skipped.push(r.skip); else if (r.same) same.push(r.same); else changes.push(r.change); };
      const accounts = field === "banksaving" && m && Array.isArray(m.savings_accounts) ? m.savings_accounts : null;
      if (accounts && rows.length) { // bank by bank: a record and an account are paired only when each bank appears once on both sides
        for (const row of rows) {
          const key = bankKey(row.note), found = accounts.filter((x) => bankKey(x.bank) === key);
          const label = `${who} ${String(row.note || "").replace(/ savings account.*$/i, "") || "record"}`;
          const why = keptByHand(row, today);
          if (why) byHand.push({ field, owner, id: row.id, date: row.date, text: `${label}: ${why}` });
          else if (!key || found.length !== 1 || rows.filter((r) => bankKey(r.note) === key).length !== 1) skipped.push({ field, owner, reason: "no-match", text: `${label}: no single matching account in INDmoney` });
          else take(judge({ field, owner, row, raw: found[0].value, who: label, today, maxFall }));
        }
        for (const x of accounts) if (num(x.value) > 0 && !rows.some((r) => bankKey(r.note) === bankKey(x.bank))) skipped.push({ field, owner, reason: "no-record", to: num(x.value), text: `${who}: INDmoney has ${x.bank} with ₹${Math.round(num(x.value))} but the app has no record for it` });
        continue;
      }
      if (!rows.length) { if (Number.isFinite(to) && to > 0) skipped.push({ field, owner, reason: "no-record", to, text: `${who}: INDmoney has ₹${Math.round(to)} but the app has no record to update` }); continue; }
      if (rows.length > 1) { skipped.push({ field, owner, reason: "many-records", text: `${who}: ${rows.length} records, cannot tell which one INDmoney means` }); continue; }
      take(judge({ field, owner, row: rows[0], raw, who, today, maxFall }));
    }
  }
  return { ...settleTransfers(changes, skipped), same, problems, byHand, status: "ok" };
}

/** Returns a copy of data with only value and date changed on the planned records. */
function apply(data, changes) {
  const out = { ...data };
  for (const c of changes) {
    if (!FIELDS.includes(c.field)) throw new Error(`Not allowed: ${c.field}`);
    out[c.field] = (out[c.field] || []).map((r) => (r.id === c.id ? { ...r, value: c.to, date: c.date } : r));
  }
  return out;
}

/** True only when after differs from before by value/date on records of the synced fields, nothing else. */
function onlyValuesChanged(before, after) {
  const keys = new Set([...Object.keys(before || {}), ...Object.keys(after || {})]);
  for (const k of keys) {
    if (JSON.stringify(before[k]) === JSON.stringify(after[k])) continue;
    if (k === "balanceSync") { if (!after[k] || typeof after[k] !== "object" || Array.isArray(after[k])) return false; continue; }
    if (!FIELDS.includes(k)) return false;
    const a = before[k] || [], b = after[k] || [];
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i].id !== b[i].id) return false;
      const x = { ...a[i], value: 0, date: "" }, y = { ...b[i], value: 0, date: "" };
      if (JSON.stringify(x) !== JSON.stringify(y)) return false;
    }
  }
  return true;
}

const LABEL = { banksaving: "Bank savings", crypto: "Crypto", bonds: "Gold bond (SGB)", silver: "Silver" };

/**
 * What the morning email, the health watch and the app show about a run: saved with the values in the same push as the
 * vault field `balanceSync`. status: ok (nothing held back), held (something needs the household to confirm), failed.
 */
function report(p, today) {
  const failed = p.status !== "ok";
  return {
    checkedOn: today, source: "INDmoney",
    status: failed ? "failed" : p.skipped.length ? "held" : "ok",
    updated: p.changes.map((c) => ({ owner: c.owner, field: c.field, label: LABEL[c.field], from: c.from, to: c.to })),
    same: p.same.length,
    held: p.skipped.map((x) => ({ owner: x.owner, field: x.field, label: LABEL[x.field], reason: x.reason, text: x.text })),
    problems: p.problems.slice(0, 3),
    byHand: (p.byHand || []).map((x) => ({ owner: x.owner, field: x.field, label: LABEL[x.field], date: x.date || "", text: x.text })),
  };
}

function summary(p) {
  const bits = [];
  if (p.status === "bad-reference") return `not saved: ${p.problems.join("; ")}`;
  bits.push(`${p.changes.length} updated, ${p.same.length} already right, ${p.skipped.length} left alone`);
  return bits.join(", ");
}

module.exports = { keptByHand, MAP, FIELDS, MAX_FALL, LABEL, bankKey, plan, apply, onlyValuesChanged, report, summary };
