### Review session exit button sits in the grading thumb zone and card height jumps on reveal
- **Where:** 07b-bosluk-doldurma.png, 07c-cevap.png
- **Problem:** In `07b-bosluk-doldurma.png`, the card leaves ~110 px of blank white space between `"Kelimeyi göster"` and `"Bitir"`. Revealing the answer (`07c-cevap.png`) expands the card downward, shifts the primary tap zone down by ~90 px, and places `"Bitir"` (which aborts the whole review session) centered just ~20 px below `"Zor"` directly inside the rapid-tapping thumb area. Keeping the large `"Tekrar"` page title and bottom 5-tab bar visible also adds distracting navigation chrome during an active session.
- **Fix:** Move `"Bitir"` (or `✕`) into a compact top session header opposite a slim horizontal progress bar (`1 / 5`), hide the bottom tab bar during active review, eliminate the blank spacer inside the card, and anchor `"Kelimeyi göster"` and the 3 grade buttons at the same vertical position near the bottom (`margin-top: auto` or sticky bottom action bar) while revealing the answer block with a `180ms cubic-bezier(0.2, 0, 0, 1)` fade + `6px` upward slide.
- **Severity:** high

### Dark-mode Settings sheet bleeds white corner slivers and disappears into the black backdrop
- **Where:** 08-ayarlar-koyu.png
- **Problem:** At the top-left and top-right corners of the Settings sheet (aligned vertically with the grabber pill), two bright white triangular slivers bleed outside the `28px` rounded corners because an outer wrapper keeps a light background without clipping. At the same time, the sheet surface (`~#0A0A0C`) matches the dimmed `#000000` backdrop behind it, erasing the top silhouette of the sheet.
- **Fix:** Give the outer modal/sheet container `background: transparent; overflow: hidden; border-radius: 28px 28px 0 0`, raise the dark sheet background to `#1C1C1E` (with `#2C2C2E` grouped cards inside), and add a subtle `1px solid rgba(255, 255, 255, 0.10)` top rim border.
- **Severity:** high

### Duplicate `"Puan 43"` inputs and wrapped `"C1"` chip form a misleading `"C1 Puan 43"` row
- **Where:** 08-ayarlar.png, 08-ayarlar-koyu.png
- **Problem:** Inside the `"OKUMA"` card, two separate `"Puan [ 43 ]"` fields sit ~90 px apart (the upper one with `"Güncelle"`, the lower one disabled with no button). Under `"Yeni metinlerin seviyesi"`, `"C1"` wraps onto row 2 right next to the disabled `"Puan [ 43 ]"` input, visually reading as `"C1 = Puan 43"` (even though 43 is an automatic B1/B1+ score), while neither field indicates the `0–100` scale.
- **Fix:** Keep all level chips (`Otomatik`, `B1`, `B1+`, `B2`, `B2+`, `C1`) in their own dedicated wrapping row. Remove the second `"Puan"` input box when `"Otomatik"` or a CEFR preset is active—replace it with helper text `"Otomatik hedef: 43 puan (B1+)"` on a separate line—and label the manual override above as `"Puan (0–100)"`.
- **Severity:** high

### Video player toolbar styles all toggles as active blue and uses ambiguous Turkish labels
- **Where:** 05b-video-oynatici.png
- **Problem:** All five toolbar actions (`1× Hız`, `Tekrar`, `Dur`, `TR Türkçe`, `••• Diğer`) use the exact same `#007AFF` blue, making it impossible to tell which toggle states (`Dur`, `Türkçe`, loop) are currently ON versus OFF. Moreover, `"Dur"` reads like an immediate Stop/Pause command rather than *"pause at end of sentence"*, and `"Tekrar"` duplicates both the label and circular-arrow icon of the `"Tekrar"` vocabulary tab directly below.
- **Fix:** Render inactive toolbar toggles in muted secondary grey (`#6E6E73` light / `#98989D` dark) and active ON toggles in `#007AFF` inside a `6px`-radius `#E8F2FF` (`rgba(10, 132, 255, 0.18)` dark) highlight pill (`150ms ease`). Rename `"Dur"` to `"Satırda dur"` and `"Tekrar"` in the video toolbar to `"Döngü"`.
- **Severity:** high

