// P1 polish: haptics, skeletons, empty-state art, celebration. All offline.
"use strict";

suite("Cila: titreşim, iskelet, boş ekran, kutlama", (t) => {
  t("haptic: ayar açıkken titrer, kapalıyken ve destek yokken sessiz", async () => {
    await loadApp();
    const calls = [];
    W.navigator.vibrate = (p) => { calls.push(p); return true; };
    A("haptic('tap')");
    eq(calls.length, 1, "vibrated once");
    A("haptic('success')");
    assert(Array.isArray(calls[1]), "success is a pattern");
    A("state.settings.haptics = false");
    A("haptic('tap')");
    eq(calls.length, 2, "off: no vibration");
    A("state.settings.haptics = true");
    W.navigator.vibrate = undefined;
    A("haptic('tap')"); // must not throw
    noScriptErrors();
  });
  t("Ayarlar'da Titreşim anahtarı ayarı değiştirir", async () => {
    A("state.settings.haptics = undefined");
    A("openSettings()");
    await waitFor(() => Q("#hapSw"), "switch drawn");
    eq(Q("#hapSw").getAttribute("aria-pressed"), "true", "default on");
    Q("#hapSw").click();
    eq(A("state.settings.haptics"), false, "turned off");
    eq(Q("#hapSw").getAttribute("aria-pressed"), "false");
    Q("#hapSw").click();
    eq(A("state.settings.haptics"), true, "turned on");
    A("closeSettings()");
  });
  t("iskelet: satırlar çizilir; liste iskeleti ilk çizimde değişir", async () => {
    const sk = A("skeletonEl(3)");
    eq(sk.children.length, 3, "three lines");
    eq(sk.getAttribute("aria-hidden"), "true");
    eq(QA("#libList .skelrow").length, 0, "library skeleton replaced after first render");
    A("renderVideos()");
    eq(QA("#vidList .skelrow").length, 0, "video skeleton replaced once the list is drawn");
  });
  t("boş ekran çizimleri: aria-hidden ve küçük", async () => {
    ["lib", "vid", "nb", "rv"].forEach((k) => {
      const a = A(`emptyArt("${k}")`);
      eq(a.getAttribute("aria-hidden"), "true", k);
      assert(a.innerHTML.length < 2048, k + " under 2 KB");
    });
    assert(Q("#libEmpty .eart") && Q("#vidEmpty .eart"), "art in library and video empty states");
  });
  t("beş sekmenin başlığı aynı yükseklikte durur", async () => {
    const tops = [];
    for (const v of A("ROOTS")) {
      Q(`#tabs [data-v="${v}"]`).click();
      await waitFor(() => !Q("#" + v).hidden && Q(`#${v} h1`), v + " open");
      Q("#" + v).getAnimations().forEach((x) => x.finish());
      W.scrollTo(0, 0);
      tops.push(Math.round(Q(`#${v} h1`).getBoundingClientRect().top + W.scrollY));
    }
    eq(new Set(tops).size, 1, "title tops " + tops.join(", "));
    Q('#tabs [data-v="home"]').click();
  });
  t("kutlama: konfeti oluşur ve kaldırılır", async () => {
    A("confetti()");
    const reduced = W.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) assert(Q("#confetti") && Q("#confetti").children.length > 5, "confetti shown");
    await waitFor(() => !Q("#confetti"), "confetti removed", 3000);
    A("celebrate('Deneme', 'alt')");
    assert(Q("#cele"), "card shown");
    await waitFor(() => !Q("#confetti"), "confetti removed after celebrate", 3000);
  });
  t("azaltılmış hareket: CSS kuralları iskeleti ve konfetiyi kapatır", async () => {
    const css = [...W.document.styleSheets].flatMap((s) => { try { return [...s.cssRules]; } catch (e) { return []; } });
    assert(css.some((r) => r.media && /prefers-reduced-motion/.test(r.media.mediaText) && /skel/.test(r.cssText)), "skeleton covered");
    assert(css.some((r) => r.media && /prefers-reduced-motion/.test(r.media.mediaText) && /confetti/.test(r.cssText)), "confetti covered");
  });
});
