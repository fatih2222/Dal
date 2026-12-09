// Dal 2.0 · books: EPUB / TXT import with preview, the shelf, and level adaptation. Same style as flows.test.js.
"use strict";

async function deflateRaw(bytes) {
  const s = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
// Builds a zip file: entries are { name, data (string or Uint8Array), stored? }.
async function makeZip(entries) {
  const enc = new TextEncoder();
  const parts = [], central = [];
  let off = 0;
  for (const e of entries) {
    const name = enc.encode(e.name), raw = typeof e.data === "string" ? enc.encode(e.data) : e.data;
    const comp = e.stored ? raw : await deflateRaw(raw), method = e.stored ? 0 : 8;
    const lh = new Uint8Array(30 + name.length), dv = new DataView(lh.buffer);
    dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true); dv.setUint16(8, method, true);
    dv.setUint32(18, comp.length, true); dv.setUint32(22, raw.length, true); dv.setUint16(26, name.length, true); lh.set(name, 30);
    parts.push(lh, comp);
    const ch = new Uint8Array(46 + name.length), cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(10, method, true);
    cv.setUint32(20, comp.length, true); cv.setUint32(24, raw.length, true); cv.setUint16(28, name.length, true); cv.setUint32(42, off, true); ch.set(name, 46);
    central.push(ch);
    off += lh.length + comp.length;
  }
  const end = new Uint8Array(22), ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, entries.length, true); ev.setUint16(10, entries.length, true);
  ev.setUint32(12, central.reduce((a, c) => a + c.length, 0), true); ev.setUint32(16, off, true);
  return new Blob([...parts, ...central, end]);
}
const xhtml = (title, body) => `<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>${title}</title></head><body>${body}</body></html>`;
async function makeEpub({ drm = false } = {}) {
  const c = document.createElement("canvas"); c.width = 100; c.height = 150;
  const g = c.getContext("2d"); g.fillStyle = "#335"; g.fillRect(0, 0, 100, 150);
  const png = new Uint8Array(await (await new Promise((r) => c.toBlob(r, "image/png"))).arrayBuffer());
  const paras = (topic, n) => Array.from({ length: n }, (_, i) => `<p>${LOREM(topic + " " + i, 2)}</p>`).join("");
  const entries = [
    { name: "mimetype", data: "application/epub+zip", stored: true },
    { name: "META-INF/container.xml", data: `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>` },
    { name: "OEBPS/content.opf", data: `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>The Test Voyage</dc:title><dc:creator>A. Writer</dc:creator></metadata><manifest>
      <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
      <item id="cov" href="images/cover.png" media-type="image/png" properties="cover-image"/>
      <item id="c0" href="text/title.xhtml" media-type="application/xhtml+xml"/>
      <item id="c1" href="text/ch1.xhtml" media-type="application/xhtml+xml"/>
      <item id="c2" href="text/ch2.xhtml" media-type="application/xhtml+xml"/></manifest>
      <spine><itemref idref="c0"/><itemref idref="c1"/><itemref idref="c2"/></spine></package>` },
    { name: "OEBPS/nav.xhtml", data: xhtml("Contents", `<nav epub:type="toc" xmlns:epub="http://www.idpf.org/2007/ops"><ol><li><a href="text/title.xhtml">Title Page</a></li><li><a href="text/ch1.xhtml">The Departure</a></li><li><a href="text/ch2.xhtml#top">The Storm</a></li></ol></nav>`) },
    { name: "OEBPS/images/cover.png", data: png, stored: true },
    { name: "OEBPS/text/title.xhtml", data: xhtml("Title", `<h1>The Test Voyage</h1><p>A. Writer</p>`) },
    { name: "OEBPS/text/ch1.xhtml", data: xhtml("c1", `<h1>The Departure</h1>${paras("the harbour", 6)}`) },
    { name: "OEBPS/text/ch2.xhtml", data: xhtml("c2", `<h1>The Storm</h1>${paras("the sea", 6)}`) },
  ];
  if (drm) entries.push({ name: "META-INF/encryption.xml", data: `<encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><EncryptedData><EncryptionMethod Algorithm="http://www.w3.org/2001/04/xmlenc#aes128-cbc"/></EncryptedData></encryption>` });
  return makeZip(entries);
}
const impDone = () => visible("importdoc") || visible("reader");
const secId = (i, k) => A(`state.imports[${i}].sections[${k}]`);

