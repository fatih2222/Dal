### Bottom word sheet covers the tapped word instead of scrolling it into view, with a 1-frame upward jump
- **Where:** video/v2-kelime-karti.webm, t=8.5s–9.5s; v2-kelime-karti-kareler.png
- **Problem:** When the user taps `"predator"` in the lower third of the screen (`t=8.5s`), the bottom sheet opens at `t=8.6s` positioned ~35 px too low (clipping `"Daha fazla"` off the bottom edge for one frame while `"When a predator comes too close, the"` is briefly visible), then at `t=8.7s` snaps ~35 px upward and completely covers `"predator"` and its entire context sentence through `t=9.5s`. The reading container never scrolls to keep the tapped word visible above the sheet.
- **Fix:** Measure the sheet's final height before first paint to eliminate the 1-frame jump, add bottom scroll padding equal to max sheet height (`~260 px`) on the article container, and whenever a tapped word's `bottom` exceeds `sheetTop - 20 px`, smoothly scroll the article container (`220 ms ease-out`) so the tapped word and its sentence sit clearly above the sheet.
- **Severity:** high

### Full-width 3D horizontal `rotateY` flip breaks the bottom-sheet metaphor, shows redundant sparser content, and snaps height 200 ms late
- **Where:** video/v2-kelime-karti.webm, t=3.1s–3.5s, t=4.7s–4.9s; v2-kelime-karti-kareler.png
- **Problem:** Tapping the body of the edge-to-edge bottom sheet triggers a full-card 3D Y-axis rotation (`t=3.1s–3.3s`, `t=4.7s–4.9s`) with zero visual affordance. Mid-rotation (`t=3.2s`, `t=4.8s`), the 412 px-wide anchored sheet detaches from the screen edges and collapses into a narrow vertical strip in the bottom center with horizontally squished text, exposing raw article lines on both sides. Worse, the front face (`t=3.0s`) already displays the Turkish meaning (`"anlamı"`), audio button, CEFR note, and English definition, whereas flipping to the back (`t=3.3s`) removes the English definition, CEFR note, and audio button—leaving *less* content—and then 200 ms *after* rotation finishes (`t=3.5s`) the sheet abruptly drops ~45 px in a single frame (and snaps ~45 px taller mid-flip on return at `t=4.9s`).
- **Fix:** Remove the 3D `rotateY` flip on the bottom sheet altogether. Keep the unified single-face sheet (word, `🔊` button, Turkish meaning, level metadata, English definition) and expand smoothly upward (`240 ms cubic-bezier(0.32, 0.72, 0, 1)`) only when tapping `"Daha fazla"`.
- **Severity:** high

### `"Günlük hedef tamam"` celebration card collides white-on-white directly over the session summary without a scrim or close control
- **Where:** video/v3-tekrar-oturumu.webm, t=10.3s–12.0s; v3-tekrar-oturumu-kareler.png
- **Problem:** Finishing the final card at `t=10.3s` immediately cuts to the Tekrar overview and pops a floating white card (`"✓ Günlük hedef tamam / 10 gündür aralıksız"`) dead-center directly on top of the white session summary card (`"3 kelimeden 2 tanesini hatırladın. / Günlük hedefi tamamladın · 10 gün seri / Bugün tekrar edilecek kelime yok..."`) with no dim backdrop scrim. For the rest of the clip (`t=10.3s–12.0s`), white-on-white overlap cuts mid-word through `"Bugün te..."`, `"Sıradaki tek..."`, and `"Tekrar nas..."`, has no dismiss affordance, and duplicates `"Günlük hedefi tamamladın · 10 gün seri"` right beneath it.
- **Fix:** Either present a dedicated end-of-session completion card (combining the checkmark, `"3 kelimenin 2'sini ilk denemede hatırladın"`, `"10 gün seri"`, and `"Sıradaki tekrar yarın: 6 kelime"` with a primary `"Tamam"` CTA before returning to the calendar view), or render the streak milestone as a compact non-blocking top banner (`top: 12 px`, auto-dismiss after `2.2 s` with `200 ms` slide/fade) that does not cover the summary card.
- **Severity:** high

