# Dal — ayrıntılı notlar

Gerektiğinde ilgili bölümü oku (`grep -n "^## " docs/notlar.md`). Kurallar `CLAUDE.md`'de; çelişirse o ve kod geçerli.
Eski tasarımların (Material, iOS, Netflix, pastel, Duolingo) notları silindi; git geçmişinde duruyor.
Test sayıları yazıldıkları günündür.

## Mimari
- **Depolama:** `localDb()` — IndexedDB, eski artifact veritabanıyla aynı biçim (`col().doc(id).set/delete`, `col().get()`).
  Belgeler: `kind` = `text`, `import`, `settings`, `notebook`, `snapshot`, `errlog`.
- **API:** `makeSample()` — `fetch` ile `https://api.anthropic.com/v1/messages`, akışlı (SSE), `anthropic-version: 2026-10-21`,
  `anthropic-dangerous-direct-browser-access`. `sample.json()` bozuk JSON'da bir kez yeniden dener; düzeltme turları JSON şeması
  (`output_config.format`) kullanır. Modeller `TIERS`: `default` ve `quick` = `claude-haiku-5-5`; `vision` (taranmış sayfa/fotoğraf
  okuma) = `claude-sonnet-5-5` (sunucu tarafı fallback başlığıyla). Haiku seçimi 20 metinlik karşılaştırmaya dayanıyor: seviye
  isabeti Sonnet'e yakın, maliyet ~1/10 (metin başına ~0,5 sent).
  Görsel okuma Sonnet 5.5'te: kullanıcı Haiku 5.5'i denedi, en verimlisi bu çıktı. Yeni bir Haiku çıkarsa aynı sayfalarda karşılaştır.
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
- İsim çakışmasına dikkat: global `TITLES` (unvanlar) ve `VIEW_TITLES` (ekran başlıkları) ayrı.

## Zorluk puanı ölçümleri (OneStopEnglish)
Başlangıç: Spearman 0,72, üçlü doğruluk %96, seviye içi SS 7,9/8,6/11,7. Şimdi (SCORE_V 5): Spearman 0,72, üçlü %95,
SS 6,7/6,4/8,7, "liste dışı" payı %0,34–0,73. Flesch-Kincaid: 0,57 / %94. Cümle uzunluğunu puana katmak (0,8 × ortalama cümle uzunluğu)
yarı-yarı sınamada Spearman 0,67→0,70, üçlü %94→%98 veriyor; puanın anlamı korunsun diye katılmadı.

## Video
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

## YouTube yer imi + cihazlar arası birleştirme
- Yer imi: kısa yükleyici (`BM_LOADER`, `dalBookmarklet()`, `dalBase()`, <600 karakter) `bm.js`yi (depo kökü, sw.js önbelleğe almaz) indirip Trusted Types politikasıyla çalıştırır; asıl kod bm.js içinde, ilk strateji oynatıcının kendi timedtext XHR cevabını yakalamak (`how="c"`). Video sekmesinde "Yer imini kur"; yükleyici kendi adresini (origin+path) içerir. YouTube sayfasında
  sırayla: player cevabındaki altyazı (json3; PO token yüzünden çoğu zaman boş) → oynatıcının İngilizce altyazısını açıp kendi `/api/timedtext…pot=`
  isteğini yeniden çekmek (çalışan yol) → transkript panelini kazımak (YouTube dilinde gelir). m.youtube.com desteklenmez ("Masaüstü sitesi" mesajı).
  "Dal'a ekle" → `#vadd=<gzip+base64url JSON>`; açılışta okunur, video eklenir (aynı videoId: transkripti değiştir / aç). "Kopyala" metni forma yapıştırınca bölünür.
- Ayarlar → Yedek → "Başka cihazdan birleştir" (`mergePlan`, `parseBackup`, `col().putAll()`): önizleme sonra birleştirme; hiçbir şey silinmez;
  kelimeler birleşir (son tekrarı yeni olan taraf kazanır), log birleşir, videolar videoId ile tekilleşir; ayarlar/anahtar alınmaz.
- Testler 355 (video3.test.js, sync.test.js eklendi).

