/**
 * Life Ledger — "Your day", the short morning email (pure).
 *
 * renderDay(pack, { now, notes }) → { subject, html, text, kind }
 *
 * One screen, four parts: a one-line verdict, a scorecard (wealth, saving, investing, health), at most three things to
 * do, and one insight that changes with the weekday. Sunday adds the week in numbers. Every figure is copied from the
 * pack; nothing is typed by a model. Stale or missing data is said out loud ("last weighed 56 days ago"), never shown
 * as today's fact. There are no buy or sell calls: investments are described against the market, the decision stays
 * with the household. Email-safe HTML (tables, inline styles), 600px wide.
 */
const R = require("./brief-render.js");
const { card, chip, h2, small, wrap, sealed, esc, dayName, dateLong, daysBetween } = R.kit;
const { inr, compact, goalNeed, todayActions, notices } = R;

const APP_URL = "https://prafful-chavan.github.io/life-ledger/";
const NAME = { Me: "Prafful", Wife: "Archana", Both: "both" };
const C = { ink: "#1d2330", muted: "#5b6573", line: "#e3e7ec", card: "#ffffff", green: "#0a7350", greenBg: "#e6f4ee", red: "#bf342e", redBg: "#fbeaea", amber: "#8a5a00", amberBg: "#fff4d6", blue: "#2457d6", blueBg: "#e8efff", greyBg: "#eef1f5" };
const TONE = { good: [C.green, C.greenBg], bad: [C.red, C.redBg], warn: [C.amber, C.amberBg], info: [C.blue, C.blueBg], mute: [C.muted, C.greyBg] };

