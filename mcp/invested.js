"use strict";
/**
 * What went into investments this month, for both of you, and what came in.
 * Pure: state + today in, plain numbers out. Nothing is guessed:
 *  - mutual funds: purchases dated in the month (sales are not subtracted; they are not "new money")
 *  - Indian shares and ETFs: broker buys dated in the month (trade files loaded so far), plus any share lot with a
 *    known buy date that falls after the last loaded trade (so nothing is counted twice)
 *  - US shares: the rise in the app's own "money added" figure between the last record of the previous month and the
 *    latest record (in dollars, converted at that record's rate). US rows carry one date per holding, so a top-up to an
 *    old holding is invisible there; the daily record is the only dated source. Left out (null) when there is no such pair
 *  - earned: salary and other income rows dated in the month; before the month's pay has arrived, the latest month that has any
 *    (pay at month end funds the next month, so that is the number to set investing against)
 * What is not counted is said in `notes`, never silently dropped.
 */
const num = (v) => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const day = (r) => String((r && (r.purchaseDate || r.date)) || "").slice(0, 10);
const owner = (o) => (/wife/i.test(String(o || "")) ? "Wife" : "Me");
const SALE = /REDEEM|REDEMPT|SELL|SOLD|WITHDRAW|SWITCH OUT|PAYOUT|^[RS]$/i;
const isSale = (t) => SALE.test(String((t && (t.transactionType || t.type)) || "").trim());
const r0 = (v) => Math.round(v);
const monthName = (ym) => ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][+String(ym).slice(5, 7)] || ym;

function earnedFor(state, month) {
  const by = {};
  for (const r of state.income || []) {
    const m = day(r).slice(0, 7);
    if (!m || m > month) continue;
    (by[m] = by[m] || { Me: 0, Wife: 0 })[owner(r.person)] += num(r.netSalary) || num(r.amount);
  }
  const months = Object.keys(by).sort();
  const pick = by[month] ? month : months.filter((m) => m < month).pop();
  if (!pick) return null;
  return { month: pick, me: r0(by[pick].Me), wife: r0(by[pick].Wife), total: r0(by[pick].Me + by[pick].Wife) };
}

function usStocksAdded(state, month, today) {
  const rows = (state.netWorthHistory || []).filter((h) => h && h.contributed && h.contributed.usStocksUsd != null && h.date).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const start = month + "-01";
  const base = rows.filter((h) => h.date < start).pop();
  const last = rows.filter((h) => h.date >= start && h.date <= String(today)).pop();
  if (!base || !last) return null;
  const fx = num(last.fxRate) || num(base.fxRate) || num((state.fx || {}).usdInr);
  if (!fx) return null;
  // Sales of US shares inside the month would hide purchases, so only a rise is reported
  return Math.max(0, num(last.contributed.usStocksUsd) - num(base.contributed.usStocksUsd)) * fx;
}

function investedThisMonth(state, today) {
  const s = state || {}, month = String(today).slice(0, 7);
  const by = { Me: { mf: 0, shares: 0, us: 0 }, Wife: { mf: 0, shares: 0, us: 0 } };

  for (const t of s.mutualFunds || []) {
    if (isSale(t) || day(t).slice(0, 7) !== month) continue;
    by[owner(t.owner)].mf += num(t.invested);
  }

  const trades = s.brokerTrades || [];
  const tradesThrough = trades.reduce((m, t) => (t.date > m ? t.date : m), "");
  let sold = 0;
  for (const t of trades) {
    if (String(t.date).slice(0, 7) !== month) continue;
    const amt = num(t.qty) * num(t.price);
    if (String(t.side).toLowerCase() === "buy") by[owner(t.owner)].shares += amt; else sold += amt;
  }
  for (const l of s.stocks || []) {
    if (l.buyDateKnown !== true || day(l).slice(0, 7) !== month || day(l) <= tradesThrough) continue;
    by[owner(l.owner)].shares += num(l.invested);
  }

  const notes = [];
  const usRows = s.usstocks || [];
  const usTotal = usStocksAdded(s, month, today);
  let us = null;
  if (usTotal == null) { if (usRows.length) notes.push("US shares: no daily record of money added yet for a month-start comparison"); }
  else {
    us = usTotal;
    const owners = [...new Set(usRows.map((r) => owner(r.owner)))];
    if (owners.length === 1) by[owners[0]].us = usTotal;
    else if (owners.length > 1) {
      const tot = usRows.reduce((t, r) => t + num(r.invested), 0) || 1;
      for (const o of owners) by[o].us = usTotal * usRows.filter((r) => owner(r.owner) === o).reduce((t, r) => t + num(r.invested), 0) / tot;
    }
  }
  if (tradesThrough && tradesThrough < today.slice(0, 7) + "-01") notes.push(`Indian share trades are loaded only up to ${tradesThrough}, so this month's share buys are not in yet`);
  else if (tradesThrough && tradesThrough < String(today)) notes.push(`Indian share trades are loaded up to ${tradesThrough}; later buys are not in yet`);
  notes.push("Not counted: PPF, FD, EPF and NPS top-ups, physical gold");

  const sum = (k) => by.Me[k] + by.Wife[k];
  const mf = sum("mf"), shares = sum("shares"), usv = us == null ? 0 : sum("us");
  const row = (o) => ({ mf: r0(by[o].mf), shares: r0(by[o].shares), us: r0(by[o].us), total: r0(by[o].mf + by[o].shares + by[o].us) });
  return {
    month, monthLabel: monthName(month),
    mf: r0(mf), shares: r0(shares), us: us == null ? null : r0(usv), total: r0(mf + shares + usv),
    byOwner: { Me: row("Me"), Wife: row("Wife") },
    sharesSold: r0(sold), sharesTradesThrough: tradesThrough || null,
    earned: earnedFor(s, month), notes,
  };
}

module.exports = { investedThisMonth };
