# Dal — proje notları

Türkçe konuşan bir okur için seviyeye göre İngilizce okuma uygulaması. Tek dosyalık bir PWA; GitHub Pages'te yayında:
https://fatih2222.github.io/Dal/ (repo: `fatih2222/Dal`, dal: `main`). Kullanıcı telefonda Chrome'dan ana ekrana ekleyerek kullanıyor.

## Kullanıcıyla çalışma kuralları
- Kullanıcı Türkçe konuşuyor ve programlamada yeni. Sade Türkçe, teknik terimleri açıklayarak yaz.
- **GitHub'a gönderme (`git push`) yalnızca kullanıcı açıkça "Yükle" dediğinde.** Önce yerelde commit, sonra onay iste.
  Kullanıcı "sormadan bitir" derse adımlar arasında sormadan ilerle, ama son yüklemeyi yine onayla yap.
- **API anahtarı hiçbir dosyaya, koda, commit'e yazılmaz.** Gerçek API ile deneme gerekiyorsa kullanıcı anahtarı yerel kopyadaki
  (tarayıcı paneli, `http://localhost:8765/`) "API anahtarı" kutusuna kendisi girer; iş bitince anahtarı oradan silersin.
- Her değişiklikten sonra testleri çalıştır, sonucu söyle. Ölçülebilen şeyi ölçmeden "daha iyi" deme.
- Maliyet duyarlı: Anthropic bakiyesi küçük. API harcayan denemelerden önce tahmini maliyeti söyle ve onay al.

