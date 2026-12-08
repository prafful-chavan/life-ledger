/**
 * Bank statement text → transactions. One parser per bank; each returns { account, lines:[{date, text, amount, balance}], opening, closing, period }
 * `amount` is signed (money in positive, money out negative). A line's direction is decided by how the running balance moved,
 * never by which column it sat in, and chain() in bank-core.js proves nothing is missing or doubled.
 */
const MON = { jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06", jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12" };
const num = (s) => Number(String(s).replace(/,/g, ""));
const amt = /\d{1,3}(?:,\d{2,3})*\.\d{2}|\d+\.\d{2}/g;
const r2 = (v) => Math.round(v * 100) / 100;

/** IDFC FIRST "consolidated statement": a dated line with value date, the amount and the balance; the details wrap above and below. */
function idfc(text) {
  const rows = text.split("\n");
  const head = /STATEMENT PERIOD\s*:\s*(\d{2})-([A-Z]{3})-(\d{4}) to (\d{2})-([A-Z]{3})-(\d{4})/.exec(text);
  const sum = /([\d,]+\.\d{2}) CR\s+\d+\s+\d+\s+[\d,]+\.\d{2}\s+[\d,]+\.\d{2}\s+([\d,]+\.\d{2}) CR/.exec(text);
  const start = rows.findIndex((l) => /^\s+opening balance\s+[\d,]+\.\d{2} CR/i.test(l));
  if (start < 0 || !sum) return null;
  const ob = [null, sum[1]];
  const anchor = /(\d{2}) ([A-Z][a-z]{2}) (\d{2})\b.*?([\d,]+\.\d{2})\s+([\d,]+\.\d{2}) CR\s*$/;
  const skip = /^(Date and Time|Value Date|\(INR\)|No\.|Ref\/Cheque|Transaction Details|Withdrawals|Deposits|Balance|Page \d|\d{2}:\d{2}$|opening balance)/i;
  const stray = (t) => t.replace(/^\d{2} [A-Z][a-z]{2} \d{2}\s+/, "").replace(/^\d{2}:\d{2}\s+/, "").trim();
  const anchors = [];
  for (let i = start + 1; i < rows.length; i++) { const m = anchor.exec(rows[i]); if (m) anchors.push({ i, m }); }
  const lines = [];
  let prev = num(sum[1]);
  anchors.forEach((a, k) => {
    const value = num(a.m[4]), balance = num(a.m[5]), delta = r2(balance - prev);
    const fits = Math.abs(Math.abs(delta) - value) < 0.011, amount = fits ? delta : (delta >= 0 ? value : -value);
    // text: the line just above belongs to this entry, the lines just below it (up to the next entry's top line) to this one too
    const from = a.i - 1, nextTop = k + 1 < anchors.length ? anchors[k + 1].i - 2 : Math.min(rows.length - 1, a.i + 3);
    const bits = [];
    const grab = (j) => { const t = stray(rows[j].replace(anchor, "").trim() || rows[j].trim()); if (t && !skip.test(t) && !anchor.test(rows[j])) bits.push(t); };
    if (from > start && !anchor.test(rows[from])) grab(from);
    for (let j = a.i + 1; j <= nextTop; j++) { if (anchor.test(rows[j])) break; grab(j); }
    lines.push({ date: `20${a.m[3]}-${MON[a.m[2].toLowerCase()]}-${a.m[1]}`, text: bits.join(" ").replace(/\s+/g, " ").trim(), amount: r2(amount), balance, gap: fits ? 0 : r2(delta - amount) });
    prev = balance;
  });
  return { bank: "IDFC FIRST", period: head ? [`${head[3]}-${MON[head[2].toLowerCase()]}-${head[1]}`, `${head[6]}-${MON[head[5].toLowerCase()]}-${head[4]}`] : null, opening: num(sum[1]), closing: num(sum[2]), lines };
}
/** IDFC FIRST yearly "statement of account" (dd-Mon-yyyy dates, no CR/DR suffix, lakh commas). */
function idfcYearly(text) {
  const rows = text.split("\n");
  const per = /STATEMENT PERIOD\s*:\s*(\d{4}-\d{2}-\d{2}) TO (\d{4}-\d{2}-\d{2})/.exec(text);
  const sum = /Opening Balance\s+Total Debit\s+Total Credit\s+Closing Balance\s*\n\s*([\d,]+\.\d{2})\s+[\d,]+\.\d{2}\s+[\d,]+\.\d{2}\s+([\d,]+\.\d{2})/.exec(text);
  const start = rows.findIndex((l) => /^\s+Opening Balance\s+[\d,]+\.\d{2}\s*$/.test(l));
  if (!per || !sum || start < 0) return null;
  const anchor = /^(\d{2})-([A-Z][a-z]{2})-(\d{4})\s+\d{2}-[A-Z][a-z]{2}-\d{4}\s+(.*?)\s*([\d,]+\.\d{2})\s+([\d,]+\.\d{2})\s*$/;
  const lines = [];
  let prev = num(sum[1]), cur = null;
  for (let i = start + 1; i < rows.length; i++) {
    const l = rows[i], m = anchor.exec(l), t = l.trim();
    if (m) {
      if (cur) lines.push(cur);
      const value = num(m[5]), balance = num(m[6]), delta = r2(balance - prev);
      const fits = Math.abs(Math.abs(delta) - value) < 0.011, amount = fits ? delta : (delta >= 0 ? value : -value);
      cur = { date: `${m[3]}-${MON[m[2].toLowerCase()]}-${m[1]}`, text: m[4].trim(), amount: r2(amount), balance, gap: fits ? 0 : r2(delta - amount) };
      prev = balance;
    } else if (cur && t && !/^(Page \d|Date\b|Cheque|Debit|Credit|Balance|Transaction|Value|No$|Closing|Total|This is|Registered)/i.test(t) && lines.length < 100000) cur.text = (cur.text + " " + t).replace(/\s+/g, " ").trim();
    else if (!t && cur) { lines.push(cur); cur = null; }
  }
  if (cur) lines.push(cur);
  return { bank: "IDFC FIRST", period: [per[1], per[2]], opening: num(sum[1]), closing: num(sum[2]), lines };
}
/** ICICI monthly statement: a PPF section and a Savings section, each opening with a B/F line; details wrap above and below the dated line. */
function icici(text) {
  const rows = text.split("\n"), out = [];
  const head = /^\s*Statement of Transactions in (PPF|Savings) Account/;
  const bf = /^(\d{2})-(\d{2})-(\d{4})\s+B\/F\s+([\d,]+\.\d{2})\s*$/;
  const tx = /^(\d{2})-(\d{2})-(\d{4})\s+(.*?)\s*([\d,]+\.\d{2})\s+([\d,]+\.\d{2})\s*$/;
  const noise = /^(DATE\s+MODE|Total:|Page \d|STATEMENT SUMMARY|Never share|Visit www|\d{6}\/)/;
  const sections = [];
  rows.forEach((l, i) => { const m = head.exec(l); if (m) sections.push({ kind: m[1], from: i }); });
  const state = {};   // a section can carry on from the last one of the same account (no new B/F line)
  sections.forEach((sec, k) => {
    const end = k + 1 < sections.length ? sections[k + 1].from : rows.length;
    const st = state[sec.kind] || (state[sec.kind] = { opening: null, prev: null, lines: [] });
    const anchors = [];
    for (let i = sec.from; i < end; i++) {
      const b = bf.exec(rows[i]);
      if (b) { if (st.opening == null) st.opening = num(b[4]); if (st.prev == null) st.prev = num(b[4]); continue; }
      const m = tx.exec(rows[i]);
      if (m && st.prev != null && !/^(Total|B\/F)/.test(m[4].trim())) anchors.push({ i, m });
    }
    anchors.forEach((a, n) => {
      const value = num(a.m[5]), balance = num(a.m[6]), delta = r2(balance - st.prev);
      const fits = Math.abs(Math.abs(delta) - value) < 0.011, amount = fits ? delta : (delta >= 0 ? value : -value);
      const bits = [];
      if (a.m[4].trim()) bits.push(a.m[4].trim());
      const grab = (j) => { const t = rows[j].trim(); if (t && !noise.test(t) && !tx.test(rows[j]) && !bf.test(rows[j])) bits.push(t); };
      const above = a.i - 1, prevAnchor = n ? anchors[n - 1].i : sec.from + 1;
      if (above > prevAnchor && rows[above].trim()) bits.unshift(rows[above].trim());
      for (let j = a.i + 1; j < end && j <= a.i + 2; j++) { if (tx.test(rows[j]) || bf.test(rows[j])) break; grab(j); }
      st.lines.push({ date: `${a.m[3]}-${a.m[2]}-${a.m[1]}`, text: bits.join(" ").replace(/\s+/g, " ").trim(), amount: r2(amount), balance, gap: fits ? 0 : r2(delta - amount) });
      st.prev = balance;
    });
  });
  for (const [kind, st] of Object.entries(state)) if (st.opening != null) out.push({ bank: "ICICI " + kind, opening: st.opening, closing: st.prev, lines: st.lines });
  return out;
}
/** ICICI "transaction history" download (numbered rows, dd.mm.yyyy, no commas); needs the balance before its first row. */
function iciciHistory(text, before) {
  const rows = text.split("\n"), anchor = /^\s*(\d+)\s+(\d{2})\.(\d{2})\.(\d{4})\s+([\d.]+)\s+([\d.]+)\s*$/;
  const hits = []; rows.forEach((l, i) => { const m = anchor.exec(l); if (m) hits.push({ i, m }); });
  let prev = before; const lines = [];
  hits.forEach((h, k) => {
    const value = Number(h.m[5]), balance = Number(h.m[6]), delta = r2(balance - prev);
    const fits = Math.abs(Math.abs(delta) - value) < 0.011, amount = fits ? delta : (delta >= 0 ? value : -value);
    const stop = k + 1 < hits.length ? hits[k + 1].i - 1 : rows.length, bits = [];
    for (let j = h.i + 1; j < stop && j <= h.i + 6; j++) { const t = rows[j].trim(); if (t && !/^\d{6,}$/.test(t) && !/^(\d+|Page \d+)$/.test(t)) bits.push(t); }
    lines.push({ date: `${h.m[4]}-${h.m[3]}-${h.m[2]}`, text: bits.join(" ").replace(/\s+/g, " ").trim(), amount: r2(amount), balance, gap: fits ? 0 : r2(delta - amount) });
    prev = balance;
  });
  return { bank: "ICICI Savings", opening: before, closing: prev, lines };
}
/** Federal Bank (newest first): date, details, signed amount, balance; the lines below carry the narration and a transaction id. */
function federal(text) {
  if (/Statement of account for the period of/i.test(text)) return federalOwn(text);
  const rows = text.split("\n"), anchor = /^\s*(\d{2})-(\d{2})-(\d{4})\s+(.*?)\s+([+-]) ([\d,]+\.\d{2})\s+([\d,]+\.\d{2})\s*$/;
  const open = /Opening balance[\s\S]{0,80}?₹\s*([\d,]+\.\d{2})/.exec(text), close = /Closing Balance[\s\S]{0,160}?₹\s*[\d,]+\.\d{2}\s+₹\s*[\d,]+\.\d{2}\s+₹\s*[\d,]+\.\d{2}\s+₹\s*([\d,]+\.\d{2})/.exec(text);
  const hits = []; rows.forEach((l, i) => { const m = anchor.exec(l); if (m) hits.push({ i, m }); });
  const got = hits.map((h, k) => {
    const stop = k + 1 < hits.length ? hits[k + 1].i : rows.length, bits = [h.m[4].trim()];
    for (let j = h.i + 1; j < stop; j++) { const t = rows[j].trim(); if (t && !/^Transaction ID/.test(t)) bits.push(t); }
    return { date: `${h.m[3]}-${h.m[2]}-${h.m[1]}`, text: bits.join(" ").replace(/\s+/g, " ").trim(), amount: (h.m[5] === "-" ? -1 : 1) * num(h.m[6]), balance: num(h.m[7]) };
  }).reverse();   // oldest first
  let prev = open ? num(open[1]) : null;
  const lines = got.map((l) => { const g = prev == null ? 0 : r2(l.balance - prev - l.amount); prev = l.balance; return { ...l, gap: g }; });
  return { bank: "Federal Bank", opening: open ? num(open[1]) : null, closing: close ? num(close[1]) : prev, lines };
}

