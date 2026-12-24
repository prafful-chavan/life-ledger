/**
 * Life Ledger — the Today panel at the top of Home (pure; no DOM, no network, no clock).
 *
 * It draws the same "day model" the morning email was built from (mcp/brief-v2.js dayModel, saved with the email's
 * receipt in state.briefRun.day), so the app and the email never disagree. Nothing is worked out here: the model is
 * shown as it is, every text escaped, anything malformed left out. When the model is from an earlier day the panel
 * says so instead of passing it off as today's.
 *
 *   html(briefRun, { today, dateText(iso) }) → markup, or "" when there is no usable model
 *   usable(briefRun) → the model or null
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LifeLedgerToday = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const str = (v) => typeof v === "string" && v.trim() !== "";
  const TONES = new Set(["good", "warn", "bad", "info", "mute"]);
  const tone = (t) => (TONES.has(t) ? t : "");
  const ISO = /^\d{4}-\d{2}-\d{2}$/;

  /** Where a card or a line leads: "screen" or "finance:tab". Only what the words clearly name; otherwise nowhere. */
  const TILES = { wealth: "finance:networthhistory", saved: "finance:income", invested: "finance:mutualfunds", health: "exercise" };
  const ROUTES = [
    [/trade file/i, "finance:stocks"],
    [/balance sync|bank savings/i, "finance:banksaving"],
    [/card bill|credit card|card .{0,40}bill/i, "cards"],
    [/term cover|health cover|insurance|premium|policy/i, "protection"],
    [/\btax\b|\breturn\b(?!s)|\bITR\b|FAST-DS/i, "tax"],
    [/life goals|\bgoal\b|emergency fund/i, "goals"],
    [/workout|exercise|weigh/i, "exercise"],
    [/to-?do|\btask/i, "todo"],
    [/habit/i, "habits"],
    [/mutual fund|\bSIP\b/i, "finance:mutualfunds"],
  ];
  const route = (text) => { const hit = ROUTES.find(([re]) => re.test(String(text || ""))); return hit ? hit[1] : ""; };
  const link = (to) => (to ? ` data-go="${to}" role="button" tabindex="0"` : "");

  function usable(run) {
    const d = run && typeof run === "object" ? run.day : null;
    if (!d || typeof d !== "object" || d.v !== 1 || !ISO.test(String(d.asOf || "")) || !str(d.verdict)) return null;
    return d;
  }

  function html(run, o = {}) {
    const d = usable(run);
    if (!d) return "";
    const today = String(o.today || ""), dateText = typeof o.dateText === "function" ? o.dateText : (x) => x;
    const old = today && d.asOf < today;
    const live = o.health && Number(o.health.kg) > 0 ? o.health : null;
    // The morning model can predate a weigh-in made later the same day: the Health tile shows the latest weight and its age.
    const withLive = (t) => {
      if (!live || t.key !== "health") return t;
      const age = Number.isFinite(Number(live.daysAgo)) ? Math.max(0, Math.round(Number(live.daysAgo))) : null;
      const said = age === null ? "" : age === 0 ? "weighed today" : `weighed ${age}d ago`;
      const sub = str(t.sub) ? (/weighed \d+d ago|weighed today/i.test(t.sub) ? t.sub.replace(/weighed \d+d ago|weighed today/i, said) : t.sub + (said ? " · " + said : "")) : said;
      return { ...t, big: `${live.kg} kg`, sub, tone: tone(live.tone) || t.tone };
    };
    const tiles = (Array.isArray(d.tiles) ? d.tiles : []).filter((t) => t && str(t.label) && str(t.big)).slice(0, 4).map(withLive);
    const acts = (Array.isArray(d.actions) ? d.actions : []).filter((a) => a && str(a.title)).slice(0, 3);
    const ins = d.insight && str(d.insight.title) ? d.insight : null;
    const up = (Array.isArray(d.comingUp) ? d.comingUp : []).filter(str).slice(0, 4);
    const look = (Array.isArray(d.needsLook) ? d.needsLook : []).filter((n) => n && str(n.text)).slice(0, 3);
    const checks = (Array.isArray(d.checks) ? d.checks : []).filter(str);

    const out = [];
    out.push(`<div class="td-head"><div class="td-verdict">${esc(d.verdict)}.</div><div class="td-asof${old ? " td-old" : ""}">${old ? `From the ${esc(dateText(d.asOf))} brief. Today's arrives with the morning email.` : "From this morning's brief"}</div></div>`);
    if (tiles.length) out.push(`<div class="td-tiles">${tiles.map((t) => `<div class="td-tile${tone(t.tone) ? " td-" + tone(t.tone) : ""}"${link(TILES[t.key])}><div class="td-label">${esc(t.label)}</div><div class="td-big">${esc(t.big)}</div><div class="td-sub">${esc(t.sub)}</div></div>`).join("")}</div>`);
    if (acts.length) out.push(`<div class="td-block"><div class="td-h">Do today</div><ol class="td-acts">${acts.map((a) => `<li class="td-act${tone(a.tone) ? " td-" + tone(a.tone) : ""}"${link(route(a.title))}><div class="td-act-title">${esc(a.title)}</div>${str(a.why) ? `<div class="td-act-why">${esc(a.why)}</div>` : ""}${str(a.tag) ? `<span class="td-chip">${esc(a.tag)}</span>` : ""}</li>`).join("")}</ol></div>`);
    else out.push(`<div class="td-block"><div class="td-h">Do today</div><div class="td-clear">Nothing urgent. A good day to log a workout or a life goal.</div></div>`);
    if (ins) out.push(`<div class="td-block td-insight"${link(route(ins.title))}><div class="td-h">Insight${str(ins.tag) ? ` · ${esc(ins.tag)}` : ""}</div><div class="td-ins-title">${esc(ins.title)}</div>${(Array.isArray(ins.lines) ? ins.lines : []).filter(str).map((l) => `<p>${esc(l)}</p>`).join("")}</div>`);
    if (up.length) out.push(`<div class="td-block"><div class="td-h">Coming up</div><ul class="td-up">${up.map((l) => `<li${link(route(l))}>${esc(l)}</li>`).join("")}</ul></div>`);
    if (look.length) out.push(`<div class="td-block"><div class="td-h">Needs a look</div><ul class="td-up td-look">${look.map((n) => `<li class="${tone(n.tone) ? "td-" + tone(n.tone) : ""}"${link(route(n.text))}>${esc(n.text)}</li>`).join("")}</ul>${Number(d.needsLookMore) > 0 ? `<div class="td-foot">${Number(d.needsLookMore)} more in Data health.</div>` : ""}</div>`);
    if (checks.length) out.push(`<div class="td-foot">Checked: ${esc(checks.join(" · "))}. Facts from your own data, not advice.</div>`);
    return out.join("");
  }

  return { html, usable, route };
});
