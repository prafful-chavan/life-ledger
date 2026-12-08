// The morning email: goals that are not money keep their own unit, and price ages do not depend on the machine's time zone.
const assert = require("assert"), test = require("node:test");
const S = require("../mcp/server.js"), A = require("../mcp/analysis.js");

const goals = [
  { name: "Weight", kind: "measure", unit: "kg", target: 70, current: 84, direction: "down", dueDate: "2030-12-31" },
  { name: "Study", kind: "measure", unit: "hours/week", target: 5, dueDate: "2030-12-31" },
  { name: "Side income", kind: "income", unit: "₹", target: 100000, dueDate: "2030-12-31" },
  { name: "House", target: 1000, saved: 100, dueDate: "2030-12-31" },
];

test("kg, hours and income goals are worded in their unit; a money goal stays money", async () => {
  const out = await S.TOOLS.find((t) => t.name === "goals").run({ goals });
  assert.equal(out[0].measured.headline, "84 kg now, target 70 kg");
  assert.equal(out[1].measured.headline, "0 h of 5 h this week");
  assert.equal(out[2].measured.headline, "Now ₹0 a month, target ₹1,00,000");
  assert.ok(out.slice(0, 3).every((g) => g.saved === undefined && g.target === undefined));
  assert.deepEqual([out[3].measured, out[3].saved, out[3].target], [undefined, 100, 1000]);
});

test("a share price stamped in Indian clock time is aged correctly, never negative", () => {
  const now = Date.parse("2026-12-08T13:37:00Z");   // 7:07 pm in India
  const f = A.freshness({ stocks: [{ priceDate: "08 Dec 2026, 06:37 PM" }], usstocks: [{ priceDate: "08 Dec 2026, 04:07 PM" }] }, now);
  assert.deepEqual([f.stocksHoursOld, f.usStocksHoursOld], [0.5, 3]);
});
