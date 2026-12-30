// The short "Your day" email: built only from the data pack. Made-up household throughout (no real data).
const assert = require("assert");
const D = require("../mcp/brief-v2.js");
const R = require("../mcp/brief-render.js");

const TODAY = "2026-03-16"; // a Monday
const fund = (name, owner, value, pp, extra = {}) => ({ name, owner, value, vsMarket1yPp: pp, gainPct: 10, verdict: "Doing well", call: "Hold — don't add now (stretched)", why: [], ...extra });
const pack = (over = {}) => ({
  brief: {
    asOf: TODAY, integrity: { ok: true, alerts: [] }, dataFreshness: { mutualFundsHoursOld: 2, stocksHoursOld: 3 },
    netWorth: {
      netWorth: 5000000, changeVsPrevious: { delta: -12000, split: { market: -11500, newMoney: 0, edits: -500 } },
      history: [{ date: "2026-02-20", netWorth: 4700000 }, { date: "2026-02-28", netWorth: 4800000 }, { date: "2026-03-02", netWorth: 4850000 }],
      weekly: [{ weekStart: "2026-03-16", from: "2026-03-15", to: "2026-03-16", change: -12000, market: -11500, newMoney: 0, edits: -500, split: true },
        { weekStart: "2026-03-09", from: "2026-03-08", to: "2026-03-15", change: 40000, market: -20000, newMoney: 60000, edits: 0, split: true }],
    },
    expenses: {
      trend: [{ month: "2025-12", spent: 50000, salary: 150000, savedPct: 66.7 }, { month: "2026-01", spent: 70000, salary: 150000, savedPct: 53.3 }, { month: "2026-02", spent: 40000, salary: 160000, savedPct: 75 }],
      biggestExpenses: [{ date: "2026-03-01", category: "Rent", amount: 20000, note: "Flat rent" }],
    },
    goals: [
      { name: "Car fund", target: 600000, saved: 150000, progressPct: 25, dueDate: "2027-03-16" },
      { name: "Trip", target: 200000, saved: 50000, progressPct: 25, dueDate: "2026-09-16" },
      { name: "Old goal", target: 100000, saved: 10000, progressPct: 10, dueDate: "2025-01-01" },
      { name: "Read", measured: { headline: "2 h of 3 h this week", done: false } },
      { name: "Walk", measured: { headline: "5 days of 5 days this week", done: true } },
      { name: "Check-ups", measured: { headline: "0 check-ups of 2 check-ups this year", done: false } },
    ],
  },
  funds: { rows: [fund("Alpha Flexi", "Me", 400000, 6), fund("Beta Midcap", "Wife", 300000, -4), fund("Tiny Fund", "Me", 5000, 40)] },
  stocks: { rows: [fund("Gamma ETF", "Me", 100000, 12)] },
  usStocks: { rows: [fund("Delta Inc", "Me", 50000, -9)] },
  sipThisMonth: { targetMe: 30000, targetWife: 20000, investedMe: 30000, investedWife: 0, monthElapsedPct: 50 },
  fitness: { body: { weightKg: 80, bodyFatPct: 22, weightChange: { vs365d: -3 }, stale: true, daysAgo: 40 }, sessions: { last7Days: 0, last30Days: 3, daysSinceLast: 9 }, steps: { avgLast14Days: 6000, daysLogged: 10, goal: 10000 } },
  milestones: { next: 6000000, previous: 4000000, toGo: 1000000, progressToNextPct: 50, monthsAtThatPace: 12 },
  taxPlan: {
    actions: [{ severity: "high", title: "File the revised return", why: "Two items differ. Fee-free until 31 Mar.", due: "2026-03-31", who: "Me" },
      { severity: "high", title: "Pay advance tax", why: "Last instalment.", due: "2026-03-20", who: null },
      { severity: "high", title: "Raise term cover", why: "Cover is below the guide.", due: null, who: "Me" }],
    savings: { couldSaveThisYear: 12000, couldSaveEveryYear: 50000, topMoves: [{ move: "Employer NPS", thisYear: 9000, everyYear: 40000, by: null }, { move: "Nothing", everyYear: 0 }] },
    deadlines: [{ date: "2026-03-31", inDays: 15, title: "Last day of the year; book gains" }],
  },
  calendar: [{ date: "2026-03-20", inDays: 4, what: "Advance tax instalment", kind: "tax" }, { date: "2026-03-31", inDays: 15, what: "Salary credit day", kind: "salary" }],
  cardNotices: [{ tone: "warn", kind: "overdue", text: "Alpha Card bill of ₹1,200 was due 10 Mar 2026, 6 days ago, and no payment shows yet." },
    { tone: "warn", kind: "overdue", text: "Beta Card bill of ₹3,400 was due 12 Mar 2026, 4 days ago, and no payment shows yet." },
    { tone: "info", kind: "statement", text: "New Gamma Card statement: ₹900." }],
  selfCheck: { taxCases: { total: 29, passed: 29 } },
  holdingsCheck: { checkedOn: "2026-03-15", source: "INDmoney", status: "ok", total: 10, matched: 10, gaps: [] },
  balanceSync: { checkedOn: "2026-03-15", status: "ok", updated: [], held: [] },
  lawWatch: { checkedOn: "2026-03-01", stale: false, changes: [] },
  ...over,
});
const strip = (h) => h.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/\s+/g, " ");