## Model yönlendirmesi (fiyat/performans)
İki ayrı bütçe var: kullanıcının **Claude planı** (dar, koru) ve Antigravity üzerinden **Google AI Pro** (`agy usage` gösterir;
Gemini havuzu ve ayrı bir Claude havuzu, her birinin 5 saatlik ve haftalık sınırı var). Ana oturum yönetici: planlar, işçiye görev
yazar, `git diff`'i inceler, testleri (`tests/run.html`) kendisi çalıştırır, commit'ler. Bu kurallar yukarıdakileri değiştirmez:
push yine yalnız "Yükle" ile, API anahtarı hiçbir yere yazılmaz, API harcayan denemeden önce maliyet onayı alınır.
- Ölçüm (Not Uygulaması, 2026-12-18; karmaşık iş ≈ 600–1000 satır, haftalık kota payı): Gemini 4 Hydrogen ≈ %0,3 (Gemini havuzu),
  Antigravity üzerinden Claude Sonnet 5.5 ≈ %10 (Claude havuzu; 5 saatlik pencerenin ~%20'si). Doğruluk aynıydı; kaliteyi model değil
  kesin görev tanımı belirledi. İşçi çıktısı yine de asla son değil: her zaman burada incele ve testleri çalıştır.
1. Küçük düzeltme, hata ayıklama, ~10 araç çağrısıyla biten işler: bu oturumda yap (bir işçi ana oturuma ~5 çağrıya mal olur).
2. İyi tanımlanmış uygulama işleri: `.agy/task.md` içine kesin bir tanım yaz (dosyalar, `index.html` içindeki fonksiyon/sabit adları,
   kurallar, uç durumlar; yukarıdaki tasarım ve sağlamlık kuralları dahil), işçiyi Antigravity'de **Gemini 4 Hydrogen**
   (`gemini-4-hydrogen-medium`, `auto`) ile çalıştır; rapor `.agy/report.md`'ye. Başarısız olursa **Gemini 4 Neon**
   (`gemini-4-neon-medium`, aynı ucuz havuz). Antigravity üzerinden Claude (Sonnet 5.5) yalnızca son çare: ikisi de başarısızsa ya da
   Gemini havuzu bittiyse. Aynı dosyalarda aynı anda tek işçi (pratikte Dal'da hep tek işçi: neredeyse her şey `index.html`'de).
3. İşçiler asla commit/push yapmaz, `sw.js` `VERSION`'ına, `manifest.webmanifest`'e ve ayar dosyalarına dokunmaz; bunlar ana oturumda.
4. Claude Code alt ajanları (Claude planı) yalnız bu uygulamanın araçları gerektiğinde (tarayıcı paneli, test sayfası) ya da Google
   kotası bittiğinde; **Opus/Fable alt ajanları ve Antigravity üzerinden Opus yalnızca kullanıcı isterse.**
- **`agy` yalnızca kullanıcının kendi kabuğunda çalışır** (terminal aracı, `run_in_terminal`); bu uygulamanın Bash'inde asla —
  `agy` ve Google girişi orada görünmez. Sarmalayıcı `scripts\agy.cmd <model> <plan|auto>` (depoda), işçi kuralları `AGENTS.md`;
  `.agy/` gitignore'da.
- Uzun ana bağlam en büyük Claude maliyeti: her iş için taze oturum tercih et.

## Dosyalar
- `index.html` — uygulamanın tamamı (CSS + HTML + JS, ~370 KB; kelime verileri içinde).
- `sw.js` — service worker. `VERSION` değişirse telefonda iki kez aç-kapa gerekir; sadece `index.html` değişirse bir kez yeterli.
  `tests/` ve `bench/` önbelleğe alınmaz. Sayfa her açılışta ağdan taze alınır (çevrimdışıyken önbellekten).
- `manifest.webmanifest`, `icons/` — PWA. Logo kaynağı `icons/dal.svg` + `icons/dal-maskable.svg`; PNG'ler `node scripts/make-icons.mjs` ile (Chrome gerekir). `README.md` — depo tanıtımı (Türkçe).
- `tests/run.html` (+ `harness.js`, `unit.test.js`, `flows.test.js`) — çevrimdışı test paketi (sayı en alttaki bölümde). Sahte Claude ve Wikipedia
  cevapları kullanır, API harcamaz. Uygulamayı `?test` ile açar: ayrı IndexedDB (`dal-test`) ve ayrı anahtar alanı (`dal-api-key-test`).
- `bench/run.html` — zorluk puanı ölçümü (OneStopEnglish, 189 haber × 3 seviye). Veri `bench/data/` içinde, gitignore'da;
  indirme ve yeniden üretme `bench/README.md`'de. `bench/build_*.py` betikleri `index.html` içindeki veri sabitlerini üretir.

## Çalıştırma ve doğrulama
- Yerel sunucu: `.claude/launch.json` içindeki `dal` (`py -m http.server 8765`); tarayıcı panelinde `preview_start` ile aç.
- Testler: `http://localhost:8765/tests/run.html?r=<sayı>` aç, `window.__T` bitene kadar bekle (`__T.done`, `__T.passed`, `__T.failed`).
  **Tarayıcı paneli görünür olmalı** (`show_pane preview`); gizli panelde animasyon kareleri durur ve PDF testleri takılır.
- Canlı doğrulama: push sonrası `curl` ile `https://fatih2222.github.io/Dal/index.html?n=<rastgele>` içinde yeni kodu ara; sonra
  canlı test sayfasını aç. Dış sitede JS aracı sayfa değişkenlerini göremez; sonucu `#sum` öğesinin metninden oku.
- Git: `C:\Program Files\Git\cmd\git.exe` (Bash'te `git`). Kimlik bilgisi Git Credential Manager'da kayıtlı.
- Windows'ta çalışma kopyası CRLF olabiliyor: Python ile metin değiştirirken önce `\r\n` → `\n` normalleştir.
- Tarayıcı panelinde telefon boyutu taklidi ekran görüntüsünü bazen kesik/yanlış çizer; yerleşimi DOM ölçümleriyle doğrula.

## Mimari (index.html)
- **Depolama:** `localDb()` — IndexedDB, eski artifact veritabanıyla aynı biçim (`col().doc(id).set/delete`, `col().get()`).
  Belgeler: `kind` = `text`, `import`, `settings`, `notebook`, `snapshot`, `errlog`.
- **API:** `makeSample()` — `fetch` ile `https://api.anthropic.com/v1/messages`, akışlı (SSE), `anthropic-version: 2026-10-21`,
  `anthropic-dangerous-direct-browser-access`. `sample.json()` bozuk JSON'da bir kez yeniden dener; düzeltme turları JSON şeması
  (`output_config.format`) kullanır. Modeller `TIERS`: `default` ve `quick` = `claude-haiku-5-5`; `vision` (taranmış sayfa/fotoğraf
  okuma) = `claude-sonnet-5-5` (sunucu tarafı fallback başlığıyla). Haiku seçimi 20 metinlik karşılaştırmaya dayanıyor: seviye
  isabeti Sonnet'e yakın, maliyet ~1/10 (metin başına ~0,5 sent).
- **Metin üretimi:** konu → `wikiSource()`: dal başlığıysa doğrudan madde; değilse `topicHints` (Haiku) → `wikiCandidates`
  (gerçek Wikipedia adayları, açıklamalarıyla) → `chooseArticles` (Haiku seçer; uygun yoksa seçenek önerilir) → `pickSections`
  (konuyla ilgili bölümler, en fazla 3000 kelime) → `genPrompt` ("kendi sözlerinle yaz") → `reviseToTarget` (puan hedeften >4
  saparsa en fazla 2 tur kelime değiştirme + doğallık kontrolü).
- **Zorluk puanı `measure()`:** metnin %95'ini anlamak için gereken liste konumu (0–100; seviye dilimleri liste büyüklüğüyle orantılı,
  `BOUND`). Seviyenin üstündeki kelimeler bir kez sayılır (ölçümde standart sayımdan açıkça iyi). Kelime seviyesi `wordInfo()`:
  CEFR-J + Octanove + AWL listesi (`LEX`, `AWL`, `PHRASE_WORDS`) → anlamı parçalarından çıkmayan türemiş/bileşik
  kelimeler (`OPAQUE`, 132 elle seçilmiş: undermine, hideous…; sıklık seviyesini alır) → çekim/türetme kuralları → sıklık yedeği (`FREQ_LV`, wordfreq,
  `freq: true` işaretli; ölçeği etkilemez, konu terimleri yine sayılmaz) → Türkçe ortak kelimeler (`COGNATES`, 388 elle kontrol
  edilmiş, en fazla B1 — doğrulanmamış bir varsayım). Kalıplar (`PHRASES`, 163 etkin) tek birim. Büyük harfli kelime: listede doğrudan
  varsa ve kişi adı değilse sayılır (`personNames`: unvan/yaygın ön ad sonrası, metin boyunca; `NAME_HEADS` kurum sözcükleri asla
  soyadı değil; kısaltmalar ve türetilmiş/bileşik okunanlar isim). Cümle uzunluğu ayrı gösterilir (`sentenceLine`), puana katılmaz.
- **Puan hesabı değişirse `SCORE_V`'yi artır:** bitirilmiş metinler açılışta bir kez yeniden puanlanır (`rescoreHistory`). Şu an 5 (2026-11: cümle başındaki çekimli kelimeler — Founded, Located — artık sayılıyor ve Defter'e giriyor).
- **Phrasal verbs:** puana ayrıca katılmaz (ölçümde 1000 kelimede ~2,2; etkisi çok küçük). Üretim, uyarlama ve kendi metin
  hazırlığı istemleri metinde *zaten olan* phrasal verb'lerin listesini ister (`PHRASAL_RULE`, `cleanPhrasal`, `d.phrasal`);
  eklemesini istemez. Bu listedeki bir ifadenin herhangi bir kelimesine dokununca bütün ifade açılır (`phrasalAt`, `findPhraseTokens`),
  kart `type: "phrasal"` ile doğru anlamı verir ve Defter'e öyle girer. Kullanıcı isteğiyle ayrı bölüm ya da Defter süzgeci yok.
