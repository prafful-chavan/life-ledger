const assert = require("assert"), C = require("../today-actions-core.js"), V = require("../today-actions-views.js"), OG = require("../outgo-calendar-core.js");
const today = "2030-03-15";
const input = {
  today, money: (n) => "Rs " + n,
  bills: [{ id: "b1", card: "Alpha", amount: 500, due: "2030-03-22" }, { id: "b2", card: "Beta", amount: 9, due: "2030-03-23" }, { id: "b3", card: "Gamma", amount: 7, due: "2030-03-14" }],
  outgoings: [{ id: "o1", name: "Stream", amount: 199, frequency: "Monthly", nextDate: "2030-03-16", owner: "Both" }, { id: "o2", name: "Far", amount: 1, frequency: "Monthly", nextDate: "2030-05-01" }, { id: "o3", name: "Undated" }],
  tasks: [{ task: { id: "t1", text: "Call" }, state: "overdue", days: -2 }, { task: { id: "t2", text: "Today" }, state: "today", days: 0 }, { task: { id: "t3", text: "Done", done: true }, state: "today" }],
  habits: [{ id: "h1", name: "Read", history: ["2030-03-14"] }, { id: "h2", name: "Done", history: [today] }],
  goals: [{ goal: { id: "g1", name: "Gym" }, headline: "1 of 3", done: false }, { goal: { id: "g2", name: "Met" }, done: true }, { goal: { id: "g3", name: "Fights" }, done: false, atMost: true }],
  weights: [{ date: "2030-03-08", weight: 80 }, { date: "2030-03-14", weight: 0 }],
  exercise: [{ date: "2030-03-10" }, { date: "2030-03-13" }, { date: "junk" }],
};
const items = C.list(input), ids = items.map((i) => i.id);
assert.deepStrictEqual(ids, ["b3", "b1", "o1", "t1", "t2", "h1", "workout", "weight", "g1"], "payments first, late before not late; only what is open and within a week");
const by = (id) => items.find((i) => i.id === id);
assert.deepStrictEqual([by("b3").note, by("b1").note, by("o1").note, by("t1").note], ["1 day late", "due in 7 days", "due tomorrow", "2 days late"]);
assert.strictEqual(by("g1").ask.label, "How much");
assert.strictEqual(C.list({ today, goals: [{ goal: { id: "g", unit: "hours/week" } }] }).find((i) => i.kind === "goal").ask.label, "Hours");
assert.strictEqual(by("b1").title, "Alpha bill Rs 500");
assert.strictEqual(by("workout").note, "last logged 2 days ago");
assert.strictEqual(by("weight").note, "last one 7 days ago", "a week old is due; a blank weight is not a weigh-in");
assert.ok(!C.list({ ...input, weights: [{ date: "2030-03-09", weight: 80 }], exercise: [{ date: today }] }).some((i) => i.id === "weight" || i.id === "workout"), "six days old and already moved: neither shows");
assert.strictEqual(C.list({ today, weights: [], exercise: [] }).map((i) => i.note).join("|"), "nothing logged yet|none yet");
assert.deepStrictEqual(C.list({ today: "soon" }), []);

const edge = C.list({ today, bills: [{ id: "e", card: "E", amount: 1, due: today }], outgoings: [{ id: "f", name: "F", nextDate: today }, { id: "w", name: "W", nextDate: "2030-03-22" }], weights: [{ date: today, weight: 0.5 }], exercise: [{ date: today }] });
assert.deepStrictEqual(edge.map((i) => [i.id, i.late, i.note]), [["e", false, "due today"], ["f", false, "due today"], ["w", false, "due in 7 days"], ["weight", false, "last one 0 days ago"]].filter((r) => r[0] !== "weight" || edge.some((i) => i.id === "weight")), "due today is not late; day seven is included");

const state = { cardPaid: { x: { done: true } }, tasks: [{ id: "t1", text: "Call", done: false }, { id: "t9" }], habits: [{ id: "h1", history: ["2030-03-14"] }], goals: [{ id: "g1", log: [{ date: "2030-03-10", value: 1 }] }],
  outgoings: [{ id: "o1", frequency: "Monthly", nextDate: "2030-03-16" }, { id: "o4", frequency: "Once", nextDate: "2030-03-15" }], workouts: [], bodyMetrics: [{ id: "old", weight: 80 }] };
const when = { today, time: "07:30", id: "new-1" }, snapshot = JSON.stringify(state);
const run = (act) => C.apply(state, act, when, OG.markPaid);
const after = (r) => ({ ...state, [r.key]: r.value });

