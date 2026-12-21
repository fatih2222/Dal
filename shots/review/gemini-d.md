### 3D `rotateY` card flip detaches the bottom sheet from screen edges
- **Where:** video/v2-kelime-karti.webm, t=3.2s, t=4.8s; v2-kelime-karti-kareler.png (4s)
- **Problem:** The word card is styled as a full-width, edge-anchored bottom sheet (flush with the left, right, and bottom viewport borders, rounded top corners only, top grab handle), yet tapping `"Daha fazla"` rotates the entire sheet in 3D space around its center Y-axis (`rotateY`). Mid-flip (`t=3.2s` and `t=4.8s`), the sheet detaches from all three screen borders, shrinks horizontally into a ~4 px vertical sliver in the middle of the screen, and flashes the underlying article lines on both sides.
- **Fix:** Remove the 3D `rotateY` flip on the sheet container. Keep the bottom sheet anchored to the left, right, and bottom viewport edges, interpolate its height smoothly (`200ms cubic-bezier(0.2, 0.8, 0.2, 1)`), and transition between front and back faces via an inner content cross-fade + subtle vertical settle (`opacity` 140ms, `translateY(6px -> 0)`).
- **Severity:** high

### Open word card covers the tapped word and sentence, plus snaps upward 24 px post-slide
- **Where:** video/v2-kelime-karti.webm, t=8.6s–9.7s; v2-kelime-karti-kareler.png (9s)
- **Problem:** When `"predator"` is tapped in the lower third of the viewport (`t=8.6s`), the reader never scrolls the tapped paragraph upward. Worse, after the sheet finishes sliding in (`t=8.7s`), it pauses ~80ms and snaps upward by ~24 px in a single frame at `t=8.8s` (adding blank white padding below `"Daha fazla"`), completely covering `"When a predator comes too close, the"` so both the tapped word `"predator"` and its sentence are hidden behind their own meaning card.
- **Fix:** Calculate final sheet height (including safe-area padding) before starting the slide-up (`220ms cubic-bezier(0.32, 0.72, 0, 1)`) so there is no second height snap, and simultaneously smooth-scroll the reading container (`240ms cubic-bezier(0.2, 0.8, 0.2, 1)`) whenever the tapped sentence's bottom falls below `viewportHeight - sheetHeight - 24px`.
- **Severity:** high

### Word card jumps ~70 px in a single frame when lookup finishes loading
- **Where:** video/v2-kelime-karti.webm, t=1.3s–1.9s
- **Problem:** Tapping `"octopus"` (`t=1.2s`) slides the sheet up at a short ~145 px height (`"Anlamı getiriliyor..."`). When the meaning arrives ~0.6s later (`t=1.9s`), the sheet jumps upward by ~70 px in 1 frame (0ms height transition) to ~215 px, abruptly covering two lines of the text and popping in the Turkish meaning, CEFR line, English definition, and `🔊` button all at once. Meanwhile, during loading (`t=1.3s–1.8s`), `"Daha fazla"` is prematurely clickable in bright blue while `🔊` is missing even though the English headword is already known.
- **Fix:** Open the sheet at a stable `min-height: 210px` matching the loaded 4-line layout with two subtle skeleton bars (`14px` and `12px` height) for meaning and definition, show the `🔊` button immediately on open, hide or disable `"Daha fazla"` until data resolves, and fade loaded text in over `150ms ease-out` while animating any remaining height delta (`180ms cubic-bezier(0.2, 0.8, 0.2, 1)`).
- **Severity:** high

### Screen transitions flash near-white and clip incoming content off the left screen edge
- **Where:** video/v1-metin-ac-kaydir.webm, t=1.3s–1.4s, t=9.6s–9.7s
- **Problem:** Navigating from `Bugün` to `Tekrar` (`t=1.3s`) drops the outgoing view instantaneously (0ms exit) into a washed-out ~10% opacity white flash for ~150ms while the active bottom tab jumps immediately. Navigating back (`t=9.6s`) plays an ~80ms 2-frame twitch where the incoming `Bugün` screen renders shifted ~14 px off the left edge of the viewport—visibly clipping `"21 ARALIK"`, `"Bugün"`, `"Yeni metin"` (rendered as `"eni metin"`), and `"FİKİR LAZIMSA"` (rendered as `"İKİR LAZIMSA"`) against the left screen border before snapping right on the next frame (`t=9.7s`).
- **Fix:** For cross-tab switches (`Oku` ↔ `Tekrar`), use a clean opacity cross-fade (`160ms ease-out`) without horizontal translation. For hierarchical push/pop transitions, animate both outgoing and incoming views inside an `overflow: hidden` container over `260ms cubic-bezier(0.32, 0.72, 0, 1)` so content never clips past its own horizontal padding or flashes near-white.
- **Severity:** high

