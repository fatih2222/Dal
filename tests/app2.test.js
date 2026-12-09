// Dal 2.0 (agent D): daily goal and streak, first-run tour, settings groups, undo toast, home retry.
// Same style as flows.test.js; needs harness.js. Wire it into tests/run.html after flows.test.js.
"use strict";

suite("2.0 D: seri ve günlük hedef", (t) => {
  const day = (n) => A(`addDays(today(), ${n})`);
  t("seri: ardışık günler sayılır; bugün boşsa dünden geriye bakılır", async () => {
    await loadApp();
    const st = A("state");
    st.library = []; st.nb.log = [];
    eq(A("streakInfo().n"), 0, "no activity");
    st.nb.log = [{ d: day(-1), k: "a", ok: true, g: 2 }, { d: day(-2), k: "b", ok: true, g: 2 }, { d: day(-4), k: "c", ok: true, g: 2 }];
    eq(A("streakInfo().n"), 2, "yesterday and the day before");
    eq(A("streakInfo().today"), false, "today not active yet");
    st.nb.log.push({ d: day(0), k: "d", ok: true, g: 2 });
    eq(A("streakInfo().n"), 3, "today joins");
    eq(A("streakInfo().today"), true);
  });
  t("bitirilen metin de günü sayar; geri alınca finishedAt silinir", async () => {
    const st = A("state");
    st.nb.log = [];
    st.library = [{ kind: "text", id: "tx1", title: "X", paragraphs: ["a b c."], units: [], terms: [], phrasal: [], translations: {}, simplified: {}, sentTr: {}, structure: {}, sentHelps: [], finished: true, finishedAt: Date.now(), taps: [], createdAt: Date.now() }];
    eq(A("streakInfo().n"), 1);
    eq(A("dailyProgress().texts"), 1);
    // "Bitirmeyi geri al": the text is no longer finished and its finish day is gone, so the day does not count.
    A('openDoc(byId("tx1"))');
    await waitFor(() => visible("reader"), "reader");
    const ub = QA("#article .endsec .acts button").find((b) => b.textContent === "Bitirmeyi geri al");
    assert(ub, "undo-finish button");
    ub.click();
    eq(A('byId("tx1").finished'), false, "not finished");
    eq(A('byId("tx1").finishedAt'), undefined, "finishedAt deleted");
    eq(A("dailyProgress().texts"), 0, "no longer counts for today");
    eq(A("streakInfo().n"), 0, "streak back");
    st.library = [];
  });
  t("hedef: kelime sayısı mevcut kelimeleri geçmez; bir metin her hedefi tamamlar", async () => {
    const st = A("state");
    st.library = []; st.nb.words = {}; st.nb.log = [];
    A("setGoal('words', 10)");
    let g = A("dailyProgress()");
    eq(g.kind, "text", "no words to review: reading one text is the goal"); eq(g.target, 1); eq(g.done, false);
    st.library = [{ kind: "text", id: "tx2", title: "Y", paragraphs: ["a."], finished: true, finishedAt: Date.now(), taps: [], createdAt: Date.now() }];
    g = A("dailyProgress()");
    eq(g.done, true, "a finished text completes the goal");
    st.library = [];
    st.nb.log = [{ d: day(0), k: "w1", ok: true, g: 2 }, { d: day(0), k: "w1", ok: true, g: 2 }, { d: day(0), k: "w2", ok: false, g: 0 }];
    g = A("dailyProgress()");
    eq(g.reviewed, 2, "distinct words");
    eq(g.done, true, "everything available was reviewed");
    A("setGoal('off')");
    eq(A("dailyProgress().kind"), "off");
    eq(A("state.settings.goal.kind"), "off", "saved in settings");
  });
  t("ana ekranda seri satırı görünür ve Ayarlar'da hedef seçenekleri var", async () => {
    A("setGoal('words', 5)");
    A('show("home")');
    assert(!Q("#daily").hidden, "daily row shown");
    assert(/seri/.test(Q("#daily").getAttribute("aria-label")), "accessible label");
    A("openSettings()");
    await waitFor(() => Q("#settings").classList.contains("open"), "settings open");
    const chips = QA("#goalRow .chip");
    eq(chips.length, 5, "five goal choices");
    eq(chips.filter((c) => c.getAttribute("aria-pressed") === "true").length, 1, "one selected");
    chips[1].click();
    eq(A("state.settings.goal.n"), 10);
    A("closeSettings()");
  });
  t("hedef tamamlanınca kutlama bir kez gösterilir", async () => {
    const st = A("state");
    st.nb.words = {}; st.nb.log = []; st.settings.goalDay = null;
    st.library = [{ kind: "text", id: "tx3", title: "Z", paragraphs: ["a."], finished: true, finishedAt: Date.now(), taps: [], createdAt: Date.now() }];
    A("dailyReward()");
    assert(Q("#cele"), "celebration shown");
    eq(A("state.settings.goalDay"), A("today()"));
    Q("#cele").remove();
    A("dailyReward()");
    assert(!Q("#cele"), "not again the same day");
    st.library = [];
  });
});

