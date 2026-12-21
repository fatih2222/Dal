// Captures Dal at phone size for a visual/motion review: screenshots (PNG) and short screen recordings (WebM + a
// contact sheet PNG of one frame a second, with the time under each frame), all under shots/review/.
// Sample data is written into the app's test database (?test → IndexedDB "dal-test"); the Claude API is faked inside
// the page (nothing is ever sent to api.anthropic.com, no money is spent). YouTube thumbnails/iframe load for real.
// Usage (repo root): node scripts/review-capture.mjs      Needs Google Chrome and Python (py) installed; Node 22+.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const OUT = path.join(root, "shots", "review");
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 8767, DBG = 9336, W = 412, H = 915, DPR = 2;
const BASE = `http://127.0.0.1:${PORT}/index.html?test`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(path.join(OUT, "video"), { recursive: true });

const server = spawn("py", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], { cwd: root, stdio: "ignore" });
const prof = fs.mkdtempSync(path.join(os.tmpdir(), "dal-review-"));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${DBG}`, `--user-data-dir=${prof}`, "--no-first-run",
  "--autoplay-policy=no-user-gesture-required", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
const cleanup = () => { try { chrome.kill(); } catch (e) {} try { server.kill(); } catch (e) {} };
process.on("exit", cleanup);

/* ---------------- CDP ---------------- */
let ver = null;
for (let i = 0; i < 60 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${DBG}/json/version`)).json(); } catch (e) {} await sleep(200); }
for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${PORT}/index.html`); break; } catch (e) { await sleep(200); } }
const ws = new WebSocket(ver.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let seq = 0;
const pend = new Map(), handlers = [];
ws.addEventListener("message", (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); return; }
  handlers.forEach((h) => h(d));
});
const raw = (method, params = {}, sessionId) => new Promise((res, rej) => {
  const id = ++seq;
  pend.set(id, (d) => (d.error ? rej(new Error(method + ": " + d.error.message)) : res(d.result)));
  ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
});

// The fake Claude API, installed before any app script runs. window.__fake.mode = "nocredit" makes every call fail
// the way an empty Anthropic balance does.
const FAKE = `(() => {
  const F = window.__fake = { mode: "ok", calls: 0 };
  try { if (!sessionStorage.getItem("nokey")) localStorage.setItem("dal-api-key-test", "sk-ant-test-fake"); } catch (e) {}
  const DICT = {
    camouflage: ["kamuflaj, gizlenme", "the way an animal hides by looking like what is around it", "B2"],
    tentacle: ["dokunaç", "one of the long soft arms of an octopus", "C1"],
    predator: ["avcı hayvan", "an animal that hunts and eats other animals", "B2"],
    squeeze: ["sıkıştırmak, sığdırmak", "to press something or push into a small space", "B1"],
    remarkable: ["dikkat çekici, olağanüstü", "unusual or special in a way that surprises you", "B2"],
    escape: ["kaçmak", "to get away from a place or a danger", "B1"],
    sense: ["algılamak, hissetmek", "to notice or feel something without seeing it", "B1"],
    intelligent: ["zeki", "able to learn and understand things quickly", "B1"],
  };
  const sse = (text) => {
    const ev = [{ type: "message_start", message: { model: "claude-haiku-5-5", usage: { input_tokens: 100 } } },
      { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }];
    for (let i = 0; i < text.length; i += 24) ev.push({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text: text.slice(i, i + 24) } });
    ev.push({ type: "content_block_stop", index: 0 }, { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 60 } }, { type: "message_stop" });
    return new Response(ev.map((e) => "event: " + e.type + "\\ndata: " + JSON.stringify(e) + "\\n\\n").join(""), { status: 200, headers: { "content-type": "text/event-stream" } });
  };
  const json = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { "content-type": "application/json" } });
  const between = (s, a, b) => { const i = s.indexOf(a); if (i < 0) return ""; const j = s.indexOf(b, i + a.length); return s.slice(i + a.length, j < 0 ? undefined : j); };
  const real = window.fetch.bind(window);
  window.fetch = async (url, opts) => {
    const u = String(url);
    if (!u.startsWith("https://api.anthropic.com/")) return real(url, opts);
    F.calls++;
    await new Promise((r) => setTimeout(r, 700));
    if (!opts || !opts.body) return json({ data: [] });
    if (F.mode === "nocredit") return json({ type: "error", error: { type: "invalid_request_error", message: "Your credit balance is too low to access the Anthropic API." } }, 400);
    const body = JSON.parse(opts.body);
    const p = body.messages[0].content.filter((c) => c.type === "text").map((c) => c.text).join("\\n");
    if (p.startsWith("You help a Turkish learner")) {
      const w = (between(p, 'Tapped word: "', '"') || "word").replace(/\\.\\.\\. /g, "");
      const lemma = w.toLowerCase().replace(/(ing|ed|es|s)$/, (m) => (DICT[w.toLowerCase().slice(0, -m.length)] ? "" : m));
      const e = DICT[lemma] || DICT[w.toLowerCase()] || ["anlamı", "a short, simple English definition", "B1"];
      return sse(JSON.stringify({ text: w, lemma, type: "word", forms: [w, lemma + "s"], def: e[1], tr: e[0], cefr: e[2], sentence_tr: "Ahtapot, [[" + e[0].split(",")[0] + "]] sayesinde neredeyse görünmez olur." }));
    }
    if (p.startsWith("Translate this English sentence")) return sse("Ahtapot, rengini ve derisinin dokusunu birkaç saniyede değiştirebilir.");
    if (p.startsWith("Rewrite this sentence in simpler English")) return sse("An octopus can change its colour very fast.");
    if (p.includes("wrap the words that translate")) return sse(JSON.stringify({ sentence: "Ahtapot [[kamuflaj]] ustasıdır.", unit: "kamuflaj" }));
    return sse("{}");
  };
})();`;

async function newPage(contextId) {
  const { targetId } = await raw("Target.createTarget", { url: "about:blank", ...(contextId ? { browserContextId: contextId } : {}) });
  const { sessionId } = await raw("Target.attachToTarget", { targetId, flatten: true });
  const s = (m, p) => raw(m, p, sessionId);
  await s("Page.enable"); await s("Runtime.enable");
  await s("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: DPR, mobile: true });
  await s("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await s("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36", platform: "Android" });
  await s("Page.addScriptToEvaluateOnNewDocument", { source: FAKE });
  const page = { sessionId, s, targetId };
  page.ev = async (expr) => {
    const r = await s("Runtime.evaluate", { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error("page: " + (r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text));
    return r.result.value;
  };
  page.waitFor = async (expr, ms = 10000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await page.ev(`return !!(${expr})`).catch(() => false)) return true; await sleep(100); } throw new Error("timeout: " + expr); };
  page.load = async (q = "") => {
    await s("Page.navigate", { url: BASE + "&r=" + Date.now() + q });
    await page.waitFor("typeof state !== 'undefined' && state.db && state.uid", 20000);
    await sleep(900);
  };
  // Center of the first visible element matching a CSS selector, or (text:) an element whose own text equals it.
  page.where = (sel) => page.ev(`
    const want = ${JSON.stringify(sel)};
    const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && cs.visibility !== "hidden" && !e.closest("[hidden],[inert]"); };
    let list;
    if (want.startsWith("text:")) { const t = want.slice(5); list = [...document.querySelectorAll("button,a,[role=button],label,summary,.chip,.w,span,div,p")].filter((e) => e.textContent.trim() === t); list.sort((a, b) => a.querySelectorAll("*").length - b.querySelectorAll("*").length); }
    else list = [...document.querySelectorAll(want)];
    const e = list.find(vis);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: Math.min(r.top + r.height / 2, innerHeight - 4) };`);
  page.tap = async (sel, after = 700) => {
    const p = typeof sel === "string" ? await page.where(sel) : sel;
    if (!p) throw new Error("not found: " + sel);
    await s("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p.x, y: p.y }] });
    await sleep(70);
    await s("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await sleep(after);
  };
  page.scroll = async (dy, speed = 900) => { await s("Input.synthesizeScrollGesture", { x: W / 2, y: H * 0.6, yDistance: -dy, speed, gestureSourceType: "touch" }); await sleep(400); };
  page.shot = async (name) => {
    const r = await s("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(OUT, name + ".png"), Buffer.from(r.data, "base64"));
    console.log("shot", name);
  };
  // Screen recording: CDP screencast frames with their timestamps; encoded to WebM afterwards.
  page.record = async (name, fn) => {
    const frames = [];
    const h = (d) => {
      if (d.sessionId !== sessionId || d.method !== "Page.screencastFrame") return;
      frames.push({ data: d.params.data, ts: d.params.metadata.timestamp });
      raw("Page.screencastFrameAck", { sessionId: d.params.sessionId }, sessionId).catch(() => {});
    };
    handlers.push(h);
    await s("Page.startScreencast", { format: "jpeg", quality: 70, maxWidth: 540, maxHeight: 1200, everyNthFrame: 1 });
    await sleep(600);
    const t0 = Date.now();
    await fn();
    await sleep(800);
    await s("Page.stopScreencast");
    handlers.splice(handlers.indexOf(h), 1);
    clips.push({ name, frames, secs: (Date.now() - t0) / 1000 });
    console.log("recorded", name, frames.length, "frames");
  };
  return page;
}
const clips = [];

/* ---------------- Sample data ---------------- */
const SEED = `
const D = 86400000, now = Date.now();
const P1 = [
  "The octopus is one of the most remarkable animals in the sea. It has eight long arms, three hearts and blue blood. Scientists who study it often say that it feels less like a fish and more like a visitor from another planet.",
  "Its most famous skill is camouflage. In less than a second, an octopus can change both the colour and the texture of its skin. Special cells, packed with tiny bags of colour, open and close like small umbrellas. A rough brown rock or a field of green weed, the octopus can look like almost anything.",
  "This skill keeps it alive. Sharks, seals and large fish are always hunting for a soft meal, and an octopus has no shell to protect it. When a predator comes too close, the octopus can also shoot a cloud of dark ink into the water and escape while its enemy cannot see.",
  "Every tentacle is covered with suckers, and each sucker can taste and touch at the same time. More than half of the animal's brain cells are not in its head but in its arms. Because of this, an arm can sense food and make simple decisions on its own.",
  "Octopuses are also very intelligent. In laboratories they have learned to open jars, find their way through mazes and recognise the people who feed them. Some have even escaped from their tanks at night, travelled across the floor and climbed into another tank to eat the fish there.",
  "Because it has no bones, an octopus can squeeze its whole body through a hole the size of a coin. The only hard part is its beak, which looks like the beak of a parrot. This is why aquariums must close every small gap carefully.",
  "Most octopuses live only one or two years. The female lays thousands of eggs, guards them for weeks without eating and dies soon after they hatch. Their short lives make their intelligence even more surprising: they learn almost everything alone, without parents to teach them.",
];
const mk = (id, title, topic, paras, extra) => Object.assign({
  kind: "text", id, topic, levelLabel: "B1+", target: 48, title, summary: "", note: "", paragraphs: paras, terms: [], units: [], branches: [],
  sources: [title], phrasal: [], questions: [], quiz: null, taps: [], sentHelps: [], translations: {}, simplified: {}, sentTr: {}, structure: {},
  finished: false, createdAt: now - 3 * D, splitV: SPLIT_V,
}, extra);
const t1 = mk("tocto", "The Octopus: A Clever Animal", "ahtapot", P1, { readPct: 35, createdAt: now - 2 * 3600e3, sources: ["Octopus"],
  questions: [{ q: "Why can an octopus squeeze through a small hole?", options: ["It has no bones", "It is very small", "It can change colour"], answer: 0 },
              { q: "Where are most of its brain cells?", options: ["In its head", "In its arms", "In its hearts"], answer: 1 },
              { q: "How long do most octopuses live?", options: ["Ten years", "One or two years", "Fifty years"], answer: 1 }] });
