// The Today panel on Home: draws the morning email's day model as it is. Made-up household (no real data).
const assert = require("assert");
const V = require("../today-views.js");
const D = require("../mcp/brief-v2.js");

const model = {
  v: 1, asOf: "2026-03-16", verdict: "Net worth down ₹12,000 today on markets · 2 things to do", netWorth: 5000000, delta: -12000,
  tiles: [{ key: "wealth", label: "Wealth", big: "₹50 L", sub: "−₹12,000 today", tone: null }, { key: "saved", label: "Saved in February", big: "75%", sub: "₹1,20,000 of ₹1,60,000 salary", tone: "good" },
    { key: "invested", label: "Invested this month", big: "₹30,000", sub: "of ₹50,000 target", tone: "warn" }, { key: "health", label: "Health", big: "80 kg", sub: "weighed 40d ago", tone: "nonsense" }, { key: "x", label: "Fifth", big: "1", sub: "" }],
  actions: [{ title: "Pay advance tax", why: "Last instalment.", tag: "by 20 Mar", tone: "bad" }, { title: "<img src=x onerror=alert(1)>", why: "", tag: "", tone: "warn" }, { title: "" }],
  insight: { tag: "Your investments", title: "How your money did", lines: ["2 of 4 beat the market.", 7] },
  comingUp: ["20 Mar (in 4 days): Advance tax", "", null], needsLook: [{ tone: "warn", text: "Prices are 40 hours old." }], needsLookMore: 2, checks: ["tax rules 29/29", "prices fresh"],
};
const run = (day) => ({ checkedOn: "2026-03-16", status: "sent", kind: "brief", subject: "s", htmlChars: 1, day });
const text = (h) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

// nothing to show: no receipt, an old receipt without a model, a wrong version, a broken date or no verdict
for (const r of [null, undefined, {}, { checkedOn: "2026-03-16" }, run(null), run({ ...model, v: 2 }), run({ ...model, asOf: "16 Mar" }), run({ ...model, verdict: "  " }), run("text")])
  assert.strictEqual(V.html(r, { today: "2026-03-16" }), "", JSON.stringify(r));
assert.strictEqual(V.usable(run(model)), model);

const h = V.html(run(model), { today: "2026-03-16", dateText: (iso) => "DATE:" + iso });
const t = text(h);
assert.ok(t.startsWith("Net worth down ₹12,000 today on markets · 2 things to do. From this morning's brief"), t.slice(0, 120));
assert.strictEqual((h.match(/class="td-tile[ "]/g) || []).length, 4, "at most four tiles");
assert.ok(/td-tile td-good"/.test(h) && /td-tile td-warn"/.test(h), "known tones become classes");
assert.ok(!/td-nonsense/.test(h), "an unknown tone is dropped");
assert.strictEqual((h.match(/class="td-act[ "]/g) || []).length, 2, "an action without a title is left out");
assert.ok(h.includes("&lt;img src=x onerror=alert(1)&gt;") && !/<img/.test(h), "text is escaped");
assert.ok(/Insight · Your investments/.test(t) && /2 of 4 beat the market\./.test(t) && !/\b7\b/.test(t.split("Coming up")[0].split("beat the market.")[1]), "only text lines in the insight");
assert.strictEqual((h.match(/<li(?! class)[ >]/g) || []).length, 1, "empty coming-up lines are left out");
assert.ok(/2 more in Data health\./.test(t));
assert.ok(/Checked: tax rules 29\/29 · prices fresh\. Facts from your own data, not advice\./.test(t));

