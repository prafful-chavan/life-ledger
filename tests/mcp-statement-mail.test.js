const test = require("node:test"), assert = require("node:assert/strict");
const S = require("../mcp/statement-mail.js");

test("classify maps each sender and subject to a source", () => {
  assert.deepEqual(S.classify({ sender: "statement@idfcfirst.bank.in", subject: "Your FIRST Select Credit Card Statement" }), { source: "idfc-card", kind: "card" });
  assert.deepEqual(S.classify({ sender: "statement@idfcfirst.bank.in", subject: "Your Account Statement for the month of May 2026" }), { source: "idfc-bank", kind: "bank" });
  assert.equal(S.classify({ sender: "Statements@sbicard.com", subject: "Your CASHBACK SBI Card Monthly Statement -Dec 2026" }).source, "sbi-card");
  assert.equal(S.classify({ sender: "estatements@aubank.in", subject: "Your KOSMO Rupay Credit Card Statement -November 2026 is here!" }).source, "au-card");
});
test("classify ignores offers, alerts and broker statements", () => {
  assert.equal(S.classify({ sender: "statements@sbicard.com", subject: "Chargeback update" }), null);
  assert.equal(S.classify({ sender: "noreply@zerodha.com", subject: "Your contract note statement" }), null);
  assert.equal(S.classify({}), null);
});
test("passwords are built from the birth date and hints, best guess first", () => {
  const h = { dob: "1990-02-03", name: "Test Person", mobile: "9999998765" };
  assert.deepEqual(S.passwordCandidates("idfc-card", h), ["0302", "03021990"]);
  assert.equal(S.passwordCandidates("idfc-bank", h)[0], "03021990");
  assert.equal(S.passwordCandidates("icici-card", h)[0], "test0302");
  assert.equal(S.passwordCandidates("au-card", h)[0], "TEST0302");
  assert.equal(S.passwordCandidates("sbi-card", h)[0], "030219908765");
  assert.equal(S.passwordCandidates("sbi-card", h)[1], "98765030290");
});
test("no birth date means no guesses; missing hints skip those forms", () => {
  assert.deepEqual(S.passwordCandidates("idfc-card", {}), []);
  assert.deepEqual(S.passwordCandidates("icici-card", { dob: "1990-02-03" }), ["03021990"]);
  assert.deepEqual(S.passwordCandidates("sbi-card", { dob: "1990-02-03" }), ["03021990"]);
});
test("nameFromBody reads the greeting", () => {
  assert.equal(S.nameFromBody("Dear TEST PERSON, We hope"), "TEST PERSON");
  assert.equal(S.nameFromBody("nothing"), "");
});
test("SBI card password uses the card's last four digits with the full birth date", () => {
  assert.equal(S.passwordCandidates("sbi-card", { dob: "1990-02-03", cardLast4: "1234" })[0], "030219901234");
});
test("Federal and Bank of Maharashtra passwords use the name letters in their own case", () => {
  const h = { dob: "1990-02-03", name: "Test Person" };
  assert.equal(S.passwordCandidates("federal-bank", h)[0], "TEST0302");
  assert.equal(S.passwordCandidates("bom-bank", h)[0], "test0302");
});
test("the banks' own senders are recognised, with or without the dot SBI puts in", () => {
  assert.equal(S.classify({ sender: "fedmail@federal.bank.in", subject: "Statement of A/C 1XXXX for 01/01/2030" }).source, "federal-bank");
  for (const sender of ["cbssbi.cas@alerts.sbi.bank.in", "cbssbicas@alerts.sbi.co.in"]) assert.equal(S.classify({ sender, subject: "E-account statement for your SBI account(s)." }).source, "sbi-bank");
});