### Full `"Yeni video"` creation form is permanently expanded inline below the video library
- **Where:** 05-video.png
- **Problem:** Even when videos already exist in the library and a `+` button sits in the top-right app bar, the entire multi-step `"Yeni video"` form renders inline below the video grid—clipping the transcript textarea against the bottom tab bar, hiding the submit button below the fold, and turning a media library screen into a long form.
- **Fix:** When ≥1 video exists, hide the inline `"Yeni video"` form and open it in a modal bottom sheet (`260ms cubic-bezier(0.32, 0.72, 0, 1)`) triggered by the top-right `+` button; only display an inline creation prompt when the library is empty.
- **Severity:** high

### Transcript collides with toolbar border, active row border shows corner horns, and tab bar steals reading height
- **Where:** 05b-video-oynatici.png
- **Problem:** The ascenders of the top transcript line (`▶ 0:08 But how did...`) touch the horizontal divider beneath the toolbar with 0 px visible top padding, while the bottom line (`▶ 0:36`) is cut off against the persistent bottom tab bar, leaving barely half the viewport for the transcript. On the active row (`▶ 0:12`), a darker amber `border-left` wraps around `12px` rounded corners, producing curved horn artifacts, and the `12px` sans-serif timestamps sit higher than the `19px` serif sentence baseline.
- **Fix:** Hide the main bottom tab bar on the pushed `videoplay` screen to reclaim ~64 px; add `12px` top and `20px` bottom padding inside the transcript scroll container; align timestamps to `first baseline` (or `padding-top: 4px`); replace `border-left` on the rounded active row with either an inset `3px` vertical pill bar (`border-radius: 2px`) or a clean borderless `#FFF6D8` rounded highlight (`margin: 0 12px; padding: 10px 12px`).
- **Severity:** medium

### `"Ayarlar"` sheet title is visibly off-center beneath the drag handle
- **Where:** 08-ayarlar.png, 08-ayarlar-koyu.png
- **Problem:** `"Ayarlar"` sits ~18–20 px to the right of center directly underneath the centered `36×5 px` drag grabber bar because the header row does not balance the right-side `×` button with a matching left spacer, and the visual `×` circle is only ~30×30 px.
- **Fix:** Use a 3-column header grid (`display: grid; grid-template-columns: 44px 1fr 44px; align-items: center`) with `text-align: center` on `"Ayarlar"` and keep the `30×30 px` visual close circle centered inside a `44×44 px` tap button in column 3.
- **Severity:** medium

### `"Tekrar et (5 kelime)"` button collides vertically with the search bar in Defter
- **Where:** 06-defter.png, 06-defter-koyu.png
- **Problem:** Only ~2–4 px separates the bottom edge of `"Tekrar et (5 kelime)"` from the top edge of `"Kelime ya da Türkçesini ara"` (compared with ~14 px below the search field), making the button and search input look glued together.
- **Fix:** Add `margin-bottom: 12px` below `"Tekrar et (5 kelime)"` (or integrate it into a compact full-width due banner above the search field with `12px` vertical spacing).
- **Severity:** medium

### Dark-mode search bar and filter chips nearly vanish on `#000`, and the `"5"` tab badge fails AA contrast
- **Where:** 06-defter-koyu.png, 07-tekrar-koyu.png
- **Problem:** Against `#000000`, the search input (`"Kelime ya da Türkçesini ara"`) and inactive filter chips in `06-defter-koyu.png` use a very dark surface (`~#121214`) without a border (~1.15:1 surface contrast), making their bounds almost invisible. In the bottom tab bar, the `Tekrar` `"5"` badge shifts from deep red in light mode to pale salmon-coral (`~#FF6961`) with white `11px` numerals (~2.9:1 contrast, failing WCAG AA 4.5:1).
- **Fix:** Raise dark-mode search input and inactive chip surfaces to `#1C1C1E`–`#242426` (or add `1px solid rgba(255, 255, 255, 0.08)`), and use `#FF3B30` or `#D70015` for the red badge fill in dark mode so white badge text exceeds 4.5:1 contrast.
- **Severity:** medium

