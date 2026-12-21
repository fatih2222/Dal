# Dal 1.0 — görsel ve hareket incelemesi (Gemini, 2026-12-21)

**Nasıl yapıldı:** `node scripts/review-capture.mjs` uygulamayı telefon boyutunda (412×915, Android Chrome taklidi) örnek veriyle
açtı; Claude API sahteydi (para harcanmadı). 27 ekran görüntüsü (5 ekran açık + koyu) ve 6 kısa kayıt (WebM + saniyede bir kare
gösteren `*-kareler.png`). `scripts\review-dal.cmd` bunları 5 partide **Gemini Carbon (High)**'a salt okunur (plan modu, komut yok)
gösterdi. Ham cevaplar: `gemini-a.md` (ana ekran, okuyucu, kart, kitaplık, hata) · `gemini-b.md` (video, Defter, Tekrar, Ayarlar,
İlerleme) · `gemini-c.md` (boş durumlar, ilk açılış) · `gemini-d.md` / `gemini-e.md` (kayıtlar). Ayrıntılı "Fix" önerileri orada.

**Sayılar:** 108 ham bulgu → birleştirilip ayıklanınca **62 bulgu** (14 yüksek, 34 orta, 14 düşük). Kayıt hatasından doğan ya da doğrulanamayan bulgular çıkarıldı (en altta).
Çakışan bulgular birleştirildi; kaynak sütunu hangi ham dosyada olduğunu söyler.

## İlk 10 (etkiye göre)
1. **Kelime kartı açılınca zıplıyor:** anlam gelince kart bir karede ~70 px büyüyor; kart çevrilince boyu küçülüp yine zıplıyor. (d)
2. **Tekrar kartları animasyonsuz değişiyor:** "Kelimeyi göster" ve her cevapta kart anında yer değiştiriyor, boyu ~85–100 px oynuyor, düğmeler kayıyor. (b, d)
3. **Sekme geçişlerinde beyaz parlama:** alt sekmeler ve ekran açılışları sayfa yeniden yükleniyormuş gibi bir an beyazlayıp kayıyor. (d, e)
4. **Basınca tepki yok:** düğmeler, çipler, sekmeler, kartlar dokununca kararmıyor/küçülmüyor; uygulama "ölü" hissettiriyor. (d, e)
5. **Okurken alt sekme çubuğu duruyor:** okuyucu ve video oynatıcıda 5 sekmeli çubuk + kırmızı rozetler metnin altını kaplıyor; Apple Books'taki gibi gizlenmeli. (a, d, e)
6. **Anahtar yokken ilk ekran yanlış yönlendiriyor:** ilk açılışta en büyük düğme "metin hazırla" ama anahtarsız çalışmıyor; anahtar girme bağlantısı küçük ve aşağıda. (c)
7. **Video sekmesi kalabalık:** boşken hem büyük tanıtım kartı hem de tüm "Yeni video" formu açık; video varken de form hep açık duruyor. (b, c, e)
8. **Ayarlar'da kafa karıştıran "Puan 43" kutuları:** aynı değer iki kez, "C1" çipiyle yan yana "C1 Puan 43" gibi okunuyor; başlık ortalanmamış; koyu temada köşelerde beyaz izler. (b, e)
9. **Bakiye bitti hatası zayıf:** console.anthropic.com tıklanamıyor, "Tekrar dene" ana mavi düğme (ama boşuna), kapatma yok, Ayarlar'a kısayol yok. (a)
10. **Kelime kartının arka yüzü ön yüzden az şey gösteriyor:** çevirince yalnız kelime + Türkçe kalıyor, "Daha fazla" yazısı yine duruyor; kart da altındaki metni yarıdan kesiyor (gölge/karartma yok). (a, d)

