// One-tap add from YouTube: the "Dal" bookmarklet payload (#vadd=…), the Kopyala text split, the generated bookmarklet code.
"use strict";

suite("Video: yer imi ile tek dokunuşla ekleme", (t) => {
  const click = (sel) => { const e = typeof sel === "string" ? Q(sel) : sel; assert(e, "element not found: " + sel); e.click(); return e; };
  const input = (sel, value, type = "input") => { Q(sel).value = value; Q(sel).dispatchEvent(new W.Event(type, { bubbles: true })); };
  const LINES = [[0, "Welcome to this short lesson about the ocean."], [4, "Scientists study the deep sea with special machines."], [7, "They discover strange animals that live in darkness."], [15, "The ocean absorbs a lot of heat from the atmosphere."], [21, "This process affects weather all over the world."]];
  const DATA = { v: 1, id: "dQw4w9WgXcQ", title: "The ocean lesson", channel: "Sea Channel", dur: 95, lines: LINES };
  const b64url = (bytes) => { let s = ""; bytes.forEach((b) => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  // The same encoding the bookmarklet uses: gzip, then base64url (plain JSON when asked).
  async function payload(obj, gz = true) {
    let bytes = new TextEncoder().encode(typeof obj === "string" ? obj : JSON.stringify(obj));
    if (gz) {
      const cs = new CompressionStream("gzip"), w = cs.writable.getWriter();
      w.write(bytes); w.close();
      bytes = new Uint8Array(await new Response(cs.readable).arrayBuffer());
    }
    return b64url(bytes);
  }
  const msg = () => Q("#vMsg").textContent;

  t("#vadd= bağlantısı: çözülür, zamanlı video kaydedilir, adres temizlenir, 'Video eklendi' ve geri al", async () => {
    await loadApp();
    A("state.videos.length = 0");
    const p = await payload(DATA);
    W.location.hash = "#vadd=" + p;
    eq(A("vaddHash()"), p, "the payload is read from the address");
    A("cleanVaddHash()");
    eq(W.location.hash, "", "the address loses the payload");
    A(`vaddRun(${JSON.stringify(p)})`);
    await waitFor(() => A("state.videos.length") === 1, "video saved");
    const v = A("state.videos[0]");
    eq(v.videoId, "dQw4w9WgXcQ");
    eq(v.title, "The ocean lesson");
    eq(v.channel, "Sea Channel");
    eq(v.dur, 95);
    assert(v.timed, "timed");
    eq(A("vSentCount(state.videos[0])"), 5);
    eq(v.chapters[0].sentences[1].t, 4, "second line time");
    eq(v.chapters[0].sentences[4].t, 21, "last line time");
    eq(A("curView()"), "video");
    assert(Q("#utoast") && Q("#utoast").textContent.includes("Video eklendi"), "toast: " + (Q("#utoast") && Q("#utoast").textContent));
    assert(Q('#vidList li[data-id="' + v.id + '"]'), "listed");
    click("#utoast button");
    eq(A("state.videos.length"), 0, "undo removes it again");
    noScriptErrors();
  });
  t("sıkıştırılmamış (düz JSON) bağlantı da okunur; kısa süre ve boş kanal sorun olmaz", async () => {
    A("state.videos.length = 0");
    const p = await payload({ v: 1, id: "AAAAAAAAAAA", title: "Plain one", lines: LINES.slice(0, 3) }, false);
    A(`vaddRun(${JSON.stringify(p)})`);
    await waitFor(() => A("state.videos.length") === 1, "saved");
    eq(A("state.videos[0].title"), "Plain one");
    eq(A("state.videos[0].dur"), 0);
    eq(A("vSentCount(state.videos[0])"), 3);
  });
  t("aynı video yeniden: transkript aynıysa 'var olanı aç'; farklıysa 'değiştir' sorusu", async () => {
    A("state.videos.length = 0");
    const p = await payload(DATA);
    A(`vaddRun(${JSON.stringify(p)})`);
    await waitFor(() => A("state.videos.length") === 1);
    const id = A("state.videos[0].id");
    A(`vaddRun(${JSON.stringify(p)})`);
    await waitFor(() => msg().includes("zaten listende"), "duplicate noticed");
    eq(A("state.videos.length"), 1, "no second copy");
    assert(msg().includes("aynı"), msg());
    const open = QA("#vMsg button").find((b) => b.textContent.includes("Var olanı aç"));
    assert(open, "open button");
    // a different transcript for the same video
    const more = LINES.concat([[30, "Waves move the water across the surface."]]);
    A(`vaddRun(${JSON.stringify(await payload({ ...DATA, lines: more }))})`);
    await waitFor(() => QA("#vMsg button").some((b) => b.textContent.includes("Transkriptini değiştir")), "replace offered");
    eq(A("state.videos.length"), 1, "still one copy");
    eq(A("vSentCount(state.videos[0])"), 5, "nothing changed yet");
    click(QA("#vMsg button").find((b) => b.textContent.includes("Transkriptini değiştir")));
    eq(A("state.videos.length"), 1);
    eq(A("vSentCount(state.videos[0])"), 6, "transcript replaced");
    eq(A("state.videos[0].id"), id, "same video record");
    // "Var olanı aç" opens the saved video
    A(`vaddRun(${JSON.stringify(p)})`);
    await waitFor(() => QA("#vMsg button").some((b) => b.textContent.includes("Transkriptini değiştir")));
    click(QA("#vMsg button").find((b) => b.textContent.includes("Var olanı aç")));
    await waitFor(() => A("curView()") === "videoplay", "video opened");
    A("showVideos()");
    noScriptErrors();
  });
  t("bozuk bağlantılar: Türkçe hata, hiçbir şey kaydedilmez", async () => {
    A("state.videos.length = 0");
    const bad = [
      "###", // not base64
      b64url(new TextEncoder().encode("this is not json")),
      await payload({ v: 2, id: "dQw4w9WgXcQ", lines: LINES }),
      await payload({ v: 1, id: "short", lines: LINES }),
      await payload({ v: 1, id: "dQw4w9WgXcQ", lines: "no" }),
      await payload({ v: 1, id: "dQw4w9WgXcQ", lines: [[0, ""], ["x", "text"], 5] }),
      b64url(new Uint8Array([0x1f, 0x8b, 1, 2, 3, 4])), // gzip header, broken body
    ];
    for (const p of bad) {
      A(`vaddRun(${JSON.stringify(p)})`);
      await waitFor(() => Q("#vMsg").classList.contains("err") && msg(), "error for " + p.slice(0, 12));
      assert(/okunamadı|satırı yok|çıkmadı/.test(msg()), msg());
      eq(A("state.videos.length"), 0, "nothing saved for " + p.slice(0, 12));
    }
    noScriptErrors();
  });
  t("yazma kilidi (başka pencere): kaydedilmez, bilgi forma yazılır ve açıklanır", async () => {
    A("state.videos.length = 0");
    A("setReadOnly(true)");
    A(`vaddRun(${JSON.stringify(await payload(DATA))})`);
    await waitFor(() => msg().includes("başka bir pencerede"), "explained");
    eq(A("state.videos.length"), 0);
    assert(Q("#vUrl").value.includes("dQw4w9WgXcQ") && Q("#vTr").value.includes("0:04"), "form filled");
    A("setReadOnly(false)");
    A("vFormClear()");
  });
  t("'Kopyala' metni: transkript kutusuna yapıştırılınca bağlantı kendi kutusuna gider", async () => {
    A("state.videos.length = 0");
    A("showVideos()");
    const text = "https://www.youtube.com/watch?v=dQw4w9WgXcQ\n\n" + LINES.map((l) => A(`fmtTime(${l[0]})`) + "\n" + l[1]).join("\n");
    input("#vTr", text);
    eq(Q("#vUrl").value, "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    assert(!Q("#vTr").value.includes("youtube.com"), "link removed from the transcript box");
    assert(Q("#vTr").value.startsWith("0:00\nWelcome"), JSON.stringify(Q("#vTr").value.slice(0, 40)));
    await waitFor(() => !Q("#vPrev").hidden && Q("#vPrev").textContent.includes("5 cümle"), "preview");
    A("vFormClear()");
  });
  t("'Kopyala' metni bağlantı kutusuna yapıştırılınca (paste olayı) ikiye bölünür", async () => {
    const text = "https://youtu.be/dQw4w9WgXcQ\n\n0:00\nWelcome to this short lesson about the ocean.\n0:04\nScientists study the deep sea.";
    const dt = new W.DataTransfer();
    dt.setData("text", text);
    const ev = new W.ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true });
    Q("#vUrl").dispatchEvent(ev);
    assert(ev.defaultPrevented, "handled");
    eq(Q("#vUrl").value, "https://youtu.be/dQw4w9WgXcQ");
    assert(Q("#vTr").value.startsWith("0:00\nWelcome"), "transcript box filled");
    // a plain link paste is left alone
    A("vFormClear()");
    const dt2 = new W.DataTransfer();
    dt2.setData("text", "https://youtu.be/dQw4w9WgXcQ");
    const ev2 = new W.ClipboardEvent("paste", { clipboardData: dt2, bubbles: true, cancelable: true });
    Q("#vUrl").dispatchEvent(ev2);
    assert(!ev2.defaultPrevented, "single link not intercepted");
    // splitting rules
    eq(A('vSplitCombined("hello\\nworld")'), null, "first line must be a link");
    eq(A('vSplitCombined("https://youtu.be/dQw4w9WgXcQ")'), null, "a link alone");
    eq(A('vSplitCombined("https://youtu.be/dQw4w9WgXcQ more words\\n0:01\\nx")'), null, "link with other words");
    eq(A('vSplitCombined("\\n\\nhttps://youtu.be/dQw4w9WgXcQ\\n\\n0:01\\nHello there")').rest, "0:01\nHello there");
    A("vFormClear()");
  });
  t("üretilen yer imi kodu: kısa javascript: adresi, kendi adresini içerir; bm.js var ve çözümlenir", async () => {
    const code = A("dalBookmarklet()");
    assert(code.startsWith("javascript:"), "prefix");
    assert(code.length < 600, "short loader: " + code.length);
    const body = code.slice("javascript:".length);
    new W.Function(body); // parses
    const base = A("dalBase()");
    assert(/^https?:\/\/[^/]+\//.test(base) && base.endsWith("/"), base);
    assert(base.includes(W.location.host), "own host");
    assert(body.includes('"' + base + '"'), "own address inside the code");
    assert(!body.includes("__BASE__"), "placeholder replaced");
    assert(!body.includes("%"), "no percent sign (javascript: addresses are percent-decoded)");
    assert(!body.includes("\n"), "one line");
    assert(body.includes("bm.js") && body.includes("trustedTypes"), "loads bm.js through a Trusted Types policy");
    assert(body.includes("alert("), "failures are shown");
    const src = await (await fetch(base + "bm.js?" + Date.now())).text();
    new W.Function(src); // bm.js parses
    assert(src.includes("#vadd="), "opens Dal with the payload");
    assert(src.includes("__dalB"), "reads the base from the loader");
    assert(src.includes("/api/timedtext") && src.includes("PerformanceObserver"), "capture + refetch strategies");
    eq(Q("#vBmLink").getAttribute("href"), code, "the drag link carries the same code");
  });
  t("yer imi kodu YouTube dışında çalıştırılınca Türkçe uyarı kutusu çıkar (kod hatasız çalışıyor)", async () => {
    const body = A("dalBookmarklet()").slice("javascript:".length);
    W.eval(body);
    await waitFor(() => Q("#dal-bm-box"), "box");
    assert(Q("#dal-bm-box").textContent.includes("YouTube videosu aç"), Q("#dal-bm-box").textContent);
    const close = [...Q("#dal-bm-box").querySelectorAll("button")].find((b) => b.textContent === "Kapat");
    assert(close, "close button");
    close.click();
    assert(!Q("#dal-bm-box"), "closed");
  });
  t("yardım: 'Yer imini kur' bağlantıları bölümü açar; 'Kodu kopyala' düğmesi var", async () => {
    A("showVideos()");
    assert(!Q("#vBm").open, "closed at first");
    click("#vHowBm");
    assert(Q("#vBm").open, "opened by the link under the form");
    Q("#vBm").open = false;
    A("state.videos.length = 0; renderVideos()");
    assert(!Q("#vidEmpty").hidden, "empty state shown");
    click("#vGoBm");
    assert(Q("#vBm").open, "opened by the empty-state button");
    assert(Q("#vBmCopy") && Q("#vBmCopy").textContent.includes("Kodu kopyala"), "copy button");
    assert(Q("#vBm").textContent.includes("Masaüstü") || Q("#vBm").textContent.includes("Bilgisayar"), "desktop note");
    noScriptErrors();
  });
});
