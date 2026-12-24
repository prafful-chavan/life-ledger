/**
 * Life Ledger — the markup of the Credit cards page (pure: data in, HTML out; no DOM, no network).
 *   panel(s) — s = LifeLedgerCards.summary(...). All text from the data is escaped.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./dashboard-charts.js"));
  else root.LifeLedgerCardsViews = factory(root.LifeLedgerDashboardCharts);
})(typeof self !== "undefined" ? self : this, function (Ch) {
  const h = Ch.esc;
  const rs = (n) => "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const date = (iso) => { const [y, m, d] = String(iso).split("-"); return `${Number(d)} ${MONTHS[m - 1]} ${y}`; };
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

  function when(b) {
    if (b.status === "paid") return `paid: seen on the ${date(b.proof)} statement`;
    if (b.status === "ticked") return "you marked it paid";
    if (b.status === "nothing") return "nothing to pay";
    if (b.days < 0) return `<b class="up-warn">past due by ${plural(-b.days, "day")}, no payment seen</b>`;
    if (b.days === 0) return `<b class="up-warn">due today</b>`;
    return b.status === "soon" ? `<b class="up-warn">due in ${plural(b.days, "day")}</b>` : `due in ${plural(b.days, "day")}`;
  }

  function bill(b) {
    const btn = b.status === "paid" || b.status === "nothing" ? ""
      : `<button type="button" class="ghost-button up-btn" data-act="card-paid" data-id="${h(b.id)}" data-v="${b.status === "ticked" ? "0" : "1"}">${b.status === "ticked" ? "Undo" : "Mark paid"}</button>`;
    return `<li class="dc-row" data-id="${h(b.id)}"><div class="dc-main"><b>${h(b.card)}${b.last4 ? " ··" + h(b.last4) : ""} — ${rs(b.amount)}</b><small>Due ${date(b.due)} · ${when(b)}${b.min != null ? " · minimum " + rs(b.min) : ""}</small></div>${btn}</li>`;
  }

  function problem(p) {
    if (p.kind === "math") return `the entries do not add up to the closing balance (off by ${rs(Math.abs(p.diff))})`;
    if (p.kind === "lines") return `the listed transactions differ from the statement total by ${rs(Math.abs(p.diff))}`;
    return `the opening balance differs from the ${date(p.after)} closing balance by ${rs(Math.abs(p.diff))}`;
  }

  function panel(s) {
    if (!s.total && !s.unpaid.length && !s.settled.length) return `<p class="dv-note">No card statements are loaded yet.</p>`;
    const head = s.unpaid.length
      ? `<p class="dc-head"><strong>${rs(s.unpaidTotal)}</strong> in ${plural(s.unpaid.length, "unpaid bill")}${s.overdue ? ` · <span class="up-warn">${s.overdue} past due</span>` : ""}</p>`
      : `<p class="dc-head">No unpaid bill is recorded.</p>`;
    const bills = `<div class="up-card"><h4>Bills to pay</h4>${s.unpaid.length ? `<ul class="up-list">${s.unpaid.map(bill).join("")}</ul>` : `<p class="dv-note">Nothing waiting.</p>`}${s.settled.length ? `<details><summary>Settled (${s.settled.length})</summary><ul class="up-list">${s.settled.map(bill).join("")}</ul></details>` : ""}</div>`;
    const undated = s.undated.length ? `<div class="up-card"><h4>Due date not recorded</h4><ul class="up-list">${s.undated.map((u) => `<li class="dc-row"><div class="dc-main"><b>${h(u.card)} — ${rs(u.closing)}</b><small>${date(u.date)} statement. Check the due date on the statement.</small></div></li>`).join("")}</ul></div>` : "";
    const late = s.late.map((l) => `<li class="dc-row"><div class="dc-main"><b>${h(l.card)}</b><small>Next statement expected about ${date(l.expected)}; not loaded. Last loaded ${date(l.last)}.</small></div></li>`);
    const gaps = s.gaps.map((g) => `<li class="dc-row"><div class="dc-main"><b>${h(g.card)}</b><small>${h(g.cycle)}${g.note ? " · " + h(g.note) : ""}</small></div></li>`);
    const missing = `<div class="up-card"><h4>Missing statements</h4>${late.length || gaps.length ? `<ul class="up-list">${late.join("")}${gaps.join("")}</ul>` : `<p class="dv-note">None noticed.</p>`}</div>`;
    const cards = s.cards.map((c) => `<li class="dc-row"><div class="dc-main"><b>${h(c.card)}</b><small>${plural(c.count, "statement")}, ${date(c.first)} to ${date(c.last)} · ${c.flagged ? `<span class="up-warn">${c.flagged} to review</span>` : "all totals agree"}${c.notCompared ? ` · ${c.notCompared} without a transaction check` : ""}</small></div></li>`).join("");
    const flagged = s.flagged.length ? `<details><summary>Statements to review (${s.flagged.length})</summary><ul class="up-list">${s.flagged.map((f) => `<li class="dc-row"><div class="dc-main"><b>${h(f.card)} · ${date(f.date)}</b><small>${f.problems.map(problem).join("; ")}</small></div></li>`).join("")}</ul></details>` : "";
    const checks = `<div class="up-card"><h4>Checks</h4><ul class="up-list">${cards}</ul>${flagged}<p class="dv-note">Totals agreeing does not show that every charge was yours. Look through your statement each month.</p></div>`;
    const rows = (s.costs || []).filter((c) => c.charges || c.cashback || c.spend);
    const costs = rows.length ? `<div class="up-card"><h4>What each card cost and gave back</h4><ul class="up-list">${rows.map((c) => `<li class="dc-row"><div class="dc-main"><b>${h(c.card)} · ${h(c.year)}</b><small>Spent ${rs(c.spend)} · fees, tax and interest ${rs(c.charges)} · cashback ${rs(c.cashback)}${c.points ? " · " + c.points.toLocaleString("en-IN") + " points" : ""} · <b>${c.net > 0 ? "cost " + rs(c.net) : c.net < 0 ? "gave back " + rs(-c.net) : "even"}</b></small></div></li>`).join("")}</ul><p class="dv-note">Only what statements state is counted. SBI prints fee, tax and interest as one figure. Points are not rupees and are not netted.</p></div>` : "";
    return `<div class="dc-panel cc-panel">${head}${bills}${undated}${missing}${costs}${checks}<p class="dv-note">Card figures are kept apart: they do not change your expenses or net worth.</p></div>`;
  }

  return { panel };
});
