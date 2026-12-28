const test = require("node:test"), assert = require("node:assert/strict");
const { buildMail, FAILED } = require("../mcp/statements-report.js");
const ok = { file: "idfc-card-a.txt", card: "IDFC FIRST Select", date: "2026-01-24", status: "new", closing: 1200, problems: [] };

test("no email when every statement loaded or was already there", () => {
  assert.equal(buildMail({ report: [ok, { ...ok, status: "same" }], opened: [{ source: "idfc-card", opened: true }] }), null);
  assert.equal(buildMail(), null);
});
test("a PDF that stayed locked is named", () => {
  const m = buildMail({ report: [ok], opened: [{ source: "sbi-card", opened: false }, { source: "idfc-card", opened: true }] });
  assert.match(m.subject, /1 statement not in the app/);
  assert.match(m.text, /SBI card: the locked PDF could not be opened/);
  assert.match(m.text, /Loaded without a problem:\n- IDFC FIRST Select, 24 Jan 2026: ₹1,200/);
});
test("every kind of failure is reported, with the reason", () => {
  for (const status of FAILED) {
    const m = buildMail({ report: [{ file: "icici-card-b.txt", status, problems: ["odd layout"] }] });
    assert.match(m.text, /ICICI card: .+ \(odd layout\)\./, status); assert.doesNotMatch(m.text, /undefined/);
  }
});
test("overdue statements are reported, and both kinds are counted", () => {
  const m = buildMail({ report: [{ file: "x", status: "gap", card: "YES", date: "2026-02-19" }], late: [{ card: "ICICI", last: "2026-01-20", expected: "2026-02-20" }] });
  assert.match(m.subject, /2 statements not/); assert.match(m.text, /ICICI: no statement since 20 Jan 2026; the next was expected about 20 Feb 2026/);
});
test("a dry run never claims to have loaded anything; long numbers and markup are kept out", () => {
  const m = buildMail({ wrote: false, report: [ok, { file: "yes-card-c.txt", status: "bad", problems: ["<b>1234567890</b>"] }] });
  assert.doesNotMatch(m.text, /Loaded without/); assert.doesNotMatch(m.text + m.html, /1234567890/); assert.match(m.html, /&lt;b&gt;/);
});
