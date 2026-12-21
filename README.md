<img src="icons/dal.svg" alt="" width="72" height="72">

# Dal 1.0

Türkçe konuşan okurlar için seviyeye göre İngilizce okuma uygulaması.
Merak ettiğin bir konuyu yazarsın; Dal, Wikipedia'dan kaynak bulup metni senin okuma seviyende yeniden yazar.
Bilmediğin kelimeye dokununca anlamı ve Türkçesi çıkar, kelime Defter'e girer ve aralıklı tekrarla hatırlatılır.

**Uygulama:** https://fatih2222.github.io/Dal/

Telefonda Chrome'la aç, menüden "Ana ekrana ekle" de; uygulama gibi açılır ve internetsiz de çalışır
(yeni metin hazırlamak için internet gerekir).

## Neler var

- **Oku:** konu yaz, seviyene göre metin hazırlansın. Metnin sonunda ilgili konulara dallanırsın; okuduğun metinler
  bir "okuma ağacı" oluşturur.
- **Kendi metnin:** yapıştırılan metin, PDF ya da fotoğraf bölümlere ayrılır; istersen her bölümü seviyene uyarlanmış
  haliyle okursun.
- **Kelime kartı:** anlam, cümlenin Türkçesi, cümleyi sadeleştirme. Kalıplar ve phrasal verb'ler tek birim olarak açılır.
- **Defter ve Tekrar:** baktığın kelimeler, takvimli aralıklı tekrar (1, 3, 7, 16, 35, 80 gün; günde en fazla 20 kelime).
- **Seviye:** okuduğun metinlerdeki dokunuşlardan hesaplanır; 4 dakikalık kelime testiyle de belirlenebilir.
- **Görünüm:** yazı boyu, satır aralığı; Açık, Koyu, Sepya, Akşam ve kendi renklerinle Özel tema.
- **Video:** YouTube videosunu transkriptiyle birlikte izleyip oku; kelimelere dokunarak Defter'e ekle (aşağıda).
- **Sesli okuma:** metni ve kelimeleri telefonun İngilizce sesiyle dinle (ücretsiz, internetsiz).
- **Boşluk doldurma ve anlama soruları:** Tekrar'da kelime kendi cümlesinde boşluklu sorulur; her yeni metnin sonunda
  3 kısa anlama sorusu çıkar.
- **İlerleme ve yedek:** seri, günlük hedef, ısı haritası; Ayarlar → Veri ve yedek ile tek dosyalık yedek, geri yükleme ve
  başka cihazdan birleştirme.

## Video sekmesi

YouTube videosunu transkriptiyle birlikte izleyip okuyabilirsin.

- **Ne lazım:** videonun linki ve transkript metni. youtube.com'da videonun açıklamasının altındaki "Transkripti göster"e basıp
  paneldeki metni seç ve kopyala. Ya da hazır bir .srt, .vtt veya .txt dosyası kullanabilirsin.
- **Telefona aktarma:** metni .txt dosyası olarak Google Drive'a koy, sonra Dal'daki dosya düğmesiyle seç.
- **Paylaş ile ekleme:** YouTube uygulamasında Paylaş → Dal dersen link doğrudan Dal'a gelir.
- **Okuma:** video üstte oynar, altında transkript durur; o an okunan cümle vurgulanır. Bir kelimeye dokununca video durur,
  kelime kartı açılır ve kelime Defter'e girer. Tekrar kartındaki "▶ O anı dinle" ile kelimenin geçtiği an yeniden dinlenir.
- **Tam ekran:** videonun üstünde dokunulabilir altyazı çıkar. "Aa" ile altyazının yerini ve görünümünü ayarlarsın.
  Hız 0,5×–2× arasında seçilir; satır tekrarlanabilir veya satır sonunda durdurulabilir.
- **TR:** o cümlenin Türkçesini gösterir (API kullanır; cümle başına çok küçük bir ücret).
- **Zamanlama:** altyazıyı ±0,5 sn ayarıyla kaydırabilirsin.
- **Sınırlar:** bazı videolar başka sitelerde oynatılamaz. Çevrimdışıyken video oynamaz, ama transkript okunabilir.

## Kurulum notları

- Metin hazırlamak için kendi Anthropic API anahtarın gerekir. Anahtar yalnızca senin tarayıcında saklanır,
  hiçbir sunucuya Anthropic dışında gönderilmez. Ayarlar → API anahtarı. Kaydedince ücretsiz bir denemeyle
  anahtarın çalışıp çalışmadığı söylenir; bakiye bitince de açık bir mesaj çıkar.
- Metinler Claude Haiku 5.5 ile yazılır (metin başına yaklaşık yarım sent); taranmış sayfa ve fotoğraflar
  Claude Sonnet 5.5 ile okunur.
- Verilerin (metinler, Defter, ayarlar) yalnızca bu cihazdaki tarayıcıda durur.

## Geliştirme

Uygulamanın tamamı tek dosya: `index.html`. `sw.js` çevrimdışı çalışmayı sağlar.

```
py -m http.server 8765
```

- Uygulama: http://localhost:8765/
- Testler: http://localhost:8765/tests/run.html (gerçek API'ye istek gönderilmez; cevaplar sahte, ayrı veritabanı kullanılır)
- Simgeler: `icons/dal.svg` (ve maskable sürümü) değişirse `node scripts/make-icons.mjs` PNG'leri yeniden üretir.
- Zorluk puanı ölçümü ve kelime verisi: [bench/README.md](bench/README.md)

## Kaynaklar ve lisanslar

- Kelime seviyeleri: CEFR-J Wordlist 1.5 (kaynak gösterilerek ücretsiz), Octanove C1/C2 listesi (CC BY-SA 4.0),
  Academic Word List (Coxhead).
- Kelime sıklıkları: wordfreq 3.1 (CC BY-SA 4.0).
- Ölçüm derlemi: OneStopEnglish (Vajjala ve Lučić 2018, CC BY-SA 4.0); depoya eklenmez.
- Metin kaynağı: Wikipedia (CC BY-SA 4.0); her metnin sonunda kaynak maddeler gösterilir.
- Yazı tipi: Literata (SIL Open Font License); arayüzde telefonun kendi yazı tipi.
