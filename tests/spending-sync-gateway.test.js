// Which Dropbox files the Apps Script reader picks (made-up listing, no network)
const assert = require("assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const ctx = { Logger: { log() {} } }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "spending-sync.gs"), "utf8"), ctx);
const R = "/Apps/SpendingTracker/", f = (p, day, hhmm, size = 800000) => ({ ".tag": "file", id: p, name: p.split("/").pop(), path_display: R + p, server_modified: `2026-01-${day}T${hhmm}:00Z`, size });
const pick = (...e) => JSON.parse(JSON.stringify(ctx.pickSpendingFiles_(e))).map((x) => x.id);
const A = "Auto-AAA/Auto 31-Jan-2026 07:15:30", old = f("Auto-AAA/Auto 30-Jan-2026 08:00:00", 30, "02:30"), auto = f(A, 31, "01:45"), hand = f("31-Jan-2026 10:11:12", 31, "04:41");
assert.deepStrictEqual(pick(old, auto), [A], "the newest automatic backup of a device");
assert.deepStrictEqual(pick(old, auto, hand), ["31-Jan-2026 10:11:12"], "a newer backup made by hand is used, alone");
assert.deepStrictEqual(pick(hand, f("31-Jan-2026 09:20:10", 31, "03:50"), auto), ["31-Jan-2026 10:11:12"], "the newest of several made by hand");
assert.deepStrictEqual(pick(auto, f("30-Jan-2026 21:00:00", 30, "15:30")), [A], "an older one made by hand is ignored");
assert.deepStrictEqual(pick(auto, { ...hand, size: 300000 }), [A], "far smaller than the automatic one: not trusted");
assert.deepStrictEqual(pick(auto, f("31-Jan-2026 10:20:30/inside", 31, "05:00")), [A], "a file inside a folder is not a backup made by hand");
assert.deepStrictEqual(pick(auto, f("Sync/x/19", 31, "05:00"), f("Exports/31-Jan-2026 09:10:00", 31, "05:00"), f("report.csv", 31, "05:00"), f("31-Jan-2026 09:10:00.csv", 31, "05:00")), [A], "sync files, exports and other files are never a backup");
const B = "Auto-BBB/Auto 31-Jan-2026 07:00:00", second = f(B, 31, "01:20");
assert.deepStrictEqual(pick(auto, second, hand), [A, B], "two active devices: nobody knows whose the hand-made one is");
assert.deepStrictEqual(pick(f("Auto-BBB/Auto 1-Jan-2026 07:00:00", "01", "01:20"), auto, hand), ["31-Jan-2026 10:11:12"], "a device unused for weeks does not count");
assert.deepStrictEqual(pick(hand), ["31-Jan-2026 10:11:12"], "only backups made by hand");
assert.throws(() => pick({ ...hand, size: 12 }), /No backup files/);
// the listing comes in pages
const pages = [{ entries: [auto], has_more: true, cursor: "c" }, { entries: [hand], has_more: false }];
ctx.dropboxRpc_ = () => pages.shift(); assert.strictEqual(ctx.spendingFiles_("").map((x) => x.id).join(), "31-Jan-2026 10:11:12"); assert.strictEqual(pages.length, 0);
console.log("spending-sync gateway tests passed");