const easy = (t) => [t + " is a topic that many people find interesting. In this text we look at its history, the people behind it and why it still matters today.",
  "At first, only a small group of experts paid attention. Over the years, however, more and more ordinary people started to learn about it, and today you can read about it almost anywhere.",
  "Some ideas from that time are still used. Others have changed a lot, because new research has shown that the first explanations were too simple."];
const fins = [["tsilk", "The Silk Road", "İpek Yolu", 1], ["tcoffee", "A Short History of Coffee", "kahve", 2], ["tvolc", "How Volcanoes Work", "volkanlar", 4],
  ["tbees", "Why Bees Matter", "arılar", 6], ["tmars", "Life on Mars?", "Mars", 9]].map(([id, title, topic, ago]) =>
  mk(id, title, topic, easy(title.replace(/^(A |The )/, "")), { finished: true, finishedAt: now - ago * D, createdAt: now - (ago + 1) * D, readPct: 100 }));
for (const d of [t1, ...fins]) { state.library.push(d); saveDoc(d); }
state.library.sort((a, b) => b.createdAt - a.createdAt);
for (const d of fins) { try { d.taps = [{ i: 3, at: d.finishedAt }]; updateResult(d); } catch (e) {} }
// Defter: words from the octopus text, half of them due today; a review log over the past days.
const words = [["camouflage", "kamuflaj, gizlenme", "the way an animal hides by looking like what is around it", "B2", 1],
  ["remarkable", "dikkat çekici, olağanüstü", "unusual or special in a way that surprises you", "B2", 0],
  ["predator", "avcı hayvan", "an animal that hunts and eats other animals", "B2", 2],
  ["escape", "kaçmak", "to get away from a place or a danger", "B1", 2],
  ["tentacle", "dokunaç", "one of the long soft arms of an octopus", "C1", 3],
  ["sucker", "vantuz", "a round part that sticks to things", "C1", 3],
  ["squeeze", "sıkıştırmak, sığdırmak", "to press or push into a small space", "B1", 5],
  ["recognise", "tanımak", "to know someone because you have seen them before", "B1", 4],
  ["texture", "doku", "how the surface of something feels", "B2", 1],
  ["guard", "korumak, beklemek", "to watch something to keep it safe", "B1", 6],
  ["hatch", "yumurtadan çıkmak", "to come out of an egg", "B2", 1],
  ["beak", "gaga", "the hard pointed mouth of a bird", "B2", 5]];
