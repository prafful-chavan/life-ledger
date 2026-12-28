# Life Ledger MCP

A local, read-only MCP server that lets Claude read your live household data and analyse it. It runs only on your Mac.

## How it works
- Each tool call pulls the latest encrypted vault from your sync gateway, decrypts it **in memory** with your vault password and answers from it. Nothing is cached on disk.
- The vault password is kept only in the macOS Keychain (item `life-ledger-mcp`). Remove it any time with `node mcp/setup.js --remove`.
- Nominees, policy notes/numbers and dates of birth are never returned (ages only).
- There are no write tools. The server cannot change your vault.

## One-time setup (you run these in your own Terminal)
```bash
node mcp/setup.js
```
It asks for the Apps Script gateway URL (the one in Life Ledger → Settings → Stock Prices) and your vault password (hidden), checks that it can decrypt the vault, then stores the password in the Keychain.

Register the server with Claude Code. For the Claude desktop app's Chat tab, add it under `mcpServers` in `~/Library/Application Support/Claude/claude_desktop_config.json` (command: the full path to node, args: the full path to `mcp/server.js`) and restart the app:
```bash
claude mcp add life-ledger -- node "$PWD/mcp/server.js"
```

## Tools
- `daily_pack` — everything for the morning email in one call (≈20s: it fetches public price history).
- `holdings_table` (funds | stocks | us) — per holding: value, return, XIRR, trend, RSI, 50/200-day averages, the app's verdict, review-below / target levels with the holding's value at each, tax if sold.
- `tax_report` — gains by lot (FIFO), this year's realised gains, the ₹1.25L exemption left per person, harvesting ideas, old-vs-new regime estimate, what a CA still needs from you.
- `fitness` — body, workouts, steps, streaks (no habit names), net-worth milestone pace, SIP progress.
- `calendar` — birthdays, renewals, tax dates, salary day.
- Raw data, every month: `list_data` (every list in the app with row counts, fields and date span, plus `bankLines` and `cardLines` from the sealed files in the synced Drive folder), `get_records` (any list's rows, filter by month / dates / field / text, 500 rows a page; page with `offset` until `nextOffset` is null) and `group_records` (counts and totals by any fields, e.g. category + note). Never sent: AI keys, dates of birth (ages only), mobile digits, insurance nominees.
- Overview tools: `household_brief`, `net_worth`, `mutual_funds`, `stocks`, `us_stocks`, `expenses`, `health_check`, `protection`, `goals`, `data_freshness`.

## Tax profile (optional, stays on your Mac)
`~/.life-ledger-mcp/tax-profile.json`, e.g. `{"Me": {"regime": "new", "rentPaidMonthly": 20000, "section80COther": 150000, "section80D": 25000}, "Wife": {}}`. The more of it is filled in, the sharper `tax_report` gets.

## Known data limits
- Indian stock rows carry the sheet's import date, not the real buy date, so their tax is shown as a range until real dates are supplied.
- Price levels come from price history only (no fundamentals or news).

## Daily brief
`briefing-prompt.md` is the instruction set for the morning analysis. It writes a Gmail **draft**; it does not send.

## Limits
- Prices are as fresh as the last time the app was open on any device (the vault carries the last fetched prices). `data_freshness` reports the age.
- Rules of thumb only; not licensed investment or tax advice.

## Monthly statements from Gmail
1. In a Claude session with the Gmail connector: search for new statement mails (senders in `statement-mail.js`), download each PDF, write a manifest `[{source, file, messageId, name}]` (`name` = greeting name from the mail body).
2. `node mcp/statements-open.js MANIFEST.json TEXTDIR [--mobile DIGITS]` — opens the PDFs (passwords built in memory from the vault birth date).
3. `node mcp/statements-run.js TEXTDIR` — dry run; each statement must prove itself (balance arithmetic) and fit what is loaded. `--write` saves. One bad statement never blocks the others. `--email` mails the household about any that could not be opened or loaded, or are overdue. A statement already loaded reports SAME and changes nothing.
Sources done: idfc-card, icici-card, au-card, yes-card, sbi-card, idfc-bank, icici-bank. federal-bank (fedmail@federal.bank.in monthly, or INDmoney), bom-bank (mahaalert) and sbi-bank (cbssbi.cas; needs --mobile LAST5, or people.me.mobileLast5 in the vault) also arrive by Gmail. Load several SBI months oldest first, or the later ones report GAP. SBI card password = DDMMYYYY + last 4 card digits (read from the vault bills; nothing to supply).
Hand-downloaded statements (only if the Gmail ones stop arriving): download from the bank app, then open with sources `federal-bank` / `bom-bank` and run `statements-run.js`. `node mcp/statements-status.js` shows last loaded day per account. A scheduled reminder (`manual-bank-statements-reminder`, 2nd of each month) tells you which to fetch.