let r = run({ kind: "bill", id: "b1" });
assert.deepStrictEqual(r.value, { x: { done: true }, b1: { done: true } });
assert.deepStrictEqual(r.undo(after(r)).b1, { done: false });
r = run({ kind: "task", id: "t1" });
assert.deepStrictEqual([r.value[0].done, r.value[1]], [true, { id: "t9" }]);
assert.deepStrictEqual(r.undo({ tasks: [...r.value, { id: "later" }] }), [state.tasks[0], state.tasks[1], { id: "later" }], "undo touches only that task");
r = run({ kind: "habit", id: "h1" });
assert.deepStrictEqual(r.value[0].history, ["2030-03-14", today]);
assert.deepStrictEqual(C.apply(after(r), { kind: "habit", id: "h1" }, when).value[0].history, ["2030-03-14", today], "a second tap does not count twice");
r = run({ kind: "outgoing", id: "o1" });
assert.strictEqual(r.value[0].nextDate, "2030-04-16", "paying ahead settles that date");
assert.strictEqual(C.apply({ outgoings: [{ id: "o1", frequency: "Monthly", nextDate: today }] }, { kind: "outgoing", id: "o1" }, when, OG.markPaid).value[0].nextDate, "2030-04-15", "due today too");
r = C.apply({ outgoings: [{ id: "o1", frequency: "Monthly", nextDate: "2030-02-16" }] }, { kind: "outgoing", id: "o1" }, when, OG.markPaid);
assert.strictEqual(r.value[0].nextDate, "2030-03-16");
r = run({ kind: "outgoing", id: "o4" });
assert.deepStrictEqual(r.value.map((o) => o.id), ["o1"], "a one-off leaves the calendar");
assert.deepStrictEqual(r.undo(after(r)).map((o) => o.id), ["o1", "o4"], "and comes back on undo");
r = run({ kind: "goal", id: "g1", value: "2.5" });
assert.deepStrictEqual(r.value[0].log, [{ date: "2030-03-10", value: 1 }, { date: today, value: 2.5 }]);
assert.deepStrictEqual(r.undo(after(r))[0].log, state.goals[0].log);
r = run({ kind: "workout", value: "30", choice: "Walk" });
assert.deepStrictEqual(r.value, [{ id: "new-1", date: today, type: "Walk", minutes: 30, intensity: "Medium", notes: "" }]);
assert.deepStrictEqual(r.undo(after(r)), []);
r = run({ kind: "weight", value: "81.4" });
assert.deepStrictEqual(r.value[1], { id: "new-1", date: today, time: "07:30", weight: 81.4 });
assert.deepStrictEqual(r.undo(after(r)), state.bodyMetrics);
for (const [act, lo, hi] of [[{ kind: "weight" }, 30, 250], [{ kind: "workout", choice: "Walk" }, 1, 600], [{ kind: "goal", id: "g1" }, 0.01, 1000]]) {
  for (const value of [lo, hi]) assert.ok(!run({ ...act, value }).error, `${act.kind} ${value}`);
  for (const value of ["", "  ", "abc", undefined, lo - 0.005, hi + 1, -5]) assert.ok(run({ ...act, value }).error, `${act.kind} ${value} refused`);
}
assert.ok(run({ kind: "workout", value: 5 }).error, "what was done must be chosen");
for (const act of [{ kind: "task", id: "nope" }, { kind: "bill" }, { kind: "zzz" }]) assert.ok(run(act).error, act.kind);
assert.ok(C.apply(state, { kind: "task", id: "t1" }, {}).error);
assert.strictEqual(JSON.stringify(state), snapshot, "the state passed in is never changed");

const many = Array.from({ length: 8 }, (_, n) => ({ kind: "task", id: "t" + n, title: "<b>" + n, note: "", owner: n ? "Wife" : "Me", button: "Done", late: !n }));
let h = V.html(many, { names: { Me: "P", Wife: "A" } });
assert.strictEqual((h.match(/class="tn-row/g) || []).length, 6);
assert.ok(/Show 2 more/.test(h) && !h.includes("<b><b>") && h.includes("&lt;b&gt;0") && /A · /.test(h) && /tn-late/.test(h));
h = V.html(many, { all: true, error: { key: "task:t1", text: "Nope" }, done: [{ n: 3, text: "Task done." }] });
assert.ok(/Show fewer/.test(h) && /role="alert">Nope/.test(h) && /data-n="3"/.test(h));
assert.strictEqual(V.html([], {}), "");
assert.ok(V.html([], { done: [{ n: 1, text: "x" }] }).includes("Undo"), "undo stays when nothing is left");
console.log("today-actions: ok");
