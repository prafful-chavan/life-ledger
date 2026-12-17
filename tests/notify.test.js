// Which phone notifications are due. A made-up household.
const assert = require("assert");
const N = require("../mcp/notify.js");
const T = "2026-10-14"; // a Wednesday with no fixed deadline within two weeks
const run = (state, today = T, hour = 9, sent = {}) => N.plan({ state, today, hour, sent });

assert.deepStrictEqual(run({}), { messages: [], keys: [] });
assert.deepStrictEqual(run(null), { messages: [], keys: [] });

const out = (nextDate) => ({ outgoings: [{ id: "o1", name: "Rent ₹25,000", nextDate, amount: 25000 }] });
assert.deepStrictEqual(run(out("2026-10-15")).messages, [{ title: "Rent … is due tomorrow", body: "Mark it paid once done.", tag: "due" }]);
assert.strictEqual(run(out("2026-10-14")).messages[0].title, "Rent … is due today");
assert.strictEqual(run(out("2026-10-13")).messages[0].title, "Rent … was due yesterday");
assert.deepStrictEqual(run(out("2026-10-16")).messages, []);
assert.deepStrictEqual(run(out("2026-10-12")).messages, [], "not a daily nag");
const first = run(out("2026-10-15"));
assert.deepStrictEqual(run(out("2026-10-15"), T, 21, { [first.keys[0]]: T }).messages, [], "said once");

const card = (due) => ({ cardBills: [{ id: "b1", card: "Demo Card", owner: "Me", due, amount: 1234, date: "2026-10-01", statementDate: "2026-10-01" }] });
const titles = (s, today) => run(s, today).messages.map((m) => m.title);
assert.deepStrictEqual(titles(card("2026-10-15"), T), [], "not before the due date");
assert.deepStrictEqual(titles(card("2026-10-14"), T), [], "not on the due date: paid then on purpose");
assert.deepStrictEqual(titles(card("2026-10-13"), T), ["Demo Card bill is past due"]);
assert.strictEqual(run(card("2026-10-13")).messages[0].body, "Prafful · 1 day late");
const k = (today) => run(card("2026-10-13"), today).keys[0];
assert.strictEqual(k("2026-10-14"), k("2026-10-16"), "one reminder per three days");
assert.notStrictEqual(k("2026-10-16"), k("2026-10-17"));

const task = { tasks: [{ id: "t1", text: "Call bank about 123456789012", date: T }, { id: "t2", text: "old", date: "2026-01-01" }, { id: "t3", text: "done", date: T, done: true }] };
assert.deepStrictEqual(run(task).messages, [{ title: "To-do due today", body: "Call bank about …", tag: "due" }]);

const two = run({ ...task, ...out("2026-10-15") });
assert.strictEqual(two.messages.length, 1, "several things make one message");
assert.strictEqual(two.messages[0].title, "2 things need you");
assert.strictEqual(two.keys.length, 2);

const tax = run({}, "2026-12-17");
assert.strictEqual(tax.messages[0].title, "Tax deadline in 14 days");
assert.match(tax.messages[0].body, /FY 2025-26/);
assert.ok(!/₹/.test(tax.messages[0].body));
assert.deepStrictEqual(run({}, "2026-12-18").messages, [], "only on set days before");

// which days before a fixed deadline (31 Dec) or a policy renewal
const daysSaid = (state, date, match) => { const got = []; for (let n = 20; n >= -1; n--) { const d = new Date(Date.parse(date) - n * 86400000).toISOString().slice(0, 10); if (N.items(state, d).some((i) => match.test(i.title + i.body))) got.push(n); } return got; };
assert.deepStrictEqual(daysSaid({}, "2026-12-31", /FAST-DS/), [14, 7, 3, 1, 0]);
const policy = { insurance: [{ policyName: "Demo Term", person: "Me", nextDue: "2026-11-20" }] };
assert.deepStrictEqual(daysSaid(policy, "2026-11-20", /Demo Term/), [7, 1, 0]);
assert.deepStrictEqual(run(policy, "2026-11-19").messages, [{ title: "Demo Term renewal (Me)", body: "Due tomorrow.", tag: "due" }]);

const friday = "2026-10-16";
assert.deepStrictEqual(run({}, friday, 9).messages, []);
assert.deepStrictEqual(run({}, friday, 21).messages.map((m) => m.tag), ["trades"]);
assert.deepStrictEqual(run({}, friday, 20).keys, ["trades:" + friday], "from 8 pm, remembered so it is said once");
assert.deepStrictEqual(run({}, friday, 21, { ["trades:" + friday]: friday }).messages, []);
assert.deepStrictEqual(run({}, T, 21).messages, [], "Fridays only");

assert.strictEqual(N.hide("Pay Rs. 2,500 or INR 3 lakh today"), "Pay … or … today");
console.log("notify: ok");
