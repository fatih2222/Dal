# Dal — proje notları

Türkçe konuşan bir okur için seviyeye göre İngilizce okuma uygulaması: metin, kitap, video, kelime defteri, aralıklı tekrar.
Tek dosyalık PWA, GitHub Pages'te: https://fatih2222.github.io/Dal/ (repo `fatih2222/Dal`, dal `main`).
Kullanıcı telefonda ve tablette Chrome'dan ana ekrana ekleyerek kullanıyor. Sürüm 1.0: yalnız kullanıcının istediği düzeltme ve eklemeler.

**Ayrıntılar `docs/notlar.md`'de** (mimari, puan hesabı, video, yer imi, tekrar, kitap, testler, açık fikirler).
Bir alanı değiştirmeden önce oradaki bölümünü oku; öğrendiğin ayrıntıyı oraya yaz, bu dosyayı kısa tut.

## Kullanıcıyla çalışma kuralları
- Sade Türkçe; kullanıcı programlamada yeni, teknik terimleri açıkla.
- **`git push` yalnızca kullanıcı açıkça "Yükle" dediğinde.** Önce yerelde commit. "Sormadan bitir" derse adımlarda sorma,
  ama son yüklemeyi yine onayla yap.
- **API anahtarı hiçbir dosyaya, koda, commit'e yazılmaz.** Gerçek API denemesi gerekiyorsa kullanıcı anahtarı yerel kopyadaki
  "API anahtarı" kutusuna kendisi girer; iş bitince oradan sil.
- API harcayan denemeden önce tahmini maliyeti söyle ve onay al; Anthropic bakiyesi küçük.
- Her değişiklikten sonra testleri çalıştır, sonucu söyle. Ölçmeden "daha iyi" deme.

## Model yönlendirmesi
Claude planı dar, koru. Ana oturum planlar, diff'i inceler, testleri çalıştırır, commit'ler.
1. Küçük düzeltme (~10 araç çağrısı): bu oturumda.
2. İyi tanımlanmış uygulama işi: `.agy/task.md`'ye kesin tanım (dosyalar, fonksiyon adları, kurallar, uç durumlar) yaz, Antigravity'de
   `gemini-4-hydrogen-medium` (`auto`) ile çalıştır; rapor `.agy/report.md`. Olmazsa `gemini-4-neon-medium`. Antigravity üzerinden
   Claude Sonnet yalnız ikisi de başarısızsa ya da Gemini kotası bittiyse (karmaşık iş başına kendi haftalık havuzunun ~%10'u; Hydrogen ~%0,3). Aynı anda tek işçi.
3. Claude Code alt ajanı yalnız bu uygulamanın araçları gerektiğinde ya da Google kotası bittiğinde: arama/mekanik iş Haiku 5.5,
   normal iş Sonnet 5.6 (`medium`); Opus/Fable yalnız kullanıcı isterse.
- **Ana oturumun modeli ve eforu** (oturum başında seçilir, ortasında değiştirmek önbelleği bozabilir): kapsamı belli küçük iş
  Sonnet 5.6 `medium` (metin/renk düzeltmesi `low`); çok parçalı iş, işçi yönetimi, tasarım Opus 5.6 `medium`; zor hata, puan hesabı,
  depolama ya da veri kaybı riski Opus 5.6 `high`. `xhigh` yalnız `high` yetmezse; `max` yalnız kullanıcı isterse.
- Antigravity'deki Claude hâlâ 5.5 (`claude-sonnet-5-5-medium`); 5.6 orada yok (2026-12-25, `agy models`).
- `agy` yalnız kullanıcının kendi kabuğunda çalışır (`run_in_terminal`), Bash'te asla: `scripts\agy.cmd <model> <plan|auto>`.
  İşçi kuralları `AGENTS.md`; işçiler commit/push yapmaz, `sw.js`, manifest ve ayar dosyalarına dokunmaz.

## Dosyalar
- `index.html` — uygulamanın tamamı (~870 KB, çoğu kelime verisi). Bütün okuma; `grep` ile bul, küçük parçalar değiştir. Tek `<style>` bloğu.
- `sw.js` — önbellek. `VERSION` değişirse telefonda iki kez aç-kapa gerekir; yalnız `index.html` değişirse bir kez yeterli.
- `bm.js` — YouTube yer iminin kodu. `icons/` — kaynak `dal.svg` + `dal-maskable.svg`, PNG'ler `node scripts/make-icons.mjs`.
- `bench/` — zorluk puanı ölçümü ve kelime verisi betikleri (`bench/README.md`).

## Çalıştırma ve doğrulama
- Yerel sunucu: `preview_start` ile `dal` (`py -m http.server 8765`). Söz dizimi kontrolü: `node scripts/check.mjs`.
- Testler: `http://localhost:8765/tests/run.html?r=<sayı>`; `window.__T.done` olana kadar bekle, `__T.passed` / `__T.failed` oku.
  `?only=<bölüm adı parçası>` tek bölümü çalıştırır (uygulamayı açan bölüm de seçilmezse "Akış" ve uygulama koduna dayanan testler çöker; o zaman hepsini çalıştır). API harcamaz (sahte cevaplar, ayrı veritabanı).
  **Tarayıcı paneli görünür olmalı**; gizliyken PDF ve video zamanlama testleri takılır, o zaman bir kez daha çalıştır.
- Elle denemede `127.0.0.1:8765` kullan; `localhost` test paketiyle veritabanını ve yazma kilidini paylaşır.
- Push sonrası: `curl` ile `https://fatih2222.github.io/Dal/index.html?n=<rastgele>` içinde yeni kodu ara, sonra canlı test
  sayfasını aç; dış sitede sonucu `#sum` metninden oku.
- Çalışma kopyası CRLF olabilir: Python ile değiştirirken önce `\n`'e çevir.
- Panelde telefon boyutu ekran görüntüsü bazen yanlış çizilir; yerleşimi DOM ölçümüyle doğrula.

## Tasarım
- Geçerli kurallar `index.html`'de `<style>` başındaki yorumda (Apple tarzı); yeni ekranda oradaki sınıfları kullan.
- Vurgu rengi gül kurusu (#9A4E63 yazı, #A2566A dolgu; yorumdaki "system blue" eski). **Yeşil hiçbir yerde yok**; başarı/bilinen = kehribar.
- Bulanıklık yalnız çubuk, menü ve toast'ta. Her kontrol en az 44 px. Yeniden tasarım yok, yalnız cila.

## Sağlamlık kuralları
- `state.loadFailed` ise hiçbir şey yazılmaz (boş varsayılanlar gerçek verinin üstüne geçmesin).
- Uzun işler (`generate`, `switchMode`) okur ekrandan ayrıldıysa ekranı değiştirmez; `sleep(ms, signal)` iptalle biter.
- Aynı kelime/cümle için ikinci dokunuş yeni istek göndermez (`lookupRuns`, `sentRuns`).
- Defter `nbDirty` ile uygulama gizlenince hemen yazılır; service worker yalnız başarılı sayfa cevabını saklar.
- Geri tuşu tek "bekçi" geçmiş adımıyla çalışır (`syncGuard`, `handleBack`); asla `history.go(-n)` kullanma, uygulamadan dışarı taşar.
- Puan hesabı değişirse `SCORE_V`'yi artır (bitmiş metinler açılışta yeniden puanlanır).
- Cümle bölme değişirse `SPLIT_V`'yi artır (belgede `splitV`); eski metinlerin cümle numaraları bozulmamalı.
- `TITLES` (unvanlar) ile `VIEW_TITLES` (ekran başlıkları) farklı global adlar.
