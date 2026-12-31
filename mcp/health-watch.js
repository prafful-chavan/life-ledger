/**
 * Life Ledger MCP — "is everything still working?" (pure).
 *
 * check(input) → { items, problems, status }   render(result, { today }) → { subject, html, text, send, kind }
 *
 * Looks at the things that fail quietly: the cloud copy, the price sources, holdings without a price, days missing from
 * the net-worth history, repeated rows, the weekly INDmoney check, the monthly tax-law check and the tax engine's
 * reference cases. Each finding says what it is, why it matters and what to do. A scheduled task emails the result only
 * when something needs attention, plus a short "all healthy" note on Sundays.
 */
const { kit } = require("./brief-render.js");
const Cards = require("../cards-core.js"), Refresh = require("./daily-refresh.js");
const { card, chip, h2, small, wrap, sealed, esc, dateLong, daysBetween } = kit;

const num = (v) => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const dayOfWeek = (iso) => new Date(iso + "T00:00:00Z").getUTCDay();   // 0 Sunday … 6 Saturday
const isoOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const hrs = (n) => (n >= 48 ? `${Math.round(n / 24)} days` : Math.round(n) === 1 ? "1 hour" : `${Math.round(n)} hours`);

/** Prices are expected to be fresh on a working day; over a weekend or on Monday morning they can be ~3 days old. */
const BACKUP_DAYS = 3;       // the Spending app saves to Dropbox about once a day
const HAND_KEPT_DAYS = 45;   // a balance only the household can update is asked about after this long
const FIRST_BRIEF_DUE = "2026-11-19";   // the cloud brief's first scheduled run is 18 Nov at 10 am; one day of grace

function priceLimitHours(today) { const d = dayOfWeek(today); return d === 0 || d === 6 || d === 1 ? 84 : 40; }