const num = (v) => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const has = (v) => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));
const signed = (v) => (num(v) > 0 ? "+" : num(v) < 0 ? "−" : "") + compact(Math.abs(num(v))).replace(/^−/, "");
const pts = (v) => `${Math.abs(num(v)).toFixed(1)} points`;
const who = (o) => NAME[o] || o || "";
const dShort = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const monthName = (ym) => new Date(ym + "-01T00:00:00Z").toLocaleDateString("en-IN", { month: "long", timeZone: "UTC" });
const prevMonth = (iso) => { const [y, m] = iso.split("-").map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`; };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + "s"}`;

// ── the numbers the email is built on (pure, tested) ──

/** Net worth change since the last value recorded before this month began; null when history does not reach back. */
function monthChange(nw, today) {
  const start = today.slice(0, 7) + "-01";
  const before = (nw.history || []).filter((h) => h.date < start && has(h.netWorth)).sort((a, b) => (a.date < b.date ? -1 : 1)).pop();
  return before ? { from: before.date, change: num(nw.netWorth) - num(before.netWorth) } : null;
}

/** The last finished month of saving (salary at month end pays the next month, so the trend already pairs them). */
function lastSaving(expenses, today) {
  const ym = prevMonth(today);
  const t = ((expenses && expenses.trend) || []).find((r) => r.month === ym);
  return t && has(t.savedPct) && num(t.salary) > 0 ? { month: ym, pct: num(t.savedPct), spent: num(t.spent), salary: num(t.salary) } : null;
}

/**
 * "Invested this month": everything put into investments by both of you (mutual funds, Indian shares and ETFs, US shares),
 * set against what was earned. Falls back to the mutual-fund-only figure when the pack has no combined number.
 */
function investedTile(T, inv, sipDone, sipTarget, elapsedPct) {
  if (!inv) {
    return sipTarget > 0 ? T("invested", "Invested this month", compact(sipDone), `of ${compact(sipTarget)} target · ${elapsedPct}% of month gone`, sipDone >= sipTarget ? "good" : sipDone / sipTarget >= elapsedPct / 100 ? null : "warn")
      : T("invested", "Invested this month", "—", "no monthly target set");
  }
  const parts = [["mutual funds", inv.mf], ["shares", inv.shares], ["US", inv.us]].filter(([, v]) => num(v) > 0).map(([k, v]) => `${k} ${compact(v)}`);
  const e = inv.earned && num(inv.earned.total) > 0 ? inv.earned : null;
  const lead = e ? `${Math.round((num(inv.total) / num(e.total)) * 100)}% of the ${compact(e.total)} earned in ${monthName(e.month)}` : "";
  // Share trades come from broker files that are loaded by hand; when the latest loaded trade is before this month, say so rather than show a quiet zero
  const gap = inv.sharesTradesThrough && inv.month && inv.sharesTradesThrough < inv.month + "-01" ? `share buys not loaded since ${dateLong(inv.sharesTradesThrough).replace(/,? \d{4}$/, "")}` : "";
  const sub = [lead, parts.join(" · "), gap].filter(Boolean).join(" · ") || "nothing invested yet";
  const tone = sipTarget > 0 ? (num(inv.total) >= sipTarget ? "good" : num(inv.total) / sipTarget >= elapsedPct / 100 ? null : "warn") : null;
  return T("invested", "Invested this month", num(inv.total) > 0 ? compact(inv.total) : "₹0", sub, tone);
}

/** Bills the statements say are past due and unpaid: one action instead of one line per card. */
function overdueBills(pack) {
  const re = /^(.+?) bill of ₹([\d,]+) was due/;
  return (Array.isArray(pack.cardNotices) ? pack.cardNotices : []).filter((n) => n && n.kind === "overdue" && re.test(n.text || ""))
    .map((n) => { const m = re.exec(n.text); return { card: m[1], amount: Number(m[2].replace(/,/g, "")) }; });
}

/** Weekly habit-type goals (the ones measured "this week"): how many are met so far. */
function weekGoals(goals) {
  const wk = (goals || []).filter((g) => g.measured && /this week/.test(g.measured.headline || ""));
  return { total: wk.length, done: wk.filter((g) => g.measured.done).length };
}

/** Every holding with a one-year comparison against its market, biggest first. */
function holdingsVsMarket(pack) {
  const rows = [];
  for (const [key, market] of [["funds", "Nifty 50"], ["stocks", "Nifty 50"], ["usStocks", "S&P 500"]])
    for (const r of ((pack[key] && pack[key].rows) || [])) if (has(r.vsMarket1yPp) && num(r.value) > 0) rows.push({ name: r.name, owner: r.owner, value: num(r.value), pp: num(r.vsMarket1yPp), market });
  return rows.sort((a, b) => b.value - a.value);
}

// ── insights: each returns { tag, title, lines[] } or null when the data cannot support it ──
const INSIGHTS = {
  week(pack) {
    const w = (((pack.brief || {}).netWorth || {}).weekly || []).find((x) => x.split && x.from !== x.to && daysBetween(x.from, x.to) >= 6);
    if (!w) return null;
    const lines = [`Net worth moved ${signed(w.change)} from ${dShort(w.from)} to ${dShort(w.to)}.`, `Markets ${signed(w.market)} · new money ${signed(w.newMoney)} · your own edits ${signed(w.edits)}.`];
    if (num(w.newMoney) > 0 && num(w.market) < 0) lines.push("You kept investing in a down week, which is when new money buys the most units.");
    return { tag: "Week in numbers", title: num(w.change) >= 0 ? "A week that added to your wealth" : "A week the market took back", lines };
  },
  invest(pack) {
    const rows = holdingsVsMarket(pack).filter((r) => r.value >= 25000);
    if (rows.length < 2) return null;
    const best = rows.reduce((a, b) => (b.pp > a.pp ? b : a)), worst = rows.reduce((a, b) => (b.pp < a.pp ? b : a));
    const beat = rows.filter((r) => r.pp > 0), beatValue = beat.reduce((s, r) => s + r.value, 0), all = rows.reduce((s, r) => s + r.value, 0);
    const lines = [`${beat.length} of ${rows.length} holdings of ₹25,000 or more beat their market over the last year: ${Math.round((beatValue / all) * 100)}% of the money.`,
      `Furthest ahead: ${best.name} (${who(best.owner)}), ${pts(best.pp)} ${best.pp >= 0 ? "ahead of" : "behind"} the ${best.market}.`];
    if (worst.pp < 0) lines.push(`Furthest behind: ${worst.name} (${who(worst.owner)}), ${pts(worst.pp)} behind the ${worst.market}.`);
    return { tag: "Your investments", title: "How your money did against the market", lines };
  },
  spend(pack, today) {
    const ex = (pack.brief || {}).expenses || {}, s = lastSaving(ex, today);
    if (!s) return null;
    const prior = (ex.trend || []).filter((r) => r.month < s.month && num(r.salary) > 0).slice(-6);
    const avg = prior.length ? prior.reduce((a, r) => a + num(r.spent), 0) / prior.length : null;
    const lines = [`${monthName(s.month)}: spent ${inr(s.spent)} of ${inr(s.salary)} salary, so ${s.pct.toFixed(0)}% was saved.`];
    if (avg) lines.push(`That is ${s.spent <= avg ? "below" : "above"} your ${prior.length}-month average spend of ${inr(avg)} by ${inr(Math.abs(s.spent - avg))}.`);
    const big = (ex.biggestExpenses || [])[0];
    if (big) lines.push(`Biggest this month so far: ${inr(big.amount)}, ${big.note || big.category}.`);
    return { tag: "Spending", title: s.pct >= 50 ? "You kept more than half your salary" : "Spending took most of the salary", lines };
  },
  goals(pack, today) {
    const g = ((pack.brief || {}).goals || []).filter((x) => num(x.target) > 0 && x.dueDate && num(x.saved) < num(x.target) && x.dueDate >= today)
      .sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1))[0];
    if (!g) return null;
    const need = goalNeed(g, today), sip = pack.sipThisMonth || {};
    const lines = [`${g.name}: ${compact(g.saved)} of ${compact(g.target)} (${num(g.progressPct).toFixed(0)}%), due ${dateLong(g.dueDate)}.`, `It needs ${inr(need.perMonth)} a month for ${plural(need.months, "month")}.`];
    if (has(sip.targetMe) || has(sip.targetWife)) lines.push(`Your monthly investing target is ${inr(num(sip.targetMe) + num(sip.targetWife))} for the two of you.`);
    return { tag: "Next goal", title: `The next goal due: ${g.name}`, lines };
  },
  tax(pack) {
    const sv = (pack.taxPlan || {}).savings || {}, moves = (sv.topMoves || []).filter((m) => num(m.everyYear) > 0);
    if (!moves.length) return null;
    const lines = [`Tax you could legally save: ${inr(sv.couldSaveThisYear)} this year, ${inr(sv.couldSaveEveryYear)} every year.`];
    for (const m of moves.slice(0, 2)) lines.push(`${m.move}: ${inr(m.everyYear)} a year${m.by ? ` (by ${dateLong(m.by)})` : ""}.`);
    return { tag: "Tax", title: "Money the tax plan can keep for you", lines };
  },
  health(pack) {
    const f = pack.fitness || {}, b = f.body || {}, s = f.sessions || {}, st = f.steps || {};
    if (!has(b.weightKg) && !has(s.daysSinceLast)) return null;
    const lines = [];
    if (has(b.weightKg)) lines.push(`Weight ${b.weightKg} kg${b.weightChange && has(b.weightChange.vs365d) ? `, ${num(b.weightChange.vs365d) <= 0 ? "down" : "up"} ${Math.abs(num(b.weightChange.vs365d))} kg in a year` : ""}${has(b.bodyFatPct) ? `, body fat ${b.bodyFatPct}%` : ""}.${b.stale ? ` Last weighed ${b.daysAgo} days ago.` : ""}`);
    if (has(s.daysSinceLast)) lines.push(num(s.daysSinceLast) === 0 ? "You moved today." : `Last exercise ${plural(num(s.daysSinceLast), "day")} ago; ${plural(num(s.last30Days), "session")} in 30 days.`);
    if (has(st.avgLast14Days) && num(st.daysLogged) >= 7) lines.push(`Steps about ${num(st.avgLast14Days).toLocaleString("en-IN")} a day (goal ${num(st.goal).toLocaleString("en-IN")}).`);
    return { tag: "Health", title: num(s.daysSinceLast) > 7 ? "Your body is waiting for you" : "Health on track", lines };
  },
  milestone(pack) {
    const m = pack.milestones;
    if (!m || !has(m.toGo)) return null;
    const lines = [`${inr(m.toGo)} to go to ${compact(m.next)}: ${num(m.progressToNextPct).toFixed(0)}% of the way from ${compact(m.previous)}.`];
    if (has(m.monthsAtThatPace) && num(m.monthsAtThatPace) > 0) lines.push(`At your recent pace that is about ${Math.round(num(m.monthsAtThatPace))} months away (the pace mixes saving and markets).`);
    return { tag: "Milestone", title: `On the way to ${compact(m.next)}`, lines };
  },
};
// Sunday looks back; the weekdays rotate through the household's main areas
const ORDER = [["week", "milestone"], ["invest"], ["spend"], ["goals"], ["tax"], ["health"], ["milestone"]];
const FALLBACK = ["invest", "spend", "health", "goals", "tax", "milestone", "week"];

