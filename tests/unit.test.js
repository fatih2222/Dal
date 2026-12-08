// Unit tests: pure logic and the app's own layers, against a fresh app in test mode.
"use strict";

suite("Özel tema renkleri", (t) => {
  t("kontrast oranı WCAG ile aynı", async () => {
    if (!W) await loadApp();
    near(A("contrast")("#000000", "#FFFFFF"), 21, 0.01, "black on white");
    near(A("contrast")("#777777", "#FFFFFF"), 4.48, 0.02, "mid grey");
    near(A("contrast")("#FFFFFF", "#FFFFFF"), 1, 1e-9, "same colour");
  });
  t("renk karıştırma", () => {
    eq(A("mixHex")("#000000", "#FFFFFF", 0.5), "#808080");
    eq(A("mixHex")("#123456", "#ABCDEF", 0), "#123456");
  });
  t("koyu arka planda tonlar koyu temaya göre türetiliyor", () => {
    const v = A("themeVars")({ bg: "#0F1724", ink: "#E6EDF7", accent: "#7FB2FF" });
    eq(v["color-scheme"], "dark"); eq(v["--bg"], "#0F1724"); eq(v["--accent-ink"], "#111111", "dark text on a light accent");
    assert(A("luminance")(v["--paper"]) > A("luminance")("#0F1724"), "cards a little lighter than the background");
  });
  t("açık arka planda açık temaya göre", () => {
    const v = A("themeVars")({ bg: "#FAF6EE", ink: "#2B2722", accent: "#B5562B" });
    eq(v["color-scheme"], "light"); eq(v["--accent-ink"], "#FFFFFF", "white text on a dark accent");
    assert(A("contrast")(v["--muted"], v["--bg"]) > 3, "muted text stays readable");
  });
  t("renkleri kaybolmuş özel tema çökmüyor, kayıtlı ya da varsayılan renk alıyor", () => {
    const s = A("state.settings"), keep = JSON.stringify(s.read || null);
    s.read = { size: 1, lh: 1.78, theme: "custom" };
    const r = A("readPrefs()");
    assert(r.custom && r.custom.bg && r.custom.ink && r.custom.accent, JSON.stringify(r.custom));
    const panel = W.document.createElement("div");
    A("renderReadPanel")(panel);
    assert(panel.querySelector(".cpicks"), "editor drawn");
    s.read = JSON.parse(keep) || undefined; if (!s.read) delete s.read;
  });
  t("hazır paletlerin hepsi okunabilir", () => {
    A("PALETTES").forEach((p) => {
      assert(A("contrast")(p.ink, p.bg) >= 7, p.name + " text");
      assert(A("contrast")(p.accent, p.bg) >= 3, p.name + " accent");
    });
  });
});

// Words of a text that the score counts (the app's own token order).
function countedWords(paras) {
  const m = A("measure")(paras, 47, []);
  const toks = paras.flatMap((p) => p.match(A("WORD_RE")) || []);
  return toks.filter((_, i) => m.counted[i]);
}

suite("Hazırlık", (t) => {
  t("uygulama test modunda açılıyor", async () => {
    await loadApp();
    eq(A("TEST_MODE"), true, "test mode");
    eq(A("KEY_LS"), "dal-api-key-test", "separate key slot");
    assert(!Q("#home").hidden, "home visible");
    assert(Q("#noDb").hidden, "database available");
    noScriptErrors();
  });
});

suite("Kelime seviyeleri (Aşama 2)", (t) => {
  const lv = (w) => A("wordLevel")(w), info = (w) => A("wordInfo")(w);
  t("kalıptan düşen kelimeler geri geldi", () => { eq(lv("according"), 3, "according = B1"); eq(lv("polar"), 4); });
  t("kök bulma: born, cannot, iyelik, -ves, sıra sayısı, tek harfli ön ek", () => {
    assert(lv("born") > 0, "born"); eq(lv("cannot"), lv("can"), "cannot");
    eq(lv("children's"), lv("child"), "children's"); eq(lv("wolves"), lv("wolf"), "wolves");
    eq(lv("seventh"), lv("seven"), "seventh"); eq(lv("twentieth"), lv("twenty"), "twentieth");
    eq(lv("e-cigarette"), lv("cigarette"), "e-cigarette");
  });
  t("listede olmayan kelimeye sıklıktan seviye, işaretli", () => {
    const b = info("bacteria"); assert(b && b.freq, "bacteria has a frequency level"); assert(b.l >= 2 && b.l <= 5, "level " + b.l);
    assert(!info("the").freq, "list words are not marked");
    eq(info("xqzzv"), null, "nonsense stays off-list");
  });
  t("anlamı parçalarından çıkmayan kelimeler sıklık seviyesini alıyor", () => {
    eq(lv("undermine"), 4, "undermine = B2, not under + mine");
    assert(lv("undermined") >= 4, "inflected form too");
    assert(lv("hideous") >= 4, "hideous is not hide + ous");
    assert(info("aftermath").opaque, "marked");
    eq(lv("smartphones"), 2, "transparent compound left to the rules");
    eq(lv("summertime"), 2, "transparent compound left to the rules");
  });
  t("phrasal verb listesi temizleniyor", () => {
    const c = A("cleanPhrasal")([{ text: "carried out", lemma: "Carry Out" }, { text: "carry out", lemma: "carry out" }, { text: "", lemma: "x" }, null, { text: "gave up", lemma: "give up" }]);
    eq(c.length, 2, "duplicates and empty ones dropped");
    eq(c[0].lemma, "carry out"); eq(c[0].text, "carried out");
    eq(A("cleanPhrasal")("nope").length, 0);
  });
  t("sıklık seviyeleri puan ölçeğini değiştirmiyor", () => {
    let n = 0; A("LEXMAP").forEach(() => n++);
    const c = A("FREQMAP"); let overlap = 0; c.forEach((_, w) => { if (A("LEXMAP").has(w)) overlap++; });
    eq(overlap, 0, "no word in both"); assert(n > 8000, "list size intact");
  });
  t("Türkçe ortak kelime en fazla B1, kartta belirtiliyor", () => {
    const d = info("ideology"); eq(d.l, 3); eq(d.cog, true); eq(d.listL, 4, "B2 in the list");
    eq(info("ideologies").l, 3, "inflected form too");
    eq(info("democracy").cog, undefined, "already B1 or easier: untouched");
    assert(A("unitLevelLabel")({ lemma: "ideology" }).includes("B2, Türkçede de var"), "label");
    assert(!info("chemical") || !info("chemical").cog, "false friend excluded");
    eq(info("house").cog, undefined, "easy words untouched");
  });
  t("sıklıktan gelen konu terimleri hâlâ hesaba katılmıyor", () => {
    const p = ["The bacteria live in the soil. Scientists study the bacteria in many places around the world."];
    const withT = A("measure")(p, 47, ["bacteria"]), without = A("measure")(p, 47, []);
    assert(withT.n < without.n, `term left out: ${withT.n} < ${without.n}`);
  });
  t("cümle başındaki büyük harfli sıklık kelimesi isim sayılıyor", () => {
    const m = A("measure")(["London is big. We like it."], 47, []);
    eq(m.n, 5, "London left out: " + m.n);
  });
  t("geçmiş yeni ölçekle bir kez yeniden hesaplanıyor", () => {
    const s = A("state.settings"), lib = A("state.library");
    const keep = { h: s.history, v: s.scoreV };
    lib.push({ kind: "text", id: "rs1", finished: true, paragraphs: ["The democracy of the country was strong and the people were happy with it."], target: 47, terms: [], taps: [], result: { text: 99, reader: 99 } });
    s.history = [{ id: "rs1", text: 99, reader: 99, at: 1 }]; delete s.scoreV;
    A("rescoreHistory()");
    assert(s.history[0].text < 99, "rescored: " + s.history[0].text); eq(s.scoreV, A("SCORE_V"));
    const once = s.history[0].text; s.history[0].text = 1; A("rescoreHistory()"); eq(s.history[0].text, 1, "runs only once");
    lib.splice(lib.findIndex((d) => d.id === "rs1"), 1); s.history = keep.h; s.scoreV = keep.v;
  });
});

