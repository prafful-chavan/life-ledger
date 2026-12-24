/**
 * Life Ledger — answers for the "Ask" bar, worked out from the household's own records (pure; no DOM, no network, no clock).
 * Nothing is guessed: a figure that is not recorded is not shown, and a question it cannot answer from figures returns null.
 *
 *   intent(question)        → "due" | "spending" | "networth" | "invest" | "goals" | "health" | null
 *   answer(key, data)       → { title, headline, sub, tone, chart, rows, go, goLabel }
 *   html(answer, question)  → markup (all text escaped)
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LifeLedgerAsk = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const arr = (v) => (Array.isArray(v) ? v : []);
  const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  const ISO = /^\d{4}-\d{2}-\d{2}/;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const short = (iso) => new Date(String(iso).slice(0, 10) + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
  const daysBetween = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

  // A question that asks for judgement needs the AI, even when it names a subject known here.
  const JUDGE = /\b(why|should|advice|advise|suggest|predict|recommend|improve|compare|plan|what if|can i|how (can|do|to))\b/i;
  const SUBJECTS = [
    ["due", /\b(due|bills?|pay(ments?)?|pending|overdue|tasks?|to-?dos?|attention)\b/i],
    ["spending", /\b(spend(ing|t)?|expenses?|this month'?s money|money this month)\b/i],
    ["networth", /\b(net ?worth|how rich|total wealth)\b/i],
    ["invest", /\b(invest(ments?|ed)?|portfolio|holdings|mutual funds?|stocks?|shares|gold)\b/i],
    ["goals", /\bgoals?\b/i],
    ["health", /\b(health|weight|workouts?|exercise|fitness)\b/i],
  ];
  function intent(question) {
    const q = String(question || "");
    if (JUDGE.test(q)) return null;
    const hit = SUBJECTS.find(([, re]) => re.test(q));
    return hit ? hit[0] : null;
  }

  const inMonth = (rows, month, upTo) => arr(rows).filter((r) => r && ISO.test(String(r.date)) && String(r.date).slice(0, 7) === month && (!upTo || Number(String(r.date).slice(8, 10)) <= upTo));
  const total = (rows) => rows.reduce((t, r) => t + num(r.amount), 0);

  const BUILD = {
    due(d) {
      const items = arr(d.due);
      const late = items.filter((i) => i.late).length;
      return {
        title: "Due soon", headline: items.length ? `${plural(items.length, "thing")} to do` : "Nothing is waiting",
        sub: late ? `${late} already late` : items.length ? "due within a week" : "no bill, payment or task due in the next week",
        tone: late ? "bad" : "good", rows: items.slice(0, 6).map((i) => ({ label: i.title, value: i.note, tone: i.late ? "bad" : "" })),
        go: "todo", goLabel: "Open to-do list",
      };
    },
    spending(d) {
      const today = String(d.today), month = today.slice(0, 7), day = Number(today.slice(8, 10));
      const [y, m] = month.split("-").map(Number), before = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
      const rows = inMonth(d.expenses, month), now = total(rows), then = total(inMonth(d.expenses, before, day)), by = new Map();
      for (const r of rows) by.set(r.category || "Other", (by.get(r.category || "Other") || 0) + num(r.amount));
      const top = [...by].sort((a, b) => b[1] - a[1]).slice(0, 5);
      const diff = now - then;
      return {
        title: "Spending this month", headline: d.money(now),
        sub: !rows.length ? "no expense recorded this month" : then > 0 ? `${d.money(Math.abs(diff))} ${diff > 0 ? "more" : "less"} than by this day last month` : `${plural(rows.length, "entry").replace("entrys", "entries")}`,
        tone: then > 0 ? (diff > 0 ? "bad" : "good") : "",
        chart: top.length ? { kind: "bars", items: top.map(([label, v]) => ({ label, value: v, text: d.money(v) })) } : null,
        rows: [], go: "finance:expenses", goLabel: "Open expenses",
      };
    },
    networth(d) {
      const points = arr(d.history).filter((h) => h && ISO.test(String(h.date)) && Number.isFinite(Number(h.netWorth)) && String(h.date) < d.today)
        .sort((a, b) => (a.date < b.date ? -1 : 1)).filter((h) => daysBetween(h.date, d.today) <= 30).map((h) => ({ date: h.date, value: Number(h.netWorth) }));
      points.push({ date: d.today, value: num(d.netWorth) });
      const change = points.length > 1 ? points[points.length - 1].value - points[0].value : null;
      return {
        title: "Family net worth", headline: d.money(num(d.netWorth)),
        sub: change === null ? "no earlier record in the last 30 days" : `${change >= 0 ? "up" : "down"} ${d.money(Math.abs(change))} since ${short(points[0].date)}`,
        tone: change === null ? "" : change >= 0 ? "good" : "bad", chart: points.length > 1 ? { kind: "line", items: points } : null,
        rows: [], go: "finance:networthhistory", goLabel: "Open net worth history",
      };
    },
    invest(d) {
      const items = arr(d.mix).filter((x) => num(x.value) > 0).sort((a, b) => b.value - a.value), sum = items.reduce((t, x) => t + num(x.value), 0);
      return {
        title: "What you hold", headline: d.money(sum), sub: items.length ? `across ${plural(items.length, "kind")} of holding` : "no holding recorded", tone: "",
        chart: items.length ? { kind: "bars", items: items.slice(0, 7).map((x) => ({ label: x.label, value: num(x.value), text: `${d.money(x.value)} · ${Math.round((x.value / sum) * 100)}%` })) } : null,
        rows: [], go: "finance:overview", goLabel: "Open money",
      };
    },
    goals(d) {
      const all = arr(d.goals), open = all.filter((g) => !g.done).sort((a, b) => String(a.due || "9999").localeCompare(String(b.due || "9999")));
      return {
        title: "Goals", headline: all.length ? `${all.length - open.length} of ${all.length} done` : "No goal recorded", sub: open.length ? "the next ones due" : "", tone: "",
        chart: open.length ? { kind: "bars", max: 100, items: open.slice(0, 6).map((g) => ({ label: g.name, value: Math.max(0, Math.min(100, num(g.pct))), text: `${Math.round(Math.max(0, Math.min(100, num(g.pct))))}%${g.due ? ` · by ${short(g.due)} ${String(g.due).slice(0, 4)}` : ""}` })) } : null,
        rows: [], go: "goals", goLabel: "Open goals",
      };
    },
    health(d) {
      const w = arr(d.weights).filter((x) => x && ISO.test(String(x.date)) && num(x.weight) > 0).sort((a, b) => (String(a.date) < String(b.date) ? -1 : 1)).slice(-12).map((x) => ({ date: String(x.date).slice(0, 10), value: num(x.weight) }));
      const week = new Set(arr(d.exercise).map((x) => String(x && x.date).slice(0, 10)).filter((x) => ISO.test(x) && daysBetween(x, d.today) >= 0 && daysBetween(x, d.today) < 7)).size;
      const last = w[w.length - 1];
      return {
        title: "Health", headline: last ? `${last.value} kg` : "No weight recorded",
        sub: last ? `weighed ${short(last.date)}${w.length > 1 ? ` · was ${w[0].value} kg on ${short(w[0].date)}` : ""}` : "",
        tone: "", chart: w.length > 1 ? { kind: "line", items: w } : null,
        rows: [{ label: "Days with exercise, last 7", value: String(week), tone: "" }], go: "exercise", goLabel: "Open health",
      };
    },
  };
  const answer = (key, data) => (Object.prototype.hasOwnProperty.call(BUILD, key) && data ? BUILD[key](data) : null);

  function line(items) {
    const v = items.map((p) => p.value), lo = Math.min(...v), span = Math.max(...v) - lo || 1;
    const pts = v.map((y, i) => `${((i / (v.length - 1)) * 300).toFixed(1)},${(74 - ((y - lo) / span) * 68).toFixed(1)}`).join(" ");
    return `<svg class="ask-line" viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label="Trend from ${esc(short(items[0].date))} to ${esc(short(items[items.length - 1].date))}"><polygon points="0,80 ${pts} 300,80"></polygon><polyline points="${pts}" vector-effect="non-scaling-stroke"></polyline></svg><div class="ask-axis"><span>${esc(short(items[0].date))}</span><span>${esc(short(items[items.length - 1].date))}</span></div>`;
  }
  function bars(chart) {
    const max = chart.max || Math.max(...chart.items.map((i) => i.value)) || 1;
    return `<ul class="ask-bars">${chart.items.map((i) => `<li><div><span>${esc(i.label)}</span><b>${esc(i.text)}</b></div><i><em style="width:${((i.value / max) * 100).toFixed(1)}%"></em></i></li>`).join("")}</ul>`;
  }

  function html(a, question) {
    const aiButton = `<button type="button" class="ask-chip" data-ai="${esc(question)}">Ask the AI</button>`;
    const close = `<button type="button" class="ask-close" data-close aria-label="Close answer">×</button>`;
    if (!a) return `<div class="ask-card">${close}<p>That one needs judgement, not just your figures.</p><div class="ask-actions">${aiButton}</div></div>`;
    return `<div class="ask-card">${close}<div class="ask-title">${esc(a.title)}</div><div class="ask-big">${esc(a.headline)}</div><div class="ask-sub ${a.tone ? "ask-" + a.tone : ""}">${esc(a.sub)}</div>${
      a.chart ? (a.chart.kind === "line" ? line(a.chart.items) : bars(a.chart)) : ""}${
      a.rows.length ? `<ul class="ask-rows">${a.rows.map((r) => `<li><span>${esc(r.label)}</span><b class="${r.tone ? "ask-" + r.tone : ""}">${esc(r.value)}</b></li>`).join("")}</ul>` : ""}
      <div class="ask-actions"><button type="button" class="ask-chip" data-open="${esc(a.go)}">${esc(a.goLabel)}</button>${aiButton}</div></div>`;
  }

  return { intent, answer, html };
});