function insightFor(pack, today) {
  const wd = new Date(today + "T00:00:00Z").getUTCDay();
  for (const k of [...ORDER[wd], ...FALLBACK]) { const r = INSIGHTS[k](pack, today); if (r) return r; }
  return null;
}

/** Up to three things to do: deadlines first, then card bills, then the rest of the app's own list. */
function actions(pack, today) {
  const out = [], base = todayActions(pack, today), bills = overdueBills(pack);
  const billAction = bills.length && { title: bills.length === 1 ? `Check the ${bills[0].card} bill is paid` : `Check ${bills.length} card bills are paid`, why: `${bills.map((b) => `${b.card} ${inr(b.amount)}`).join(", ")}. The statements show no payment yet; if you have paid, nothing to do.`, tag: `${inr(bills.reduce((s, b) => s + b.amount, 0))} in all`, tone: "warn" };
  for (const a of base) { if (out.length === 2 && billAction) break; out.push(a); }
  for (const a of base) if (a.tag) a.tag = a.tag.replace(/\b1 days\b/, "1 day");
  if (billAction && out.length < 3) out.push(billAction);
  for (const a of base) if (out.length < 3 && !out.includes(a)) out.push(a);
  return out.slice(0, 3);
}

// ── the day as plain data: the email and the app's Home screen both draw this ──
/**
 * dayModel(pack, today) → { v, asOf, verdict, tiles[4], actions[≤3], insight|null, comingUp[], needsLook[≤3], needsLookMore, checks[] }
 * Plain strings and numbers only (no HTML), small enough to keep in the vault's briefRun receipt.
 */
