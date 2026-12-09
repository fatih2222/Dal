// İlerleme screen: streak / best streak, 12-week heatmap, weekly new words, empty state, entry points and back.
// Same style as flows.test.js; needs harness.js. Not wired into run.html here (the merge adds it to the file list).
"use strict";

suite("İlerleme ekranı", (t) => {
  const day = (n) => A(`addDays(today(), ${n})`);
  const isOn = (id) => Q("#" + id) && !Q("#" + id).hidden;
  // Local timestamp of `h:m` on the day `n` days from today (midnight edge cases).
  const at = (n, h, m) => A(`(() => { const [y, mo, d] = addDays(today(), ${n}).split("-").map(Number); return new Date(y, mo - 1, d, ${h}, ${m}, 30).getTime(); })()`);
  const fin = (id, ts) => ({ kind: "text", id, title: id, paragraphs: ["a b."], finished: true, finishedAt: ts, taps: [], createdAt: ts });
  const clean = () => { const st = A("state"); st.library = []; st.nb.log = []; st.nb.words = {}; st.videos = []; st.settings.history = []; return st; };

  t("en uzun seri: boşluklar ve gece yarısı sınırı", async () => {
    await loadApp();
    const st = clean();
    eq(A("progressStats().best"), 0, "no activity");
    eq(A("progressStats().streak"), 0);
    // 23:59 yesterday-1 and 00:01 the day after are different days: -5 and -4 are consecutive, -2 is separate.
    st.library = [fin("m1", at(-5, 23, 59)), fin("m2", at(-4, 0, 1)), fin("m3", at(-2, 12, 0))];
    st.nb.log = [{ d: day(-3), k: "w", ok: true, g: 2 }, { d: day(-9), k: "x", ok: true, g: 2 }];
    eq(A("progressStats().best"), 4, "-5,-4,-3 and -2 are four days in a row");
    eq(A("progressStats().streak"), 0, "nothing yesterday or today: no current streak");
    st.nb.log.push({ d: day(-1), k: "y", ok: true, g: 2 }, { d: day(0), k: "z", ok: false, g: 0 });
    eq(A("progressStats().streak"), 6, "-5..0 is six days");
    eq(A("progressStats().best"), 6);
    eq(A("bestStreak(new Set(['2026-02-28','2026-03-01']))"), 2, "Feb 28 and Mar 1 are consecutive in 2026 (not a leap year)");
    eq(A("bestStreak(new Set(['2028-02-28','2028-02-29','2028-03-01']))"), 3, "leap day");
    clean();
  });

  t("ısı haritası: 84 hücre, doğru etkin günler, bugün çerçeveli, gelecek boş", async () => {
    const st = clean();
    st.library = [fin("h1", at(-1, 10, 0)), fin("h2", at(-1, 11, 0))];
    st.nb.log = [{ d: day(0), k: "a", ok: true, g: 2 }, { d: day(0), k: "a", ok: true, g: 2 }, { d: day(-20), k: "b", ok: true, g: 2 }];
    A("setGoal('words', 5)");
    A("showProgress()");
    await waitFor(() => isOn("progress"), "progress shown");
    const cells = QA("#progress .heat .hm");
    eq(cells.length, 84, "84 cells");
    const byDay = (d) => cells.find((c) => c.dataset.day === d);
    assert(byDay(day(-1)).className.includes("l2") || byDay(day(-1)).className.includes("l1"), "yesterday active");
    assert(byDay(day(-1)).classList.contains("goal"), "a finished text completes the goal");
    assert(!byDay(day(-20)) || !byDay(day(-20)).classList.contains("l0"), "-20 days is active when inside the 12 weeks");
    assert(byDay(day(0)).classList.contains("now"), "today outlined");
    eq(QA("#progress .heat .hm.now").length, 1, "exactly one outlined day");
    assert(byDay(day(0)).classList.contains("l1"), "one review is level 1");
    assert(!byDay(day(0)).classList.contains("goal"), "1 of 5 words is not the goal");
    const active = A("progressStats().heat.filter((h) => h.lvl > 0).map((h) => h.day)").sort();
    assert(active.includes(day(-1)) && active.includes(day(0)), "stats agree");
    assert(cells.every((c) => /: /.test(c.getAttribute("aria-label"))), "every cell has a label");
    assert(cells.filter((c) => c.classList.contains("fut")).every((c) => c.dataset.day > day(0)), "future cells are after today");
    eq(A("weekdayOf(progressStats().heat[0].day)"), 0, "grid starts on Monday");
    eq(A("progressStats().heat.length"), 84);
  });

  t("haftalık yeni kelime: son 8 hafta, haftalar pazartesi başlar", async () => {
    const st = clean();
    const mon = A("mondayOf(today())");
    const noon = (d) => A(`(() => { const [y, m, dd] = "${d}".split("-").map(Number); return new Date(y, m - 1, dd, 12, 0, 0).getTime(); })()`);
    const w = (k, d) => ({ key: k, lemma: k, firstAt: noon(d), docs: [], seenIn: [], seen: 1 });
    const add = (n) => A(`addDays("${mon}", ${n})`);
    st.nb.words = { a: w("a", day(0)), b: w("b", add(-7)), c: w("c", add(-1)), d: w("d", add(-49)), e: w("e", add(-50)) };
    const wk = A("progressStats().weeks");
    eq(wk.length, 8);
    eq(wk[7].n, 1, "this week: a");
    eq(wk[6].n, 2, "last week: b (Monday) and c (Sunday)");
    eq(wk[0].n, 1, "8 weeks back: d");
    eq(wk.reduce((s, x) => s + x.n, 0), 4, "e is older than 8 weeks and not counted");
    eq(wk[7].start, mon);
    eq(A("progressStats().week.words"), 1);
  });

  t("kartlar ve Bu hafta cümlesi", async () => {
    const st = clean();
    st.library = [fin("c1", at(0, 8, 0))];
    st.nb.words = { a: { key: "a", lemma: "a", firstAt: Date.now(), docs: [], seenIn: [], seen: 1, status: "learned", enc: 9 }, b: { key: "b", lemma: "b", firstAt: Date.now(), docs: [], seenIn: [], seen: 1 } };
    st.nb.log = [{ d: day(0), k: "a", ok: true, g: 2 }, { d: day(0), k: "b", ok: true, g: 2 }];
    st.videos = [{ id: "v1", pos: 600 }, { id: "v2", pos: 1200 }];
    const s = A("progressStats()");
    eq(s.defter, 2); eq(s.learned, 1); eq(s.texts, 1); eq(s.videoMin, 30);
    eq(A("weekSentence({ texts: 3, reviews: 24, words: 5 })"), "Bu hafta 3 metin okudun, 24 kelime tekrar ettin ve 5 yeni kelime ekledin.");
    eq(A("weekSentence({ texts: 1, reviews: 0, words: 0 })"), "Bu hafta 1 metin okudun.");
    eq(A("nfmt(12345)"), (12345).toLocaleString("tr-TR"));
    A("showProgress()");
    await waitFor(() => isOn("progress"), "progress shown");
    assert(/1 metin okudun/.test(Q("#progBody .progweek").textContent), "week sentence rendered");
    eq(QA("#progBody .pstat").length, 7, "six cards plus video minutes");
    st.videos = []; A("renderProgress()");
    eq(QA("#progBody .pstat").length, 6, "no video card without watched minutes");
  });

  t("seviye çizgisi: iki metinden az ise nazik not, yeterliyse grafik", async () => {
    const st = clean();
    A("showProgress()");
    await waitFor(() => isOn("progress"), "progress shown");
    assert(!Q("#progBody .chart svg polyline"), "no trend line");
    assert(/en az iki metin/.test(Q("#progBody").textContent), "friendly note");
    st.settings.history = [{ id: "a", text: 40, reader: 42, at: at(-3, 9, 0) }, { id: "b", text: 45, reader: 46.5, at: at(-1, 9, 0) }, { id: "c", text: 50, reader: 49, at: at(0, 9, 0) }];
    A("renderProgress()");
    assert(Q("#progBody .chart svg polyline"), "trend line drawn");
    eq(QA("#progBody .chart .tdot").length, 3, "one dot per text");
  });

  t("boş veride ekran dostça notlarla açılır ve hata yok", async () => {
    await loadApp();
    clean();
    A("showProgress()");
    await waitFor(() => isOn("progress"), "progress shown");
    eq(A("curView()"), "progress");
    eq(QA("#progress .heat .hm").length, 84);
    assert(/henüz bir şey yapmadın/.test(Q("#progBody .progweek").textContent), "empty week note");
    assert(/kelime eklemedin/.test(Q("#progBody").textContent), "empty words note");
    assert(/en az iki metin/.test(Q("#progBody").textContent), "empty trend note");
    assert(!/NaN|undefined|Infinity/.test(Q("#progress").textContent), "no broken numbers");
    eq(Q("#abTitle").textContent, "İlerleme", "app bar title");
    noScriptErrors();
  });

  t("ana ekrandan açılır, geri tuşu ana ekrana döner; Tekrar'dan açılıp geri Tekrar'a döner", async () => {
    A('show("home")');
    const btn = Q("#progOpen");
    assert(btn && btn.offsetHeight >= 44, "home entry is at least 44px tall");
    btn.click();
    await waitFor(() => isOn("progress"), "opened from home");
    A("goBack()");
    await waitFor(() => isOn("home"), "back to home");
    A("showReviewHome()");
    await waitFor(() => isOn("review"), "review");
    const link = QA("#review .progopen")[0];
    assert(link, "link on the Tekrar screen");
    link.click();
    await waitFor(() => isOn("progress"), "opened from review");
    A("goBack()");
    await waitFor(() => isOn("review"), "back to review");
    A('show("home")');
    noScriptErrors();
  });
});
