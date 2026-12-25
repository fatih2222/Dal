# Dal cila turu (2026-12-21) — Gemini bulgularının düzeltilmesi

Kaynak: `gemini-review.md` (14 yüksek, 34 orta). İş üç parçada Antigravity **Gemini 4 Hydrogen** işçisine verildi
(`.agy/task-p1/p2/p3`), her farkı ana oturum okudu, testleri çalıştırdı, gereken yerde düzeltti.
Commit'ler: `9a20360` (P1 hareket), `ca02945` (P2 ekranlar/metin), `d3cbee1` (P3 liste/boş ekranlar, `dal-v10`), son düzeltmeler commit'i.
Testler: **389 / 389** (tam paket). İki video zamanlama testi gizli panelde birer kez takıldı, tek başına çalışınca geçti.
Önceki kayıtlar `before/` klasöründe, yeniler bu klasörde (`node scripts/review-capture.mjs`).

## Önce → sonra
| Bulgu | Önce | Sonra |
|---|---|---|
| M4 beyaz parlama | ekran .38 s boyunca opaklık 0'dan başlıyordu | opaklık .6/.4'ten, 160–200 ms; sekme geçişi solma |
| M1/M5 kart zıplaması | anlam gelince tek karede ~70 px büyüme | yükseklik 200 ms'de büyüyor; yüklenirken `min-height` |
| M2 çevirme | 3B dönüş, kenarlar ayrılıyor, arka yüz kısa | kısa yukarı/aşağı solma (~250 ms toplam), boy kilitli sonra yumuşak |
| M6/L6 kart metni kesiyor | kart düz beyaz sayfaya biniyordu | hafif karartma + üst çizgi; kelime içerik gelince yeniden görünür tutuluyor |
| L7 | ses ve × farklı boy | ikisi de 44 px alan, aynı daire |
| M3 Tekrar | kart anında değişiyor, düğmeler kayıyor | cevap alanı yer ayırıyor, gösterme solarak; sonraki kart sağdan 180 ms |
| M11 | sayaç sessizce değişiyor | ince ilerleme çubuğu, önceki değerden büyüyerek |
| L8/L9/L10 | Zor mavi tonlu, Bitir dibinde, Türkçe ipucu soluk | eşit gri düğmeler, Bitir aşağıda ve ikincil, Türkçe ipucu ana metin; cevapta Türkçe bir kez (tekrar kaldırıldı) |
| M7 tema | bir karede çakma | 200 ms renk geçişi (yalnız değişim anında) |
| M8/M12 Ayarlar | karartma erken gidiyor, sekme çubuğu biniyor; başlık altı kesik | 250 ms birlikte kapanma, sekme çubuğu sonra; başlıkta düz zemin + çizgi |
| M9 | iki "Video" başlığı üst üste | küçük başlık ekran değişince hemen sıfırlanıyor |
| L1 | okurken/video izlerken alt sekme çubuğu | okuyucu ve oynatıcıda gizli |
| M10 basınca tepki | çoğu vardı, sekmeler/segment/satırlar eksikti | hepsine 100 ms basılı durum (hareket azaltmada kapalı) |
| 6 / L24 / L29 anahtarsız ana ekran | büyük düğme "Yeni metin hazırla" | "API anahtarını gir"; konu boşken gönder soluk; bağlantılar 44 px |
| C1 / 9 bakiye hatası | düz metin adres, boşuna "Tekrar dene" | "Bakiye yükle ↗" bağlantısı + "Anahtarı değiştir" + Kapat; hesap hatalarında "Tekrar dene" yok |
| L3 Ayarlar seviye | "Puan 43" iki kez, C1 ile aynı satır | çipler bir satır, "Puan (0–100)" ayrı satır, kopya kutu gizli |
| L4 koyu Ayarlar | beyaz köşeler, görünmez tutamak, başlık kayık | köşeler kırpılı, bir ton açık yüzey + çizgi, görünür tutamak, ortalı başlık |
| L2/L28/L26 Video sekmesi | tanıtım + açık form birlikte | form kapalı; boşken tek "Video ekle", doluyken "+ Yeni video"; yer imi küçük bağlantı |
| L15/L16 oynatıcı | tüm simgeler mavi; transkript taşıyor | yalnız açık olanlar mavi; satırlar hizalı, vurgu içeride |
| L17 | ⚙ yalnız Oku'da | tüm ana sekmelerde sonda |
| T1/T2/T3 | Türkçe anlam mavi; koyu okuyucuda saf beyaz, zeytin vurgu; "Hedef 48, metin puanı…" | Türkçe koyu yazı; %86 beyaz, kehribar vurgu; "Seviye: 48 (B1)", "C1 · tahmini" |
| C2/L21 ilk tur | "serin büyür", "Defter’ine", 1. adımda "Başlayalım"; üstte sıkışık | "serin uzar", "Defterine", "Devam"; ortalı, düzgün madde işaretleri |
| C4 | Pazartesi uzun seride "hiçbir şey yapmadın" | "Yeni hafta başladı · serin N gün." |
| L5 Kitaplık | %60 boş kart, her kartta çöp kutusu | kısa kapak, seviye çipi, yarım metinde çubuk; silme "⋯" arkasında (iki dokunuş korunuyor) |
| L11–L14/L20 Defter | üst kısım ekranın yarısı | arama, Tekrar et, tek kayan çip satırı, "Sırala: … ▾"; açıklama `details` içinde; boşken yalnız boş ekran |
| L18/L19 boş ekranlar | dört farklı düzen; boş Kitaplık çıkmaz | ortak `.emptyst`; Kitaplık'a "Metin ya da kitap ekle" |
| L22/L23 | iri segmentler; yüzen bağlantılar | 36 px segment (44 px dokunma); "Tam takvim" ve "İlerleme" hafta kartı içinde |
| L25/L27 ana ekran kartları | tutarsız gölge, boş şeftali kare | ortak kart stili, düz konu çipleri; harf + seviye karosu, "%N · B1" |
| L33/L36 | belirsiz tek harfli günler; etiket dibe yapışık | "Pzt/Çar/Cum"; gelecek günler soluk; alt boşluk ≥6 px |
| Ek (Gemini 2. tur) | konfeti eski mor renklerde; boşlukta "hatch ." | Apple mavisi/kehribar; vurgu noktalamaya yapışık |

