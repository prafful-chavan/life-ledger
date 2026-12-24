/**
 * Raw read access to every list in the vault (plus the bank and card statement lines kept in Drive), for Claude to analyse.
 * Pure: no I/O. Read-only. A few things never leave the machine even here: AI keys, dates of birth (ages instead),
 * mobile digits and insurance nominees. Rows are returned as columns + arrays to keep large pages small.
 */
const Protection = require("../protection-core.js");

const DATE_FIELDS = ["date", "soldOn", "purchaseDate", "statementDate", "nextDue", "dueDate", "at", "fy"];
// A page of 500 expense rows is ~40k characters: under the size a client accepts from one tool reply
const MAX_LIMIT = 500, DEFAULT_LIMIT = 300, MAX_GROUPS = 600;

/** Removes what must never be sent anywhere. Returns a copy; the input is not changed. */
function redact(name, value, today) {
  if (name === "advisor" && value && typeof value === "object") { const { aiKeys, ...rest } = value; return rest; }
  if (name === "people" && value && typeof value === "object") {
    const out = {};
    for (const [k, p] of Object.entries(value)) out[k] = { age: p && p.dob ? Protection.ageOn(p.dob, today) : null };
    return out;
  }
  if (name === "insurance" && Array.isArray(value)) return value.map((p) => { const { nominee, ...rest } = p || {}; return rest; });
  if ((name === "spendingImport" || name === "fitnessImport") && value && typeof value === "object") {
    const { ids, ...rest } = value; return { ...rest, ids: Array.isArray(ids) ? ids.length : ids };
  }
  return value;
}

/** Every collection by name: the vault's own keys, plus bankLines and cardLines when those files could be read. */
function collections({ vault, bankFile, cardFile }, today) {
  const out = {};
  for (const [k, v] of Object.entries(vault || {})) out[k] = redact(k, v, today);
  if (bankFile && Array.isArray(bankFile.accounts)) {
    out.bankLines = [];
    for (const a of bankFile.accounts) for (const l of a.lines || []) out.bankLines.push({ account: a.label || a.bank || a.id, date: l.d, text: l.t, amount: l.a, balance: l.b, category: l.c || "" });
  }
  if (cardFile && Array.isArray(cardFile.lines)) out.cardLines = cardFile.lines.map((l) => ({ ...l }));
  return out;
}

const dateField = (rows) => DATE_FIELDS.find((f) => rows.some((r) => r && typeof r === "object" && r[f] != null && r[f] !== "")) || null;
const fieldsOf = (rows) => { const s = new Set(); for (const r of rows) if (r && typeof r === "object") for (const k of Object.keys(r)) s.add(k); return [...s]; };

/** One line per collection: what it is, how many rows, which fields, and the date span. */
function catalog(cols) {
  return Object.entries(cols).map(([name, v]) => {
    if (Array.isArray(v)) {
      const df = dateField(v), dates = df ? v.map((r) => String((r && r[df]) || "")).filter(Boolean).sort() : [];
      return { name, kind: "list", rows: v.length, fields: fieldsOf(v), dateField: df, from: dates[0] || null, to: dates[dates.length - 1] || null };
    }
    if (v && typeof v === "object") return { name, kind: "record", fields: Object.keys(v) };
    return { name, kind: "value", value: v };
  }).sort((a, b) => a.name.localeCompare(b.name));
}

function rowsFor(cols, name) {
  if (!Object.prototype.hasOwnProperty.call(cols, name)) throw new Error(`No collection called "${name}". Call list_data to see them all.`);
  const v = cols[name];
  return Array.isArray(v) ? v : [v];
}

const text = (v) => (v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v)).toLowerCase();

