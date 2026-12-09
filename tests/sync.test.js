// Merge a backup from another device (tablet → phone): "Başka cihazdan birleştir". Nothing local is deleted or replaced wholesale.
"use strict";

suite("Cihazlar arası birleştirme (2026-12)", (t) => {
  const btn = (root, text) => QA(root + " button").find((b) => b.textContent === text);
  const setFile = (input, text, name) => {
    const dt = new W.DataTransfer();
    dt.items.add(new W.File([text], name || "dal-yedek.json", { type: "application/json" }));
    input.files = dt.files;
    input.dispatchEvent(new W.Event("change", { bubbles: true }));
  };
  const openSettingsPanel = async () => { A("openSettings()"); await waitFor(() => Q("#settings").classList.contains("open"), "settings open"); };
  const stub = () => W.eval("window.__dl = []; downloadFile = (n, t) => { window.__dl.push({ n, t }); }; window.__reloaded = 0; reloadPage = () => { window.__reloaded++; };");
  const word = (key, o) => Object.assign({ key, lemma: key, firstAt: 1000, docs: [], seenIn: [], seen: 0, enc: 0, tr: "", def: "", type: "word", forms: [key], guess: false }, o || {});
  const rec = (o) => Object.assign({ n: 0, streak: 0, okDates: [], due: "2026-12-30" }, o || {});
  const nb = (words, log, sv) => ({ kind: "notebook", words, sv: sv == null ? 2 : sv, log: log || [] });
  const vid = (id, videoId, o) => Object.assign({ kind: "video", id, videoId, title: "V " + id, chapters: [], timed: false, createdAt: 100, pos: 0, dur: 600 }, o || {});
  const lines = (n) => [{ title: "", start: 0, sentences: Array.from({ length: n }, (_, i) => ({ t: i * 3, text: "Line number " + i + " of the lesson." })) }];
  const file = (docs) => JSON.stringify({ app: "dal", format: 1, exportedAt: "2026-12-09T10:00:00Z", docs: docs.map(([id, data]) => ({ id, data })) });
  const plan = (local, remote) => JSON.parse(A("JSON.stringify(mergePlan(" + JSON.stringify(local.map(([id, data]) => ({ id, data }))) + "," + JSON.stringify(remote.map(([id, data]) => ({ id, data }))) + "))"));
  const wr = (p, id) => (p.writes.find((e) => e.id === id) || {}).data;

  t("kurallar: yeni kelime eklenir, yerel kelime ve anlam korunur", async () => {
    await loadApp();
    const local = [["notebook", nb({ mine: word("mine", { tr: "benim", recall: rec() }) })]];
    const remote = [["notebook", nb({ pear: word("pear", { tr: "armut", recall: rec({ n: 1, streak: 1, lastAt: 5 }) }) })]];
    const p = plan(local, remote);
    eq(p.counts.newWords, 1); eq(p.counts.updWords, 0);
    const m = wr(p, "notebook");
    assert(m.words.mine && m.words.pear, "both words");
    eq(m.words.mine.tr, "benim"); eq(m.words.pear.tr, "armut"); eq(m.sv, 2);
  });
  t("aynı kelime: yerel anlam kalır (boşsa uzaktan dolar), kaynaklar birleşir, uzaktaki daha yeni tekrar kazanır, kayıtlar birleşir", async () => {
    const local = [["notebook", nb({
      apple: word("apple", { tr: "elma", def: "", docs: ["d1"], seenIn: ["d1"], forms: ["apple"], examples: ["Local one."], sentence: "An apple.", enc: 2, firstAt: 900, recall: rec({ n: 1, streak: 1, okDates: ["2026-12-01"], due: "2026-12-05", lastAt: 1000 }) }),
    }, [{ d: "2026-12-01", k: "apple", ok: true, g: 2 }])]];
    const remote = [["notebook", nb({
      apple: word("apple", { tr: "yanlış", def: "a fruit", docs: ["d1", "d2"], seenIn: ["d2"], forms: ["apple", "apples"], examples: ["Remote one."], sentence: "I ate an apple.", enc: 3, firstAt: 500, recall: rec({ n: 2, streak: 2, okDates: ["2026-12-08"], due: "2026-12-20", lastAt: 2000 }) }),
    }, [{ d: "2026-12-01", k: "apple", ok: true, g: 2 }, { d: "2026-12-08", k: "apple", ok: true, g: 2 }])]];
    const p = plan(local, remote);
    eq(p.counts.newWords, 0); eq(p.counts.updWords, 1); eq(p.counts.logs, 1, "only the new answer");
    const m = wr(p, "notebook"), w = m.words.apple;
    eq(w.tr, "elma", "local meaning kept"); eq(w.def, "a fruit", "empty one filled");
    eq(w.recall.due, "2026-12-20", "newer review wins"); eq(w.recall.n, 2); eq(w.recall.streak, 2);
    eq(w.recall.okDates.join(), "2026-12-01,2026-12-08");
    eq(w.docs.join(), "d1,d2"); eq(w.seenIn.join(), "d1,d2"); eq(w.forms.join(), "apple,apples");
    eq(w.firstAt, 500, "earliest first date"); eq(w.enc, 3);
    assert(w.examples.includes("Local one.") && w.examples.includes("Remote one."), "examples joined: " + w.examples);
    eq(m.log.length, 2);
    // The other way round: the local review is newer, so it stays.
    const q = plan(remote, local);
    eq(wr(q, "notebook").words.apple.recall.due, "2026-12-20", "same: the newer review wins whichever side it is on");
    const loc2 = [["notebook", nb({ apple: word("apple", { recall: rec({ n: 3, streak: 3, due: "2027-01-10", lastAt: 9000 }) }) })]];
    const q2 = plan(loc2, remote);
    eq(q2.counts.updWords, 1, "history still joins");
    eq(wr(q2, "notebook").words.apple.recall.due, "2027-01-10", "local newer review stays");
  });
  t("kelime: aynı gün aynı cevap tek sayılır; eski sürüm (sv) Defter'i çevrilir; belge kimliği yönlendirmesi", async () => {
    const log = [{ d: "2026-12-01", k: "a", g: 1, ok: true }];
    const p = plan([["notebook", nb({}, log)]], [["notebook", nb({}, log.concat([{ d: "2026-12-01", k: "a", ok: true }]))]]);
    eq(p.counts.logs, 1, "an old entry without g is grade 2, a different answer");
    const p2 = plan([["notebook", nb({})]], [["notebook", nb({ old: word("old", { recall: rec({ n: 2, streak: 3, lastAt: 5 }) }) }, [], 1)]]);
    eq(wr(p2, "notebook").words.old.recall.streak, 2, "sv 1 step converted");
  });
  t("belgeler: yeni video/metin/kitap eklenir; aynı kimlikte yerelde etkinlik fazlaysa yerel kalır; ayar, anlık görüntü, hata kaydı alınmaz", async () => {
    const local = [
      ["t1", { kind: "text", id: "t1", title: "L", createdAt: 1, openedAt: 500, taps: [{ key: "w:a", idx: [1] }] }],
      ["settings", { kind: "settings", goal: 5 }],
    ];
    const remote = [
      ["t1", { kind: "text", id: "t1", title: "R", createdAt: 1, openedAt: 100, taps: [] }],
      ["t2", { kind: "text", id: "t2", title: "New text", createdAt: 2, taps: [] }],
      ["t3", { kind: "text", id: "t3", importId: "b1", title: "Part", createdAt: 3 }],
      ["b1", { kind: "import", id: "b1", title: "Book", createdAt: 3, text: "x".repeat(1000) }],
      ["v1", vid("v1", "AAAAAAAAAAA", { chapters: lines(5), timed: true })],
      ["settings", { kind: "settings", goal: 99, apiKey: "sk-ant-leak" }],
      ["s1", { kind: "snapshot", at: 1 }],
      ["e", { kind: "errlog", items: [] }],
    ];
    const p = plan(local, remote);
    eq(p.counts.texts, 1, "one text (a book part is not counted)"); eq(p.counts.books, 1); eq(p.counts.videos, 1); eq(p.counts.textsUpd, 0);
    ["t2", "t3", "b1", "v1"].forEach((id) => assert(wr(p, id), id + " written"));
    ["t1", "settings", "s1", "e"].forEach((id) => assert(!wr(p, id), id + " not written"));
    assert(!JSON.stringify(p).includes("sk-ant-leak"), "key never in the plan");
    // A clearly more recent remote copy that kept every tap replaces the local one.
    const p2 = plan([["t1", { kind: "text", id: "t1", title: "L", openedAt: 10, taps: [] }]], [["t1", { kind: "text", id: "t1", title: "R", openedAt: 99, taps: [] }]]);
    eq(p2.counts.textsUpd, 1); eq(wr(p2, "t1").title, "R");
  });
  t("video: aynı videoId başka kimlikle tekrar eklenmez; konum büyük olan, yazı yalnız yerelde yoksa gelir; kelimenin video bağlantısı yerel kimliğe döner", async () => {
    const local = [["vL", vid("vL", "SAMEVIDEO01", { pos: 10, chapters: [], timed: false })], ["notebook", nb({})]];
    const remote = [
      ["vR", vid("vR", "SAMEVIDEO01", { pos: 200, chapters: lines(6), timed: true, raw: "raw" })],
      ["notebook", nb({ cat: word("cat", { docId: "vR", docs: ["vR"], video: { doc: "vR", vid: "SAMEVIDEO01", t: 20, end: 24 } }) })],
    ];
    const p = plan(local, remote);
    eq(p.counts.videos, 0); eq(p.counts.videosUpd, 1);
    assert(!wr(p, "vR"), "no second copy");
    const v = wr(p, "vL");
    eq(v.pos, 200); eq(v.timed, true); eq(v.chapters[0].sentences.length, 6);
    const w = wr(p, "notebook").words.cat;
    eq(w.docId, "vL"); eq(w.docs.join(), "vL"); eq(w.video.doc, "vL");
    // The local copy has its own timed transcript: it is kept; only the position moves.
    const local2 = [["vL", vid("vL", "SAMEVIDEO01", { pos: 300, chapters: lines(2), timed: true })]];
    const p2 = plan(local2, remote.slice(0, 1));
    eq(p2.counts.videosUpd, 0, "nothing to change"); assert(!wr(p2, "vL"), "untouched");
    // Same id and same videoId: the more recent side stays, position and finished never go back.
    const p3 = plan([["vL", vid("vL", "SAMEVIDEO01", { pos: 50, openedAt: 5 })]], [["vL", vid("vL", "SAMEVIDEO01", { pos: 20, openedAt: 9, finished: true })]]);
    eq(wr(p3, "vL").pos, 50); eq(wr(p3, "vL").finished, true);
  });

  // ----- through the screen: file → preview → confirm → reopen -----
  const apple = (extra) => word("apple", Object.assign({ tr: "elma", recall: rec({ n: 1, streak: 1, okDates: ["2026-12-01"], due: "2026-12-05", lastAt: 1000 }) }, extra));
  const backupFile = () => file([
    ["notebook", nb({
      apple: word("apple", { tr: "başka", def: "a fruit", recall: rec({ n: 2, streak: 2, okDates: ["2026-12-08"], due: "2026-12-20", lastAt: 2000 }) }),
      pear: word("pear", { tr: "armut", recall: rec({ n: 0, due: "2026-12-11" }) }),
    }, [{ d: "2026-12-08", k: "apple", ok: true, g: 2 }])],
    ["vT1", vid("vT1", "TABLETVID01", { chapters: lines(4), timed: true, title: "From tablet" })],
    ["vT2", vid("vT2", "PHONEVID001", { chapters: lines(4), timed: true, pos: 120 })],
    ["tt1", { kind: "text", id: "tt1", title: "Tablet text", createdAt: 7, taps: [], paragraphs: ["Hello."], units: [] }],
    ["bk1", { kind: "import", id: "bk1", title: "Tablet book", createdAt: 8 }],
    ["settings", { kind: "settings", goal: 99, apiKey: "sk-ant-leak" }],
  ]);

  t("ekran: dosya seçilince önizleme sayıları; onaydan önce hiçbir şey yazılmaz", async () => {
    await loadApp();
    A("flushSaves()"); await wait(1000); // the fresh app's own first saves must not land after the seeded ones
    const c = A("col()");
    await c.doc("notebook").set(nb({ apple: apple(), mine: word("mine", { tr: "benim", recall: rec() }) }, [{ d: "2026-12-01", k: "apple", ok: true, g: 2 }]));
    await c.doc("vP").set(vid("vP", "PHONEVID001", { pos: 5 }));
    await loadApp({ fresh: false });
    stub();
    await openSettingsPanel();
    assert(Q("#bkMerge") && Q("#bkBox").textContent.includes("Başka cihazdan birleştir"), "button present");
    assert(Q("#bkBox").textContent.includes("Telefondaki hiçbir şey silinmez"), "help text");
    setFile(Q("#bkMerge"), backupFile());
    await waitFor(() => btn("#bkCheck", "Birleştir"), "confirm button");
    const txt = Q("#bkCheck").textContent;
    assert(txt.includes("+1 yeni kelime, 1 kelimenin geçmişi güncellenecek, +1 video, +1 metin, +1 kitap"), txt);
    assert(txt.includes("1 videonun konumu ya da yazısı güncellenecek"), txt);
    assert(!!btn("#bkCheck", "Vazgeç"), "cancel");
    // Cancel: nothing was written.
    btn("#bkCheck", "Vazgeç").click();
    assert(Q("#bkCheck").hidden, "closed");
    const stored = (await A("col()").entries()).map((e) => e.id);
    assert(!stored.includes("tt1") && !stored.includes("vT1"), "nothing written before confirming");
    eq(W.__reloaded, 0);
  });
  t("ekran: birleştir → yeniden açılış; yerel veri duruyor, yenisi geldi, ayar ve API anahtarı alınmadı", async () => {
    setFile(Q("#bkMerge"), backupFile());
    const go = await waitFor(() => btn("#bkCheck", "Birleştir"), "confirm button");
    A("state").nb.words.mine.tr = "BOZUK"; // in memory only; must not be written over the merge
    go.click();
    await waitFor(() => W.__reloaded > 0, "reload asked", 8000);
    eq(A("state.frozen"), true, "nothing saved from memory meanwhile");
    A("saveNb()"); A("flushSaves()"); await wait(300);
    await loadApp({ fresh: false });
    const ws = A("state.nb.words");
    eq(Object.keys(ws).sort().join(), "apple,mine,pear");
    eq(ws.apple.tr, "elma", "local meaning kept"); eq(ws.apple.def, "a fruit"); eq(ws.apple.recall.due, "2026-12-20");
    eq(ws.apple.recall.okDates.length, 2); eq(ws.mine.tr, "benim"); eq(ws.pear.tr, "armut");
    eq(A("state.nb.log.length"), 2, "answers joined"); eq(A("state.nb.sv"), 2);
    const vs = A("state.videos");
    eq(vs.length, 2, "phone video + 1 new: " + vs.map((v) => v.id)); assert(!vs.some((v) => v.id === "vT2"), "same videoId not added twice");
    const vp = vs.find((v) => v.id === "vP");
    eq(vp.pos, 120); eq(vp.chapters[0].sentences.length, 4, "transcript came over");
    assert(vs.some((v) => v.id === "vT1"), "tablet video");
    assert(A("state.library").some((d) => d.id === "tt1"), "tablet text");
    eq(A("state.imports.length"), 1);
    eq(A("state.settings.goal") === 99, false, "settings not imported");
    const all = JSON.stringify(await A("col()").entries());
    assert(!all.includes("sk-ant-leak"), "API key text not stored");
    eq(W.localStorage.getItem("dal-api-key-test"), null, "key box untouched");
    noScriptErrors();
  });
  t("ekran: aynı dosya ikinci kez → yeni bir şey yok, düğme yok", async () => {
    stub();
    await openSettingsPanel();
    setFile(Q("#bkMerge"), backupFile());
    await waitFor(() => !Q("#bkCheck").hidden && Q("#bkCheck").textContent.includes("yeni bir şey yok"), "nothing new");
    assert(!btn("#bkCheck", "Birleştir"), "no merge button");
    eq(W.__reloaded, 0);
  });
  t("ekran: bozuk dosya, başka uygulama, yeni sürüm, boş yedek → Türkçe hata, düğme yok", async () => {
    const bad = (text, part) => {
      setFile(Q("#bkMerge"), text);
      return waitFor(() => Q("#bkCheck .err") && Q("#bkCheck").textContent.includes(part), part).then(() => assert(!btn("#bkCheck", "Birleştir"), "no button for " + part));
    };
    await bad("not json at all", "bozuk");
    await bad("{\"hello\": 1}", "Dal yedeği değil");
    await bad(JSON.stringify({ app: "dal", format: 99, docs: [] }), "daha yeni bir sürümüyle");
    await bad(JSON.stringify({ app: "dal", format: 1, docs: [{ id: "e", data: { kind: "errlog", items: [] } }] }), "boş");
    eq(W.__reloaded, 0);
  });
  t("ekran: başka pencerede açıkken (salt okunur) ve veri okunamadıysa reddediliyor", async () => {
    A("state").readOnly = true;
    setFile(Q("#bkMerge"), backupFile());
    await waitFor(() => Q("#bkCheck .err") && Q("#bkCheck").textContent.includes("başka bir pencerede"), "read-only refusal");
    assert(!btn("#bkCheck", "Birleştir"), "no button");
    A("state").readOnly = false;
    A("state").loadFailed = true;
    setFile(Q("#bkMerge"), backupFile());
    await waitFor(() => Q("#bkCheck .err") && Q("#bkCheck").textContent.includes("okunamadı"), "load-failed refusal");
    assert(!btn("#bkCheck", "Birleştir"), "no button");
    A("state").loadFailed = false;
    eq(W.__reloaded, 0);
  });
  t("Paylaş: paylaşılabiliyorsa dosya paylaşılır, yoksa indirilir", async () => {
    await loadApp({ fresh: false });
    stub();
    const nav = W.navigator, shared = [];
    const keep = [nav.share, nav.canShare];
    Object.defineProperty(nav, "share", { configurable: true, value: async (d) => { shared.push(d); } });
    Object.defineProperty(nav, "canShare", { configurable: true, value: (d) => !!(d && d.files && d.files.length) });
    await A("backupNow(true)");
    eq(shared.length, 1); eq(shared[0].files.length, 1); assert(/^dal-yedek-.*\.(json|txt)$/.test(shared[0].files[0].name), shared[0].files[0].name);
    eq(W.__dl.length, 0, "no download when shared");
    Object.defineProperty(nav, "canShare", { configurable: true, value: () => false });
    await A("backupNow(true)");
    eq(W.__dl.length, 1, "falls back to the download");
    Object.defineProperty(nav, "share", { configurable: true, value: keep[0] });
    Object.defineProperty(nav, "canShare", { configurable: true, value: keep[1] });
  });
  t("temizlik: birleştirme", async () => {
    frame.remove(); frame = null;
    await deleteTestDb();
    localStorage.removeItem("dal-api-key-test");
  });
});