### Instant 0ms swaps in Tekrar cause ~85 px card height jumps and mid-sentence word reflow
- **Where:** video/v3-tekrar-oturumu.webm, t=1.2s, t=2.4s, t=3.6s, t=4.7s, t=5.9s, t=7.0s, t=8.2s, t=9.3s
- **Problem:** Tapping `"Kelimeyi göster"` swaps the card DOM in 0ms (1 frame), snapping the white card's bottom edge downward by ~80–95 px and reflowing the English sentence because the fixed blank `________` differs in width from the revealed word—most disorienting at `t=8.2s`, where `"texture"` jumps up from line 3 to the end of line 2 and `"of its skin."` jumps ~80 px left right as the eye tries to read it. Grading (`Bildim` / `Bilemedim` / `Zor`) likewise swaps to the next card in 0ms, snapping the card bottom back up ~80 px with zero motion cue that the card advanced.
- **Fix:** Size each cloze blank inline-block to the hidden word's width (`min-width` clamped to avoid spoilers, e.g. quantized to 3 buckets or non-reflowing pill width) and pop the revealed highlight pill in (`opacity 0->1`, `scale(0.95->1)`, `150ms ease-out`). Animate the answer drawer opening (`180ms cubic-bezier(0.2, 0.8, 0.2, 1)`), and on grading, slide-fade the current card out (`translateX(-20px)`, `opacity: 0`, `140ms`) and the next card in (`translateX(20px -> 0)`, `opacity: 0 -> 1`, `180ms`).
- **Severity:** high

### Unfinished reading text is pushed completely off-screen on the `Oku` home tab
- **Where:** video/v1-metin-ac-kaydir.webm, t=0.1s–1.3s; v1-metin-ac-kaydir-kareler.png (0s, 1s)
- **Problem:** Although the user has an unfinished text (`"The Octopus: A Clever Animal"`, seen in `v2`), zero reading items appear anywhere in the 915 px viewport on the `Oku` ("Read") tab. Because 5 review words are due, `"Bugün"` offers only `"5 kelimeyi tekrar et"` (duplicating the `Tekrar` tab), while `"Yeni metin"`, the tall credit error box, and `"FİKİR LAZIMSA"` chips push existing texts completely below the fold with no scroll peek—so even the `v1` capture flow intending to open the unfinished text from home ended up opening `Tekrar` instead.
- **Fix:** Whenever an unfinished text or video exists, keep a compact `"Kaldığın yerden"` resume card (56–64 px row with title, progress %, and `"Devam et ›"`) visible above `"Yeni metin"`—or directly beneath the primary button inside `"Bugün"`—even when daily review words are pending.
- **Severity:** high

### Previous word keeps bright active highlight when tapping another word with the card open
- **Where:** video/v2-kelime-karti.webm, t=5.8s–7.6s; v2-kelime-karti-kareler.png (6s, 7s)
- **Problem:** When `"octopus"` is open in the card (`t=1.3s–5.7s`) and the user taps `"texture"` directly (`t=5.8s`), `"texture"` turns bright active yellow, but `"octopus"` is not deselected—both words stay highlighted at full active intensity until the card is dismissed at `t=7.6s`. In addition, the first frame of every word tap (`t=1.2s`, `t=5.8s`, `t=8.6s`) flashes a raw rectangular border outline before painting the rounded amber fill.
- **Fix:** Immediately move the previous active token (`"octopus"`) to its muted "visited" state (`150ms` background-color transition) as soon as a new token is tapped, and remove the 1-frame rectangular outline flash so the rounded highlight (`border-radius: 6px`) fades in cleanly over `100ms ease-out`.
- **Severity:** medium

