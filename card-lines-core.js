/**
 * Life Ledger — credit card line items (pure: no DOM, no network).
 * The lines live in one encrypted file in Google Drive, not in the vault, and are held in memory only while the page is open.
 *   cleanLines(rows)            — records as kept: card, statement, date, text, merchant, kind, category, signed amount
 *   merchantOf(text)            — the shop's name with reference numbers and UPI/POS prefixes taken off
 *   search(lines, filter)       — q (text), card, category, kind, from, to (YYYY-MM-DD) — all optional, all must match
 *   rollup(lines, by)           — by "category" | "merchant" | "month" | "card": count and spend (purchases less refunds), biggest first
 * Amounts are signed as on the statement: a debit is positive, a credit (payment, refund, cashback) negative.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LifeLedgerCardLines = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const str = (v, max) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").replace(/\d{7,}/g, "…").replace(/\s+/g, " ").trim().slice(0, max || 120);
  const money = (v) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v * 100) / 100 : null);
  const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v)) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
  const SPEND = new Set(["Purchase", "Refund/Reversal"]);

  function merchantOf(text) {
    let t = str(text, 160).replace(/\s*-?\s*Ref No:.*$/i, "").replace(/\s+(Convert\b.*|Payments & .*|PURCHASES.*)$/i, "").replace(/^UPI\w*\/(DR\/)?…\//i, "").replace(/,\s*[A-Za-z ]+$/, "").replace(/^(UPI|POS|ECOM|IPS|BBPS)[\/ *-]+/i, "").replace(/^(RAZ|PAYU|PYU|CCA|BIL)\*/i, "");
    t = t.replace(/\s+(IN|IND|INDIA)$/i, "").trim();
    return t.slice(0, 48);
  }

  function cleanLines(rows) {
    const out = [];
    for (const r of Array.isArray(rows) ? rows : []) {
      if (!r) continue;
      const card = str(r.card, 60), amount = money(r.amount);
      if (!card || !isDate(r.date) || !isDate(r.stmt) || amount == null) continue;
      const text = str(r.text, 160);
      out.push({ card, stmt: r.stmt, date: r.date, text, merchant: str(r.merchant, 48) || merchantOf(text), kind: str(r.kind, 40) || "Other", category: str(r.category, 60) || "Other", amount });
    }
    return out.sort((a, b) => b.date.localeCompare(a.date) || a.card.localeCompare(b.card));
  }

  function search(lines, f) {
    const q = str(f && f.q, 80).toLowerCase(), o = f || {};
    return (Array.isArray(lines) ? lines : []).filter((l) =>
      (!q || l.text.toLowerCase().includes(q) || l.merchant.toLowerCase().includes(q)) &&
      (!o.card || l.card === o.card) && (!o.category || l.category === o.category) && (!o.kind || l.kind === o.kind) &&
      (!o.from || l.date >= o.from) && (!o.to || l.date <= o.to));
  }

  /** Spend only: purchases add, refunds take off. Payments, fees and cashback are other things and are not "spend". */
  function rollup(lines, by) {
    const key = { category: (l) => l.category, merchant: (l) => l.merchant, month: (l) => l.date.slice(0, 7), card: (l) => l.card }[by];
    if (!key) return [];
    const m = new Map();
    for (const l of Array.isArray(lines) ? lines : []) {
      if (!SPEND.has(l.kind)) continue;
      const k = key(l), e = m.get(k) || { key: k, count: 0, spend: 0 };
      e.count++; e.spend += l.amount; m.set(k, e);
    }
    return [...m.values()].map((e) => ({ ...e, spend: Math.round(e.spend * 100) / 100 })).sort((a, b) => b.spend - a.spend || a.key.localeCompare(b.key));
  }

  return { cleanLines, merchantOf, search, rollup, SPEND };
});
