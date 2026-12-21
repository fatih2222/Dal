### Primary CTA invites text generation with no API key while key setup is buried below
- **Where:** 11-bos-oku-anahtarsiz.png
- **Problem:** On a fresh install with no API key and zero saved texts, the screen presents three competing triggers for an action that cannot succeed yet: `+` in the top bar, a full-width primary `#007AFF` `"Yeni metin hazırla"` button inside the Today card, and the `"Yeni metin"` input directly underneath (`~40px` away, making the Today button redundant even when a key exists). Meanwhile, the actual prerequisite (`"Anahtarı gir"`) is demoted halfway down the screen as small inline text inside a passive info box, and `"seviye testi ... yine açılır"` is mentioned without any visible button or link to start the placement test.
- **Fix:** When no API key is stored and the library is empty, make `"API anahtarını ekle"` (`height: 48px`, `#007AFF` filled button) the primary action inside the setup/Today card alongside a secondary button `"Seviye testi yap"` (`height: 44px`) that opens the placement test directly. Once a key is saved and no review/in-progress item exists, avoid duplicating `"Yeni metin hazırla"` directly above an already-visible `"Yeni metin"` input.
- **Severity:** high

### Empty Video tab renders both a giant tutorial card and the open add-video form with contradictory instructions
- **Where:** 13-bos-video.png
- **Problem:** The empty Video tab shows a ~490 px tall `"Henüz video yok."` card containing a `"Video ekle"` primary button, and simultaneously renders the full `"Yeni video"` form already open right underneath it—repeating `"İngilizce bir YouTube videosunun bağlantısını ve transkriptini (konuşmaların yazılı hali)"` word-for-word and pushing the form inputs off the bottom (`"Boş bırakırsan YouTube’dan alınır"` is clipped against the tab bar). Worse, steps 2–3 in the card instruct the user to copy and paste both link and transcript up front, while `"Yeni video"` five lines below contradicts this with `"Transkripti sonra da ekleyebilirsin."`
- **Fix:** Do not render both an onboarding `"Video ekle"` card and an open `"Yeni video"` form at once. Show a single compact empty-state card (`padding: 24px 20px`) whose `"Video ekle"` button opens the form in a bottom sheet (`240ms cubic-bezier(0.32, 0.72, 0, 1)`) or replaces the card inline, and align the copy in both places so it clearly states that adding a transcript at creation time is optional.
- **Severity:** high

### Four empty tabs use four incompatible empty-state layouts, alignments, and button widths
- **Where:** 12-bos-kitaplik.png, 13-bos-video.png, 14-bos-defter.png, 15-bos-tekrar.png
- **Problem:** Empty states vary randomly across adjacent tabs: `Kitaplık` has no card, a centered icon, a flush-left gray paragraph, no heading, and no CTA; `Video` has a white card, centered icon, inline bold dark lead-in sentence, numbered list, and two ragged-width left-aligned buttons; `Defter` has a white card, *left-aligned* icon, muted gray heading (`#636366`, no period), and an auto-width left-aligned `"Okumaya git"` button (`~138px`); `Tekrar` has a white card, *centered* icon, larger black heading (`#1C1C1E`, *with* a period), and a *full-width* `"Okumaya git"` button.
- **Fix:** Unify all empty tabs onto one shared empty-state card template: white surface (`border-radius: 16px`, `padding: 28px 20px`, `text-align: center`), centered `48×48px` illustration, `18px` semibold `#1C1C1E` heading without a trailing period, `15px` `#6E6E73` description (`line-height: 1.45`, `max-width: 300px`, `margin: 8px auto 20px`), and a consistent `48px`-tall full-width primary CTA (`border-radius: 12px`).
- **Severity:** high

### Empty Kitaplık is a dead end with centered artwork over flush-left prose and no action button
- **Where:** 12-bos-kitaplik.png
- **Problem:** The overlapping-pages illustration is centered horizontally (`x ≈ 206px`), while `"Henüz metin yok. Oku sekmesinden bir konu yazarak başla."` is flush-left (`x ≈ 20px`) with `"başla."` orphaned on line 2 and 65% blank screen below. Telling the user in prose to switch tabs manually—while leaving an unexplained `+` button in the top-right bar—forces extra navigation and hides EPUB/TXT book import.
- **Fix:** Replace the bare text with the shared centered empty-state card: heading `"Kitaplığın henüz boş"`, body `"Seviyene göre yeni bir metin hazırlayabilir ya da kendi EPUB veya TXT dosyanı yükleyebilirsin."`, primary button `"Yeni metin hazırla"`, and secondary tinted button `"Metin veya kitap yükle"`. Also give the front blue page in the SVG a solid `#FFFFFF` fill so the back gray page strokes do not intersect through it.
- **Severity:** high