function check(input) {
  const { state = {}, today, nowMs = Date.now(), fresh = {}, integrity = { alerts: [] }, lawWatch = {}, holdingsCheck = null, balanceSync = null, briefRun = null, taxCases = null, source = {} } = input;
  const items = [];
  const add = (id, level, title, detail, action) => items.push({ id, level, title, detail, action: action || "" });

  // 1. The cloud copy: did this run read the live vault, and when did any device last save?
  if (source.fromCache) {
    add("cloud", "fail", "The cloud copy could not be reached", `This check used the saved copy from ${source.cachedAt ? dateLong(String(source.cachedAt).slice(0, 10)) : "an earlier day"}${source.reason ? ` (${String(source.reason).slice(0, 80)})` : ""}.`, "Open the app once and use Settings → Sync now. If it says offline, the Apps Script web app may need to be redeployed.");
  } else {
    add("cloud", "ok", "Cloud copy reachable", "The latest vault was read from the cloud.");
    if (source.updatedAt) {
      const age = (nowMs - Date.parse(source.updatedAt)) / 3600000;
      if (age > 24 * 7) add("last-save", "warn", "No device has saved for a week", `The newest save was ${hrs(age)} ago. Prices only refresh when the app is opened.`, "Open the app on any device so prices and the daily record update.");
      else add("last-save", "ok", "A device saved recently", `The newest save was ${hrs(age)} ago.`);
    }
  }

  // 2. Price sources
  const limit = priceLimitHours(today);
  for (const [key, label, be] of [["mutualFundsHoursOld", "Mutual fund NAVs", "are"], ["stocksHoursOld", "Indian share prices", "are"], ["usStocksHoursOld", "US share prices", "are"], ["goldHoursOld", "The gold rate", "is"]]) {
    const h = fresh[key];
    if (h == null) { if (key !== "goldHoursOld") add("price-" + key, "warn", `${label} ${be === "is" ? "has" : "have"} no date`, "No price time is recorded, so their age cannot be judged.", "Open the app and press Refresh prices."); continue; }
    if (h > limit * (key === "goldHoursOld" ? 1.5 : 1)) add("price-" + key, "warn", `${label} ${be} ${hrs(h)} old`, `They normally refresh whenever the app is open. Older than ${hrs(limit)} on ${dayOfWeek(today) === 1 || dayOfWeek(today) === 0 || dayOfWeek(today) === 6 ? "a weekend" : "a working day"} means a source failed or the app was not opened.`, "Open the app and press Refresh prices. If one source stays old, tell me which.");
    else add("price-" + key, "ok", `${label} ${be} fresh`, `${hrs(h)} old.`);
  }

  // 2b. The price's own date: a source can answer every hour and still hand out last week's NAV
  const navDays = (state.mutualFunds || []).map((r) => Refresh.dayNo(r.navDate)).filter(Number.isFinite);
  if (navDays.length) {
    const newest = Math.max(...navDays), late = Refresh.weekdaysBetween(newest, Date.parse(today) / 864e5);
    if (late > 3) add("nav-date", "warn", "Fund prices are from an old day", `The newest fund price is from ${dateLong(isoOf(newest * 864e5))}, ${late} working days ago.`, "Ask Claude to look at the fund price source.");
    else add("nav-date", "ok", "Fund prices are from a recent day", `The newest is from ${dateLong(isoOf(newest * 864e5))}.`);
  }
  // 2c. Expenses changed in the Spending app that nobody has confirmed
  const waiting = num((state.spendingImport || {}).waiting);
  if (waiting) add("expenses-waiting", "warn", `${waiting} changed expenses are waiting`, "The newest Spending app backup is much smaller than before, so nothing was removed. If you really changed or deleted that many, the old copies are counted twice here.", "In the app: Settings, Spending app import, Import now, then confirm.");
  // 2d. The Spending app backups themselves: a phone that stopped saving, or an expense that is only on one side
  const seen = Object.entries((state.spendingImport || {}).seen || {});
  for (const [name, s] of seen) {
    if (!Number.isFinite(Date.parse(s.savedAt))) continue;
    const age = daysBetween(isoOf(Date.parse(s.savedAt) + 5.5 * 3600e3), today);
    if (age > BACKUP_DAYS) add("spending-backup-" + name, "warn", `${name}'s Spending app has stopped backing up`, `The last backup in Dropbox is from ${dateLong(isoOf(Date.parse(s.savedAt) + 5.5 * 3600e3))}, so newer expenses are not in Life Ledger.`, `Open the Spending app on ${name}'s phone and take a backup to Dropbox.`);
    if (num(s.absent)) add("spending-absent-" + name, "warn", `${num(s.absent)} of ${name}'s expenses are not in Life Ledger`, "They are in the Spending app but were deleted here.", "Delete them in the Spending app too, or ask Claude to bring them back.");
  }
  if (seen.length && !waiting && !items.some((i) => /^spending-/.test(i.id))) add("spending", "ok", "Expenses match the Spending apps", "Every expense in the newest backups is here.");

  // 3. Holdings without a price (a purchase that never got priced is silently valued at cost or zero)
  const noPriceStocks = (state.stocks || []).filter((s) => num(s.quantity) > 0 && !(num(s.currentPrice) > 0));
  const noPriceUs = (state.usstocks || []).filter((s) => num(s.quantity) > 0 && !(num(s.currentPrice) > 0));
  const funds = new Map();
  for (const t of state.mutualFunds || []) { const k = (t.fundName || "?") + "|" + (t.owner || "Me"); const f = funds.get(k) || { units: 0, nav: 0 }; f.units += (/^red/i.test(String(t.transactionType || "")) ? -1 : 1) * num(t.units); if (num(t.latestNav) > 0) f.nav = num(t.latestNav); funds.set(k, f); }
  const noNav = [...funds.entries()].filter(([, f]) => f.units > 0.001 && !(f.nav > 0)).map(([k]) => k.split("|")[0]);
  const missing = [...noPriceStocks.map((s) => s.symbol || s.company), ...noPriceUs.map((s) => s.symbol), ...noNav];
  if (missing.length) add("no-price", "warn", `${missing.length} holding${missing.length === 1 ? " has" : "s have"} no price`, `${missing.slice(0, 5).join(", ")}${missing.length > 5 ? ` and ${missing.length - 5} more` : ""}. Net worth counts them wrongly until they are priced.`, "Check the symbol or scheme code in the app (edit the holding), then Refresh prices.");
  else add("no-price", "ok", "Every holding has a price", "No share, US share or fund is missing a price.");

  // 4. Net worth history: a working day with no record is a hole in every chart
  const hist = new Set((state.netWorthHistory || []).map((h) => h.date));
  const holes = [];
  for (let i = 1; i <= 7; i++) { const d = isoOf(Date.parse(today + "T00:00:00Z") - i * 864e5), w = dayOfWeek(d); if (w !== 0 && w !== 6 && !hist.has(d)) holes.push(d); }
  if (holes.length) add("history", "warn", `${holes.length} working day${holes.length === 1 ? "" : "s"} missing from the net worth history`, `${holes.slice(0, 4).map(dateLong).join(", ")}. The app records a day only when it is opened.`, "Nothing to fix for past days; the app fills some from price records. Open it daily to avoid new gaps.");
  else add("history", "ok", "Net worth history has no gaps", "Every working day in the last week has a record.");

  // 5. Data integrity (repeated rows, unexplained jumps)
  for (const a of integrity.alerts || []) add("integrity-" + a.topic, a.level === "critical" ? "fail" : "warn", a.topic || "Data check", a.text, a.level === "critical" ? "Do not trust any figure until this is fixed." : "");
  if (!(integrity.alerts || []).length) add("integrity", "ok", "No repeated rows or unexplained jumps", "Holdings and net worth passed the duplicate and jump checks.");

  // 6. INDmoney holdings check (weekly) and tax-law check (monthly)
  if (holdingsCheck && holdingsCheck.checkedOn) {
    const age = daysBetween(holdingsCheck.checkedOn, today);
    if (holdingsCheck.status === "gaps") add("holdings-check", "warn", "Holdings differ from INDmoney", ((holdingsCheck.gaps || []).filter((g) => g.confirmed).slice(0, 4).map((g) => `${g.name} (${g.who === "Me" ? "Prafful" : g.who === "Wife" ? "Archana" : g.who})`).join(", ")) || "See the app's Data health.", "Check those holdings in the broker's own app, then run Sync Holdings.");
    else if (age > 10) add("holdings-check", "warn", "The weekly INDmoney check is overdue", `It last ran on ${dateLong(holdingsCheck.checkedOn)}.`, "Run the scheduled task “life-ledger-holdings-check” from the Scheduled tab.");
    else add("holdings-check", "ok", "Holdings match INDmoney", `Last checked ${dateLong(holdingsCheck.checkedOn)}.`);
  } else add("holdings-check", "warn", "The INDmoney check has no result yet", "It runs every Sunday morning.", "Run the scheduled task “life-ledger-holdings-check”.");
  // 6b. The nightly balance sync (bank savings, crypto, SGB, silver from INDmoney, run in the cloud at 8 pm)
  if (balanceSync && balanceSync.checkedOn) {
    const age = daysBetween(balanceSync.checkedOn, today), held = (balanceSync.held || []).slice(0, 3).map((h) => h.text).join(" ");
    if (balanceSync.status === "failed") add("balance-sync", "warn", "The nightly balance sync could not run", `${(balanceSync.problems || []).join("; ") || "INDmoney figures did not pass the checks."} Last attempt ${dateLong(balanceSync.checkedOn)}.`, "Open the routine “Life Ledger nightly balance sync” and read its last run.");
    else if (age > 2) add("balance-sync", "warn", "The nightly balance sync is overdue", `It last ran on ${dateLong(balanceSync.checkedOn)}.`, "Open the routine “Life Ledger nightly balance sync” and read its last run.");
    else if (balanceSync.status === "held") add("balance-sync", "warn", "The balance sync held some values back", held || "A value fell sharply or INDmoney showed nothing.", "Check the balance in the bank or broker app, then update it in the app.");
    else add("balance-sync", "ok", "Balances synced from INDmoney", `Last synced ${dateLong(balanceSync.checkedOn)}.`);
    const old = (balanceSync.byHand || []).filter((h) => h.date && daysBetween(h.date, today) > HAND_KEPT_DAYS);
    if (old.length) add("hand-kept", "warn", "A balance kept by hand is getting old", old.map((h) => `${h.text} (last set ${dateLong(h.date)})`).join("; "), "Look at that bank's app and update the balance in the app.");
  } else add("balance-sync", "warn", "The nightly balance sync has no result yet", "It runs every evening at 8 pm in the cloud.", "Open the routine “Life Ledger nightly balance sync” and run it once.");
  // 6b2. Card statements: the loader runs on the Mac, so this cloud check is what notices when one never arrived
  if (Array.isArray(state.cardStatements) && state.cardStatements.length) {
    const late = Cards.lateStatements(state.cardStatements, today);
    if (late.length) add("card-statements", "warn", late.length === 1 ? "A card statement is missing" : "Card statements are missing", late.map((l) => `${l.card}: none since ${dateLong(l.last)}, the next was expected about ${dateLong(l.expected)}`).join("; "), "Check the bill in the bank's app, then run “Load new bank and credit card statements” from the Scheduled tab on the Mac.");
    else add("card-statements", "ok", "Card statements are up to date", "Every card's latest statement is loaded.");
  }
  // 6c. The morning brief's own receipt (the cloud run at 10 am records it after the email is accepted); checked in the evening
  if (briefRun && briefRun.checkedOn) {
    if (briefRun.checkedOn < today) add("brief", "warn", "The morning brief did not go out today", `The last one was sent on ${dateLong(briefRun.checkedOn)}.`, "Open the routine “Life Ledger daily brief” and read its last run.");
    else add("brief", "ok", "Morning brief sent today", `Sent ${dateLong(briefRun.checkedOn)}.`);
  } else if (today >= FIRST_BRIEF_DUE) add("brief", "warn", "No record of the morning brief yet", "The cloud run saves a receipt after each email.", "Open the routine “Life Ledger daily brief” and read its last run.");
  if (lawWatch.stale) add("law", "warn", "The monthly tax-law check is overdue", lawWatch.checkedOn ? `It last ran on ${dateLong(lawWatch.checkedOn)}.` : "It has not run yet.", "Run the scheduled task for the law watch.");
  else add("law", "ok", "Tax-law check is up to date", lawWatch.checkedOn ? `Last checked ${dateLong(lawWatch.checkedOn)}.` : "The first check is not due yet.");

  // 7. The tax engine against its official reference cases
  if (taxCases) {
    if (taxCases.passed < taxCases.total) add("tax-engine", "fail", "The tax engine disagrees with an official example", `${taxCases.passed} of ${taxCases.total} reference cases agree.`, "Do not rely on tax figures until this is fixed.");
    else add("tax-engine", "ok", "Tax engine agrees with every reference case", `${taxCases.passed} of ${taxCases.total}.`);
  }

  const problems = items.filter((i) => i.level !== "ok");
  const status = problems.some((i) => i.level === "fail") ? "fail" : problems.length ? "warn" : "ok";
  return { items, problems, status, today };
}