### Unfinished reading text is hidden above the fold on Oku ("Bugün") and primary CTA hijacks the reader into Tekrar
- **Where:** video/v1-metin-ac-kaydir.webm, t=0.0s–1.5s; v1-metin-ac-kaydir-kareler.png
- **Problem:** On the `Oku` ("Read") tab (`t=0.0s–0.3s`), whenever due reviews exist (`"0 / 5 kelime tekrar"`), the `"Bugün"` card renders only `"5 kelimeyi tekrar et"` and completely hides the user's unfinished text. Combined with `"Yeni metin"`, the credit-error notice, and `"FİKİR LAZIMSA"` chips filling the entire 915 px viewport, no unfinished or recent texts are visible anywhere on the initial `Oku` screen, and tapping the hero CTA jumps tabs into `Tekrar` (`t=1.4s`) instead of opening the unfinished text.
- **Fix:** On the `Oku` tab, always keep an unfinished text visible above the fold—either as a compact `"Kaldığın yerden devam et"` row (`56 px` height with title, progress %, and chevron) directly inside or immediately below `"Bugün"` (above `"Yeni metin"` and `"FİKİR LAZIMSA"`), rather than letting pending reviews erase reading continuity from the Reading home screen.
- **Severity:** high

### Zero tap feedback on Tekrar grade buttons and jarring ~80 ms flash + height snap between flashcards
- **Where:** video/v3-tekrar-oturumu.webm, t=3.4s–3.6s, t=5.7s–5.9s, t=7.9s–8.1s; v3-tekrar-oturumu-kareler.png
- **Problem:** Tapping `"Bildim"` (`t=3.4s`), `"Bilemedim"` (`t=5.7s`), or `"Zor"` (`t=7.9s`) produces zero visual press or selection feedback on the tapped button—there is no way to see which grade registered. Immediately on tap (`t=5.7s→5.8s`, `t=7.9s→8.0s`), the outer card stays motionless while its inner text swaps in place with a single-frame ~45% opacity flash (`~80 ms`) and the card's bottom border snaps upward by ~18 px in one frame. When a missed card returns (`t=8.0s`), an in-place flash looks like a rendering glitch rather than advancing to a new card.
- **Fix:** Add crisp active feedback on grade buttons (`transform: scale(0.96)` and darkened fill for `90 ms`), then animate card advance horizontally (outgoing content `translateX(-20px)` + `opacity: 0` over `130 ms ease-in`, incoming content `translateX(20px) → 0` + `opacity: 0 → 1` over `180 ms cubic-bezier(0.22, 1, 0.36, 1)`) while transitioning or locking card height so the card bottom does not jump vertically.
- **Severity:** high

### Abrupt ~45 px height jump and speaker-icon pop-in when word meaning finishes loading
- **Where:** video/v2-kelime-karti.webm, t=1.3s–2.0s
- **Problem:** During the ~0.65 s meaning lookup (`t=1.3s–1.8s`), the sheet opens at a short ~155 px height showing `"Anlamı getiriliyor..."`, omits the `🔊` speaker icon (even though Web Speech TTS only needs the English word `"octopus"`, already displayed), and shows `"Daha fazla"` as active before any data exists. When the meaning arrives at `t=1.9s`, the sheet snaps ~45 px taller in 1 frame with no transition, `🔊` pops in beside `×`, `"Daha fazla"` jumps downward, and two additional lines of reading text get covered.
- **Fix:** Pre-allocate the standard 3-line loaded height (`~200 px`) on open using three subtle shimmer skeleton bars (`16 px`, `12 px`, `14 px` tall), show the `🔊` pronunciation button immediately at `t=1.3s`, keep `"Daha fazla"` disabled/muted until loaded, and cross-fade skeleton to meaning text over `150 ms ease-out`.
- **Severity:** medium

### Cloze sentence reflows across lines on reveal and inserts a stray space before trailing punctuation (`"hatch ."`)
- **Where:** video/v3-tekrar-oturumu.webm, t=2.3s–2.4s, t=4.6s–4.7s, t=6.9s–7.0s; v3-tekrar-oturumu-kareler.png
- **Problem:** On card 1 (`t=2.3s→2.4s`), replacing the wide fixed blank `_________` with `"tentacle"` pulls `"suckers,"` up from line 2 onto line 1, reflowing all three lines of the sentence at the exact moment the user's eye tries to read the revealed word (`t=4.6s→4.7s` similarly shifts `"its whole body through a hole"` horizontally). On card 3 (`t=6.9s→7.0s`), `"and dies soon after they ______."` reveals as `"and dies soon after they hatch ."`—horizontal padding/margin on the amber highlight span pushes the period away, leaving a broken space before punctuation.
- **Fix:** Match the cloze blank's width more closely to `ch` length of the target word (clamped to `5ch–10ch`) to minimize line-wrap jumps, and style the revealed highlight with negative horizontal margin offsetting its padding (`padding: 1px 4px; margin: 0 -4px; border-radius: 5px` or `box-decoration-break: clone`) so adjacent punctuation stays flush (`"hatch."`).
- **Severity:** medium