suite("Kalıp ifadeler ve cümle uzunluğu (Aşama 3)", (t) => {
  t("kalıp tek birim, kalıbın seviyesiyle; çekimli hali de bulunuyor", () => {
    const m = A("measure")(["He was fed up, so he eked out a living."], 47, []);
    const keys = m.above.map(([k]) => k);
    assert(keys.includes("fed up") && keys.includes("eke out"), JSON.stringify(m.above));
  });
  t("A1 kelimelerden oluşan yaygın diziler birim sayılmıyor", () => {
    const m = A("measure")(["We got out of the car and moved on to the house."], 47, []);
    eq(m.n, 12, "every word counted on its own");
  });
  t("kurum adındaki kalıp da birim, kişi adındaki kelimeler sayılmıyor", () => {
    const a = A("measure")(["They met at the Polar Bear Centre today."], 47, []);
    assert(a.above.some(([k]) => k === "polar bear"), JSON.stringify(a.above));
    const b = A("measure")(["Mark Polar spoke today."], 47, []);
    assert(!b.above.some(([k]) => k === "polar"), "surname not counted");
  });
  t("cümle uzunluğu satırı", () => {
    assert(A("sentenceLine")(["One two three. Four five six seven."]).includes("kısa"), "short");
    const long = Array.from({ length: 30 }, (_, i) => "word" + i).join(" ") + ".";
    assert(A("sentenceLine")([long]).includes("uzun"), "long");
  });
});

suite("Seviye testi (Aşama 4)", (t) => {
  t("80 madde: seviye başına 10 gerçek kelime, 20 uydurma", () => {
    const items = A("ptItems()");
    eq(items.length, 80);
    for (let l = 0; l <= 6; l++) eq(items.filter((x) => x.l === l).length, l ? 10 : 20, "level " + l);
    assert(items.every((x) => !A("COGNATES").has(x.w)), "no cognates");
    assert(items.filter((x) => x.l === 0).every((x) => !A("wordInfo")(x.w)), "pseudowords are not words");
  });
  t("uydurma kelimeler gerçek değil", () => {
    const p = A("PSEUDO");
    assert(p.filter((w) => !A("wordInfo")(w)).length >= 200, "usable pool " + p.length);
    assert(p.every((w) => !A("LEXMAP").has(w) && !A("FREQMAP").has(w)), "none listed");
  });
  t("puanlama: B2'ye kadar biliyorsa ~78, hiç bilmiyorsa en alt", () => {
    const ans = (upTo, fa) => { const a = []; for (let l = 1; l <= 6; l++) for (let i = 0; i < 10; i++) a.push({ l, yes: l <= upTo }); for (let i = 0; i < 20; i++) a.push({ l: 0, yes: i < fa }); return a; };
    near(A("ptScore")(ans(4, 0)).value, A("BOUND")[4], 0.01, "A1–B2 known");
    eq(A("ptScore")(ans(0, 0)).value, 5, "floor");
    assert(A("ptScore")(ans(6, 0)).value <= 95, "ceiling");
  });
  t("tahmin düzeltmesi ve güvenilirlik", () => {
    const a = []; for (let l = 1; l <= 6; l++) for (let i = 0; i < 10; i++) a.push({ l, yes: i < 5 }); for (let i = 0; i < 20; i++) a.push({ l: 0, yes: i < 10 });
    const r = A("ptScore")(a);
    near(r.f, 0.5, 1e-9); assert(r.k.every((x) => x === 0), "50% yes with 50% false alarms = no knowledge"); eq(r.reliable, false);
  });
  t("seviyeler azalan sıraya getiriliyor", () => {
    eq(JSON.stringify(A("nonIncreasing")([1, 0.6, 0.8, 0.2, 0.3, 0])), JSON.stringify([1, 0.7, 0.7, 0.25, 0.25, 0]));
  });
});

suite("Kişi adları ve kurum adları", (t) => {
  t("kurum ve belge adındaki kelimeler sayılıyor", () => {
    const c = countedWords(["Atatürk issued the Amasya Circular. The Grand National Assembly met in Ankara."]);
    assert(c.includes("Circular") && c.includes("Assembly") && c.includes("National"), c.join(" "));
    assert(!c.includes("Atatürk") && !c.includes("Amasya") && !c.includes("Ankara"), "names left out");
  });
  t("ön addan sonra gelen soyadı sayılmıyor, metnin geri kalanında da", () => {
    const c = countedWords(["George Bush visited the city. Later, Bush spoke to the press. Bush was tired."]);
    assert(!c.includes("George") && !c.includes("Bush"), c.join(" "));
    assert(c.includes("visited") && c.includes("spoke"), "other words counted");
  });
  t("unvandan sonra gelen soyadı ve baş harfler", () => {
    const c = countedWords(["President Baker met George W. Bush and Mrs Young."]);
    assert(!c.includes("Baker") && !c.includes("Bush") && !c.includes("Young"), c.join(" "));
    assert(c.includes("President") && c.includes("met"), "title itself is a word");
  });
  t("kurum sözcüğü unvandan sonra gelse de sayılıyor", () => {
    const c = countedWords(["The General Assembly voted. King Street was closed."]);
    assert(c.includes("Assembly") && c.includes("Street"), c.join(" "));
  });
  t("kelime olan ön ad: Bill Gates isim, cümle başındaki Will kelime", () => {
    const a = countedWords(["Bill Gates gave money to schools."]);
    assert(!a.includes("Bill") && !a.includes("Gates"), a.join(" "));
    const b = countedWords(["Will it rain today? May we go out?"]);
    assert(b.includes("Will") && b.includes("May"), b.join(" "));
  });
  t("bileşik ya da türetilmiş okunan özel isimler sayılmıyor", () => {
    const c = countedWords(["They posted it on Facebook and YouTube near Everest in Germany. Mr Smith met Turner. The Assemblies met."]);
    assert(!["Facebook", "YouTube", "Everest", "Germany", "Turner"].some((w) => c.includes(w)), c.join(" "));
    assert(c.includes("Assemblies"), "inflected listed word counts");
  });
  t("büyük harfli kısaltmalar sayılmıyor", () => {
    const c = countedWords(["The US and the UN signed it. NATO agreed."]);
    assert(!c.includes("US") && !c.includes("UN") && !c.includes("NATO"), c.join(" "));
  });
  t("küçük harfli aynı kelime etkilenmiyor", () => {
    const c = countedWords(["George Bush liked the garden. A small bush grew there."]);
    assert(c.includes("bush"), "the plant counts");
  });
});

suite("Puan hesabı", (t) => {
  const easy = ["The cat is on the bed. My mother has a big house and a small car.", "We go to school every day. I like to play with my friends in the park."];
  const hard = ["The epistemological ramifications of hegemonic discourse necessitate a rigorous interrogation of ostensibly neutral paradigms.", "Contemporary scholarship scrutinises the ideological underpinnings that perpetuate entrenched socioeconomic stratification."];
  t("kolay metin zor metinden düşük puan alıyor", () => {
    const m1 = A("measure")(easy, 40, []), m2 = A("measure")(hard, 40, []);
    assert(m1.score < m2.score, `easy ${m1.score} < hard ${m2.score}`);
  });
  t("seviye sayıları kelime sayısıyla tutarlı", () => {
    const m = A("measure")(easy, 40, []);
    assert(m.n > 0, "counts words");
    const sum = m.counts.reduce((a, b) => a + b, 0);
    assert(sum <= m.n + 1 && sum > 0, `counts ${sum} vs n ${m.n}`);
  });
  t("konu terimleri puanı yükseltmiyor", () => {
    const p = ["Hegemony is a key idea here. People talk about hegemony in class and at home."];
    const withT = A("measure")(p, 40, ["hegemony"]), without = A("measure")(p, 40, []);
    assert(withT.score <= without.score, `${withT.score} <= ${without.score}`);
  });
  t("cümle başındaki çekimli kelime sayılıyor, cümle içindeki isim sayılmıyor", () => {
    const p = "Founded in 1850, the school grew quickly. Later Turner taught there.";
    const words = [...p.matchAll(A("WORD_RE"))].map((m) => m[0]);
    const m = A("measure")([p], 50, []);
    eq(m.counted[words.indexOf("Founded")], true, "Founded counts as a word");
    eq(m.counted[words.indexOf("Turner")], false, "Turner stays a name");
  });
  t("seviye adları sınırlarda doğru", () => {
    eq(A("scoreName")(1), "A1"); eq(A("scoreName")(99), "C2");
  });
});