suite("2.0 D: ilk açılış turu", (t) => {
  t("testte kendiliğinden açılmaz; ?onb ile veri yokken açılır ve anahtarsız geçilebilir", async () => {
    await loadApp();
    assert(!Q(".onb"), "no tour in plain test mode");
    await loadApp({ query: "onb" });
    await waitFor(() => Q(".onb"), "tour opened");
    eq(Q(".onb").getAttribute("role"), "dialog");
    QA(".onb .acts button").find((b) => b.textContent === "Başlayalım").click();
    assert(Q(".onb #onbTitle").textContent.includes("anahtar"), "key step");
    // Empty key: a message, no dead end.
    QA(".onb .acts button").find((b) => b.textContent === "Kaydet ve devam").click();
    assert(Q(".onb .onbmsg").textContent.length > 0, "message for empty key");
    QA(".onb .acts button").find((b) => b.textContent === "Şimdilik atla").click();
    assert(Q(".onb #onbTitle").textContent.includes("Seviyeni"), "placement step");
    QA(".onb .acts button").find((b) => b.textContent.startsWith("Şimdilik")).click();
    assert(!Q(".onb"), "tour closed");
    eq(A("state.settings.onboarded"), true);
    eq(A("curView()"), "home", "app usable without a key");
    assert(!Q("#noSample").hidden, "no-key notice with next step still shown");
  });
  t("geri tuşu turu atlar ve bir daha açılmaz", async () => {
    await loadApp({ query: "onb", fresh: true });
    await waitFor(() => Q(".onb"), "tour opened");
    A("goBack()");
    await waitFor(() => !Q(".onb"), "closed by back");
    eq(A("state.settings.onboarded"), true);
    eq(A("onbShouldShow()"), false);
  });
  t("anahtar girilince son adıma geçer; verisi olan kullanıcıya gösterilmez", async () => {
    await loadApp({ query: "onb", fresh: true });
    await waitFor(() => Q(".onb"), "tour opened");
    QA(".onb .acts button").find((b) => b.textContent === "Başlayalım").click();
    Q(".onb .onbkey").value = "sk-ant-test-fake";
    QA(".onb .acts button").find((b) => b.textContent === "Kaydet ve devam").click();
    assert(Q(".onb #onbTitle").textContent.includes("Seviyeni"), "next step after saving");
    eq(W.localStorage.getItem("dal-api-key-test"), "sk-ant-test-fake");
    A("onbClose()");
    A("state").settings.onboarded = false;
    W.localStorage.removeItem("dal-api-key-test");
    A("state").nb.words.zz = { key: "zz", lemma: "zz" };
    eq(A("onbShouldShow()"), false, "has data");
    delete A("state").nb.words.zz;
    W.localStorage.removeItem("dal-api-key-test");
  });
});

suite("2.0 D: ayarlar, geri alma, boş ekran", (t) => {
  t("ayarlar bölümleri: Okuma, Tekrar, Görünüm, Veri, API; her birinde açıklama", async () => {
    await loadApp();
    const heads = QA("#settings .setsec h3").map((h) => h.textContent);
    ["Okuma", "Tekrar ve günlük hedef", "Görünüm", "Veri ve yedek", "API anahtarı"].forEach((h) => assert(heads.includes(h), "section " + h));
    QA("#settings .setsec").forEach((s) => assert(s.querySelector(".hint"), "helper text in " + s.querySelector("h3").textContent));
  });
  t("anahtarsız ana ekran: açıklayıcı uyarı ve 'Anahtarı gir' düğmesi", async () => {
    assert(!Q("#noSample").hidden, "notice");
    assert(Q("#noSample").textContent.includes("Defter"), "says what still works");
    Q("#noSampleOpen").click();
    await waitFor(() => Q("#settings").classList.contains("open"), "settings open");
    A("closeSettings()");
  });
  t("tek geri al çubuğu: yenisi eskisini değiştirir, eskisinin bekleyen işi yapılır", async () => {
    let c1 = 0, c2 = 0, u1 = 0;
    A("toastUndo")("bir", () => { u1++; }, 7000, () => { c1++; });
    A("toastUndo")("iki", () => {}, 7000, () => { c2++; });
    eq(QA("#utoast").length, 1, "one bar");
    eq(c1, 1, "replaced one committed");
    eq(u1, 0, "not undone");
    eq(c2, 0, "current one still pending");
    W.document.dispatchEvent(new W.Event("visibilitychange"));
    eq(c2, 0, "visible page: nothing yet");
    A("commitUndo()");
    eq(c2, 1, "commit once");
    eq(Q("#utoast"), null, "bar gone");
    A("commitUndo()");
    eq(c2, 1, "not twice");
  });
  t("Defter'den kelime silinince 'Geri al' ile geri gelir", async () => {
    const st = A("state");
    st.nb.words.zzundo = { key: "zzundo", lemma: "zzundo", tr: "deneme", status: "new", firstAt: Date.now(), lastAt: Date.now(), docs: [], recall: { n: 0, streak: 0, okDates: [], due: A("today()") } };
    A('show("notebook")'); A("renderNotebook()");
    A("toastUndo")("sildi", () => { st.nb.words.zzundo2 = true; });
    assert(Q("#utoast"), "undo toast");
    Q("#utoast .linkbtn").click();
    eq(st.nb.words.zzundo2, true, "undo callback ran");
    assert(!Q("#utoast"), "toast gone");
    delete st.nb.words.zzundo; delete st.nb.words.zzundo2;
  });
  t("boş Defter nasıl dolacağını anlatır ve okumaya götürür", async () => {
    A("state").nb.words = {};
    A('show("notebook")'); A("renderNotebook()");
    const e = Q("#notebook .empty.teach");
    assert(e, "teaching empty state");
    e.querySelector("button").click();
    eq(A("curView()"), "home");
  });
  t("üretim hatasında ana ekranda 'Tekrar dene' düğmesi çıkar", async () => {
    setKey();
    A('show("home")');
    A("showHomeNotice")("Bir sorun oldu.", () => { A("state").__retried = true; });
    const b = Q("#homeNotice .acts button");
    assert(b && b.textContent === "Tekrar dene", "retry button");
    b.click();
    eq(A("state.__retried"), true);
    assert(!Q("#homeNotice"), "notice removed on retry");
  });
});