function render(result, opts = {}) {
  const today = opts.today || result.today, sunday = dayOfWeek(today) === 0;
  const { items, problems, status } = result;
  const fails = problems.filter((p) => p.level === "fail").length;
  const send = problems.length > 0 || sunday || opts.force === true;
  const subject = problems.length ? `Life Ledger — needs attention (${problems.length}${fails ? `, ${fails} serious` : ""})` : `Life Ledger — weekly health: all good`;
  const tone = (l) => (l === "fail" ? "bad" : l === "warn" ? "warn" : "good");
  const label = (l) => (l === "fail" ? "Fix now" : l === "warn" ? "Look at this" : "OK");
  const headline = problems.length ? `${problems.length} thing${problems.length === 1 ? "" : "s"} need${problems.length === 1 ? "s" : ""} a look` : "Everything is working";
  const sub = problems.length ? "These fail quietly, which is why they are listed here." : `${items.length} checks passed. Sent on Sundays so you know the watch itself is alive.`;
  const block = (i) => `<div style="margin:0 0 12px">${chip(label(i.level), tone(i.level))} <b>${esc(i.title)}</b><div style="color:#5b6573;font-size:13px;line-height:19px">${esc(i.detail)}</div>${i.action ? `<div style="font-size:13px;line-height:19px;margin-top:2px"><b>What to do:</b> ${esc(i.action)}</div>` : ""}</div>`;
  const oks = items.filter((i) => i.level === "ok");
  const html = sealed(wrap(
    card(`<div style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#5b6573">Health watch</div><div style="font-size:24px;line-height:30px;font-weight:800;margin:2px 0 4px">${esc(headline)}</div><div style="color:#5b6573;font-size:13px">${esc(sub)}</div>`) +
    (problems.length ? h2("Needs attention") + card(problems.map(block).join("")) : "") +
    h2(problems.length ? "Working fine" : "All checks") + card(oks.map((i) => `<div style="margin:0 0 6px;font-size:13px">${chip("OK", "good")} <b>${esc(i.title)}</b> <span style="color:#5b6573">· ${esc(i.detail)}</span></div>`).join("") || "None.") +
    small("An automatic check of the app's own data and sources. It does not look at your accounts."), today, "Health watch"));
  const text = [`LIFE LEDGER — HEALTH WATCH, ${dateLong(today)}`, headline.toUpperCase(), "",
    ...(problems.length ? ["NEEDS ATTENTION", ...problems.map((i) => `- [${label(i.level)}] ${i.title}: ${i.detail}${i.action ? ` What to do: ${i.action}` : ""}`), ""] : []),
    "WORKING FINE", ...oks.map((i) => `- ${i.title} (${i.detail})`)].join("\n");
  return { subject, html, text, send, kind: status === "ok" ? "healthy" : "attention", problems: problems.length, serious: fails };
}

module.exports = { check, render, priceLimitHours, FIRST_BRIEF_DUE };