/** Rows of a statement printed oldest first: the lines under a row (up to a blank one) carry the rest of its details; the balance proves each amount. */
function ordered(rows, anchor, opening, read) {
  const lines = [];
  let prev = opening, cur = null;
  for (const row of rows) {
    const m = anchor.exec(row), t = row.trim();
    if (m) {
      const l = read(m), gap = r2(l.balance - prev - l.amount);
      cur = { ...l, gap: Math.abs(gap) <= 0.011 ? 0 : gap };   // banks print the opening a paisa out now and then
      prev = l.balance; lines.push(cur);
    } else if (!t || /GRAND TOTAL|Closing Balance|All dates|^Visit /i.test(t)) cur = null;
    else if (cur) cur.text = (cur.text + " " + t).replace(/\s+/g, " ").trim();
  }
  return { lines, closing: prev };
}
/** Federal Bank's own monthly e-statement: date, value date, details, type, id, withdrawal, deposit, balance, Cr/Dr. */
function federalOwn(text) {
  const open = /Opening Balance\s+OPNBAL\s+([\d,.]+)\s+(CR|DR)/i.exec(text);
  if (!open) return { bank: "Federal Bank", opening: null, closing: null, lines: [] };
  const signed = (v, side) => (side === "DR" ? -1 : 1) * num(v), opening = signed(open[1], open[2].toUpperCase());
  const anchor = /^\s*(\d{2})\/(\d{2})\/(\d{4})\s+\d{2}\/\d{2}\/\d{4}\s+(.*?)\s+[A-Z]{2,6}\s+[A-Z]?\d+\s+(?:\S+\s+)??([\d,]+(?:\.\d+)?)\s+([\d,]+(?:\.\d+)?)\s+([\d,]+(?:\.\d+)?)\s+(CR|DR)\s*$/;
  const r = ordered(text.split("\n"), anchor, opening, (m) => ({ date: `${m[3]}-${m[2]}-${m[1]}`, text: m[4].trim(), amount: r2(num(m[6]) - num(m[5])), balance: signed(m[7], m[8]) }));
  return { bank: "Federal Bank", opening, closing: r.closing, lines: r.lines };
}
/** SBI statement downloaded from the app: date, value date, details, ref, debit, credit, balance. The details wrap above and below. */
function sbiDownload(text) {
  const anchor = /^\s*(\d{2})\/(\d{2})\/(\d{4})\s+\d{2}\/\d{2}\/\d{4}\s+(.*?)\s+(-|\d+)\s+(?:-\s+)?(-|[\d,]+\.\d{2})\s+(-|[\d,]+\.\d{2})\s+([\d,]+\.\d{2})\s*$/;
  const kind = /^(DEP TFR|WDL TFR|CEMTEX|POS |ATM |CHQ |INB |CASH |DEBIT|CREDIT|INTEREST)/, end = /^(Page no|Balance$|Statement Summary|Brought Forward|Please do not)/i;
  const val = (v) => (v === "-" ? 0 : num(v)), lines = [];
  let before = [], cur = null;
  for (const row of text.split("\n")) {
    const t = row.trim(), m = anchor.exec(row);
    if (m) { cur = { date: `${m[3]}-${m[2]}-${m[1]}`, text: [...before, m[4].trim()].join(" "), amount: r2(val(m[7]) - val(m[6])), balance: num(m[8]) }; lines.push(cur); before = []; }
    else if (!t || end.test(t)) { cur = null; }
    else if (kind.test(t)) { before = [t]; cur = null; }
    else if (cur) cur.text = `${cur.text} ${t}`;
    else if (before.length) before.push(t);
  }
  const sum = /([\d,]+\.\d{2})CR\s+(\d+)\s+(\d+)\s+([\d,]+\.\d{2})\s+([\d,]+\.\d{2})\s+([\d,]+\.\d{2})CR/.exec(text);
  const opening = sum ? num(sum[1]) : lines.length ? r2(lines[0].balance - lines[0].amount) : null;
  let prev = opening;
  const checked = lines.map((l) => { const gap = r2(l.balance - prev - l.amount); prev = l.balance; return { ...l, text: l.text.replace(/\s+/g, " ").trim(), gap: Math.abs(gap) <= 0.011 ? 0 : gap }; });
  // the statement's own summary must agree: counts, totals and closing balance
  const total = (sign) => r2(checked.filter((l) => l.amount * sign > 0).reduce((a, l) => a + l.amount * sign, 0));
  const count = (sign) => checked.filter((l) => l.amount * sign > 0).length;
  const agrees = !!sum && count(-1) === Number(sum[2]) && count(1) === Number(sum[3]) && total(-1) === num(sum[4]) && total(1) === num(sum[5]) && prev === num(sum[6]);
  return { bank: "SBI Savings", opening, closing: sum ? num(sum[6]) : prev, lines: agrees ? checked : checked.map((l) => ({ ...l, gap: l.gap || 0.02 })) };
}
/** SBI savings e-account statement: dd-mm-yy, details, credit, debit, balance. */
function sbi(text) {
  if (/Statement From\s*:/i.test(text)) return sbiDownload(text);
  const open = /Balance on \d{2}-\d{2}-\d{2}:\s+([\d,]+\.\d{2})/.exec(text), close = /Closing Balance on \d{2}-\d{2}-\d{2}:\s+([\d,]+\.\d{2})/.exec(text);
  if (!open || !close) return { bank: "SBI Savings", opening: null, closing: null, lines: [] };
  const anchor = /^\s*(\d{2})-(\d{2})-(\d{2})\s+(.*?)\s+(-|[\d,]+(?:\.\d{2})?)\s+(-|[\d,]+(?:\.\d{2})?)\s+([\d,]+\.\d{2})\s*$/;   // an empty column is "0" or "-"
  const val = (v) => (v === "-" ? 0 : num(v));
  const r = ordered(text.split("\n"), anchor, num(open[1]), (m) => ({ date: `20${m[3]}-${m[2]}-${m[1]}`, text: m[4].replace(/\s+-$/, "").replace(/\s+/g, " ").trim(), amount: r2(val(m[5]) - val(m[6])), balance: num(m[7]) }));
  // the last row must reach the printed closing balance, or a row was not read
  if (Math.abs(r.closing - num(close[1])) > 0.011) return { bank: "SBI Savings", opening: num(open[1]), closing: num(close[1]), lines: r.lines.map((l) => ({ ...l, gap: l.gap || r2(num(close[1]) - r.closing) })) };
  return { bank: "SBI Savings", opening: num(open[1]), closing: num(close[1]), lines: r.lines };
}

