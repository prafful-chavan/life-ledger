/**
 * Life Ledger — Salary tab logic (pure; no DOM, no network).
 *
 * What the Salary tab works out before it draws anything: which income rows are salary, the totals and averages, the table's
 * rows and the largest pay components of a month. (The growth dashboard's rules are in salary-insights-core.js.) app.js only
 * draws what this returns.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LifeLedgerSalary = factory();
})(typeof self !== "undefined" ? self : this, function () {
  /** An income row is salary when its type says so (or has none), or it carries a payslip figure. */
  function isSalary(item) {
    return Boolean(/salary/i.test(item.type || "salary") || item.grossEarnings || item.netSalary || item.basicSalary);
  }

  /** Net pay of a row: the payslip's net salary, else the amount. num(value) → number. */
  const netOf = (row, num) => num((row && (row.netSalary || row.amount)) || 0);

  /** Totals across salary rows: net earned, tax deducted at source, months, and the average net per month. */
  function summary(rows, num) {
    let totalNet = 0, totalTds = 0;
    for (const row of rows) { totalNet += netOf(row, num); totalTds += num(row.taxTds || 0); }
    return { totalNet, totalTds, months: rows.length, avgNet: rows.length ? totalNet / rows.length : 0 };
  }

  /** The rows the table shows: newest first, at most `limit`. time(row) → ms. */
  function tableRows(rows, time, limit = 160) {
    return rows.slice().sort((a, b) => time(b) - time(a)).slice(0, limit);
  }

  /** The three largest pay components of a row, as [{label, value}]. fields = [[key, label], …]. */
  function componentParts(item, fields, num) {
    return fields
      .map(([key, label]) => ({ label, value: num(item[key]) }))
      .filter((part) => part.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 3);
  }

  // Employer names are never listed in the code: they are read from the salary rows the household already has.
  const stem = (sheet) => String(sheet || "").replace(/^\s*(?:wife|my|me)[-_ ]+/i, "").replace(/[-_ ]*(?:salary|payslips?)\s*$/i, "").trim();
  /** The words that point at each known employer: its name, the first word of its name, and its salary tab's name. */
  function employers(income) {
    const out = new Map();
    for (const i of income || []) {
      const org = String((i && (i.organization || i.source)) || "").trim();
      if (!i || !org || (i.type && !/salary|bonus/i.test(i.type))) continue;
      const first = org.split(/\s+/)[0];
      for (const w of [org, first.length >= 5 ? first : "", stem(i.sheetName)]) if (w.length >= 3 && !out.has(w.toLowerCase())) out.set(w.toLowerCase(), { org, person: i.person === "Wife" ? "Wife" : "Me" });
    }
    return [...out].sort((a, b) => b[0].length - a[0].length);
  }
  const known = (income, text) => { const t = String(text || "").toLowerCase(), m = employers(income).find(([w]) => t.includes(w)); return m ? m[1] : null; };
  /** The employer of an imported salary row: the one already known by that name or tab, else what the row or its tab says. */
  function employerFor(income, explicit, sheetName) {
    const k = known(income, `${explicit || ""} ${sheetName || ""}`);
    return (k && k.org) || explicit || (/salary|payslip/i.test(sheetName || "") && stem(sheetName)) || "Salary";
  }
  /** Whose tab it is, when the tab is named after an employer already in the ledger ("" when it is not). */
  const personFor = (income, sheetName) => { const k = known(income, sheetName); return k ? k.person : ""; };

  return { employerFor, personFor, isSalary, netOf, summary, tableRows, componentParts };
});
