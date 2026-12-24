/**
 * Life Ledger — markup of the Bank accounts page (pure: data in, HTML out). All text from the data is escaped.
 *   panel(s)   — s = { status: "idle"|"loading"|"error"|"ready", error, accounts, lines, ui:{q,account,category,direction}, limit }
 *   results(s) — just the part that changes while typing
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./dashboard-charts.js"), require("./bank-core.js"));
  else root.LifeLedgerBankViews = factory(root.LifeLedgerDashboardCharts, root.LifeLedgerBank);
})(typeof self !== "undefined" ? self : this, function (Ch, B) {
  const h = Ch.esc;
  const rs = (n) => (n < 0 ? "−₹" : "₹") + Math.abs(Number(n)).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const date = (iso) => { const [y, m, d] = String(iso).split("-"); return `${Number(d)} ${MONTHS[m - 1]} ${y}`; };
  const month = (k) => { const [y, m] = String(k).split("-"); return MONTHS[m - 1] ? `${MONTHS[m - 1]} ${y}` : k; };
  const opts = (list, cur, label) => `<option value="">All</option>${list.map((x) => { const v = Array.isArray(x) ? x[0] : x, t = Array.isArray(x) ? x[1] : x; return `<option value="${h(v)}"${v === cur ? " selected" : ""}>${h(t)}</option>`; }).join("")}`;

  function accountCards(accounts) {
    return `<div class="up-card"><h4>Accounts</h4><ul class="up-list">${accounts.map((a) => {
      const ck = B.check(a);
      return `<li class="dc-row"><div class="dc-main"><b>${h(a.label)}</b><small>${ck.lines.toLocaleString("en-IN")} ${ck.lines === 1 ? "line" : "lines"}, ${ck.first ? date(ck.first) : "—"} to ${ck.last ? date(ck.last) : "—"} · ${ck.ok ? "every line adds up to the balance" : `<span class="up-warn">${ck.breaks.length} lines do not add up</span>`}</small></div><b>${a.closing == null ? "" : rs(a.closing)}</b></li>`;
    }).join("")}</ul><p class="dv-note">The balance shown is the account's last statement balance, not today's.</p></div>`;
  }

  // What each bank holds now: the balances you keep in Bank Saving, biggest first, with a total
  function balanceCard(list) {
    const rows = (Array.isArray(list) ? list : []).filter((b) => b && Number(b.value) > 0).sort((a, b) => b.value - a.value);
    if (!rows.length) return "";
    const total = rows.reduce((t, b) => t + Number(b.value), 0);
    return `<div class="up-card"><h4>Balance in each bank</h4><ul class="up-list">${rows.map((b) => `<li class="dc-row"><div class="dc-main"><b>${h(b.bank)}</b><small>${h(b.owner === "Wife" ? "Archana" : b.owner === "Me" ? "Prafful" : b.owner)}</small></div><b>${rs(b.value)}</b></li>`).join("")}<li class="dc-row"><div class="dc-main"><b>Total</b></div><b>${rs(total)}</b></li></ul><p class="dv-note">The balances you keep in Bank Saving, as of when you last updated them.</p></div>`;
  }

  function results(s) {
    const found = B.search(s.lines, s.ui), limit = s.limit || 50;
    const inn = found.filter((l) => l.a > 0).reduce((a, l) => a + l.a, 0), out = found.filter((l) => l.a < 0).reduce((a, l) => a - l.a, 0);
    const label = new Map(s.accounts.map((a) => [a.id, a.label]));
    const top = (by, n, name) => { const r = B.rollup(found, by).slice(0, n); return r.length ? `<div class="up-card"><h4>${name}</h4><ul class="up-list">${r.map((e) => `<li class="dc-row"><div class="dc-main"><b>${h(by === "month" ? month(e.key) : e.key)}</b><small>in ${rs(e.in)} · out ${rs(e.out)} · ${e.count} ${e.count === 1 ? "line" : "lines"}</small></div></li>`).join("")}</ul></div>` : ""; };
    const rows = found.slice(0, limit).map((l) => `<li class="dc-row"><div class="dc-main"><b>${h(l.t || "(no details)")}</b><small>${date(l.d)} · ${h(label.get(l.acct) || "")} · ${h(l.c)}</small></div><b class="${l.a > 0 ? "pos" : ""}">${l.a > 0 ? "+" : ""}${rs(l.a)}</b></li>`).join("");
    return `<p class="dc-head"><strong>${found.length.toLocaleString("en-IN")}</strong> ${found.length === 1 ? "line" : "lines"} · money in ${rs(inn)} · money out ${rs(out)}</p>`
      + top("category", 10, "By category") + top("month", 12, "By month")
      + `<div class="up-card"><h4>Lines</h4>${rows ? `<ul class="up-list">${rows}</ul>` : `<p class="dv-note">Nothing matches.</p>`}${found.length > limit ? `<p class="dv-note">Showing the latest ${limit} of ${found.length.toLocaleString("en-IN")}. Narrow the search to see the rest.</p>` : ""}</div>`;
  }

  function panel(s) {
    if (s.status === "ready") {
      const ui = s.ui || {}, cats = [...new Set(s.lines.map((l) => l.c))].sort();
      return `<div class="dc-panel cc-panel">` + balanceCard(s.balances) + accountCards(s.accounts)
        + `<div class="up-card"><h4>Search every line</h4><p class="dv-note">Read from your encrypted file in Drive. The lines stay in this page only and are not saved into the app. Categories come from keywords in the bank's own text; anything unclear stays "Other".</p>`
        + `<div class="cl-filters"><input id="bkQ" type="search" placeholder="Search a name or words" value="${h(ui.q || "")}" autocomplete="off"><label>Account <select id="bkAcct">${opts(s.accounts.map((a) => [a.id, a.label]), ui.account)}</select></label><label>Category <select id="bkCat">${opts(cats, ui.category)}</select></label><label>Direction <select id="bkDir">${opts([["in", "Money in"], ["out", "Money out"]], ui.direction)}</select></label></div>`
        + `<div id="bkResults" class="dc-panel cc-panel">${results(s)}</div></div></div>`;
    }
    const msg = s.status === "loading" ? "Opening the file from Drive… If a Google window appears, sign in to Google Drive there." : s.status === "error" ? `<span class="up-warn">${h(s.error || "Could not open the bank accounts.")}</span>` : "Every line of your bank statements, checked so that each balance adds up. The file is encrypted and kept in your Google Drive.";
    return `<div class="dc-panel cc-panel">${balanceCard(s.balances)}<div class="up-card"><h4>Bank statements</h4><p class="dv-note">${msg}</p>${s.status === "loading" ? "" : `<button type="button" class="ghost-button up-btn" data-act="bk-open">${s.status === "error" ? "Try again" : "Show my statements"}</button>`}</div></div>`;
  }
  return { panel, results };
});
