// Nothing private may be published: the shapes, the comparison with a (made-up) vault, and the repository itself.
const assert = require("assert"), fs = require("fs"), path = require("path");
const P = require("../tools/privacy-check.js"), B = require("../tools/build-site.js");
const kinds = (t) => P.findShapes(t).map((x) => x.kind);
const j = (...a) => a.join("");   // the samples are put together here so this file does not hold them

assert.deepStrictEqual(kinds(j("id ABC", "PD1234E here")), ["PAN"]);
assert.deepStrictEqual(kinds(j("no 2345 ", "6789 0123")), ["Aadhaar"]);
assert.deepStrictEqual(kinds(j("call 98", "76512340")), ["phone number"]); assert.deepStrictEqual(kinds("call 9876543210"), [], "the usual made-up number is fine");
assert.deepStrictEqual(kinds(j("someone", "@gmail.com")), ["email address"]); assert.deepStrictEqual(kinds("a@example.com, statement@idfcfirst.bank.in"), []);
assert.deepStrictEqual(kinds(j("/Users", "/somebody/Documents")), ["home folder path"]); assert.deepStrictEqual(kinds(j("(b. ", "1980)")), ["birth year"]);
assert.deepStrictEqual(kinds(j("https://drive.google", ".com/file/d/1", "Zy".repeat(16), "/view")), ["Google file"]);
assert.deepStrictEqual(kinds(j("https://script.google", ".com/macros/s/", "Ab9".repeat(9), "/exec")), ["gateway address"]);
assert.deepStrictEqual(kinds(j("AI", "za", "x".repeat(35))), ["secret key"]); assert.deepStrictEqual(kinds(j("4321XXXXXXXX", "9876")), ["card number"]);
assert.strictEqual(P.findShapes(j("a\nb\nx@", "gmail.com"))[0].line, 3);

// a made-up vault: figures (also rounded, also with commas), share counts and names are found; round amounts and market prices are not
const m = P.markersFrom({ people: { me: { dob: "1931-02-03" } }, taxProfile: { marriageDate: "1955-06-07" }, banksaving: [{ value: 123987.4 }, { value: 50000 }], usstocks: [{ quantity: 2.7182818, currentPrice: 271828 }], goals: [{ name: "Cabin by the lake" }, { name: "Emergency fund" }], income: [{ organization: "Epsilon Works" }], documents: [{ id: "doc:abcdefghijklmnopqrstuvwx", name: "Blue_folder_2030.pdf" }] });
const hit = (t) => P.findPrivate(t, m).map((x) => x.kind);
assert.deepStrictEqual(hit("x = 123987.4"), ["a figure from the vault"]); assert.deepStrictEqual(hit("₹1,23,987"), ["a figure from the vault"]); assert.deepStrictEqual(hit("123990"), []);
assert.deepStrictEqual(hit("50000"), []); assert.deepStrictEqual(hit("271828"), [], "a market price is not private"); assert.deepStrictEqual(hit("q 2.71828"), ["a figure from the vault"], "a rounded share count");
assert.deepStrictEqual(hit("cabin BY the lake"), ["goal"]); assert.deepStrictEqual(hit("emergency fund"), []); assert.deepStrictEqual(hit("Epsilon Works Ltd"), ["employer"]);
assert.deepStrictEqual(hit("abcdefghijklmnopqrstuvwx"), ["Drive file"]); assert.deepStrictEqual(hit("blue_folder_2030.pdf"), ["document name"]);
assert.deepStrictEqual(hit("born 1931-02-03, wed 1955-06-07"), ["personal date", "personal date"]);
assert.doesNotThrow(() => P.markersFrom(null));

// this repository
const list = P.files(); assert.ok(list.length > 250, "the files are really read");
const bad = list.flatMap((f) => P.findShapes(fs.readFileSync(path.join(P.ROOT, f), "utf8")).map((x) => `${f}:${x.line} ${x.kind}`));
assert.deepStrictEqual(bad, [], "private-looking text in the repository");

// what is published: app files only, and everything the page and the service worker ask for is there
const site = new Set(B.siteFiles());
assert.ok(![...site].some((f) => /^(tests|mcp|tools|data|scratch|\.git\w*)\/|^[^/]*\.(md|gs)$/.test(f)), "tests, tools, prompts and scripts stay out of the site");
const html = fs.readFileSync(path.join(P.ROOT, "index.html"), "utf8"), sw = fs.readFileSync(path.join(P.ROOT, "sw.js"), "utf8");
const wants = [...html.matchAll(/(?:src|href)="([\w./-]+\.(?:js|css|png|svg|ico|webmanifest))(?:\?[^"]*)?"/g)].map((x) => x[1]).concat([...sw.matchAll(/"\.\/([\w./-]+\.\w+)"/g)].map((x) => x[1]));
for (const f of fs.readdirSync(P.ROOT).filter((x) => x.endsWith(".js"))) for (const x of fs.readFileSync(path.join(P.ROOT, f), "utf8").matchAll(/["'`](vendor\/[\w./-]+\.(?:js|css|wasm))/g)) wants.push(x[1]);
assert.ok(wants.length > 80); assert.deepStrictEqual([...new Set(wants)].filter((f) => !site.has(f.replace(/^\.\//, ""))), [], "every file the app loads is published");
console.log("privacy-check tests passed");