suite("Akış: kitap ekleme (EPUB / TXT), önizleme", (t) => {
  t("hazırlık", async () => { await loadApp(); setKey(); });
  t("zip okuyucu: saklanan ve sıkıştırılan girdiler okunuyor", async () => {
    const blob = await makeZip([{ name: "a.txt", data: "hello stored", stored: true }, { name: "dir/b.txt", data: "hello deflated ".repeat(50) }]);
    const buf = new W.Uint8Array(await blob.arrayBuffer());
    const ents = A("zipEntries")(buf);
    eq(ents.size, 2);
    eq(new TextDecoder().decode(await A("zipRead")(buf, ents.get("a.txt"))), "hello stored");
    eq(new TextDecoder().decode(await A("zipRead")(buf, ents.get("dir/b.txt"))), "hello deflated ".repeat(50));
    eq(A("zipPath")("OEBPS/text/ch1.xhtml", "../images/a%20b.png#x"), "OEBPS/images/a b.png");
    await rejects(Promise.resolve().then(() => A("zipEntries")(new W.Uint8Array(40))), "bad_zip");
  });
  t("EPUB: önizleme başlık, yazar, kapak, bölümler ve düzey gösteriyor; istek yok", async () => {
    NET.calls = [];
    click("#impOpen");
    setFile(Q("#impPdf"), await makeEpub(), "voyage.epub", "application/epub+zip");
    await waitFor(() => !Q("#impPrev").hidden, "preview", 15000);
    eq(NET.calls.length, 0, "reading an EPUB costs nothing");
    eq(Q("#impPrevTitle").value, "The Test Voyage");
    eq(Q("#impPrevAuthor").value, "A. Writer");
    assert(Q("#impPrev .cover img"), "cover shown");
    const rows = QA("#impPrev .prevchaps li").map((l) => l.textContent);
    eq(rows.length, 2, "title page skipped: " + rows.join(" | "));
    assert(rows[0].startsWith("The Departure") && rows[1].startsWith("The Storm") && /kelime/.test(rows[0]), rows.join(" | "));
    assert(Q("#impPrev .prevlevel").textContent.includes("Orijinalin düzeyi"), "level line");
    assert(Q("#impStep1").hidden, "form hidden during preview");
  });
  t("önizlemede bölüm çıkarılabiliyor; onaylayınca kitap kaydediliyor", async () => {
    const cbs = QA("#impPrev .prevchaps input");
    cbs[1].click();
    eq(Q("#impConfirm").textContent, "1 bölümü ekle");
    cbs[1].click();
    eq(Q("#impConfirm").textContent, "Kitaplığa ekle");
    Q("#impPrevTitle").value = "Edited Voyage";
    click("#impConfirm");
    await waitFor(() => visible("importdoc"), "book page");
    const imp = A("state.imports[0]");
    eq(imp.title, "Edited Voyage"); eq(imp.author, "A. Writer"); eq(imp.source, "epub");
    eq(imp.chapters.length, 2); assert(imp.cover && imp.cover.startsWith("data:image/jpeg"), "cover saved");
    assert(imp.level && typeof imp.level.score === "number", "level of the original saved");
    assert(Q("#importdoc h1").textContent === "Edited Voyage" && Q("#importdoc .bauthor").textContent === "A. Writer", "page head");
    eq(A("impStage") && !!Q("#impPrev").hidden, true, "preview closed");
  });
  t("DRM'li EPUB anlaşılır hata veriyor", async () => {
    click("#impOpen");
    setFile(Q("#impPdf"), await makeEpub({ drm: true }), "locked.epub", "application/epub+zip");
    await waitFor(() => /kopya korumalı/.test(Q("#impMsg").textContent), "drm message");
    assert(!Q("#impStep1").hidden, "back on the form");
  });
  t("bozuk EPUB, desteklenmeyen dosya ve boş metin", async () => {
    setFile(Q("#impPdf"), new Blob([new Uint8Array(500).fill(7)]), "broken.epub", "application/epub+zip");
    await waitFor(() => /açılamadı/.test(Q("#impMsg").textContent), "broken message");
    setFile(Q("#impPdf"), new Blob(["x"]), "notes.docx", "application/octet-stream");
    await waitFor(() => /desteklenmiyor/.test(Q("#impMsg").textContent), "unsupported message");
    setFile(Q("#impPdf"), new Blob(["only a few words"]), "tiny.txt", "text/plain");
    await waitFor(() => /okunabilir bir metin çıkmadı/.test(Q("#impMsg").textContent), "empty message");
  });
  t("hazırlık sırasında Vazgeç: önizleme açılmıyor", async () => {
    setFile(Q("#impPdf"), await makeEpub(), "again.epub", "application/epub+zip");
    assert(!Q("#impProg").hidden, "progress shown at once");
    click("#impProgCancel");
    await wait(600);
    assert(Q("#impPrev").hidden && !Q("#impStep1").hidden, "back to the form, no preview");
    eq(A("state.impDraft"), null);
  });
  t("TXT: önizleme ve ekleme", async () => {
    const before = A("state.imports.length");
    setFile(Q("#impPdf"), new Blob([FIX.importText]), "A_Short_Book.txt", "text/plain");
    await waitFor(() => !Q("#impPrev").hidden, "txt preview", 10000);
    eq(Q("#impPrevTitle").value, "A Short Book");
    eq(QA("#impPrev .prevchaps li").length, 0, "plain text has no chapter list");
    click("#impConfirm");
    await waitFor(impDone, "added");
    eq(A("state.imports.length"), before + 1); eq(A("state.imports[0].source"), "txt");
    noScriptErrors();
  });
});