suite("PDF ligatürleri", (t) => {
  const LIGTEXT = "The signiﬁcant ﬁrst ﬂow of eﬀort was oﬃcial. Many people agree with it today.";
  t("ligatür harfleri normal harfe çevriliyor", () => eq(A("fixLig")("signiﬁcant ﬂow eﬀort oﬃce"), "significant flow effort office"));
  t("yapıştırılan metinde kelimeler bölünmüyor", () => {
    const blocks = A("textToBlocks")(LIGTEXT + "\n\nSecond paragraph with enough words to be a real paragraph of text here.");
    assert(blocks[0].paras[0].includes("significant first flow of effort was official"), blocks[0].paras[0]);
  });
  t("puan temiz metinle aynı", () => {
    const fixed = A("textToBlocks")(LIGTEXT)[0].paras;
    const clean = ["The significant first flow of effort was official. Many people agree with it today."];
    eq(Math.round(A("measure")(fixed, 47, []).score), Math.round(A("measure")(clean, 47, []).score));
  });
  t("kayıtlı belge onarılıyor, dokunuşlar doğru kelimede kalıyor", () => {
    // Old tokens: The signi cant rst ow of e ort was o cial Many people agree with it today
    const WORD_RE = A("WORD_RE");
    const d = { kind: "text", paragraphs: [LIGTEXT], title: "Oﬃce", taps: [
      { key: "u:agree", idx: [13] }, { key: "u:significant", idx: [1, 2] }, { key: "u:official", idx: [9] },
    ] };
    eq((d.paragraphs[0].match(WORD_RE) || [])[13], "agree", "old position of agree");
    assert(A("ligDoc")(d), "changed");
    const words = d.paragraphs[0].match(WORD_RE);
    eq(words[d.taps[0].idx[0]], "agree", "agree still tapped");
    eq(JSON.stringify(d.taps[1].idx), "[1]", "two halves became one word"); eq(words[1], "significant");
    eq(words[d.taps[2].idx[0]], "official");
    eq(d.title, "Office", "title fixed");
  });
  t("uyarlanmış ve orijinal görünümler de onarılıyor", () => {
    const d = { kind: "text", paragraphs: ["ok text"], views: { orig: { paragraphs: ["ﬁrst word here"], taps: [{ idx: [2] }] } } };
    assert(A("ligDoc")(d)); eq(d.views.orig.paragraphs[0], "first word here"); eq(d.views.orig.taps[0].idx[0], 2);
  });
  t("ligatürsüz belgeye dokunulmuyor", () => eq(A("ligDoc")({ kind: "text", paragraphs: ["Plain text."], taps: [{ idx: [0] }] }), false));
});

suite("Cümle bölme", (t) => {
  t("noktalama ve tırnaklarla doğru bölüyor", () => {
    const s = A("splitSentences")('He left. She said "Yes." Then it rained! Did it stop? 1990 was hot.');
    eq(s.length, 5, "sentence count");
  });
  t("kısaltmasız tek cümle bölünmüyor", () => eq(A("splitSentences")("Just one sentence here").length, 1));
  t("v2: kısaltmalar ve baş harfler cümleyi bölmüyor", () => {
    const sp = A("splitSentences");
    eq(sp("Dr. Smith met Mr. Jones in the U.S. Army. They talked.").length, 2, "Dr., Mr., U.S. Army");
    eq(sp("J. R. R. Tolkien wrote books. He was English.").length, 2, "initials");
    eq(sp("See e.g. the map, i.e. the old one. Then stop.").length, 2, "e.g., i.e.");
    eq(sp("See No. 5 for details. Then stop.").length, 2, "No. 5");
    eq(sp("It was 5 p.m. The shop closed.").length, 2, "p.m. at the end of a sentence still splits before The");
    eq(sp("He lives in the U.S. The weather is nice.").length, 2, "U.S. at the end");
    eq(sp("He said no. Then he left.").length, 2, "lowercase no is not an abbreviation");
  });
  t("eski metin eski bölmeyi koruyor (cümle numaraları kaymıyor)", () => {
    const sp = A("splitSentences");
    eq(sp("Dr. Smith came. He sat.", 1).length, 3, "v1 splits after Dr.");
    eq(A("splitOf")({ kind: "text" }), 1, "a saved text without splitV is version 1");
    eq(A("splitOf")({ kind: "text", splitV: 2 }), 2);
    const W0 = A("WORD_RE");
    const p = "Dr. Smith met Mr. Jones in the U.S. Army. They talked.";
    const words = (v) => sp(p, v).join(" ").match(W0).length;
    eq(words(1), words(2), "the same words in both: token numbers stay the same");
  });
});

suite("Kelime değişiklikleri", (t) => {
  const paras = ["The important idea is clear. Many important people agree with the idea.", "In 1945 the war ended."];
  t("değişikliği metinde buluyor ve cümleyi kuruyor", () => {
    const c = A("locateSwaps")(paras, [{ old: "important idea", new: "key idea" }], []);
    eq(c.length, 1); eq(c[0].after, "The key idea is clear.");
  });
  t("sayı içeren ve konu terimine dokunan değişiklikleri reddediyor", () => {
    const c = A("locateSwaps")(paras, [{ old: "In 1945", new: "In 1946" }, { old: "the idea", new: "the thought" }], ["idea"]);
    eq(c.length, 0);
  });
  t("aynı yeri iki kez değiştirmiyor", () => {
    const c = A("locateSwaps")(paras, [{ old: "important idea", new: "key idea" }, { old: "important", new: "main" }], []);
    eq(c.length, 2, "second swap goes to the next free occurrence");
    assert(c[1].before.includes("Many important people"), "second occurrence used");
  });
  t("sadece hedefe yaklaştıran değişiklikleri uyguluyor", () => {
    const hardP = ["The ostensibly rigorous interrogation was ubiquitous. Scholars scrutinise it."];
    const m0 = A("measure")(hardP, 30, []);
    const cands = A("locateSwaps")(hardP, [{ old: "ostensibly rigorous", new: "careful" }, { old: "ubiquitous", new: "common" }], []);
    const res = A("applySwaps")(hardP, cands, 30, [], m0);
    assert(res.m.score <= m0.score, `score did not rise: ${m0.score} -> ${res.m.score}`);
  });
});

suite("Wikipedia bölümleri", (t) => {
  const ex = "Intro line.\n\n== History ==\nOld times about the institute.\n\n=== Early ===\nEarly days.\n\n== See also ==\nX\n\n=== Sub of junk ===\nY\n\n== Legacy ==\nThe institute today.";
  t("kaynakça ve alt bölümlerini atıyor", () => {
    const s = A("wikiSections")(ex).map((x) => x.head);
    eq(JSON.stringify(s), JSON.stringify(["", "History", "Early", "Legacy"]));
  });
  t("kelime sınırına uyuyor ve ilgili bölümü öne alıyor", () => {
    const big = (w, n) => Array.from({ length: n }, () => w).join(" ");
    const arts = [{ title: "A", sections: [{ head: "", level: 1, text: "intro " + big("x", 50), idx: 0 }, { head: "Unrelated", level: 2, text: big("y", 900), idx: 1 }, { head: "Urbanisation", level: 2, text: "cities " + big("cities", 300), idx: 2 }] }];
    const out = A("pickSections")(arts, ["cities"], 600);
    assert(A("wcount")(out) <= 640, "budget respected: " + A("wcount")(out));
    assert(out.includes("== Urbanisation =="), "relevant section picked");
  });
  t("Türkçe karakterleri sadeleştiriyor", () => eq(A("fold")("Şımarık İğne"), "simarik igne"));
});