### Switching between words while the sheet is open teleports card text in 0ms and jumps height
- **Where:** video/v2-kelime-karti.webm, t=5.7s–5.8s
- **Problem:** Tapping `"texture"` while `"octopus"`'s card is already open replaces every line inside the bottom sheet in 1 frame (0ms) with no cross-fade or header pulse, while simultaneously snapping the sheet's top edge upward by ~18 px because `"texture"`'s CEFR line wraps onto two lines.
- **Fix:** Cross-fade the card content (`120ms` opacity + `4px` upward settle) whenever the active word changes while the sheet is already open, keep the CEFR metadata to a single line so height stays constant, and animate any height delta over `180ms ease-out`.
- **Severity:** medium

### Back face of word card drops ~65 px, shows less detail than the front, and keeps `"Daha fazla"` label
- **Where:** video/v2-kelime-karti.webm, t=3.3s–4.7s; v2-kelime-karti-kareler.png (4s)
- **Problem:** Flipping the card via `"Daha fazla"` causes the top edge of the sheet to drop downward by ~65 px (`t=3.3s`), hides the `🔊` audio button, displays *fewer* details than the front face (only small gray English word + large black Turkish meaning, with no sentence context, loading skeleton, or message explaining why sentence translation is absent), and leaves the bottom-left button labeled `"Daha fazla"` ("More") on the back face.
- **Fix:** Relabel the back-face toggle to `"Daha az"` or `"Ön yüz"`, preserve at least the front-face `min-height` so the sheet top does not drop ~65 px, and always display the source English sentence on the back face with a skeleton loader while translating (or a clear inline note if API credit/key is unavailable).
- **Severity:** medium

### Global bottom tab bar stays visible inside Reader, colliding with the word sheet and updating badges mid-tap
- **Where:** video/v2-kelime-karti.webm, t=1.2s, t=7.7s, t=8.6s
- **Problem:** Even though the Reader is a pushed detail view with `< Geri` at top-left, the 5-tab navigation bar remains pinned at the bottom, taking ~56 px of reading space. As the word sheet slides up (`t=1.2s`) and down (`t=7.7s`), it slides directly over the stationary tab icons and red badges—visibly slicing the tab icons in half right above the descending grab handle at `t=7.7s`. Moreover, at `t=8.6s` (the exact frame `"predator"` is tapped), the `Tekrar` red badge jumps from `4` to `3` in peripheral vision just before the sheet covers it.
- **Fix:** Hide the bottom tab bar on pushed reading screens (`< Geri` already handles exit), giving full vertical space to the text and allowing the word sheet to slide cleanly from the bottom screen edge without colliding with tab icons or badge counters.
- **Severity:** medium

### Zero pressed/active feedback on primary CTAs and Tekrar grading buttons
- **Where:** video/v1-metin-ac-kaydir.webm, t=0.8s–1.3s; video/v3-tekrar-oturumu.webm, t=1.1s, t=2.4s, t=3.5s, t=4.6s, t=5.8s, t=6.9s, t=8.1s, t=9.2s
- **Problem:** Neither `"5 kelimeyi tekrar et"` in `v1` nor any of the 8 button taps in `v3` (`"Kelimeyi göster"`, `"Bildim"`, `"Bilemedim"`, `"Zor"`) exhibits a visual `:active` / `pointerdown` state—no scale compression, no background darkening, and no brief confirmation flash on the selected grade before the card disappears in 0ms.
- **Fix:** Add immediate `pointerdown` / `:active` feedback (`transform: scale(0.97)`, `80ms ease-out`, plus 8% darker fill) to all primary and grading buttons, and hold an active highlight on the chosen grade pill during the `140ms` card exit transition.
- **Severity:** medium

### `"Bitir"` jumps up and down inside the flashcard just ~12 px beneath `"Zor"`, with no top-bar exit
- **Where:** video/v1-metin-ac-kaydir.webm, t=1.5s–9.5s; video/v3-tekrar-oturumu.webm, t=1.2s–9.3s
- **Problem:** The active Tekrar session has no `< Geri` or `×` control in the top navigation bar above `"Tekrar"`. Instead, `"Bitir"` lives inside the white flashcard: before reveal (`t=1.0s`) it sits below ~70 px of awkward empty white card space, and after reveal (`t=1.2s`) it jumps downward to sit only ~10–12 px directly below `"Zor"`, risking accidental session termination during fast thumb grading.
- **Fix:** Move `"Bitir"` (or `< Tekrar`) into the top navigation bar (`min-height: 44px`, `padding: 0 12px`) and let the flashcard hug its actual content without the 70 px unrevealed void or a destructive exit target underneath `"Zor"`.
- **Severity:** medium