suite("Akış: kitaplık rafı", (t) => {
  const openShelf = async () => {
    click('#tabs button[data-v="library"]');
    await waitFor(() => visible("library"));
    QA("#library .libsegs .chip").find((c) => c.textContent === "Kitaplarım").click();
  };
  t("raf: kapak, yazar, ilerleme, düzey rozeti, devam", async () => {
    await openShelf();
    const row = QA("#books .brow").find((r) => r.textContent.includes("Edited Voyage"));
    assert(row, "book row");
    assert(row.textContent.includes("A. Writer") && row.textContent.includes("Yeni"), row.textContent);
    assert(row.querySelector(".lvb").textContent.startsWith("Orijinal "), "level badge");
    assert(row.querySelector(".cover img"), "cover");
    // Reading a part: progress, current chapter and "continue" card appear.
    const d = A(`byId("${secId(A("state.imports.findIndex((x) => x.title === 'Edited Voyage')"), 0)}")`);
    d.openedAt = Date.now(); d.finished = true;
    A("renderLibrary()");
    const row2 = QA("#books .brow").find((r) => r.textContent.includes("Edited Voyage"));
    assert(/%\d+ okundu/.test(row2.textContent) && row2.textContent.includes("Şu an:") && row2.textContent.includes("bugün"), row2.textContent);
    assert(Q("#books .shelfcont") && Q("#books .shelfcont").textContent.includes("Edited Voyage"), "continue card");
    eq(W.document.documentElement.scrollWidth, W.document.documentElement.clientWidth, "no sideways scroll");
  });
  t("⋯ ile ad ve yazar değiştiriliyor", async () => {
    const row = QA("#books .brow").find((r) => r.textContent.includes("Edited Voyage"));
    row.querySelector(".bmore").click();
    assert(!row.querySelector(".bact").hidden, "actions open");
    QA("#books .bact button").find((b) => b.textContent.startsWith("Adı")).click();
    const ins = QA("#books .bact input");
    ins[0].value = "Renamed Voyage"; ins[1].value = "B. Author";
    QA("#books .bact button").find((b) => b.textContent === "Kaydet").click();
    await waitFor(() => QA("#books .brow").some((r) => r.textContent.includes("Renamed Voyage") && r.textContent.includes("B. Author")), "renamed");
    eq(A("state.imports.find((x) => x.title === 'Renamed Voyage').sections.map(byId)[0].topic"), "Renamed Voyage");
  });
  t("silme: hemen gizlenir, Geri al getirir; süre dolunca gerçekten silinir", async () => {
    const n = A("state.imports.length");
    let row = QA("#books .brow").find((r) => r.textContent.includes("A Short Book"));
    row.querySelector(".bmore").click();
    QA("#books .bact button").find((b) => b.textContent === "Sil").click();
    assert(!QA("#books .brow").some((r) => r.textContent.includes("A Short Book")), "hidden at once");
    eq(A("state.imports.length"), n, "not deleted yet");
    QA("#utoast .linkbtn")[0].click();
    assert(QA("#books .brow").some((r) => r.textContent.includes("A Short Book")), "back after undo");
    row = QA("#books .brow").find((r) => r.textContent.includes("A Short Book"));
    row.querySelector(".bmore").click();
    QA("#books .bact button").find((b) => b.textContent === "Sil").click();
    A("commitBookDel()");
    await waitFor(() => A("state.imports.length") === n - 1, "deleted");
    assert(!A("state.library").some((d) => d.topic === "A Short Book"), "its parts are gone too");
  });
  t("boş raf öğretiyor", async () => {
    const ids = A("state.imports.map((x) => x.id)");
    A("shelfHidden").clear();
    ids.forEach((id) => A("shelfHidden").add(id));
    A("renderShelf()");
    assert(Q("#books .shelfempty") && Q("#books .shelfempty").textContent.includes("EPUB"), "empty state");
    A("shelfHidden").clear();
    A("renderShelf()");
    assert(!Q("#books .shelfempty"), "shelf back");
  });
  t("bozuk eski kayıt rafı bozmuyor", () => {
    A(`state.imports.push({ kind: "import", id: "iold2", title: "Old book", createdAt: 2 })`);
    A("renderShelf()");
    assert(QA("#books .brow").some((r) => r.textContent.includes("Old book")), "old record listed");
    A(`state.imports = state.imports.filter((x) => x.id !== "iold2")`);
    A("renderShelf()");
    noScriptErrors();
  });
});

