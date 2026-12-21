// Renders the PNG icons from icons/dal.svg and icons/dal-maskable.svg with headless Chrome.
// Usage (repo root): node scripts/make-icons.mjs   (needs Google Chrome installed; Node 22+ for WebSocket)
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
// [source svg, output png, size]
const JOBS = [
  ["dal.svg", "icon-192.png", 192],
  ["dal.svg", "icon-512.png", 512],
  ["dal.svg", "favicon-32.png", 32],
  ["dal-maskable.svg", "maskable-192.png", 192],
  ["dal-maskable.svg", "maskable-512.png", 512],
  ["dal-maskable.svg", "apple-touch-icon.png", 180], // iOS rounds the corners itself, so it gets the full-bleed square
];
const port = 9334;
const prof = fs.mkdtempSync(path.join(os.tmpdir(), "dal-icons-"));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let list = [];
for (let i = 0; i < 50 && !list.length; i++) { try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); } catch (e) {} await sleep(200); }
const ws = new WebSocket(list.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const pend = new Map();
ws.addEventListener("message", (m) => { const d = JSON.parse(m.data); if (pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send("Page.enable");
await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
for (const [src, out, size] of JOBS) {
  const svg = fs.readFileSync(path.join(root, "icons", src), "utf8");
  const html = `<!doctype html><html><body style="margin:0;background:transparent"><img style="display:block;width:${size}px;height:${size}px" src="data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}"></body></html>`;
  await send("Emulation.setDeviceMetricsOverride", { width: size, height: size, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "data:text/html;base64," + Buffer.from(html).toString("base64") });
  await sleep(400);
  const r = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: size, height: size, scale: 1 } });
  fs.writeFileSync(path.join(root, "icons", out), Buffer.from(r.result.data, "base64"));
  console.log("icons/" + out);
}
ws.close();
chrome.kill();
