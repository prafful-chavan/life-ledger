/**
 * Life Ledger — which phone notifications are due (pure: no network, no clock; today, hour and what was already sent are passed in).
 *
 *   plan({ state, today, hour, sent }) → { messages: [{ title, body, tag }], keys: [] }   keys = what to remember once sent
 *
 * Nothing shows an amount: the text is read on a lock screen. A card bill is raised only once it is past due
 * (the household pays on the due date on purpose), then again every third day while it stays unpaid.
 */
const Cards = require("../cards-core.js");
const { calendar } = require("./calendar.js");
const D = require("../task-due-core.js");

const arr = (v) => (Array.isArray(v) ? v : []);
const day = (s) => Date.parse(String(s || "").slice(0, 10) + "T00:00:00Z") / 86400000;
const hide = (s) => String(s || "").replace(/(₹|\bRs\.?|\bINR)\s?[\d,]+(\.\d+)?(\s?(lakh|crore|L|Cr|k)\b)?/gi, "…").replace(/\d{6,}/g, "…").trim();
const inDays = (n) => (n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`);
const NAME = { Me: "Prafful", Wife: "Archana" };

function items(state, today) {
  const t = day(today), out = [];
  const add = (key, title, body) => out.push({ key, title: hide(title), body: hide(body) });
  for (const b of Cards.summary(state, today).unpaid) {
    const late = t - day(b.due);
    if (b.status !== "overdue" || !(late >= 1)) continue;
    add(`card:${b.id}:${b.due}:${Math.floor((late - 1) / 3)}`, `${b.card} bill is past due`, `${NAME[b.owner] || b.owner || "Prafful"} · ${late} day${late === 1 ? "" : "s"} late`);
  }
  for (const o of arr(state.outgoings)) {
    const left = o ? day(o.nextDate) - t : NaN;
    if (left === 1 || left === 0 || left === -1) add(`out:${o.id}:${o.nextDate}:${left}`, `${o.name} ${left < 0 ? "was due yesterday" : "is due " + inDays(left)}`, "Mark it paid once done.");
  }
  for (const c of calendar(state, today, 14)) {
    const due = c.kind === "tax" ? [14, 7, 3, 1, 0] : c.kind === "renewal" ? [7, 1, 0] : [];
    if (!due.includes(c.inDays)) continue;
    const key = `cal:${c.date}:${c.what}:${c.inDays}`;
    if (c.kind === "tax") add(key, `Tax deadline ${inDays(c.inDays)}`, c.what);
    else add(key, c.what, `Due ${inDays(c.inDays)}.`);
  }
  for (const task of arr(state.tasks)) {
    if (task && !task.done && D.dueOf(task, today).state === "today") add(`task:${task.id}:${task.date}`, "To-do due today", task.text);
  }
  return out;
}

function plan({ state, today, hour, sent }) {
  const done = sent || {};
  const fresh = items(state || {}, today).filter((i) => !done[i.key]);
  const messages = [], keys = fresh.map((i) => i.key);
  if (fresh.length === 1) messages.push({ title: fresh[0].title, body: fresh[0].body, tag: "due" });
  else if (fresh.length > 1) messages.push({ title: `${fresh.length} things need you`, body: fresh.slice(0, 4).map((i) => i.title).join(" · "), tag: "due" });
  const friday = new Date(today + "T00:00:00Z").getUTCDay() === 5;
  if (friday && hour >= 20 && !done["trades:" + today]) {
    messages.push({ title: "Bought shares this week?", body: "Send the trade file so buy dates stay right.", tag: "trades" });
    keys.push("trades:" + today);
  }
  return { messages, keys };
}

module.exports = { plan, items, hide };