// month change: from the last value before the 1st of this month
assert.deepStrictEqual(D.monthChange(pack().brief.netWorth, TODAY), { from: "2026-02-28", change: 200000 });
assert.strictEqual(D.monthChange({ netWorth: 1, history: [{ date: "2026-03-05", netWorth: 1 }] }, TODAY), null, "no history before the month: no figure");
assert.deepStrictEqual(D.monthChange({ netWorth: 100, history: [{ date: "2026-03-01", netWorth: 90 }, { date: "2026-02-27", netWorth: 70 }, { date: "2026-02-28", netWorth: 80 }, { date: "2026-02-01", netWorth: 10 }] }, TODAY), { from: "2026-02-28", change: 20 }, "the 1st itself is this month; order of history does not matter");

// last finished month of saving, including across a new year
assert.deepStrictEqual(D.lastSaving(pack().brief.expenses, TODAY), { month: "2026-02", pct: 75, spent: 40000, salary: 160000 });
assert.strictEqual(D.lastSaving(pack().brief.expenses, "2026-01-10").month, "2025-12", "January looks back to December");
assert.strictEqual(D.lastSaving({ trend: [{ month: "2026-02", spent: 1, salary: 0, savedPct: 0 }] }, TODAY), null, "no salary: no saving rate");

// overdue bills become one action; other notices do not
assert.deepStrictEqual(D.overdueBills(pack()), [{ card: "Alpha Card", amount: 1200 }, { card: "Beta Card", amount: 3400 }]);
assert.deepStrictEqual(D.weekGoals(pack().brief.goals), { total: 2, done: 1 }, "only this-week goals count");

// holdings against the market, biggest first
const hv = D.holdingsVsMarket(pack());
assert.deepStrictEqual(hv.map((r) => r.name), ["Alpha Flexi", "Beta Midcap", "Gamma ETF", "Delta Inc", "Tiny Fund"]);
assert.strictEqual(hv.find((r) => r.name === "Delta Inc").market, "S&P 500");
assert.ok(!D.holdingsVsMarket({ funds: { rows: [fund("Sold Fund", "Me", 0, 50)] } }).length, "a holding worth nothing is left out");

// actions: deadlines first, the bills third, never more than three
{
  const a = D.actions(pack(), TODAY);
  assert.strictEqual(a.length, 3);
  assert.ok(/advance tax/i.test(a[0].title), "nearest deadline first: " + a[0].title);
  assert.ok(/revised return/.test(a[1].title));
  assert.strictEqual(a[2].title, "Check 2 card bills are paid");
  assert.ok(/Alpha Card ₹1,200, Beta Card ₹3,400/.test(a[2].why) && a[2].tag === "₹4,600 in all");
  const one = D.actions(pack({ cardNotices: [pack().cardNotices[0]], taxPlan: { actions: [] } }), TODAY);
  assert.strictEqual(one[0].title, "Check the Alpha Card bill is paid");
  assert.strictEqual(D.actions(pack({ cardNotices: [], taxPlan: { actions: [] } }), TODAY).length, 0);
}

