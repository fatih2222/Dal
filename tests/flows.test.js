// Flow tests: the app is used like a person would, screen by screen, with the fake network.
"use strict";

const click = (sel) => { const e = typeof sel === "string" ? Q(sel) : sel; assert(e, "element not found: " + sel); e.click(); return e; };
const visible = (id) => Q("#" + id) && !Q("#" + id).hidden;
const callsOf = (k) => NET.calls.filter((c) => c.kind === k);
async function generateFromHome(topic) {
  Q("#topic").value = topic;
  Q("#askForm").requestSubmit();
  await waitFor(() => visible("reader") || (visible("home") && Q("#homeNotice")), "reader or home notice", 15000);
}

suite("Akış: metin üretme ve okuma", (t) => {
  t("anahtarsız: düğme kapalı, uyarı ayarlara götürüyor", async () => {
    await loadApp();
    eq(Q("#goBtn").disabled, true); assert(!Q("#noSample").hidden, "notice shown");
    click("#noSampleOpen");
    await waitFor(() => Q("#settings").classList.contains("open"), "settings open");
    assert(!Q("#settings").hidden, "settings visible");
  });
  t("anahtar kaydedilince düğme açılıyor, panel geri tuşuyla kapanıyor", async () => {
    Q("#keyIn").value = "sk-ant-test-fake";
    click("#keySave");
    eq(Q("#goBtn").disabled, false); assert(Q("#noSample").hidden, "notice hidden");
    eq(W.localStorage.getItem("dal-api-key-test"), "sk-ant-test-fake");
    A("goBack()");
    await waitFor(() => !Q("#settings").classList.contains("open"), "settings closed by back");
    eq(A("curView()"), "home", "still on home");
  });
  t("üst çubuk: ana ekranda marka ve ayarlar düğmesi", () => {
    eq(Q("#abTitle").textContent, "Dal"); assert(Q("#abBack").hidden, "no back on home");
    assert(QA("#abActs .abtn").some((b) => b.getAttribute("aria-label") === "Ayarlar"), "settings button");
  });
  t("Türkçe konudan metin üretiliyor ve okuyucu açılıyor", async () => {
    NET.calls = [];
    await generateFromHome("Frankfurt Okulu");
    assert(visible("reader"), "reader shown: " + (Q("#homeNotice") && Q("#homeNotice").textContent));
    assert(Q("#article h1").textContent.includes("Frankfurt School"), "title");
    assert(Q("#article .lvl").textContent.startsWith("Hedef"), "level line");
    eq(callsOf("draft").length, 1, "one draft"); eq(callsOf("draft")[0].model, "claude-haiku-5-5");
    assert(callsOf("draft")[0].prompt.includes("# Frankfurt School"), "source given to the model");
    noScriptErrors();
  });
  t("seviye düzeltmesi gerekirse şemalı istek gidiyor", () => {
    const rev = callsOf("revise"), chk = callsOf("check");
    if (rev.length) { assert(rev.every((c) => c.schema), "revise uses schema"); assert(chk.every((c) => c.schema), "check uses schema"); }
    const d = A("state.doc");
    assert(d.diag && d.diag.final && typeof d.diag.final.score === "number", "diagnostics stored");
  });
  t("anlamı gelirken aynı kelimeye yeniden dokunmak ikinci istek göndermiyor", async () => {
    const toks = A("state.tokens");
    const i = toks.findIndex((t, k) => /^[a-z]{5,}$/.test(t.el.textContent) && A("singleUnitAt")(k) < 0 && !A("phrasalAt")(k));
    assert(i >= 0, "a word without a card yet");
    NET.calls = []; NET.delayMs = 500;
    A("tapWord")(i); await wait(60); A("tapWord")(i);
    await waitFor(() => Q("#front h3"), "card");
    NET.delayMs = 0;
    eq(callsOf("lookup").length, 1, "one call for two taps");
    A("closeCard()");
    noScriptErrors();
  });
  t("kaynak ve dallar metnin sonunda", () => {
    const links = QA(".sources a").map((a) => a.textContent);
    eq(links[0], "Frankfurt School");
    assert(QA("#endBox .branch").length >= 1, "branches shown");
  });
  t("metin veritabanına kaydediliyor", async () => {
    const id = A("state.doc.id");
    A("flushSaves()");
    await waitFor(async () => true);
    await wait(900);
    const docs = (await A("col()").get()).docs.map((d) => d.data());
    assert(docs.some((d) => d.id === id && d.kind === "text"), "saved");
  });
  t("kelimeye dokununca kart açılıyor ve deftere giriyor", async () => {
    NET.calls = [];
    const w = QA("#article .text .w").find((x) => x.textContent === "pessimistic") || QA("#article .text .w")[5];
    w.click();
    await waitFor(() => Q("#sheet") && Q("#sheet").classList.length && !Q("#front .wait"), "card filled", 8000);
    assert(callsOf("lookup").length + callsOf("translateUnit").length >= 1, "lookup sent");
    assert(Q("#front").textContent.length > 5, "card has content");
    noScriptErrors();
  });
  t("cümle kartı: sadeleştirme, çeviri ve yapı", async () => {
    NET.calls = [];
    A("openSentence(0)");
    await waitFor(() => Q("#simpleBox") && !Q("#simpleBox .wait"), "simplified", 8000);
    await waitFor(() => Q("#sentTrBox") && Q("#sentTrBox").className === "sent", "translated", 8000);
    const sb = QA("#front .acts button").find((b) => b.textContent.includes("Yapısını"));
    assert(sb, "structure button");
    sb.click();
    await waitFor(() => Q("#structBox ol li"), "structure shown", 8000);
    assert(callsOf("structure").length === 1 && callsOf("simplify").length === 1 && callsOf("translate").length === 1, "three calls");
    A("closeCard()");
    noScriptErrors();
  });
  t("Bitirdim: sonuç ve okur seviyesi güncelleniyor", async () => {
    const before = A("state.settings.history.length");
    click("#endBox .finishbtn");
    await waitFor(() => Q("#endBox .result h2"), "result shown");
    eq(A("state.settings.history.length"), before + 1, "history grew");
    assert(Q("#endBox .result").textContent.includes("Okur seviyen şimdi"), "level text");
  });
  t("üst çubuk: okurken geri düğmesi, başlık, Aa ve ağaç", () => {
    assert(!Q("#abBack").hidden, "back shown");
    eq(Q("#abTitle").textContent, A("state.doc.title"));
    const labels = QA("#abActs .abtn").map((b) => b.getAttribute("aria-label"));
    assert(labels.includes("Okuma ayarları") && labels.includes("Ağaçta göster"), labels.join(","));
    QA("#abActs .abtn").find((b) => b.getAttribute("aria-label") === "Okuma ayarları").click();
    assert(!Q("#article .readpanel").hidden, "reading panel opened from the app bar");
    QA("#abActs .abtn").find((b) => b.getAttribute("aria-label") === "Okuma ayarları").click();
  });
  t("kart iki yarıda dönüyor, yüzler birbirini gizliyor", async () => {
    A("openSentence(0)");
    await waitFor(() => Q("#sheet").classList.contains("open"));
    assert(!Q("#flip").classList.contains("flipped"), "front first");
    A("flip()");
    assert(Q("#flip").classList.contains("turn-out"), "turning out");
    await waitFor(() => Q("#flip").classList.contains("flipped"), "faces swapped");
    await waitFor(() => !Q("#flip").dataset.turning, "turn finished", 1000);
    eq(W.getComputedStyle(Q("#front")).display, "none", "front hidden"); assert(W.getComputedStyle(Q("#back")).display !== "none", "back shown");
    A("closeCard()");
  });
  t("Bitirmeyi geri al", async () => {
    const b = QA("#endBox .result button").find((x) => x.textContent.includes("geri al"));
    b.click();
    await waitFor(() => Q("#endBox .finishbtn"), "finish button back");
    click("#endBox .finishbtn");
    await waitFor(() => Q("#endBox .result h2"), "finished again");
  });
});

suite("Akış: dallar ve ağaç", (t) => {
  t("öneri dalı açılınca alt metin üretiliyor", async () => {
    const parent = A("state.doc");
    NET.calls = [];
    const b = QA("#endBox .branch").find((x) => x.textContent.includes("Adorno"));
    assert(b, "Adorno branch");
    b.click();
    await waitFor(() => A("state.doc") && A("state.doc.parentId") === parent.id && visible("reader"), "child opened", 15000);
    eq(callsOf("hints").length, 0, "branch title used directly");
    assert(Q("#article .crumbs"), "breadcrumbs shown");
    assert(parent.branches.some((x) => x.childId === A("state.doc.id")), "parent links child");
  });
  t("ağaç görünümü: satırlar ve çizgiler", async () => {
    const root = A("rootOf(state.doc)");
    A(`showTree("${root}")`);
    await waitFor(() => QA("#tree .dlines path").length, "lines drawn");
    const rows = QA("#tree .drow").length, paths = QA("#tree .dlines path").length;
    eq(paths, rows - 1, "one line per non-root row");
    assert(QA("#tree .drow.sugg").length >= 1, "suggestions shown");
    eq(W.document.documentElement.scrollWidth, W.document.documentElement.clientWidth, "no sideways scroll");
  });
  t("geri: ağaçtan okumaya, okumadan bir öncekine; kart önce kapanıyor", async () => {
    eq(A("curView()"), "tree");
    QA("#tree .drow:not(.sugg) .tt")[1].click();
    await waitFor(() => A("curView()") === "reader", "reader from tree");
    A("openSentence(0)");
    await waitFor(() => Q("#sheet").classList.contains("open"));
    A("goBack()");
    await waitFor(() => !Q("#sheet").classList.contains("open"), "card closed first");
    eq(A("curView()"), "reader", "still reading");
    A("goBack()");
    await waitFor(() => A("curView()") === "tree", "back to the tree");
  });
  t("sekme değiştirme: geri ana ekrana döner", async () => {
    click('#tabs button[data-v="notebook"]');
    await waitFor(() => A("curView()") === "notebook");
    A("goBack()");
    await waitFor(() => A("curView()") === "home", "back from a tab goes to Oku");
  });
  t("Ağaçlar sekmesi listesi", async () => {
    click('#tabs button[data-v="trees"]');
    await waitFor(() => visible("trees"));
    eq(QA("#libList li").length, 1, "one tree");
    assert(Q("#libList li").textContent.includes("2 metin"), "count shown");
  });
  t("aynı dalı ikinci kez açınca soruyor", async () => {
    const root = A("byId(rootOf(state.doc))");
    A("openDoc")(root);
    const crit = QA("#endBox .branch").find((x) => x.textContent.includes("Critical"));
    // Make a library text with that title so the duplicate question appears.
    A("state.library").push({ kind: "text", id: "dupx", title: "Critical theory", paragraphs: ["Text."], branches: [], createdAt: 5 });
    crit.click();
    await waitFor(() => Q("#endBox .dupask"), "duplicate question");
    A("state.library").splice(A("state.library").findIndex((d) => d.id === "dupx"), 1);
  });
});

suite("Akış: defter ve tekrar", (t) => {
  t("Defter açılıyor ve kelime listede", async () => {
    click('#tabs button[data-v="notebook"]');
    await waitFor(() => visible("notebook"));
    assert(Object.keys(A("state.nb.words")).length >= 1, "word in notebook");
    noScriptErrors();
  });
  t("yeni kelime bugün değil, yarın tekrar ediliyor", async () => {
    const w = Object.values(A("state.nb.words"))[0];
    eq(w.recall.due, A("addDays")(A("today")(), 1), "first review tomorrow");
    click('#tabs button[data-v="review"]');
    await waitFor(() => visible("review"));
    assert(Q("#review").textContent.includes("Bugün tekrar edilecek kelime yok"), "nothing today");
    assert(Q("#review .cal .calday.today"), "calendar shows today");
    assert(Q("#review .caldetail").textContent.includes(w.lemma), "today's looked-up word listed");
  });
  t("Tekrar: takvimden başla, hatırladım, plan ileri kayıyor", async () => {
    const words = A("state.nb.words"), w = Object.values(words)[0];
    w.recall.due = A("today")();
    A("showReviewHome()");
    const start = await waitFor(() => QA("#review button").find((b) => b.textContent === "Tekrara başla"), "start button");
    start.click();
    const show = await waitFor(() => QA("#review button").find((b) => b.textContent.includes("Anlamını göster")));
    show.click();
    const yes = await waitFor(() => QA("#review button").find((b) => b.textContent === "Hatırladım"));
    yes.click();
    await waitFor(() => Q("#review .rvtoday"), "back to the calendar");
    assert(Q("#review .rvtoday").textContent.includes("tanesini hatırladın"), "result shown");
    assert(w.recall.due > A("today")(), "next review later");
    const log = A("state.nb.log");
    eq(log[log.length - 1].k, w.key); eq(log[log.length - 1].ok, true);
    const day = Q(`#review .calday[data-day="${A("today")()}"]`);
    day.click();
    assert(Q("#review .caldetail").textContent.includes("✓ hatırladın"), "today's answers listed");
    noScriptErrors();
  });
  t("Kelimeler sekmesi: üç grup, seçilen kelime ilk grupta", async () => {
    QA("#review .rvtabs .chip").find((b) => b.textContent === "Kelimeler").click();
    await waitFor(() => Q("#review .wgroups"));
    const g = QA("#review .wgroups .chip").map((b) => b.textContent);
    assert(g[0].startsWith("Seçtiklerim") && g[1].startsWith("Görüp seçmediklerim") && g[2].startsWith("Hiç görmediklerim"), g.join(" / "));
    const w = Object.values(A("state.nb.words"))[0];
    assert(QA("#review .wlist .wl").some((x) => x.textContent === w.lemma), "notebook word in Seçtiklerim");
    QA("#review .wgroups .chip")[2].click();
    assert(QA("#review .wlist .wrow").length >= 150, "long list shown in parts");
    assert(QA("#review .acts button").some((b) => b.textContent.startsWith("Daha fazla göster")), "more button");
    eq(W.document.documentElement.scrollWidth, W.document.documentElement.clientWidth, "no sideways scroll");
    QA("#review .rvtabs .chip").find((b) => b.textContent === "Takvim").click();
    noScriptErrors();
  });
});

suite("Akış: kendi metnini getir", (t) => {
  t("yapıştırılan metin bölümlere ayrılıyor", async () => {
    click("#impOpen");
    Q("#impText").value = FIX.importText;
    click("#impGo");
    await waitFor(() => visible("importdoc"), "import page");
    assert(QA("#importdoc .seclist li").length >= 2, "sections listed");
  });
  t("orijinal bölüm açılınca terimler hazırlanıyor", async () => {
    NET.calls = [];
    const first = A("state.imports[0].sections[0]");
    A(`openDoc(byId("${first}"))`);
    await waitFor(() => callsOf("terms").length && A("state.doc.unitsReady"), "terms prepared");
    assert(Q("#article .lvl").textContent.startsWith("Orijinal metin"), "orig line");
  });
  t("Seviyeme uyarla: Haiku ile uyarlanıyor", async () => {
    NET.calls = [];
    const b = QA("#article .readtools .chip").find((x) => x.textContent === "Seviyeme uyarla");
    b.click();
    await waitFor(() => visible("reader") && A("state.doc.mode") === "adapt", "adapted", 15000);
    eq(callsOf("adapt")[0].model, "claude-haiku-5-5");
    assert(Q("#article .lvl").textContent.startsWith("Seviyene uyarlanmış"), "adapt line");
    assert(Q("#article .text").textContent.includes("adapted first paragraph"), "adapted text shown");
  });
  t("Orijinal'e geri dönüş", async () => {
    QA("#article .readtools .chip").find((x) => x.textContent === "Orijinal").click();
    await waitFor(() => A("state.doc.mode") === "orig");
    assert(!Q("#article .text").textContent.includes("adapted first paragraph"), "original text back");
  });
  t("Kitaplık rafında kitap görünüyor, yana kayma yok", async () => {
    click('#tabs button[data-v="library"]');
    await waitFor(() => visible("library"));
    eq(QA("#books .book").length, 1);
    eq(W.document.documentElement.scrollWidth, W.document.documentElement.clientWidth, "no sideways scroll");
  });
  t("fotoğraf: Sonnet ile okunuyor, metin kutusuna geliyor", async () => {
    NET.calls = [];
    click("#impOpen");
    const c = W.document.createElement("canvas"); c.width = 300; c.height = 400;
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 300, 400); g.fillStyle = "#000"; g.fillText("Page text", 20, 40);
    const blob = await new Promise((r) => c.toBlob(r, "image/png"));
    setFile(Q("#impPhoto"), blob, "page.png", "image/png");
    await waitFor(() => Q("#impText").value.includes("Chapter One"), "transcribed text", 10000);
    const tc = callsOf("transcribe")[0];
    eq(tc.model, "claude-sonnet-5-5"); eq(tc.images, 1);
    click("#impGo");
    await waitFor(() => visible("importdoc") || visible("reader"), "import page or reader");
    eq(A("state.imports[0].source"), "photo");
  });
  t("metinli PDF: telefonda bedava okunuyor", async () => {
    NET.calls = [];
    click("#impOpen");
    const lines = Array.from({ length: 30 }, (_, i) => `Line ${i + 1} of a real text page about the history of the river and the old city.`);
    setFile(Q("#impPdf"), makePdf([lines, lines]), "River Book.pdf", "application/pdf");
    await waitFor(() => visible("importdoc") || /açılamadı|alınamadı/.test(Q("#impMsg").textContent), "pdf imported", 20000);
    assert(visible("importdoc"), "import page: " + Q("#impMsg").textContent);
    eq(NET.calls.length, 0, "no API calls");
    assert(Q("#importdoc h1").textContent.includes("River Book"), "title from file name");
  });
  t("taranmış PDF: sayfalar resim olarak okunuyor", async () => {
    NET.calls = [];
    click("#impOpen");
    setFile(Q("#impPdf"), makePdf([null, null]), "Scan.pdf", "application/pdf");
    await waitFor(() => Q("#impText").value.includes("Chapter One") || /açılamadı|alınamadı/.test(Q("#impMsg").textContent), "scan read", 20000);
    const tc = callsOf("transcribe");
    eq(tc.length, 1, "one transcribe call"); eq(tc[0].images, 2, "two page images"); eq(tc[0].model, "claude-sonnet-5-5");
    click("#impGo");
    await waitFor(() => visible("importdoc") || visible("reader"));
    eq(A("state.imports[0].source"), "scan");
    noScriptErrors();
  });
  t("tek parçalı metin doğrudan açılıyor; terimler alınamazsa puan takılı kalmıyor", async () => {
    NET.calls = [];
    NET.override = (c) => (c.kind === "terms" ? { status: 401 } : null);
    click("#impOpen");
    Q("#impTitle").value = "Short Note";
    Q("#impText").value = "The printing press changed the way ideas moved across Europe. Before it, books were copied by hand, which was slow and expensive. Only rich people could own many books. Then a new machine made it possible to print hundreds of copies quickly, so prices fell, more people learned to read, and new ideas spread across the continent within a few years.";
    click("#impGo");
    await waitFor(() => visible("reader"), "reader opened directly");
    eq(A("state.doc.title"), "Short Note");
    await waitFor(() => Q("#article .lvl").textContent.includes("yaklaşık"), "provisional score line");
    NET.override = null;
    assert(!Q("#article .lvl").textContent.includes("hesaplanıyor"), "not stuck");
  });
  t("tek parçalı metinde geri Kitaplık'a dönüyor; belge sayfası sade", async () => {
    click("#abBack");
    await waitFor(() => visible("library"), "back to library");
    A("showImport(state.imports[0].id)");
    await waitFor(() => visible("importdoc"));
    eq(Q("#importdoc .bookdel").textContent, "Metni sil");
    assert(!Q("#importdoc .auditnote"), "no clean-audit line");
    assert(!/bölüm/.test(Q("#importdoc .lvl").textContent), "no section count");
    noScriptErrors();
  });
});

