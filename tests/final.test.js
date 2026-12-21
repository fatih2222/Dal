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
