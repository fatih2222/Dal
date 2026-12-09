// Video area 2.0: guided add form (live link check, transcript preview), list filter / sort / mark done, delete with undo.
"use strict";

suite("Video 2.0: ekleme formu ve liste", (t) => {
  const click = (sel) => { const e = typeof sel === "string" ? Q(sel) : sel; assert(e, "element not found: " + sel); e.click(); return e; };
  const visible = (id) => Q("#" + id) && !Q("#" + id).hidden;
  const TR = "0:00\nWelcome to this short lesson about the ocean.\n0:04\nScientists study the deep sea with special machines.\n0:07\nThey discover strange animals that live in darkness.\nChapter 2: Climate\n0:15\nThe ocean absorbs a lot of heat from the atmosphere.\n0:21\nThis process affects weather all over the world.";
  const input = (sel, value, type = "input") => { Q(sel).value = value; Q(sel).dispatchEvent(new W.Event(type, { bubbles: true })); };
  const mk = (i, o) => Object.assign({ kind: "video", id: "w" + i, videoId: "WWWWWWWWWW" + i, title: "Lesson " + i, chapters: [{ title: "", start: 0, sentences: [{ t: 0, text: "Hello there my friend." }] }], timed: true, createdAt: 1000 + i, pos: 0, dur: 0 }, o || {});

  t("bağlantı kutusu: yazarken ipucu, bitince Türkçe hata; geçerli bağlantıda onay ve küçük resim kutusu", async () => {
    await loadApp();
    A("state.videos.length = 0");
    click('#tabs button[data-v="video"]');
    await waitFor(() => visible("video"));
    assert(Q("#vUrlInfo").hidden, "nothing for an empty field");
    input("#vUrl", "https://vimeo.com/12");
    assert(Q("#vUrlInfo").classList.contains("wait"), "only a hint while typing");
    input("#vUrl", "https://vimeo.com/12", "change");
    assert(Q("#vUrlInfo").classList.contains("bad") && Q("#vUrlInfo").textContent.includes("YouTube bağlantısına benzemiyor"), Q("#vUrlInfo").textContent);
    eq(Q("#vUrl").getAttribute("aria-invalid"), "true");
    input("#vUrl", "https://youtu.be/dQw4w9WgXcQ");
    assert(Q("#vUrlInfo").classList.contains("ok") && Q("#vUrlInfo").textContent.includes("bulundu"), Q("#vUrlInfo").textContent);
    assert(Q("#vUrlInfo .vthumb"), "thumbnail box");
    eq(Q("#vUrl").getAttribute("aria-invalid"), null);
    input("#vUrl", "https://www.youtube.com", "change");
    assert(Q("#vUrlInfo").textContent.includes("ana sayfası"), "front page explained");
    noScriptErrors();
  });
  t("transkript önizlemesi: cümle sayısı, zamanlı, süre, bölümler; boş ve okunamayan metin", async () => {
    input("#vTr", TR);
    await waitFor(() => !Q("#vPrev").hidden, "preview");
    const txt = Q("#vPrev").textContent;
    assert(txt.includes("5 cümle") && txt.includes("zamanlı") && txt.includes("0:21") && txt.includes("2 bölüm"), txt);
    assert(txt.includes("Welcome to this short lesson"), "sample of the first lines");
    assert(Q("#vPrev").classList.contains("warn"), "very short transcript is flagged");
    input("#vTr", "   \n  ");
    await waitFor(() => Q("#vPrev").hidden, "hidden when blank");
    input("#vTr", "0:01\n0:02\n0:03");
    await waitFor(() => Q("#vPrev").classList.contains("bad"), "unreadable");
    assert(Q("#vPrev").textContent.includes("Okunabilen cümle bulunamadı"));
    A("vFormClear()");
    assert(Q("#vPrev").hidden && Q("#vUrlInfo").hidden, "cleared with the form");
  });
  t("aynı video zaten listede: bağlantı kutusu uyarıyor", async () => {
    A("state.videos").push(mk(1, { videoId: "dQw4w9WgXcQ" }));
    input("#vUrl", "https://youtu.be/dQw4w9WgXcQ");
    assert(Q("#vUrlInfo").classList.contains("warn") && Q("#vUrlInfo").textContent.includes("zaten listende"), Q("#vUrlInfo").textContent);
    A("state.videos.length = 0");
    A("vFormClear()");
  });
  t("durum ve süzgeç: Hepsi / Devam eden / Biten; sıralama", async () => {
    const vs = A("state.videos");
    vs.push(mk(1, { pos: 0 }), mk(2, { pos: 120, dur: 600, openedAt: Date.now() - 86400000 }), mk(3, { pos: 596, dur: 600, openedAt: Date.now() - 2 * 86400000 }), mk(4, { finished: true, openedAt: Date.now() - 3 * 86400000 }));
    eq(A("vStatus(state.videos[0])"), "new");
    eq(A("vStatus(state.videos[1])"), "going");
    eq(A("vStatus(state.videos[2])"), "done", "within 15 s of the end");
    eq(A("vStatus(state.videos[3])"), "done", "marked");
    A("showVideos()");
    assert(!Q("#vidTools").hidden, "tools shown from 3 videos");
    eq(QA("#vidList li").length, 4);
    click('#vidFilter [data-f="going"]');
    eq(QA("#vidList li").length, 1);
    assert(Q("#vidList li").textContent.includes("Lesson 2") && Q("#vidList li").textContent.includes("Devam ediyor"));
    click('#vidFilter [data-f="done"]');
    eq(QA("#vidList li").map((li) => li.dataset.id).sort().join(","), "w3,w4");
    assert(Q("#vidList li .vbar i").style.width === "100%", "finished shows a full bar");
    click('#vidFilter [data-f="all"]');
    input("#vidSort", "title", "change");
    eq(QA("#vidList li")[0].dataset.id, "w1", "by title");
    input("#vidSort", "added", "change");
    eq(QA("#vidList li")[0].dataset.id, "w4", "newest added first");
    input("#vidSort", "recent", "change");
    eq(QA("#vidList li")[0].dataset.id, "w2", "last opened first");
    assert(QA("#vidList li")[0].textContent.includes("dün"), "last watched shown: " + QA("#vidList li")[0].textContent);
  });
  t("⋯ menüsü: Bitti olarak işaretle ve geri alma", async () => {
    Q('#vidList li[data-id="w2"] .vimore').click();
    QA(".vpop .vpi").find((b) => b.textContent === "Bitti olarak işaretle").click();
    eq(A("vById('w2').finished"), true);
    eq(A("vStatus(vById('w2'))"), "done");
    Q('#vidList li[data-id="w2"] .vimore').click();
    QA(".vpop .vpi").find((b) => b.textContent === "Yeniden izleniyor olarak işaretle").click();
    eq(A("vById('w2').finished"), false);
    eq(A("vStatus(vById('w2'))"), "going");
    // a finished video at its very end starts over when unmarked
    Q('#vidList li[data-id="w3"] .vimore').click();
    QA(".vpop .vpi").find((b) => b.textContent === "Yeniden izleniyor olarak işaretle").click();
    eq(A("vById('w3').pos"), 0);
  });
  t("silme: hemen siliniyor, 'Geri al' videoyu aynı yerine getiriyor", async () => {
    const before = A("state.videos.map((v) => v.id)");
    A("showVideos()");
    Q('#vidList li[data-id="w2"] .vimore').click();
    QA(".vpop .vpi").find((b) => b.textContent === "Sil").click();
    eq(A("state.videos.length"), 3);
    assert(Q("#utoast") && Q("#utoast").textContent.includes("Lesson 2"), "undo bar names the video");
    click("#utoast .linkbtn");
    eq(Q("#utoast"), null, "bar closed");
    eq(A("state.videos.length"), 4);
    await wait(900);
    assert((await A("col()").get()).docs.some((x) => x.data().id === "w2"), "restored video is in the database");
    eq(A("state.videos.map((v) => v.id)").join(","), before.join(","), "same place");
    assert(QA("#vidList li").some((li) => li.dataset.id === "w2"), "back in the list");
    // a second delete without undo really removes it
    Q('#vidList li[data-id="w2"] .vimore').click();
    QA(".vpop .vpi").find((b) => b.textContent === "Sil").click();
    await wait(300);
    const docs = (await A("col()").get()).docs.map((x) => x.data());
    assert(!docs.some((x) => x.id === "w2"), "gone from the database");
    A("state.videos.length = 0");
    A("renderVideos()");
    assert(!Q("#vidEmpty").hidden, "empty state teaches");
    assert(Q("#vidEmpty").textContent.includes("transkript"), "with steps");
    noScriptErrors();
  });
  t("eklerken: YouTube 'bulunamadı' derse ikinci basışta ekleniyor; kanal adı kaydediliyor", async () => {
    A("vFormClear()");
    NET.ytOverride = () => ({ status: 404, body: {} });
    try {
      input("#vUrl", "https://youtu.be/dQw4w9WgXcQ");
      input("#vTr", TR);
      click("#vGo");
      await waitFor(() => Q("#vMsg").textContent.includes("YouTube bu videoyu bulamadı"), "asks");
      eq(A("state.videos.length"), 0, "nothing saved yet");
      click("#vGo");
      await waitFor(() => A("state.videos.length") === 1, "saved on the second press");
    } finally { NET.ytOverride = null; }
    A("state.videos.length = 0");
    A("vFormClear()");
    noScriptErrors();
  });
  t("eklerken: oEmbed kanal adını veriyor", async () => {
    input("#vUrl", "https://youtu.be/dQw4w9WgXcQ");
    input("#vTr", TR);
    click("#vGo");
    await waitFor(() => A("state.videos.length") === 1, "saved");
    eq(A("state.videos[0].channel"), "Test Channel");
    A("showVideos()");
    assert(Q("#vidList li .vchan") && Q("#vidList li .vchan").textContent === "Test Channel", "channel in the list");
    noScriptErrors();
  });
});