suite("Akış: hatalar ve kenar durumları", (t) => {
  t("geçersiz anahtar: anlaşılır mesaj", async () => {
    show_home();
    NET.override = (c) => (c.kind === "draft" ? { status: 401 } : null);
    await generateFromHome("Theodor W. Adorno");
    NET.override = null;
    assert(Q("#homeNotice") && Q("#homeNotice").textContent.includes("geçersiz"), "bad key message");
  });
  t("uygun madde yoksa seçenek öneriliyor, metin üretilmiyor", async () => {
    show_home(); NET.calls = [];
    await generateFromHome("asdf mavi kedi");
    assert(Q("#homeNotice").textContent.includes("Şunlardan birini"), Q("#homeNotice").textContent);
    eq(callsOf("draft").length, 0, "no draft");
  });
  t("Wikipedia'ya ulaşılamazsa mesaj", async () => {
    show_home();
    NET.wikiOverride = () => ({ throwNetwork: true });
    await generateFromHome("Theodor W. Adorno");
    NET.wikiOverride = null;
    assert(/ulaşılamadı|İnternet/.test(Q("#homeNotice").textContent), Q("#homeNotice").textContent);
  });
  t("Vazgeç ile üretim iptal ediliyor", async () => {
    show_home();
    NET.delayMs = 3000;
    Q("#topic").value = "Theodor W. Adorno"; Q("#askForm").requestSubmit();
    await waitFor(() => visible("loading"));
    await waitFor(() => callsOf("draft").length || NET.calls.length, "request sent", 4000).catch(() => {});
    click("#stopBtn");
    await waitFor(() => visible("home"), "back home");
    NET.delayMs = 0;
    assert(!Q("#homeNotice") || !Q("#homeNotice").textContent.includes("alınamadı"), "no error message after cancel");
  });
  t("okur seviyesini elle güncelleme", () => {
    show_home();
    Q("#readerIn").value = "58"; click("#readerSet");
    eq(Q("#gauge .gnum").textContent, "58");
    assert(Q("#levelInfo").textContent.includes("58"), "info mentions it");
    Q("#readerIn").value = ""; click("#readerSet");
    assert(Q("#readerMsg").textContent.includes("5 ile 95"), "validation message");
  });
  t("seviye testi baştan sona: sonuç okur seviyesi oluyor", async () => {
    show_home();
    click("#ptOpen");
    await waitFor(() => visible("placement"));
    QA("#placement button").find((b) => b.textContent === "Başla").click();
    // Knows A1–B1, no pseudowords.
    for (let i = 0; i < 80; i++) {
      const word = Q("#placement .rvword").textContent;
      const it = A("state.pt.items")[A("state.pt.i")];
      eq(it.w, word, "shown word");
      QA("#placement .acts button").find((b) => b.textContent === (it.l >= 1 && it.l <= 3 ? "Biliyorum" : "Bilmiyorum")).click();
    }
    await waitFor(() => Q("#placement .ptres"), "result");
    const v = Math.round(A("BOUND")[3]);
    assert(Q("#placement .ptres").textContent.startsWith(String(v)), Q("#placement .ptres").textContent);
    eq(QA("#placement .ptbar").length, 6, "six level bars");
    QA("#placement .acts button").find((b) => b.textContent === "Seviyem olarak kaydet").click();
    await waitFor(() => visible("home"));
    eq(A("state.settings.levelReset.src"), "test"); eq(A("state.settings.levelReset.value"), v);
    eq(Q("#gauge .gnum").textContent, String(v));
    assert(Q("#levelInfo").textContent.includes("Seviye testindeki"), Q("#levelInfo").textContent);
    noScriptErrors();
  });
  t("okuma ayarları: tema ve yazı boyutu", () => {
    const keepTheme = localStorage.getItem("dal-theme");
    A("openDoc(state.library.find(d => !d.importId))");
    click("#article .readtools button[aria-label='Okuma ayarları']");
    const dark = QA("#article .readpanel .chip").find((c) => c.textContent === "Koyu");
    dark.click();
    eq(W.document.documentElement.getAttribute("data-dal"), "dark");
    QA("#article .readpanel .chip").find((c) => c.textContent === "Açık").click();
    if (keepTheme == null) localStorage.removeItem("dal-theme"); else localStorage.setItem("dal-theme", keepTheme);
  });
  t("özel tema: palet, renk seçici, kontrast uyarısı ve kalıcılık", async () => {
    const keep = { t: localStorage.getItem("dal-theme"), v: localStorage.getItem("dal-theme-vars") };
    const root = W.document.documentElement;
    show_home();
    QA("#abActs .abtn").find((b) => b.getAttribute("aria-label") === "Ayarlar").click();
    await waitFor(() => Q("#settings").classList.contains("open"));
    QA("#setRead .chip").find((c) => c.textContent === "Özel").click();
    eq(root.getAttribute("data-dal"), "custom");
    eq(root.style.getPropertyValue("--bg"), "#0F1724", "first palette applied");
    eq(QA("#setRead .swatch").length, 5, "five palettes");
    QA("#setRead .swatch").find((b) => b.getAttribute("aria-label") === "Kum").click();
    eq(root.style.getPropertyValue("--bg"), "#FAF6EE");
    eq(Q('meta[name="theme-color"]').content, "#FAF6EE", "status bar follows");
    // Text colour almost the background colour: a warning.
    const inks = QA("#setRead .cpick input");
    inks[1].value = "#f0ece4"; inks[1].dispatchEvent(new W.Event("input"));
    assert(Q("#setRead .cwarn").classList.contains("err"), Q("#setRead .cwarn").textContent);
    eq(root.style.getPropertyValue("--ink"), "#F0ECE4", "applied while choosing");
    inks[1].value = "#2b2722"; inks[1].dispatchEvent(new W.Event("input"));
    assert(!Q("#setRead .cwarn").classList.contains("err"), "good contrast again");
    eq(JSON.parse(localStorage.getItem("dal-theme-vars"))["--bg"], "#FAF6EE", "saved for the next start");
    // Back to a built-in theme removes the custom colours.
    QA("#setRead .chip").find((c) => c.textContent === "Açık").click();
    eq(root.style.getPropertyValue("--bg"), "", "inline colours removed");
    eq(localStorage.getItem("dal-theme-vars"), null);
    A("closeSettings()");
    if (keep.t == null) localStorage.removeItem("dal-theme"); else localStorage.setItem("dal-theme", keep.t);
    if (keep.v == null) localStorage.removeItem("dal-theme-vars"); else localStorage.setItem("dal-theme-vars", keep.v);
  });
  t("phrasal verb'ün bir kelimesine dokununca bütün ifade açılıyor, Defter'e doğru anlamıyla giriyor", async () => {
    show_home();
    NET.calls = [];
    NET.override = (c) => {
      if (c.kind === "draft") {
        const d = FIX.draft("Phrasal Test");
        d.paragraphs[1] = d.paragraphs[1].replace("They wanted to study society", "They set out to study society");
        d.phrasal = [{ text: "set out", lemma: "set out" }, { text: "gave up", lemma: "give up" }];
        return { text: JSON.stringify(d) };
      }
      if (c.kind === "lookup") return { text: JSON.stringify({ text: "set out", lemma: "set out", type: "phrasal", forms: ["set out", "sets out"], def: "to start trying to do something", tr: "yola koyulmak", cefr: "B2", sentence_tr: "Toplumu incelemeye [[koyuldular]]." }) };
      return null;
    };
    await generateFromHome("Frankfurt Okulu");
    const pr = callsOf("draft")[0].prompt;
    assert(pr.includes('"phrasal"'), "prompt asks for the list");
    assert(!/Use \d+ to \d+ phrasal verbs/.test(pr), "prompt does not ask to add phrasal verbs");
    eq(A("state.doc.phrasal").length, 2, "list stored");
    assert(!Q("#endBox .phrasals"), "no separate section");
    QA("#article .text .w").find((x) => x.textContent === "set").click();
    await waitFor(() => callsOf("lookup").length && A("state.doc.units").some((u) => u.lemma === "set out"), "card for the phrase");
    NET.override = null;
    const lk = callsOf("lookup")[0].prompt;
    assert(lk.includes('"set out"'), "the whole phrase is looked up: " + lk.slice(0, 200));
    const w = A("state.nb.words")["set out"];
    assert(w && w.type === "phrasal" && w.tr === "yola koyulmak", "notebook has the phrasal verb with its meaning");
    A("closeCard()");
    NET.calls = [];
    QA("#article .text .w").find((x) => x.textContent === "out").click();
    await wait(300);
    eq(callsOf("lookup").length, 0, "tapping the other word reuses the card");
    A("closeCard()");
    click('#tabs button[data-v="notebook"]');
    await waitFor(() => visible("notebook"));
    assert(!QA("#notebook .chip").some((b) => b.textContent.startsWith("Phrasal verbs")), "no separate filter");
    const it = QA("#notebook .nbitem").find((x) => x.querySelector(".nbl").textContent === "set out");
    it.querySelector(".nbhead").click();
    assert(it.textContent.includes("phrasal verb"), "kind shown");
    noScriptErrors();
  });
  t("silme iki dokunuşla yapılıyor", async () => {
    click('#tabs button[data-v="trees"]');
    await waitFor(() => visible("trees"));
    const n = A("state.library.length");
    const del = Q("#libList .del");
    del.click();
    assert(del.classList.contains("sure"), "asks first");
    del.click();
    await waitFor(() => A("state.library.length") < n, "deleted");
  });
  t("sayfa yenilenince veriler yerinde", async () => {
    A("flushSaves()"); await wait(1200);
    const lib = A("state.library.length"), imps = A("state.imports.length"), words = Object.keys(A("state.nb.words")).length;
    await loadApp({ fresh: false });
    await waitFor(() => A("state.library.length") === lib, "library reloaded");
    eq(A("state.imports.length"), imps, "imports reloaded");
    eq(Object.keys(A("state.nb.words")).length, words, "notebook reloaded");
    noScriptErrors();
  });
  t("eski kayıtlı ligatürlü belge açılışta onarılıp kaydediliyor", async () => {
    await A("col()").doc("ligold").set({ kind: "text", id: "ligold", title: "Old ﬁle", paragraphs: ["A signiﬁcant idea. People agree."], taps: [{ key: "u:agree", lemma: "agree", idx: [5] }], branches: [], createdAt: 1 });
    await loadApp({ fresh: false });
    const d = A('byId("ligold")');
    eq(d.paragraphs[0], "A significant idea. People agree."); eq(d.title, "Old file"); eq(d.taps[0].idx[0], 4);
    A("flushSaves()"); await wait(1200);
    const saved = (await A("col()").get()).docs.map((x) => x.data()).find((x) => x.id === "ligold");
    eq(saved.paragraphs[0], "A significant idea. People agree.", "repaired copy saved");
    noScriptErrors();
  });
  t("bozuk eski bir kayıt açılışı durdurmuyor (tema, rozet, defter yine yükleniyor)", async () => {
    // An old-shape import without `sections` used to throw in renderLibrary, inside loadAll: the steps after it
    // (theme, badges) never ran and the error escaped as an unhandled rejection.
    const c = A("col()");
    const s = (await c.get()).docs.map((x) => x.data()).find((x) => x.kind === "settings");
    await c.doc("settings").set(Object.assign({}, s, { read: Object.assign({}, s.read, { theme: "sepia" }) }));
    await c.doc("iold").set({ kind: "import", id: "iold", title: "Old book", createdAt: 2 });
    W.localStorage.setItem("dal-theme", "light");
    await loadApp({ fresh: false });
    await waitFor(() => W.document.documentElement.getAttribute("data-dal") === "sepia", "theme applied after the bad record");
    assert(visible("home"), "opens on Oku");
    assert(!A("state.loadFailed"), "no read failure");
    const n = Object.keys(A("state.nb.words")).length;
    assert(n > 0, "notebook loaded");
    eq(Q("#nbCount").textContent, String(n), "badge shows the notebook");
    assert(A("state.errlog").some((e) => e.where.startsWith("boot:")), "the error is logged");
    noScriptErrors();
    await A("col()").doc("iold").delete();
  });
  t("temizlik: test veritabanı ve anahtar siliniyor", async () => {
    frame.remove(); frame = null;
    await deleteTestDb();
    localStorage.removeItem("dal-api-key-test");
    eq(localStorage.getItem("dal-api-key-test"), null);
  });
});