### Onboarding tour crams all content and CTAs into the top half, leaving the bottom 50% blank
- **Where:** 16-ilk-acilis-turu.png
- **Problem:** Every element on the welcome screen—step dots, heading, intro, bullets, `"Başlayalım"`, and `"Atla"`—ends at `y ≈ 460px` on a `915px` viewport, leaving ~455 px of empty `#F2F2F7` space below. The layout looks unfinished, places the primary CTA too high for comfortable one-handed thumb reach, and makes the `"Başlayalım"` button shift vertically between steps whenever text height varies.
- **Fix:** Make the onboarding view a full-height flex column (`min-height: 100dvh`, `padding: 16px 24px calc(24px + env(safe-area-inset-bottom))`): place the step indicator on the top-left and a text-only `"Atla"` button (`min-height: 44px`) on the top-right; center the hero artwork, title, and feature rows in the middle (`flex: 1`); and pin the primary `50px` CTA button at the bottom so its position never jumps across steps.
- **Severity:** high

### Empty Defter shows a dead search bar and six zero-count filter/sort chips above the empty state
- **Where:** 14-bos-defter.png
- **Problem:** With `0 kelime` saved, Defter renders `"0 kelime. Dokunduğun kelimeler buraya kendiliğinden düşer."`, the search input `"Kelime ya da Türkçesini ara"`, five inert zero-count filter pills (`Tümü 0` through `Öğrenildi 0`), and `"Sıra: son eklenen"`, pushing `"Defter’in henüz boş"` halfway down the screen and explaining how words enter Defter twice on the same page.
- **Fix:** When total word count is `0`, hide the `"0 kelime..."` subtitle, search bar, filter chips, and sort pill; render only the page heading and the empty-state card (moving `"Kelimeler nasıl ilerler?"` inside the card beneath `"Okumaya git"`, matching `Tekrar`).
- **Severity:** medium

### Ambiguous and awkward Turkish copy in onboarding (`"serin büyür"`, `"Defter’ine"`, premature `"Başlayalım"`)
- **Where:** 16-ilk-acilis-turu.png
- **Problem:** Three copy and hierarchy flaws hurt the first screen: (1) `"Her gün biraz okuyunca serin büyür."` — `"serin"` first reads as the common adjective *"cool/chilly"* rather than `seri + -n` (*"your streak"*), especially before streaks have been introduced; (2) `"kelime Defter’ine girer"` attaches possessive+dative suffixes with an apostrophe to a capitalized UI tab name, which reads awkwardly; (3) Step 1 of 3 labels its primary button `"Başlayalım"` (implying immediate entry into the app rather than advancing to step 2) while giving `"Atla"` a nearly identical full-width `50px` tinted button only `~7px` below it.
- **Fix:** Rewrite bullet 2 as `"Bilmediğin kelimeye dokun; Türkçe anlamını gör, kelime otomatik olarak Defter’e eklensin."` and bullet 3 as `"Eklediğin kelimeler unutmayacağın aralıklarla Tekrar’da karşına çıkar; her gün okudukça günlük serin ilerler."` Use `"Devam et"` on steps 1–2 and `"Başlayalım"` on step 3, and move `"Atla"` to a plain text button (`background: transparent`, `#6E6E73`, `44px` hit target) in the top-right header or `12px` below the CTA.
- **Severity:** medium

### Inline `"Anahtarı gir · Nasıl çalışır?"` links violate the 44 px minimum touch target
- **Where:** 11-bos-oku-anahtarsiz.png
- **Problem:** Inside the light-blue API-key notice, `"Anahtarı gir"` and `"Nasıl çalışır?"` are inline text links (`~22px` line height) separated only by `" · "` (`~10px` gap), making both targets half the required `44px` height and prone to adjacent mis-taps.
- **Fix:** Render `"Anahtarı gir"` as a filled or white-pill button (`min-height: 44px`, `padding: 0 16px`, `border-radius: 10px`, `font-weight: 600`) and `"Nasıl çalışır?"` as a sibling button (`min-height: 44px`, `padding: 0 12px`) with `10px` horizontal gap.
- **Severity:** medium