- **Tekrar:** günler yerel takvim günü (`dayStr`, `today`, `addDays`); her Defter kelimesinin `recall.due` günü var (eski `dueAt`
  açılışta `scheduleMissing` ile çevrilir, hiç planlanmamışlar bugünden başlayarak günde en fazla `RV_CAP`=20 dağıtılır). Yeni bakılan
  kelime ertesi gün; aralıklar `INTERVALS` 1/3/7/16/35/80; `planDay` hedef gün doluysa en yakın boş güne kaydırır (kısa aralıkta +1,
  uzunda ±%10). Cevaplar `state.nb.log` (gün, kelime, hatırladı mı). Tekrar sekmesi takvimle açılır (`showReviewHome`,
  `renderReviewHome`; gün kutusunda ● bakılan, ↻ tekrar); "Kelimeler" sekmesi (`wordUniverseAsync`, `renderWordsPage`): ana liste + `OPAQUE`
  + Defter + bitirilmiş metinlerde görülen sıklık kelimeleri; gruplar Seçtiklerim / Görüp seçmediklerim / Hiç görmediklerim.
- **Okur seviyesi:** `readerLevel()` son 5 bitirilmiş metnin dokunuş sonuçlarından; `levelReset` (elle ya da seviye testinden) yeni
  başlangıç noktasıdır. Seviye testi: `ptItems`/`ptScore` — seviye başına 10 kelime + 20 uydurma (`PSEUDO`), tahmin düzeltmesi,
  azalan sıraya getirme, liste konumuna çevirme.