/** Bank of Maharashtra: numbered rows with the details on the row and the lines around it; amount + balance are the last two figures. */
function bom(text, openingBalance) {
  const rows = text.split("\n"), row = /^\s*(\d+)\s+(\d{2})\/(\d{2})\/(\d{4})\s+(.*)$/, money = /\d{1,3}(?:,\d{2,3})*\.\d{2}|\d+\.\d{2}/g;
  const hits = []; rows.forEach((l, i) => { const m = row.exec(l); if (m && (m[5].match(money) || []).length >= 1) hits.push({ i, m }); });
  const start = rows.findIndex((l) => /Sr No\s+Date\s+Particulars/.test(l));
  let prev = openingBalance == null ? 0 : openingBalance;
  const lines = hits.map((h, k) => {
    const figs = h.m[5].match(money) || [], balance = num(figs[figs.length - 1]), value = figs.length > 1 ? num(figs[figs.length - 2]) : balance;
    const delta = r2(balance - prev), fits = Math.abs(Math.abs(delta) - value) < 0.011;
    const above = [], below = [];
    for (let j = h.i - 1; j > (k ? hits[k - 1].i : start) && j > h.i - 3; j--) { const t = rows[j].trim(); if (t && !/^\/?Reference No/.test(t) && !/^(\d{4}-|DIGITALBANKING|UNIT|AURANGABAD|OFF|CENTRAL)/.test(t)) above.unshift(t.replace(/\s{2,}.*$/, "")); }
    const own = h.m[5].replace(money, " ").replace(/\s+(UPI|ATM\/POS|OFF|UNIT|AURANGABAD)\s*$/, " ").replace(/\s+/g, " ").trim();
    const prevBalance = prev; prev = balance;
    return { date: `${h.m[4]}-${h.m[3]}-${h.m[2]}`, text: (above.join(" ") + " " + own).replace(/\s+/g, " ").trim(), amount: r2(fits ? delta : (delta >= 0 ? value : -value)), balance, gap: fits || openingBalance == null && k === 0 ? 0 : r2(delta - (delta >= 0 ? value : -value)), _prev: prevBalance };
  });
  return { bank: "Bank of Maharashtra", opening: openingBalance == null ? null : openingBalance, closing: prev, lines: lines.map(({ _prev, ...l }) => l) };
}
module.exports = { idfc, idfcYearly, icici, iciciHistory, federal, bom, sbi, num, r2 };