function dayModel(pack, today) {
  const b = pack.brief || {}, nw = b.netWorth || {};
  const delta = num((nw.changeVsPrevious || {}).delta), sp = (nw.changeVsPrevious || {}).split;
  const mc = monthChange(nw, today), sav = lastSaving(b.expenses, today), sip = pack.sipThisMonth || {};
  const fit = pack.fitness || {}, body = fit.body || {}, sess = fit.sessions || {};
  const todo = actions(pack, today), ins = insightFor(pack, today), wk = weekGoals(b.goals);

  // verdict: three facts in one sentence
  const v = [];
  v.push(Math.abs(delta) < 1000 ? "Net worth flat today" : `Net worth ${delta > 0 ? "up" : "down"} ${compact(Math.abs(delta))} today${sp && Math.abs(num(sp.market)) >= Math.abs(delta) * 0.8 ? " on markets" : ""}`);
  v.push(todo.length ? `${plural(todo.length, "thing")} to do` : "nothing urgent to do");
  if (has(sess.daysSinceLast) && num(sess.daysSinceLast) >= 7) v.push(`no exercise for ${num(sess.daysSinceLast)} days`);
  else if (sav) v.push(`${sav.pct.toFixed(0)}% of ${monthName(sav.month)}'s salary saved`);

  const sipDone = num(sip.investedMe) + num(sip.investedWife), sipTarget = num(sip.targetMe) + num(sip.targetWife);
  const T = (key, label, big, sub, tone) => ({ key, label, big, sub, tone: tone || null });
  const tiles = [
    T("wealth", "Wealth", compact(nw.netWorth), `${signed(delta)} today${mc ? ` · ${signed(mc.change)} this month` : ""}`),
    sav ? T("saved", `Saved in ${monthName(sav.month)}`, `${sav.pct.toFixed(0)}%`, `${inr(sav.salary - sav.spent)} left of ${monthName(prevMonth(sav.month + "-01"))}'s salary, ${inr(sav.salary)}`, sav.pct >= 50 ? "good" : sav.pct >= 20 ? "warn" : "bad")
      : T("saved", "Saved last month", "—", "no finished month yet"),
    investedTile(T, pack.investedThisMonth, sipDone, sipTarget, num(sip.monthElapsedPct)),
    has(body.weightKg) || has(sess.daysSinceLast)
      ? T("health", "Health", has(body.weightKg) ? `${body.weightKg} kg` : `${num(sess.last7Days)} ${num(sess.last7Days) === 1 ? "session" : "sessions"}`, [has(sess.daysSinceLast) ? `${num(sess.last7Days)} ${num(sess.last7Days) === 1 ? "workout" : "workouts"} this week · last ${num(sess.daysSinceLast)}d ago` : "", body.stale ? `weighed ${body.daysAgo}d ago` : ""].filter(Boolean).join(" · "), num(sess.daysSinceLast) >= 7 ? "warn" : "good")
      : T("health", "Health", "—", "no body or exercise data yet"),
  ];

  const dates = [...((pack.calendar || []).filter((c) => c.inDays >= 0 && c.inDays <= 21 && c.kind !== "salary")), ...(((pack.taxPlan || {}).deadlines) || []).filter((d) => d.inDays >= 0 && d.inDays <= 21).map((d) => ({ date: d.date, inDays: d.inDays, what: d.title }))]
    .sort((a, c) => a.inDays - c.inDays).filter((d, i, arr) => arr.findIndex((x) => x.date === d.date) === i).slice(0, 3);
  const comingUp = [];
  if (wk.total) comingUp.push(`Life goals this week: ${wk.done} of ${wk.total} met so far. Log them in the app as you go.`);
  for (const d of dates) comingUp.push(`${dShort(d.date)} (${d.inDays === 0 ? "today" : d.inDays === 1 ? "tomorrow" : `in ${d.inDays} days`}): ${String(d.what).split(";")[0]}`);

  // anything off (bills are already an action)
  // a holding the broker files do not explain goes first: only the household can add the file
  const off = (pack.tradeGaps || []).map((text) => ({ tone: "warn", text: `Trade file needed. ${text}` }))
    .concat(notices(pack, today).filter((n) => !/bill of ₹[\d,]+ was due/.test(n.text) && n.tone !== "mute"));

  const checks = [];
  const tc = (pack.selfCheck || {}).taxCases; if (tc && tc.total) checks.push(`tax rules ${tc.passed}/${tc.total}`);
  const hc = pack.holdingsCheck; if (hc && hc.checkedOn && hc.status === "ok") checks.push(`holdings ${hc.matched}/${hc.total} with ${hc.source} (${dShort(hc.checkedOn)})`);
  const fr = b.dataFreshness || {}, age = Math.max(num(fr.mutualFundsHoursOld), num(fr.stocksHoursOld)); checks.push(age <= 30 ? "prices fresh" : `prices ${Math.round(age)}h old`);

  return {
    v: 1, asOf: today, verdict: v.join(" · "), netWorth: num(nw.netWorth), delta, tiles,
    actions: todo.map((a) => ({ title: a.title, why: a.why, tag: a.tag || "", tone: a.tone || "info" })),
    insight: ins ? { tag: ins.tag, title: ins.title, lines: ins.lines.slice() } : null,
    comingUp, needsLook: off.slice(0, 3).map((n) => ({ tone: n.tone, text: n.text })), needsLookMore: Math.max(0, off.length - 3), checks,
  };
}