suite("Okur seviyesi", (t) => {
  t("elle girilen seviye yeni başlangıç oluyor", () => {
    const s = A("state.settings");
    const keep = JSON.stringify({ h: s.history, r: s.levelReset });
    s.history = [{ id: "a", text: 40, reader: 40, at: 1000 }, { id: "b", text: 40, reader: 40, at: 2000 }];
    s.levelReset = { at: 3000, value: 60 };
    near(A("readerLevel")(), 60, 0.01, "after reset");
    s.history.push({ id: "c", text: 62, reader: 64, at: 4000 });
    const lv = A("readerLevel")();
    assert(lv > 60 && lv < 64, "moves gradually: " + lv);
    const k = JSON.parse(keep); s.history = k.h; if (k.r) s.levelReset = k.r; else delete s.levelReset;
  });
  t("tek metin sonucu makul aralıkta kalıyor", () => {
    const d = { taps: [] };
    const m = A("measure")(["The cat is on the bed and the dog is in the garden today."], 40, []);
    const r = A("readerResult")(d, m);
    assert(r.reader >= m.score - 15 && r.reader <= m.score + 6, "bounded");
  });
});

suite("Tekrar planı", (t) => {
  // Runs with a throwaway notebook and puts the real one back.
  const withWords = (words, fn) => {
    const nb = A("state.nb"), keep = nb.words;
    nb.words = {};
    words.forEach((w) => { nb.words[w.key] = w; });
    try { return fn(nb.words); } finally { nb.words = keep; }
  };
  const W = (key, due, extra) => Object.assign({ key, lemma: key, recall: due ? { n: 0, streak: 0, okDates: [], due } : undefined }, extra || {});
  t("yeni kelime ertesi güne, gün doluysa sonrakine", () => {
    const today = A("today")(), add = A("addDays");
    withWords([], () => eq(A("planDay")(1), add(today, 1), "tomorrow"));
    const full = Array.from({ length: 20 }, (_, i) => W("w" + i, add(today, 1)));
    withWords(full, () => eq(A("planDay")(1), add(today, 2), "day after when tomorrow is full"));
  });
  t("uzun aralık hedef güne, doluysa en fazla %10 kayar", () => {
    const today = A("today")(), add = A("addDays");
    withWords([], () => eq(A("planDay")(16), add(today, 16)));
    const full = Array.from({ length: 20 }, (_, i) => W("w" + i, add(today, 16)));
    withWords(full, () => { const d = A("daysBetween")(today, A("planDay")(16)); assert(d !== 16 && d >= 14 && d <= 18, "moved within ±2: " + d); });
  });
  t("plansız kelimeler günde en fazla 20 olacak şekilde dağıtılıyor", () => {
    const today = A("today")(), add = A("addDays"), now = Date.now(), DAY = 86400000;
    const ws = Array.from({ length: 45 }, (_, i) => W("old" + i, null, { lastAt: now - 10 * DAY + i }));
    ws.push(W("fresh", null, { lastAt: now }));
    ws.push(W("late", null, { recall: { n: 2, streak: 1, okDates: [], dueAt: now - 3 * DAY } }));
    ws.push(W("later", null, { recall: { n: 2, streak: 1, okDates: [], dueAt: now + 5 * DAY } }));
    withWords(ws, (words) => {
      assert(A("scheduleMissing")(), "something scheduled");
      const c = {};
      Object.values(words).forEach((w) => { c[w.recall.due] = (c[w.recall.due] || 0) + 1; });
      eq(words.late.recall.due, today, "overdue stays on today");
      eq(words.later.recall.due, A("dayStr")(now + 5 * DAY), "planned day kept");
      assert(!("dueAt" in words.late.recall), "old field removed");
      assert(words.fresh.recall.due > today, "looked up today: not before tomorrow");
      eq(c[today], 20, "today: late + 19 old ones");
      eq(c[add(today, 1)], 20, "tomorrow full");
      assert(!A("scheduleMissing")(), "second run does nothing");
    });
  });
  // Runs fn with a throwaway answer log too (gradeWord appends to it).
  const withLog = (fn) => { const nb = A("state.nb"), keep = nb.log; nb.log = []; try { return fn(nb); } finally { nb.log = keep; } };
  t("Bildim: aralıklar 1 (bakınca), 3, 7, 16, 35, 80 — ilk aralık iki kez gelmiyor", () => {
    const today = A("today")(), gap = (d) => A("daysBetween")(today, d);
    withLog(() => withWords([W("ladder", A("addDays")(today, 1))], (words) => {
      const w = words.ladder, seen = [gap(w.recall.due)];
      for (let i = 0; i < 6; i++) { A("gradeWord")(w, 2); seen.push(gap(w.recall.due)); }
      eq(seen.join(","), "1,3,7,16,35,80,80", "ladder");
    }));
  });
  t("Zor aynı aralığı yineliyor; Bilemedim iki basamak geri, ertesi gün, hatırlanan günler kalıyor", () => {
    const today = A("today")(), add = A("addDays");
    withLog((nb) => withWords([W("hard", today, { recall: { n: 3, streak: 2, okDates: ["2026-01-01"], due: today } }), W("lost", today, { recall: { n: 4, streak: 3, okDates: ["2026-01-01", "2026-01-05"], due: today } })], (words) => {
      A("gradeWord")(words.hard, 1);
      eq(words.hard.recall.streak, 2, "hard: same step"); eq(words.hard.recall.due, add(today, 7), "hard: INTERVALS[2] again");
      assert(words.hard.recall.okDates.includes(today), "hard counts as remembered");
      A("gradeWord")(words.lost, 0);
      eq(words.lost.recall.streak, 1, "lapse: two steps back, not zero"); eq(words.lost.recall.due, add(today, 1), "tomorrow");
      eq(words.lost.recall.okDates.length, 2, "remembered days kept");
      const g = nb.log.map((e) => [e.k, e.ok, e.g].join(":"));
      eq(g.join(" "), "hard:true:1 lost:false:0", "log keeps ok and adds g");
      A("gradeWord")(words.lost, true); eq(nb.log[2].g, 2, "true from an old caller = Bildim");
    }));
  });
  t("eski Defter bir kez dönüştürülüyor: basamak bir geri", () => {
    const nb = A("state.nb"), keep = nb.sv;
    withWords([W("o1", "2030-01-01", { recall: { n: 2, streak: 2, okDates: [], due: "2030-01-01" } }), W("o0", "2030-01-01")], (words) => {
      delete nb.sv; A("nbUpgrade()");
      eq(words.o1.recall.streak, 1); eq(words.o0.recall.streak, 0); eq(nb.sv, 2);
      A("nbUpgrade()"); eq(words.o1.recall.streak, 1, "only once");
    });
    nb.sv = keep;
  });
  t("tekrar günü olmayan kelimeye hemen gün veriliyor", () => {
    withWords([W("nodue", null, { lastAt: Date.now() - 5 * 86400000 })], (words) => {
      const d = A("dueOf")(words.nodue);
      assert(words.nodue.recall && words.nodue.recall.due, "scheduled on the fly");
      eq(d, words.nodue.recall.due);
      eq(A("dueWords")().length, 1, "it is due (looked up days ago)");
    });
  });
  t("biriken kelimeler: oturum en fazla 20, eskiler önce; yayınca bugün 20, kalanlar sonraki günlere", () => {
    const today = A("today")(), add = A("addDays");
    const ws = Array.from({ length: 30 }, (_, i) => W("od" + i, add(today, -1 - (i % 5)), { lastAt: i }));
    ws.push(...Array.from({ length: 15 }, (_, i) => W("tm" + i, add(today, 1))));
    withWords(ws, (words) => {
      const due = A("dueWords")();
      eq(due.length, 30);
      assert(due[0].recall.due <= due[29].recall.due, "oldest first");
      eq(A("RV_SESSION"), 20);
      const moved = A("spreadOverdue")();
      eq(moved, 10, "10 moved");
      const c = {};
      Object.values(words).forEach((w) => { c[w.recall.due] = (c[w.recall.due] || 0) + 1; });
      eq(A("dueWords")().length, 20, "20 left for today");
      eq(c[add(today, 1)], 20, "tomorrow filled up to the cap (15 + 5)");
      eq(c[add(today, 2)], 5, "the rest the day after");
    });
  });
});

