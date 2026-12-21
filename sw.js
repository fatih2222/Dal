// Service worker: keeps the app's files on the phone so Dal opens without internet.
// When you change index.html, raise VERSION so phones pick up the new files.
// v9: icon URLs carry ?v=10 so phones and Chrome fetch the redrawn logo instead of a saved copy.
const VERSION = "dal-v10";
// "./" is not listed: the page is always looked up as "./index.html".
const SHELL = ["./index.html", "./manifest.webmanifest", "./icons/icon-192.png?v=10", "./icons/icon-512.png?v=10", "./icons/maskable-192.png?v=10", "./icons/maskable-512.png?v=10", "./icons/dal.svg?v=10", "./icons/favicon-32.png?v=10", "./icons/apple-touch-icon.png?v=10"];
// Fonts and the PDF library come from these hosts; they are saved after first use.
const NAV_WAIT = 4000;
const RUNTIME_HOSTS =["fonts.googleapis.com", "fonts.gstatic.com", "cdnjs.cloudflare.com"];

self.addEventListener("install", (e) => {
  // cache: "reload" skips the browser's own short-term copy, so a new version never stores yesterday's files.
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return; // API calls (POST) always go to the network
  const url = new URL(req.url);

  // The page itself: try the network first so updates arrive, fall back to the saved copy offline.
  // "no-cache" makes the browser ask GitHub for the newest file instead of reusing its own short-term copy.
  // A slow connection must not keep the phone on the start screen: after NAV_WAIT ms the saved copy opens
  // (when there is one) and the newer page, still downloading, is saved for the next start.
  if (req.mode === "navigate") {
    const appPath = new URL("./", self.location).pathname;
    const isApp = url.pathname === appPath || url.pathname === appPath + "index.html";
    const net = fetch(req.url, { cache: "no-cache", credentials: "same-origin" })
      .then((res) => {
        // Only the app page itself, and only a good answer: a test page or a passing GitHub error page
        // must never become the offline copy of the app.
        if (res.ok && isApp) {
          const copy = res.clone();
          const put = caches.open(VERSION).then((c) => c.put("./index.html", copy)).catch(() => {});
          try { e.waitUntil(put); } catch (_) {} // too late once the saved copy has answered: the save still runs
        }
        return res;
      });
    const saved = () => caches.match("./index.html");
    if (!isApp) { e.respondWith(net.catch(saved)); return; }
    e.respondWith(new Promise((resolve) => {
      let done = false;
      const give = (r) => { if (!done && r) { done = true; resolve(r); } };
      const timer = setTimeout(() => saved().then(give), NAV_WAIT);
      net.then((r) => { clearTimeout(timer); give(r); })
        .catch(() => { clearTimeout(timer); saved().then((r) => (r ? give(r) : resolve(Response.error()))); });
    }));
    return;
  }

  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin && !RUNTIME_HOSTS.includes(url.hostname)) return; // Wikipedia etc. stay network-only
  if (sameOrigin && /\/(tests|bench)\//.test(url.pathname)) return; // test and benchmark pages: always fresh
  if (sameOrigin && /\/bm\.js$/.test(url.pathname)) return; // the bookmarklet code: never served from the saved copy

  // App files, fonts, PDF library: saved copy first, network if missing.
  e.respondWith(
    // An opaque copy cannot answer a CORS request (the PDF library is asked for with CORS): fetch it again.
    caches.match(req).then((hit) => (hit && !(hit.type === "opaque" && req.mode === "cors") ? hit : fetch(req).then((res) => {
      if (res.ok || res.type === "opaque") {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
      }
      return res;
    })))
  );
});