### Confetti burst freezes motionless in mid-air for ~420 ms before fading and uses off-palette Duolingo purple
- **Where:** video/v3-tekrar-oturumu.webm, t=10.3s–11.3s; v3-tekrar-oturumu-kareler.png
- **Problem:** Watching `t=10.3s–11.2s` frame-by-frame, confetti rectangles burst ~120 px outward over `~250 ms` (`t=10.3s–10.5s`), then stop completely dead and hang 100% motionless in mid-air from `t=10.6s` to `t=11.0s` (`~420 ms` with zero fall or rotation) before fading out in place (`t=11.0s–11.2s`). That mid-air freeze feels like a dropped-frame stall, and the bright purple (`#7C3AED`) particles come from the removed Duolingo theme rather than the Apple blue/amber palette.
- **Fix:** Drive confetti with continuous downward gravity and rotation over `750–900 ms` so particles are still falling while `opacity` fades to `0` in the last `250 ms`, and update particle colors to `#007AFF`, `#5AC8FA`, `#F59E0B`, `#FBBF24`, and `#FF6B6B`.
- **Severity:** medium

### Word bottom sheet pops open in <80 ms with no slide-up animation, mismatched against its slide-down close
- **Where:** video/v2-kelime-karti.webm, t=1.2s–1.3s, t=7.5s–7.7s, t=8.5s–8.6s
- **Problem:** Dismissing the word card (`t=7.5s→7.6s→7.7s`) smoothly slides the sheet downward off the bottom edge, whereas opening it (`t=1.2s→1.3s` and `t=8.5s→8.6s`) jumps from hidden to 100% full height within a single frame (<83 ms), making the entrance feel abrupt and ungrounded (typical when `hidden`/`display` removal and `translateY(0)` run in the same frame).
- **Fix:** Un-hide the sheet at `transform: translateY(100%)` first, then trigger `transform: translateY(0)` on the next `requestAnimationFrame` over `240 ms cubic-bezier(0.32, 0.72, 0, 1)`, paired with `180 ms cubic-bezier(0.32, 0, 0.67, 0)` on close.
- **Severity:** medium

### Hard-cut view transitions (`0 ms`), missing primary CTA press feedback, and `~22 px` header jump across tabs
- **Where:** video/v1-metin-ac-kaydir.webm, t=0.3s–1.4s, t=9.5s–9.6s; video/v3-tekrar-oturumu.webm, t=1.2s–1.3s, t=10.2s–10.3s
- **Problem:** Tapping `"5 kelimeyi tekrar et"` (`v1 t=0.3s`) or `"Tekrara başla"` (`v3 t=1.2s`) shows no pressed button state, and navigating into or out of views (`v1 t=9.5s→9.6s`, `v3 t=1.2s→1.3s`, `t=10.2s→10.3s`) performs a 1-frame hard DOM swap (`0 ms`). In addition, switching between `Oku` and `Tekrar` (`v1 t=0.3s→1.4s`, `t=9.5s→9.6s`) shifts the large `H1` title vertically by ~22 px because `Oku` renders the `"21 ARALIK PAZARTESİ"` eyebrow above `"Bugün"` while `Tekrar` has no top eyebrow.
- **Fix:** Add `:active` press feedback (`transform: scale(0.98); background: #0062CC; transition: 80ms ease-out`) to all `.primary` buttons, animate view pushes/session entries with a `180–220 ms` fade + `10 px` slide, and align top-level large-title vertical baselines (or reserve consistent header padding) across tabs.
- **Severity:** medium

### Active Tekrar session lacks a top-bar Back/Close control and leaves ~135 px of dead white space above `"Bitir"`
- **Where:** video/v1-metin-ac-kaydir.webm, t=1.4s–9.5s; video/v3-tekrar-oturumu.webm, t=1.3s–2.3s
- **Problem:** Inside an active Tekrar flashcard session—even when launched directly from the `Oku` tab (`v1 t=1.4s`)—there is no `"‹ Geri"` or `"✕"` exit control in the top navigation bar (unlike the reader in `v2`, which has `"‹ Geri"` at top-left); top-right still shows the global Settings gear `⚙️`. The only exit is a small, borderless muted `"Bitir"` link sitting inside the bottom of the flashcard below ~135 px of empty white void (`v1 t=2.0s`, `v3 t=2.0s`), which then shifts downward by ~18 px when the answer reveals (`v3 t=2.3s→2.4s`).
- **Fix:** Give the active review session a focused task top bar (`"✕ Bitir"` or `"‹ Geri"` on the top-left with a `44×44 px` tap target, hiding the Settings gear during active recall) and let the white flashcard wrap its content tightly without the ~135 px empty space at the bottom.
- **Severity:** medium