suite("Hata mesajları", (t) => {
  for (const [code, piece] of [["no_key", "API anahtarı"], ["bad_key", "geçersiz"], ["offline", "İnternet"], ["overloaded", "yoğun"], ["rate_limited", "Çok sık"], ["refusal", "reddedildi"], ["invalid_json", "beklenen biçimde"]]) {
    t(`${code} için Türkçe mesaj`, () => assert(A("errorCopy")({ code }, "Metin").includes(piece), A("errorCopy")({ code }, "Metin")));
  }
});

suite("Veritabanı", (t) => {
  t("kaydet, oku, sil", async () => {
    const c = A("col()");
    await c.doc("zz1").set({ kind: "probe", v: 1 });
    await c.doc("zz2").set({ kind: "probe", v: 2 });
    let docs = (await c.get()).docs.map((d) => d.data()).filter((d) => d.kind === "probe");
    eq(docs.length, 2, "two saved");
    await c.doc("zz1").delete();
    docs = (await c.get()).docs.map((d) => d.data()).filter((d) => d.kind === "probe");
    eq(docs.length, 1, "one left"); eq(docs[0].v, 2);
    await c.doc("zz2").delete();
  });
  t("Defter değişikliği uygulama gizlenince beklemeden yazılıyor", async () => {
    const nb = A("state.nb");
    nb.words.zzprobe = { key: "zzprobe", lemma: "zzprobe", docs: [], seenIn: [], seen: 0 };
    A("saveNb()"); A("flushSaves()");
    await wait(200);
    const saved = (await A("col()").get()).docs.map((d) => d.data()).find((d) => d && d.words && d.words.zzprobe);
    assert(saved, "written without waiting for the timer");
    delete nb.words.zzprobe; A("saveNb()"); A("flushSaves()");
    await wait(200);
  });
  t("başka koleksiyonun belgelerini karıştırmıyor", async () => {
    const db = A("state.db");
    await db.collection("other").doc("x").set({ kind: "probe" });
    const mine = (await A("col()").get()).docs.map((d) => d.data()).filter((d) => d.kind === "probe");
    eq(mine.length, 0);
    await db.collection("other").doc("x").delete();
  });
});

suite("API katmanı", (t) => {
  t("yeniden deneme beklemesi iptal edilince hemen bitiyor", async () => {
    const c = new W.AbortController(), t0 = Date.now();
    const p = A("sleep")(5000, c.signal);
    setTimeout(() => c.abort(), 50);
    await rejects(p, "cancelled");
    assert(Date.now() - t0 < 1500, "stopped early: " + (Date.now() - t0) + " ms");
  });
  t("anahtar yoksa no_key", async () => {
    W.localStorage.removeItem("dal-api-key-test");
    await rejects(A("makeSample()")("hi", {}), "no_key");
  });
  t("akışı parça parça okuyor ve ilerleme bildiriyor", async () => {
    setKey();
    NET.calls = []; let seen = 0;
    NET.override = () => ({ text: "Hello world, this is a long streamed answer that crosses chunk borders." });
    const r = await A("state.sample")("anything", { modelTier: "quick", onText: () => seen++ });
    NET.override = null;
    eq(r.text, "Hello world, this is a long streamed answer that crosses chunk borders.");
    assert(seen > 1, "onText called several times");
    eq(NET.calls[0].model, "claude-haiku-5-5"); eq(NET.calls[0].key, "sk-ant-test-fake");
  });
  t("model ayarları: varsayılan ve hızlı Haiku, okuma Sonnet", () => {
    eq(A("TIERS.default.model"), "claude-haiku-5-5"); eq(A("TIERS.quick.model"), "claude-haiku-5-5"); eq(A("TIERS.vision.model"), "claude-sonnet-5-5");
  });
  t("şema verilince output_config.format gönderiyor", async () => {
    NET.calls = [];
    await A("state.sample.json")("You are revising x", { modelTier: "default", schema: A("SWAPS_SCHEMA") });
    eq(NET.calls[0].schema, true);
  });
  t("kod bloğu içindeki JSON'u ayıklıyor", async () => {
    NET.override = () => ({ text: "```json\n{\"a\": 1}\n```" });
    const r = await A("state.sample.json")("x", { modelTier: "quick" });
    NET.override = null; eq(r.a, 1);
  });
  t("bozuk JSON'da bir kez yeniden deniyor", async () => {
    let n = 0; NET.calls = [];
    NET.override = () => (++n === 1 ? { text: '{"old": "say "hi""}' } : { text: '{"ok": true}' });
    const r = await A("state.sample.json")("x", { modelTier: "quick" });
    NET.override = null;
    eq(r.ok, true); eq(NET.calls.length, 2, "two calls");
  });
  t("iki kez bozuk gelirse invalid_json", async () => {
    NET.override = () => ({ text: "not json" });
    await rejects(A("state.sample.json")("x", { modelTier: "quick" }), "invalid_json");
    NET.override = null;
  });
  t("401 tekrar denenmiyor, bad_key veriyor", async () => {
    NET.calls = []; NET.override = () => ({ status: 401, message: "invalid x-api-key" });
    await rejects(A("state.sample")("x", { modelTier: "quick" }), "bad_key");
    NET.override = null; eq(NET.calls.length, 1, "no retry");
  });
  t("529 yoğunlukta tekrar deneyip başarıyor", async () => {
    let n = 0; NET.calls = [];
    NET.override = () => (++n === 1 ? { status: 529 } : { text: "fine" });
    const r = await A("state.sample")("x", { modelTier: "quick" });
    NET.override = null;
    eq(r.text, "fine"); eq(NET.calls.length, 2);
  });
  t("ret (refusal) ayrı hata kodu veriyor", async () => {
    NET.override = () => ({ text: "", stop: "refusal" });
    await rejects(A("state.sample")("x", { modelTier: "quick" }), "refusal");
    NET.override = null;
  });
  t("iptal edilince cancelled", async () => {
    NET.delayMs = 2000;
    const ctl = new W.AbortController();
    const p = A("state.sample")("x", { modelTier: "quick", signal: ctl.signal });
    setTimeout(() => ctl.abort(), 50);
    await rejects(p, "cancelled");
    NET.delayMs = 0;
  });
  t("bağlantı yoksa network hatası", async () => {
    NET.override = () => ({ throwNetwork: true });
    const e = await rejects(A("state.sample")("x", { modelTier: "quick" }));
    NET.override = null;
    assert(e.code === "network" || e.code === "offline", "code " + e.code);
  });
  t("Sonnet isteğinde yedek model başlığı var, Haiku'da yok", async () => {
    NET.calls = [];
    await A("state.sample")("x", { modelTier: "vision" });
    await A("state.sample")("x", { modelTier: "quick" });
    eq(NET.calls[0].beta, "server-side-fallback-2026-07-01"); eq(NET.calls[1].beta, "");
  });
});