### Sort pill `"Sıra: son eklenen"` mimics status filter chips and pushes the word list halfway down the screen
- **Where:** 06-defter.png, 06-defter-koyu.png
- **Problem:** `"Sıra: son eklenen"` sits inline at the end of the filter chips (`Tümü 12`, `Yeni 6`, `Tahmin 0`, `Tanıdık 6`, `Öğrenildi 0`) with identical grey fill, typography, and no sort/chevron icon (`⇅` / `▾`). Wrapping six pills into two rows pushes the first word row ~47% down the screen.
- **Fix:** Place the five status filter chips in a single horizontally scrollable row (`overflow-x: auto; flex-wrap: nowrap`, `-16px` horizontal bleed with `16px` padding), and separate the sort control (`⇅ Son eklenen ▾`) as an outlined button or right-aligned header trigger.
- **Severity:** medium

### Full-width progress bars clutter `"Tanıdık"` rows and `"Yeni"` rows show an unexplained blue dot
- **Where:** 06-defter.png, 06-defter-koyu.png
- **Problem:** Every `"Tanıdık"` entry (`escape`, `sucker`, `recognise`) draws a full-width `380px` progress track immediately above the list divider, creating double horizontal lines and taller rows than `"Yeni"` items. Meanwhile, some `"Yeni"` items (`predator`, `tentacle`, `squeeze`, `texture`) show `• Yeni` while `camouflage` shows `Yeni` without a dot, with no legend explaining that the blue dot indicates "due today".
- **Fix:** Replace the full-width bar with a `40px` compact progress bar (or 4-step dots) tucked beneath or beside `"Tanıdık"` on the right so every row stays a uniform `52px` height with `16px` left-inset dividers; replace the unlabelled blue dot with clear micro-copy (`"Yeni · bugün"` or a `"Bugün"` tint pill).
- **Severity:** medium

### Fill-in-the-blank card buries the Turkish prompt and omits Turkish in the revealed answer block
- **Where:** 07b-bosluk-doldurma.png, 07c-cevap.png
- **Problem:** In `07b-bosluk-doldurma.png`, `"Anlamı: avcı hayvan"`—the critical clue identifying which word belongs in `"When a ________ comes too close..."`—is rendered in small `13–14px` muted grey beneath the sentence, visually subordinate to the repetitive static heading `"Boşluğa hangi kelime gelir?"`. After reveal (`07c-cevap.png`), the lower answer block shows `"predator"` and its English definition (`"an animal that hunts and eats other animals"`), leaving the Turkish meaning small and muted above the divider.
- **Fix:** Style the Turkish prompt as a prominent `16px` semibold clue chip (`Türkçesi: avcı hayvan` on `#F2F2F7`, reducing `"Boşluğa hangi kelime gelir?"` to `13px` muted secondary text), and repeat `"avcı hayvan"` (`16px` medium) directly beneath `"predator"` above the English definition on reveal.
- **Severity:** medium

### Grade buttons `[Bilemedim] [Zor] [Bildim]` have unequal widths and hide scheduling intervals
- **Where:** 07c-cevap.png
- **Problem:** Intrinsic button sizing makes `"Bilemedim"` (~138 px) ~65% wider than `"Zor"` (~84 px), visually skewing the action row toward failure and shrinking `"Zor"`'s tap target, while none of the buttons tell the learner how `"Zor"` versus `"Bildim"` affects the next review date.
- **Fix:** Use `display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px` with `min-height: 50px` so all three buttons share equal width, and include a `11px` muted subtitle line for the next interval (e.g. `Tekrar sor` / `3 gün` / `7 gün`).
- **Severity:** medium

### `"Bu hafta"` card contradicts the active 9-day streak on Monday and `"Today"` outline overhangs the heatmap grid
- **Where:** 09-ilerleme.png
- **Problem:** Right below `"9 gün seri"`, `"Bu hafta"` says `"Bu hafta henüz bir şey yapmadın. Bugün küçük bir adımla başla: bir metin oku ya da birkaç kelime tekrar et."` simply because today is Monday and today's activity is still 0—sounding broken next to a 9-day streak. In `"Son 12 hafta"`, the `2px` blue border on today's top-right square (`P`) expands outside its grid track, crowding column 11 on the left and jutting past the white future-day cells below it.
- **Fix:** On Monday before today's activity when `streak > 0`, change the copy to `"Yeni hafta bugün başladı. Serini 10 güne taşımak için bir metin oku ya da birkaç kelime tekrar et."` Use `box-shadow: inset 0 0 0 2px #007AFF` on today's cell so its outer dimensions match the grid, and render future days in column 12 at `opacity: 0.3` without bright white fills/borders.
- **Severity:** medium

