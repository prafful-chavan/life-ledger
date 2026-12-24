// Task due dates: overdue / today / soon / later, and which open tasks go in front of you today.
const assert = require("assert");
const D = require("../task-due-core.js");
const T = "2026-12-16";
assert.deepStrictEqual(D.dueOf({ date: "2026-12-16" }, T), { state: "today", days: 0 });
assert.deepStrictEqual(D.dueOf({ date: "2026-12-15" }, T), { state: "overdue", days: -1 });
assert.deepStrictEqual(D.dueOf({ date: "2026-06-02" }, T), { state: "overdue", days: -197 });
assert.deepStrictEqual(D.dueOf({ date: "2026-12-17" }, T), { state: "soon", days: 1 });
assert.deepStrictEqual(D.dueOf({ date: "2026-12-23" }, T), { state: "soon", days: 7 }, "7 days out is still soon");
assert.deepStrictEqual(D.dueOf({ date: "2026-12-24" }, T), { state: "later", days: 8 });
assert.deepStrictEqual(D.dueOf({ date: "2027-01-01" }, "2026-12-31"), { state: "soon", days: 1 }, "across a year end");
assert.deepStrictEqual(D.dueOf({ date: "2026-12-16T09:00:00Z" }, T), { state: "today", days: 0 }, "a time on the date is ignored");
for (const bad of [{}, { date: "" }, { date: "soon" }, { date: "2026-02-30" }, { date: null }, null, undefined]) assert.deepStrictEqual(D.dueOf(bad, T), { state: "none", days: null });
assert.deepStrictEqual(D.dueOf({ date: "2026-12-16" }, "nope"), { state: "none", days: null });
const tasks = [
  { id: "a", text: "late old", date: "2026-06-02" }, { id: "b", text: "late new", date: "2026-12-10" }, { id: "c", text: "today", date: "2026-12-16" },
  { id: "d", text: "done late", date: "2026-06-01", done: true }, { id: "e", text: "later", date: "2027-02-01" }, { id: "f", text: "no date" },
  { id: "g", text: "soon", date: "2026-12-18" },
];
assert.deepStrictEqual(D.focusTasks(tasks, T).map((x) => x.task.id), ["a", "b", "c"], "oldest overdue first, then today; no done, later, soon or undated");
assert.deepStrictEqual(D.focusTasks(tasks, T, 2).map((x) => x.task.id), ["a", "b"], "the cap cuts from the end");
assert.deepStrictEqual(D.focusTasks(tasks, T).map((x) => x.state), ["overdue", "overdue", "today"]);
assert.strictEqual(D.focusTasks(tasks, T)[0].days, -197);
assert.deepStrictEqual(D.focusTasks([], T), []); assert.deepStrictEqual(D.focusTasks(null, T), []); assert.deepStrictEqual(D.focusTasks(tasks, "bad"), []);
assert.strictEqual(D.focusTasks(tasks, T, 0).length, 3, "a bad cap falls back to 3");
console.log("task-due-core: ok");
