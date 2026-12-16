const assert = require("assert"), Q = require("../render-queue.js");
const log = [], turns = [], errors = [];
const q = Q.create({ defer: (f) => turns.push(f), onError: (e, view) => errors.push([e.message, view]) });
const job = (view, name, fail) => ({ view, draw: () => { log.push(name); if (fail) throw new Error("x " + name); } });
const jobs = [job("a", "a1"), job("b", "b1"), job("c", "c1", true), job("a", "a2"), job("b", "b2"), job("d", "d1")];

q.render(jobs, "a");
assert.deepStrictEqual(log, ["a1", "a2"], "only the open screen is drawn at once, in order");
assert.strictEqual(q.pending(), 4);
assert.strictEqual(turns.length, 1, "one turn booked at a time");
turns.shift()();
assert.deepStrictEqual(log, ["a1", "a2", "b1"], "one hidden job per turn");
assert.strictEqual(turns.length, 1);
q.flush("b");
assert.deepStrictEqual(log, ["a1", "a2", "b1", "b2"], "a screen about to be shown is completed now");
q.flush("b");
assert.strictEqual(log.length, 4, "nothing is drawn twice");
while (turns.length) turns.shift()();
assert.deepStrictEqual(log, ["a1", "a2", "b1", "b2", "c1", "d1"], "a failing job does not stop the next");
assert.deepStrictEqual(errors, [["x c1", "c"]]);
assert.strictEqual(q.pending(), 0);

log.length = 0;
q.render(jobs, "a");
q.render([job("a", "n1"), job("b", "n2")], "a");
assert.strictEqual(turns.length, 1, "a second render does not book a second turn");
while (turns.length) turns.shift()();
assert.deepStrictEqual(log, ["a1", "a2", "n1", "n2"], "a newer render replaces what was waiting");

log.length = 0;
q.render([job("a", "only")], "a");
assert.strictEqual(turns.length, 0, "nothing hidden, nothing booked");
q.render([job("z", "later")], "a");
assert.strictEqual(turns.length, 1);
console.log("render-queue: ok");