### Desktop-only bookmarklet is styled as a prominent CTA button on mobile
- **Where:** 13-bos-video.png
- **Problem:** On a `412×915` phone screen, `"Tek dokunuşla ekle (yer imi)"` sits right below `"Video ekle"` as a large (`~238×44px`) tinted button, even though browser bookmarklets target desktop YouTube (`m.youtube.com` is unsupported). In addition, stacking a `112px`-wide button above a `238px`-wide button flush-left with only `~7px` vertical gap creates a clumsy reverse-staircase shape.
- **Fix:** On mobile/touch viewports, replace the prominent bookmarklet button with a quiet secondary link or caption (`"Bilgisayarda tek tıkla eklemek için yer imi kur ›"`, `min-height: 44px`), and make `"Video ekle"` full-width (`width: 100%`, `height: 48px`).
- **Severity:** medium

### Top-bar `+` jumps horizontally by ~44 px across tabs and Settings disappears on four tabs
- **Where:** 11-bos-oku-anahtarsiz.png, 12-bos-kitaplik.png, 13-bos-video.png, 14-bos-defter.png, 15-bos-tekrar.png
- **Problem:** On `Oku`, the rightmost top-bar slot (`x ≈ 385px`) holds Settings (`⚙️`) and `+` sits at `x ≈ 342px`. Switching to `Kitaplık` or `Video` removes `⚙️` and shifts `+` right into `x ≈ 385px`—so tapping the same top-right corner triggers Settings on `Oku` but Add on `Kitaplık`/`Video`—while `Defter` and `Tekrar` hide Settings altogether and leave an empty top bar. Also, the rightmost icon sits ~10 px from the screen edge, overhanging past the `16px` card margin below.
- **Fix:** Keep Settings (`⚙️`, `44×44px` hit box, visual glyph aligned to the `16px` content margin) fixed in the rightmost top-bar slot across all five tabs, remove the redundant `+` from `Oku`, and place `+` consistently to the left of `⚙️` (`gap: 4px`) on `Kitaplık` and `Video`.
- **Severity:** medium

### Three conflicting text-input styles across Oku, Video, and Defter, plus mismatched icons and radii
- **Where:** 11-bos-oku-anahtarsiz.png, 13-bos-video.png, 14-bos-defter.png
- **Problem:** Text fields look unrelated across tabs: `Oku`'s `"Bir konu yaz: Frankfurt Okulu"` uses a borderless white box with a heavy drop shadow, a leading magnifying glass (`🔍`, signaling search rather than topic generation), and a circular `↑` button (`border-radius: 50%`) inside a rounded rectangle (`border-radius: ~14px`, causing visible corner-curvature mismatch); `Video`'s fields use flat white surfaces with `1px solid #D1D1D6` borders and no shadow; `Defter`'s `"Kelime ya da Türkçesini ara"` uses a flat `#E5E5EA` fill with *no* `🔍` icon, resembling a disabled input.
- **Fix:** Use `#E5E5EA` filled bars (`height: 40px`, `border-radius: 10px`) *with* a leading `16px` `🔍` glyph strictly for filtering/searching (`Defter`); use crisp white inputs (`border: 1px solid rgba(60,60,67,0.18)`, no heavy shadow) for data entry (`Oku` topic prompt and `Video` form); on `Oku`, drop the `🔍` icon (or use a pen/sparkle glyph) and make the outer field concentric with the `36×36px` circular `↑` button (`border-radius: 999px`, `padding-right: 6px`).
- **Severity:** medium

### Heavy drop shadows on `"FİKİR LAZIMSA"` topic chips create visual noise and compete with cards
- **Where:** 11-bos-oku-anahtarsiz.png
- **Problem:** The five `"FİKİR LAZIMSA"` suggestion pills (`Antibiyotik direnci`, `Uykunun bilimi`, etc.) are tall (`~46px`) white capsules carrying diffuse gray drop shadows as strong as the hero Today card. Tight row spacing causes shadows to pool between chips and gives passive topic ideas more visual elevation than interactive buttons.
- **Fix:** Remove `box-shadow` from suggestion chips; style them as flat white pills (`background: #FFFFFF`, `border: 1px solid rgba(60,60,67,0.12)`, `min-height: 40px`, `padding: 8px 14px`, `font-size: 14px`, `font-weight: 500`, `gap: 8px`) with `#E5E5EA` press feedback (`transition: transform 120ms ease, background-color 120ms ease`).
- **Severity:** medium

