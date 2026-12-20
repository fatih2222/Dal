// Cloze (fill-in-the-blank) review card and its settings switch. All offline.
"use strict";

suite("Tekrar: boşluk doldurma kartı", (t) => {
  t("çekimli cümleyle boşluk kartı: ipucu, gösterince tamamlanan cümle ve Bildim ile ilerleme", async () => {
    await loadApp();
    const nb = A("state.nb.words"), today = A("today")();
    nb.establish = {
      key: "establish",
      lemma: "establish",
      forms: ["established"],
      tr: "kurmak",
      def: "to start or create",
      sentence: "The town was established in 1820.",
      docs: [],
      seenIn: [],
      seen: 1,
      enc: 1,
      status: "new",
      lastAt: Date.now(),
      recall: { n: 1, streak: 1, okDates: [], due: today },
    };
    A("startReview()");
    await waitFor(() => Q("#review .rvq"), "cloze prompt shown");
    eq(Q("#review .rvq").textContent, "Boşluğa hangi kelime gelir?");
    const blank = Q("#review .rvsent.cloze .blank");
    assert(blank, "blank shown");
    assert(Q("#review .rvhint").textContent.includes("kurmak"), "tr hint shown");
    assert(!Q("#review .rvcard > .rvword"), "no top lemma before reveal");
    eq(W.getComputedStyle(Q("#review .rvans")).visibility, "hidden", "answer hidden before reveal");

    const showBtn = QA("#review button").find((b) => b.textContent === "Kelimeyi göster");
    assert(showBtn, "reveal button shown");
    showBtn.click();

    eq(W.getComputedStyle(Q("#review .rvans")).visibility, "visible", "answer shown");
    eq(Q("#review .rvans .rvword").textContent, "establish", "lemma shown inside .rvans");
    const mark = Q("#review .rvsent.cloze mark.trm");
    assert(mark && mark.textContent === "established", "blank replaced with matched form");

    const yesBtn = QA("#review .rvgrade button").find((b) => b.textContent === "Bildim");
    eq(W.document.activeElement, yesBtn, "focus moved to Bildim");
    yesBtn.click();

    await waitFor(() => Q("#review .rvtoday"), "finished session");
    assert(nb.establish.recall.due > today, "due moved forward");
    delete nb.establish;
    A("saveNb()");
    noScriptErrors();
  });

  t("cümlesi olmayan kelime klasik kart olarak açılır", async () => {
    const nb = A("state.nb.words"), today = A("today")();
    nb.nosent = {
      key: "nosent",
      lemma: "nosent",
      tr: "anlam",
      docs: [],
      seenIn: [],
      seen: 1,
      enc: 1,
      status: "new",
      lastAt: Date.now(),
      recall: { n: 1, streak: 1, okDates: [], due: today },
    };
    A("startReview()");
    await waitFor(() => Q("#review .rvcard"), "card shown");
    assert(!Q("#review .rvq"), "not cloze");
    assert(QA("#review button").some((b) => b.textContent.includes("Anlamını göster")), "classic reveal button");
    A("endReview()");
    delete nb.nosent;
    A("saveNb()");
    noScriptErrors();
  });

  t("settings.cloze = false iken cümle olsa bile klasik kart açılır", async () => {
    const nb = A("state.nb.words"), today = A("today")();
    nb.establish = {
      key: "establish",
      lemma: "establish",
      forms: ["established"],
      tr: "kurmak",
      sentence: "The town was established in 1820.",
      docs: [],
      seenIn: [],
      seen: 1,
      enc: 1,
      status: "new",
      lastAt: Date.now(),
      recall: { n: 1, streak: 1, okDates: [], due: today },
    };
    A("state.settings.cloze = false");
    A("startReview()");
    await waitFor(() => Q("#review .rvcard"), "card shown");
    assert(!Q("#review .rvq"), "not cloze when disabled");
    assert(QA("#review button").some((b) => b.textContent.includes("Anlamını göster")), "classic reveal button");
    A("endReview()");
    delete A("state.settings").cloze;
    delete nb.establish;
    A("saveNb()");
    noScriptErrors();
  });

  t("Ayarlar'da #clozeSw anahtarı ayarı ve aria-pressed değerini değiştirir", async () => {
    delete A("state.settings").cloze;
    A("openSettings()");
    await waitFor(() => Q("#clozeSw"), "cloze switch drawn");
    eq(Q("#clozeSw").getAttribute("aria-pressed"), "true", "default on");
    Q("#clozeSw").click();
    eq(A("state.settings.cloze"), false, "turned off");
    eq(Q("#clozeSw").getAttribute("aria-pressed"), "false");
    Q("#clozeSw").click();
    eq(A("state.settings.cloze"), true, "turned on");
    eq(Q("#clozeSw").getAttribute("aria-pressed"), "true");
    delete A("state.settings").cloze;
    A("saveSettings()");
    A("closeSettings()");
    noScriptErrors();
  });
});