### Silent denominator jump (`2 / 5` → `3 / 6`), missing progress bar, and out-of-sync `Tekrar` badge
- **Where:** video/v3-tekrar-oturumu.webm, t=0.0s–10.0s (especially t=2.4s, t=4.7s, t=7.0s, t=9.3s)
- **Problem:** Session progress relies solely on tiny `12–13 px` muted gray text (`1 / 5`) with no visual progress bar. When `"Bilemedim"` is tapped at `t=4.7s`, `2 / 5` silently becomes `3 / 6` with no animation or hint that missed words return at session end. Simultaneously, the bottom bar's red `Tekrar` badge starts at `3` (mismatching `/ 5`), stays `3` after `"Bildim"` (`t=2.4s`), yet *decrements* from `3` to `2` when `"Bilemedim"` is tapped (`t=4.7s`).
- **Fix:** Hide the bottom tab bar during active review sessions (and only decrement due counts when a word is scheduled past today), add a `4 px` rounded progress bar across the top of the session (`transition: width 220ms ease-out`), and briefly pulse the counter with an inline `"Sonra tekrar"` pill when `"Bilemedim"` re-queues a card.
- **Severity:** medium

### Uneven widths and primary-blue visual bias across `[Bilemedim] [Zor] [Bildim]`
- **Where:** video/v3-tekrar-oturumu.webm, t=1.2s, t=3.6s, t=5.9s, t=8.2s
- **Problem:** The three grading pills size to label width (`Bilemedim` wide, `Zor` narrow at ~68 px in the center, `Bildim` medium), and styling `"Bildim"` as the only solid `#007AFF` primary CTA visually biases users toward tapping `"Bildim"`. None of the three buttons shows the resulting review interval, making `"Zor"` vs `"Bildim"` feel opaque.
- **Fix:** Use an equal-width 3-column grid (`display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; min-height: 48px`), give all three buttons balanced soft-tinted surfaces (coral tint for `Bilemedim`, warm amber tint for `Zor`, Apple-blue tint `#E8F2FF` with `#0071E3` bold text for `Bildim`), and add `11 px` interval sublabels (`Tekrar` · `3 gün` · `7 gün`).
- **Severity:** medium

### Internal jargon `"(sıklığa göre tahmin)"` on word card is inconsistent and wraps onto two lines
- **Where:** video/v2-kelime-karti.webm, t=2.0s, t=6.0s, t=8.8s
- **Problem:** The CEFR metadata line starts lowercase, varies inconsistently across lookups—`"kelime A1, bu anlamıyla B1"` (`t=2.0s`), `"kelime B1 (sıklığa göre tahmin), bu anlamıyla\nB2"` (`t=6.0s`), and `"B2 (sıklığa göre tahmin)"` (`t=8.8s`)—and exposes internal scoring jargon `"(sıklığa göre tahmin)"`, which forces `"B2"` onto an orphaned second line and triggers the 18 px card height jump.
- **Fix:** Remove `"(sıklığa göre tahmin)"` and format the level consistently on a single non-wrapping line using compact Turkish and level pills: `"Seviye B1 · Bu anlamda B2"` (or simply `"Seviye B2"` when both match).
- **Severity:** medium

### Cloze prompt buries the essential Turkish meaning cue below repetitive boilerplate
- **Where:** video/v3-tekrar-oturumu.webm, t=0.0s, t=2.5s, t=4.8s, t=7.1s, t=9.3s
- **Problem:** In cloze sentences such as `"When a ________ comes too close..."`, the Turkish meaning (`"Anlamı: avcı hayvan"`) is the essential cue that tells the learner which English word fits, yet it is styled in small `13 px` low-contrast gray (`#8E8E93`) below the sentence—visually weaker than the static `"Boşluğa hangi kelime gelir?"` line repeated verbatim on every card.
- **Fix:** Render the Turkish meaning cue at `16 px` medium weight in primary/secondary dark ink (or inside a subtle `#F2F2F7` rounded pill, e.g. `Anlamı: avcı hayvan` with `avcı hayvan` semibold) and remove or mute the repetitive `"Boşluğa hangi kelime gelir?"` instruction after card 1.
- **Severity:** medium