### Tekrar progress bar shows `0%` at `1 / N`, jumps widths with `0 ms` transition, never reaches `100%`, and clears the tab badge prematurely
- **Where:** video/v1-metin-ac-kaydir.webm, t=1.4s; video/v3-tekrar-oturumu.webm, t=1.3s, t=3.5s, t=5.8s, t=8.0s, t=10.2s
- **Problem:** At `1 / 5` (`v1 t=1.4s`) and `1 / 3` (`v3 t=1.3s`), the progress track is completely empty (`0%` fill), visually contradicting `"1 / 3"`. Advancing to `2 / 3` (`t=3.5s`), `3 / 4` (`t=5.8s`), and `4 / 4` (`t=8.0s`) snaps the blue bar width instantaneously (`0 ms`), and answering the last card cuts immediately to the summary screen from `75%` without ever filling to `100%`. Meanwhile, tapping `"Bilemedim"` on card 2 (`t=5.7s`) still decrements the red `Tekrar` tab badge (`2 → 1`), so by `t=8.0s` the badge disappears completely even though the missed word (`squeeze`) is still unanswered on screen.
- **Fix:** Animate progress bar width (`transition: width 240ms cubic-bezier(0.22, 1, 0.36, 1)`), start card 1 with an `8%` initial fill (or display completed count `0 / 3`), fill to `100%` for `180 ms` on the final card before exiting, and only decrement a word from the `Tekrar` due badge once it is graded `"Zor"` or `"Bildim"`.
- **Severity:** medium

### Active tapped word and previously tapped words share nearly identical pale-beige highlights, with instant content swap
- **Where:** video/v2-kelime-karti.webm, t=5.7s–6.0s, t=8.6s; v2-kelime-karti-kareler.png
- **Problem:** When the user taps `"texture"` while `"octopus"` is already open (`t=5.8s`), `"octopus"` retains a pale warm-cream highlight (`#FAF0D7`) that is barely distinguishable from `"texture"`'s active warm-cream highlight (`#FDECC8`), and the sheet content swaps in 1 frame with no transition. By `t=8.6s`, multiple words carry similar beige tints, making it hard to spot at a glance which word in the paragraph the open card currently belongs to.
- **Fix:** Differentiate the *currently open* word with an Apple-blue active highlight (`background: rgba(0, 122, 255, 0.14); box-shadow: inset 0 -2px 0 #007AFF; border-radius: 4px`) while keeping previously looked-up words in subtle warm cream, and cross-fade the sheet inner content over `120 ms` when switching directly between words.
- **Severity:** medium

### Duplicate Turkish meaning (`"Anlamı: …"` right above identical Turkish text) and missing audio button on revealed Tekrar card
- **Where:** video/v3-tekrar-oturumu.webm, t=2.4s, t=4.8s, t=7.0s, t=9.3s; v3-tekrar-oturumu-kareler.png
- **Problem:** Before reveal (`t=2.0s`), the cloze prompt displays `"Anlamı: dokunaç"` as the clue. Upon tapping `"Kelimeyi göster"` (`t=2.4s`), `"Anlamı: dokunaç"` stays visible right above the divider while `"dokunaç"` is repeated verbatim in large bold text 30 px below it (repeated on every card at `t=4.8s`, `t=7.0s`, `t=9.3s`). Additionally, although TTS works in the reader (`v2 t=2.0s`), revealed Tekrar flashcards omit the `🔊` pronunciation button next to `tentacle`, `squeeze`, and `hatch`.
- **Fix:** Collapse or fade out the `"Anlamı: …"` clue line (`150 ms`) once the full answer block below the divider reveals the English headword + Turkish meaning + English definition, and add a `44×44 px` circular `🔊` TTS button aligned to the top-right of the revealed English headword.
- **Severity:** medium