## Hareket ve geçişler
| # | Bulgu | Yer | Önem | Kaynak |
|---|---|---|---|---|
| M1 | Kelime kartı, anlam yüklenince tek karede ~70 px büyüyor; yükseklik animasyonu ya da sabit min-height yok | v2 t=1.3–1.9 s | yüksek | d |
| M2 | Kart çevirme (rotateY) sırasında alt panel ekran kenarlarından ayrılıyor, arka yüz ~65 px kısalıyor | v2 t=3.2–4.8 s, 03b | yüksek | a, d |
| M3 | Tekrar: göster/cevap anında (0 ms) değişiyor, kart boyu ~85 px oynuyor, cümle yeniden kırılıyor, "Bitir" yukarı-aşağı kayıyor | v3, 07b/07c | yüksek | b, d |
| M4 | Ekran açılışı ve sekme geçişlerinde bir karelik beyaz parlama + içeriğin soldan/aşağıdan kayması | v1 t=1.3 s, v4 her geçiş | yüksek | d, e |
| M5 | Kart açıkken başka kelimeye dokununca metin anında değişiyor, boy zıplıyor; önceki kelimenin vurgusu kalıyor | v2 t=5.7–7.6 s | orta | d |
| M6 | Kart açılınca dokunulan kelime/cümle kartın altında kalıyor; kayma sonunda kart 24 px daha yukarı "oturuyor" | v2 t=8.6–9.7 s | yüksek | d |
| M7 | Tema değişince tüm ekran bir karede çakıyor (geçiş yok) | v5 t=2.8/4.4/6.0 s | orta | e |
| M8 | Ayarlar kapanırken karartma erken kayboluyor, alt sekme çubuğu kapanan panelin üstüne biniyor | v5 t=0.8, 7.5 s | yüksek | e |
| M9 | Video'dan geri dönerken iki "Video" başlığı üst üste biniyor, üst çubuk çizgisi yanıp sönüyor | v6 t=8.6 s | orta | e |
| M10 | Basılı durum (pressed) geri bildirimi yok: ana düğmeler, Bilemedim/Zor/Bildim, çipler, sekmeler, kartlar | v1, v3, v4, v5 | orta | d, e |
| M11 | Tekrar sırasında sayaç sessizce "2 / 5 → 3 / 6" oluyor (bilinmeyen sona eklenince), ilerleme çubuğu yok, rozet geç güncelleniyor | v3 | orta | d |
| M12 | Ayarlar kaydırılınca içerik yapışkan başlığın altında yarıdan kesik görünüyor (başlıkta ayırıcı/arka plan yok) | v5 t=1.9–7.5 s | orta | e |