### Mismatched circular button sizes (`🔊` vs `×`) on the word card header
- **Where:** video/v2-kelime-karti.webm, t=2.0s, t=6.0s, t=8.8s
- **Problem:** In the top-right corner of the word card, the light-blue `🔊` button (~38 px visual circle) sits right next to a noticeably smaller light-gray `×` close button (~28 px visual circle), making the pair look uneven and leaving `×` visually cramped.
- **Fix:** Give both `🔊` and `×` matching `36×36 px` visual circles centered inside `44×44 px` tap targets with an `8 px` gap between them.
- **Severity:** low

### Revealed words in Tekrar lack a `🔊` pronunciation button
- **Where:** video/v3-tekrar-oturumu.webm, t=1.2s, t=3.6s, t=5.9s, t=8.2s
- **Problem:** Even though English TTS is available (`🔊` appears on `"texture"` and `"predator"` in `v2-kelime-karti.webm`), revealing `"predator"`, `"tentacle"`, `"squeeze"`, and `"texture"` in Tekrar offers no `🔊` button to hear pronunciation during recall.
- **Fix:** Place the same `36×36 px` (`44×44 px` hit area) light-blue `🔊` button inline to the right of the revealed English headword in Tekrar.
- **Severity:** low

### White-on-white word sheet top edge slices mid-letter through reading text
- **Where:** video/v2-kelime-karti.webm, t=2.0s, t=3.4s, t=8.9s
- **Problem:** Because both the article background and the word sheet are pure white with minimal boundary contrast and no top mask, the sheet's top border cuts horizontally right through the middle of text glyphs (`"and an octopus has no shell to protect it."` sliced in half at `t=2.0s` and `t=8.9s`).
- **Fix:** Strengthen the sheet boundary (`border-top: 1px solid rgba(0,0,0,0.08)` and `box-shadow: 0 -6px 24px rgba(0,0,0,0.08)`) or add a `16 px` subtle top fade / light backdrop scrim (`rgba(0,0,0,0.06)` over `180ms`), paired with auto-scrolling so lines clear the sheet top cleanly.
- **Severity:** low

### Cramped top-right toolbar icons (`+` / `⚙` on Home, `🔊` / `Aa` in Reader)
- **Where:** video/v1-metin-ac-kaydir.webm, t=0.1s; video/v2-kelime-karti.webm, t=0.1s
- **Problem:** Both `+` and `⚙` on `Bugün` and `🔊` and `Aa` in the Reader sit tightly grouped (~10–12 px visual gap) and ~10 px from the right viewport border, falling short of comfortable `44×44 px` non-overlapping touch targets.
- **Fix:** Wrap each top-bar icon in a `44×44 px` hit target (`border-radius: 22px` with subtle `:active` fill `rgba(0,0,0,0.06)`), keep `4 px` between buttons, and align the right icon visually with the `16–20 px` page margin.
- **Severity:** low

### Empty 0% goal ring, three competing `#007AFF` buttons, and unlinked/informal copy on `Bugün`
- **Where:** video/v1-metin-ac-kaydir.webm, t=0.1s; v1-metin-ac-kaydir-kareler.png (0s)
- **Problem:** On `Bugün`, the `56×56 px` `"Günlük hedef"` ring has a completely blank white center at `0 / 5` (resembling an empty avatar placeholder); three solid `#007AFF` buttons (`"5 kelimeyi tekrar et"`, `(↑)`, `"Tekrar dene"`) compete in the same viewport; section headings clash (`"Yeni metin"` bold title-case vs `"FİKİR LAZIMSA"` small all-caps colloquial Turkish); and `"Anthropic hesabında kredi kalmamış. console.anthropic.com → Billing’den bakiye ekleyince yeniden çalışır."` renders `console.anthropic.com` as unclickable plain text.
- **Fix:** Center `0%` (or a subtle target glyph) inside the progress ring; demote `"Tekrar dene"` inside the error card to a secondary outlined/tinted button; turn `console.anthropic.com` into an external link with cleaner copy (`"Anthropic hesabınızda bakiye kalmamış. console.anthropic.com → Billing sayfasından bakiye yükledikten sonra tekrar deneyin."`); and change `"FİKİR LAZIMSA"` to `"Örnek konular"` with consistent section-header styling.
- **Severity:** low

END OF BATCH
