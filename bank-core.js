/**
 * Life Ledger — bank account lines (pure: no DOM, no network).
 * The lines live in one encrypted file in Google Drive, never in the vault, and are held in memory only while the page is open.
 *   cleanAccounts(list)       — accounts as kept: { id, bank, label, opening, closing, lines:[{d, t, a, b, c}] }; d date, t text, a signed amount (in +, out −), b balance, c category
 *   categoryOf(text, amount, hints)  — a plain-words category from keywords (rules below) and the household's employer names; "Other" when none fits
 *   check(account)            — does every line move the balance by exactly its amount, from the opening to the closing balance
 *   search(lines, filter)     — q, account, category, direction ("in" | "out"), from, to — all optional, all must match
 *   rollup(lines, by)         — by "category" | "month" | "account": money in, money out, count
 * Nothing is guessed: a line the rules cannot place stays "Other". The rules are a list you can read and change.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LifeLedgerBank = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const str = (v, max) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").replace(/\d{9,}/g, "…").replace(/\s+/g, " ").trim().slice(0, max || 160);
  const money = (v) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v * 100) / 100 : null);
  const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v)) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
  const TOL = 0.011;

  // First match wins. Each rule: [category, pattern, only "in" | "out" | null].
  const RULES = [
    // a bank collecting a loan instalment by auto-debit ("ACH/BANKOF…"); the statement text that follows is often a neighbouring line's, so this is read first
    ["Loan & EMI", /^ach\/bank ?of/i, "out"],
    ["Interest earned", /int\.?\s*pd|interest paid|interest cre|\bintt?\b|sbint|credit interest|by intt/i, "in"],
    ["Salary & income", /salary|payroll|\bsal\b/i, "in"],
    ["Card bill payment", /credit card|\bcc\b.*pay|ccbp|cred\b|billdesk.*card|autopay.*card|card payment|ccpay|\bsbicard|icicicc|hdfccc|yes\s?bank.*card/i, "out"],
    ["Tax refund", /itdtax|tax re ?fund|refund.*income tax|income tax.*refund/i, "in"],
    ["Investments", /closure proceeds|zerodha|groww|bsestarmf|bse star|indmoney|upstox|kite|coin\b|mutual fund|\bmf\b|\bsip\b|iccl|nse clearing|nsccl|indian clearing|neo\s?\w*\s?indmoney|us sto|ppf|sgb|bond/i, null],
    ["Rent", /\brent\b/i, "out"],
    ["Insurance", /insurance|\blic\b|policybazaar|new india assurance|star health|hdfc life|max life|icici pru|prudential/i, "out"],
    ["Loan & EMI", /\bemi\b|loan|bajaj fin|hdfc ltd|home fin/i, "out"],
    ["Tax", /income tax|\bcbdt\b|advance tax|\btds\b|itns|gst payment/i, null],
    ["Cash", /\batm\b|cash wdl|cash withdrawal|nwd|\bcash dep|self.*cash/i, null],
    ["Bank charges", /\bcharges?\b|\bfee\b|sms cha|\bgst\b|handling|annual|amc\b|min.*bal|penal|stamp/i, "out"],
    ["Shopping & food", /zomato|swiggy|amazon|flipkart|myntra|bigbasket|blinkit|zepto|dmart|reliance|uber|ola\b|irctc|makemytrip/i, "out"],
    ["Transfers", /\bneft\b|\bimps\b|\brtgs\b|\bifn\b|\bnft\b|\bift\b|internet banking|trf|transfer|self/i, null],
    ["UPI payments", /\bupi\b/i, null],
  ];
  const esc = (x) => String(x).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  /** hints.employers: names of the household's employers (from their own data, never kept in this file); money in from one is salary. */
  function categoryOf(text, amount, hints) {
    const t = String(text || ""), dir = amount > 0 ? "in" : "out";
    const emp = hints && Array.isArray(hints.employers) ? hints.employers.map((e) => String(e || "").trim()).filter((e) => e.length >= 3) : [];
    for (const [name, re, only] of RULES) {
      if ((!only || only === dir) && re.test(t)) return name;
      if (name === "Interest earned" && dir === "in" && emp.length && new RegExp(emp.map(esc).join("|"), "i").test(t)) return "Salary & income";
    }
    return "Other";
  }

  function cleanAccounts(list, hints) {
    const out = [];
    for (const a of Array.isArray(list) ? list : []) {
      if (!a || !str(a.id, 40) || !str(a.bank, 60)) continue;
      const lines = [];
      for (const l of Array.isArray(a.lines) ? a.lines : []) {
        if (!l || !isDate(l.d)) continue;
        const amt = money(l.a), bal = money(l.b);
        if (amt == null || bal == null) continue;
        const t = str(l.t, 160);
        lines.push({ d: l.d, t, a: amt, b: bal, c: str(l.c, 40) || categoryOf(t, amt, hints) });
      }
      out.push({ id: str(a.id, 40), bank: str(a.bank, 60), label: str(a.label, 80) || str(a.bank, 60), opening: money(a.opening), closing: money(a.closing), lines });
    }
    return out;
  }

  /** Every line must move the balance by exactly its amount, starting from the opening balance and ending on the closing one. */
  function check(account) {
    const a = cleanAccounts([account])[0];
    if (!a) return { ok: false, breaks: [], lines: 0 };
    const breaks = [];
    let prev = a.opening, order = a.lines.slice();
    for (const l of order) {
      if (prev != null && Math.abs(prev + l.a - l.b) > TOL) breaks.push({ date: l.d, diff: money(l.b - (prev + l.a)) });
      prev = l.b;
    }
    const endsRight = a.closing == null || prev == null || Math.abs(prev - a.closing) <= TOL;
    return { ok: breaks.length === 0 && endsRight, breaks, endsRight, lines: a.lines.length, first: a.lines.length ? a.lines[0].d : null, last: a.lines.length ? a.lines[a.lines.length - 1].d : null };
  }

  function search(lines, f) {
    const o = f || {}, q = str(o.q, 80).toLowerCase();
    return (Array.isArray(lines) ? lines : []).filter((l) =>
      (!q || l.t.toLowerCase().includes(q)) && (!o.account || l.acct === o.account) && (!o.category || l.c === o.category) &&
      (!o.direction || (o.direction === "in" ? l.a > 0 : l.a < 0)) && (!o.from || l.d >= o.from) && (!o.to || l.d <= o.to) &&
      (o.min == null || Math.abs(l.a) >= o.min));
  }

  function rollup(lines, by) {
    const key = { category: (l) => l.c, month: (l) => l.d.slice(0, 7), account: (l) => l.acct }[by];
    if (!key) return [];
    const m = new Map();
    for (const l of Array.isArray(lines) ? lines : []) {
      const k = key(l), e = m.get(k) || { key: k, count: 0, in: 0, out: 0 };
      e.count++; if (l.a > 0) e.in += l.a; else e.out -= l.a; m.set(k, e);
    }
    return [...m.values()].map((e) => ({ ...e, in: money(e.in), out: money(e.out) })).sort((a, b) => b.out + b.in - (a.out + a.in) || String(a.key).localeCompare(String(b.key)));
  }

  /** All accounts' lines in one list, newest first, each tagged with its account id. */
  function allLines(accounts) {
    const out = [];
    for (const a of cleanAccounts(accounts)) for (const l of a.lines) out.push({ ...l, acct: a.id });
    return out.sort((x, y) => y.d.localeCompare(x.d));
  }

  return { RULES, categoryOf, cleanAccounts, check, search, rollup, allLines };
});