### Orphan floating links (`"İlerleme ›"` and `"Tam takvim"`) disrupt grouped-card rhythm on Tekrar
- **Where:** 07-tekrar.png, 07-tekrar-koyu.png
- **Problem:** `"İlerleme ›"` floats uncontained on the grey page background between the segmented control and the `"Bugün 5 kelime tekrar edilecek."` card, creating dead vertical space, and `"Tam takvim"` floats uncontained below the week strip without a disclosure chevron (`▾`) and with a visually short (<44 px) hit area.
- **Fix:** Move `"İlerleme"` to the top-right header action opposite `"Tekrar"`, and place `"Tam takvim ▾"` (`min-height: 44px`) inside a header row at the top of the week-strip card opposite the month label (`"Aralık 2026"`).
- **Severity:** medium

### Inconsistent secondary button fills and serif placeholder font inside `"Yeni video"` form
- **Where:** 05-video.png
- **Problem:** Under `"2 TRANSKRİPT"`, two peer buttons sit side by side with mismatched fills (`"Panodan yapıştır"` uses neutral grey `#E5E5EA` while `"Dosya seç"` uses tinted pale blue `#E8F2FF`). Below them, the transcript `<textarea>` uses the book-reading serif font (`17px` Literata) for `"Transkripti buraya yapıştır..."`, clashing with the sans-serif `<input>` fields above. Also, `"BAŞLIK (İSTEĞE BAĞLI)"` sits unnumbered between Steps `1` and `2` with slightly different left alignment than the numbered labels.
- **Fix:** Unify `"Yapıştır"`, `"Panodan yapıştır"`, and `"Dosya seç"` on one secondary button style (`#E8F2FF` light / `rgba(10, 132, 255, 0.16)` dark, `border-radius: 12px`, `min-height: 42–44px`), set the form `<textarea>` to `font-family: inherit; font-size: 15px`, and align step badges flush left (`margin-left: 0`) while grouping optional title tightly under Step 1.
- **Severity:** medium

### Permanent total-count badge (`"12"`) on `Defter` tab competes with urgent `"5"` due badge on `Tekrar`
- **Where:** 05-video.png, 06-defter.png, 06-defter-koyu.png, 07-tekrar.png, 09-ilerleme.png
- **Problem:** The `Defter` tab icon permanently displays a grey total-word-count pill (`12`) next to `Tekrar`'s actionable red due badge (`5`). As saved words grow into the hundreds, a permanent `300+` badge overlapping the Defter icon adds constant visual noise and blurs what requires user action.
- **Fix:** Remove the total-count badge from the `Defter` bottom-tab icon; keep the total count inside the Defter view (`Tümü 12`) and reserve tab badges solely for due reviews on `Tekrar`.
- **Severity:** low

### Video library card stacks redundant progress indicators and an oversized dark `⋯` circle
- **Where:** 05-video.png
- **Problem:** The half-width video card repeats the same in-progress status three times (`"0:14 / 0:40"`, `"Devam ediyor"` pill, and the bottom blue progress bar) across five stacked metadata lines, while the ~44×44 px solid dark-grey `⋯` circle dominates the small 16:9 thumbnail and dwarfs the tiny central video icon.
- **Fix:** Shrink the visual `⋯` circle to `28×28 px` centered inside a `44×44 px` tap target (or move `⋯` next to the title row), drop the redundant `"Devam ediyor"` pill, and merge channel + date onto one `12px` muted line (`"Ocean Lab · dün"`).
- **Severity:** low

