// Joining statements into accounts and sealing them: pieces must meet, overlaps are cut, a broken chain stops the load.
const assert = require("assert");
const L = require("../mcp/bank-load.js"), V = require("../mcp/vault-client.js"), B = require("../bank-core.js");

const monthly = (from, to, open, rows, close) => `
SAVINGS ACCOUNT DETAILS FOR A/C : 10000000001
STATEMENT PERIOD                : ${from} to ${to}
    Opening Balance            Number of      Number of Deposits       Withdrawals             Deposits           Closing Balance
      ${open} CR                 001                 001               1.00                 1.00             ${close} CR
Date and Time     Value Date        Transaction Details        Ref/Cheque     Withdrawals          Deposits            Balance
                               Opening Balance                                                                         ${open} CR
${rows}`;
const row = (day, mon, text, out, bal) => `                               ${text}\n${day} ${mon} 30 10:00   ${day} ${mon} 30                                                            ${out}                          ${bal} CR\n`;
const jan = monthly("01-JAN-2030", "31-JAN-2030", "1,000.00", row("05", "Jan", "UPI/SHOP", "100.00", "900.00") + row("20", "Jan", "UPI/CAFE", "50.00", "850.00"), "850.00");
const feb = monthly("01-FEB-2030", "28-FEB-2030", "850.00", row("03", "Feb", "UPI/BOOK", "50.00", "800.00"), "800.00");
const yearly = `
STATEMENT PERIOD :            2030-02-11 TO 2030-12-06
     Opening Balance                         Total Debit                      Total Credit                       Closing Balance
                       800.00                         100.00                       0.00                            700.00
                               Opening Balance                                                                       800.00
15-Feb-2030    15-Feb-2030    UPI/DR/1/LATER                                 100.00                              700.00
`;
const fed = `
 ₹ 0.00 ₹ 10.00 ₹ 10.00 ₹ 0.00
   Opening balance ₹ 0.00
   Closing Balance
   ₹ 0.00  ₹ 10.00  ₹ 10.00  ₹ 0.00
   17-11-2030     IFN/NEO/9                        - 10.00                      0.00
   03-11-2030     UPI IN/6/8                       + 10.00                     10.00
`;
const sbi = [["12/01/2015", " CASH DEPOSIT", null, 1000, 1000], ["20/01/2015", " WDL", 10, null, 990]];

const built = L.assemble({ idfc: { monthly: [{ name: "Feb", text: feb }, { name: "Jan", text: jan }], yearly }, sbi, federal: fed });
const idfc = built.report.find((r) => r.id === "idfc");
assert.ok(idfc.ok, JSON.stringify(idfc)); assert.strictEqual(idfc.lines, 4, "two months and the yearly statement; the order of the files does not matter");
assert.strictEqual(built.accounts.find((a) => a.id === "idfc").closing, 700);
assert.ok(built.report.find((r) => r.id === "sbi").ok);
assert.strictEqual(built.accounts.find((a) => a.id === "sbi").opening, 0, "opening worked out from the first line");
assert.ok(built.report.find((r) => r.id === "federal").ok);
assert.ok(built.accounts.every((a) => B.check(a).ok));

// a month whose opening does not follow the last one is reported, not hidden
const gapFeb = monthly("01-FEB-2030", "28-FEB-2030", "900.00", row("03", "Feb", "UPI/BOOK", "50.00", "850.00"), "850.00");
const bad = L.assemble({ idfc: { monthly: [{ name: "Jan", text: jan }, { name: "Feb", text: gapFeb }] } });
assert.ok(!bad.report[0].ok && bad.report[0].notes.length === 1 && /opens at 900 but the one before closed at 850/.test(bad.report[0].notes[0]));
// a monthly statement that overlaps the yearly one is cut at the yearly start
const overlap = monthly("01-FEB-2030", "28-FEB-2030", "850.00", row("03", "Feb", "UPI/BOOK", "50.00", "800.00") + row("15", "Feb", "UPI/LATER", "100.00", "700.00"), "700.00");
assert.strictEqual(L.assemble({ idfc: { monthly: [{ name: "Jan", text: jan }, { name: "Feb", text: overlap }], yearly } }).report[0].lines, 4, "no line is counted twice");
// overlapping Bank of Maharashtra downloads are kept once
const bomText = (rows) => `Sr No          Date                          Particulars                                            Debit           Credit                 Balance                    Channel\n${rows}`;
const r1 = "  1        17/03/2030      ATM CASH                                         100.00                                        400.00       ATM/POS\n";
const bm = L.assemble({ bom: [bomText(r1), bomText(r1)] });
assert.strictEqual(bm.report[0].lines, 1);
assert.deepStrictEqual(L.assemble({}).accounts, []);

