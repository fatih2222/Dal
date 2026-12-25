// Dal 1.0 release: version, icons, key check, friendly API errors, layout fixes. All offline.
"use strict";

suite("Sürüm 1.0: anahtar denemesi, hata mesajları, simgeler", (t) => {
  const click = (sel) => { const e = typeof sel === "string" ? Q(sel) : sel; assert(e, "element not found: " + sel); e.click(); return e; };
  t("Ayarlar → Hakkında sürümü gösteriyor; başlangıç turu düğmesi orada", async () => {
    await loadApp();
    A("openSettings()");
    await waitFor(() => Q("#settings").classList.contains("open"), "settings open");
    assert(/Sürüm 1\.0/.test(Q("#appVer").textContent), Q("#appVer").textContent);
    assert(Q("#aboutBox #setTour"), "tour button in the about group");
    noScriptErrors();
  });
  t("anahtar kaydedilince ücretsiz deneme: çalışıyor / geçersiz", async () => {
    NET.keyStatus = 200; NET.keyChecks = 0;
    const before = NET.calls.length;
    Q("#keyIn").value = "sk-ant-test-fake";
    click("#keySave");
    await waitFor(() => /çalışıyor/.test(Q("#keyState").textContent), "ok message");
    eq(NET.keyChecks, 1, "one check");
    eq(NET.calls.length, before, "no paid request");
    NET.keyStatus = 401;
    Q("#keyIn").value = "sk-ant-wrong";
    click("#keySave");
    await waitFor(() => /kabul etmedi/.test(Q("#keyState").textContent), "bad key message");
    NET.keyStatus = 0;
    noScriptErrors();
  });
  t("API hataları anlaşılır Türkçe: bakiye bitti, sunucu hatası, model yok", () => {
    assert(/kredi kalmamış/.test(A('errorCopy({ code: "no_credit" }, "Metin")')), "no credit");
    assert(/geçici bir sorun/.test(A('errorCopy({ code: "server" }, "Metin")')), "server");
    assert(/model/.test(A('errorCopy({ code: "not_found" }, "Metin")')), "not found");
  });
  t("bakiye bitince gelen 400 cevabı no_credit olur, metin hazırlama durur", async () => {
    setKey();
    A('show("home")');
    NET.override = () => ({ status: 400, message: "Your credit balance is too low to access the Anthropic API." });
    Q("#topic").value = "Theodor W. Adorno";
    Q("#askForm").requestSubmit();
    await waitFor(() => Q("#homeNotice"), "notice shown", 10000);
    assert(/kredi kalmamış/.test(Q("#homeNotice").textContent), Q("#homeNotice").textContent);
    // The notice sits right under the topic box, not at the end of the page.
    eq(Q("#home .asksub").nextElementSibling, Q("#homeNotice"), "notice under the box");
    NET.override = null;
  });
  t("ilk küçük istekte (konu ipucu) anahtar reddedilirse 'madde bulunamadı' değil anahtar mesajı", async () => {
    A('show("home")'); A("wikiCache.clear()");
    NET.override = () => ({ status: 401 });
    Q("#topic").value = "asdf mavi kedi";
    Q("#askForm").requestSubmit();
    await waitFor(() => Q("#homeNotice"), "notice shown", 10000);
    NET.override = null;
    assert(/geçersiz/.test(Q("#homeNotice").textContent), Q("#homeNotice").textContent);
  });
  t("anahtar yokken konu gönderilince anahtar kutusu açılır", async () => {
    await loadApp();
    Q("#topic").value = "Plate tectonics";
    Q("#askForm").requestSubmit();
    await waitFor(() => Q("#settings").classList.contains("open"), "settings opened at the key");
    noScriptErrors();
  });
  t("uzun bildirim satır kırarak sığar", async () => {
    A('toast("Önce API anahtarını gir: ana ekranda sağ üstteki dişli simgesi, Ayarlar. Bu uzun bir bildirim.", 3000)');
    const el = Q(".toast.on") || Q(".toast");
    const cs = W.getComputedStyle(el);
    assert(cs.whiteSpace !== "nowrap", "wraps");
    assert(el.getBoundingClientRect().width <= W.innerWidth, "fits the screen");
  });
  t("simge dosyaları ve manifest: maskable 192/512, svg, apple-touch-icon", async () => {
    const m = await (await fetch("../manifest.webmanifest?t=" + Date.now())).json();
    const mask = m.icons.filter((i) => i.purpose === "maskable").map((i) => i.sizes).sort();
    eq(JSON.stringify(mask), JSON.stringify(["192x192", "512x512"]), "maskable sizes");
    for (const f of ["icons/dal.svg", "icons/maskable-192.png", "icons/maskable-512.png", "icons/apple-touch-icon.png", "icons/favicon-32.png", "icons/icon-192.png"]) {
      const r = await fetch("../" + f + "?t=" + Date.now());
      assert(r.ok, f + " exists");
    }
    assert(Q("link[rel=apple-touch-icon]").getAttribute("href").includes("apple-touch-icon"), "apple-touch-icon linked");
  });
});