### Misaligned inset dividers inside the numbered steps on the empty Video card
- **Where:** 13-bos-video.png
- **Problem:** Inside the white Video card, the horizontal hairline dividers between steps `1.`, `2.`, and `3.` start ~16 px *inside* the text column (beginning under `"opyala."` rather than aligning flush with the `"k"` of `"kopyala."` and `"İ"` of `"İngilizce"`), looking visibly broken.
- **Fix:** Align list dividers directly with the left edge of the step copy (`margin-left: 0` on the text column flex child, or `inset-inline-start: 28px` matching the number width) using `1px solid rgba(60,60,67,0.12)`, or drop the dividers between 3 short instructions in favor of `10px` vertical list gap.
- **Severity:** medium

### Oversized ~52 px segmented controls overpower page titles on Kitaplık and Tekrar
- **Where:** 12-bos-kitaplik.png, 15-bos-tekrar.png
- **Problem:** The `Metinlerim | Kitaplarım` and `Takvim | Kelimeler` segmented controls are ~52–54 px tall—taller than primary action buttons and ~50% oversized compared to native iOS segmented controls (`32–36px`), making the switcher feel chunky and dominant over the screen content.
- **Fix:** Set segmented control visual height to `36–38px` (`padding: 3px`, `border-radius: 10px`, active pill `border-radius: 8px`, `font-size: 14px`, `font-weight: 600`) while preserving a `44px` vertical touch hit region via transparent outer hit-slop (`padding-block: 4px`).
- **Severity:** medium

### Uncoordinated disclosure controls and floating links on Tekrar and Defter
- **Where:** 14-bos-defter.png, 15-bos-tekrar.png
- **Problem:** Three plain-blue inline links behave differently without clear visual cues or 44 px hit heights: `"İlerleme ›"` floats unframed on `#F2F2F7` between the segmented control and the white card (`~24px` tall); `"▶ Kelimeler nasıl ilerler?"` and `"▶ Tekrar nasıl planlanır?"` use a raw solid `▶` character in a `<30px` line; and `"Tam takvim"` below the week strip is also an expandable `<details>` disclosure yet omits any chevron or triangle, looking like an orphaned heading or page link.
- **Fix:** Place `"İlerleme ›"` as a white grouped row card (or right-aligned pill on the `Tekrar` header row) with `min-height: 44px`; give every `<details><summary>` disclosure (`"Kelimeler nasıl ilerler?"`, `"Tekrar nasıl planlanır?"`, `"Tam takvim"`) a uniform stroke chevron (`⌄` rotating `180deg` in `180ms ease`) and `min-height: 44px` flex alignment.
- **Severity:** medium

### `"Bugün"` vs `"Bu gün"` spelling clash and redundant empty calendar chrome on empty Tekrar
- **Where:** 15-bos-tekrar.png
- **Problem:** Right underneath the section title `"Bugün, 21 Aralık Pazartesi"`, the empty message reads `"Bu gün için kayıt yok."`—juxtaposing `"Bugün"` and two-word `"Bu gün"` on consecutive lines looks like a spelling error. Showing the week strip, `"Tam takvim"`, and `"Bu gün için kayıt yok."` below `"Henüz tekrar edilecek kelime yok."` also stacks two empty states on the same screen when 0 words exist.
- **Fix:** Replace `"Bu gün için kayıt yok."` with `"Bugün kayıt yok."` when today is selected and `"Seçili günde kayıt yok."` for other dates; when total notebook words equal `0`, hide or collapse the calendar strip and daily log below the empty-state card.
- **Severity:** low

### Inconsistent naming and apostrophe usage across `Defter`, `Defterim`, and `Defter’in henüz boş`
- **Where:** 14-bos-defter.png
- **Problem:** On the same screen, the bottom tab is labeled `"Defter"`, the H1 title switches to possessive `"Defterim"` (unlike `Kitaplık`, `Video`, and `Tekrar`, which all match their tab names), and the card heading writes `"Defter’in henüz boş"` (applying a proper-noun apostrophe right underneath `"Defterim"`, whereas common-noun `"defterin"` takes no apostrophe in Turkish).
- **Fix:** Change the H1 heading from `"Defterim"` to `"Defter"` to match the tab bar, and change the empty-state title to `"Henüz kayıtlı kelime yok"` (or `"Defterin henüz boş"` without an apostrophe).
- **Severity:** low

