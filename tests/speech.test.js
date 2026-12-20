// Read-aloud (Web Speech) tests with a fake speechSynthesis. All offline.
"use strict";

suite("Sesli okuma (Web Speech)", (t) => {
  let origSynth = null, origUtt = null, hadSynth = false, hadUtt = false;
  let voices = [], spoken = [], cancels = 0, timers = [];

  function installFakeSpeech(w) {
    hadSynth = "speechSynthesis" in w;
    hadUtt = "SpeechSynthesisUtterance" in w;
    origSynth = w.speechSynthesis;
    origUtt = w.SpeechSynthesisUtterance;
    voices = [
      { name: "Test US", lang: "en-US", voiceURI: "t-us" },
      { name: "Test TR", lang: "tr-TR", voiceURI: "t-tr" },
    ];
    spoken = [];
    cancels = 0;
    timers = [];
    w.SpeechSynthesisUtterance = function FakeUtterance(text) {
      this.text = text;
      this.lang = "";
      this.voice = null;
      this.rate = 1;
      this.onend = null;
      this.onboundary = null;
    };
    Object.defineProperty(w, "speechSynthesis", { configurable: true, writable: true, value: {
      getVoices: () => voices,
      speak: (u) => {
        spoken.push(u);
        const id = setTimeout(() => { if (typeof u.onend === "function") u.onend(); }, 80);
        timers.push(id);
      },
      cancel: () => {
        cancels++;
        timers.forEach(clearTimeout);
        timers = [];
      },
      addEventListener: () => {},
    } });
  }

  function restoreFakeSpeech(w) {
    delete w.speechSynthesis; // the own fake goes; the browser's getter on Window.prototype is back
    if (hadUtt) w.SpeechSynthesisUtterance = origUtt;
    else delete w.SpeechSynthesisUtterance;
  }

  t("ttsVoices yalnız İngilizce sesleri döndürür; ttsVoice t-us seçer", async () => {
    await loadApp();
    installFakeSpeech(W);
    const vs = A("ttsVoices()");
    eq(vs.length, 1, "only English voice");
    eq(vs[0].voiceURI, "t-us");
    eq(A("ttsVoice().voiceURI"), "t-us");
    noScriptErrors();
  });

  t("kelime kartında .ttsbtn görünür ve tıklanınca lemma'yı okur", async () => {
    A(`openDoc({
      id: "tts-doc", kind: "text", title: "Read Aloud Test",
      paragraphs: ["First sentence is here. Second sentence follows."],
      units: [{ text: "sentence", lemma: "sentence", type: "word", forms: ["sentence"], def: "a group of words", tr: "cümle", cefr: "A2" }],
      terms: [], phrasal: [], translations: {}, simplified: {}, sentTr: {}, structure: {}, sentHelps: [], taps: [], finished: false, createdAt: Date.now()
    })`);
    await waitFor(() => W.document.body.dataset.view === "reader", "reader open");
    A("state.settings.ttsRate = 1.1");
    A("state.active = { k: 0, i: 1, s: 0 }; renderCard(); openCard();");
    const btn = await waitFor(() => Q("#front .ttsbtn"), "card ttsbtn");
    spoken = [];
    btn.click();
    eq(spoken.length, 1, "spoken once");
    eq(spoken[0].text, "sentence");
    eq(spoken[0].lang, "en-US");
    near(spoken[0].rate, 1.1, 0.001, "saved rate");
    A("closeCard()");
    noScriptErrors();
  });

  t("okuyucuda Sesli oku cümleleri sırayla okur ve durdurulabilir", async () => {
    const startBtn = QA("#abActs .abtn").find((b) => b.getAttribute("aria-label") === "Sesli oku");
    assert(startBtn, "Sesli oku button exists");
    spoken = [];
    const cancelsBefore = cancels;
    startBtn.click();
    await waitFor(() => Q("#article .s.speaking"), "first sentence speaking");
    eq(Q("#article .s.speaking").textContent.trim(), "First sentence is here.");
    const stopBtn = QA("#abActs .abtn").find((b) => b.getAttribute("aria-label") === "Okumayı durdur");
    assert(stopBtn, "button switched to Okumayı durdur");
    await waitFor(() => spoken.length >= 2, "moved to second sentence after onend");
    eq(Q("#article .s.speaking").textContent.trim(), "Second sentence follows.");
    stopBtn.click();
    assert(cancels > cancelsBefore, "cancel called on stop");
    eq(QA("#article .s.speaking").length, 0, "no speaking class after stop");
    assert(QA("#abActs .abtn").find((b) => b.getAttribute("aria-label") === "Sesli oku"), "button back to Sesli oku");
    noScriptErrors();
  });

  t("İngilizce ses yokken kartta ve üst çubukta dinle düğmesi gizlenir", async () => {
    voices = [];
    A("setAppbar('reader')");
    assert(!QA("#abActs .abtn").find((b) => b.getAttribute("aria-label") === "Sesli oku"), "no Sesli oku button");
    A("state.active = { k: 0, i: 1, s: 0 }; renderCard(); openCard();");
    eq(Q("#front .ttsbtn"), null, "no .ttsbtn on card");
    A("closeCard()");
    voices = [
      { name: "Test US", lang: "en-US", voiceURI: "t-us" },
      { name: "Test TR", lang: "tr-TR", voiceURI: "t-tr" },
    ];
    noScriptErrors();
  });

  t("ayarlar #ttsBox ses seçimi ve hız çiplerini gösterir, 1,2× kaydeder", async () => {
    A("openSettings()");
    await waitFor(() => Q("#ttsBox #ttsVoice"), "voice select drawn");
    const opts = QA("#ttsBox #ttsVoice option");
    eq(opts.length, 1, "one English voice option");
    eq(opts[0].value, "t-us");
    const chips = QA("#ttsBox .seg .chip");
    eq(chips.length, 3, "three speed chips");
    const fast = chips.find((c) => c.textContent === "1,2×");
    assert(fast, "1,2× chip exists");
    fast.click();
    eq(A("state.settings.ttsRate"), 1.2, "ttsRate saved as 1.2");
    A("closeSettings()");
    restoreFakeSpeech(W);
    noScriptErrors();
  });
});
