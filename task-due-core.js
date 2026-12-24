/**
 * Life Ledger — when a to-do is due (pure; no DOM, no network, no clock: today is passed in).
 *
 *   dueOf(task, today)            → { state: "none"|"overdue"|"today"|"soon"|"later", days }   days = whole days from today (negative = late)
 *   focusTasks(tasks, today, max) → the open tasks to put in front of you today: the oldest overdue first, then today's. Done tasks never.
 *
 * A task with no valid date is "none". "soon" is within the next 7 days.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LifeLedgerTaskDue = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const ISO = /^\d{4}-\d{2}-\d{2}/;
  const dayNumber = (s) => {
    const m = ISO.test(String(s || "")) ? String(s).slice(0, 10) : null;
    if (!m) return null;
    const t = Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1, +m.slice(8, 10));
    const back = new Date(t).toISOString().slice(0, 10);
    return back === m ? t / 86400000 : null;   // rejects 2026-02-30
  };
  function dueOf(task, today) {
    const a = dayNumber(task && task.date), b = dayNumber(today);
    if (a == null || b == null) return { state: "none", days: null };
    const days = Math.round(a - b);
    return { state: days < 0 ? "overdue" : days === 0 ? "today" : days <= 7 ? "soon" : "later", days };
  }
  function focusTasks(tasks, today, max) {
    const cap = Number.isInteger(max) && max > 0 ? max : 3;
    const open = (Array.isArray(tasks) ? tasks : []).filter((t) => t && !t.done).map((t) => ({ t, d: dueOf(t, today) }));
    const late = open.filter((x) => x.d.state === "overdue").sort((x, y) => x.d.days - y.d.days);
    const now = open.filter((x) => x.d.state === "today");
    return [...late, ...now].slice(0, cap).map((x) => ({ task: x.t, ...x.d }));
  }
  return { dueOf, focusTasks };
});