const VIDEO_TR = "0:00\nWelcome to this short lesson about the ocean.\n0:04\nScientists study the deep sea with special machines.\n0:07\nThey discover strange animals that live in darkness.\nChapter 2: Climate\n0:15\nThe ocean absorbs a lot of heat from the atmosphere.\n0:21\nThis process affects weather all over the world.";
const ytPlayers = () => NET.YT.players;
const lastPlayer = () => ytPlayers()[ytPlayers().length - 1];
suite("Akış: video", (t) => {
  t("altı sekme 360 piksellik telefona sığıyor, Video sekmesi açılıyor", async () => {
    await loadApp();
    frame.style.width = "360px";
    await wait(100);
    const bs = QA("#tabs button");
    eq(bs.length, 6, "six tabs");
    bs.forEach((b) => { const r = b.getBoundingClientRect(); assert(r.width >= 44 && r.height >= 44, b.textContent + " " + r.width + "x" + r.height); });
    bs.forEach((b) => { const sp = b.querySelector("span"); assert(sp.scrollWidth <= b.getBoundingClientRect().width + 1, "label fits: " + sp.textContent); });
    eq(W.document.documentElement.scrollWidth, W.document.documentElement.clientWidth, "no sideways scroll");
    frame.style.width = "390px";
    click('#tabs button[data-v="video"]');
    await waitFor(() => visible("video"));
    eq(Q('#tabs button[data-v="video"]').getAttribute("aria-current"), "page");
    eq(Q("#abTitle").textContent, "Video");
    assert(!Q("#vidEmpty").hidden, "empty note");
    noScriptErrors();
  });
  t("bozuk bağlantı ve boş transkript: Türkçe hata, kayıt yok", async () => {
    Q("#vUrl").value = "https://vimeo.com/123"; Q("#vTr").value = VIDEO_TR;
    click("#vGo");
    await waitFor(() => Q("#vMsg").className === "err");
    assert(Q("#vMsg").textContent.includes("YouTube bağlantısına benzemiyor"), Q("#vMsg").textContent);
    Q("#vUrl").value = "https://youtu.be/dQw4w9WgXcQ"; Q("#vTr").value = "   ";
    click("#vGo");
    await waitFor(() => Q("#vMsg").textContent.includes("Transkript boş"));
    eq(A("state.videos.length"), 0);
  });
  t("yapıştırılan transkriptle video ekleniyor: başlık YouTube'dan, ekran açılıyor", async () => {
    NET.yt = [];
    Q("#vUrl").value = "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s"; Q("#vTr").value = VIDEO_TR;
    click("#vGo");
    await waitFor(() => visible("videoplay"), "video screen");
    eq(A("state.videos.length"), 1);
    const v = A("state.videos[0]");
    eq(v.kind, "video"); eq(v.videoId, "dQw4w9WgXcQ"); eq(v.title, "Ocean Science for Beginners"); eq(v.timed, true);
    assert(NET.yt.some((u) => u.startsWith("https://www.youtube.com/oembed") && u.includes("dQw4w9WgXcQ")), "oEmbed asked");
    eq(Q("#abTitle").textContent, v.title);
    eq(Q("#vUrl").value, "", "form cleared");
    noScriptErrors();
  });
  t("cümleler ve bölümler görünüyor, oynatıcı yapışkan ve küçük", async () => {
    eq(QA("#videoplay .vline").length, 5, "five sentences");
    eq(QA("#videoplay .vtext h2.vch").map((h) => h.firstChild.textContent).join("|"), "Giriş|Climate", "chapter headers");
    eq(QA("#videoplay .chaps .seclist li").length, 2, "chapter list");
    eq(QA("#videoplay .vline .vt").map((b) => b.textContent).join(","), "0:00,0:04,0:07,0:15,0:21");
    eq(A("state.tokens.length"), A("state.m.counted.length"), "tokens match the measure");
    const p = await waitFor(() => lastPlayer() && lastPlayer().opts.videoId === "dQw4w9WgXcQ" && lastPlayer(), "player made");
    eq(p.opts.playerVars.start, 0);
    await waitFor(() => A("state.vp && state.vp.ready"), "player ready");
    eq(W.getComputedStyle(Q("#videoplay .vplayer")).position, "sticky");
    const h = Q("#videoplay .vframe").getBoundingClientRect().height;
    assert(h > 50 && h <= W.innerHeight * 0.4, "player height " + h + " of " + W.innerHeight);
    eq(W.document.documentElement.scrollWidth, W.document.documentElement.clientWidth, "no sideways scroll");
  });
  t("oynarken o anki cümle vurgulanıyor; ▶ ile atlanıyor", async () => {
    const p = lastPlayer();
    p.time = 10; p.fire(1);
    await waitFor(() => Q("#videoplay .vline.now"), "highlight");
    eq(QA("#videoplay .vline").indexOf(Q("#videoplay .vline.now")), 2, "third sentence at 0:10");
    p.time = 16;
    await waitFor(() => QA("#videoplay .vline").indexOf(Q("#videoplay .vline.now")) === 3, "fourth sentence at 0:16");
    eq(QA("#videoplay .vline.now").length, 1, "one at a time");
    QA("#videoplay .vline .vt")[1].click();
    assert(p.log.some(([k, x]) => k === "seek" && x === 4), "seek to 0:04");
    await waitFor(() => QA("#videoplay .vline").indexOf(Q("#videoplay .vline.now")) === 1, "second sentence");
    noScriptErrors();
  });
  t("kelimeye dokununca video duruyor, kart açılıyor, Defter'e video kaynağıyla giriyor", async () => {
    setKey();
    const p = lastPlayer();
    p.log = [];
    NET.calls = [];
    const w = QA("#videoplay .text .w").find((x) => x.textContent === "machines");
    w.click();
    assert(p.log.some(([k]) => k === "pause"), "paused");
    await waitFor(() => Q("#sheet").classList.contains("open") && Q("#front h3") && !Q("#front .wait"), "card filled");
    eq(callsOf("lookup").length, 1, "one lookup");
    assert(callsOf("lookup")[0].prompt.includes("Scientists study the deep sea"), "sentence sent");
    const nw = A("state.nb.words")["machines"];
    assert(nw, "in notebook");
    eq(nw.sentence, "Scientists study the deep sea with special machines.");
    eq(nw.docId, A("state.videos[0].id"));
    eq(JSON.stringify(nw.video), JSON.stringify({ doc: A("state.videos[0].id"), vid: "dQw4w9WgXcQ", t: 4, end: 7 }));
    eq(A("state.videos[0].taps.length"), 1, "tap saved with the video");
    eq(A("state.videos[0].pos"), 4, "place saved on pause");
    A("closeCard()");
    noScriptErrors();
  });
  t("geri: video listesine dönüyor, oynatıcı kapanıyor; listede ve yenileyince yerinde", async () => {
    const p = lastPlayer();
    A("goBack()");
    await waitFor(() => A("curView()") === "video", "back to the list");
    assert(p.destroyed, "player destroyed");
    eq(A("state.vp"), null, "polling stopped");
    eq(QA("#vidList li").length, 1);
    assert(Q("#vidList li").textContent.includes("Ocean Science for Beginners"), "listed");
    assert(Q("#vidList li .m").textContent.includes("0:04"), "place shown: " + Q("#vidList li .m").textContent);
    A("flushSaves()"); await wait(1200);
    await loadApp({ fresh: false });
    eq(A("state.videos.length"), 1, "video reloaded");
    eq(A("state.videos[0].pos"), 4);
    eq(A("state.nb.words")["machines"].video.t, 4, "notebook keeps the source");
    click('#tabs button[data-v="video"]');
    await waitFor(() => QA("#vidList li").length === 1, "listed after reload");
    click("#vidList li .open");
    await waitFor(() => visible("videoplay"));
    const p2 = await waitFor(() => lastPlayer(), "player");
    eq(p2.opts.playerVars.start, 4, "resumes at the saved place");
    await waitFor(() => QA("#videoplay .vline").indexOf(Q("#videoplay .vline.now")) === 1, "saved sentence marked");
    noScriptErrors();
  });
  t("Tekrar kartında 'O anı dinle' videoyu o cümleden oynatıp durduruyor", async () => {
    const w = A("state.nb.words")["machines"];
    w.recall.due = A("today")();
    A("startReview()");
    await waitFor(() => visible("review"));
    eq(A("state.vp"), null, "video screen closed");
    const b = await waitFor(() => QA("#review .rvcard button").find((x) => x.textContent === "▶ O anı dinle"), "listen button");
    const n = ytPlayers().length;
    b.click();
    const p = await waitFor(() => ytPlayers().length > n && lastPlayer(), "clip player");
    eq(p.opts.videoId, "dQw4w9WgXcQ"); eq(p.opts.playerVars.start, 4);
    await waitFor(() => p.log.some(([k, x]) => k === "seek" && x === 4) && p.log.some(([k]) => k === "play"), "seek 4 and play");
    assert(!p.log.some(([k]) => k === "pause"), "not paused yet");
    await waitFor(() => p.log.some(([k]) => k === "pause"), "paused after the sentence (3 s)", 6000);
    // Answering moves on and removes the small player.
    QA("#review button").find((x) => x.textContent.includes("Anlamını göster")).click();
    QA("#review button").find((x) => x.textContent === "Hatırlayamadım").click();
    await waitFor(() => p.destroyed, "clip player removed");
    noScriptErrors();
  });
  t("Defter'de 'O anı dinle' ve 'Videoya git'", async () => {
    click('#tabs button[data-v="notebook"]');
    await waitFor(() => visible("notebook"));
    const item = QA("#notebook .nbitem").find((li) => li.querySelector(".nbl").textContent === "machines");
    item.querySelector(".nbhead").click();
    const bs = [...item.querySelectorAll("button")].map((x) => x.textContent);
    assert(bs.includes("▶ O anı dinle"), bs.join("|"));
    [...item.querySelectorAll("button")].find((x) => x.textContent === "Videoya git").click();
    await waitFor(() => visible("videoplay"), "video opened");
    const p = await waitFor(() => lastPlayer() && lastPlayer().opts.videoId === "dQw4w9WgXcQ" && !lastPlayer().destroyed && lastPlayer(), "player");
    eq(p.opts.playerVars.start, 4, "starts at the word's sentence");
    noScriptErrors();
  });
  // A stand-in for the browser's Fullscreen API: records the full screen element and fires fullscreenchange.
  const fakeFs = () => {
    const proto = W.Element.prototype, doc = W.document;
    const keep = { req: proto.requestFullscreen, wreq: proto.webkitRequestFullscreen };
    const f = { el: null, on: true };
    Object.defineProperty(doc, "fullscreenElement", { configurable: true, get: () => f.el });
    proto.requestFullscreen = function () { if (!f.on) return W.Promise.reject(new W.TypeError("no")); f.el = this; doc.dispatchEvent(new W.Event("fullscreenchange")); return W.Promise.resolve(); };
    doc.exitFullscreen = function () { f.el = null; doc.dispatchEvent(new W.Event("fullscreenchange")); return W.Promise.resolve(); };
    f.none = () => { proto.requestFullscreen = undefined; proto.webkitRequestFullscreen = undefined; };
    f.restore = () => { proto.requestFullscreen = keep.req; proto.webkitRequestFullscreen = keep.wreq; delete doc.exitFullscreen; delete doc.fullscreenElement; };
    return f;
  };
  t("tam ekran: düğme var, oynatıcı yeniden yüklenmiyor, altyazı o anki cümle; ◀ ▶ cümle atlıyor", async () => {
    const p = await waitFor(() => A("state.vp && state.vp.ready") && lastPlayer(), "player ready");
    eq(p.opts.playerVars.fs, 0, "YouTube's own full screen button off");
    eq(p.opts.playerVars.cc_load_policy, 0); eq(p.opts.playerVars.iv_load_policy, 3);
    const b = Q("#videoplay .vfsbtn");
    assert(b && !b.hidden && b.textContent.includes("Tam ekran"), "button");
    assert(b.getBoundingClientRect().height >= 44, "44 px");
    eq(W.getComputedStyle(Q("#videoplay .vcap")).display, "none", "no caption outside full screen");
    const n = ytPlayers().length, frameEl = Q("#vpFrame") || Q("#videoplay .vframe > *");
    const fs = fakeFs();
    try {
      b.click();
      const box = Q("#videoplay .vplayer");
      eq(W.document.fullscreenElement, box, "the player box is the full screen element");
      assert(A("state.vp.fs.real"), "real full screen");
      assert(box.classList.contains("vfs") && W.document.body.classList.contains("vfs-on"));
      eq(ytPlayers().length, n, "no new player");
      assert(!p.destroyed && box.contains(frameEl), "same player element, not reloaded");
      assert(box.contains(Q("#sheet")) && box.contains(Q("#pickbar")), "card and pick bar moved inside");
      eq(W.getComputedStyle(Q("#videoplay .vcap")).display, "flex", "caption shown");
      eq(Q("#videoplay .vcapline").textContent, "Scientists study the deep sea with special machines.", "current sentence");
      assert(Q("#videoplay .vcapline").classList.contains("text") && QA("#videoplay .vcapline .w").length === 8, "tappable words");
      p.time = 8; p.fire(1);
      await waitFor(() => Q("#videoplay .vcapline").textContent.startsWith("They discover"), "caption follows the video");
      p.log = [];
      Q("#videoplay .vc-prev").click();
      assert(p.log.some(([k, x]) => k === "seek" && x === 4), "◀ seeks 0:04: " + JSON.stringify(p.log));
      assert(Q("#videoplay .vcapline").textContent.startsWith("Scientists"), "caption back");
      p.log = [];
      Q("#videoplay .vc-next").click();
      assert(p.log.some(([k, x]) => k === "seek" && x === 7), "▶ seeks 0:07: " + JSON.stringify(p.log));
      p.fire(1);
      p.log = [];
      Q("#videoplay .vc-play").click();
      assert(p.log.some(([k]) => k === "pause"), "play/pause pauses while playing");
      eq(Q("#videoplay .vc-play").getAttribute("aria-label"), "Oynat");
      Q("#videoplay .vc-play").click();
      eq(Q("#videoplay .vc-play").getAttribute("aria-label"), "Duraklat");
      A("vpExitFs()");
      eq(W.document.fullscreenElement, null, "left full screen");
    } finally { fs.restore(); }
    noScriptErrors();
  });
  t("tam ekran: altyazıdaki kelimeye dokununca video duruyor, kart tam ekranın içinde; kapatınca devam ediyor; geri önce kartı, sonra tam ekranı kapatıyor", async () => {
    setKey();
    const p = lastPlayer();
    const fs = fakeFs();
    try {
      Q("#videoplay .vfsbtn").click();
      const box = Q("#videoplay .vplayer");
      eq(W.document.fullscreenElement, box);
      p.fire(1);
      await waitFor(() => Q("#videoplay .vcapline").textContent.startsWith("They discover"), "third sentence");
      p.log = []; NET.calls = [];
      const w = QA("#videoplay .vcapline .w").find((x) => x.textContent === "animals");
      w.click();
      assert(p.log.some(([k]) => k === "pause"), "paused");
      assert(A("state.vp.resume"), "remembers it was playing");
      await waitFor(() => Q("#sheet").classList.contains("open") && Q("#front h3") && !Q("#front .wait"), "card filled");
      assert(box.contains(Q("#sheet")), "card inside the full screen element");
      assert(Q("#videoplay .vcapline .w.here"), "tapped word marked in the caption");
      const nw = A("state.nb.words")["animals"];
      assert(nw && nw.video && nw.video.t === 7 && nw.video.end === 15, "notebook keeps the video source: " + JSON.stringify(nw && nw.video));
      // the card slides in (0.3 s; slower when the test page is drawn slowly)
      const inside = () => { const r = Q("#sheet .flip").getBoundingClientRect(); return r.top >= -1 && r.bottom <= W.innerHeight + 1; };
      await waitFor(inside, "card inside the screen", 3000);
      p.log = [];
      A("closeCard()");
      await waitFor(() => p.log.some(([k]) => k === "play"), "playing again after the card closes");
      // A tap while paused: closing does not start the video.
      p.fire(2);
      await wait(20);
      QA("#videoplay .vcapline .w").find((x) => x.textContent === "animals").click();
      await waitFor(() => Q("#sheet").classList.contains("open"), "card again");
      assert(!A("state.vp.resume"), "was paused");
      // Back: the card first, then full screen.
      A("goBack()");
      await waitFor(() => !Q("#sheet").classList.contains("open"), "card closed by back");
      assert(A("vpFsOn()"), "still full screen");
      p.log = [];
      await wait(30);
      assert(!p.log.some(([k]) => k === "play"), "not resumed: it was paused");
      A("goBack()");
      await waitFor(() => !A("vpFsOn()"), "full screen closed by back");
      eq(W.document.fullscreenElement, null, "browser full screen ended");
      eq(A("curView()"), "videoplay", "still on the video");
      eq(Q("#sheet").parentNode, W.document.body, "card back in the page");
      assert(!box.classList.contains("vfs") && !W.document.body.classList.contains("vfs-on"));
      assert(!p.destroyed, "player kept");
      // The system's own exit (Android back, Esc) restores the page too.
      Q("#videoplay .vfsbtn").click();
      assert(A("vpFsOn()"));
      W.document.exitFullscreen();
      assert(!A("vpFsOn()"), "system exit restores the layout");
      eq(Q("#sheet").parentNode, W.document.body);
    } finally { fs.restore(); }
    noScriptErrors();
  });
  t("tam ekran yedeği: Fullscreen API yoksa oynatıcı pencereyi kaplıyor, ✕ ile çıkılıyor", async () => {
    const fs = fakeFs();
    try {
      fs.none();
      Q("#videoplay .vfsbtn").click();
      const box = Q("#videoplay .vplayer");
      assert(A("vpFsOn()") && !A("state.vp.fs.real"), "CSS full screen");
      eq(W.getComputedStyle(box).position, "fixed");
      const r = box.getBoundingClientRect();
      assert(Math.abs(r.top) < 1 && Math.abs(r.left) < 1 && Math.abs(r.width - W.innerWidth) < 2 && Math.abs(r.height - W.innerHeight) < 2, "covers the window " + JSON.stringify([r.left, r.top, r.width, r.height]));
      const c = Q("#videoplay .vcapline").getBoundingClientRect();
      assert(c.left >= 0 && c.right <= W.innerWidth && c.bottom <= W.innerHeight, "caption inside");
      eq(W.document.documentElement.scrollWidth, W.document.documentElement.clientWidth, "no sideways scroll");
      Q("#videoplay .vfsx").click();
      assert(!A("vpFsOn()"), "✕ exits");
      eq(W.getComputedStyle(box).position, "sticky");
    } finally { fs.restore(); }
    noScriptErrors();
  });
  // YouTube panel lines that break mid-sentence: "Many" (end of line 1) starts the second sentence.
  const SEG_TR = "0:00 Rivers carry water to the sea. Many\n0:04 people live near them because\n0:07 the land is rich. Farmers grow\n0:10 food there.";
  const tick = (p, t) => { p.time = t; A("vpTick(state.vp)"); };
  const capText = () => Q("#videoplay .vcapline").textContent;
  t("tam ekran altyazı: YouTube'un satırı gösteriliyor, satır sınırında değişiyor; ◀ ▶ satır atlıyor", async () => {
    A("showVideos()");
    Q("#vUrl").value = "https://youtu.be/AAAAAAAAAAA"; Q("#vTitle").value = "Rivers"; Q("#vTr").value = SEG_TR;
    click("#vGo");
    await waitFor(() => visible("videoplay") && A("state.doc && state.doc.title") === "Rivers", "video opened");
    const v = A("state.doc");
    eq(v.parseV, A("PARSE_V")); eq(v.raw, SEG_TR, "raw transcript kept");
    eq(v.chapters[0].segments.length, 4, "segments kept");
    eq(A("state.vTimes").join(","), "0,3.4,8.7", "sentence times inside the lines (were 0,0,7)");
    eq(QA("#videoplay .vline .vt").map((b) => b.textContent).join(","), "0:00,0:03,0:08");
    const p = await waitFor(() => A("state.vp && state.vp.ready") && lastPlayer(), "player ready");
    const fs = fakeFs();
    try {
      Q("#videoplay .vfsbtn").click();
      p.fire(1);
      tick(p, 1);
      eq(capText(), "Rivers carry water to the sea. Many", "the first line, as on YouTube");
      eq(QA("#videoplay .vline").indexOf(Q("#videoplay .vline.now")), 0, "transcript: first sentence");
      tick(p, 4.5);
      eq(capText(), "people live near them because");
      eq(QA("#videoplay .vline").indexOf(Q("#videoplay .vline.now")), 1, "transcript: second sentence");
      tick(p, 6.7);
      eq(capText(), "people live near them because", "still the second line just before 0:07");
      tick(p, 6.85);
      eq(capText(), "the land is rich. Farmers grow", "switches at the line start (0.2 s look-ahead)");
      eq(QA("#videoplay .vcapline .w").length, 6, "tappable words");
      tick(p, 30);
      eq(capText(), "", "no caption long after the last line");
      tick(p, 8);
      p.log = [];
      Q("#videoplay .vc-next").click();
      assert(p.log.some(([k, x]) => k === "seek" && x === 10), "▶ goes to the next line (0:10): " + JSON.stringify(p.log));
      eq(capText(), "food there.");
      p.log = [];
      Q("#videoplay .vc-prev").click();
      assert(p.log.some(([k, x]) => k === "seek" && x === 7), "◀ the line before (0:07): " + JSON.stringify(p.log));
      eq(capText(), "the land is rich. Farmers grow");
    } finally { fs.restore(); }
    noScriptErrors();
  });
  t("tam ekran: iki cümleye yayılan satırda her kelime kendi cümlesini ve zamanını alıyor", async () => {
    setKey();
    const p = lastPlayer();
    const fs = fakeFs();
    try {
      if (!A("vpFsOn()")) Q("#videoplay .vfsbtn").click();
      tick(p, 7.5);
      eq(capText(), "the land is rich. Farmers grow");
      NET.calls = [];
      QA("#videoplay .vcapline .w").find((x) => x.textContent === "land").click();
      await waitFor(() => Q("#sheet").classList.contains("open") && Q("#front h3") && !Q("#front .wait"), "card filled");
      assert(callsOf("lookup")[0].prompt.includes("Many people live near them because the land is rich."), "the whole sentence is the context");
      let nw = A("state.nb.words")["land"];
      eq(nw.sentence, "Many people live near them because the land is rich.");
      eq(JSON.stringify(nw.video), JSON.stringify({ doc: A("state.doc.id"), vid: "AAAAAAAAAAA", t: 3.4, end: 8.7 }), "its sentence's time");
      A("closeCard()");
      await wait(20);
      QA("#videoplay .vcapline .w").find((x) => x.textContent === "Farmers").click();
      const farm = () => Object.entries(A("state.nb.words")).find(([k]) => k.startsWith("farmer"));
      await waitFor(() => Q("#sheet").classList.contains("open") && farm(), "second card");
      nw = farm()[1];
      eq(nw.sentence, "Farmers grow food there.");
      eq(nw.video.t, 8.7, "the other sentence's time");
      A("closeCard()");
    } finally { fs.restore(); }
    noScriptErrors();
  });
  t("altyazı zamanı: −0,5 / +0,5 düğmeleri altyazıyı kaydırıyor, video için saklanıyor", async () => {
    const p = lastPlayer();
    const fs = fakeFs();
    try {
      if (!A("vpFsOn()")) Q("#videoplay .vfsbtn").click();
      eq(Q("#videoplay .vsync"), null, "no timing row over the video (it is in the Aa sheet)");
      Q("#videoplay .vfsaa").click();
      const plus = Q("#videoplay .vcapset .vs-plus"), minus = Q("#videoplay .vcapset .vs-minus");
      [plus, minus].forEach((b) => { const r = b.getBoundingClientRect(); assert(r.width >= 44 && r.height >= 44, "44 px: " + r.width + "x" + r.height); });
      eq(Q("#videoplay .vs-lab").textContent, "Altyazı 0,0 sn");
      tick(p, 7.5);
      eq(capText(), "the land is rich. Farmers grow");
      plus.click(); plus.click();
      eq(Q("#videoplay .vs-lab").textContent, "Altyazı +1,0 sn");
      eq(A("state.doc.syncOffset"), 1);
      eq(capText(), "people live near them because", "captions 1 s later: at 7.5 s still the 0:04 line");
      minus.click();
      eq(Q("#videoplay .vs-lab").textContent, "Altyazı +0,5 sn");
      eq(capText(), "the land is rich. Farmers grow", "+0.5 s: 7.5 - 0.5 + 0.2 > 7");
      plus.click();
      Q("#videoplay .vcapset .x").click();
      p.log = [];
      Q("#videoplay .vc-next").click();
      assert(p.log.some(([k, x]) => k === "seek" && x === 8), "▶ to the 0:07 line plays the video at 0:08 with +1 s: " + JSON.stringify(p.log));
      eq(capText(), "the land is rich. Farmers grow");
      A("vpExitFs()");
    } finally { fs.restore(); }
    const id = A("state.doc.id");
    A("flushSaves()"); await wait(1200);
    await loadApp({ fresh: false });
    const v = A("state.videos").find((x) => x.id === id);
    eq(v.syncOffset, 1, "saved");
    A(`openVideo(${JSON.stringify(id)})`);
    await waitFor(() => visible("videoplay"));
    const p2 = await waitFor(() => A("state.vp && state.vp.ready") && lastPlayer(), "player ready");
    const fs2 = fakeFs();
    try {
      Q("#videoplay .vfsbtn").click();
      Q("#videoplay .vfsaa").click();
      eq(Q("#videoplay .vcapset .vs-lab").textContent, "Altyazı +1,0 sn", "offset after reopening");
      Q("#videoplay .vcapset .x").click();
      tick(p2, 7.5);
      eq(capText(), "people live near them because", "still applied");
      A("vpExitFs()");
    } finally { fs2.restore(); }
    noScriptErrors();
  });
  const capChip = (root, txt) => [...root.querySelectorAll(".chip")].find((b) => b.textContent.trim() === txt);
  const capSlide = (root, cls, v) => { const i = root.querySelector("." + cls + " input"); i.value = v; i.dispatchEvent(new W.Event("input", { bubbles: true })); i.dispatchEvent(new W.Event("change", { bubbles: true })); };
  t("altyazı görünümü: Aa paneli tam ekranın içinde; boyut, arka plan, renk anında değişiyor, saklanıyor; varsayılana dön", async () => {
    const p = await waitFor(() => A("state.vp && state.vp.ready") && lastPlayer(), "player ready");
    const fs = fakeFs();
    try {
      if (!A("vpFsOn()")) Q("#videoplay .vfsbtn").click();
      const box = Q("#videoplay .vplayer"), cap = Q("#videoplay .vcap"), line = Q("#videoplay .vcapline");
      tick(p, 7.5);
      assert(capText().length > 0, "a caption");
      eq(cap.style.getPropertyValue("--cap-fs"), "1", "default size");
      const fs0 = parseFloat(W.getComputedStyle(line).fontSize);
      p.fire(1);
      const aa = Q("#videoplay .vfsaa"), ar = aa.getBoundingClientRect();
      assert(ar.width >= 44 && ar.height >= 44, "Aa 44 px");
      p.log = [];
      aa.click();
      const set = Q("#videoplay .vcapset");
      assert(set.classList.contains("open") && box.contains(set), "settings inside the full screen element");
      eq(W.getComputedStyle(set).display, "flex");
      assert(p.log.some(([k]) => k === "pause"), "paused while open");
      const sr = set.getBoundingClientRect();
      assert(sr.top >= -1 && sr.bottom <= W.innerHeight + 1, "sheet on screen");
      capSlide(set, "cs-size", 150);
      eq(cap.style.getPropertyValue("--cap-fs"), "1.5");
      assert(Math.abs(parseFloat(W.getComputedStyle(line).fontSize) - fs0 * 1.5) < 1, "font 150%: " + W.getComputedStyle(line).fontSize);
      capChip(set, "Koyu").click();
      eq(W.getComputedStyle(line).backgroundColor, "rgb(0, 0, 0)", "solid box");
      capChip(set, "Gölge").click();
      eq(W.getComputedStyle(line).backgroundColor, "rgba(0, 0, 0, 0)", "no box");
      assert(W.getComputedStyle(line).textShadow !== "none", "shadow");
      capChip(set, "Yarı saydam").click();
      capSlide(set, "cs-op", 40);
      assert(cap.style.getPropertyValue("--cap-bgc").includes("40%"), cap.style.getPropertyValue("--cap-bgc"));
      capChip(set, "Sarı").click();
      eq(W.getComputedStyle(line).color, "rgb(255, 228, 92)", "yellow");
      capChip(set, "Düz").click();
      assert(W.getComputedStyle(line).fontFamily.includes("Atkinson"), "sans");
      capChip(set, "Kalın").click();
      eq(W.getComputedStyle(line).fontWeight, "700");
      eq(capChip(set, "Kalın").getAttribute("aria-pressed"), "true");
      capChip(set, "Önceki satırı soluk göster").click();
      const prev = Q("#videoplay .vcapprev");
      assert(prev.textContent && prev.textContent !== capText(), "previous line above: " + prev.textContent);
      assert(prev.getBoundingClientRect().bottom <= line.getBoundingClientRect().top + 1, "above the line");
      // Closing goes on playing.
      p.log = [];
      set.querySelector(".x").click();
      assert(!set.classList.contains("open") && !W.document.body.classList.contains("capset-open"), "closed");
      assert(p.log.some(([k]) => k === "play"), "playing again");
      assert(A("vpFsOn()"), "still full screen");
      A("vpExitFs()");
    } finally { fs.restore(); }
    A("flushSaves()"); await wait(1200);
    await loadApp({ fresh: false });
    const c = A("state.settings.cap");
    eq(JSON.stringify([c.size, c.bg, c.op, c.color, c.font, c.bold, c.prev]), JSON.stringify([1.5, "semi", 40, "yellow", "sans", true, true]), "saved");
    // In Ayarlar too, with a preview.
    A("openSettings()");
    const sc = Q("#setCap");
    assert(sc.querySelector(".vcapdemo .vcapline"), "preview");
    eq(Q("#setCap .vcapdemo").style.getPropertyValue("--cap-fs"), "1.5");
    capSlide(sc, "cs-size", 120);
    eq(Q("#setCap .vcapdemo").style.getPropertyValue("--cap-fs"), "1.2", "preview follows");
    A("closeSettings()");
    A(`openVideo(${JSON.stringify(A("state.videos[0].id"))})`);
    await waitFor(() => visible("videoplay"));
    const p2 = await waitFor(() => A("state.vp && state.vp.ready") && lastPlayer(), "player ready");
    const fs2 = fakeFs();
    try {
      Q("#videoplay .vfsbtn").click();
      tick(p2, 7.5);
      const line = Q("#videoplay .vcapline");
      eq(Q("#videoplay .vcap").style.getPropertyValue("--cap-fs"), "1.2", "after reopening");
      eq(W.getComputedStyle(line).color, "rgb(255, 228, 92)");
      Q("#videoplay .vfsaa").click();
      const set = Q("#videoplay .vcapset");
      [...set.querySelectorAll("button")].find((b) => b.textContent === "Varsayılana dön").click();
      const d = A("CAP_DEF"), c2 = A("state.settings.cap");
      Object.keys(d).forEach((k) => eq(c2[k], d[k], "default " + k));
      eq(Q("#videoplay .vcap").style.getPropertyValue("--cap-fs"), "1");
      eq(W.getComputedStyle(line).color, "rgb(255, 255, 255)", "white again");
      eq(Q("#videoplay .vcapprev").textContent, "", "no previous line");
      set.querySelector(".x").click();
      A("vpExitFs()");
    } finally { fs2.restore(); }
    noScriptErrors();
  });
  t("altyazı yeri: Üst/Orta/Alt, sürükleme saklanıyor, denetimlerle çakışmıyor; kısa dokunuş yine kartı açıyor", async () => {
    setKey();
    const p = await waitFor(() => A("state.vp && state.vp.ready") && lastPlayer(), "player ready");
    const fs = fakeFs();
    try {
      if (!A("vpFsOn()")) Q("#videoplay .vfsbtn").click();
      tick(p, 7.5);
      const box = Q("#videoplay .vplayer").getBoundingClientRect(), cap = Q("#videoplay .vcap"), line = Q("#videoplay .vcapline");
      const ctl = Q("#videoplay .vctl").getBoundingClientRect(), top = Q("#videoplay .vfsx").getBoundingClientRect();
      let r = line.getBoundingClientRect();
      assert(r.bottom > box.top + box.height * 0.6 && r.bottom <= ctl.top, "at the bottom, above the controls: " + r.bottom + " / " + ctl.top + " box " + JSON.stringify([box.top, box.height, W.innerHeight, W.document.body.className]));
      const key = A('isLand()') ? "yl" : "yp";
      Q("#videoplay .vfsaa").click();
      const set = Q("#videoplay .vcapset");
      capChip(set, "Üst").click();
      eq(A("state.settings.cap")[key], 0);
      eq(capChip(set, "Üst").getAttribute("aria-pressed"), "true");
      set.querySelector(".x").click();
      r = cap.getBoundingClientRect();
      assert(r.top < box.top + box.height * 0.3 && r.top >= top.bottom - 1, "at the top, under the top buttons: " + r.top);
      // Drag by the grip: follows the finger, stored as a fraction.
      const box0 = Q("#videoplay .vplayer");
      box0.classList.add("idle");
      r = cap.getBoundingClientRect();
      const g = Q("#videoplay .vgrip"), gr = g.getBoundingClientRect();
      const pe = (type, target, x, y) => target.dispatchEvent(new W.PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, clientX: x, clientY: y, button: 0, isPrimary: true, pointerType: "touch" }));
      const x0 = gr.left + gr.width / 2, y0 = gr.top + gr.height / 2;
      pe("pointerdown", g, x0, y0);
      pe("pointermove", g, x0, y0 + 60);
      assert(Math.abs(cap.getBoundingClientRect().top - r.top - 60) < 2, "moves with the finger");
      pe("pointerup", g, x0, y0 + 60);
      const y = A("state.settings.cap")[key];
      assert(y > 0.05 && y < 0.95, "stored " + y);
      box0.classList.add("idle");
      const r2 = cap.getBoundingClientRect();
      assert(Math.abs(r2.top - r.top - 60) < 2, "stays there " + r2.top + " vs " + r.top);
      // Far down: clamped above the controls.
      pe("pointerdown", g, x0, y0 + 60);
      pe("pointermove", g, x0, y0 + 3000);
      pe("pointerup", g, x0, y0 + 3000);
      eq(A("state.settings.cap")[key], 1, "clamped");
      assert(line.getBoundingClientRect().bottom <= ctl.top + 1, "not over the controls");
      // Drag on the line itself: moves, and the tap at its end does not open a card.
      assert(line.classList.contains("nosc"), "a short line can be dragged");
      const w = QA("#videoplay .vcapline .w")[1], wr = w.getBoundingClientRect();
      pe("pointerdown", w, wr.left + 3, wr.top + 3);
      pe("pointermove", w, wr.left + 3, wr.top - 4);
      eq(A("state.settings.cap")[key], 1, "5 px: no drag yet");
      pe("pointermove", w, wr.left + 3, wr.top - 120);
      pe("pointerup", w, wr.left + 3, wr.top - 120);
      w.click();
      assert(A("state.settings.cap")[key] < 0.9, "moved by the line");
      await wait(30);
      assert(!Q("#sheet").classList.contains("open"), "no card from the drag");
      // A short tap a moment later works as always.
      await wait(450);
      const before = cap.getBoundingClientRect().top;
      const w2 = QA("#videoplay .vcapline .w")[1], w2r = w2.getBoundingClientRect();
      pe("pointerdown", w2, w2r.left + 3, w2r.top + 3);
      pe("pointerup", w2, w2r.left + 3, w2r.top + 3);
      w2.click();
      await waitFor(() => Q("#sheet").classList.contains("open"), "card from a tap");
      if (!A("isLand()")) {
        const cr = cap.getBoundingClientRect();
        assert(cr.top < box.top + box.height * 0.3, "with the card open the caption waits at the top");
      }
      A("closeCard()");
      await wait(30);
      assert(Math.abs(cap.getBoundingClientRect().top - before) < 2, "back to the reader's place after the card");
      A("Object.assign(state.settings.cap, CAP_DEF); applyCap(); saveSettings();");
      A("vpExitFs()");
    } finally { fs.restore(); }
    noScriptErrors();
  });
  t("eski video kayıtları: zamanlar yayılıyor, altyazı tüm cümle; ham metni olan eski sürüm yeniden okunuyor", async () => {
    // saved before PARSE_V 2: no raw, no segments, two sentences sharing the line's time
    const old = { kind: "video", id: "vold1", videoId: "BBBBBBBBBBB", title: "Old", timed: true, createdAt: 1, pos: 0, dur: 0,
      chapters: [{ title: "", start: 0, sentences: [{ t: 0, text: "Hello and welcome." }, { t: 0, text: "Today we start Python courses." }, { t: 8, text: "First I will show you the tools." }] }] };
    A("state.videos").push(old);
    A('openVideo("vold1")');
    await waitFor(() => visible("videoplay") && A("state.doc.id") === "vold1");
    eq(A("state.vTimes").join(","), "0,1.3,8", "the second sentence is no longer hidden behind the first");
    const p = await waitFor(() => A("state.vp && state.vp.ready") && lastPlayer(), "player ready");
    const fs = fakeFs();
    try {
      Q("#videoplay .vfsbtn").click();
      eq(A("vOff(state.doc)"), 0);
      tick(p, 0.5);
      eq(capText(), "Hello and welcome.", "whole sentence as caption");
      tick(p, 2);
      eq(capText(), "Today we start Python courses.");
      A("vpExitFs()");
    } finally { fs.restore(); }
    eq(A("state.videos").find((x) => x.id === "vold1").parseV, undefined, "nothing to re-read");
    // a raw transcript read by an older version: read again, same sentences, now with segments
    const raw = "0:00 Hello and welcome. Today we start\n0:08 Python courses.";
    A("state.videos").push({ kind: "video", id: "vold2", videoId: "CCCCCCCCCCC", title: "Old 2", timed: true, createdAt: 2, pos: 0, dur: 0, raw, parseV: 1,
      units: [], taps: [{ i: 0 }], chapters: [{ title: "", start: 0, sentences: [{ t: 0, text: "Hello and welcome." }, { t: 0, text: "Today we start Python courses." }] }] });
    A('openVideo("vold2")');
    await waitFor(() => visible("videoplay") && A("state.doc.id") === "vold2");
    const v2 = A("state.doc");
    eq(v2.parseV, A("PARSE_V"), "re-read");
    eq(v2.chapters[0].segments.length, 2, "segments now");
    eq(A("state.vTimes").join(","), "0,3.1", "\"Today\" 19 characters into a 33-character line: 0 + 19/34 x 5.5 s");
    // leave only the ocean video for the tests below
    A("showVideos()");
    A("state.videos").filter((x) => x.videoId !== "dQw4w9WgXcQ").forEach((x) => A("deleteVideo")(x));
    eq(A("state.videos.length"), 1);
    noScriptErrors();
  });
  t("YouTube yüklenemezse Türkçe mesaj, transkript okunuyor", async () => {
    A("showVideos()");
    const keep = W.YT;
    W.YT = undefined;
    click("#vidList li .open");
    await waitFor(() => Q("#videoplay .vpmsg"), "message");
    assert(Q("#videoplay .vpmsg").textContent.includes("transkripti yine de okuyabilirsin"), Q("#videoplay .vpmsg").textContent);
    eq(QA("#videoplay .vline").length, 5, "transcript still there");
    W.YT = keep;
    noScriptErrors();
  });
  t("zamansız transkript: okunuyor, vurgu ve ▶ yok; başlık elle", async () => {
    A("showVideos()");
    NET.yt = [];
    Q("#vUrl").value = "https://youtu.be/abcdefghijk"; Q("#vTitle").value = "Benim videom";
    Q("#vTr").value = "This is a plain transcript. It has no times at all.\n\nThe second paragraph continues here.";
    click("#vGo");
    await waitFor(() => visible("videoplay"), "opened");
    eq(NET.yt.length, 0, "no oEmbed when a title is given");
    const v = A("state.videos[0]");
    eq(v.title, "Benim videom"); eq(v.timed, false);
    eq(QA("#videoplay .vline .vt").length, 0, "no time buttons");
    assert(QA("#videoplay .vline").length >= 3, "sentences");
    eq(QA("#videoplay .vtb button").map((b) => b.className).join(","), "vfsbtn,vl-rate,vl-more", "untimed: no line tools");
    const p = await waitFor(() => lastPlayer() && lastPlayer().opts.videoId === "abcdefghijk" && lastPlayer());
    p.time = 5; p.fire(1);
    await wait(400);
    eq(QA("#videoplay .vline.now").length, 0, "no highlight");
    // B5: our full screen works without times too: no caption, no line controls, no Aa; play and ✕ work.
    await waitFor(() => A("state.vp && state.vp.ready"), "player ready");
    const fsb = Q("#videoplay .vfsbtn");
    assert(fsb && !fsb.hidden && fsb.getBoundingClientRect().height >= 44, "full screen button without times");
    fsb.click();
    assert(A("vpFsOn()"), "full screen on");
    const vis = (sel) => { const n = Q("#videoplay " + sel); return !!n && W.getComputedStyle(n).display !== "none" && n.getBoundingClientRect().width > 0; };
    assert(vis(".vc-play") && vis(".vc-rate") && vis(".vfsx"), "play, speed and ✕");
    assert(!vis(".vc-prev") && !vis(".vc-next") && !vis(".vc-rep") && !vis(".vc-tr") && !vis(".vfsaa") && !vis(".vcap"), "nothing that needs times");
    p.log = [];
    Q("#videoplay .vc-play").click();
    assert(p.log.some(([k]) => k === "pause"), "play/pause works");
    Q("#videoplay .vfsx").click();
    assert(!A("vpFsOn()"), "✕ exits");
    noScriptErrors();
  });
  t("video silme iki dokunuşla, veritabanından da", async () => {
    A("showVideos()");
    eq(QA("#vidList li").length, 2);
    const id = Q("#vidList li").dataset.id;
    A("flushSaves()"); await wait(1000);
    const more = Q("#vidList li .vimore"), mr = more.getBoundingClientRect();
    assert(mr.width >= 44 && mr.height >= 44, "⋯ 44 px: " + mr.width + "x" + mr.height);
    eq(Q("#vidList li .del"), null, "no bare Sil button");
    more.click();
    eq(more.getAttribute("aria-expanded"), "true");
    const items = QA(".vpop .vpi");
    eq(items.map((b) => b.textContent).join("|"), "Düzenle|Sil");
    items.forEach((b) => assert(b.getBoundingClientRect().height >= 44, "menu item 44 px"));
    const pr = Q(".vpop").getBoundingClientRect();
    assert(pr.left >= 0 && pr.right <= W.innerWidth && pr.top >= 0 && pr.bottom <= W.innerHeight, "menu on screen");
    Q(".vpop .del").click();
    eq(A("state.videos.length"), 2, "first tap only asks");
    assert(Q(".vpop .del").textContent.includes("Emin misin"));
    Q(".vpop .del").click();
    eq(Q(".vpop"), null, "menu closed");
    eq(A("state.videos.length"), 1);
    eq(QA("#vidList li").length, 1);
    await wait(300);
    const docs = (await A("col()").get()).docs.map((x) => x.data());
    assert(!docs.some((x) => x.id === id), "deleted from the database");
    noScriptErrors();
  });
  // ---- Audit fixes (2026-12) ----
  const oceanId = () => A("state.videos").find((x) => x.videoId === "dQw4w9WgXcQ").id;
  const ocean = () => A("state.videos").find((x) => x.videoId === "dQw4w9WgXcQ");
  const openOcean = async () => {
    A(`openVideo(${JSON.stringify(oceanId())})`);
    await waitFor(() => visible("videoplay") && A("state.doc && state.doc.videoId") === "dQw4w9WgXcQ", "ocean video open");
    return waitFor(() => A("state.vp && state.vp.ready") && lastPlayer() && !lastPlayer().destroyed && lastPlayer().opts.videoId === "dQw4w9WgXcQ" && lastPlayer(), "player ready");
  };
  const sheetFilled = () => Q("#sheet").classList.contains("open") && Q("#front h3") && !Q("#front .wait");
  t("sonuna kadar izlenmiş video baştan açılıyor", async () => {
    const v = ocean();
    v.dur = 600; v.pos = 598;
    let p = await openOcean();
    eq(p.opts.playerVars.start, 0, "starts again at 0");
    eq(v.pos, 0);
    A("stopVideo()");
    v.pos = 590;
    p = await openOcean();
    eq(p.opts.playerVars.start, 590, "10 s before the end: the saved place");
    v.pos = 4;
    noScriptErrors();
  });
  t("oynatıcı hataları: koda göre Türkçe mesaj, YouTube'da aç bağlantısı, gerekince Tekrar dene", async () => {
    let p = await openOcean();
    const cases = [[150, "izin vermiyor", false], [101, "yaş sınırlı", false], [100, "silinmiş ya da gizli", false], [2, "geçersiz", false], [5, "oynatıcısında bir hata", true]];
    for (const [code, txt, retry] of cases) {
      A("state.vp").time = 42;
      p.opts.events.onError({ data: code });
      const m = Q("#videoplay .vpmsg");
      assert(m && m.textContent.includes(txt), code + ": " + (m && m.textContent));
      assert(m.textContent.includes("Transkripti yine de okuyabilirsin"), "transcript note");
      const a = m.querySelector("a.vplink");
      assert(a && a.textContent.includes("YouTube"), "link");
      eq(a.getAttribute("href"), "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s");
      eq(a.target, "_blank");
      eq(!!m.querySelector(".vpretry"), retry, "retry button for " + code);
      eq(QA("#videoplay .vline").length, 5, "transcript stays");
      const n = ytPlayers().length;
      if (retry) Q("#videoplay .vpretry").click(); else A("vpRetry()");
      p = await waitFor(() => ytPlayers().length > n && A("state.vp && state.vp.ready") && lastPlayer(), "new player after " + code);
      assert(!Q("#videoplay .vpmsg"), "message gone");
      eq(p.opts.playerVars.start, 42, "goes on where it was");
      assert(!Q("#videoplay .vfsbtn").hidden, "full screen button back");
    }
    ocean().pos = 4;
    noScriptErrors();
  });
  t("yüklenemeyen oynatıcı: Tekrar dene düğmesi, bağlantı gelince kendiliğinden yeniden", async () => {
    const keep = W.YT;
    try {
      W.YT = undefined;
      A(`openVideo(${JSON.stringify(oceanId())})`);
      await waitFor(() => Q("#videoplay .vpmsg .vpretry"), "retry button");
      W.YT = keep;
      const n = ytPlayers().length;
      W.dispatchEvent(new W.Event("online"));
      await waitFor(() => ytPlayers().length > n && A("state.vp && state.vp.ready"), "player after 'online'");
      assert(!Q("#videoplay .vpmsg"), "message gone");
      W.YT = undefined;
      A("vpRetry()");
      await waitFor(() => Q("#videoplay .vpmsg .vpretry"), "failed again");
      W.YT = keep;
      const n2 = ytPlayers().length;
      Q("#videoplay .vpretry").click();
      await waitFor(() => ytPlayers().length > n2 && A("state.vp && state.vp.ready"), "player after Tekrar dene");
      const n3 = ytPlayers().length;
      W.dispatchEvent(new W.Event("online"));
      await wait(60);
      eq(ytPlayers().length, n3, "a working player is left alone");
    } finally { W.YT = keep; }
    noScriptErrors();
  });
  t("tam ekran dokunma katmanı: tek dokunuş denetimleri gösterip gizliyor, çift dokunuş ±5 sn; altyazı ve düğmeler üstte", async () => {
    const p = await openOcean();
    const fs = fakeFs();
    try {
      Q("#videoplay .vfsbtn").click();
      const box = Q("#videoplay .vplayer"), tap = Q("#videoplay .vtap");
      p.fire(-1);
      assert(tap.classList.contains("off"), "off before the video plays");
      eq(W.getComputedStyle(tap).display, "none", "taps go to YouTube then");
      tick(p, 20); p.fire(1);
      assert(!tap.classList.contains("off"), "on while playing");
      const r = tap.getBoundingClientRect();
      eq(W.document.elementFromPoint(r.left + r.width / 2, r.top + r.height * 0.4), tap, "the layer is over the video");
      const pb = Q("#videoplay .vc-play").getBoundingClientRect();
      eq(W.document.elementFromPoint(pb.left + pb.width / 2, pb.top + pb.height / 2).closest("button"), Q("#videoplay .vc-play"), "controls above the layer");
      const w = Q("#videoplay .vcapline .w"), wr = w.getBoundingClientRect();
      eq(W.document.elementFromPoint(wr.left + wr.width / 2, wr.top + wr.height / 2), w, "caption words above the layer");
      const gr = Q("#videoplay .vgrip").getBoundingClientRect();
      eq(W.document.elementFromPoint(gr.left + gr.width / 2, gr.top + gr.height / 2), Q("#videoplay .vgrip"), "grip above the layer");
      const tapAt = (x) => tap.dispatchEvent(new W.MouseEvent("click", { bubbles: true, cancelable: true, clientX: x, clientY: r.top + r.height * 0.4 }));
      assert(!box.classList.contains("idle"), "controls shown");
      tapAt(r.left + 40);
      await wait(380);
      assert(box.classList.contains("idle"), "one tap hides them");
      eq(W.getComputedStyle(Q("#videoplay .vfsx")).pointerEvents, "none");
      tapAt(r.left + 40);
      await wait(380);
      assert(!box.classList.contains("idle"), "another tap shows them");
      p.log = []; p.time = 20;
      tapAt(r.right - 40); await wait(60); tapAt(r.right - 40);
      assert(p.log.some(([k, x]) => k === "seek" && x === 25), "double tap right: +5 " + JSON.stringify(p.log));
      const h = Q("#videoplay .vseek");
      eq(h.textContent, "+5 sn");
      assert(h.classList.contains("on") && h.classList.contains("r"), "hint on the right");
      await wait(380);
      assert(!box.classList.contains("idle"), "a double tap does not also toggle the controls");
      p.log = []; p.time = 3;
      tapAt(r.left + 40); await wait(60); tapAt(r.left + 40);
      assert(p.log.some(([k, x]) => k === "seek" && x === 0), "double tap left: −5, not below 0 " + JSON.stringify(p.log));
      eq(h.textContent, "−5 sn");
      await wait(380);
      p.fire(3);
      assert(!tap.classList.contains("off"), "buffering (after a seek or double tap) keeps the layer");
      p.fire(2);
      assert(!tap.classList.contains("off"), "on while paused");
      p.fire(0);
      assert(tap.classList.contains("off"), "off at the end (YouTube's replay)");
      p.fire(3);
      assert(tap.classList.contains("off"), "buffering keeps it off");
      p.fire(5);
      assert(tap.classList.contains("off"), "off when cued");
      p.fire(2);
      A("vpExitFs()");
      eq(W.getComputedStyle(tap).display, "none", "no layer outside full screen");
    } finally { fs.restore(); }
    noScriptErrors();
  });
  t("tam ekran dokunma katmanı: kart açıkken tek dokunuş kartı kapatıyor", async () => {
    setKey();
    const p = lastPlayer();
    const fs = fakeFs();
    try {
      Q("#videoplay .vfsbtn").click();
      tick(p, 20); p.fire(1);
      Q("#videoplay .vcapline .w").click();
      await waitFor(sheetFilled, "card");
      p.log = [];
      const tap = Q("#videoplay .vtap"), r = tap.getBoundingClientRect();
      tap.dispatchEvent(new W.MouseEvent("click", { bubbles: true, clientX: r.left + 30, clientY: r.top + 30 }));
      await waitFor(() => !Q("#sheet").classList.contains("open"), "card closed");
      await waitFor(() => p.log.some(([k]) => k === "play"), "and the video goes on");
      A("vpExitFs()");
    } finally { fs.restore(); }
    noScriptErrors();
  });
  t("normal görünüm: kelime kartı kapanınca video devam ediyor (oynuyorduysa)", async () => {
    setKey();
    const p = lastPlayer();
    assert(!A("vpFsOn()"), "normal view");
    const word = () => QA("#videoplay .vtext .w").find((x) => x.textContent === "ocean");
    p.fire(1);
    p.log = [];
    word().click();
    assert(p.log.some(([k]) => k === "pause"), "paused");
    assert(A("state.vp.resume"), "remembers it was playing");
    await waitFor(sheetFilled, "card");
    p.log = [];
    A("closeCard()");
    await waitFor(() => p.log.some(([k]) => k === "play"), "playing again");
    // paused before the tap: stays paused
    p.fire(2);
    word().click();
    await waitFor(() => Q("#sheet").classList.contains("open"), "card again");
    assert(!A("state.vp.resume"), "was paused");
    p.log = [];
    A("closeCard()");
    await wait(40);
    assert(!p.log.some(([k]) => k === "play"), "not started");
    // started by hand while the card is open: closing does not play again
    p.fire(1);
    word().click();
    await waitFor(() => Q("#sheet").classList.contains("open"), "card");
    await wait(550);
    p.fire(1);
    p.log = [];
    A("closeCard()");
    await wait(40);
    assert(!p.log.some(([k]) => k === "play"), "no second play");
    noScriptErrors();
  });
  t("◀: satırın 2 sn'sinden sonra aynı satırın başına, daha önce bir önceki satıra", async () => {
    const p = lastPlayer();
    const fs = fakeFs();
    try {
      Q("#videoplay .vfsbtn").click();
      p.fire(1);
      tick(p, 10);
      assert(capText().startsWith("They discover"), capText());
      p.log = [];
      Q("#videoplay .vc-prev").click();
      assert(p.log.some(([k, x]) => k === "seek" && x === 7), "3 s into the line: its start " + JSON.stringify(p.log));
      tick(p, 8);
      p.log = [];
      Q("#videoplay .vc-prev").click();
      assert(p.log.some(([k, x]) => k === "seek" && x === 4), "1 s into the line: the line before " + JSON.stringify(p.log));
      A("vpExitFs()");
    } finally { fs.restore(); }
    noScriptErrors();
  });
  t("normal görünüm: oynatıcının altında altyazı zamanı −0,5 / +0,5", async () => {
    const p = lastPlayer();
    eq(Q("#videoplay .vhead .vsync"), null, "not in the page any more");
    Q("#videoplay .vl-more").click();
    const row = Q(".vpop .vsync");
    assert(row && W.getComputedStyle(row).display !== "none", "row shown in the Diğer menu");
    const plus = row.querySelector(".vs-plus"), minus = row.querySelector(".vs-minus"), lab = row.querySelector(".vs-lab");
    [plus, minus].forEach((b) => { const r = b.getBoundingClientRect(); assert(r.width >= 44 && r.height >= 44, "44 px: " + r.width + "x" + r.height); });
    assert(row.getBoundingClientRect().right <= W.innerWidth, "fits");
    eq(lab.textContent, "Altyazı 0,0 sn");
    tick(p, 7.5);
    eq(QA("#videoplay .vline").indexOf(Q("#videoplay .vline.now")), 2);
    plus.click(); plus.click();
    eq(lab.textContent, "Altyazı +1,0 sn");
    assert(QA("#videoplay .vs-lab").every((x) => x.textContent === "Altyazı +1,0 sn"), "full screen row too");
    eq(A("state.doc.syncOffset"), 1);
    eq(QA("#videoplay .vline").indexOf(Q("#videoplay .vline.now")), 1, "highlight 1 s later");
    minus.click(); minus.click();
    eq(A("state.doc.syncOffset"), 0);
    eq(QA("#videoplay .vline").indexOf(Q("#videoplay .vline.now")), 2);
    assert(Q(".vpop"), "the menu stays open for more taps");
    A("goBack()");
    await waitFor(() => !Q(".vpop"), "back closes the menu");
    eq(A("curView()"), "videoplay", "still on the video");
    noScriptErrors();
  });
  t("yer kaydı: oynarken en çok 30 sn'de bir; duraklatınca ve uygulama gizlenince hemen", async () => {
    const p = lastPlayer(), vp = A("state.vp"), v = vp.v;
    p.fire(1);
    vp.savedAt = Date.now() - 20000;
    tick(p, 50);
    assert(v.pos !== 50, "not after 20 s");
    vp.savedAt = Date.now() - 31000;
    tick(p, 50);
    eq(v.pos, 50, "after 30 s");
    p.time = 80;
    Object.defineProperty(W.document, "visibilityState", { configurable: true, get: () => "hidden" });
    try { W.document.dispatchEvent(new W.Event("visibilitychange")); } finally { delete W.document.visibilityState; }
    eq(v.pos, 80, "saved when hidden");
    p.time = 90;
    p.fire(2);
    eq(v.pos, 90, "saved on pause");
    v.pos = 4;
    noScriptErrors();
  });
  t("paylaşım metni: bağlantı bulunuyor; transkriptteki bağlantı boş alanı dolduruyor", async () => {
    A("showVideos()");
    Q("#vUrl").value = "";
    Q("#vTr").value = "Bak bu videoya: https://youtu.be/TTTTTTTTTTT?si=x\n0:00\nHello there.";
    Q("#vTr").dispatchEvent(new W.Event("input", { bubbles: true }));
    eq(Q("#vUrl").value, "https://youtu.be/TTTTTTTTTTT?si=x", "filled");
    Q("#vUrl").value = "https://youtu.be/dQw4w9WgXcQ";
    Q("#vTr").dispatchEvent(new W.Event("input", { bubbles: true }));
    eq(Q("#vUrl").value, "https://youtu.be/dQw4w9WgXcQ", "a link already there is kept");
    A("vFormClear()");
    noScriptErrors();
  });
  t("İngilizce olmayan transkript: uyarı, ikinci basışta yine de ekleniyor", async () => {
    A("showVideos()");
    const n = A("state.videos.length");
    Q("#vUrl").value = "Şuna bak https://youtu.be/UUUUUUUUUUU"; Q("#vTitle").value = "Türkçe";
    Q("#vTr").value = "0:00\nBugün okyanus hakkında kısa bir ders yapacağız.\n0:05\nBilim insanları derin denizi özel makinelerle inceliyor.\n0:09\nKaranlıkta yaşayan garip hayvanlar keşfediyorlar.";
    click("#vGo");
    await waitFor(() => Q("#vMsg").className === "err", "warning");
    assert(Q("#vMsg").textContent.includes("İngilizce görünmüyor"), Q("#vMsg").textContent);
    eq(Q("#vGo").textContent, "Yine de ekle");
    eq(A("state.videos.length"), n, "not saved yet");
    click("#vGo");
    await waitFor(() => visible("videoplay") && A("state.doc.title") === "Türkçe", "saved anyway");
    eq(A("state.videos.length"), n + 1);
    eq(A("state.doc.videoId"), "UUUUUUUUUUU", "id from the share text");
    eq(Q("#vGo").textContent, "Videoyu ekle", "button back");
    noScriptErrors();
  });
  t("videodan uzun transkript: başka videoya ait olabilir notu", async () => {
    A("showVideos()");
    Q("#vUrl").value = "https://youtu.be/LLLLLLLLLLL"; Q("#vTitle").value = "Uzun";
    Q("#vTr").value = "0:00\nThe first part of a long talk.\n14:30\nThe last part of the talk is here.";
    click("#vGo");
    await waitFor(() => visible("videoplay") && A("state.doc.title") === "Uzun");
    const note = await waitFor(() => Q("#videoplay .vwarn"), "note (video is 10:00)");
    assert(note.textContent.includes("başka bir videoya ait olabilir") && note.textContent.includes("14:30") && note.textContent.includes("10:00"), note.textContent);
    eq(QA("#videoplay .vline").length, 2, "nothing blocked");
    await openOcean();
    await wait(40);
    eq(Q("#videoplay .vwarn"), null, "no note for a matching transcript");
    noScriptErrors();
  });
  t("Shorts: dik çerçeve; tam ekranda telefon yan çevrilmiyor (normal video çevriliyor)", async () => {
    const o = W.screen.orientation, locks = [];
    o.lock = (x) => { locks.push(x); return W.Promise.resolve(); };
    const fs = fakeFs();
    try {
      const p0 = await openOcean();
      Q("#videoplay .vfsbtn").click();
      eq(locks.join(), "landscape", "ordinary video: sideways");
      A("vpExitFs()");
      locks.length = 0;
      A("showVideos()");
      Q("#vUrl").value = "https://youtube.com/shorts/SSSSSSSSSSS?feature=share"; Q("#vTitle").value = "Kısa";
      Q("#vTr").value = "0:00\nThe sea is big and blue.\n0:03\nMany fish swim in it every day.";
      click("#vGo");
      await waitFor(() => visible("videoplay") && A("state.doc.title") === "Kısa");
      eq(A("state.doc.short"), true, "short flag");
      assert(Q("#videoplay .vplayer").classList.contains("vshort"));
      const fr = Q("#videoplay .vframe").getBoundingClientRect();
      assert(fr.height > fr.width * 1.6, "upright frame " + fr.width + "x" + fr.height);
      assert(fr.height <= W.innerHeight * 0.42, "bounded: " + fr.height + " of " + W.innerHeight);
      await waitFor(() => A("state.vp && state.vp.ready") && lastPlayer().opts.videoId === "SSSSSSSSSSS");
      await wait(450); // the screen's slide-in animation (a transform) is over
      Q("#videoplay .vfsbtn").click();
      assert(A("state.vp.fs.real"), "full screen");
      eq(locks.length, 0, "no landscape lock");
      const f2 = Q("#videoplay .vframe").getBoundingClientRect();
      assert(Math.abs(f2.width - W.innerWidth) < 2 && Math.abs(f2.height - W.innerHeight) < 2, "fills the screen");
      A("vpExitFs()");
    } finally { fs.restore(); delete o.lock; }
    noScriptErrors();
  });
  t("transkriptsiz video: ikinci basışla ekleniyor, oynatıcı ve 'Transkript ekle'; sonra ekleniyor", async () => {
    A("showVideos()");
    Q("#vUrl").value = "https://youtu.be/NNNNNNNNNNN"; Q("#vTitle").value = "Transkriptsiz"; Q("#vTr").value = "";
    click("#vGo");
    await waitFor(() => Q("#vMsg").textContent.includes("Transkript boş"), "asks");
    eq(Q("#vGo").textContent, "Transkriptsiz ekle");
    click("#vGo");
    await waitFor(() => visible("videoplay") && A("state.doc.title") === "Transkriptsiz", "saved");
    const id = A("state.doc.id");
    eq(A("state.doc.chapters.length"), 0);
    await waitFor(() => A("state.vp && state.vp.ready") && lastPlayer().opts.videoId === "NNNNNNNNNNN", "player");
    eq(QA("#videoplay .vline").length, 0);
    assert(Q("#videoplay .vfsbtn"), "full screen without a transcript too");
    const add = QA("#videoplay .vnotr button").find((b) => b.textContent === "Transkript ekle");
    assert(add, "add transcript button");
    add.click();
    await waitFor(() => visible("video") && Q("#vFormHead").textContent === "Videoyu düzenle", "edit form");
    eq(Q("#vTr").value, "");
    assert(QA("#vidList li").find((li) => li.textContent.includes("Transkriptsiz")).textContent.includes("transkript yok"), "listed as without transcript");
    Q("#vTr").value = "0:00\nA small test video.\n0:03\nIt has two sentences.";
    click("#vGo");
    await waitFor(() => visible("videoplay") && QA("#videoplay .vline").length === 2, "transcript added");
    eq(A("state.doc.id"), id, "same video");
    eq(A("state.doc.timed"), true);
    noScriptErrors();
  });
  t("aynı video ikinci kez: var olanı aç ya da transkriptini değiştir (Defter kalır)", async () => {
    A("showVideos()");
    const n = A("state.videos.length"), id = oceanId();
    assert(ocean().taps.length > 0, "the ocean video has taps");
    const NEW_TR = "0:00\nThe deep ocean is dark and cold.\n0:05\nVery few people have ever seen it.";
    const fill = () => { Q("#vUrl").value = "https://www.youtube.com/watch?v=dQw4w9WgXcQ"; Q("#vTitle").value = ""; Q("#vTr").value = NEW_TR; };
    fill();
    click("#vGo");
    await waitFor(() => Q("#vMsg .acts"), "question");
    assert(Q("#vMsg").textContent.includes("zaten listende") && Q("#vMsg").textContent.includes("işaretleri silinir"), Q("#vMsg").textContent);
    let bs = QA("#vMsg .acts button");
    eq(bs.map((b) => b.textContent).join("|"), "Transkriptini değiştir|Var olanı aç");
    bs[1].click();
    await waitFor(() => visible("videoplay") && A("state.doc.id") === id, "opened");
    eq(A("state.videos.length"), n, "no second copy");
    eq(QA("#videoplay .vline").length, 5, "transcript unchanged");
    A("showVideos()");
    fill();
    click("#vGo");
    await waitFor(() => Q("#vMsg .acts"), "question again");
    QA("#vMsg .acts button")[0].click();
    await waitFor(() => visible("videoplay") && A("state.doc.id") === id && QA("#videoplay .vline").length === 2, "replaced");
    eq(A("state.videos.length"), n);
    eq(ocean().taps.length, 0, "marks cleared");
    eq(ocean().raw, NEW_TR);
    assert(A("state.nb.words")["machines"], "Defter keeps its words");
    noScriptErrors();
  });
  t("Düzenle: başlık değişiyor; transkript değişince işaretler onayla siliniyor; Vazgeç", async () => {
    setKey();
    const id = oceanId(), n = A("state.videos.length");
    await openOcean();
    const eb = () => Q('#abActs button[aria-label="Videoyu düzenle"]');
    assert(eb(), "edit button in the app bar");
    eb().click();
    await waitFor(() => visible("video") && Q("#vFormHead").textContent === "Videoyu düzenle", "edit form");
    eq(Q("#vGo").textContent, "Kaydet");
    assert(!Q("#vCancel").hidden, "Vazgeç shown");
    eq(Q("#vUrl").value, "https://youtu.be/dQw4w9WgXcQ");
    eq(Q("#vTitle").value, ocean().title);
    eq(Q("#vTr").value, ocean().raw);
    Q("#vTitle").value = "Okyanus";
    click("#vGo");
    await waitFor(() => visible("videoplay") && Q("#abTitle").textContent === "Okyanus", "renamed");
    eq(A("state.videos.length"), n, "no new video");
    eq(A("state.doc.id"), id);
    QA("#videoplay .vtext .w")[2].click();
    await waitFor(sheetFilled, "card");
    A("closeCard()");
    assert(ocean().taps.length > 0, "a tap");
    const taps = ocean().taps.length;
    // the same transcript again: marks stay
    eb().click();
    await waitFor(() => visible("video") && Q("#vFormHead").textContent === "Videoyu düzenle");
    click("#vGo");
    await waitFor(() => visible("videoplay"), "saved unchanged");
    eq(ocean().taps.length, taps, "marks kept when the transcript did not change");
    eb().click();
    await waitFor(() => visible("video") && Q("#vFormHead").textContent === "Videoyu düzenle");
    const EDIT_TR = "0:00\nThe deep ocean is very dark.\n0:04\nIt is also very cold.\n0:08\nFew people go there.";
    Q("#vTr").value = EDIT_TR;
    click("#vGo");
    await waitFor(() => Q("#vGo").textContent === "Yine de kaydet", "asks first");
    assert(Q("#vMsg").textContent.includes("işaretleri silinecek"), Q("#vMsg").textContent);
    eq(ocean().chapters[0].sentences.length, 2, "not changed yet");
    click("#vGo");
    await waitFor(() => visible("videoplay") && QA("#videoplay .vline").length === 3, "new transcript");
    eq(ocean().taps.length, 0, "marks cleared");
    eq(ocean().raw, EDIT_TR);
    eq(ocean().title, "Okyanus");
    eb().click();
    await waitFor(() => visible("video") && Q("#vFormHead").textContent === "Videoyu düzenle");
    Q("#vTitle").value = "Başka";
    click("#vCancel");
    eq(Q("#vFormHead").textContent, "Yeni video");
    eq(Q("#vTitle").value, "", "form cleared");
    assert(Q("#vCancel").hidden);
    eq(ocean().title, "Okyanus", "nothing saved");
    A("flushSaves()"); await wait(1200);
    await loadApp({ fresh: false });
    eq(ocean().title, "Okyanus", "saved after reload");
    eq(ocean().chapters[0].sentences.length, 3);
    noScriptErrors();
  });
  t("temizlik: video testleri", async () => {
    frame.remove(); frame = null;
    await deleteTestDb();
    localStorage.removeItem("dal-api-key-test");
  });
});