### Grade button hierarchy visually biases `"Bildim"` as a primary Next CTA and omits interval hints
- **Where:** video/v3-tekrar-oturumu.webm, t=2.4s–10.2s; v3-tekrar-oturumu-kareler.png
- **Problem:** Among the three grade pills (`"Bilemedim"`, `"Zor"`, `"Bildim"`), `"Bildim"` is styled as the sole saturated `#007AFF` primary button—matching `"Kelimeyi göster"` from the previous step—while `"Zor"` (`#F2F2F7` gray) and `"Bilemedim"` (`#FDE8E8` pale pink) look secondary, nudging reflexive `"Bildim"` taps. None of the buttons indicate what interval each choice schedules.
- **Fix:** Give all three grade buttons equal width (`flex: 1`, `min-height: 48 px`, `gap: 8 px`) and balanced semantic tinting (soft red `#FEE2E2`/`#DC2626` for `"Bilemedim"`, soft amber `#FEF3C7`/`#B45309` for `"Zor"`, soft blue `#E0F2FE`/`#0071E3` for `"Bildim"`), with a `11 px` interval sub-label underneath (`"Bu oturum"`, `"3 gün"`, `"7 gün"`).
- **Severity:** low

### Unclear or wordy Turkish copy in word-level metadata, Tekrar retry counter, and session summary
- **Where:** video/v2-kelime-karti.webm, t=5.8s, t=8.7s; video/v3-tekrar-oturumu.webm, t=8.0s, t=10.4s
- **Problem:** Three Turkish strings read awkwardly or ambiguously: (1) `"avcı hayvan"` followed directly by `"B2 · tahmini"` (`v2 t=8.7s`, and `"kelime B1 · tahmini, bu anlamıyla B2"` at `t=5.8s`) makes `"tahmini"` look as if the *Turkish translation* is an uncertain guess rather than the CEFR level estimate; (2) `"4 / 4 · yeniden"` (`v3 t=8.0s`) mutates the 3-word denominator to `4` mid-session with a lowercase fragment; (3) `"3 kelimeden 2 tanesini hatırladın."` (`v3 t=10.4s`) uses wordy `"tanesini"` and confuses the user right after they *did* remember the 3rd word on retry.
- **Fix:** Replace `"B2 · tahmini"` with `"Seviye: ~B2"` (and `"Genel: ~B1 · Bu anlamda: B2"`), replace `"4 / 4 · yeniden"` with `"3 / 3 · Tekrar soruluyor"`, and replace `"3 kelimeden 2 tanesini hatırladın."` with `"3 kelimenin 2'sini ilk denemede hatırladın."`.
- **Severity:** low

### Undersized (<44 px) dismiss and top-bar touch targets, plus disabled-looking submit button on `"Yeni metin"`
- **Where:** video/v1-metin-ac-kaydir.webm, t=0.0s; video/v2-kelime-karti.webm, t=0.0s
- **Problem:** On `Bugün` (`v1 t=0.0s`), the credit-error card's circular `×` button is only ~24×24 px and floats beside line 2 rather than top-right; above it, `"Yeni metin"` uses a search magnifier icon (`🔍`) for topic generation and renders the circular `↑` submit button in a washed-out ~35% opacity pale blue that looks `disabled` even though `"Deniz kaplumbağaları"` is entered. In the top-right app bar, icon pairs (`+` and `⚙️` in `v1 t=0.0s`; `🔊` and `Aa` in `v2 t=0.0s`) sit ~36–38 px apart center-to-center, below the 44×44 px non-overlapping tap-target minimum.
- **Fix:** Anchor the notice `×` button to the top-right corner with a `44×44 px` hit area (`28 px` visible circle + padding), space top-bar action buttons at `44×44 px` each (`≥44 px` center-to-center), replace `🔍` in `"Yeni metin"` with a document/sparkle icon, and render the `↑` circle in full `#007AFF` whenever the input is non-empty (if blocked by missing credit, show a clear inline state only after tap or disable the whole input explicitly).
- **Severity:** low

### Inconsistent bottom tab-bar badges (`Defter` permanent gray counter vs `Tekrar` actionable red badge)
- **Where:** video/v1-metin-ac-kaydir.webm, t=0.0s, t=1.4s; video/v3-tekrar-oturumu.webm, t=0.0s–7.9s
- **Problem:** `Defter` displays its total saved-word inventory (`12` / `13`) as a permanent light-gray rectangular pill overlapping the icon, whereas `Tekrar` displays actionable due items (`5` / `3`) as a red circular badge (which also clashes red-on-blue while `Tekrar` is the active tab at `v1 t=1.4s–9.5s`). Showing a non-actionable total count permanently in the tab bar adds visual noise and breaks iOS tab-bar badge conventions.
- **Fix:** Remove the permanent total-count badge from the `Defter` tab icon (keep the word count inside the `Defter` screen header instead), leaving `Tekrar`'s circular badge as the sole actionable notification in the tab bar.
- **Severity:** low

END OF BATCH