suite("Hata düzeltmeleri (veri ve okuma)", (t) => {
  const mkText = (id, paras, extra = {}) => {
    A(`state.library.unshift(Object.assign({ kind: "text", id: ${JSON.stringify(id)}, title: ${JSON.stringify(id)}, topic: ${JSON.stringify(id)}, target: 40, paragraphs: ${JSON.stringify(paras)}, terms: [], units: [], phrasal: [], taps: [], branches: [], sources: [], translations: {}, simplified: {}, sentTr: {}, structure: {}, sentHelps: [], finished: false, createdAt: Date.now(), splitV: 2 }, ${JSON.stringify(extra)}))`);
  };
  t("veri 1: birleştirme bitmiş metni, paralı uyarlamayı ve dal bağlantısını korur", async () => {
    await loadApp();
    setKey();
    const r = A(`mergeSameDoc(
      { kind: "text", id: "m1", importId: "b1", finished: true, finishedAt: 100, openedAt: 90, taps: [], views: { adapt: { paragraphs: ["Adapted copy."] } }, branches: [{ title: "Adorno", childId: "c1" }] },
      { kind: "text", id: "m1", importId: "b1", finished: false, openedAt: 200, taps: [], branches: [{ title: "Adorno", childId: null }] }
    )`);
    eq(r.finished, true, "finished kept");
    eq(r.finishedAt, 100, "finishedAt kept");
    eq(r.views && r.views.adapt && r.views.adapt.paragraphs[0], "Adapted copy.", "paid adapt kept");
    eq(r.branches[0].childId, "c1", "branch childId kept");
    const rev = A(`mergeSameDoc(
      { kind: "text", id: "m2", finished: false, openedAt: 200, taps: [] },
      { kind: "text", id: "m2", finished: true, finishedAt: 100, openedAt: 90, taps: [] }
    )`);
    eq(rev.finished, true, "reverse finished kept");
    noScriptErrors();
  });
  t("veri 2: kayıt başarısızken yedek bellekteki kaydedilmemiş kelimeleri de alır", async () => {
    A('state.nb.words.eski = { key: "eski", lemma: "eski", tr: "eski", firstAt: Date.now() }; saveNb(); flushSaves()');
    await A("waitIdle(3000)");
    A(`(() => {
      const real = state.db;
      // Counts as a running write, like the real database does.
      const fail = () => { dbBusy++; return Promise.reject(Object.assign(new Error("full"), { name: "QuotaExceededError" })).finally(() => { dbBusy--; }); };
      window.__origDb = real;
      state.db = {
        ready: real.ready,
        collection: (p) => {
          const c = real.collection(p);
          return Object.assign({}, c, {
            doc: () => ({
              set: fail,
              delete: fail,
            }),
          });
        },
      };
    })()`);
    try {
      A('state.nb.words.yeni = { key: "yeni", lemma: "yeni", tr: "yeni", firstAt: Date.now() }; nbDirty = true');
      const bk = await A("makeBackup()");
      const nb = bk.docs.find((e) => e.id === "notebook");
      assert(nb && nb.data.words.eski && nb.data.words.yeni, "backup has stored and unsaved words");
    } finally {
      A("state.db = window.__origDb; delete window.__origDb; clearTimeout(nbTimer); writeNb()");
      await A("waitIdle(3000)");
    }
    noScriptErrors();
  });
  t("veri 3: kapanan veritabanı bağlantısı sonraki yazımda yeniden açılır", async () => {
    const idb = await A("state.db.ready");
    idb.close();
    await A('col().doc("reopen-test").set({ kind: "text", id: "reopen-test" })');
    const ents = await A("col().entries()");
    assert(ents.some((e) => e.id === "reopen-test"), "saved after reconnect");
    await A('col().doc("reopen-test").delete()');
    noScriptErrors();
  });
  t("veri 4 + okuma 2: Orijinal/Uyarlanmış geçişi eski alanları temizler, bitirmeyi/seriyi korur, geri alma temizler", async () => {
    const para = "The old city grew beside a quiet river and people traded there every spring. ".repeat(6);
    mkText("p-sw", [para], {
      importId: "bk-sw", mode: "adapt", phrasal: [{ text: "grew beside", lemma: "grow beside" }], unitsReady: true,
      views: { orig: { paragraphs: [para], units: [], taps: [], terms: [], translations: {}, simplified: {}, sentTr: {}, structure: {}, sentHelps: [], target: 40, finished: false, pos: 0, readPct: 0 } },
    });
    mkText("p-sw2", [para], { importId: "bk-sw", mode: "orig" });
    A('state.imports.push({ kind: "import", id: "bk-sw", title: "Book", sections: ["p-sw", "p-sw2"], words: 180, createdAt: 1 })');
    A('openDoc(byId("p-sw"))');
    Q("#endBox .finishbtn").click();
    eq(A("streakInfo().n >= 1"), true, "streak after finish");
    eq(A("dailyProgress().done"), true, "goal done after finish");
    await A('switchMode(byId("p-sw"), "orig")');
    eq(A('byId("p-sw").finishedAt'), undefined, "no stale finishedAt leaked to orig");
    eq(A('byId("p-sw").phrasal'), undefined, "no stale phrasal leaked to orig");
    eq(A('byId("p-sw").unitsReady'), undefined, "no stale unitsReady leaked to orig");
    eq(A("dailyProgress().done"), true, "goal stays done on orig");
    eq(A('bookStats(state.imports.find((x) => x.id === "bk-sw")).done'), 1, "book stays done");
    eq(A('bookStats(state.imports.find((x) => x.id === "bk-sw")).next.id'), "p-sw2", "next moves to part 2");
    A('showImport("bk-sw")');
    assert(Q("#importdoc .st-done") && Q("#importdoc .st-done").textContent === "okundu", "book page label okundu");
    // Backdate adapt finish, finish orig today -> today counts; then undo adapt finish clears stashed copy too.
    const oldAt = Date.now() - 5 * 86400000;
    A(`byId("p-sw").views.adapt.finishedAt = ${oldAt}`);
    A('openDoc(byId("p-sw"))');
    Q("#endBox .finishbtn").click();
    eq(A('dayStr(byId("p-sw").finishedAt) === today()'), true, "orig finish is today");
    eq(A('finishTimes(byId("p-sw")).length'), 2, "both finish days kept");
    await A('switchMode(byId("p-sw"), "adapt")');
    QA("#endBox .undofold button").find((b) => /geri al/i.test(b.textContent)).click();
    eq(A('byId("p-sw").finished'), false, "adapt undone");
    eq(A('!!(byId("p-sw").views && byId("p-sw").views.adapt && byId("p-sw").views.adapt.finished)'), false, "stashed adapt cleared");
    noScriptErrors();
  });
  t("okuma 1: noktasız kısa satırlar ve art arda başlıklar silinmez (metin, PDF, EPUB)", () => {
    const raw = "Pancakes\n\nIngredients:\n\nTwo cups of flour\n\nOne large egg\n\nA pinch of salt\n\nMix everything well in a big bowl and wait ten minutes.";
    const txt = JSON.stringify(A(`chunkBlocks(textToBlocks(${JSON.stringify(raw)}))`));
    assert(txt.includes("Two cups of flour") && txt.includes("One large egg") && txt.includes("A pinch of salt"), "list lines kept");
    const pdf = JSON.stringify(A('cleanPdf([["First Heading", "Second Heading", "The old city grew beside a quiet river."]], true)'));
    assert(pdf.includes("First Heading") && pdf.includes("Second Heading"), "pdf headings kept");
    const ep = A(`xhtmlBlocks(new DOMParser().parseFromString("<body><h1>Chapter I</h1><h2>The Old House</h2><p>He opened the door.<br/>Nobody was there.</p><p>The economy<sup><a href='#n1'>12</a></sup> grew.</p></body>", "text/html"))`);
    assert(ep.length === 1 && ep[0].heading.includes("Chapter I") && ep[0].heading.includes("The Old House"), "epub headings kept");
    assert(ep[0].paras[0].includes("door. Nobody"), "br separates words");
    assert(ep[0].paras[1].includes("economy grew"), "footnote sup removed");
    eq(A(`xhtmlBlocks(new DOMParser().parseFromString("<body><h1>Cover</h1></body>", "text/html")).length`), 0, "cover-only xhtml still skipped");
  });
  t("okuma 3: transkriptte saatle başlayan satır zamanları bozmaz", () => {
    const ss = A('parseTranscript("0:01\\nWe start early.\\n0:05\\n7:30 is normal for us.\\n0:12\\nThen we meet.").chapters[0].sentences');
    const hit = ss.find((s) => s.text.includes("7:30 is normal"));
    assert(hit, "7:30 kept in text");
    eq(hit.t, 5, "kept original timestamp");
  });
  t("okuma 4: PDF'te aynı sayfadaki iki bölüm tekleştirilir, metin tekrarlanmaz", () => {
    const page = (k) => Array.from({ length: 12 }, (_, i) => `Page ${k} line ${i} tells more about the old city and its river.`);
    const pages = [1, 2, 3, 4].map(page);
    const out = A(`bookChapters(${JSON.stringify(pages)}, [{ title: "Introduction", page: 0 }, { title: "Method", page: 1 }, { title: "Data", page: 1 }, { title: "Results", page: 2 }])`);
    eq(out.length, 3, "merged same-page marks");
    eq(out[1].title, "Method · Data", "combined title");
  });
  t("okuma 6: taranmış sayfada ikinci grup hata verirse ilk grup korunur", async () => {
    let n = 0;
    NET.override = (call) => {
      if (call.kind !== "transcribe") return null;
      n++;
      if (n === 2) return { status: 400, message: "bad" };
      return { text: "First ten pages." };
    };
    try {
      const res = await A('transcribe(Array.from({ length: 20 }, () => new Blob(["x"], { type: "image/jpeg" })), (a) => { window.__tDone = a; })');
      eq(res, "First ten pages.", "first batch preserved");
      eq(A("window.__tDone"), 10, "progress reflects first batch");
    } finally {
      NET.override = null;
      A("delete window.__tDone");
    }
    noScriptErrors();
  });
  t("okuma 7: kart kapansa bile ödenen kelime cevabı saklanır, yeniden sorulmaz", async () => {
    mkText("t-o7", ["The glacier moved slowly toward the valley."]);
    A('openDoc(byId("t-o7"))');
    const before = NET.calls.length;
    NET.delayMs = 120;
    try {
      A("tapWord(1)");
      A("closeCard()");
      await waitFor(() => A('byId("t-o7").units.length === 1'), "unit saved in background");
    } finally {
      NET.delayMs = 0;
    }
    eq(NET.calls.length - before, 1, "one request");
    A("tapWord(1)");
    await wait(50);
    eq(NET.calls.length - before, 1, "no second request on retap");
    A("closeCard()");
    noScriptErrors();
  });
  t("okuma 8: phrasal verb cevabı farklı lemma dönse de yeniden ödenmez", async () => {
    mkText("t-o8", ["He turned the old radio off before dinner."], { phrasal: [{ text: "turned off", lemma: "turn off" }] });
    A('openDoc(byId("t-o8"))');
    const before = NET.calls.length;
    NET.override = (call) => call.kind === "lookup" ? { text: JSON.stringify({ text: "turned off", lemma: "turn something off", type: "phrasal", forms: ["turned off"], def: "stop a machine", tr: "kapatmak", cefr: "A2", sentence_tr: "x" }) } : null;
    try {
      A("tapWord(1)");
      await waitFor(() => A('byId("t-o8").units.length === 1'), "phrasal saved");
      A("closeCard()");
      A("tapWord(1)");
      await wait(50);
      A("closeCard()");
      eq(NET.calls.length - before, 1, "only one lookup for phrasal verb");
    } finally {
      NET.override = null;
    }
    noScriptErrors();
  });
  t("okuma 14: yarıda kesilen akış (stop_reason yok / max_tokens) hata verir", async () => {
    try {
      NET.override = () => ({ text: "yarım", stop: null });
      await rejects(A('state.sample("hi")'), "network", "missing stop_reason");
      NET.override = () => ({ text: "yarım", stop: "max_tokens" });
      await rejects(A('state.sample("hi")'), "cut", "max_tokens");
    } finally {
      NET.override = null;
    }
    noScriptErrors();
  });
  t("okuma 15: 'constructor' kelimesi prototiple çakışmadan Defter'e eklenir", () => {
    A('nbAdd({ lemma: "constructor", text: "constructor", tr: "yapıcı", def: "a builder", cefr: "B2", type: "word", forms: ["constructor"] }, { id: "t-o15", title: "T", kind: "text" }, "Each new constructor builds a car.", false)');
    eq(A('Object.hasOwn(state.nb.words, "constructor")'), true, "own property added");
    eq(A('state.nb.words.constructor.tr'), "yapıcı", "meaning stored");
    eq(A('nbMatch("toString")'), null, "prototype method ignored");
    noScriptErrors();
  });
});