suite("Wikipedia seçimi", (t) => {
  t("Türkçe konu için gerçek adaylardan seçiyor", async () => {
    const s = await A("wikiSource")("Frankfurt Okulu");
    eq(s.titles[0], "Frankfurt School");
    assert(!s.text.includes("== See also =="), "junk removed");
  });
  t("dal başlığında yapay zekâya sormadan doğrudan madde", async () => {
    NET.calls = [];
    const s = await A("wikiSource")("Theodor W. Adorno", undefined, true);
    eq(s.title, "Theodor W. Adorno"); eq(NET.calls.length, 0, "no API call");
  });
  t("çok anlamlı sayfa aday listesine girmiyor", async () => {
    const c = await A("wikiCandidates")("Mercury planet", ["Mercury"]);
    assert(!c.some((x) => x.title === "Mercury"), "disambiguation excluded");
    assert(c.some((x) => x.title === "Mercury (planet)"), "planet found");
  });
  t("uygun madde yoksa seçenek döndürüyor", async () => {
    const s = await A("wikiSource")("asdf mavi kedi");
    eq(s.none, true); assert(s.options.length > 0, "options given");
  });
  const LONG = { title: "Black hole", desc: "Region of spacetime", extract: "A black hole is a region of space where nothing can escape." + SECTION("History", LOREM("the black hole", 40)) + SECTION("Formation", LOREM("a dying star", 40)) };
  t("İngilizce konu bir maddenin adıysa yapay zekâya sormadan alınıyor", async () => {
    if (!ARTICLES.includes(LONG)) ARTICLES.push(LONG);
    A("wikiCache.clear()");
    NET.calls = []; NET.wiki = [];
    const s = await A("wikiSource")("Black hole");
    eq(s.title, "Black hole"); eq(s.direct, true, "direct");
    eq(NET.calls.length, 0, "no topicHints / chooseArticles calls");
  });
  t("aynı konu ikinci kez: istek yok (oturum önbelleği)", async () => {
    NET.calls = []; NET.wiki = [];
    const s = await A("wikiSource")("black hole");
    eq(s.title, "Black hole"); eq(NET.wiki.length, 0, "no Wikipedia request"); eq(NET.calls.length, 0, "no API call");
  });
  t("kısa madde ya da Türkçe konu: eski yol (aday seçimi)", async () => {
    A("wikiCache.clear()");
    NET.calls = [];
    await A("wikiSource")("planet");
    assert(NET.calls.some((c) => c.kind === "hints"), "short article: hints asked");
    NET.calls = [];
    await A("wikiSource")("Kara delik");
    assert(NET.calls.some((c) => c.kind === "hints"), "Turkish topic: hints asked");
    eq(A("directTopic")("Kara delik"), false); eq(A("directTopic")("The tragedy of the commons"), true);
  });
  t("kaynak uzunluğu seçilen metin uzunluğuna göre", async () => {
    const s = A("state.settings"), keep = s.len;
    const wc = (t) => t.split(/\s+/).length;
    s.len = "short"; const a = await A("wikiSource")("Black hole");
    s.len = "long"; const b = await A("wikiSource")("Black hole");
    s.len = keep;
    assert(wc(a.text) <= 1300, "short budget: " + wc(a.text));
    assert(wc(b.text) > wc(a.text), "long gets more source");
    eq(A("WIKI_BUDGET.normal"), 2200);
  });
});

suite("Ağaç düzeni", (t) => {
  t("önce okunan dallar sonra öneriler, derinlik doğru", () => {
    const lib = A("state.library");
    const keep = lib.splice(0, lib.length);
    lib.push({ id: "r", title: "R", branches: [{ title: "S1" }, { title: "C", childId: "c" }], createdAt: 1 }, { id: "c", title: "C", parentId: "r", branches: [{ title: "S2" }], createdAt: 2 });
    const rows = []; A("treeRows")(A("byId")("r"), 0, null, rows);
    eq(rows.map((r) => r.key + ":" + r.depth).join(","), "r:0,c:1,c#0:2,r#0:1");
    lib.splice(0, lib.length, ...keep);
  });
});