// insights: one per day, rotating, with a fallback when a day's data is missing
{
  const tags = ["2026-03-15", "2026-03-16", "2026-03-17", "2026-03-18", "2026-03-19", "2026-03-20", "2026-03-21"].map((d) => D.insightFor(pack(), d).tag);
  assert.deepStrictEqual(tags, ["Week in numbers", "Your investments", "Spending", "Next goal", "Tax", "Health", "Milestone"]);
  const noFunds = pack({ funds: { rows: [] }, stocks: { rows: [] }, usStocks: { rows: [] } });
  assert.strictEqual(D.insightFor(noFunds, "2026-03-16").tag, "Spending", "Monday falls back when there is nothing to compare");
  const inv = D.INSIGHTS.invest(pack());
  assert.ok(inv.lines[0].startsWith("2 of 4 holdings of ₹25,000 or more beat their market") && /: 59% of the money\./.test(inv.lines[0]), inv.lines[0]);
  assert.ok(/Gamma ETF \(Prafful\), 12\.0 points ahead of the Nifty 50/.test(inv.lines[1]), "small holdings are left out: " + inv.lines[1]);
  assert.ok(/Delta Inc \(Prafful\), 9\.0 points behind the S&P 500/.test(inv.lines[2]));
  const wk = D.INSIGHTS.week(pack());
  assert.ok(/Markets −₹20,000 · new money \+₹60,000/.test(wk.lines[1]) && /down week/.test(wk.lines[2]), "a full week, not today's partial one");
  const sp = D.INSIGHTS.spend(pack(), TODAY);
  assert.ok(/February: spent ₹40,000 of ₹1,60,000 salary, so 75% was saved/.test(sp.lines[0]));
  assert.ok(/below your 2-month average spend of ₹60,000 by ₹20,000/.test(sp.lines[1]), sp.lines[1]);
  const g = D.INSIGHTS.goals(pack(), TODAY);
  assert.ok(g.title.endsWith("Trip") && /needs ₹21,429 a month for 7 months/.test(g.lines[1]), "the nearest goal not yet past due: " + g.lines[1]);
  const t = D.INSIGHTS.tax(pack());
  assert.strictEqual(t.lines.length, 2, "moves worth nothing are left out");
  const h = D.INSIGHTS.health(pack());
  assert.ok(/80 kg, down 3 kg in a year, body fat 22%\. Last weighed 40 days ago\./.test(h.lines[0]), h.lines[0]);
  assert.ok(/9 days ago; 3 sessions in 30 days/.test(h.lines[1]) && /6,000 a day/.test(h.lines[2]));
  assert.strictEqual(D.INSIGHTS.health(pack({ fitness: { body: {}, sessions: {}, steps: { avgLast14Days: 9000, daysLogged: 1 } } })), null);
}