- **Arayüz:** sabit üst çubuk (`setAppbar`), ekran yığını + tek "bekçi" geçmiş adımıyla geri tuşu (`navRecord`, `syncGuard`,
  `handleBack`; asla `history.go(-n)` kullanma — uygulamadan dışarı taşabiliyordu), ayarlar paneli (`openSettings`), kelime kartı iki
  yarıda döner (`flip`). Temalar: `data-dal` (light/dark/sepia/dusk "Akşam"/custom); özel tema `themeVars()` ile üç renkten türetilir, açılışta
  `<head>` içindeki küçük betikle ilk kareden önce uygulanır.
- **Yazılarım** bölümü (kendi yazısının hatalarını gösterip akıcı halini yazan) kullanıcı isteğiyle 2026-11'de kaldırıldı;
  eski commit'lerde duruyor. Telefondaki eski `kind: "writing"` kayıtları artık okunmuyor ama silinmedi.
- **Tasarım sistemi (2026-11):** Material 3 temelli, sade, okumaya odaklı; `<style>` tek parça (eski katmanlar birleştirildi), başında
  kurallar yazılı. Renk rolleri `--bg/--paper/--accent/--accent-soft/--line`; `--outline` ve `--surf` bunlardan `color-mix` ile
  türetilir (özel tema da alır). Beş arayüz yazı boyu (1,75/1,25/1/0,875/0,75 rem); köşeler çip 8, alan 12, kart 16, sayfa 28 px,
  düğmeler tam yuvarlak; düz çerçeveli kartlar, gölge yalnız yüzen şeylerde; her kontrol en az 44 px. Cam/bulanıklık efekti yok
  (okunabilirlik). Yeni ekran eklerken bu sınıfları kullan: `.primary`, `.acts button(.main/.on)`, `.chip[aria-pressed]`, `.nbsearch`/`.imptext`.
- **Sağlamlık kuralları (2026-11 son inceleme):** okuma başarısız olursa `state.loadFailed` tüm yazmaları durdurur (boş
  varsayılanlar gerçek verinin üstüne yazılmasın); Defter `nbDirty` ile uygulama gizlenince hemen yazılır; başarısız belge yazımı
  bir kez yeniden denenir, sonra bekler. Uzun işler (`generate`, `switchMode`) okur ekrandan ayrıldıysa ekranı değiştirmez;
  `sleep(ms, signal)` iptalle hemen biter. Kelime aramasında aynı kelimeye ikinci dokunuş yeni istek göndermez (`lookupRuns`),
  cümle sadeleştirme/çeviri de (`sentRuns`). Service worker yalnız uygulama sayfasının başarılı cevabını çevrimdışı kopya yapar.
- İsim çakışmasına dikkat: global `TITLES` (unvanlar) ve `VIEW_TITLES` (ekran başlıkları) ayrı.

## Ölçüm sonuçları (OneStopEnglish)
Başlangıç: Spearman 0,72, üçlü doğruluk %96, seviye içi SS 7,9/8,6/11,7. Şimdi (SCORE_V 5): Spearman 0,72, üçlü %95,
SS 6,7/6,4/8,7, "liste dışı" payı %0,34–0,73. Flesch-Kincaid: 0,57 / %94. Cümle uzunluğunu puana katmak (0,8 × ortalama cümle uzunluğu)
yarı-yarı sınamada Spearman 0,67→0,70, üçlü %94→%98 veriyor; puanın anlamı korunsun diye katılmadı.

## Açık fikirler
- Dokunuşlardan kişisel kelime bilgisi öğrenmek (en değerli sonraki adım; ortak kelime ve sıklık tahminlerinin hatalarını da düzeltir).
- Türkçe ortak kelime "en fazla B1" kuralını kullanıcının dokunuşlarıyla sınamak.
- Cümle uzunluğunu puana katmak (yukarıdaki deney).
- (Yedekle/geri yükle 2026-12 eklendi: Ayarlar → Yedek, `dal-yedek-*.json`, API anahtarı dahil değil.)