// Video transcripts: own short fixtures in each format (no real transcripts).
suite("Video altyazı ayrıştırma", (t) => {
  const P = (raw) => A("parseTranscript")(raw);
  const flat = (r) => r.chapters.flatMap((c) => c.sentences);
  const show = (ss) => ss.map((s) => s.t + "|" + s.text).join(" / ");
  t("zaman etiketi sayıları tutarsa siliniyor, tutmazsa metin korunuyor", () => {
    const L = A("trLabel");
    eq(L("8 saniyePython courses", 8), "Python courses");
    eq(L("1 dakika 5 saniyeprojects", 65), "projects");
    eq(L("7 dakikaprogramming", 420), "programming");
    eq(L("10 dakika 2 saniyethen", 602), "then");
    eq(L("1 saat 2 dakika 3 saniyeend", 3723), "end");
    eq(L("8 saniye10 seconds later", 8), "10 seconds later", "text starting with a number");
    eq(L("1 minute, 1 secondsome", 61), "some", "English, singular unit before s");
    eq(L(" 5 seconds", 5), "");
    eq(L("5 minutes later", 5), "5 minutes later", "numbers do not match: kept");
  });
  t("Türkçe panel kopyası: ilk satır zamansız, bölüm, [music], saat, rakamla başlayan metin", () => {
    const r = P(`Hello and welcome. Today we start
0:088 saniyePython courses. First I will [Music] show you
0:1515 saniyethe tools.
2. bölüm: Course roadmap
1:051 dakika 5 saniye[music]
1:101 dakika 10 saniyeWe have ten projects. I led
7:007 dakikaprogramming teams for years.
7:107 dakika 10 saniye10 people asked me why.
1:02:031 saat 2 dakika 3 saniyeThat is the end.`);
    eq(r.timed, true);
    eq(r.chapters.length, 2, "chapters");
    eq(r.chapters[0].title, ""); eq(r.chapters[0].start, 0);
    // a sentence that begins inside a line gets a time inside that line (see "ara zaman" below)
    eq(show(r.chapters[0].sentences), "0|Hello and welcome. / 3.1|Today we start Python courses. / 10.6|First I will show you the tools.");
    eq(r.chapters[1].title, "Course roadmap"); eq(r.chapters[1].start, 65, "starts at its first line, even [music]");
    eq(show(r.chapters[1].sentences), "70|We have ten projects. / 73.5|I led programming teams for years. / 430|10 people asked me why. / 3723|That is the end.");
  });
  t("İngilizce panel: zaman ayrı satırda, etiket ayrı satırda, boşluklu biçim", () => {
    const r = P(`0:00
0 seconds
Welcome back to the channel.
0:05
5 seconds
1 more thing before we start.
Chapter 2: Setup
1:011 minute, 1 secondsome tools are free. Others cost money.
1:20 Install them now.`);
    eq(r.timed, true);
    eq(show(r.chapters[0].sentences), "0|Welcome back to the channel. / 5|1 more thing before we start.");
    eq(r.chapters[1].title, "Setup"); eq(r.chapters[1].start, 61);
    eq(show(r.chapters[1].sentences), "61|some tools are free. / 64.4|Others cost money. / 80|Install them now.");
  });
  t("srt: zamanlar, etiketler, [Applause] siliniyor", () => {
    const r = P(`1
00:00:01,000 --> 00:00:03,500
<i>Good morning, everyone.</i>

2
00:00:03,600 --> 00:00:06,000
Today we talk about
rivers &amp; lakes.

3
00:01:02,250 --> 00:01:04,000
[Applause] Thank you!
`);
    eq(r.timed, true); eq(r.chapters.length, 1);
    eq(show(flat(r)), "1|Good morning, everyone. / 3.6|Today we talk about rivers & lakes. / 62.25|Thank you!");
  });
  t("vtt: YouTube'un kayan tekrarları bir kez sayılıyor, satır içi etiketler siliniyor", () => {
    const r = P(`WEBVTT
Kind: captions
Language: en

00:00:00.000 --> 00:00:02.000 align:start position:0%
${" "}
So<00:00:00.400><c> today</c><c> we</c>

00:00:02.000 --> 00:00:02.010 align:start position:0%
So today we
${" "}

00:00:02.010 --> 00:00:04.000 align:start position:0%
So today we
look<00:00:02.500><c> at</c><c> rivers.</c>

00:00:04.000 --> 00:00:06.000 align:start position:0%
look at rivers.
They are long.
`);
    eq(show(flat(r)), "0|So today we look at rivers. / 4|They are long.");
    // the same with the one-space lines stripped by an editor, a NOTE block and cue ids
    const r2 = P(`WEBVTT

NOTE made by hand
for a test

c1
00:00:00.000 --> 00:00:02.000

So<c> today</c> we

c2
00:00:02.010 --> 00:00:04.000
So today we
look at rivers.`);
    eq(show(flat(r2)), "0|So today we look at rivers.");
  });
  t("düz metin: zamansız cümleler ve bölümler", () => {
    const r = P("The sun is hot. It is very big!\n\nChapter 2: Moon\nThe moon is cold.");
    eq(r.timed, false);
    eq(r.chapters.length, 2);
    eq(show(r.chapters[0].sentences), "null|The sun is hot. / null|It is very big!");
    eq(r.chapters[1].title, "Moon"); eq(r.chapters[1].start, null);
  });
  t("noktalamasız otomatik altyazı 12–25 kelimelik parçalara bölünüyor", () => {
    const lines = [];
    for (let i = 0; i < 10; i++) lines.push(`0:${String(i * 5).padStart(2, "0")}word${i}a word${i}b word${i}c word${i}d word${i}e`);
    const ss = flat(P(lines.join("\n")));
    eq(ss.length, 3, "pieces");
    eq(ss.map((s) => s.t).join(","), "0,20,40");
    ss.slice(0, -1).forEach((s) => { const n = A("wc")(s.text); assert(n >= 12 && n <= 25, n + " words"); });
    eq(ss.map((s) => s.text).join(" ").split(" ").length, 50, "no word lost");
    eq(ss[1].text.split(" ")[0], "word4a", "cut at a segment boundary");
  });
  t("ara zaman: satırın ortasında başlayan cümle iki satır arasında bir zaman alıyor; satırlar korunuyor", () => {
    // line 0:10, 38 characters over 4 s (to the next line at 0:14); "Second" starts at character 22
    const r = P("0:10First sentence ends. Second one starts\n0:14and goes on here. Third.\n0:20Last line of the talk.");
    const ss = r.chapters[0].sentences;
    eq(ss.map((s) => s.text).join("|"), "First sentence ends.|Second one starts and goes on here.|Third.|Last line of the talk.");
    eq(ss[0].t, 10);
    eq(ss[1].t, 12.2, "10 s + 21/39 of the line x 4 s (2.2 s after the line starts, not at 10 s)");
    assert(ss[1].t > 10 && ss[1].t < 14, "between the lines: " + ss[1].t);
    assert(ss[2].t > 14 && ss[2].t < 20, "Third. inside the second line: " + ss[2].t);
    eq(ss[3].t, 20, "a sentence at a line start keeps the line's time");
    // the joined text: sentences point into it with o, lines are kept as segments
    eq(r.chapters[0].segments.map((g) => g.t + ":" + g.text).join(" # "), "10:First sentence ends. Second one starts # 14:and goes on here. Third. # 20:Last line of the talk.");
    const joined = r.chapters[0].segments.map((g) => g.text).join(" ");
    ss.forEach((s) => eq(joined.slice(s.o, s.o + s.text.length), s.text, "offset of " + s.text));
    for (let i = 1; i < ss.length; i++) assert(ss[i].t >= ss[i - 1].t, "times never go back");
    // a long pause after a line does not stretch it: 6 characters a second at most
    const p2 = P("0:00Hi there. Welcome to the show\n1:00Next part.").chapters[0].sentences;
    assert(p2[1].t < 3, "Welcome right after Hi there, not half a minute later: " + p2[1].t);
    // the last line: 15 characters a second; srt cue ends are used
    const p3 = P("0:30One. Two three four five six seven.").chapters[0].sentences;
    eq(p3[1].t, 30.3, "30 + 5/39 x (38 characters / 15 a second)");
    const p4 = P("1\n00:00:10,000 --> 00:00:12,000\nShort one. Then another\n\n2\n00:00:30,000 --> 00:00:32,000\nlater words.").chapters[0];
    eq(p4.segments[0].e, 12, "cue end kept");
    assert(p4.sentences[1].t > 10 && p4.sentences[1].t < 12, "inside the cue: " + p4.sentences[1].t);
    // two lines of one srt cue (same time) are one segment
    eq(P("1\n00:00:01,000 --> 00:00:03,000\nOne line\nand two.\n").chapters[0].segments.length, 1);
  });
  t("eski kayıtlar: aynı zamanı paylaşan cümleler konuşma hızıyla yayılıyor (vSpread)", () => {
    const S = A("vSpread");
    eq(S([0, 0, 0, 8], ["Hello and welcome.", "Today.", "Next"]).join(","), "0,1.3,1.7,8");
    eq(S([0, 0, 2], ["A long sentence with very many words in it here.", "B"]).join(","), "0,1,2", "evenly before the next time");
    eq(S([5, 5], ["abcdefghijklmn", "x"]).join(","), "5,6", "last: 15 characters a second");
    eq(S([null, 3, 4]).join(","), ",3,4");
  });
  t("boş girdi çökmüyor", () => {
    eq(P("").chapters.length, 0);
    eq(P("[music]\n♪♪").chapters.length, 0);
  });
  t("panelde 'Chapter N:' olmadan bölüm başlığı: kısa, büyük harfli, noktasız, zamanlı satırlar arasında", () => {
    const r = P("0:00 Welcome to this short lesson.\n0:04 Scientists study the deep sea.\nClimate and the ocean\n0:15 The ocean absorbs a lot of heat.\n0:21 This affects weather everywhere.");
    eq(r.chapters.length, 2, "two chapters");
    eq(r.chapters[1].title, "Climate and the ocean");
    eq(r.chapters[1].start, 15);
    eq(r.chapters[0].sentences.map((x) => x.text).join(" "), "Welcome to this short lesson. Scientists study the deep sea.", "heading not glued to the line above");
  });
  t("bölüm sezgisi yanlış alarm vermiyor: küçük harfle devam, noktalı, uzun satır, zaman ayrı satırda", () => {
    const cont = P("0:00 Rivers carry water to the\n0:03 sea and many people live\nnear them because\n0:07 the land is rich.\n0:10 Farmers grow food there.");
    eq(cont.chapters.length, 1, "lowercase continuation");
    assert(cont.chapters[0].sentences.some((x) => x.text.includes("live near them because")), "joined to the line above");
    const dot = P("0:00 First line here.\n0:03 Second line here.\nThis is a sentence.\n0:07 Third line here.\n0:10 Fourth line.");
    eq(dot.chapters.length, 1, "ends with a full stop");
    const long = P("0:00 First line here.\n0:03 Second line here\nThe next part goes on with many more words than a title\n0:07 Third line here.\n0:10 Fourth line.");
    eq(long.chapters.length, 1, "more than 8 words");
    const own = P("0:00\nScientists study the deep sea with\n0:04\nSpecial machines and\nVery strong lights\n0:08\nThey see strange animals.");
    eq(own.chapters.length, 1, "time on its own line: not the glued panel format");
    const first = P("Ocean basics\n0:00 Welcome to the lesson.\n0:04 We start now.");
    eq(first.chapters.length, 1, "a first line is not between timed lines");
  });
});