## Maliyet, tekrar, veri ve oynatıcı (2026-12 büyük tur)
- Alt sekmeler 5: Oku, Kitaplık (Metinlerim | Kitaplarım; eski `trees` ekranı Metinlerim'i açar), Video, Defter, Tekrar.
- Kelime kartının önünde Türkçe anlam. Defter'deki kelime yeniden sorulmaz (0 istek, "Bu bağlamda yeniden sor").
- Maliyet: cümle çevirisi yalnız kart dönünce; cümle kartı açılışta 0 istek; İngilizce başlık doğrudan Wikipedia maddesiyse topicHints/chooseArticles atlanır;
  aynı konu uyarısı; kaynak uzunluğu metin boyuna göre; taranmış PDF/fotoğraf önce sayfa sayısı + tahmini maliyetle onay ister.
- `splitSentences` kısaltma/baş harf korur; belge başına `splitV` (eski metinler 1, yeniler 2) — eski cümle numaraları bozulmaz.
- Tekrar: Bilemedim / Zor / Bildim; bilinmeyen oturum sonunda bir kez daha; oturum 20 kelime; eski Defter `nb.sv=2` ile bir kez çevrildi.
- Veri: Yedekle/Geri yükle, persisted() durumu, iki pencere kilidi (`state.readOnly`), kayıt başarısızsa uyarı, pdf.js SRI + crossOrigin.
- Video oynatıcı: araç çubuğu `vToolbar`, ilerleme çubuğu, bölümler, yan transkript, A-B/3× tekrar, altyazı aç/kapa, "Türkçesi her zaman", kelime vurgusu,
  klavye, bitiş kartı, küçük oynatıcı, sessiz, uyku zamanlayıcısı.
- Kapalı kelime kartı `inert` + `aria-hidden`. Manifest/theme-color #F2F2F7 (koyu #000).
- Hız: kelime düzeyi arama önbelleği; uzun transkriptte ekran dışı satırlar geç çizilir (1500 satırlık video ~390→~50 ms).

## Kitap, seri, geri al (2026-12-10)
- Seri + günlük hedef (`streakInfo`, `dailyProgress`, `settings.goal`; tekrar edilecek kelime yoksa hedef 1 metin), ilk açılış turu
  (`openOnboarding`, `settings.onboarded`; testte yalnız `?onb`), Ayarlar grupları.
- Kitap: EPUB (kendi zip okuyucusu + DecompressionStream; ZIP64 desteklenmez, açık mesaj) ve TXT; önizleme (`#impConfirm`); raf arama/sıralama;
  uyarlama hedef seviyesi, parça durumları, "sonraki N parçayı önceden uyarla" (maliyet 1×–3× aralığıyla önce sorulur), `roBlocked()` ikinci pencerede harcamayı engeller.
- Video: adımlı ekleme formu, canlı bağlantı kontrolü, transkript önizlemesi (<10 cümle "çok kısa"), süz/sırala, `v.finished`, `v.channel`.
- Geri al: tek `toastUndo` çubuğu (`#utoast`); yenisi gelince, süresi dolunca ya da uygulama gizlenince bekleyen silme `commitUndo()` ile yapılır.

## Titreşim, iskeletler, İlerleme ekranı
- `haptic(kind)` (tap/ok/success/warn; `settings.haptics`, Ayarlar → Görünüm "Titreşim"), `skeletonEl()` + liste iskeletleri (video listesi sekme açılınca çizilir),
  `emptyArt()` boş ekran çizimleri, `confetti()` günlük hedefte.
- İlerleme ekranı `#progress` (`showProgress`, `progressStats`, `bestStreak`, `heatEl` 12 hafta, `trendEl` seviye çizgisi `settings.history`'den, `barsEl` 8 hafta);
  girişler: Oku'da "İlerlemeni gör ›", Tekrar'da "İlerleme ›". Testler 368 (polish/progress.test.js).

## Apple tarzı premium tur (2026-12-21)
Vurgu rengi sonradan gül kurusu oldu (`4f2d628`); aşağıdaki mavi değerler eski.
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

## Dal 1.0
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

## Hata avı (2026-12-25)
- Bitirme bilgisi iki sürümden okunur (`docViews`, `doneAt`, `finishTimes`): Orijinal/Uyarlanmış geçişi bitmiş parçayı ve seriyi bozmaz. Alan kopyalama yalnız `loadView` ile (boş alanlar da silinir).
- Birleştirme (`mgKeep`) bitirmeyi, paralı uyarlamayı ve dal bağlantısını hiçbir yönde kaybetmez.
- Yedek, kayıt başarısızsa belleği esas alır. Veritabanı bağlantısı kapanırsa bir kez yeniden açılır (`localDb`).
- Metinden kısa, noktasız satır silinmez: altı boş başlık paragraf olur (`textToBlocks`, `cleanPdf`, `xhtmlBlocks`).
- Paralı istekler: cevap, istek anındaki belgeye yazılır; aynı istek iki kez gitmez (`once1`); yarıda kesilen cevap hatadır (`cut`).
- Kullanıcının kararı bekleniyor: bitmiş metin silinince o günün serisi de düşüyor; yalnız tekrarla sürdürülen seri 3000 kayıtta takılıyor.

## Açık fikirler
- Dokunuşlardan kişisel kelime bilgisi öğrenmek (en değerli sonraki adım; ortak kelime ve sıklık tahminlerinin hatalarını da düzeltir).
- Türkçe ortak kelime "en fazla B1" kuralını kullanıcının dokunuşlarıyla sınamak.
- Cümle uzunluğunu puana katmak (yukarıdaki deney).
- (Yedekle/geri yükle 2026-12 eklendi: Ayarlar → Yedek, `dal-yedek-*.json`, API anahtarı dahil değil.)