### 0% daily goal ring reads as a pre-filled pastel circle and `"0 gün seri"` phrasing/icon are weak
- **Where:** 11-bos-oku-anahtarsiz.png
- **Problem:** At `0 / 1 metin`, the `~68×68px` goal ring draws a thick light-blue circle (`#D4E6FF`) around a blank white interior; with zero dark-blue progress arc visible, the full blue tint looks ambiguous (as if 100% filled in a pale accent), the tiny gray streak icon (`~11×13px`) looks like a water drop, and `"0 gün seri"` sounds clipped in Turkish.
- **Fix:** Use a neutral gray track (`rgba(60,60,67,0.12)`, `6px` stroke) so `#007AFF` progress stands out clearly from 0%, render `0/1` (`13px` semibold `#6E6E73`) inside the ring center, add an inner flame cutout to the streak SVG, and show `"Henüz seri yok"` at 0 (`"N günlük seri"` for `N ≥ 1`).
- **Severity:** low

### Unnatural Turkish phrasing `"konuşmanın yazısını"` in Video empty state
- **Where:** 13-bos-video.png
- **Problem:** `"Videoyu izlerken konuşmanın yazısını okur, bilmediğin kelimelere dokunursun."` uses `"konuşmanın yazısını"`, an awkward literal phrasing where Turkish readers naturally expect `"altyazıyı"` or `"konuşma metnini"`.
- **Fix:** Change the sentence to `"Videoyu izlerken İngilizce konuşma metnini takip eder, bilmediğin kelimelere dokunup anlamını görürsün."`
- **Severity:** low

### Welcome screen lacks brand artwork, uses cramped raw HTML disc bullets, and sets a smaller H1 than tabs
- **Where:** 16-ilk-acilis-turu.png
- **Problem:** `"Dal’a hoş geldin"` (`~26–28px`) is smaller than standard tab H1 titles (`~34px`), there is no Dal logo or illustration to anchor the welcome screen, and the three feature points use plain `<ul><li>` black disc bullets (`•`) with zero extra gap between items (`margin-bottom: 0`), making 2-line items blend together like unstyled Markdown.
- **Fix:** Place the Dal app icon (`56×56px`, `border-radius: 14px`) above a `32–34px` bold `"Dal’a hoş geldin"` heading, and replace `•` bullets with three icon-led feature rows (`36×36px` `#E8F2FF` rounded-square badge with `#007AFF` icon + `15px` semibold lead + `14px` `#6E6E73` detail, `16px` vertical gap between rows).
- **Severity:** low

### Sort pill mimics filter chips in Defter, and Tekrar week strip is visually lopsided with cramped 2-letter day codes
- **Where:** 14-bos-defter.png, 15-bos-tekrar.png
- **Problem:** In `14-bos-defter.png`, `"Sıra: son eklenen"` uses the exact `#E5E5EA` pill style as filter chips (`Öğrenildi 0`) without a sort or chevron glyph (`⇅` / `▾`), disguising a sort control as a status filter. In `15-bos-tekrar.png`, `.wkstrip` uses non-standard 2-letter Turkish abbreviations (`Pt`, `Ct`) and leaves only ~6 px padding outside the selected `Pt 21` blue pill on the left versus ~18 px whitespace beside `27` on the right, making the bar look left-heavy.
- **Fix:** Give `"Sıra: son eklenen"` a white surface with `1px solid rgba(60,60,67,0.16)` and a leading `⇅` or trailing `▾` icon; in `.wkstrip`, use 7 equal columns (`grid-template-columns: repeat(7, 1fr)`), symmetric `8px` container padding, concentric corner radii (`16px` outer card, `10px` active day pill), and standard 3-letter Turkish day names (`Pzt`, `Sal`, `Çar`, `Per`, `Cum`, `Cmt`, `Paz`) at `11–12px`.
- **Severity:** low

### Bottom tab bar labels crowd the bottom viewport edge with only ~4 px clearance
- **Where:** 11-bos-oku-anahtarsiz.png, 12-bos-kitaplik.png, 13-bos-video.png, 14-bos-defter.png, 15-bos-tekrar.png
- **Problem:** The bottom navigation bar has ~8–9 px top padding above its icons but only ~4 px clearance below the labels (`Oku`, `Kitaplık`, `Video`, `Defter`, `Tekrar`), making descenders such as the `p` in `Kitaplık` sit visibly cramped against the bottom edge.
- **Fix:** Balance the tab bar vertically with `padding: 8px 0 calc(8px + env(safe-area-inset-bottom))` and a `3px` gap between the `24×24px` icon and `11px` medium label.
- **Severity:** low

END OF BATCH