const sentOf = (w) => { for (const p of P1) for (const s of p.split(/(?<=[.!?:])\\s+/)) if (s.toLowerCase().includes(w.slice(0, Math.max(4, w.length - 2)))) return s; return ""; };
words.forEach(([lemma, tr, def, cefr], i) => nbAdd({ lemma, text: lemma, tr, def, cefr, type: "word", forms: [lemma, lemma + "s", lemma + "d"] }, t1, sentOf(lemma)));
const td = today();
words.forEach(([lemma, , , , ago], i) => {
  const w = state.nb.words[norm(lemma)];
  w.firstAt = now - (ago + 1) * D;
  if (i % 2 === 0) w.recall.due = td; else { w.recall = { n: 2, streak: 2, okDates: [dayStr(now - 3 * D)], due: addDays(td, 2 + i) }; }
  w.status = nbStatus(w);
});
state.nb.log = state.nb.log || [];
for (let a = 1; a <= 9; a++) for (let k = 0; k < (a * 3) % 7 + 2; k++) state.nb.log.push({ d: dayStr(now - a * D), k: norm(words[k % words.length][0]), ok: k % 3 !== 0, g: k % 3 === 0 ? 0 : 2 });
saveNb();
// One video with a timed transcript.
const srt = [
  "Octopuses are among the smartest animals in the ocean.", "They can open jars, solve puzzles and even recognise faces.",
  "But how did an animal without a backbone become so clever?", "Scientists think the answer lies in their unusual brains.",
  "Most of their neurons are found in their arms, not their heads.", "Each arm can taste, touch and react on its own.",
  "This helps them hunt in dark and complicated places.", "It also explains their amazing camouflage skills.",
  "In a fraction of a second, they can match the rocks around them.", "Let's take a closer look at how this works.",
].map((t, i) => (i + 1) + "\\n00:00:" + String(i * 4).padStart(2, "0") + ",000 --> 00:00:" + String(i * 4 + 4).padStart(2, "0") + ",000\\n" + t).join("\\n\\n");
const pt = parseTranscript(srt);
const v = { kind: "video", id: "vocto", videoId: "aqz-KE-bpKQ", title: "How Smart Are Octopuses?", channel: "Ocean Lab", chapters: pt.chapters, timed: pt.timed, raw: srt,
  parseV: PARSE_V, splitV: SPLIT_V, createdAt: now - D, pos: 14, dur: 40, target: 48, units: [], taps: [], phrasal: [], terms: [], sentHelps: [],
  translations: {}, simplified: {}, sentTr: {}, structure: {} };