// ── layout ──
const tile = (t) => `<td width="50%" valign="top" style="padding:0 5px 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;background-color:${C.card};border:1px solid ${C.line};border-radius:12px"><tr><td style="padding:12px 14px"><div style="font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${C.muted}">${esc(t.label)}</div><div style="font-size:21px;line-height:27px;font-weight:800;color:${t.tone ? TONE[t.tone][0] : C.ink};margin:2px 0">${esc(t.big)}</div><div style="font-size:12px;line-height:17px;color:${C.muted}">${esc(t.sub)}</div></td></tr></table></td>`;
const grid = (cells) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 -5px"><tr>${cells[0]}${cells[1]}</tr><tr>${cells[2]}${cells[3]}</tr></table>`;
const step = (i, a) => `<tr><td valign="top" width="30" style="padding:10px 0 10px"><div style="width:22px;height:22px;border-radius:11px;background-color:${TONE[a.tone || "info"][1]};color:${TONE[a.tone || "info"][0]};font-size:12px;font-weight:800;line-height:22px;text-align:center">${i + 1}</div></td><td style="padding:10px 0;border-bottom:1px solid ${C.line}"><div style="font-weight:700;font-size:14px">${esc(a.title)}</div><div style="font-size:13px;line-height:19px;color:${C.muted};margin-top:2px">${esc(a.why)}</div>${a.tag ? `<div style="margin-top:5px">${chip(a.tag, a.tone || "info")}</div>` : ""}</td></tr>`;

