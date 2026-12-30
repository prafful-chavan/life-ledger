// The cloud run can hold a newer official NAV than the site the app reads: the older one must not come back.
const assert = require("assert");
global.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
global.document = { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} };
const { applyNavToRow } = require("../app.js");
const row = (navDate, latestNav = 50) => ({ units: 10, latestNav, navDate, prevNav: 49, navFetchedAt: 5, currentValue: 1 });
const got = { nav: 40, date: "31-12-2025", prevNav: 39, timestamp: 9 };
const use = (r) => { applyNavToRow(r, got); return [r.latestNav, r.navDate, r.prevNav, r.currentValue]; };
assert.deepStrictEqual(use(row("02-01-2026")), [50, "02-01-2026", 49, 500], "newer is kept, across a year end");
assert.deepStrictEqual(use(row("31-12-2025")), [40, "31-12-2025", 39, 400], "same day: the fetched one");
assert.deepStrictEqual(use(row("30-12-2025")), [40, "31-12-2025", 39, 400]);
assert.deepStrictEqual(use(row("", 50)), [40, "31-12-2025", 39, 400]);
assert.deepStrictEqual(use(row("02-01-2026", 0)), [40, "31-12-2025", 39, 400], "a date without a price keeps nothing");
console.log("mf-nav-newer tests passed"); process.exit(0);