suite("Akış: video kolaylıkları", (t) => {
  const ytPlayers2 = () => NET.YT.players;
  const lastP = () => ytPlayers2()[ytPlayers2().length - 1];
  const tick = (p, x) => { p.time = x; A("vpTick(state.vp)"); };
  const capText = () => Q("#videoplay .vcapline").textContent;
  const trText = () => Q("#videoplay .vcaptr").textContent;
  const nowIdx = () => QA("#videoplay .vline").indexOf(Q("#videoplay .vline.now"));
  const pauses = (p) => p.log.filter(([k]) => k === "pause").length;
  const fakeFs = () => {
    const proto = W.Element.prototype, doc = W.document;
    const keep = { req: proto.requestFullscreen };
    const f = { el: null };
    Object.defineProperty(doc, "fullscreenElement", { configurable: true, get: () => f.el });
    proto.requestFullscreen = function () { f.el = this; doc.dispatchEvent(new W.Event("fullscreenchange")); return W.Promise.resolve(); };
    doc.exitFullscreen = function () { f.el = null; doc.dispatchEvent(new W.Event("fullscreenchange")); return W.Promise.resolve(); };
    f.restore = () => { proto.requestFullscreen = keep.req; delete doc.exitFullscreen; delete doc.fullscreenElement; };
    return f;
  };
  const setVis = (v) => {
    Object.defineProperty(W.document, "visibilityState", { configurable: true, get: () => v });
    try { W.document.dispatchEvent(new W.Event("visibilitychange")); } finally { delete W.document.visibilityState; }
  };
  const clip = (impl) => Object.defineProperty(W.navigator, "clipboard", { configurable: true, value: impl });
  const unclip = () => { delete W.navigator.clipboard; };
  const SHARE = "Watch this https://youtu.be/dQw4w9WgXcQ?si=abc";
  const oceanVid = () => A("state.videos").find((x) => x.videoId === "dQw4w9WgXcQ");
  const openOcean = async () => {
    A(`openVideo(${JSON.stringify(oceanVid().id)})`);
    await waitFor(() => visible("videoplay") && A("state.doc && state.doc.videoId") === "dQw4w9WgXcQ", "ocean video open");
    return waitFor(() => A("state.vp && state.vp.ready") && lastP() && !lastP().destroyed && lastP().opts.videoId === "dQw4w9WgXcQ" && lastP(), "player ready");
  };

  t("paylaşım: ?share ile ekleme formu bağlantı ve başlıkla açılıyor, adres temizleniyor, geri Oku'ya", async () => {
    await loadApp({ query: "share&title=" + encodeURIComponent("Ocean Talk") + "&text=" + encodeURIComponent(SHARE) });
    await waitFor(() => visible("video") && Q("#vUrl").value, "add form filled");
    eq(Q("#vUrl").value, "https://youtu.be/dQw4w9WgXcQ?si=abc");
    eq(Q("#vTitle").value, "Ocean Talk");
    assert(Q("#vMsg").textContent.includes("Paylaşılan video bağlantısı"), Q("#vMsg").textContent);
    const q = W.location.search;
    assert(q.includes("test") && !/share|text=|title=/.test(q), "address cleaned: " + q);
    A("goBack()");
    await waitFor(() => A("curView()") === "home", "back to Oku");
    assert(!/share/.test(W.location.search), "still clean");
    noScriptErrors();
  });
  t("paylaşım: YouTube bağlantısı olmayan metin Türkçe notla formu açıyor", async () => {
    await loadApp({ fresh: false, query: "share&text=" + encodeURIComponent("Bak: https://example.com/yazi") });
    await waitFor(() => visible("video") && Q("#vMsg").className === "err", "note");
    assert(Q("#vMsg").textContent.includes("YouTube bağlantısı bulunamadı"), Q("#vMsg").textContent);
    eq(Q("#vUrl").value, "");
    noScriptErrors();
  });
  t("panodan yapıştır: bağlantı ve transkript; izin yoksa ve desteklenmiyorsa Türkçe not", async () => {
    try {
      clip({ readText: () => W.Promise.resolve("Look https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3s nice") });
      Q("#vUrlPaste").click();
      await waitFor(() => Q("#vUrl").value, "link pasted");
      eq(Q("#vUrl").value, "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3s");
      const r = Q("#vUrlPaste").getBoundingClientRect(), r2 = Q("#vTrPaste").getBoundingClientRect();
      assert(r.height >= 44 && r2.height >= 44, "44 px");
      assert(r.right <= W.innerWidth, "paste button fits");
      clip({ readText: () => W.Promise.resolve(VIDEO_TR) });
      Q("#vTrPaste").click();
      await waitFor(() => Q("#vTr").value === VIDEO_TR, "transcript pasted");
      assert(Q("#vMsg").textContent.includes("5 cümle") && Q("#vMsg").textContent.includes("zamanlı"), Q("#vMsg").textContent);
      clip({ readText: () => W.Promise.reject(new W.DOMException("denied", "NotAllowedError")) });
      Q("#vTrPaste").click();
      await waitFor(() => Q("#vMsg").textContent.includes("izni verilmedi"), "denied note");
      eq(Q("#vMsg").className, "err");
      eq(Q("#vTr").value, VIDEO_TR, "box kept");
      clip(undefined);
      Q("#vUrlPaste").click();
      await waitFor(() => Q("#vMsg").textContent.includes("izin vermiyor"), "unsupported note");
      clip({ readText: () => W.Promise.resolve("no link here") });
      Q("#vUrlPaste").click();
      await waitFor(() => Q("#vMsg").textContent.includes("YouTube bağlantısı yok"), "no link note");
    } finally { unclip(); }
    Q("#vTitle").value = "";
    click("#vGo");
    await waitFor(() => visible("videoplay"), "video added");
    await waitFor(() => A("state.vp && state.vp.ready"), "player");
    noScriptErrors();
  });
  t("altyazı yeri: Üst/Alt ve sürükleme gerçek kenarlara varıyor (denetimler gizliyken); denetimler görünürken çakışma yok; 70–180 % yazı ve önceki satırla", async () => {
    setKey();
    const p = await waitFor(() => A("state.vp && state.vp.ready") && lastPlayer(), "player ready");
    const fs = fakeFs();
    const saved = JSON.stringify(A("state.settings.cap"));
    try {
      if (!A("vpFsOn()")) Q("#videoplay .vfsbtn").click();
      tick(p, 7.5);
      const fsBox = Q("#videoplay .vplayer"), cap = Q("#videoplay .vcap"), line = Q("#videoplay .vcapline");
      const key = A("isLand()") ? "yl" : "yp";
      const pe = (type, target, x, y) => target.dispatchEvent(new W.PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 9, clientX: x, clientY: y, button: 0, isPrimary: true, pointerType: "touch" }));
      const setY = (v, size, prev) => { const c = A("capPrefs()"); c[key] = v; c.size = size; c.prev = prev; A("applyCap()"); };
      const edges = () => { const b = fsBox.getBoundingClientRect(), r = cap.getBoundingClientRect(), l = line.getBoundingClientRect(); return { top: Math.min(r.top, l.top) - b.top, bottom: b.bottom - Math.max(r.bottom, l.bottom), b }; };
      for (const [size, prev] of [[1, false], [0.7, true], [1.8, false], [1.8, true]]) {
        fsBox.classList.add("idle");
        setY(1, size, prev);
        let e = edges();
        assert(e.bottom >= -1 && e.bottom <= 16, "Alt: caption bottom is " + e.bottom + " px from the video edge (size " + size + ")");
        setY(0, size, prev);
        e = edges();
        assert(e.top >= -1 && e.top <= 16, "Üst: caption top is " + e.top + " px from the video edge (size " + size + ")");
        // controls visible: no overlap with the control row nor the top buttons
        fsBox.classList.remove("idle");
        const ctl = Q("#videoplay .vctl").getBoundingClientRect(), top = Q("#videoplay .vfsx").getBoundingClientRect(), lr = line.getBoundingClientRect();
        assert(lr.top >= top.bottom - 1, "controls visible, top: " + lr.top + " vs " + top.bottom);
        setY(1, size, prev);
        assert(line.getBoundingClientRect().bottom <= ctl.top + 1, "controls visible, bottom: " + line.getBoundingClientRect().bottom + " vs " + ctl.top);
      }
      // Drag to the far ends with the grip: stored 0 / 1, and the real edges are reached.
      setY(0.5, 1, false);
      fsBox.classList.add("idle");
      const g = Q("#videoplay .vgrip"), gr = g.getBoundingClientRect(), x0 = gr.left + gr.width / 2, y0 = gr.top + gr.height / 2;
      pe("pointerdown", g, x0, y0); pe("pointermove", g, x0, y0 + 5000); pe("pointerup", g, x0, y0 + 5000);
      eq(A("state.settings.cap")[key], 1);
      fsBox.classList.add("idle");
      const e1 = edges();
      assert(e1.bottom >= -1 && e1.bottom <= 16, "drag to the bottom: " + e1.bottom);
      const g2 = Q("#videoplay .vgrip").getBoundingClientRect(), x1 = g2.left + g2.width / 2, y1 = g2.top + g2.height / 2;
      pe("pointerdown", g, x1, y1); pe("pointermove", g, x1, y1 - 5000); pe("pointerup", g, x1, y1 - 5000);
      eq(A("state.settings.cap")[key], 0);
      fsBox.classList.add("idle");
      const e2 = edges();
      assert(e2.top >= -1 && e2.top <= 16, "drag to the top: " + e2.top);
      console.log("caption edges " + (A("isLand()") ? "landscape" : "portrait") + " bottom " + e1.bottom.toFixed(1) + " top " + e2.top.toFixed(1));
      A("vpExitFs()");
    } finally { fs.restore(); A("Object.assign(capPrefs(), " + saved + ")"); A("saveSettings()"); }
    noScriptErrors();
  });
  t("hız: çip 1 → menü; 1,25 ve 0,5 seçiliyor; oynatıcıya iletiliyor, saklanıyor, açılışta uygulanıyor", async () => {
    let p = lastP();
    const chip = () => Q("#videoplay .vl-rate");
    eq(chip().getAttribute("aria-label"), "Hız 1×");
    eq(chip().querySelector(".ic").textContent, "1×", "the speed shows as the icon");
    assert(chip().getBoundingClientRect().height >= 44, "44 px");
    eq(p.log.filter(([k]) => k === "rate").length, 0, "normal speed: not asked");
    p.log = [];
    const bar = Q("#videoplay .vl-rates"), pick = (t) => QA("#videoplay .vl-rates .chip").find((c) => c.textContent === t);
    assert(bar.hidden, "menu closed at first");
    chip().click();
    assert(!bar.hidden, "menu open");
    eq(chip().getAttribute("aria-expanded"), "true");
    eq(QA("#videoplay .vl-rates .chip").map((c) => c.textContent).join("|"), "0,5×|0,75×|1×|1,25×|1,5×|1,75×|2×");
    QA("#videoplay .vl-rates .chip").forEach((c) => assert(c.getBoundingClientRect().height >= 44, "chip 44 px"));
    pick("2×").click();
    assert(p.log.some(([k, r]) => k === "rate" && r === 2), "2× " + JSON.stringify(p.log));
    eq(p.rate, 2);
    eq(chip().getAttribute("aria-label"), "Hız 2×");
    eq(A("state.settings.vrate"), 2);
    eq(pick("2×").getAttribute("aria-pressed"), "true", "menu redrawn");
    pick("1,25×").click();
    eq(A("state.settings.vrate"), 1.25);
    pick("0,5×").click();
    eq(A("state.settings.vrate"), 0.5);
    chip().click();
    assert(bar.hidden, "menu closed again");
    eq(p.rate, 0.5);
    A("flushSaves && flushSaves()"); A("writeSettings()"); await wait(800);
    await loadApp({ fresh: false });
    eq(A("state.settings.vrate"), 0.5, "kept after reload");
    p = await openOcean();
    await waitFor(() => p.log.some(([k, r]) => k === "rate" && r === 0.5), "applied when ready");
    eq(Q("#videoplay .vl-rate").getAttribute("aria-label"), "Hız 0,5×");
    noScriptErrors();
  });
  t("tam ekran: denetim satırı sığıyor (hız menüsü, ↻, ◀ ▶, TR); menüden hız ve satır sonunda dur; geri menüyü kapatıyor", async () => {
    const p = lastP(), fs = fakeFs();
    try {
      await wait(450);
      Q("#videoplay .vfsbtn").click();
      assert(A("vpFsOn()"), "full screen");
      p.fire(1);
      tick(p, 5);
      const bs = QA("#videoplay .vctl button");
      eq(bs.map((b) => b.className.split(" ")[0]).join(","), "vc-rate,vc-rep,vc-prev,vc-play,vc-next,vc-tr");
      bs.forEach((b) => { const r = b.getBoundingClientRect(); assert(r.width >= 44 && r.height >= 44 && r.left >= 0 && r.right <= W.innerWidth, b.className + " " + JSON.stringify([r.left, r.right, r.width, r.height])); });
      const row = Q("#videoplay .vctl").getBoundingClientRect(), cap = Q("#videoplay .vcap").getBoundingClientRect();
      assert(cap.bottom <= row.top + 1, "caption above the controls " + cap.bottom + " / " + row.top);
      for (const sel of [".vfsaa", ".vfsx"]) { const o = Q("#videoplay " + sel).getBoundingClientRect(); assert(o.bottom <= row.top || o.top >= row.bottom, sel + " clear of the row"); }
      eq(Q("#videoplay .vc-rate").textContent, "0,5×");
      Q("#videoplay .vc-rate").click();
      assert(A("vpMoreOn()"), "menu open");
      eq(Q("#videoplay .vc-rate").getAttribute("aria-expanded"), "true");
      const chips = QA("#videoplay .vmore .chip");
      eq(chips.map((c) => c.textContent).join("|"), "0,5×|0,75×|1×|1,25×|1,5×|1,75×|2×|Satır sonunda dur");
      chips.forEach((c) => assert(c.getBoundingClientRect().height >= 44, "chip 44 px"));
      const m = Q("#videoplay .vmore").getBoundingClientRect();
      assert(m.left >= 0 && m.right <= W.innerWidth && m.bottom <= row.top + 1, "menu inside, above the row");
      p.log = [];
      chips[2].click();
      assert(p.log.some(([k, r]) => k === "rate" && r === 1), "1×");
      chips[6].click();
      eq(p.rate, 2, "2× from the full screen menu");
      eq(Q("#videoplay .vc-rate").textContent, "2×");
      chips[2].click();
      eq(Q("#videoplay .vc-rate").textContent, "1×");
      eq(Q('#videoplay .vmore .chip[aria-pressed="true"]').textContent, "1×", "menu redrawn");
      A("goBack()");
      await waitFor(() => !A("vpMoreOn()"), "back closes the menu");
      assert(A("vpFsOn()"), "still full screen");
      A("vpExitFs()");
    } finally { fs.restore(); }
    eq(A("state.settings.vrate"), 1);
    noScriptErrors();
  });
  t("↻ satırı tekrarla: o anki satırın başına gidip oynatıyor (normal görünüm ve tam ekran)", async () => {
    const p = lastP();
    p.fire(2);
    tick(p, 5.5);
    eq(nowIdx(), 1);
    p.log = [];
    Q("#videoplay .vl-rep").click();
    assert(p.log.some(([k, x]) => k === "seek" && x === 4) && p.log.some(([k]) => k === "play"), "seek 4 + play " + JSON.stringify(p.log));
    const fs = fakeFs();
    try {
      Q("#videoplay .vfsbtn").click();
      tick(p, 9);
      assert(capText().startsWith("They discover"), capText());
      p.log = [];
      Q("#videoplay .vc-rep").click();
      assert(p.log.some(([k, x]) => k === "seek" && x === 7), "line start 7 " + JSON.stringify(p.log));
      A("vpExitFs()");
    } finally { fs.restore(); }
    noScriptErrors();
  });
  t("satır sonunda dur: satır bitince bir kez duruyor, ▶ ile sonraki satırın sonuna kadar gidiyor; ↻ yine duruyor", async () => {
    const p = lastP();
    const chip = Q("#videoplay .vl-stop");
    eq(chip.getAttribute("aria-pressed"), "false");
    chip.click();
    eq(chip.getAttribute("aria-pressed"), "true");
    eq(A("state.settings.vstop"), true);
    QA("#videoplay .vline .vt")[1].click(); // seek 4 and play
    p.log = [];
    tick(p, 5);
    tick(p, 6.5);
    eq(pauses(p), 0, "not yet");
    tick(p, 6.85);
    eq(pauses(p), 1, "paused at the line end");
    tick(p, 6.9);
    eq(pauses(p), 1, "only once");
    p.playVideo();
    tick(p, 7.3);
    tick(p, 9);
    eq(pauses(p), 1, "goes on into the next line");
    tick(p, 14.9);
    eq(pauses(p), 2, "stops at the next line's end");
    p.playVideo();
    tick(p, 15.5);
    eq(pauses(p), 2);
    // back within the line by ↻: stops at its end again
    Q("#videoplay .vl-rep").click();
    tick(p, 16);
    tick(p, 20.9);
    eq(pauses(p), 3, "repeated line stops again");
    // a jump far ahead (YouTube's own bar) does not stop
    p.playVideo();
    tick(p, 40);
    eq(pauses(p), 3, "no stop after a big jump");
    chip.click();
    eq(A("state.settings.vstop"), false);
    eq(chip.getAttribute("aria-pressed"), "false");
    noScriptErrors();
  });
  t("satır sonunda dur: durunca biten satır görünür kalıyor (sonrakine geçmiyor), ↻ o satırı tekrarlıyor", async () => {
    const p = lastP();
    A("vpStopToggle()");
    eq(A("state.settings.vstop"), true);
    QA("#videoplay .vline .vt")[1].click(); // seek 4 and play
    tick(p, 5);
    p.log = [];
    tick(p, 6.9); // with the look-ahead this is already past the next line's start (7)
    eq(pauses(p), 1, "paused at the line end");
    eq(nowIdx(), 1, "the stopped line stays highlighted");
    eq(A("state.vCaps[state.vp.cap].t"), 4, "caption stays on the stopped line");
    p.log = [];
    Q("#videoplay .vl-rep").click();
    assert(p.log.some(([k, x]) => k === "seek" && x === 4), "↻ repeats the stopped line " + JSON.stringify(p.log));
    tick(p, 6.9);
    eq(pauses(p), 1, "stops again at its end");
    p.playVideo();
    tick(p, 7.4);
    eq(nowIdx(), 2, "plays on into the next line");
    A("vpStopToggle()");
    eq(A("state.settings.vstop"), false);
    noScriptErrors();
  });
  t("oynatıcı hatası: ekran açık tutma bırakılıyor, Tekrar dene yeniden istiyor", async () => {
    const calls = [], locks = [];
    Object.defineProperty(W.navigator, "wakeLock", { configurable: true, value: { request: (type) => { calls.push(type); const l = { release() { this.released = true; return W.Promise.resolve(); }, addEventListener() {} }; locks.push(l); return W.Promise.resolve(l); } } });
    try {
      A("stopVideo()");
      await openOcean();
      await waitFor(() => calls.length === 1 && A("vWake.lock"), "held while the video is open");
      A("vpNote('Bu video burada oynatılamadı.', { retry: true })");
      assert(locks[0].released, "released when the player failed");
      eq(A("vWake.want"), false);
      Q("#videoplay .vpretry").click();
      await waitFor(() => calls.length === 2, "asked again on retry");
      await waitFor(() => A("state.vp && state.vp.ready"), "player again");
    } finally { delete W.navigator.wakeLock; }
    noScriptErrors();
  });
  t("ekran açık kalıyor: video açılınca wake lock, gizlenince bırakılıyor, dönünce yeniden; çıkınca bırakılıyor", async () => {
    const calls = [], locks = [];
    Object.defineProperty(W.navigator, "wakeLock", { configurable: true, value: { request: (type) => { calls.push(type); const l = { released: false, release() { this.released = true; return W.Promise.resolve(); }, addEventListener() {} }; locks.push(l); return W.Promise.resolve(l); } } });
    try {
      A("stopVideo()");
      await openOcean();
      await waitFor(() => calls.length === 1, "requested");
      eq(calls[0], "screen");
      setVis("hidden");
      assert(locks[0].released, "released when hidden");
      setVis("visible");
      await waitFor(() => calls.length === 2, "asked again when visible");
      A("goBack()");
      await waitFor(() => A("curView()") !== "videoplay", "left the video");
      assert(locks[1].released, "released on leaving");
      setVis("visible");
      await wait(50);
      eq(calls.length, 2, "not asked outside the video");
    } finally { delete W.navigator.wakeLock; }
    // without the API nothing breaks
    await openOcean();
    noScriptErrors();
  });
  t("yan çevirince (oynarken) birkaç saniye 'Tam ekran' düğmesi; bir kez", async () => {
    const p = lastP(), fs = fakeFs();
    try {
      p.fire(1);
      frame.style.width = "812px"; frame.style.height = "375px";
      const b = await waitFor(() => { const x = Q("#vrot"); return x && !x.hidden && x; }, "full screen offer");
      assert(b.textContent.includes("Tam ekran"));
      const r = b.getBoundingClientRect();
      assert(r.height >= 44 && r.left >= 0 && r.right <= W.innerWidth && r.bottom <= W.innerHeight, "inside, 44 px");
      b.click();
      assert(A("vpFsOn()"), "full screen after the tap");
      assert(Q("#vrot").hidden, "offer gone");
      A("vpExitFs()");
      frame.style.width = "390px"; frame.style.height = "760px";
      await wait(150);
      frame.style.width = "812px"; frame.style.height = "375px";
      await wait(250);
      assert(Q("#vrot").hidden, "not again for the same opening");
    } finally { fs.restore(); frame.style.width = "390px"; frame.style.height = "760px"; }
    await wait(150);
    // paused: no offer
    const p2 = await openOcean();
    p2.fire(2);
    frame.style.width = "812px"; frame.style.height = "375px";
    await wait(250);
    assert(!Q("#vrot") || Q("#vrot").hidden, "no offer while paused");
    frame.style.width = "390px"; frame.style.height = "760px";
    await wait(150);
    noScriptErrors();
  });
  t("liste: 8'den çok videoda arama; ilerleme çubuğu; son açılan üstte. Oku'da 'Videoya devam et' kaldığı yerden açıyor", async () => {
    A("stopVideo()");
    const v = oceanVid();
    v.pos = 30; v.dur = 600;
    A("showVideos()");
    assert(Q("#vidSearch").hidden, "no search with few videos");
    const old = Date.now() - 86400000;
    for (let i = 0; i < 8; i++) A(`state.videos.push({ kind: "video", id: "vx${i}", videoId: "XXXXXXXXXX${i}", title: "Extra video ${i}", chapters: [], timed: false, createdAt: ${old + i}, pos: 0, dur: 0 })`);
    A("renderVideos()");
    assert(!Q("#vidSearch").hidden, "search shown");
    eq(Q("#vidList li").dataset.id, v.id, "last opened first");
    const fill = Q(`#vidList li[data-id="${v.id}"] .vbar i`);
    assert(fill, "progress bar");
    near(parseFloat(fill.style.width), 5, 0.01, "30 s of 10 min");
    Q("#vidSearch").value = "EXTRA video 3";
    Q("#vidSearch").dispatchEvent(new W.Event("input", { bubbles: true }));
    eq(QA("#vidList li").length, 1);
    assert(Q("#vidList li").textContent.includes("Extra video 3"));
    Q("#vidSearch").value = "zzz";
    Q("#vidSearch").dispatchEvent(new W.Event("input", { bubbles: true }));
    eq(QA("#vidList li").length, 0);
    assert(!Q("#vidNone").hidden, "nothing found note");
    Q("#vidSearch").value = "";
    Q("#vidSearch").dispatchEvent(new W.Event("input", { bubbles: true }));
    eq(QA("#vidList li").length, A("state.videos.length"));
    // home card
    A('show("home")');
    const card = await waitFor(() => Q("#resumeBox .resume.vres"), "video card");
    assert(card.textContent.includes("Videoya devam et") && card.textContent.includes(v.title) && card.textContent.includes("0:30 / 10:00"), card.textContent);
    assert(card.getBoundingClientRect().height >= 44);
    card.click();
    await waitFor(() => visible("videoplay") && A("state.doc && state.doc.id") === v.id, "opened");
    const p = await waitFor(() => lastP() && lastP().opts.videoId === "dQw4w9WgXcQ" && !lastP().destroyed && lastP(), "player");
    eq(p.opts.playerVars.start, 30, "at its place");
    A("stopVideo()");
    v.pos = 595;
    A('show("home")');
    eq(Q("#resumeBox .resume.vres"), null, "near the end: no card");
    v.pos = 5;
    A("renderResume()");
    eq(Q("#resumeBox .resume.vres"), null, "barely started: no card");
    A("state.videos = state.videos.filter((x) => !/^vx/.test(x.id))");
    v.pos = 0;
    noScriptErrors();
  });
  t("TR: tam ekranda o anki satırın Türkçesi; cümle başına bir istek, saklanıyor; satır değişince gidiyor; normal görünümde satırın altında", async () => {
    setKey();
    const p = await openOcean(), fs = fakeFs();
    NET.calls = [];
    try {
      Q("#videoplay .vfsbtn").click();
      p.fire(2);
      tick(p, 5);
      assert(capText().startsWith("Scientists"), capText());
      Q("#videoplay .vc-tr").click();
      eq(trText(), "Çeviri geliyor…");
      Q("#videoplay .vc-tr").click(); // hide
      Q("#videoplay .vc-tr").click(); // show again while the first call runs
      await waitFor(() => trText() === "Bu, cümlenin Türkçe çevirisidir.", "translation shown");
      eq(callsOf("translate").length, 1, "one call");
      assert(callsOf("translate")[0].prompt.includes("Scientists study the deep sea with special machines."), "the sentence sent");
      eq(A("state.doc.sentTr[1]"), "Bu, cümlenin Türkçe çevirisidir.", "kept in the video");
      assert(Q("#videoplay .vc-tr").classList.contains("on"));
      tick(p, 8);
      eq(trText(), "", "next line: gone");
      tick(p, 5);
      Q("#videoplay .vc-tr").click();
      eq(trText(), "Bu, cümlenin Türkçe çevirisidir.", "cached: at once");
      eq(callsOf("translate").length, 1, "no new call");
      A("vpExitFs()");
    } finally { fs.restore(); }
    tick(p, 5);
    Q("#videoplay .vl-tr").click();
    const line = QA("#videoplay .vline")[1];
    const tr = line.nextElementSibling;
    assert(tr && tr.classList.contains("vtrl"), "under the line");
    eq(tr.textContent, "Bu, cümlenin Türkçe çevirisidir.");
    eq(callsOf("translate").length, 1);
    Q("#videoplay .vl-tr").click();
    assert(!line.nextElementSibling || !line.nextElementSibling.classList.contains("vtrl"), "second tap hides it");
    tick(p, 16);
    Q("#videoplay .vl-tr").click();
    await waitFor(() => { const x = QA("#videoplay .vline")[3].nextElementSibling; return x && x.textContent === "Bu, cümlenin Türkçe çevirisidir."; }, "another sentence");
    eq(callsOf("translate").length, 2);
    // the sentence card shares the answer (no new call)
    A("openSentence(3)");
    await waitFor(() => Q("#sentTrBox") && Q("#sentTrBox").textContent === "Bu, cümlenin Türkçe çevirisidir.");
    eq(callsOf("translate").length, 2, "card uses the saved translation");
    A("closeCard()");
    // without a key
    W.localStorage.removeItem("dal-api-key-test"); A("setupKeyBox()");
    tick(p, 22);
    Q("#videoplay .vl-tr").click();
    await waitFor(() => Q("#toast") && Q("#toast").textContent.includes("API anahtarını"), "key note");
    eq(callsOf("translate").length, 2);
    setKey();
    noScriptErrors();
  });
  t("temizlik: video kolaylıkları", async () => {
    frame.remove(); frame = null;
    await deleteTestDb();
    localStorage.removeItem("dal-api-key-test");
  });
});