### Video offline fallback `"YouTube'da aç"` button lacks contrast against the grey player box
- **Where:** 05b-video-oynatici.png
- **Problem:** Inside the `#F1F1F3` grey player error box, the secondary button `"YouTube'da aç"` uses a pale `#E5F0FF` fill whose borders nearly dissolve into the grey background, and the error message has no visual icon.
- **Fix:** Style `"YouTube'da aç"` with a `#FFFFFF` background (`#2C2C2E` in dark mode), `1px solid rgba(0, 0, 0, 0.08)` border, and a trailing `↗` icon, and place a `24px` muted offline/video-off icon `8px` above the text.
- **Severity:** low

### Duplicate single-letter weekday initials (`P, S, Ç, P, C, C, P`) in the 12-week heatmap are ambiguous
- **Where:** 09-ilerleme.png
- **Problem:** Five of the seven rows in `"Son 12 hafta"` repeat the same single-letter Turkish initial (`P` three times for Pazartesi/Perşembe/Pazar and `C` twice for Cuma/Cumartesi), unlike the Tekrar week strip which uses clear two-letter abbreviations.
- **Fix:** Use `Pt, Sa, Ça, Pe, Cu, Ct, Pz` (`11px` muted text in an `18px` left column) matching `07-tekrar.png`.
- **Severity:** low

### İlerleme stat labels mix grammatical fragments with titles, highlight `0` in accent blue, and lock the `Oku` tab active
- **Where:** 09-ilerleme.png
- **Problem:** The six stat cards mix number-completing fragments (`"9"` + `"gün seri"`, `"12"` + `"kelime Defter'de"`) with standalone titles (`"43"` + `"okur seviyen"`), render `"0"` (`öğrenilmiş kelime`) in the same bright `#007AFF` blue as real achievements, omit the CEFR band next to `"43"`, and show `"Oku"` active in the bottom tab bar even when İlerleme is opened from `"Tekrar"`.
- **Fix:** Standardize sentence-case labels (`Günlük seri`, `En uzun seri`, `Defter'deki kelime`, `Öğrenilen kelime`, `Bitirilen metin`, `Okur seviyesi`), color `0` values in secondary grey (`#8E8E93`), display `43 · B1+` for reader level, and hide the bottom tab bar (or preserve the source tab) on pushed sub-screens.
- **Severity:** low

### Cramped 5-segment `"Günlük hedef"` bar and outdated `"ilerleme çubuğu"` copy in Settings
- **Where:** 08-ayarlar.png, 08-ayarlar-koyu.png
- **Problem:** Fitting five options (`5 kelime`, `10 kelime`, `20 kelime`, `1 metin`, `Kapalı`) into one segmented control leaves ~68 px per segment with tiny `11px` unit text (dim grey `"kelime"` on a grey active pill in `08-ayarlar-koyu.png`) beside single-line `"Kapalı"`. Above it, `"Hedef yalnızca ana ekrandaki ilerleme çubuğunu belirler"` refers to a progress bar instead of the home screen's circular goal ring.
- **Fix:** Increase segment height to `50px` with `12px` unit labels at ≥75% white opacity on the active dark segment, and update the copy to `"Seri, her gün bir metin bitirerek ya da kelime tekrar ederek sürer. Hedef ana ekrandaki halkayı belirler; bir metin bitirmek her hedefi tamamlar."`
- **Severity:** low

### Colloquial Defter subtitle, raw browser `<details>` triangles, and cramped dot inside active week pill
- **Where:** 06-defter.png, 07-tekrar.png
- **Problem:** In `06-defter.png`, `"12 kelime. Dokunduğun kelimeler buraya kendiliğinden düşer."` repeats the count already shown on `"Tümü 12"` and `"buraya düşer"` sounds colloquial. Both `"▶ Kelimeler nasıl ilerler?"` (`06-defter.png`) and `"▶ Tekrar nasıl planlanır?"` (`07-tekrar.png`) render heavy default `<summary>` triangles with ~26 px tap height, and the white indicator dot inside `Pt 21` (`07-tekrar.png`) sits within ~2 px of the blue capsule's bottom edge.
- **Fix:** Replace the Defter subtitle with `"Metinlerde dokunduğun kelimeler burada toplanır."`, swap default `<summary>` markers for a `1.5px`-stroke SVG chevron (`min-height: 44px`, `90deg` rotation over `180ms ease`), and add `4px` bottom padding to `.wkday` pills.
- **Severity:** low

END OF BATCH
