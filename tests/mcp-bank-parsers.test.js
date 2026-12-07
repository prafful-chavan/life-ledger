// Bank statement parsers on made-up statements in each bank's layout: lines, directions, wrapped details, and what a missing line looks like.
const assert = require("assert");
const P = require("../mcp/bank-parsers.js");

// IDFC FIRST monthly: details above and below the dated line; direction comes from the balance
const idfc = `
SAVINGS ACCOUNT DETAILS FOR A/C : 10000000001
    Opening Balance            Number of      Number of Deposits       Withdrawals             Deposits           Closing Balance
          (INR)                Withdrawals                                (INR)                 (INR)                   (INR)
      1,000.00 CR                 001                 001               200.00                 300.00             1,100.00 CR
STATEMENT PERIOD                : 01-JAN-2030 to 31-JAN-2030
Date and Time     Value Date        Transaction Details        Ref/Cheque     Withdrawals          Deposits            Balance
                               Opening Balance                                                                         1,000.00 CR
                               UPI/DR/123456789012/SHOP
02 Jan 30 12:11   02 Jan 30                                                            200.00                          800.00 CR
                               A/YESB/Payment
                               NEFT/ABC/ACME
05 Jan 30 19:03   05 Jan 30                                                                              300.00        1,100.00 CR
                               LTD SALARY
`;
const i = P.idfc(idfc);
assert.deepStrictEqual([i.opening, i.closing, i.lines.length, i.period.join()], [1000, 1100, 2, "2030-01-01,2030-01-31"]);
assert.deepStrictEqual(i.lines.map((l) => [l.date, l.amount, l.balance, l.gap]), [["2030-01-02", -200, 800, 0], ["2030-01-05", 300, 1100, 0]]);
assert.ok(/SHOP A\/YESB\/Payment/.test(i.lines[0].text) && /ACME LTD SALARY/.test(i.lines[1].text), "details above and below the line are joined");
assert.strictEqual(P.idfc("not a statement"), null);
// a missing line shows up as a gap
const missing = idfc.replace("800.00 CR\n", "700.00 CR\n");
assert.ok(P.idfc(missing).lines.some((l) => l.gap !== 0), "a balance that moves by more than the printed amount is flagged");
// the other layout: the time sits on the next line, lowercase "opening balance"
const idfc2 = idfc.replace("Opening Balance                                                                         1,000.00 CR", "opening balance                                                                         1,000.00 CR").replace("02 Jan 30 12:11   02 Jan 30", "02 Jan 30        02 Jan 30").replace("A/YESB/Payment", "12:11 A/YESB/Payment");
assert.strictEqual(P.idfc(idfc2).lines.length, 2);

// IDFC yearly
const yearly = `
STATEMENT PERIOD :            2030-01-11 TO 2030-12-06
     Opening Balance                         Total Debit                      Total Credit                       Closing Balance
                       1,00,000.00                         6,35,061.57                       6,10,525.51                            75,463.94
                               Opening Balance                                                                       1,00,000.00
12-Jan-2030    12-Jan-2030    UPI/DR/1/SAMPLE/Payment               15,000.00                              85,000.00
                               /ICIC/pay
13-Jan-2030    13-Jan-2030    NEFT SALARY                                                 4,000.00      89,000.00
`;
const y = P.idfcYearly(yearly);
assert.deepStrictEqual([y.opening, y.closing, y.lines.length, y.lines[0].amount, y.lines[1].amount, y.lines[0].gap], [100000, 75463.94, 2, -15000, 4000, 0]);
assert.ok(/ICIC\/pay/.test(y.lines[0].text)); assert.strictEqual(P.idfcYearly("x"), null);

// ICICI: a PPF and a Savings section; a section can carry on without a new B/F line
const icici = `
 Statement of Transactions in PPF Account XXXXXXXX2757 in INR for the period January 01, 2030 - January 31, 2030
01-01-2030                                B/F                                                                              10,000.00
05-01-2030                                Trf frm SB 004401592242                         5,000.00                         15,000.00
 Statement of Transactions in Savings Account XXXXXXXX2242 in INR for the period January 01, 2030 - January 31, 2030
01-01-2030                                B/F                                                                              50,000.00
                                          UPI/309/Pay to
02-01-2030                                BharatPe/XYZ                                             360.00                  49,640.00
                                          Total:                                                   0.00          360.00    49,640.00
 Statement of Transactions in Savings Account XXXXXXXX2242 in INR for the period January 01, 2030 - January 31, 2030
03-01-2030                                Trf to PPF 000418402757                                  5,000.00                44,640.00
`;
const ic = P.icici(icici), sv = ic.find((x) => x.bank === "ICICI Savings"), pp = ic.find((x) => x.bank === "ICICI PPF");
assert.deepStrictEqual([sv.opening, sv.closing, sv.lines.length, pp.opening, pp.closing, pp.lines[0].amount], [50000, 44640, 2, 10000, 15000, 5000]);
assert.deepStrictEqual(sv.lines.map((l) => l.amount), [-360, -5000], "the carried-on section continues from the last balance");
assert.ok(/Pay to BharatPe/.test(sv.lines[0].text)); assert.ok(sv.lines.every((l) => l.gap === 0));
// ICICI download with numbered rows
const hist = `
  1     06.08.2030                                         72.00            9928.00
                              UPI/1/Payment from
  2     08.08.2030                                       1000.00           8928.00
                              Ph/shop
`;
const h = P.iciciHistory(hist, 10000);
assert.deepStrictEqual(h.lines.map((l) => [l.date, l.amount, l.gap]), [["2030-08-06", -72, 0], ["2030-08-08", -1000, 0]]); assert.strictEqual(h.closing, 8928);
assert.ok(P.iciciHistory(hist, 9000).lines[0].gap !== 0, "a wrong starting balance is flagged");

// Federal: newest first in the file, oldest first out
const fed = `
  ₹ 0.00                ₹ 30.00                ₹ 30.00                   ₹ 0.00
  Opening balance
  Closing Balance
   ₹ 0.00                ₹ 30.00                ₹ 30.00                   ₹ 0.00
        17-11-2030     IFN/NEO/9                        - 30.00                      0.00
                       ACME US STO
                       Transaction ID: S1
        03-11-2030     UPI IN/6/8                       + 30.00                     30.00
                       Transaction ID: S2
`;
const f = P.federal(fed);
assert.deepStrictEqual(f.lines.map((l) => [l.date, l.amount, l.balance]), [["2030-11-03", 30, 30], ["2030-11-17", -30, 0]]);
assert.ok(/ACME US STO/.test(f.lines[1].text) && !/Transaction ID/.test(f.lines[1].text));

// Bank of Maharashtra: numbered rows; direction by balance; overlapping downloads handled by the loader
const bom = `
Sr No          Date                          Particulars                                            Debit           Credit                 Balance                    Channel
                                                                              /Reference No
                           UPI 1/IDFB/Self
  1        17/03/2030                                                         803                               500.00                       500.00            UPI
  2        18/03/2030      ATM CASH                                         100.00                                        400.00       ATM/POS
`;
const b = P.bom(bom, 0);
assert.deepStrictEqual(b.lines.map((l) => [l.date, l.amount, l.balance, l.gap]), [["2030-03-17", 500, 500, 0], ["2030-03-18", -100, 400, 0]]);
assert.ok(/UPI 1\/IDFB\/Self/.test(b.lines[0].text) && /ATM CASH/.test(b.lines[1].text));
console.log("mcp-bank-parsers: all passed");
