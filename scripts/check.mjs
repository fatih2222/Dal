// Quick syntax check for index.html: compiles every inline <script> without running it.
// Usage (repo root): node scripts/check.mjs   -> prints "ok" or the first syntax error with its line.
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;
let m, bad = 0, n = 0;
while ((m = re.exec(html))) {
  n++;
  const line = html.slice(0, m.index).split("\n").length;
  try {
    new vm.Script(m[1], { filename: `index.html@${line}` });
  } catch (e) {
    bad++;
    const at = /index\.html@\d+:(\d+)/.exec(e.stack || "");
    console.log(`Syntax error in script starting at line ${line}${at ? ` (script line ${at[1]}, file line ${line + +at[1] - 1})` : ""}: ${e.message}`);
  }
}
const opens = (html.match(/<style[\s>]/g) || []).length;
if (opens !== 1) { bad++; console.log(`Expected exactly one <style> block, found ${opens}.`); }
console.log(bad ? `FAILED (${bad})` : `ok (${n} scripts)`);
process.exit(bad ? 1 : 0);
