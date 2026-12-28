const test = require("node:test"), assert = require("node:assert/strict");
const P = require("../mcp/card-parsers.js");

const TEXT = (closing) => `
                                  Credit Card Statement
                                  25/Oct/2026 - 24/Nov/2026
Statement Summary
      Total Amount Due                          Minimum Amount Due                       Credit Limit                   Payment Due Date
      r${closing}.00 DR                                 r100.00 DR                               r3,00,000                      09/Dec/2026
          Opening Balance                                                    r1,000.00
          Purchases                                   +                        r300.00
          EMI & Other Debits                          +                           r0.00
          Payments & Refunds                          -                      r1,050.00
          Total Amount Due                            =                   r${closing}.00 DR
                                                                                                    Earned this Month                               +                        3
Statement Date:          Relationship No.
24/Nov/2026              1
Card Number: XXXX 1111
Payments & Other Credits
                                   Bill Payment
07 Nov 26                                                                                                                          1,000.00 CR
                                   Ref 1
Purchases, EMIs & Other Debits
                                   SHOP ONE
08 Nov 26                                                                                                                              200.00 DR
                                   CITY
                                   SHOP TWO
24 Nov 26                                                                                                                              100.00 DR
Payments & Other Credits
                                   REVERSAL
27 Oct 26                                                                                                                               50.00 CR
`;

test("idfcCard reads the statement and proves the lines against the closing balance", () => {
  const r = P.idfcCard(TEXT(250));
  assert.equal(r.ok, true);
  assert.equal(r.statement.stmt, "2026-11-24");
  assert.equal(r.statement.from, "2026-10-25");
  assert.equal(r.statement.to, "2026-11-24");
  assert.equal(r.statement.purchases, 300);
  assert.equal(r.statement.emi, 0);
  assert.equal(r.statement.credits, 1050);
  assert.equal(r.statement.dueDate, "2026-12-09");
  assert.equal(r.statement.opening, 1000);
  assert.equal(r.statement.closing, 250);
  assert.equal(r.statement.minDue, 100);
  assert.equal(r.statement.points, 3);
  assert.equal(r.lines.length, 4);
  assert.deepEqual(r.lines.map((l) => l.amount), [-1000, 200, 100, -50]);
  assert.equal(r.lines[1].date, "2026-11-08");
  assert.match(r.lines[1].text, /SHOP ONE/);
});
test("idfcCard refuses a statement whose lines do not reach the closing balance", () => {
  const r = P.idfcCard(TEXT(999));
  assert.equal(r.ok, false);
  assert.match(r.problems[0], /closes at 999/);
});
test("idfcCard says so for text that is not an IDFC card statement", () => {
  const r = P.idfcCard("hello");
  assert.equal(r.ok, false);
  assert.equal(r.statement, null);
});
test("idfcCard rejects a summary box that does not add up even when the lines do", () => {
  const r = P.idfcCard(TEXT(250).replace("r300.00", "r400.00"));
  assert.equal(r.ok, false);
  assert.ok(r.problems.some((p) => /summary box/.test(p)));
});
test("idfcCard keeps an EMI in the summary check", () => {
  const r = P.idfcCard(TEXT(250).replace("r0.00", "r10.00"));
  assert.ok(r.problems.some((p) => /summary box/.test(p)));
});

const ICICI = (closing) => `
CREDIT CARD STATEMENT
                   STATEMENT DATE
             November 20, 2026
                 PAYMENT DUE DATE
              December 8, 2026
                     Total Amount due                                                 Previous Balance                             Purchases / Charges                         Cash Advances                       Payments / Credits
                          \`${closing}.00                                                         \`100.00                                          \`200.00                                    \`0.00                            \`100.00
                   Minimum Amount due                                      CREDIT SUMMARY
                           \`50.00
                                                 4000XXXXXXXX1111
                                                 06/11/2026              10000000001                BBPS Payment received                                              0                                 100.00 CR
                                                 08/11/2026              10000000002                SHOP CITY IN                                          2                                           200.00
     Total Points earned*                                2
  Statement period : October 21, 2026 to November 20, 2026
`;
test("iciCard reads summary and lines and proves them", () => {
  const r = P.iciCard(ICICI(200));
  assert.equal(r.ok, true);
  assert.equal(r.statement.stmt, "2026-11-20");
  assert.equal(r.statement.from, "2026-10-21");
  assert.equal(r.statement.dueDate, "2026-12-08");
  assert.equal(r.statement.minDue, 50);
  assert.equal(r.statement.opening, 100);
  assert.equal(r.statement.purchases, 200);
  assert.equal(r.statement.credits, 100);
  assert.equal(r.statement.points, 2);
  assert.deepEqual(r.lines.map((l) => l.amount), [-100, 200]);
  assert.equal(r.lines[1].date, "2026-11-08");
});
test("iciCard flags lines that miss the closing balance, and foreign text", () => {
  assert.equal(P.iciCard(ICICI(300).replace("\`100.00      ", "\`100.00      ")).ok, false);
  assert.equal(P.iciCard("x").ok, false);
});