// the whole email
{
  const r = D.renderDay(pack(), { now: TODAY });
  const txt = strip(r.html);
  assert.strictEqual(r.subject, "Your day · Mon 16 Mar · ₹50 L (−₹12,000) · 3 things to do");
  assert.ok(R.intact(r.html), "sealed against being cut short");
  assert.ok(/<meta charset="utf-8">/.test(r.html), "declares its encoding");
  assert.ok(/Net worth down ₹12,000 today on markets · 3 things to do · no exercise for 9 days\./.test(txt), "verdict");
  assert.ok(/WEALTH ₹50 L −₹12,000 today · \+₹2 L this month/i.test(txt), "wealth tile");
  assert.ok(/SAVED IN FEBRUARY 75% ₹1,20,000 left of January's salary, ₹1,60,000/i.test(txt));
  assert.ok(/INVESTED THIS MONTH ₹30,000 of ₹50,000 target · 50% of month gone/i.test(txt));
  assert.ok(/Health 80 kg 0 workouts this week · last 9d ago · weighed 40d ago/.test(txt), "stale weight is said out loud");
  const one = strip(D.renderDay(pack({ fitness: { body: { weightKg: 80 }, sessions: { last7Days: 1, last30Days: 3, daysSinceLast: 0 } } }), { now: TODAY }).html);
  assert.ok(/1 workout this week/.test(one) && !/1 workouts/.test(one), "one workout is not 'workouts'");
  const none = strip(D.renderDay(pack({ fitness: { body: {}, sessions: { last7Days: 1, last30Days: 3 }, steps: {} } }), { now: TODAY }).html);
  assert.ok(!/1 sessions/.test(none), "one session is not 'sessions'");
  assert.ok(/Your investments/.test(txt), "Monday's insight");
  assert.ok(/Life goals this week: 1 of 2 met so far/.test(txt));
  assert.strictEqual((txt.match(/20 Mar \(in 4 days\)/g) || []).length, 1, "a date listed twice is shown once");
  assert.ok(!/Salary credit/.test(txt), "salary day is not a to-do date");
  assert.ok(!/bill of ₹1,200 was due/.test(txt), "bills are an action, not a repeated notice");
  assert.ok(/Checked: tax rules 29\/29 · holdings 10\/10 with INDmoney \(15 Mar\) · prices fresh/.test(txt));
  assert.ok(!/don't add|hold —|sell |buy more/i.test(txt), "no buy or sell calls in the short email");
  assert.ok(/LIFE LEDGER — Monday 16 Mar 2026/.test(r.text) && /DO TODAY\n1\. Pay advance tax/.test(r.text), "plain-text copy");
  assert.ok(r.html.length < 25000, "short: " + r.html.length);
}
// a fully calm day
{
  const calm = D.renderDay(pack({ cardNotices: [], taxPlan: { actions: [], savings: {}, deadlines: [] }, calendar: [], fitness: { body: { weightKg: 70 }, sessions: { last7Days: 3, daysSinceLast: 0, last30Days: 12 } },
    brief: { ...pack().brief, netWorth: { ...pack().brief.netWorth, changeVsPrevious: { delta: 400 } } } }), { now: TODAY });
  assert.ok(/· all clear$/.test(calm.subject) && /\(flat\)/.test(calm.subject), calm.subject);
  assert.ok(/Net worth flat today · nothing urgent to do · 75% of February's salary saved\./.test(strip(calm.html)));
  assert.ok(!/DO TODAY/.test(calm.text));
}
// a data alert still replaces everything
{
  const bad = pack(); bad.brief.integrity = { ok: false, alerts: [{ level: "critical", topic: "duplicates", text: "Holdings counted twice." }] };
  assert.ok(/DATA ALERT/.test(D.renderDay(bad, { now: TODAY }).subject));
}
// the coach note is escaped
assert.ok(/&lt;b&gt;Keep going&lt;\/b&gt;/.test(D.renderDay(pack(), { now: TODAY, notes: { coach: "<b>Keep going</b>" } }).html));

// ── "Invested this month" is everything invested by both of you, set against what was earned ──
{
  const inv = { month: "2026-03", monthLabel: "Mar", mf: 120000, shares: 20000, us: 8500, total: 148500, earned: { month: "2026-02", me: 190000, wife: 57000, total: 247000 }, notes: [] };
  const tile = (i, extra) => D.dayModel({ ...pack(), investedThisMonth: i, ...extra }, TODAY).tiles.find((t) => t.key === "invested");
  const t = tile(inv);
  assert.strictEqual(t.big, "₹1.49 L", "the big number is the all-classes total, not mutual funds alone");
  assert.ok(/60% of the ₹2\.47 L earned in February/.test(t.sub), t.sub);
  assert.ok(/mutual funds ₹1\.2 L · shares ₹20,000 · US ₹8,500/.test(t.sub), t.sub);
  assert.strictEqual(tile({ ...inv, us: null, total: 140000 }).sub.includes("US"), false, "an untracked class is left out of the line, not shown as zero");
  assert.ok(/share buys not loaded since 25 Feb$/.test(tile({ ...inv, sharesTradesThrough: "2026-02-25" }).sub), "says when the share trades stop, instead of a quiet zero");
  assert.ok(!/not loaded/.test(tile({ ...inv, sharesTradesThrough: "2026-03-10" }).sub), "no warning when this month's trades are loaded");
  assert.strictEqual(tile({ ...inv, mf: 0, shares: 0, us: 0, total: 0, earned: null }).big, "₹0");
  assert.strictEqual(tile({ ...inv, mf: 0, shares: 0, us: 0, total: 0, earned: null }).sub, "nothing invested yet");
  // with no combined number in the pack the old mutual-fund-only tile still works
  assert.strictEqual(D.dayModel(pack(), TODAY).tiles.find((x) => x.key === "invested").big, "₹30,000");
}


// trade files: a gap between holdings and broker trades is listed first under "Needs a look"
{
  const withGap = D.dayModel({ ...pack(), tradeGaps: ["Asha, BrokerA: add the trade file. AAA 2 more held than bought in the files."] }, TODAY);
  assert.strictEqual(withGap.needsLook[0].text, "Trade file needed. Asha, BrokerA: add the trade file. AAA 2 more held than bought in the files.");
  assert.strictEqual(withGap.needsLook[0].tone, "warn");
}
console.log("brief-v2: ok");