suite("Video bağlantısı", (t) => {
  t("YouTube bağlantısının her biçiminden 11 harflik kimlik", async () => {
    if (!W) await loadApp();
    const id = (u) => A("ytId")(u);
    const ok = [
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s",
      "https://www.youtube.com/watch?app=desktop&v=dQw4w9WgXcQ&list=PL1",
      "youtube.com/watch?v=dQw4w9WgXcQ",
      "https://m.youtube.com/watch?v=dQw4w9WgXcQ&feature=share",
      "https://youtu.be/dQw4w9WgXcQ",
      "https://youtu.be/dQw4w9WgXcQ?t=10&si=abc",
      "https://www.youtube.com/shorts/dQw4w9WgXcQ",
      "https://youtube.com/shorts/dQw4w9WgXcQ?feature=share",
      "https://www.youtube.com/embed/dQw4w9WgXcQ?start=5",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
      "https://www.youtube.com/live/dQw4w9WgXcQ?si=x",
      "  https://www.youtube.com/watch?v=dQw4w9WgXcQ  ",
      "dQw4w9WgXcQ",
    ];
    ok.forEach((u) => eq(id(u), "dQw4w9WgXcQ", u));
    eq(id("https://www.youtube.com/watch?v=a-b_c1D2e3F"), "a-b_c1D2e3F", "dash and underscore");
  });
  t("bozuk bağlantı: null", () => {
    const id = (u) => A("ytId")(u);
    ["", "merhaba", "https://vimeo.com/123456789", "https://www.youtube.com/watch?v=short", "https://www.youtube.com/@kanal",
      "https://www.youtube.com/", "https://example.com/watch?v=dQw4w9WgXcQ", "https://youtu.be/"].forEach((u) => eq(id(u), null, u));
  });
  t("paylaşım metninin içinden bağlantı; Shorts; YouTube'da aç bağlantısı", () => {
    const id = (u) => A("ytId")(u);
    eq(id("Watch this https://youtu.be/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
    eq(id("Bak: https://www.youtube.com/watch?v=dQw4w9WgXcQ&si=abc, çok güzel!"), "dQw4w9WgXcQ");
    eq(id("Önce https://example.com/x sonra https://youtube.com/shorts/dQw4w9WgXcQ?feature=share"), "dQw4w9WgXcQ", "first YouTube link");
    eq(id("izle youtu.be/dQw4w9WgXcQ."), "dQw4w9WgXcQ", "no https, trailing dot");
    eq(id("Watch this https://vimeo.com/123456789"), null);
    eq(id("hello world this is text"), null);
    eq(id("see https://www.youtube.com/@kanal"), null);
    eq(A("ytShort")("Watch https://youtube.com/shorts/dQw4w9WgXcQ"), true);
    eq(A("ytShort")("https://youtu.be/dQw4w9WgXcQ"), false);
    eq(A("ytLink")("dQw4w9WgXcQ", 42.7), "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s");
  });
  t("YouTube hata kodları: Türkçe mesaj, tekrar denemeye değer mi", () => {
    const m = A("ytErr");
    assert(m(2).text.includes("geçersiz") && !m(2).retry, "2");
    assert(m(5).text.includes("oynatıcısında bir hata") && m(5).retry, "5");
    assert(m(100).text.includes("silinmiş ya da gizli") && !m(100).retry, "100");
    [101, 150].forEach((c) => assert(m(c).text.includes("izin vermiyor") && m(c).text.includes("yaş sınırlı") && !m(c).retry, String(c)));
    assert(m(undefined).retry, "unknown: try again");
    [2, 5, 100, 101, 150].forEach((c) => assert(m(c).text.includes("Transkripti yine de okuyabilirsin"), "transcript note " + c));
  });
  t("transkript İngilizce mi", () => {
    const en = (raw) => A("vLooksEnglish")(A("parseTranscript")(raw).chapters);
    eq(en("0:00\nWelcome to this short lesson about the ocean.\n0:04\nScientists study the deep sea with special machines.\n0:07\nThey discover strange animals that live in darkness."), true);
    eq(en("0:00\nBugün okyanus hakkında kısa bir ders yapacağız.\n0:05\nBilim insanları derin denizi özel makinelerle inceliyor.\n0:09\nKaranlıkta yaşayan garip hayvanlar keşfediyorlar."), false);
    eq(en("0:00\nHeute sprechen wir über das Meer und seine Tiere.\n0:05\nDie Wissenschaftler untersuchen die Tiefsee mit besonderen Maschinen."), false, "German");
    eq(en("0:00\nOK, Python."), true, "too short to tell");
  });
  t("zaman biçimi ve cümle bulma", () => {
    eq(A("fmtTime")(0), "0:00"); eq(A("fmtTime")(65.7), "1:05"); eq(A("fmtTime")(3725), "1:02:05");
    A("state").vTimes = [0, 4, 7, 15, 21];
    const at = A("sentAt");
    eq(at(-1), -1); eq(at(0), 0); eq(at(3.9), 0); eq(at(4), 1); eq(at(10), 2); eq(at(16), 3); eq(at(999), 4);
    A("state").vTimes = [];
  });
});

suite("Yedek dosyası (2026-12)", (t) => {
  const doc = (id, data) => ({ id, data });
  const ok = (docs, extra) => JSON.stringify(Object.assign({ app: "dal", format: 1, exportedAt: "2026-12-01T10:00:00Z", docs }, extra || {}));
  t("geçerli yedek: özet sayıları", () => {
    const r = A("parseBackup")(ok([doc("settings", { kind: "settings" }), doc("notebook", { kind: "notebook", words: { a: {}, b: {} } }), doc("t1", { kind: "text", id: "t1" }), doc("t2", { kind: "text", id: "t2", importId: "i1" }), doc("i1", { kind: "import", id: "i1" }), doc("v1", { kind: "video", id: "v1" })]));
    assert(!r.error, r.error);
    eq(JSON.stringify(r.counts), JSON.stringify({ texts: 1, books: 1, words: 2, videos: 1 }));
    eq(A("backupSummary")(r.counts), "1 metin, 1 kitap, 2 kelime, 1 video");
  });
  t("Dal yedeği olmayan, bozuk, daha yeni sürüm ve boş dosya reddediliyor", () => {
    assert(A("parseBackup")("not json").error.includes("okunamadı"), "not json");
    assert(A("parseBackup")("{}").error.includes("Dal yedeği değil"), "no app");
    assert(A("parseBackup")(ok([doc("settings", { kind: "settings" })], { format: 99 })).error.includes("daha yeni"), "newer format");
    assert(A("parseBackup")(ok([doc("a", { kind: "text" }), doc("a", { kind: "text" })])).error.includes("bozuk"), "duplicate id");
    assert(A("parseBackup")(ok([doc("", { kind: "text" })])).error.includes("bozuk"), "empty id");
    assert(A("parseBackup")(ok([doc("x", { kind: "errlog", items: [] })])).error.includes("boş"), "nothing to restore");
  });
  t("tanınmayan kayıt türleri atlanıyor, gerisi kalıyor", () => {
    const r = A("parseBackup")(ok([doc("settings", { kind: "settings" }), doc("z", { kind: "future-thing" })]));
    eq(r.skipped, 1); eq(r.backup.docs.length, 1);
  });
  t("veritabanı: kimlikleriyle okuma ve hepsini tek seferde değiştirme", async () => {
    const db = A("state.db"), c = db.collection("bk-probe");
    await c.doc("a").set({ kind: "probe", v: 1 });
    await c.doc("b").set({ kind: "probe", v: 2 });
    let e = await c.entries();
    eq(e.map((x) => x.id + "=" + x.data.v).join(","), "a=1,b=2");
    await c.replaceAll([{ id: "c", data: { kind: "probe", v: 3 } }]);
    e = await c.entries();
    eq(e.map((x) => x.id + "=" + x.data.v).join(","), "c=3", "old ones gone");
    await c.doc("c").delete();
    eq((await c.entries()).length, 0);
  });
  t("salt okunur pencerede yazma yapılmıyor", async () => {
    const c = A("state.db").collection("bk-probe");
    A("state").readOnly = true;
    await c.doc("ro").set({ kind: "probe" });
    A("state").readOnly = false;
    eq((await c.entries()).length, 0, "nothing written");
  });
});