// The lettered font: B..K stand for 1..9 and 0; every figure is drawn twice, and the plain numbers on the rows are not the amounts.
const LETTERED = (closing, secondAmount = "CKK.KK") => `
                   STATEMENT DATE
             December 20, 2026
                 PAYMENT DUE DATE
                January 7, 2027
                     Total Amount due                 Previous Balance          Purchases / Charges       Cash Advances        Payments / Credits
                        \` ${closing}
                       \`${closing}                      \`BKK.KK
                                                         \` BKK.KK                \`CFK.KK
                                                                                  \` CFK.KK                \`K.KK
                                                                                                           \` K.KK               \`BKK.KK
                                                                                                                                \` BKK.KK
                   Minimum Amount due                                      CREDIT SUMMARY
                           \`FK.KK
                            FK.KK                        Credit Limit
                                                         \`B,KKK.KK
                                                 4000XXXXXXXX1111
                                                 07/12/2026              10000000001                BBPS Payment received                        0                22.22
                                                                                                                                                              BKK.KK CR

                                                 08/12/2026              10000000002                SHOP CITY IN                                 2                 33.33
                                                                                                                                                              FK.KK
                                                 15/12/2026              10000000003                OTHER SHOP IN                                 30                ${secondAmount}
                                                                                                                                                                 111.11
     Total Points earned*                                32
  Statement period : November 21, 2026 to December 20, 2026
`;
test("iciCard reads the lettered font, ignores the stray plain numbers, and still proves the sums", () => {
  const r = P.iciCard(LETTERED("CFK.KK"));
  assert.deepEqual(r.problems, []);
  assert.equal(r.ok, true);
  assert.deepEqual([r.statement.opening, r.statement.purchases, r.statement.credits, r.statement.closing, r.statement.minDue, r.statement.points], [100, 250, 100, 250, 50, 32]);
  assert.deepEqual(r.lines.map((l) => [l.date, l.amount]), [["2026-12-07", -100], ["2026-12-08", 50], ["2026-12-15", 200]]);
  assert.equal(r.statement.dueDate, "2027-01-07");
});
test("iciCard never passes a lettered statement whose sums do not agree", () => {
  assert.equal(P.iciCard(LETTERED("CGK.KK")).ok, false, "wrong total");
  assert.equal(P.iciCard(LETTERED("CFK.KK", "DKK.KK")).ok, false, "wrong line");
  assert.equal(P.iciCard(LETTERED("CFK.KK", "200.00")).ok, false, "a plain number is never taken as the amount");
  assert.equal(P.iciCard(LETTERED("CFK.KK").replace("\`K.KK", "\`X.XX")).ok, false, "a figure that cannot be read");
});

const AU = (closing) => `
Statement for your credit card ending with 1234 (24 Oct - 23 Nov 2026)
  Total bill amount                                     Minimum amount due                                                                ₹1,000.00
                                                                                                      Opening balance
  ₹${closing}.00                                            ₹460.00
                                                                                                      Total spends                          ₹300.00
                                                                                                      Payments & Refunds                  ₹500.00
  Payment due date 13 Dec 2026                                                       Pay Now          EMIs                                      ₹0.00
                                                                                                      Fee & Charges (Including                  ₹10.00
                                                                                                      Total amount due                      ₹${closing}.00
Your Transactions
     24         UPI/SHOP ONE IND                                                                                                     ₹300.00
   Oct 26        Dr
     27         UPI/REFUND IND                                                                                                     +₹500.00
   Oct 26        Cr
     28         FEE                                                                                                     ₹10.00
   Nov 26        Dr    Convert to EMI
`;
test("auCard reads the two-row transactions and proves them", () => {
  const r = P.auCard(AU(810));
  assert.equal(r.ok, true);
  assert.equal(r.statement.opening, 1000);
  assert.equal(r.statement.purchases, 300);
  assert.equal(r.statement.fees, 10);
  assert.equal(r.statement.credits, 500);
  assert.equal(r.statement.dueDate, "2026-12-13");
  assert.equal(r.statement.from, "2026-10-24");
  assert.equal(r.statement.minDue, 460);
  assert.deepEqual(r.lines.map((l) => l.amount), [300, -500, 10]);
  assert.equal(r.lines[2].date, "2026-11-28");
});
test("auCard flags a mismatch, and handles a statement spanning New Year", () => {
  assert.equal(P.auCard(AU(999)).ok, false);
  const r = P.auCard(AU(810).replace("(24 Oct - 23 Nov 2026)", "(24 Dec - 23 Jan 2027)"));
  assert.equal(r.statement.from, "2026-12-24");
  assert.equal(P.auCard("x").ok, false);
});

const SBI = (closing, credit) => `
                                                                                                                         *Total Amount Due ( \` )
   Statement Date
                                                                             03 Dec 2026
   Payment Due Date
                                                                             23 Dec 2026
                                                                 ACCOUNT SUMMARY
   Previous Balance                 Reversals & other                                                   Fee, Taxes &                   Total Outstanding
      1,000.00                        ${credit}                         800.30                          0.00                            ${closing}
                                for Statement Period: 04 Nov 26 to 03 Dec 26
 03 Nov 26         PAYMENT RECEIVED 000X                                                                 1,000.00          C
 05 Nov 26         SHOP ONE   MUMBAI IN                                                                    500.10         D
 06 Nov 26         SHOP TWO                                                                                  300.20         D
`;
test("sbiCard reads the C/D lines and accepts the rupee-rounded total", () => {
  const r = P.sbiCard(SBI("800.00", "1,000.00"));
  assert.equal(r.ok, true);
  assert.equal(r.statement.stmt, "2026-12-03");
  assert.equal(r.statement.dueDate, "2026-12-23");
  assert.equal(r.statement.from, "2026-11-04");
  assert.equal(r.statement.opening, 1000);
  assert.deepEqual(r.lines.map((l) => l.amount), [-1000, 500.1, 300.2]);
});
test("sbiCard refuses when lines and summary disagree, or for foreign text", () => {
  assert.equal(P.sbiCard(SBI("800.00", "900.00")).ok, false);
  assert.equal(P.sbiCard(SBI("850.00", "1,000.00")).ok, false);
  assert.equal(P.sbiCard("x").ok, false);
});
