/**
 * Life Ledger — "Do it now": what can be finished from Today, and the change each tap makes (pure; no DOM, no clock).
 *
 *   list(input)                      → [{ kind, id, title, note, owner, late, button, ask? }]  only what is really open
 *   apply(state, act, when)          → { key, message, undo(state) → value }  and the new value in `value`, or { error }
 *
 * Nothing is filled in for the person: a weight, minutes or a count is what they typed, and out-of-range input is refused.
 * Undo puts back only what that tap changed, so anything else that changed meanwhile is left alone.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LifeLedgerTodayActions = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const SOON = 7, WEIGH_EVERY = 7;
  const ORDER = { bill: 0, outgoing: 0, task: 1, habit: 2, workout: 3, weight: 3, goal: 4 };   // money first: it is the one that costs to miss
  const UNIT = { "hours/week": "Hours", "days/week": "Days", "count/month": "Count", "count/year": "Count", "check-ups/year": "Check-ups" };
  const arr = (v) => (Array.isArray(v) ? v : []);
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const day = (s) => (ISO.test(String(s || "").slice(0, 10)) ? Date.parse(String(s).slice(0, 10) + "T00:00:00Z") / 86400000 : NaN);
  const whenText = (days) => (days < 0 ? `${-days} day${days === -1 ? "" : "s"} late` : days === 0 ? "due today" : days === 1 ? "due tomorrow" : `due in ${days} days`);
  const latest = (rows) => arr(rows).reduce((a, r) => (r && day(r.date) > day(a) || (r && !a && ISO.test(String(r.date).slice(0, 10))) ? String(r.date).slice(0, 10) : a), "");

  /**
   * input: today, money(n), bills (unpaid card bills), outgoings, outgoingsMarkable(item) → boolean, tasks (focus list: { task, state, days }),
   * habits, goals (periodic: { goal, headline, done, atMost }), weights (bodyMetrics), exercise (dated activities)
   */
  function list(input) {
    const i = input || {}, today = i.today, t = day(today), money = typeof i.money === "function" ? i.money : (n) => "₹" + n;
    if (Number.isNaN(t)) return [];
    const out = [];
    for (const b of arr(i.bills)) {
      const days = day(b.due) - t;
      if (b && b.id && days <= SOON) out.push({ kind: "bill", id: b.id, title: `${b.card} bill ${money(b.amount)}`, note: whenText(days), owner: b.owner || "Me", late: days < 0, button: "Mark paid" });
    }
    for (const o of arr(i.outgoings)) {
      const days = o ? day(o.nextDate) - t : NaN;
      if (days <= SOON) out.push({ kind: "outgoing", id: o.id, title: `${o.name} ${Number(o.amount) > 0 ? money(Number(o.amount)) : ""}`.trim(), note: whenText(days), owner: o.owner || "Me", late: days < 0, button: "Mark paid" });
    }
    for (const f of arr(i.tasks)) if (f && f.task && !f.task.done) out.push({ kind: "task", id: f.task.id, title: f.task.text, note: f.state === "overdue" ? whenText(f.days) : "due today", owner: f.task.owner || "", late: f.state === "overdue", button: "Done" });
    for (const h of arr(i.habits)) if (h && h.id && !arr(h.history).includes(today)) out.push({ kind: "habit", id: h.id, title: h.name, note: "not logged today", owner: h.owner || "Me", late: false, button: "Log today" });
    for (const g of arr(i.goals)) if (g && g.goal && !g.done && !g.atMost) out.push({ kind: "goal", id: g.goal.id, title: g.goal.name, note: g.headline, owner: g.goal.owner || "", late: false, button: "Log", ask: { type: "number", label: UNIT[g.goal.unit] || "How much", step: "0.5" } });
    const moved = latest(i.exercise);
    if (moved !== today) out.push({ kind: "workout", id: "workout", title: "Exercise", note: moved ? `last logged ${t - day(moved)} day${t - day(moved) === 1 ? "" : "s"} ago` : "nothing logged yet", owner: "Me", late: false, button: "Log", ask: { type: "number", label: "Minutes", step: "5", choices: ["Walk", "Cycling", "Strength", "Run", "Other Activity"] } });
    const weighed = latest(arr(i.weights).filter((w) => w && Number(w.weight) > 0));
    if (!weighed || t - day(weighed) >= WEIGH_EVERY) out.push({ kind: "weight", id: "weight", title: "Weigh-in", note: weighed ? `last one ${t - day(weighed)} days ago` : "none yet", owner: "Me", late: false, button: "Save", ask: { type: "number", label: "kg", step: "0.1" } });
    return out.sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || Number(b.late) - Number(a.late));
  }

  const inRange = (v, lo, hi) => { const n = typeof v === "string" && v.trim() === "" ? NaN : Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };

  /** when: { today: "YYYY-MM-DD", time: "HH:MM", id: a fresh id }. markPaid: the outgoing calendar's own rule. */
  function apply(state, act, when, markPaid) {
    const s = state || {}, { kind, id } = act || {}, today = when && when.today;
    if (!ISO.test(String(today))) return { error: "No date." };
    const gone = { error: "That item is no longer there." };
    const edit = (key, change, message) => {   // change one record of a list; undo restores just that record
      const rows = arr(s[key]), was = rows.find((r) => r.id === id);
      if (!was) return gone;
      const next = change(was);
      return { key, message, value: next ? rows.map((r) => (r.id === id ? next : r)) : rows.filter((r) => r.id !== id),
        undo: (now) => (next ? arr(now[key]).map((r) => (r.id === id ? was : r)) : [...arr(now[key]).filter((r) => r.id !== id), was]) };
    };
    const add = (key, row, message) => ({ key, message, value: [...arr(s[key]), row], undo: (now) => arr(now[key]).filter((r) => r.id !== row.id) });

    if (kind === "bill") {
      if (!id) return gone;
      return { key: "cardPaid", message: "Marked as paid.", value: { ...(s.cardPaid || {}), [id]: { done: true } }, undo: (now) => ({ ...(now.cardPaid || {}), [id]: { done: false } }) };
    }
    if (kind === "task") return edit("tasks", (r) => ({ ...r, done: true }), "Task done.");
    if (kind === "habit") return edit("habits", (r) => ({ ...r, history: arr(r.history).includes(today) ? r.history : [...arr(r.history), today] }), "Logged for today.");
    if (kind === "outgoing") {
      let msg = "Marked paid.";
      return edit("outgoings", (r) => { // paying one that is due today or later settles that date, so the next one is looked for from the day after it
        const paidAhead = day(r.nextDate) >= day(today);
        const m = markPaid(r, paidAhead ? new Date((day(r.nextDate) + 1) * 86400000).toISOString().slice(0, 10) : today); msg = m.done ? "Marked paid. Nothing more is due." : `Marked paid. Next due ${m.nextDate}.`; return m.done ? null : { ...r, nextDate: m.nextDate }; }, "Marked paid.");
    }
    if (kind === "goal") {
      const v = inRange(act.value, 0.01, 1000);
      if (v == null) return { error: "Enter a number above 0." };
      return edit("goals", (r) => ({ ...r, log: [...arr(r.log), { date: today, value: v }] }), `Logged ${v}.`);
    }
    if (kind === "workout") {
      const v = inRange(act.value, 1, 600);
      if (v == null) return { error: "Enter the minutes, 1 to 600." };
      if (!act.choice) return { error: "Choose what you did." };
      return add("workouts", { id: when.id, date: today, type: String(act.choice), minutes: v, intensity: "Medium", notes: "" }, `${v} minutes logged.`);
    }
    if (kind === "weight") {
      const v = inRange(act.value, 30, 250);
      if (v == null) return { error: "Enter your weight in kg, 30 to 250." };
      return add("bodyMetrics", { id: when.id, date: today, time: when.time || "00:00", weight: v }, `Weight ${v} kg saved.`);
    }
    return { error: "Unknown action." };
  }

  return { SOON, WEIGH_EVERY, list, apply };
});