function renderDay(pack, opts = {}) {
  const b = pack.brief || {}, today = opts.now || b.asOf || new Date().toISOString().slice(0, 10);
  const crit = ((b.integrity && b.integrity.alerts) || []).filter((a) => a.level === "critical");
  if (crit.length) return R.renderBrief(pack, opts);   // a data alert replaces everything, as before

  const m = dayModel(pack, today), coach = opts.notes && opts.notes.coach;
  const H = [], T = [];
  H.push(`<div style="padding:2px 4px 12px"><div style="font-size:22px;line-height:28px;font-weight:800">Good morning, Prafful &amp; Archana</div><div style="font-size:14px;line-height:21px;color:${C.muted};margin-top:4px">${esc(m.verdict)}.</div></div>`);
  T.push(`${m.verdict}.`);
  H.push(grid(m.tiles.map(tile)));
  T.push(`SCORECARD\n${m.tiles.map((t) => `- ${t.label}: ${t.big} (${t.sub})`).join("\n")}`);
  if (m.actions.length) {
    H.push(h2("Do today") + card(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${m.actions.map((a, i) => step(i, a)).join("")}</table>`, "4px 16px 6px"));
    T.push(`DO TODAY\n${m.actions.map((a, i) => `${i + 1}. ${a.title}: ${a.why}${a.tag ? ` (${a.tag})` : ""}`).join("\n")}`);
  }
  if (m.insight) {
    H.push(h2("Insight", m.insight.tag) + card(`<div style="font-size:16px;font-weight:800;margin-bottom:6px">${esc(m.insight.title)}</div>${m.insight.lines.map((l) => `<div style="font-size:14px;line-height:21px;margin:0 0 6px">${esc(l)}</div>`).join("")}${coach ? `<div style="margin-top:8px;padding:10px 12px;background-color:${C.blueBg};border-radius:8px;font-size:13px;line-height:19px">${esc(coach)}</div>` : ""}`));
    T.push(`INSIGHT · ${m.insight.tag.toUpperCase()}\n${m.insight.title}\n${m.insight.lines.join("\n")}${coach ? `\n${coach}` : ""}`);
  }
  if (m.comingUp.length) {
    H.push(h2("Coming up") + card(m.comingUp.map((l) => `<div style="font-size:13px;line-height:20px;margin:0 0 6px">${esc(l)}</div>`).join("")));
    T.push(`COMING UP\n${m.comingUp.map((l) => `- ${l}`).join("\n")}`);
  }
  if (m.needsLook.length) {
    H.push(h2("Needs a look") + card(m.needsLook.map((n) => `<div style="font-size:13px;line-height:19px;margin:0 0 6px">${chip(n.tone === "warn" ? "check" : "note", n.tone)} ${esc(n.text)}</div>`).join("") + (m.needsLookMore ? small(`${m.needsLookMore} more in the app's Data health.`) : "")));
    T.push(`NEEDS A LOOK\n${m.needsLook.map((n) => `- ${n.text}`).join("\n")}`);
  }
  H.push(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0 4px"><tr><td align="center"><a href="${APP_URL}" style="display:inline-block;background-color:${C.ink};color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:11px 22px;border-radius:10px">Open Life Ledger</a></td></tr></table>`);
  H.push(`<div style="font-size:11px;line-height:17px;color:${C.muted};text-align:center;padding:8px 10px 4px">Checked: ${esc(m.checks.join(" · "))}.<br>Facts from your own data. Not investment or tax advice; a CA or registered adviser should confirm before you act.</div>`);
  T.push(`Checked: ${m.checks.join(" · ")}.\nOpen the app: ${APP_URL}\nFacts from your own data. Not investment or tax advice.`);

  const subject = `Your day · ${dayName(today).slice(0, 3)} ${dShort(today)} · ${compact(m.netWorth)} (${Math.abs(m.delta) < 1000 ? "flat" : signed(m.delta)}) · ${m.actions.length ? plural(m.actions.length, "thing") + " to do" : "all clear"}`;
  return { subject, html: sealed(wrap(H.join(""), today).replace("<html><body", '<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body')), text: `LIFE LEDGER — ${dayName(today)} ${dateLong(today)}\n\n${T.join("\n\n")}`, kind: "brief", day: m };
}

module.exports = { renderDay, dayModel, monthChange, lastSaving, overdueBills, weekGoals, holdingsVsMarket, insightFor, actions, INSIGHTS };
