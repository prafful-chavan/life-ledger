#!/usr/bin/env node
/**
 * Copies only what the app needs to run into a folder, and that folder is what gets published:  node tools/build-site.js _site
 * Tests, the Mac tools (mcp/), prompts, notes and the Apps Script sources stay out of the live site.
 */
const fs = require("fs"), path = require("path");
const { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, "..");
const TOP = /^(?:[\w.-]+\.(?:js|css|html|webmanifest)|\.nojekyll)$/, FOLDERS = /^(?:vendor|icons)\//;
const publishable = (f) => TOP.test(f) || FOLDERS.test(f);

function siteFiles() {
  return execFileSync("git", ["-C", ROOT, "ls-files", "-z"], { maxBuffer: 1e8 }).toString().split("\0").filter(Boolean).filter(publishable);
}
module.exports = { publishable, siteFiles };

if (require.main === module) {
  const out = path.resolve(process.argv[2] || "_site");
  if (fs.existsSync(out) && fs.readdirSync(out).length) { console.error(`${out} is not empty.`); process.exit(1); }
  const list = siteFiles();
  for (const f of list) { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), path.join(out, f)); }
  console.log(`${list.length} files copied to ${out}`);
}