suite("Akış: seviyeye uyarlama (kitap)", (t) => {
  const book = () => A("state.imports.find((x) => x.title === 'Renamed Voyage')");
  const part = (k) => A(`byId(state.imports.find((x) => x.title === 'Renamed Voyage').sections[${k}])`);
  t("kitap sayfası: düzey karşılaştırması, hedef seçimi, kısmi durum", async () => {
    A(`showImport(state.imports.find((x) => x.title === 'Renamed Voyage').id)`);
    await waitFor(() => visible("importdoc"));
    assert(Q("#importdoc .adaptbox .prevlevel").textContent.includes("Orijinalin düzeyi"), "original vs reader level");
    const chips = QA("#importdoc .adlevels .chip").map((c) => c.textContent);
    assert(chips[0].startsWith("Seviyem") && chips.includes("B2"), chips.join(","));
    QA("#importdoc .adlevels .chip").find((c) => c.textContent === "B2").click();
    eq(book().adaptLevel, "B2");
    eq(A(`adaptTargetFor(byId(state.imports.find((x) => x.title === 'Renamed Voyage').sections[0]))`) > A("BOUND[3]"), true, "B2 target above the B1 border");
    QA("#importdoc .adlevels .chip").find((c) => c.textContent.startsWith("Seviyem")).click();
  });
  t("önceden uyarla: önce tahmini maliyet, onaylamadan istek yok", async () => {
    NET.calls = [];
    const b = QA("#importdoc .adaptbox button").find((x) => /önceden uyarla/.test(x.textContent));
    assert(b, "adapt-ahead button");
    b.click();
    assert(!Q("#adaptAsk").hidden && Q("#adaptAsk").textContent.includes("Tahmini maliyet"), "cost shown");
    await wait(200);
    eq(callsOf("adapt").length, 0, "nothing spent before the yes");
    QA("#adaptAsk button").find((x) => x.textContent === "Vazgeç").click();
    assert(Q("#adaptAsk").hidden, "dismissed");
    eq(callsOf("adapt").length, 0);
  });
  t("onaylanınca parçalar sırayla uyarlanıyor ve kaydediliyor", async () => {
    NET.calls = [];
    QA("#importdoc .adaptbox button").find((x) => /önceden uyarla/.test(x.textContent)).click();
    QA("#adaptAsk button").find((x) => x.textContent === "Uyarla").click();
    await waitFor(() => !A("adaptBatch") && callsOf("adapt").length >= 1, "batch done", 20000);
    const adapted = A("state.imports.find((x) => x.title === 'Renamed Voyage').sections.map(byId).filter((d) => d.views && d.views.adapt).length");
    eq(callsOf("adapt").length, adapted, "one request per adapted part, none twice");
    assert(adapted >= 1, "adapted");
    await waitFor(() => QA("#importdoc .adst.on").length === adapted, "row badges");
    assert(Q("#importdoc .adst.on").textContent.startsWith("Uyarlandı "), "badge text");
  });
  t("hata: parça 'Uyarlanamadı' olur, Tekrar dene çalışır", async () => {
    A(`state.imports.find((x) => x.title === 'Renamed Voyage').sections.map(byId).forEach((d) => { if (d.views && d.views.adapt) { delete d.views.adapt; } })`);
    A(`showImport(state.imports.find((x) => x.title === 'Renamed Voyage').id)`);
    NET.calls = [];
    NET.override = (c) => (c.kind === "adapt" ? { status: 401 } : null);
    QA("#importdoc .seclist .mini").find((b) => b.textContent === "Uyarla").click();
    QA("#adaptAsk button").find((x) => x.textContent === "Uyarla").click();
    await waitFor(() => Q("#importdoc .adst.bad"), "failed badge", 15000);
    eq(callsOf("adapt").length, 1, "stopped after the first failure (bad key)");
    NET.override = null;
    QA("#importdoc .seclist .mini").find((b) => b.textContent === "Tekrar dene").click();
    QA("#adaptAsk button").find((x) => x.textContent === "Uyarla").click();
    await waitFor(() => Q("#importdoc .adst.on"), "retry worked", 15000);
    assert(!Q("#importdoc .adst.bad"), "failure cleared");
  });
  t("okuyucuda: maliyet notu, uyarlama, orijinale dönünce konum korunuyor", async () => {
    const d = part(1);
    delete d.views.adapt;
    A(`openDoc(byId("${d.id}"))`);
    assert(/harcanır/.test(Q("#article .adhint").textContent), "cost hint: " + Q("#article .adhint").textContent);
    NET.calls = [];
    // scroll to ~40 % of the text (made tall enough to scroll)
    Q("#article .text").style.minHeight = "4000px";
    const r0 = Q("#article .text").getBoundingClientRect();
    W.scrollTo(0, r0.top + W.scrollY + 0.4 * r0.height);
    await wait(100);
    const p0 = A("readPos(state.doc)");
    assert(p0 > 0.2 && p0 < 0.6, "scrolled to about 40 %: " + p0);
    QA("#article .readtools .chip").find((x) => x.textContent === "Seviyeme uyarla").click();
    await waitFor(() => visible("reader") && A("state.doc.mode") === "adapt", "adapted", 15000);
    assert(Math.abs(A("state.doc.pos") - p0) < 0.03, "position kept in the adapted text: " + A("state.doc.pos") + " vs " + p0);
    assert(Q("#article .adhint").textContent.includes("Uyarlanmış metin"), "adapted hint");
    eq(callsOf("adapt").length, 1);
    Q("#article .text").style.minHeight = "4000px";
    const r1 = Q("#article .text").getBoundingClientRect();
    W.scrollTo(0, r1.top + W.scrollY + 0.3 * r1.height);
    await wait(100);
    const p1 = A("readPos(state.doc)");
    QA("#article .readtools .chip").find((x) => x.textContent === "Orijinal").click();
    await waitFor(() => A("state.doc.mode") === "orig");
    assert(Math.abs(A("state.doc.pos") - p1) < 0.03, "position kept back in the original: " + A("state.doc.pos") + " vs " + p1);
    NET.calls = [];
    QA("#article .readtools .chip").find((x) => x.textContent === "Seviyeme uyarla").click();
    await waitFor(() => A("state.doc.mode") === "adapt");
    eq(callsOf("adapt").length, 0, "second switch uses the saved copy, free");
  });
  t("uyarlama sürerken ekrandan çıkmak ekranı çalmıyor; sonuç kaydediliyor, tekrar istek yok", async () => {
    const d = part(0);
    A(`openDoc(byId("${d.id}"))`);
    if ((d.mode || "orig") === "adapt") { QA("#article .readtools .chip").find((x) => x.textContent === "Orijinal").click(); await waitFor(() => A("state.doc.mode") === "orig"); }
    delete d.views.adapt;
    NET.calls = []; NET.delayMs = 500;
    QA("#article .readtools .chip").find((x) => x.textContent === "Seviyeme uyarla").click();
    await waitFor(() => visible("loading"), "loading");
    A("show('video')");
    A(`switchMode(byId("${d.id}"), "adapt")`);
    await waitFor(() => !A("adaptRuns").has(d.id), "adaptation finished", 10000);
    NET.delayMs = 0;
    eq(callsOf("adapt").length, 1, "second tap while adapting sends nothing");
    eq(A("curView()"), "video", "still where the reader went");
    assert(d.views.adapt, "result kept");
    eq(d.mode || "orig", "orig", "text not switched behind the reader's back");
    assert(!A("state.importErr"), "no stray error message");
    noScriptErrors();
  });
  t("kitap silinirken süren uyarlama iptal oluyor", async () => {
    const imp = book();
    const d = part(0);
    delete d.views.adapt;
    NET.delayMs = 800; NET.calls = [];
    A(`runAdapt(state.imports.find((x) => x.title === 'Renamed Voyage'), [byId("${d.id}")])`);
    await waitFor(() => A("adaptRuns").has(d.id), "running");
    await A(`deleteImport(state.imports.find((x) => x.title === 'Renamed Voyage'))`);
    await waitFor(() => !A("adaptBatch"), "batch ended", 5000);
    NET.delayMs = 0;
    assert(!A("state.library").some((x) => x.id === d.id), "part gone");
    assert(!(d.views && d.views.adapt), "no adapted result kept for the deleted book");
    await wait(200);
    const left = (await A("col()").get()).docs.map((x) => x.data());
    assert(!left.some((x) => x.id === d.id), "part not written back to the database");
    assert(!imp || !A("state.imports").includes(imp), "book gone");
    noScriptErrors();
  });
});