// an earlier day's model says so
const old = V.html(run(model), { today: "2026-03-18", dateText: (iso) => "DATE:" + iso });
assert.ok(/td-asof td-old/.test(old) && /From the DATE:2026-03-16 brief\. Today's arrives with the morning email\./.test(text(old)));

// a calm day
assert.ok(/Nothing urgent/.test(V.html(run({ ...model, actions: [] }), { today: "2026-03-16" })));

// the real model from the email code draws cleanly: the email and the app read the same thing
{
  const pack = { brief: { asOf: "2026-03-16", netWorth: { netWorth: 100000, changeVsPrevious: { delta: 0 }, history: [] }, expenses: { trend: [] }, goals: [] }, selfCheck: { taxCases: { total: 3, passed: 3 } } };
  const m = D.dayModel(pack, "2026-03-16");
  assert.strictEqual(m.v, 1);
  assert.deepStrictEqual(m.tiles.map((x) => x.key), ["wealth", "saved", "invested", "health"]);
  const hh = V.html(run(m), { today: "2026-03-16" });
  assert.ok(/Net worth flat today · nothing urgent to do\./.test(text(hh)) && /Nothing urgent/.test(hh), text(hh).slice(0, 200));
  assert.ok(JSON.stringify(m).length < 6000, "small enough for the vault receipt");
}

console.log("today-views: ok");

// every card and line leads to the place that explains it, and nowhere when the words name none
{
  const T = require("../today-views.js"), A = require("assert");
  for (const [text, to] of [["Trade file needed. A holding", "finance:stocks"], ["The balance sync held back 2 values: Bank savings", "finance:banksaving"], ["Some Card bill of ₹1 is due", "cards"], ["Term cover is below the guide", "protection"],
    ["Revise the FY 2025-26 return", "tax"], ["Check the income-tax portal for notices", "tax"], ["Life goals this week: 0 of 8", "goals"], ["The next goal due: Emergency fund", "goals"], ["No workout for 9 days", "exercise"], ["2 tasks are overdue", "todo"], ["Your SIP is due", "finance:mutualfunds"], ["Returns look fine", ""], ["Call the plumber", ""]]) A.strictEqual(T.route(text), to, text);
  const run = { day: { v: 1, asOf: "2030-01-01", verdict: "ok", tiles: [{ key: "wealth", label: "Wealth", big: "1" }, { key: "saved", label: "S", big: "2" }, { key: "invested", label: "I", big: "3" }, { key: "health", label: "H", big: "4" }, { key: "x", label: "X", big: "5" }],
    actions: [{ title: "Revise the return" }, { title: "Call the plumber" }], comingUp: ["Life goals this week"], needsLook: [{ tone: "warn", text: "Trade file needed. A" }] } };
  const html = T.html(run, { today: "2030-01-01" });
  A.deepStrictEqual([...html.matchAll(/data-go="([^"]*)" role="button" tabindex="0"/g)].map((m) => m[1]), ["finance:networthhistory", "finance:income", "finance:mutualfunds", "exercise", "tax", "goals", "finance:stocks"]);
  A.strictEqual((html.match(/data-go=/g) || []).length, 7, "only what leads somewhere is marked");
  console.log("today links: ok");
}

// The Health tile takes the LIVE weigh-in: the saved morning model can predate a weigh-in made later the same day
{
  const base = run({ ...model, tiles: [{ key: "health", label: "Health", big: "83.9 kg", sub: "1 workout this week · last 5d ago · weighed 61d ago", tone: null }, { key: "wealth", label: "Wealth", big: "₹50 L" }] });
  const live = text(V.html(base, { today: "2026-03-16", health: { kg: 84.5, daysAgo: 0, tone: "bad" } }));
  assert.ok(/HEALTH|Health 84\.5 kg 1 workout this week · last 5d ago · weighed today/.test(live), live);
  assert.ok(!/83\.9/.test(live) && !/61d/.test(live), "the old weight and age are gone");
  assert.ok(/td-tile td-bad"/.test(V.html(base, { today: "2026-03-16", health: { kg: 84.5, daysAgo: 3, tone: "bad" } })), "overweight turns the tile red");
  assert.ok(/weighed 3d ago/.test(text(V.html(base, { today: "2026-03-16", health: { kg: 84.5, daysAgo: 3 } }))));
  // no live weight: the saved model is shown untouched; nonsense live data is ignored
  for (const bad of [undefined, null, {}, { kg: 0 }, { kg: "x" }]) assert.ok(/83\.9 kg/.test(text(V.html(base, { today: "2026-03-16", health: bad }))), JSON.stringify(bad));
  const noAge = text(V.html(run({ ...model, tiles: [{ key: "health", label: "Health", big: "80 kg", sub: "2 sessions" }] }), { today: "2026-03-16", health: { kg: 84.5, daysAgo: 0 } }));
  assert.ok(/84\.5 kg 2 sessions · weighed today/.test(noAge), noAge);
}
assert.ok(/Health 1 kg/.test(text(V.html(run({ ...model, tiles: [{ key: "health", label: "Health", big: "9 kg" }] }), { today: "2026-03-16", health: { kg: 1, daysAgo: 0 } }))), "any positive weight is used");