state.videos.unshift(v); saveDoc(v);
state.settings.onboarded = true; state.settings.goal = state.settings.goal || 10;
saveSettings();
await new Promise((r) => setTimeout(r, 2500));
return { texts: state.library.length, words: Object.keys(state.nb.words).length, videos: state.videos.length };`;

// The bottom tabs go through goTab() (it renders the tab); show() alone only switches the visible section.
const go = (view) => `goTab(${JSON.stringify(view)}); scrollTo(0, 0);`;
const setTheme = (t) => `state.settings.read.theme = ${JSON.stringify(t)}; applyRead(); saveSettings();`;

/* ---------------- Run ---------------- */
const p = await newPage();
await p.load();
console.log("seeded", await p.ev(SEED));
await p.load();
await p.ev(`state.settings.onboarded = true;`);

async function screens(sfx, full) {
  await p.ev(go("home")); await sleep(600); await p.shot("01-oku" + sfx);
  if (full) { await p.ev(`scrollTo(0, 700)`); await sleep(500); await p.shot("01b-oku-asagi" + sfx); await p.ev(`scrollTo(0, 0)`); }
  await p.ev(`openDoc(state.library.find((d) => d.id === "tocto"));`); await sleep(900); await p.ev(`scrollTo(0, 0)`); await sleep(300);
  await p.shot("02-okuyucu" + sfx);
  await p.tap("text:camouflage", 1600); await p.shot("03-kelime-karti" + sfx);
  if (full) { await p.tap("#flip", 1200); await p.shot("03b-kart-arka" + sfx); }
  await p.ev(`closeCard();`).catch(() => {}); await sleep(500);
  if (full) { await p.ev(go("library")); await sleep(700); await p.shot("04-kitaplik" + sfx); }
  if (full) { await p.ev(go("video")); await sleep(1500); await p.shot("05-video" + sfx); await p.ev(`openVideo("vocto")`); await sleep(2500); await p.shot("05b-video-oynatici" + sfx); }
  await p.ev(go("notebook")); await sleep(700); await p.shot("06-defter" + sfx);
  await p.ev(go("review")); await sleep(700); await p.shot("07-tekrar" + sfx);
  if (full) {
    await p.ev(`startReview()`); await sleep(700); await p.shot("07b-bosluk-doldurma" + sfx);
    const rv = await p.where("text:Göster") || await p.where(".rvreveal button");
    if (rv) { await p.tap(rv, 900); await p.shot("07c-cevap" + sfx); }
  }
  await p.ev(go("home") + " openSettings();"); await sleep(900); await p.shot("08-ayarlar" + sfx);
  await p.ev(`handleBack()`).catch(() => {}); await sleep(500);
  if (full) { await p.ev(`showProgress()`); await sleep(900); await p.shot("09-ilerleme" + sfx); }
}
await screens("", true);
await p.ev(setTheme("dark")); await sleep(400);
await screens("-koyu", false);
await p.ev(setTheme("light")); await sleep(400);

// Error state: a new text with an empty Anthropic balance.
await p.ev(`${go("home")} window.__fake.mode = "nocredit"; const t = document.getElementById("topic"); t.value = "Deniz kaplumbağaları"; document.getElementById("askForm").requestSubmit();`);
await sleep(3500); await p.shot("10-hata-bakiye");
await p.ev(`window.__fake.mode = "ok"; ${go("home")}`); await sleep(500);

// Recordings.
await p.ev(go("home")); await sleep(500);
await p.record("v1-metin-ac-kaydir", async () => {
  await sleep(600);
  const r = await p.where("#resumeBox button, #resumeBox .card, #resumeBox [role=button], #resumeBox a");
  if (r) await p.tap(r, 1400); else { await p.ev(`openDoc(state.library.find((d) => d.id === "tocto"))`); await sleep(1400); }
  for (let i = 0; i < 4; i++) await p.scroll(420, 700);
  await sleep(500); await p.scroll(-900, 1400); await sleep(600);
  await p.ev(`handleBack()`); await sleep(1200);
});
await p.ev(`openDoc(state.library.find((d) => d.id === "tocto")); scrollTo(0, 0);`); await sleep(900);
await p.record("v2-kelime-karti", async () => {
  await sleep(500);
  await p.tap("text:octopus", 1800);
  await p.tap("#flip", 1500);
  await p.tap("#flip", 1000);
  await p.tap("text:texture", 1800);
  await p.ev(`closeCard();`).catch(() => {}); await sleep(900);
  await p.tap("text:predator", 1800);
  await p.tap({ x: W / 2, y: 140 }, 1200);
});
await p.ev(`closeCard(); ${go("review")}`); await sleep(600);
await p.record("v3-tekrar-oturumu", async () => {
  await sleep(500);
  const st = await p.where("#review .acts button.main, #review .primary");
  if (st) await p.tap(st, 1100); else { await p.ev(`startReview()`); await sleep(1100); }
  for (let i = 0; i < 4; i++) {
    const rv = await p.where(".rvreveal button");
    if (rv) await p.tap(rv, 1000);
    const ans = await p.where(i === 1 ? "text:Bilemedim" : i === 2 ? "text:Zor" : "text:Bildim");
    if (ans) await p.tap(ans, 1100); else break;
  }
  await sleep(800);
});
await p.ev(go("home")); await sleep(600);
await p.record("v4-sekme-gecisi", async () => {
  for (const v of ["library", "video", "notebook", "review", "home", "notebook", "home"]) await p.tap(`#tabs button[data-v=${v}]`, 1300);
  await p.scroll(600, 900); await sleep(600);
});
await p.ev(go("home")); await sleep(500);
await p.record("v5-ayarlar-tema", async () => {
  const g = await p.where("[aria-label*=Ayarlar]");
  if (g) await p.tap(g, 1200); else { await p.ev(`openSettings()`); await sleep(1200); }
  const th = await p.ev(`const b = [...document.querySelectorAll(".chip, button")].find((e) => e.textContent.trim() === "Koyu" && e.offsetParent); if (b) b.scrollIntoView({ block: "center" }); return !!b;`);
  await sleep(800);
  if (th) { await p.tap("text:Koyu", 1500); await p.tap("text:Sepya", 1500); await p.tap("text:Açık", 1500); }
  await p.ev(`handleBack()`).catch(() => {}); await sleep(1200);
});
await p.ev(go("video")); await sleep(1500);
await p.record("v6-video-ac-kelime", async () => {
  const c = await p.where("#video [data-id], #video .vcard, #video .card");
  if (c) await p.tap(c, 3000); else { await p.ev(`openVideo("vocto")`); await sleep(3000); }
  const wd = await p.where("#videoplay .text .w");
  if (wd) await p.tap(wd, 2000);
  await p.ev(`closeCard();`).catch(() => {}); await sleep(800);
  await p.scroll(500, 800); await sleep(800);
  await p.ev(`handleBack()`).catch(() => {}); await sleep(1200);
});

