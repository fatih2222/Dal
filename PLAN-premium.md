# Dal — Apple tarzı premium tur: iş bölümü (UYGULANDI 2026-12-21)

Hazırlandı: 2026-12-17. Durum: **uygulandı 2026-12-21** — Aşama 1 stash'teki yarım tasarımdan devam etti, Aşama 2 sırayla
Antigravity Hydrogen işçileriyle yapıldı (paralel dal yok). Ayrıntı: docs/notlar.md "Apple tarzı premium tur".
Not: Tasarım ajanının yarım bıraktığı CSS değişiklikleri `git stash` içinde saklı
(`stash@{0}: yarim apple tasarim`). İstenirse oradan devam edilir, istenmezse atılır.

## Sabit kurallar (bütün ajanlar için)
- Yeşil renk yok. Bilinen/başarı/seri = turuncu-kehribar, hata = #FF3B30.
- API anahtarı hiçbir yere yazılmaz; gerçek API kullanılmaz (testler sahte cevaplarla).
- `git push` yok; yalnızca yerel commit. Yükleme kullanıcının "Yükle" demesiyle.
- Her ajan bitince 368+ testin tamamı geçmeli.

## Aşama 1 — tek ajan, sırayla (bütün dosyaya dokunduğu için paralel olamaz)
**A. Tasarım sistemi ve temizlik**
- Apple mavisi vurgu (#007AFF / koyu #0A84FF), zemin #F2F2F7, kartlar beyaz, ince ayırıcı çizgiler.
- Sistem yazı tipi (arayüz), okuma için serif (New York → Literata yedeği). iOS yazı ölçeği 34→12.
- Kayınca küçülen büyük başlık, cam efekti yalnız çubuklarda; gruplanmış listeler, iOS segment ve anahtar, tutamaklı alt paneller.
- Duolingo kalıntıları (2 px çerçeve, düğme "dudağı") ve eski CSS katmanları kaldırılır; tek `<style>`, başında kurallar.
- Koyu, Sepya, Akşam ve özel tema korunur.
- **Oku ana ekranı:** üstte tek "Bugün" kartı — hedef halkası, seri, tek ana düğme
  (devam et / N kelimeyi tekrar et / yeni metin).
- **Tekrar:** üstte hafta günleri şeridi; tam takvim yine açılabilir. Kelime kartları ortak stile bağlanır.
- Her ekran telefon boyutunda (390×844) ölçümle kontrol, açık + koyu.

## Aşama 2 — dört ajan paralel (her biri ayrı çalışma kopyasında, Aşama 1'in üstüne)
**B. Sesli okuma** (ücretsiz, tarayıcının Web Speech sesi)
- Kelime kartında ve cümlede "dinle"; metnin tamamını oku/durdur, okunan cümle vurgulanır.
- İngilizce ses seçimi + hız Ayarlar'da. Ses yoksa düğme gizlenir.

**C. Boşluk doldurmalı tekrar**
- Tekrar kartında kelime, görüldüğü cümlede boşluk olarak sorulur (cümle kayıtlıysa); yoksa eski kart.
- Mevcut aralık sistemi (`INTERVALS`, Bilemedim/Zor/Bildim) aynen kalır. Ayarlardan aç/kapa.

**D. Yedek hatırlatması**
- Son yedek tarihi saklanır; 14 günden eskiyse ve Defter'de kelime varsa nazik bir hatırlatma (bir kez, "sonra" ile ertelenir).
- Ayarlar → Yedek'te "son yedek: …" satırı.

**E. Anlama soruları**
- Yeni metin üretilirken aynı istekte 3 kısa soru (çoktan seçmeli) istenir — ek istek yok, maliyet çok az artar.
- Metin bitince sorular; sonuç metin kaydına yazılır. Eski metinlerde soru yoksa bölüm görünmez.

## Aşama 3 — ben (koordinatör)
- Dört dalı birleştir, çakışmaları çöz, testlerin tamamını çalıştır.
- Telefon boyutunda ekran ekran son kontrol.
- Yerel commit → kullanıcıdan "Yükle" onayı.

## Sonraya bırakılanlar
- **Hazır içerik kitaplığı:** API harcar; önce maliyet tahmini ve onay.
- **Dokunuşlardan kişisel kelime bilgisi:** puan hesabını değiştirir, ölçüm ister; ayrı tur.