// April 2022 exists only as a spreadsheet: its rows sit between the March and May statements, and May must open where April closes
{
  const mar = monthly("01-MAR-2022", "31-MAR-2022", "1,000.00", row("05", "Mar", "UPI/M", "100.00", "900.00"), "900.00").replace(/ 30 10:00   (\d\d [A-Z][a-z]{2}) 30/, " 22 10:00   $1 22");
  const may = monthly("01-MAY-2022", "31-MAY-2022", "700.00", row("04", "May", "UPI/N", "100.00", "600.00"), "600.00").replace(/ 30 10:00   (\d\d [A-Z][a-z]{2}) 30/, " 22 10:00   $1 22");
  const aprRows = [["Transaction Date", "Value Date", "Particulars"], ["03-Apr-2022", "03-Apr-2022", "UPI/A", "", "100.0", "", "800.0"], ["20-Apr-2022", "20-Apr-2022", "SALARY", "", "", "50.0", "850.0"], ["30-Apr-2022", "30-Apr-2022", "UPI/Z", "", "150.0", "", "700.0"], ["01-May-2022", "01-May-2022", "OUTSIDE", "", "1.0", "", "699.0"], ["01-Mar-2022", "01-Mar-2022", "OUTSIDE", "", "1.0", "", "999.0"]];
  const ok = L.assemble({ idfc: { monthly: [{ name: "Mar", text: mar }, { name: "May", text: may }], april: aprRows } });
  assert.ok(ok.report[0].ok, JSON.stringify(ok.report[0])); assert.strictEqual(ok.report[0].lines, 5, "March, the three April rows, May; rows from other months are left out");
  assert.deepStrictEqual(ok.accounts[0].lines.map((l) => l.t.slice(0, 6)), ["UPI/M", "UPI/A", "SALARY", "UPI/Z", "UPI/N"].map((t) => t.slice(0, 6)));
  assert.strictEqual(ok.accounts[0].lines[2].a, 50);
  const wrong = L.assemble({ idfc: { monthly: [{ name: "Mar", text: mar }, { name: "May", text: may.replace(/700\.00 CR/g, "710.00 CR") }], april: aprRows } });
  assert.ok(!wrong.report[0].ok, "May opening that does not follow April is caught");
  assert.ok(!L.assemble({ idfc: { monthly: [{ name: "Mar", text: mar }, { name: "May", text: may }] } }).report[0].ok, "without the spreadsheet the missing month is caught");
}
// all six accounts: identity, balances, and the Aug–Sep 2021 download slotted in between July and October
const iciciMonth = (name, savOpen, savRows, ppfOpen) => ({ name, text: ` Statement of Transactions in PPF Account XXXXXXXX2757 in INR for the period X
01-01-2030                                B/F                                                                              ${ppfOpen}
 Statement of Transactions in Savings Account XXXXXXXX2242 in INR for the period X
01-01-2030                                B/F                                                                              ${savOpen}
${savRows}
` });
const jul = iciciMonth("Jul-2021_x.txt", "1,000.00", "05-07-2021                                UPI/A                                             100.00                  900.00", "10,000.00");
const oct = iciciMonth("Oct-2021_x.txt", "800.00", "05-10-2021                                UPI/B                                             100.00                  700.00", "10,000.00");
const hist = "  1     06.08.2021                                         100.00            800.00\n                              UPI/H\n";
const r0 = "  1        17/03/2030      UPI IN                                                                           500.00                       500.00       UPI\n" + r1.replace("  1 ", "  2 ");
const all = L.assemble({ icici: { monthly: [oct, jul], history: hist }, sbi, federal: fed, bom: [bomText(r0)] });
const by = (id) => all.accounts.find((a) => a.id === id), rep = (id) => all.report.find((r) => r.id === id);
assert.deepStrictEqual(all.accounts.map((a) => a.id), ["icici-savings", "icici-ppf", "sbi", "federal", "bom"]);
assert.deepStrictEqual([by("icici-savings").label, by("icici-savings").bank, by("icici-ppf").label, by("sbi").bank, by("federal").label, by("bom").label], ["ICICI Savings", "ICICI Bank", "ICICI PPF", "State Bank of India", "Federal Bank Savings", "Bank of Maharashtra Savings"]);
assert.ok(all.report.every((r) => r.ok), JSON.stringify(all.report.filter((r) => !r.ok)));
assert.deepStrictEqual([rep("icici-savings").lines, by("icici-savings").opening, by("icici-savings").closing], [3, 1000, 700], "July, the Aug–Sep download, then October");
assert.deepStrictEqual([by("sbi").opening, by("sbi").closing, rep("sbi").lines], [0, 990, 2]);
assert.deepStrictEqual([by("federal").opening, by("federal").closing], [0, 0]);
assert.deepStrictEqual([by("bom").opening, by("bom").closing], [0, 400], "opening worked out from the first line");
assert.ok(typeof all.made === "string" && /^\d{4}-/.test(all.made));
// a PPF that does not follow on is reported
const ppfBad = L.assemble({ icici: { monthly: [iciciMonth("Jul-2021_x.txt", "1,000.00", "", "10,000.00"), iciciMonth("Aug-2021_x.txt", "1,000.00", "", "9,000.00")] } });
assert.ok(!ppfBad.report.find((r) => r.id === "icici-ppf").ok);
(async () => {
  const salt = require("crypto").randomBytes(16).toString("base64");
  const sealed = await L.seal(built, "pw-test", salt);
  assert.strictEqual(sealed.salt, salt, "sealed with the vault's own salt");
  assert.ok(!JSON.stringify(sealed).includes("CAFE") && !JSON.stringify(sealed).includes("ACME"), "nothing readable in the file");
  const back = await V.decryptVault(sealed, "pw-test");
  assert.strictEqual(back.kind, "bank-lines"); assert.strictEqual(back.accounts.length, built.accounts.length);
  assert.strictEqual(sealed.count, built.accounts.reduce((a, x) => a + x.lines.length, 0));
  await assert.rejects(() => V.decryptVault(sealed, "wrong"));
  console.log("mcp-bank-load: all passed");
})();
