/**
 * Life Ledger — "Everything" on Home: every part of the app as one short line (pure; no DOM, no network, no clock).
 *
 * A line is a name, one figure and a few words. Tapping it opens the page (go: "view" or "view:tab") or unfolds the
 * card that lives on Home (open: element id or class). Nothing is worked out beyond adding up what the app already
 * holds; a figure the app does not have is left blank, never guessed.
 *
 *   build(data, today) → [{ title, rows: [{ key, label, value, sub, tone, go? , open? }] }]
 *   html(groups, openSet) → markup (all text escaped)
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LifeLedgerGlance = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  const has = (v) => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const trim = (x, d) => String(Number(x.toFixed(d)));
  const money = (v) => {
    const a = Math.abs(num(v)), s = num(v) < 0 ? "−" : "";
    if (a >= 1e7) return `${s}₹${trim(a / 1e7, 2)} Cr`;
    if (a >= 1e5) return `${s}₹${trim(a / 1e5, 1)} L`;
    return `${s}₹${Math.round(a).toLocaleString("en-IN")}`;
  };
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + "s"}`;
  const dShort = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const days = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);
  const ISO = /^\d{4}-\d{2}-\d{2}/;
  // newest first by date, then by time of day (two readings on one day: the later one wins)
  const latest = (list) => (Array.isArray(list) ? list : []).filter((x) => x && ISO.test(String(x.date || ""))).sort((a, b) => (String(b.date).slice(0, 10) + " " + String(b.time || "")).localeCompare(String(a.date).slice(0, 10) + " " + String(a.time || "")))[0];
  const first = (s) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > 60 ? t.slice(0, 58).replace(/\s+\S*$/, "") + "…" : t; };
  // "Overweight, BMI 29.2 · last exercise 3 days ago": the weight warning comes first, in red (tone "warn")
  const healthSub = (band, ago) => {
    const move = ago === null ? "no exercise logged yet" : ago <= 0 ? "you moved today" : `last exercise ${plural(ago, "day")} ago`;
    return band && band.tone === "bad" ? `${band.label}, BMI ${band.bmi} · ${move}` : move;
  };
  const row = (key, label, value, sub, where, tone) => ({ key, label, value: value || "", sub: sub || "", tone: tone || "", ...where });

  function build(d = {}, today = "") {
    const s = d.snapshot || {}, assets = num(s.totalAssets);
    const share = (v) => (assets > 0 ? `${Math.round((num(v) / assets) * 100)}% of what you own` : "");
    const holding = (key, label, v, go) => (num(v) > 0 ? row(key, label, money(v), share(v), { go }) : null);
    const m = d.month || {};

    const moneyRows = [
      has(m.expenses) ? row("spending", "Spending this month", money(m.expenses), num(m.income) > 0 && has(m.savingsRate) ? `${num(m.savingsRate)}% of salary left` : "", { go: "finance:expenses" }) : null,
      num(m.income) > 0 ? row("salary", "Salary", money(m.income), m.incomeLabel || "this month", { go: "finance:income" }) : null,
      d.cards ? row("cards", "Credit cards", num(d.cards.unpaidTotal) > 0 ? money(d.cards.unpaidTotal) : "All paid",
        num(d.cards.overdue) > 0 ? `${plural(num(d.cards.overdue), "bill")} past due, no payment seen yet` : num(d.cards.unpaidTotal) > 0 ? "to pay" : "no bill waiting", { go: "cards" }, num(d.cards.overdue) > 0 ? "warn" : "") : null,
      row("bank", "Bank accounts", num(s.bankSaving) > 0 ? money(s.bankSaving) : "", "balances and every statement line", { go: "bank" }),
      row("tax", "Tax", "", first(d.taxText) || "this year's tax and the plan", { go: "tax" }),
      row("charts", "Charts", "", "income against expenses, where the money goes", { open: "dashboard-layout" }),
      d.dayMeter ? row("perday", "Per day for your goals", `${money(d.dayMeter.need)} needed`, `you take home ${money(d.dayMeter.have)} a day`, { open: "dayMeterPanel" }) : null,
    ];

    const safe = num(s.fd) + num(s.epf) + num(s.ppf) + num(s.bonds);
    const investRows = [
      holding("mf", "Mutual funds", s.mutualFunds, "finance:mutualfunds"),
      holding("stocks", "Indian shares and ETFs", s.stocks, "finance:stocks"),
      holding("us", "US shares", s.usStocks, "finance:usstocks"),
      holding("gold", "Gold", s.gold, "finance:gold"),
      holding("safe", "FD, EPF, PPF and bonds", safe, "finance:fd"),
      row("mix", "Portfolio mix", "", "what you hold, and who holds it", { open: "portfolioPanel" }),
      row("breakdown", "Inside your equity", "", "fund types, biggest holdings, sectors", { open: "breakdownPanel" }),
      row("pnl", "Profit and loss on sales", "", "every broker, every year", { open: "pnlPanel" }),
      row("sold", "Shares you sold", num(d.salesPending) > 0 ? `${num(d.salesPending)} to fill in` : "", num(d.sales) > 0 ? plural(num(d.sales), "sale") + " recorded" : "nothing recorded yet", { open: "salesPanel" }, num(d.salesPending) > 0 ? "warn" : ""),
    ];

    const goals = (Array.isArray(d.goals) ? d.goals : []).filter((g) => g && g.name);
    const next = goals.filter((g) => ISO.test(String(g.dueDate || "")) && g.dueDate >= today).sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))[0];
    const moved = latest([...(d.activities || []).filter((a) => a && a.type !== "steps"), ...(d.workouts || [])]);
    const weighed = latest((d.body || []).filter((x) => num(x.weight) > 0));
    const ago = moved && today ? days(String(moved.date).slice(0, 10), today) : null;
    const openTasks = (d.tasks || []).filter((t) => t && !t.done).length;
    const streak = Math.max(0, ...(d.habits || []).map((h) => num(h && h.streak)));
    const lifeRows = [
      row("goals", "Goals", goals.length ? plural(goals.length, "goal") : "", next ? `next: ${first(next.name)}, ${dShort(next.dueDate)}` : "add what you are working towards", { go: "goals" }),
      row("health", "Health", weighed ? `${num(weighed.weight)} kg` : "", healthSub(d.bodyBand, ago), { go: "exercise" }, (d.bodyBand && d.bodyBand.tone === "bad") || (ago !== null && ago >= 7) ? "warn" : ""),
      row("habits", "Habits", streak ? `${plural(streak, "day")}` : "", streak ? "longest running streak" : "start a streak", { go: "habits" }),
      row("todo", "To-do", openTasks ? plural(openTasks, "task") : "Nothing open", openTasks ? "still open" : "", { go: "todo" }),
      row("career", "Career", "", "roadmap, interviews, job switch", { go: "career" }),
    ];

    const moreRows = [
      row("advisor", "Wealth advisor", has(d.advisorScore) ? `${num(d.advisorScore)} of 100` : "", "checks and next moves", { go: "advisor" }),
      row("protection", "Protection", num(d.policies) ? plural(num(d.policies), "policy", "policies") : "", "insurance and cover", { go: "protection" }),
      row("documents", "Documents", num(d.documents) ? num(d.documents).toLocaleString("en-IN") : "", "your filed papers", { go: "documents" }),
      num(d.stale) > 0 ? row("stale", "Values to update", plural(num(d.stale), "value"), "typed in by hand a while ago", { open: "stalePanel" }, "warn") : null,
    ];

    return [["Money", moneyRows], ["Investments", investRows], ["Life", lifeRows], ["More", moreRows]]
      .map(([title, rows]) => ({ title, rows: rows.filter(Boolean) }));
  }

  function html(groups, open) {
    const isOpen = (k) => !!(open && open.has && open.has(k));
    return (Array.isArray(groups) ? groups : []).filter((g) => g && g.rows && g.rows.length).map((g) => `<div class="gl-group"><div class="td-h">${esc(g.title)}</div><div class="gl-list">${g.rows.map((r) => {
      const where = r.open ? `data-open="${esc(r.open)}" aria-expanded="${isOpen(r.open)}"` : `data-go="${esc(r.go)}"`;
      return `<button type="button" class="gl-row${r.tone ? " gl-" + esc(r.tone) : ""}" data-key="${esc(r.key)}" ${where}><span class="gl-text"><span class="gl-label">${esc(r.label)}</span>${r.sub ? `<span class="gl-sub">${esc(r.sub)}</span>` : ""}</span><span class="gl-value">${esc(r.value)}</span><span class="gl-arrow" aria-hidden="true">${r.open ? (isOpen(r.open) ? "▾" : "▸") : "›"}</span></button>`;
    }).join("")}</div></div>`).join("");
  }

  return { build, html, money };
});