## İşçinin yanlışı (düzeltildi)
- Defter'deki mavi nokta "bugün tekrarda" demek; işçi "Yeni" yazmıştı → "Bugün" etiketi.
- Tekrar cevabında Türkçe iki kez çıkıyordu → tekrar kaldırıldı.

## Atlananlar
- Düşük önemlilerin çoğu (L30–L32, L34, L35'in bir kısmı, T4, T5, C3, C5–C8).
- "Kredi" sözü: `final.test.js` "kredi kalmamış" arıyor; metin "kredi" ile kaldı (anlamı aynı).

## Gemini ikinci bakış (`gemini-d2.md`; yalnız hareket partisi d, e partisi kota bittiği için çalışmadı)
Hâlâ söylediği, bu turda yapılmayanlar (sonraki tur adayı):
- ~~Tekrar oturumunda üstte çıkış yok~~ → yapıldı: oturum sürerken üst çubukta ✕ "Oturumu bitir" (⚙ yerine).
- ~~Kutlama özetin üstüne biniyor~~ → yapıldı: üst çubuğun altında küçük şerit, dokununca kapanır, ~2,9 sn.
- Tekrar rozeti "Bilemedim"de de azalıyor.
- Oku'da tekrar bekliyorsa yarım metin ekranda görünmüyor (tek ana eylem kuralı gereği; tasarım kararı).
- Kelime kartı açılışı kayıtta tek karede görünüyor (CSS'te 250 ms geçiş var; telefonda bakılmalı).
- ~~Ekranlar arası başlık yüksekliği farkı~~ → yapıldı (2026-12-25): tarih başlığın altında.

## Telefonda bakılacaklar
Kart açılış/çevirme ve yükseklik geçişi, karartma; Tekrar geçişleri; okurken alt çubuğun gizlenmesi ve geri tuşu; koyu temada Ayarlar;
Video sekmesinde formun açılması; Kitaplık "⋯" ile silme; basılı durumların parmakla hissi; tema değişimi.
