/** Life Ledger — the "Do it now" list on Today (markup only; today-actions-core.js decides what is in it). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LifeLedgerTodayActionsViews = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const SHOW = 6;

  /** ui: { all, done: [{ n, text }], error: { key, text }, names } */
  function html(items, ui = {}) {
    const names = ui.names || {}, done = ui.done || [];
    const shown = ui.all ? items : items.slice(0, SHOW);
    const rows = shown.map((it) => {
      const key = `${it.kind}:${it.id}`, who = names[it.owner] || (it.owner === "Both" ? "Both" : "");
      const ask = it.ask ? `${it.ask.choices ? `<select class="tn-choice" aria-label="What you did">${it.ask.choices.map((c) => `<option>${esc(c)}</option>`).join("")}</select>` : ""}<input class="tn-value" type="${esc(it.ask.type)}" inputmode="decimal" step="${esc(it.ask.step)}" placeholder="${esc(it.ask.label)}" aria-label="${esc(it.ask.label)}">` : "";
      return `<li class="tn-row${it.late ? " tn-late" : ""}" data-kind="${esc(it.kind)}" data-id="${esc(it.id)}"><div class="tn-what"><b>${esc(it.title)}</b><span>${who ? esc(who) + " · " : ""}${esc(it.note)}</span>${ui.error && ui.error.key === key ? `<span class="tn-error" role="alert">${esc(ui.error.text)}</span>` : ""}</div><div class="tn-do">${ask}<button type="button" class="tn-btn" data-tn="do">${esc(it.button)}</button></div></li>`;
    }).join("");
    const undo = done.map((d) => `<li class="tn-done">✓ ${esc(d.text)} <button type="button" class="tn-link" data-tn="undo" data-n="${esc(d.n)}">Undo</button></li>`).join("");
    if (!rows && !undo) return "";
    return `<div class="td-h">Do it now</div><ul class="tn-list">${rows}${undo}</ul>${items.length > SHOW ? `<button type="button" class="tn-link" data-tn="more">${ui.all ? "Show fewer" : `Show ${items.length - SHOW} more`}</button>` : ""}`;
  }
  return { html, SHOW };
});
