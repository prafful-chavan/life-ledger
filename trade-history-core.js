/**
 * Life Ledger — the list of every trade, and which holdings the trade files do not explain (pure: no DOM, no network, no clock).
 *   list(trades, { owner, broker, q })  → { rows (newest first), count, bought, sold, from, to }
 *   gaps(trades, holdings, replayed?)   → [{ owner, demat, symbol, held, explained, diff, lastTrade }]
 *     diff > 0: more is held than the files show being bought (a newer trade file is needed)
 *     diff < 0: the files show more than is held (a sale is missing from the holdings, or a file is)
 *     `replayed` (Map from broker-trades-core replay) is used for Indian shares, so splits and bonus issues count; without it the
 *     trades are simply added up (US fractional shares). lastTrade is that account's newest trade: what the next file must start after.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LifeLedgerTradeHistory = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const num = (v) => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
  const SMALL = 0.001;
  const sym = (v) => String(v || "").toUpperCase().replace(/\s*-EQ$/, "").trim();
  const keyOf = (owner, demat, symbol) => `${owner || "Me"}|${demat || ""}|${sym(symbol)}`;

  function list(trades, f) {
    const want = f || {}, q = String(want.q || "").trim().toUpperCase();
    const rows = (Array.isArray(trades) ? trades : []).filter((t) => t && t.date
      && (!want.owner || want.owner === "Both" || (t.owner || "Me") === want.owner)
      && (!want.broker || want.broker === "All" || (t.demat || t.broker) === want.broker)
      && (!q || sym(t.symbol).includes(q) || String(t.date).includes(q) || String(t.side || "").toUpperCase() === q))
      .map((t) => ({ ...t, amount: num(t.qty) * num(t.price) }))
      .sort((a, b) => String(b.time || b.date).localeCompare(String(a.time || a.date)));
    const total = (side) => rows.filter((r) => r.side === side).reduce((a, r) => a + r.amount, 0);
    return { rows, count: rows.length, bought: total("buy"), sold: total("sell"), from: rows.length ? rows[rows.length - 1].date : null, to: rows.length ? rows[0].date : null };
  }

  function gaps(trades, holdings, replayed) {
    const held = new Map(), made = new Map(), last = new Map();
    for (const h of Array.isArray(holdings) ? holdings : []) {
      if (!h || !(num(h.quantity) > 0)) continue;
      const k = keyOf(h.owner, h.demat, h.symbol || h.company);
      held.set(k, (held.get(k) || 0) + num(h.quantity));
    }
    for (const t of Array.isArray(trades) ? trades : []) {
      const acct = `${t.owner || "Me"}|${t.demat || ""}`;
      if (!last.has(acct) || t.date > last.get(acct)) last.set(acct, t.date);
      if (!replayed) made.set(keyOf(t.owner, t.demat, t.symbol), (made.get(keyOf(t.owner, t.demat, t.symbol)) || 0) + (t.side === "sell" ? -1 : 1) * num(t.qty));
    }
    if (replayed) for (const [k, p] of replayed) made.set(k, num(p.qty));
    const out = [];
    for (const k of new Set([...held.keys(), ...made.keys()])) {
      const diff = (held.get(k) || 0) - (made.get(k) || 0);
      if (Math.abs(diff) < SMALL) continue;
      const [owner, demat, symbol] = k.split("|");
      out.push({ owner, demat, symbol, held: held.get(k) || 0, explained: made.get(k) || 0, diff, lastTrade: last.get(`${owner}|${demat}`) || null });
    }
    return out.sort((a, b) => a.owner.localeCompare(b.owner) || a.demat.localeCompare(b.demat) || a.symbol.localeCompare(b.symbol));
  }

  /** One sentence per account: which file is needed, for what. names = { Me, Wife }. */
  function reminders(list_, names, dateText) {
    const by = new Map();
    for (const g of list_ || []) { const k = `${g.owner}|${g.demat}`; (by.get(k) || by.set(k, []).get(k)).push(g); }
    return [...by.values()].map((g) => {
      const { owner, demat, lastTrade } = g[0], who = (names && names[owner]) || owner;
      const parts = g.map((x) => `${x.symbol} ${Math.round(Math.abs(x.diff) * 10000) / 10000} ${x.diff > 0 ? "more held than bought in the files" : "more in the files than held"}`);
      return `${who}, ${demat || "unknown broker"}: add the trade file${lastTrade ? ` (newest trade kept is ${dateText ? dateText(lastTrade) : lastTrade})` : ""}. ${parts.join("; ")}.`;
    });
  }

  return { list, gaps, reminders };
});
