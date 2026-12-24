/**
 * Life Ledger — markup of the card line items section (pure: data in, HTML out). All text from the data is escaped.
 *   panel(s)   — s = { status: "idle"|"loading"|"error"|"ready", error, lines, ui:{q,card,category}, limit }
 *   results(s) — just the part that changes while typing: totals, rollups and the matching lines
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./dashboard-charts.js"), require("./card-lines-core.js"));
  else root.LifeLedgerCardLinesViews = factory(root.LifeLedgerDashboardCharts, root.LifeLedgerCardLines);
})(typeof self !== "undefined" ? self : this, function (Ch, CL) {
  const h = Ch.esc;
  const rs = (n) => (n < 0 ? "−₹" : "₹") + Math.abs(Number(n)).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const date = (iso) => { const [y, m, d] = String(iso).split("-"); return `${Number(d)} ${MONTHS[m - 1]} ${y}`; };
  const month = (k) => { const [y, m] = String(k).split("-"); return MONTHS[m - 1] ? `${MONTHS[m - 1]} ${y}` : k; };
  const opts = (list, cur) => `<option value="">All</option>${list.map((x) => `<option value="${h(x)}"${x === cur ? " selected" : ""}>${h(x)}</option>`).join("")}`;
  const uniq = (lines, k) => [...new Set(lines.map((l) => l[k]))].sort();

  function results(s) {
    const found = CL.search(s.lines, s.ui), limit = s.limit || 50;
    const debit = found.filter((l) => l.amount > 0).reduce((a, l) => a + l.amount, 0), credit = found.filter((l) => l.amount < 0).reduce((a, l) => a + l.amount, 0);
    const top = (by, n, label) => { const r = CL.rollup(found, by).slice(0, n); return r.length ? `<div class="up-card"><h4>${label}</h4><ul class="up-list">${r.map((e) => `<li class="dc-row"><div class="dc-main"><b>${h(by === "month" ? month(e.key) : e.key)}</b><small>${rs(e.spend)} · ${e.count} ${e.count === 1 ? "line" : "lines"}</small></div></li>`).join("")}</ul></div>` : ""; };
    const rows = found.slice(0, limit).map((l) => `<li class="dc-row"><div class="dc-main"><b>${h(l.merchant)}</b><small>${date(l.date)} · ${h(l.card)} · ${h(l.kind)}${l.kind === "Purchase" ? " · " + h(l.category) : ""}</small></div><b class="${l.amount < 0 ? "pos" : ""}">${rs(l.amount)}</b></li>`).join("");
    return `<p class="dc-head"><strong>${found.length.toLocaleString("en-IN")}</strong> ${found.length === 1 ? "line" : "lines"} · charged ${rs(debit)} · credited ${rs(-credit)}</p>`
      + top("category", 8, "Spend by category") + top("month", 12, "Spend by month") + top("merchant", 10, "Biggest merchants")
      + `<div class="up-card"><h4>Lines</h4>${rows ? `<ul class="up-list">${rows}</ul>` : `<p class="dv-note">Nothing matches.</p>`}${found.length > limit ? `<p class="dv-note">Showing the latest ${limit} of ${found.length.toLocaleString("en-IN")}. Narrow the search to see the rest.</p>` : ""}</div>`;
  }

  function panel(s) {
    if (s.status === "ready") {
      const ui = s.ui || {};
      return `<div class="dc-panel cc-panel"><div class="up-card"><h4>Card line items</h4><p class="dv-note">${s.lines.length.toLocaleString("en-IN")} lines from ${date(s.lines.reduce((a, l) => (l.date < a ? l.date : a), s.lines[0].date))} to ${date(s.lines.reduce((a, l) => (l.date > a ? l.date : a), s.lines[0].date))}, read from your encrypted file in Drive. They stay in this page only and are not saved into the app.</p>`
        + `<div class="cl-filters"><input id="clQ" type="search" placeholder="Search a shop or words" value="${h(ui.q || "")}" autocomplete="off"><label>Card <select id="clCard">${opts(uniq(s.lines, "card"), ui.card)}</select></label><label>Category <select id="clCat">${opts(uniq(s.lines, "category"), ui.category)}</select></label></div>`
        + `<div id="clResults" class="dc-panel cc-panel">${results(s)}</div></div></div>`;
    }
    const msg = s.status === "loading" ? "Opening the file from Drive… If a Google window appears, sign in to Google Drive there." : s.status === "error" ? `<span class="up-warn">${h(s.error || "Could not open the line items.")}</span>` : "Every line of every card statement can be searched and added up here. The file is encrypted and kept in your Google Drive.";
    return `<div class="dc-panel cc-panel"><div class="up-card"><h4>Card line items</h4><p class="dv-note">${msg}</p>${s.status === "loading" ? "" : `<button type="button" class="ghost-button up-btn" data-act="cl-open">${s.status === "error" ? "Try again" : "Show my card transactions"}</button>`}</div></div>`;
  }
  return { panel, results };
});