suite("Akış: video düzeni (2026-12 telefon incelemesi)", (t) => {
  const lastP = () => NET.YT.players[NET.YT.players.length - 1];
  const size = async (w, h) => { frame.style.width = w + "px"; frame.style.height = h + "px"; await wait(120); };
  const rect = (sel) => { const n = Q(sel); return n ? n.getBoundingClientRect() : null; };
  const shown = (sel) => { const n = Q(sel); return !!n && W.getComputedStyle(n).display !== "none" && n.getBoundingClientRect().width > 0; };
  const ready = () => waitFor(() => A("state.vp && state.vp.ready") && lastP() && !lastP().destroyed && lastP(), "player ready");
  t("ekleme formu: etiketli sıra (bağlantı, başlık, transkript), 'Panodan yapıştır' transkriptin yanında; hata mesajı görünür alanda, alana odak", async () => {
    await loadApp();
    await size(375, 812);
    // a few saved videos push the form down the page
    for (let i = 0; i < 5; i++) A("state.videos").push({ kind: "video", id: "vx" + i, videoId: "XXXXXXXXXX" + i, title: "Saved video " + i, chapters: [], timed: false, createdAt: i + 1, pos: 0, dur: 0 });
    click('#tabs button[data-v="video"]');
    await waitFor(() => visible("video"));
    ["vUrl", "vTitle", "vTr"].forEach((id) => assert(Q(`#vidNew label[for="${id}"]`), "label for " + id));
    const order = ["#vUrl", "#vTitle", "#vTrPaste", "#vTr", "#vGo"].map((s) => rect(s).top);
    assert(order.every((y, i) => !i || y >= order[i - 1] - 1), "order link, title, transcript, add: " + order.join(","));
    const u = rect("#vUrl"), up = rect("#vUrlPaste");
    assert(Math.abs(u.height - up.height) <= 1, "link field and its paste button the same height: " + u.height + " / " + up.height);
    const tp = rect("#vTrPaste"), fb = Q("#vFile").parentNode;
    assert(fb.classList.contains("filebtn") && Math.abs(fb.getBoundingClientRect().top - tp.top) < 2, "file picker in the app's button style, next to the paste button");
    assert(tp.bottom <= rect("#vTr").top + 1, "above the transcript box, not next to the add button");
    W.scrollTo(0, 0);
    Q("#vUrl").value = "not a link"; Q("#vTr").value = "";
    click("#vGo");
    await waitFor(() => Q("#vMsg").className === "err", "message");
    await wait(80);
    const m = rect("#vMsg"), tabs = rect("#tabs"), ab = rect("#appbar");
    assert(m.top >= ab.bottom - 1 && m.bottom <= tabs.top + 1, "message visible between the app bar and the tab bar: " + [m.top, m.bottom, ab.bottom, tabs.top].join(","));
    eq(W.document.activeElement, Q("#vUrl"), "the link field to fix has the focus");
    Q("#vUrl").value = "https://youtu.be/dQw4w9WgXcQ";
    click("#vGo");
    await waitFor(() => Q("#vMsg").textContent.includes("Transkript boş"), "asks about the transcript");
    eq(W.document.activeElement, Q("#vTr"), "transcript box focused");
    noScriptErrors();
  });
  t("liste: küçük resim (testte ağa gitmeden), ⋯ menüsünden Düzenle formu açıyor", async () => {
    A("vFormClear()");
    A("renderVideos()");
    const li = Q('#vidList li[data-id="vx0"]');
    const th = li.querySelector(".vthumb"), tr = th.getBoundingClientRect();
    assert(Math.abs(tr.width / tr.height - 16 / 9) < 0.08, "16:9 thumbnail " + tr.width + "x" + tr.height);
    const img = th.querySelector("img");
    eq(img.dataset.src, "https://i.ytimg.com/vi/XXXXXXXXXX0/mqdefault.jpg");
    eq(img.getAttribute("src"), null, "no real request in tests");
    eq(img.loading, "lazy"); assert(img.alt, "alt text");
    assert(parseFloat(W.getComputedStyle(th).borderTopLeftRadius) > 0, "rounded");
    li.querySelector(".vimore").click();
    QA(".vpop .vpi").find((b) => b.textContent === "Düzenle").click();
    await waitFor(() => Q("#vFormHead").textContent === "Videoyu düzenle", "edit form");
    eq(Q("#vTitle").value, "Saved video 0");
    A("vFormClear()");
    A("state.videos").filter((v) => v.id.startsWith("vx")).forEach((v) => A("deleteVideo")(v));
    noScriptErrors();
  });
  t("oynatıcı 375×812: araç satırı videonun hemen altında ve yapışkan, transkript ekranın ilk %55'inde; Aa ve ✕ normal görünümde yok", async () => {
    Q("#vUrl").value = "https://youtu.be/dQw4w9WgXcQ"; Q("#vTr").value = VIDEO_TR;
    click("#vGo");
    await waitFor(() => visible("videoplay"), "video screen");
    await ready();
    await wait(450);
    Q("#videoplay").classList.remove("in-push", "in-pop", "in-fade"); // the slide-in (a transform) is over
    const H = W.innerHeight;
    assert(shown("#videoplay .vhelp"), "one-time help shown at first");
    const first = rect("#videoplay .vtext .vline"), tb = rect("#videoplay .vtb"), fr = rect("#videoplay .vframe");
    console.log("375x812: video " + fr.top.toFixed(0) + "–" + fr.bottom.toFixed(0) + ", toolbar " + tb.top.toFixed(0) + "–" + tb.bottom.toFixed(0) + ", first line " + first.top.toFixed(0) + " (" + (first.top / H * 100).toFixed(0) + "%)");
    assert(first.top < H * 0.55, "transcript starts at " + first.top + " of " + H);
    assert(tb.top >= fr.bottom - 1 && tb.top - fr.bottom < 12, "toolbar right under the video");
    const bs = QA("#videoplay .vtb button");
    eq(bs.map((b) => b.className).join(","), "vfsbtn,vl-rate,vl-rep,vl-stop,vl-tr,vl-more");
    bs.forEach((b) => { const r = b.getBoundingClientRect(); assert(r.width >= 44 && r.height >= 44 && r.left >= 0 && r.right <= W.innerWidth, b.className + " " + [r.width, r.height]); assert(b.getAttribute("aria-label"), "label"); });
    bs.forEach((b) => { const l = b.querySelector(".l"); assert(l.scrollWidth <= b.getBoundingClientRect().width + 1, "label fits: " + l.textContent); });
    // B1: the full screen buttons only inside full screen
    assert(!shown("#videoplay .vfsaa") && !shown("#videoplay .vfsx") && !shown("#videoplay .vfstop"), "no Aa / ✕ under the player");
    // U2: the toolbar stays while the transcript scrolls
    W.scrollTo(0, 400);
    await wait(60);
    const tb2 = rect("#videoplay .vtb");
    assert(Math.abs(tb2.top - tb.top) < 2, "sticky toolbar: " + tb.top + " -> " + tb2.top);
    W.scrollTo(0, 0);
    // Help: closed once, it stays closed; "Diğer" brings it back.
    Q("#videoplay .vhelp .x").click();
    eq(A("state.settings.vhelp"), true);
    Q("#videoplay .vl-more").click();
    eq(QA(".vpop .vpi").map((b) => b.textContent).join("|"), "Bölümler|Videoyu düzenle|Nasıl kullanılır?");
    QA(".vpop .vpi").find((b) => b.textContent === "Bölümler").click();
    assert(Q("#videoplay .vchaps").open, "chapters chip opened");
    eq(QA("#videoplay .vchaps .seclist li").length, 2);
    const chip = Q("#videoplay .vchaps summary").getBoundingClientRect();
    assert(chip.height >= 44 && chip.height < 60, "a chip, not a big box: " + chip.height);
    Q("#videoplay .vchaps").open = false;
    await size(360, 740);
    W.scrollTo(0, 0);
    await wait(60);
    const f2 = rect("#videoplay .vtext .vline");
    console.log("360x740 (help closed): first line " + f2.top.toFixed(0) + " (" + (f2.top / W.innerHeight * 100).toFixed(0) + "%)");
    assert(f2.top < W.innerHeight * 0.55, "360x740 transcript at " + f2.top);
    QA("#videoplay .vtb button").forEach((b) => { const r = b.getBoundingClientRect(); assert(r.right <= W.innerWidth && r.width >= 44, "fits at 360: " + b.className); });
    await size(375, 812);
    noScriptErrors();
  });
  t("YouTube'un kendi altyazısı ilk oynatmada (ve her yeni yüklemede) kapatılıyor", async () => {
    const p = lastP();
    p.log = [];
    p.fire(1);
    const un = () => p.log.filter(([k]) => k === "unload").map(([, m]) => m).join(",");
    eq(un(), "captions,cc");
    assert(p.log.some(([k, m, o, v]) => k === "option" && m === "captions" && o === "track" && v === "{}"), "track set to none");
    p.log = [];
    p.fire(2); p.fire(1);
    eq(un(), "", "once per load");
    p.fire(5); p.fire(1);
    eq(un(), "captions,cc", "again after a new load");
    p.fire(2);
    noScriptErrors();
  });
  t("tam ekran dikey: üst sırada yalnız Aa ve ✕, aynı boyda; altyazı videonun hemen altında (varsayılan), seçilen yer korunuyor", async () => {
    const p = lastP();
    A("vpEnterFs()");
    assert(A("vpFsOn()"), "full screen");
    p.fire(1);
    p.time = 5; A("vpTick(state.vp)");
    await wait(60);
    const aa = rect("#videoplay .vfsaa"), x = rect("#videoplay .vfsx");
    assert(aa.width >= 44 && Math.abs(aa.height - x.height) < 1 && Math.abs(aa.top - x.top) < 1, "same size and line: " + [aa.height, x.height, aa.top, x.top]);
    eq(Q("#videoplay .vsync"), null, "caption timing is not over the video");
    eq(A("state.settings.cap.yp"), null, "no place chosen");
    const box = rect("#videoplay .vplayer"), W0 = box.width, vb = box.top + box.height / 2 + W0 * 9 / 32;
    Q("#videoplay .vplayer").classList.add("idle");
    const cr = rect("#videoplay .vcap");
    console.log("portrait full screen: video bottom " + vb.toFixed(0) + ", caption top " + cr.top.toFixed(0));
    assert(cr.top >= vb - 1 && cr.top - vb < 20, "caption just under the video: " + cr.top + " vs " + vb);
    const c = A("capPrefs()");
    c.yp = 1; A("applyCap()");
    const cb = rect("#videoplay .vcapline");
    assert(cb.bottom > box.bottom - 30, "the reader's own choice (Alt) is kept: " + cb.bottom);
    c.yp = null; A("applyCap()");
    noScriptErrors();
  });
  t("Aa sayfası: dikeyde ekranın en çok %45'i, video ve altyazı üstünde görünür; hazır görünümler, sık kullanılanlar, gerisi 'Daha fazla'da; yatayda yanda", async () => {
    const p = lastP();
    p.fire(1);
    Q("#videoplay .vfsaa").click();
    const set = Q("#videoplay .vcapset");
    assert(set.classList.contains("open"));
    await wait(60);
    const H = W.innerHeight, sr = set.getBoundingClientRect(), fr = rect("#videoplay .vframe"), lr = rect("#videoplay .vcapline");
    console.log("Aa sheet portrait: " + sr.height.toFixed(0) + " px of " + H + " (" + (sr.height / H * 100).toFixed(0) + "%), caption bottom " + lr.bottom.toFixed(0) + ", content " + Q("#videoplay .vcs-panel").scrollHeight);
    assert(sr.height <= H * 0.45 + 1 && sr.bottom <= H + 1, "sheet at most 45%: " + sr.height);
    assert(lr.height > 0 && lr.bottom <= sr.top + 1, "caption above the sheet");
    assert(fr.bottom <= sr.top + 1 && fr.height > H * 0.4, "video area above the sheet: " + [fr.top, fr.bottom]);
    const chips = (root) => [...root.querySelectorAll(".chip")].map((b) => b.textContent.trim());
    const top3 = chips(set.querySelector(".cpre"));
    eq(top3.join("|"), "Sade|Kalın kutulu|Büyük", "presets first");
    const more = set.querySelector("details.capmore");
    assert(more && !more.open, "Daha fazla closed");
    ["Yazı rengi", "Genişlik", "En çok satır", "Önceki satır", "Koyuluk"].forEach((l) => assert(more.textContent.includes(l), l + " under Daha fazla"));
    ["Yazı boyu", "Yeri", "Arka plan", "Altyazı zamanı"].forEach((l) => { const rows = [...set.querySelectorAll(".row")].filter((r) => !more.contains(r) && r.textContent.includes(l)); eq(rows.length, 1, l + " visible"); });
    assert(set.querySelector(".vs-plus"), "caption timing in the sheet");
    const kalin = [...more.querySelectorAll(".row")].find((r) => r.querySelector(".lbl").textContent === "Kalınlık");
    assert(kalin && chips(kalin).join() === "Kalın", "Kalın is a toggle of its own");
    [...set.querySelectorAll(".cpre .chip")].find((b) => b.textContent.includes("Kalın kutulu")).click();
    const c = A("state.settings.cap");
    eq(c.bg + "," + c.bold, "solid,true", "preset applied");
    assert([...Q("#videoplay .vcapset .cpre").querySelectorAll(".chip")].find((b) => b.textContent.includes("Kalın kutulu")).getAttribute("aria-pressed") === "true", "preset marked");
    // Daha fazla stays open while the rows are redrawn
    Q("#videoplay .vcapset details.capmore summary").click();
    [...Q("#videoplay .vcapset").querySelectorAll(".chip")].find((b) => b.textContent.trim() === "Sarı").click();
    assert(Q("#videoplay .vcapset details.capmore").open, "still open after a change");
    await size(812, 375);
    const s2 = Q("#videoplay .vcapset").getBoundingClientRect();
    assert(s2.left > W.innerWidth * 0.3 && s2.height > W.innerHeight * 0.9, "landscape: on the side " + [s2.left, s2.height]);
    await size(375, 812);
    Q("#videoplay .vcapset .x").click();
    A("Object.assign(state.settings.cap, CAP_DEF, { capv: 2 }); applyCap();");
    A("state.capMore = false");
    noScriptErrors();
  });
  t("dikey tam ekranda kelime kartı açıkken kartın üstünde ⏯ ve ✕", async () => {
    setKey();
    const p = lastP();
    p.fire(1);
    p.time = 5; A("vpTick(state.vp)");
    Q("#videoplay .vcapline .w").click();
    await waitFor(() => Q("#sheet").classList.contains("open"), "card");
    await wait(400);
    const row = Q("#sheet .vcardctl");
    assert(row && shown("#sheet .vcardctl"), "row on the card");
    const rr = row.getBoundingClientRect(), face = Q("#sheet .face:not([hidden])") || Q("#front"), fr2 = Q("#front").getBoundingClientRect();
    assert(rr.bottom <= fr2.top + 1, "on the card's top edge");
    [...row.querySelectorAll("button")].forEach((b) => { const r = b.getBoundingClientRect(); assert(r.width >= 44 && r.height >= 44 && r.top >= 0, "44 px, on screen"); });
    p.log = [];
    row.querySelector(".vcc-play").click();
    assert(p.log.some(([k]) => k === "pause" || k === "play"), "play / pause");
    row.querySelector(".vcc-x").click();
    assert(!Q("#sheet").classList.contains("open"), "✕ closes the card");
    A("vpExitFs()");
    eq(Q("#sheet .vcardctl"), null, "row removed outside full screen");
    noScriptErrors();
  });
  t("temizlik: video düzeni", async () => {
    frame.remove(); frame = null;
    await deleteTestDb();
    localStorage.removeItem("dal-api-key-test");
  });
});

function show_home() { A('show("home")'); const n = Q("#homeNotice"); if (n) n.remove(); }