/** Filters shared by get_records and group_records. All optional. */
function filter(rows, a = {}) {
  const df = a.dateField || dateField(rows);
  let from = a.from || null, to = a.to || null;
  if (a.month) { from = a.month + "-01"; to = a.month + "-31"; }
  if ((from || to) && !df) throw new Error("This collection has no date field to filter by.");
  const where = a.where && typeof a.where === "object" ? Object.entries(a.where) : [];
  const q = a.search ? String(a.search).toLowerCase() : "";
  return rows.filter((r) => {
    if (!r || typeof r !== "object") return !q && !where.length && !from && !to;
    if (from || to) { const d = String(r[df] || "").slice(0, 10); if (!d || (from && d < from) || (to && d > to)) return false; }
    for (const [k, want] of where) if (text(r[k]) !== text(want)) return false;
    if (q && !Object.values(r).some((v) => text(v).includes(q))) return false;
    return true;
  });
}

function sortRows(rows, sort) {
  if (!sort) return rows;
  const desc = sort.startsWith("-"), key = desc ? sort.slice(1) : sort;
  return rows.slice().sort((x, y) => {
    const a = x[key], b = y[key];
    const c = typeof a === "number" && typeof b === "number" ? a - b : text(a).localeCompare(text(b));
    return desc ? -c : c;
  });
}

/** Rows of one collection, every month unless filtered, a page at a time. */
function getRecords(cols, a = {}) {
  const all = rowsFor(cols, a.collection);
  const hit = sortRows(filter(all, a), a.sort);
  const limit = Math.max(1, Math.min(MAX_LIMIT, Number(a.limit) || DEFAULT_LIMIT)), offset = Math.max(0, Number(a.offset) || 0);
  const page = hit.slice(offset, offset + limit);
  const columns = Array.isArray(a.fields) && a.fields.length ? a.fields : fieldsOf(page);
  const plain = page.length && page.every((r) => !r || typeof r !== "object");
  return {
    collection: a.collection, total: hit.length, offset, returned: page.length,
    nextOffset: offset + page.length < hit.length ? offset + page.length : null,
    columns: plain ? ["value"] : columns,
    rows: plain ? page.map((v) => [v]) : page.map((r) => columns.map((c) => (r[c] === undefined ? null : r[c]))),
  };
}

/** Counts and totals grouped by one or more fields (month = the date's YYYY-MM). Every matching row is counted. */
function groupRecords(cols, a = {}) {
  const all = rowsFor(cols, a.collection), df = a.dateField || dateField(all);
  const by = (Array.isArray(a.by) ? a.by : [a.by]).filter(Boolean);
  if (!by.length) throw new Error("Say which field(s) to group by, e.g. by: [\"category\"] or [\"month\", \"category\"].");
  const sumField = a.sum || (all.some((r) => r && typeof r.amount === "number") ? "amount" : null);
  const groups = new Map();
  for (const r of filter(all, a)) {
    if (!r || typeof r !== "object") continue;
    const key = by.map((f) => (f === "month" ? String(r[df] || "").slice(0, 7) : r[f] == null ? "" : String(r[f])));
    const id = JSON.stringify(key);
    const g = groups.get(id) || { key, count: 0, total: 0, first: null, last: null };
    g.count++;
    if (sumField) g.total += Number(r[sumField]) || 0;
    const d = df ? String(r[df] || "").slice(0, 10) : "";
    if (d) { if (!g.first || d < g.first) g.first = d; if (!g.last || d > g.last) g.last = d; }
    groups.set(id, g);
  }
  const list = [...groups.values()].map((g) => ({ ...g, total: Math.round(g.total * 100) / 100 }))
    .sort((x, y) => Math.abs(y.total) - Math.abs(x.total) || y.count - x.count);
  const limit = Math.max(1, Math.min(MAX_GROUPS, Number(a.limit) || 300));
  return { collection: a.collection, by, sum: sumField, groups: list.length, returned: Math.min(limit, list.length), columns: [...by, "count", "total", "first", "last"], rows: list.slice(0, limit).map((g) => [...g.key, g.count, g.total, g.first, g.last]) };
}

module.exports = { redact, collections, catalog, getRecords, groupRecords, filter, MAX_LIMIT, DEFAULT_LIMIT, MAX_GROUPS };