## Yerleşim ve bileşenler
| # | Bulgu | Yer | Önem | Kaynak |
|---|---|---|---|---|
| L1 | Okuyucu ve video oynatıcıda alt sekme çubuğu ve rozetleri görünür kalıyor; okuma alanını ~60 px daraltıyor | 02, 05b, v2, v6 | yüksek | a, d, e |
| L2 | Video sekmesi: boşken tanıtım kartı + açık form birlikte (iki ayrı talimat); doluyken form hep açık | 05, 13, v4 | yüksek | b, c, e |
| L3 | Ayarlar: "Puan 43" iki kez, C1 çipiyle aynı satıra düşüyor; değer gri yer tutucu gibi görünüyor; "Seviye testini yap" yeri tuhaf | 08, v5 | yüksek | b, e |
| L4 | Koyu temada Ayarlar paneli köşelerinde beyaz izler; panel siyah zeminde kayboluyor, tutamak neredeyse görünmez | 08-koyu, v5 | yüksek | b, e |
| L5 | Kitaplık kartlarının üst %60'ı boş, her kartta kalıcı çöp kutusu; seviye ve ilerleme gösterilmiyor (yarım metinde çubuk yok) | 04 | yüksek | a |
| L6 | Kelime kartında karartma/üst çizgi yok; beyaz kart beyaz sayfada metni harflerin ortasından kesiyor | 03, 03b, v2 | orta | a, d |
| L7 | Kart başlığında ses (44 px) ve × (~30 px) düğmeleri farklı boyda, × küçük | 03, v2 | orta | a, d |
| L8 | Tekrar cevap düğmeleri farklı genişlikte, "Zor" da mavi tonlu; koyu temada "Zor" zayıf kontrastlı; aralık (3 gün vb.) yazmıyor | 07c, v3 | orta | b, d |
| L9 | "Bitir" düğmesi cevap düğmelerinin hemen altında (yanlışlıkla basılır); üstte çıkış yok | 07c, v3 | orta | b, d |
| L10 | Boşluk doldurmada asıl ipucu (Türkçe anlam) soluk dipnot gibi; tekrar eden "Boşluğa hangi kelime gelir?" öne çıkıyor; cevapta Türkçe yok | 07b, v3 | orta | b, d |
| L11 | Defter üst bölümü ekranın yarısını kaplıyor: açıklama + "Tekrar et" + arama + 6 çip + sıralama; sıralama çipi süzgeç çipine benziyor | 06, v4 | orta | b, e |
| L12 | Defter'de "Tekrar et (5 kelime)" düğmesi arama kutusuna yapışık | 06 | orta | b |
| L13 | Defter satırlarında tam genişlik ilerleme çubukları kalabalık; "Yeni" satırlarında açıklamasız mavi nokta | 06 | orta | b |
| L14 | Koyu temada arama kutusu ve çipler siyah zeminde kayboluyor; "5" rozeti kontrastı düşük | 06-koyu | orta | b |
| L15 | Video oynatıcı araç çubuğunda bütün simgeler etkin (mavi) görünüyor; hangisinin açık olduğu anlaşılmıyor | 05b, v6 | yüksek | b |
| L16 | Transkriptin ilk satırı araç çubuğu çizgisine değiyor; zaman damgaları metinle hizasız; etkin satır çerçevesi köşelerde taşıyor | 05b | orta | b |
| L17 | Üst çubuktaki "+" ve ⚙ sekmeden sekmeye yer değiştiriyor ya da kayboluyor (Ayarlar yalnız Oku'da) | v4, 11–15 | orta | c, e |
| L18 | Dört boş sekme dört farklı boş durum düzeni kullanıyor (ortalı simge + sola yaslı metin, farklı düğme genişlikleri) | 11–15 | yüksek | c |
| L19 | Boş Kitaplık çıkmaz sokak: düğme yok, yalnız üstteki "+" var | 12 | orta | c |
| L20 | Boş Defter'de işe yaramayan arama + sıfır sayılı 6 çip boş durumun üstünde duruyor | 14 | orta | c |
| L21 | İlk açılış turu ekranın üst yarısına sıkışmış, alt yarı boş; logo/görsel yok; HTML madde işaretleri | 16 | orta | c |
| L22 | Segment kontroller (~52 px) Kitaplık ve Tekrar başlıklarını bastırıyor | 04, 07, 12, 15 | orta | c |
| L23 | Tekrar'da "İlerleme ›" ve "Tam takvim" kart dışında yüzen bağlantılar; ritmi bozuyor, dokunma alanı <44 px | 07, v4 | orta | b, e |
| L24 | Ana ekranda üç ayrı mavi ana düğme yarışıyor; konu kutusu boşken gönder düğmesi etkin görünüyor; arama simgesi "ara" çağrıştırıyor | 01, 11, v1 | orta | a, c, d |
| L25 | Kartların gölge/çerçeve kullanımı ana ekranda tutarsız; konu çiplerinde ağır gölge | 01, 01-koyu, 11 | orta | a, c |
| L26 | Üç farklı metin kutusu stili (Oku, Video, Defter); Video formunda yer tutucu serif yazı tipinde | 05, 13 | orta | b, c |
| L27 | "Devam ettiklerin" küçük resmi boş şeftali kare (koyu temada da açık renk), ilerleme çubuğu kısa, bilgi yok | 01, 01-koyu | orta | a |
| L28 | Yerimi ("Tek dokunuşla ekle") telefonda çalışmadığı halde büyük düğme olarak duruyor | 13 | orta | c |
| L29 | Anahtarsız uyarıdaki "Anahtarı gir · Nasıl çalışır?" bağlantıları 44 px'ten küçük | 11 | orta | c |
| L30 | Video listesi kartında çift ilerleme göstergesi ve büyük koyu "⋯" dairesi | 05 | düşük | b |
| L31 | Sekme rozetleri: Defter'de kalıcı sayı (12/13) acil "Tekrar" rozetiyle yarışıyor; rozetler simge çizgisinin üstüne biniyor | 01, v4 | düşük | a, b, e |
| L32 | Seçili "Tekrar" sekme simgesi dolmuyor (diğerleri doluyor); Kitaplık simgesi seçiliyken iki kitap sırtı birleşiyor | v4, 15 | düşük | a, c, e |
| L33 | İlerleme: 12 haftalık ısı haritasında tek harfli günler (P, S, Ç, P…) belirsiz; gelecek günler sert kutular; "bugün" çerçevesi taşıyor | 09 | orta | b |
| L34 | İlerleme istatistiklerinde 0 değerleri de mavi; etiketler karışık; açıkken alt çubukta "Oku" seçili kalıyor | 09 | düşük | b |
| L35 | Hafta şeridinde etkin gün kutusundaki nokta sıkışık; Ayarlar'daki 5'li "Günlük hedef" segmenti dar | 07, 08 | düşük | b |
| L36 | Alt sekme etiketleri ekran altına çok yakın (~4 px) | 11–15 | düşük | c |

## Yazı ve görünüm
| # | Bulgu | Yer | Önem | Kaynak |
|---|---|---|---|---|
| T1 | Kartın Türkçe anlamı etkileşim mavisinde (bağlantı gibi); koyu temada kontrast ~3,3:1 | 03, 03-koyu | orta | a |
| T2 | Koyu okuyucu: saf beyaz serif yazı saf siyah zeminde (göz yorar); işaret vurgusu çamurlu zeytin rengi (okuyucu ve tekrar kartı) | 02-koyu, 07c-koyu | orta | a, b |
| T3 | İç ölçüm dili kullanıcıya görünüyor: "Hedef 48, metin puanı 48 (B1)", "C1 (sıklığa göre tahmin)" (iki satıra da kırılıyor) | 02, 03, v2 | orta | a, d |
| T4 | Okuyucu yan boşlukları dar (16 px) | 02 | düşük | a |
| T5 | Boş Tekrar'da gereksiz takvim süsü; boş günlük halka "dolu pastel daire" gibi; "0 gün seri" ifadesi ve alev simgesi zayıf (gri damla gibi) | 11, 15 | düşük | c |
| T6 | Görsel gürültü: `<details>` üçgenleri tarayıcı varsayılanı, biçimsiz | 06, 07 | düşük | b, c |

## Türkçe metin
| # | Bulgu | Yer | Önem | Kaynak |
|---|---|---|---|---|
| C1 | Bakiye hatası: düz metin URL, yanlış öncelikli "Tekrar dene", kapatma ve "Anahtarı değiştir" yok. Öneri: "Anthropic hesabında bakiye kalmamış. Bakiye yükledikten ya da başka bir anahtar girdikten sonra yeniden deneyebilirsin." + "Bakiye yükle ↗" | 10 | yüksek | a |
| C2 | İlk açılış turu: "serin büyür" belirsiz, "Defter’ine" yazımı, 1/3. adımda "Başlayalım" (→ "Devam") | 16 | orta | c |
| C3 | Günlük hedef kartı dil bilgisi ("4 / 5 kelime tekrar" gibi kesik ifade) | 01 | düşük | a |
| C4 | "Bu hafta" kartı Pazartesi günü 9 günlük seriyle çelişen bir mesaj veriyor | 09 | orta | b |
| C5 | Adlandırma tutarsız: Defter / Defterim / "Defter’in henüz boş"; "Bugün" / "Bu gün" | 06, 14, 15 | düşük | c |
| C6 | Video boş durumu "konuşmanın yazısını okur" ifadesi yapay; Ayarlar'da eski "ilerleme çubuğu" sözü | 13, 08 | düşük | b, c |
| C7 | "FİKİR LAZIMSA" büyük harf ve günlük dil, Apple tarzı tonla uyumsuz | 01 | düşük | c |
| C8 | Anahtarsız uyarı cümlesi dolambaçlı, "seviye testi" bağlantısız | 11 | düşük | c |

## Çıkarılanlar (yanlış alarm ya da kayıt hatası)
- "Defter ve Tekrar sekmeleri boş ekran" ve "Video'da iskelet + boş durum birlikte": betik ilk turda ekranları `show()` ile açmıştı
  (sekme çizilmeden). Betik `goTab()` ile düzeltildi, ekranlar yeniden çekildi, b ve c partileri yeniden soruldu; bu bulgular kalktı.
- "Ana ekran aşağı kaydırılmış görüntü aynı": kayıt hatası (kaydırma o turda işlemedi; betik düzeltildi).
- "Okuyucuda ilerleme göstergesi yok": uygulamada `#readprog` var; görüntüde ince olduğu için görülmemiş olabilir (en fazla "çok silik").
- "Kartın altından 2–3 px metin sızıyor": ekran görüntülerinde doğrulanamadı.
- "Video hata katmanı / oynatıcı düğmeleri / köşe pikselleri" ve "transkript kelimesine dokununca tepki yok": başsız Chrome YouTube
  videosunu oynatamıyor; bu test ortamının sonucu, telefonda doğrulanmalı.
- "Kelime kartında Defter'e eklendi bilgisi yok": tasarım gereği bakılan kelime kendiliğinden Defter'e girer; yine de küçük bir
  "Defterde" işareti fikir olarak düşünülebilir (bulgu değil, öneri).

Not: Gemini önerilerindeki renk/ölçü değerleri öneridir; uygulamadan önce tasarım kurallarına (`<style>` başı, CLAUDE.md) göre seçilmeli.