## Video sekmesi (2026-12)
- Altıncı alt sekme `video`. Kullanıcı YouTube linki + bilgisayarda "Transkripti göster"den kopyaladığı metni (ya da .srt/.vtt/.txt) yapıştırır.
  `parseTranscript(raw)` → `{ chapters: [{ title, start, sentences: [{ t, text }] }], timed }`; yardımcılar `tr*`, `TR_*`.
- Belge `kind: "video"`; ekranlar `video` (liste: `showVideos`, `addVideo`, `ytId`, başlık oEmbed'den) ve `videoplay` (`openVideo`, `startPlayer`,
  `loadYT` IFrame API'yi yalnız açılınca yükler, `vpHighlight` saniyede 4 kez). Okuyucunun kelime motoru `sentenceEl()` + `bindWordTaps()` ile
  ortak; video kaydı `state.doc` olur. Kelimeye dokununca video durur.
- Defter kelimesi videodan gelirse `video: { doc, vid, t, end }`; Tekrar kartında ve Defter'de "▶ O anı dinle" (`clipBox`, `playClip`, 3–12 sn).
- Testlerde `window.YT` ve oEmbed sahte (harness.js); gerçek ağa gidilmez.
- Tam ekran (`vpEnterFs`): `.vplayer` kutusu tam ekran olur (iframe taşınmaz); altyazı YouTube'un satırları (`segments`, `vCaps`), kart/#sheet
  içeri taşınır; şeffaf dokunma katmanı (tek dokunuş denetimler, çift dokunuş ±5 sn). Zaman kaydırma `syncOffset` (video başına).
- Altyazı görünümü `state.settings.cap` (`CAP_DEF`, `applyCap`, sürükleme `vpCapDragBind`, "Aa" paneli + Ayarlar). Hız `settings.vrate`,
  satır sonunda dur `settings.vstop` (`vp.holdAt`), TR satır çevirisi dokununca (Haiku, cümle başına bir kez), ekran açık kalır (wake lock).
- Paylaş → Dal: manifest `share_target` (`./?share`). sw.js `dal-v6`. Düzenle/tekrar ekleme/transkriptsiz video, Shorts (`v.short`), hata kodları + "Tekrar dene".

## 2026-12 büyük tur (denetimler + düzeltmeler)
- Alt sekmeler 5: Oku, Kitaplık (Metinlerim | Kitaplarım; eski `trees` ekranı Metinlerim'i açar), Video, Defter, Tekrar.
- Kelime kartının önünde Türkçe anlam. Defter'deki kelime yeniden sorulmaz (0 istek, "Bu bağlamda yeniden sor").
- Maliyet: cümle çevirisi yalnız kart dönünce; cümle kartı açılışta 0 istek; İngilizce başlık doğrudan Wikipedia maddesiyse topicHints/chooseArticles atlanır;
  aynı konu uyarısı; kaynak uzunluğu metin boyuna göre; taranmış PDF/fotoğraf önce sayfa sayısı + tahmini maliyetle onay ister.
- `splitSentences` kısaltma/baş harf korur; belge başına `splitV` (eski metinler 1, yeniler 2) — eski cümle numaraları bozulmaz.
- Tekrar: Bilemedim / Zor / Bildim; bilinmeyen oturum sonunda bir kez daha; oturum 20 kelime; eski Defter `nb.sv=2` ile bir kez çevrildi.
- Veri: Yedekle/Geri yükle, persisted() durumu, iki pencere kilidi (`state.readOnly`), kayıt başarısızsa uyarı, pdf.js SRI + crossOrigin.
- Video oynatıcı: araç çubuğu `vToolbar`, ilerleme çubuğu, bölümler, yan transkript, A-B/3× tekrar, altyazı aç/kapa, "Türkçesi her zaman", kelime vurgusu,
  klavye, bitiş kartı, küçük oynatıcı, sessiz, uyku zamanlayıcısı.
- Test notu: panel gizliyken video zamanlama/PDF testleri ara sıra takılabilir; bir kez daha çalıştır.

## iOS tarzı tasarım (2026-12-08) — eski "Tasarım sistemi (2026-11)" maddesinin yerine geçer
- Kurallar `<style>` başındaki yorumda. Sistem yazı tipi arayüzde, Literata okumada; iOS yazı ölçeği 34→11 px. Ana renk koyu yeşil (#1A7359 / koyu #4CC49B).
- Büyük başlık (kayınca üst çubukta küçük başlık), "‹ Geri"; gruplanmış listeler, segment (`.seg`, `.rvtabs`), anahtar (`.chip.sw`), alttan açılan paneller.
- Cam (blur) YALNIZ çubuklarda, menülerde ve toast'ta; okuma metninin arkasında asla. `backdrop-filter` yoksa ya da `prefers-reduced-transparency` ise düz renk.
- Kapalı kelime kartı `inert` + `aria-hidden`. Manifest/theme-color #F2F2F7 (koyu #000).
- Hız: kelime düzeyi arama önbelleği; uzun transkriptte ekran dışı satırlar geç çizilir (1500 satırlık video ~390→~50 ms).
- Elle deneme için 127.0.0.1:8765 kullan (localhost'taki test paketiyle yazma kilidini ve test veritabanını paylaşmasın).

## Netflix tarzı tasarım (2026-12-08, iOS tasarımının yerine) — kullanıcı: yeşil ve benzeri renkler YOK
- Varsayılan tema koyu (#0B0B0C; yüzey #141414/#1F1F22; okuma #151518); kırmızı vurgu (#FF3B47 yazı, `--accent-fill` #D81F2C dolgu); açık temada #C8102E.
- "Bildim/bilinen" işaretleri altın (`--ok`). Özel tema "Orman" yerine "Şarap". Çubuklar düz (cam yok), kırmızı "DAL" yazısı, köşeler 6–8 px.
- Oku: arama alanı + "Kaldığın yerden" büyük afiş + yana kayan sıralar; Kitaplık ve Video: 2 sütunlu kapak/küçük resim ızgarası, kırmızı ilerleme çubuğu.

## Yumuşak pastel tasarım (2026-12-08, Netflix tasarımının yerine; kullanıcının verdiği örnek görselden esinlenildi)
- Krem arka plan (#FBF1E7→#F8E6D6), beyaz kartlar + çok yumuşak sıcak gölge, koyu kahve yazı (#2B211C / #6B5B52).
- Lavanta vurgu (#5146E0 yazı, #5B50F0 dolgu); pastel çipler (gök mavisi, şeftali, tereyağı sarısı, leylak, gül). YEŞİL YOK; başarı/bilinen = kehribar.
- Yazı tipi Plus Jakarta Sans (arayüz), Literata (okuma). Yuvarlak köşeler (kart 22–24 px, düğme/çip kapsül), havada duran beyaz alt çubuk, lavanta "+" düğmesi.
- Varsayılan tema yeniden açık; eski koyu-varsayılan kullanıcılar bir kez açığa çevrildi. Kalanlar: Tekrar takvimi gün şeridi değil; kartlar yalnız ortak ayarlardan stil alıyor.
- 2026-12-08 sade varsayılan palet (pastel tasarımın açık teması): zemin #F7F6F3, kart #FFF, yazı #22252A / #5F6368, çizgi #E6E4DF,
  indigo vurgu (#4F46E5 dolgu, #4338CA yazı, #EEF0FF açık), işaret #FDECC8, bilinen/başarı #8F5B0C, pastel çipler soluk. Yeşil yok.

## Dal 2.0 (2026-12-10) — Duolingo esintili tasarım (önceki tasarımların yerine)
- Beyaz zemin, eflatun ana renk (#7C3AED dolgu, #6D28D9 yazı, #F3EBFF açık), 2 px gri çerçeve, düğmelerde 4 px alt "dudak" (basınca iner),
  Nunito (arayüz) + Literata (okuma). Altın = bilinen/başarı/seri, mercan = hata. Koyu tema lacivert (#121826). Yeşil yok.
- CSS sonunda ajan blokları: "end of base design" satırının altında 2.0 · video (B) / books (C) / app (D) bölümleri.
- Seri + günlük hedef (`streakInfo`, `dailyProgress`, `settings.goal`; tekrar edilecek kelime yoksa hedef 1 metin), ilk açılış turu
  (`openOnboarding`, `settings.onboarded`; testte yalnız `?onb`), Ayarlar grupları.
- Kitap: EPUB (kendi zip okuyucusu + DecompressionStream; ZIP64 desteklenmez, açık mesaj) ve TXT; önizleme (`#impConfirm`); raf arama/sıralama;
  uyarlama hedef seviyesi, parça durumları, "sonraki N parçayı önceden uyarla" (maliyet 1×–3× aralığıyla önce sorulur), `roBlocked()` ikinci pencerede harcamayı engeller.
- Video: adımlı ekleme formu, canlı bağlantı kontrolü, transkript önizlemesi (<10 cümle "çok kısa"), süz/sırala, `v.finished`, `v.channel`.
- Geri al: tek `toastUndo` çubuğu (`#utoast`); yenisi gelince, süresi dolunca ya da uygulama gizlenince bekleyen silme `commitUndo()` ile yapılır.
- Testler: run.html artık video2/app2/books2.test.js de yükler (333 test).

## YouTube yer imi + cihazlar arası birleştirme (2026-12-10)
- Yer imi: kısa yükleyici (`BM_LOADER`, `dalBookmarklet()`, `dalBase()`, <600 karakter) `bm.js`yi (depo kökü, sw.js önbelleğe almaz) indirip Trusted Types politikasıyla çalıştırır; asıl kod bm.js içinde, ilk strateji oynatıcının kendi timedtext XHR cevabını yakalamak (`how="c"`). Video sekmesinde "Yer imini kur"; yükleyici kendi adresini (origin+path) içerir. YouTube sayfasında
  sırayla: player cevabındaki altyazı (json3; PO token yüzünden çoğu zaman boş) → oynatıcının İngilizce altyazısını açıp kendi `/api/timedtext…pot=`
  isteğini yeniden çekmek (çalışan yol) → transkript panelini kazımak (YouTube dilinde gelir). m.youtube.com desteklenmez ("Masaüstü sitesi" mesajı).
  "Dal'a ekle" → `#vadd=<gzip+base64url JSON>`; açılışta okunur, video eklenir (aynı videoId: transkripti değiştir / aç). "Kopyala" metni forma yapıştırınca bölünür.
- Ayarlar → Yedek → "Başka cihazdan birleştir" (`mergePlan`, `parseBackup`, `col().putAll()`): önizleme sonra birleştirme; hiçbir şey silinmez;
  kelimeler birleşir (son tekrarı yeni olan taraf kazanır), log birleşir, videolar videoId ile tekilleşir; ayarlar/anahtar alınmaz.
- Testler 355 (video3.test.js, sync.test.js eklendi).

## Premium cila + İlerleme (2026-12-10)
- `haptic(kind)` (tap/ok/success/warn; `settings.haptics`, Ayarlar → Görünüm "Titreşim"), `skeletonEl()` + liste iskeletleri (video listesi sekme açılınca çizilir),
  `emptyArt()` boş ekran çizimleri, `confetti()` günlük hedefte.
- İlerleme ekranı `#progress` (`showProgress`, `progressStats`, `bestStreak`, `heatEl` 12 hafta, `trendEl` seviye çizgisi `settings.history`'den, `barsEl` 8 hafta);
  girişler: Oku'da "İlerlemeni gör ›", Tekrar'da "İlerleme ›". Testler 368 (polish/progress.test.js).

## Apple tarzı premium tur (2026-12-21, önceki tasarımların yerine) — `PLAN-premium.md` uygulandı
- Tasarım: Apple mavisi (#007AFF dolgu / #0071E3 yazı; koyu #0A84FF), zemin #F2F2F7 (koyu #000), beyaz kartlar, ince ayırıcılar, sistem yazı tipi
  (arayüz) + New York → Literata (okuma). Kurallar `<style>` başında. Duolingo katmanı (2 px çerçeve, dudak) kaldırıldı. Yeşil yok; başarı/bilinen = kehribar.
- Oku: tarih + "Bugün" büyük başlığı, `section.today#daily` kartı (hedef halkası `#dRing`/`#dBar` stroke-dasharray, seri) ve içinde TEK ana
  eylem `renderTodayAction()` (`#resumeBox`): tekrar hedefi bitmemişse "N kelimeyi tekrar et" → yarım metin/video kartı → tekrar → "Yeni metin hazırla".
  Sıralar `#homeRails`'te. Yüzen "+" (`#fab`) gizli; üst çubukta "+" (`quickAdd()`, `AB_ICON.plus`) Oku/Kitaplık/Video'da.
- Tekrar: hafta şeridi (`.wkstrip`/`.wkday`, `calday` DEĞİL — testler ay ızgarasındaki `.calday`'i arar), ay takvimi `details.calmore` ("Tam takvim") içinde.
- Sesli okuma (B): Web Speech, ücretsiz (`ttsAvailable`, `speak`, `ttsStop`, `toggleReadAloud`, `renderTtsSettings`; `settings.ttsVoice/ttsRate`).
  İngilizce ses yoksa hiçbir dinle düğmesi çizilmez. Okuyucuda üst çubuktan; okunan cümle `.s.speaking`.
- Boşluk doldurma (C): Tekrar kartı, cümle kayıtlıysa ve kelimeyi içeriyorsa boşluklu sorar (`formRegex`); `settings.cloze !== false` (varsayılan açık,
  Ayarlar → Okuma "Tekrarda boşluk doldurma"). Aralıklar değişmedi. Klasik kartı sınayan eski testler cloze'u kapatıyor.
- Yedek hatırlatması (D): Defter'de kelime varsa, en eskisi ≥7 gün ve 14 gündür yedek yoksa; "Şimdi değil" 14 gün erteler.
- Anlama soruları (E): `genPrompt` aynı istekte 3 çoktan seçmeli soru ister (ek istek yok); `cleanQuestions`, `d.questions`, cevaplar `d.quiz`
  (`renderQuizSec`, Bitirdim'den sonra). Eski metinlerde bölüm yok. Birleştirmede yeni `quiz.at` kazanır.
- Antigravity işçi düzeni Dal'da kuruldu: `scripts\agy.cmd <model> <plan|auto>`, `scripts/agy-worker-settings.json`, `AGENTS.md`,
  sözdizimi kontrolü `node scripts/check.mjs` (tek `<style>` kuralını da denetler). Bu turda 4 Hydrogen işi ≈ Gemini haftalığının %2'si.
- Testler 381 (speech/cloze/quiz.test.js eklendi).

## Dal 1.0 — final sürüm (2026-12-21)
- Kullanıcı aktif geliştirmeyi bıraktı; bundan sonra yalnız bulduğu hataların düzeltmesi. Tasarım Apple yönünde kaldı (yeniden tasarım yok, cila).
- Sürüm: `APP_VERSION` ("1.0") + `APP_DATE`, Ayarlar → Hakkında (`#aboutBox`, `#appVer`; "Başlangıç turunu göster" orada). `sw.js` `dal-v10` (2026-12-21 cila turu: `shots/review/polish.md`).
- Logo: açık kitaptan filizlenen dal, kehribar yapraklar, Apple mavisi degrade. `icons/`: icon-192/512 (any, yuvarlak köşeli),
  maskable-192/512 (tam zemin, %82 güvenli alan), apple-touch-icon (180), favicon-32, dal.svg (favicon). Manifest tema #F2F2F7.
- API anahtarı kaydedilince ücretsiz deneme: `verifyKey()` → `GET /v1/models` (para harcamaz), `KEY_CHECK` mesajları.
- Hatalar: `makeSample` 400 "credit balance" → `no_credit`, 404 → `not_found`, 5xx → `server`; `errorCopy` Türkçe karşılıklar.
  `ACCOUNT_ERRORS` (no_key/bad_key/no_credit/forbidden) `topicHints`/`chooseArticles`'ta yutulmaz (önce "madde bulunamadı" görünüyordu).
- Anahtarsız konu gönderilince Ayarlar anahtar kutusunda açılır; `#homeNotice` konu kutusunun hemen altında; toast satır kırar.
- Cila: Kitaplık kartında çöp kutusu simgesi (iki dokunuş korunur, `TRASH_SVG`), Defter'de boş ilerleme çubuğu gizli, Tekrar açıklaması
  `details.rvhow` içinde, kart Türkçesi kelimenin altında, Defter rozeti nötr (`#nbCount`), hedef seçenekleri sayı+birim, %0 halkada nokta yok.
- Testler: `tests/final.test.js`; `run.html?only=<suite adı parçası>` tek bölümü çalıştırır. Toplam 389.
- Ekran görüntüleri: `shots/final/before`, `shots/final/after` (örnek veriyle, 412×915).