// Empty states: a fresh browser context (own storage), no data, no API key.
const { browserContextId } = await raw("Target.createBrowserContext");
const e = await newPage(browserContextId);
await e.s("Page.addScriptToEvaluateOnNewDocument", { source: `try { sessionStorage.setItem("nokey", "1"); localStorage.removeItem("dal-api-key-test"); } catch (e) {}` });
await e.load();
await e.ev(`state.settings.onboarded = true; ${go("home")}`); await sleep(700); await e.shot("11-bos-oku-anahtarsiz");
for (const [v, n] of [["library", "12-bos-kitaplik"], ["video", "13-bos-video"], ["notebook", "14-bos-defter"], ["review", "15-bos-tekrar"]]) { await e.ev(go(v)); await sleep(900); await e.shot(n); }
await e.ev(`try { const k = document.getElementById("onbBtn"); } catch (e) {} openOnboarding && openOnboarding();`).catch(() => {}); await sleep(900); await e.shot("16-ilk-acilis-turu");

/* ---------------- Encode recordings ---------------- */
// In a blank page: replay the JPEG frames on a canvas at their real times (with a time strip under the picture) into
// MediaRecorder (WebM/VP9), and draw a contact sheet with one frame a second.
const enc = await newPage();
await enc.s("Emulation.clearDeviceMetricsOverride");
for (const c of clips) {
  if (!c.frames.length) continue;
  const t0 = c.frames[0].ts;
  await enc.ev(`window.F = [];`);
  for (let i = 0; i < c.frames.length; i += 20) {
    const part = c.frames.slice(i, i + 20).map((f) => ({ d: f.data, t: f.ts - t0 }));
    await enc.s("Runtime.evaluate", { expression: `F.push(...${JSON.stringify(part)})` });
  }
  const out = await enc.ev(`
    const imgs = await Promise.all(F.map(async (f) => ({ t: f.t, b: await createImageBitmap(await (await fetch("data:image/jpeg;base64," + f.d)).blob()) })));
    const w = imgs[0].b.width, h = imgs[0].b.height, strip = 28;
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h + strip; document.body.append(cv);
    const g = cv.getContext("2d");
    const draw = (im, t) => { g.fillStyle = "#000"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0); g.fillStyle = "#fff"; g.font = "bold 18px monospace"; g.fillText("t=" + t.toFixed(1) + "s", 8, h + 20); };
    draw(imgs[0].b, 0);
    const rec = new MediaRecorder(cv.captureStream(30), { mimeType: "video/webm;codecs=vp9", videoBitsPerSecond: 2500000 });
    const chunks = []; rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.start(500);
    const end = imgs[imgs.length - 1].t + 0.8, start = performance.now();
    let k = 0;
    await new Promise((res) => { const tick = () => { const t = (performance.now() - start) / 1000; while (k + 1 < imgs.length && imgs[k + 1].t <= t) k++; draw(imgs[k].b, t); if (t >= end) return res(); setTimeout(tick, 1000 / 30); }; tick(); });
    await new Promise((r) => { rec.onstop = r; rec.stop(); });
    const webm = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result.split(",")[1]); fr.readAsDataURL(new Blob(chunks, { type: "video/webm" })); });
    // Contact sheet: one frame a second, 5 columns, half size, time under each.
    const n = Math.ceil(end), cols = 5, cw = Math.round(w / 2), ch = Math.round(h / 2) + 22, rows = Math.ceil(n / cols);
    const sh = document.createElement("canvas"); sh.width = cols * cw; sh.height = rows * ch;
    const s = sh.getContext("2d"); s.fillStyle = "#222"; s.fillRect(0, 0, sh.width, sh.height);
    for (let i = 0; i < n; i++) {
      let j = 0; while (j + 1 < imgs.length && imgs[j + 1].t <= i) j++;
      const x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
      s.drawImage(imgs[j].b, x, y, cw - 2, ch - 22); s.fillStyle = "#fff"; s.font = "bold 15px monospace"; s.fillText(i + "s", x + 6, y + ch - 6);
    }
    return { webm, sheet: sh.toDataURL("image/png").split(",")[1], secs: end };`);
  fs.writeFileSync(path.join(OUT, "video", c.name + ".webm"), Buffer.from(out.webm, "base64"));
  fs.writeFileSync(path.join(OUT, c.name + "-kareler.png"), Buffer.from(out.sheet, "base64"));
  console.log("video", c.name, out.secs.toFixed(1) + "s");
}
const errs = await p.ev(`return (state.errlog || []).map((e) => e.where + ": " + String(e.msg || e.message || "").slice(0, 120))`).catch(() => []);
console.log("app errlog:", JSON.stringify(errs));
console.log("fake API calls:", await p.ev(`return window.__fake.calls`));
ws.close();
cleanup();
process.exit(0);
