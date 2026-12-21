### Flipped word card back hides information, collapses in height, and keeps the "Daha fazla" label
- **Where:** 03-kelime-karti.png, 03b-kart-arka.png
- **Problem:** The front of the word card (~230 px tall) already shows `camouflage`, `kamuflaj, gizlenme`, `C1 (sıklığa göre tahmin)`, the speaker button, the English definition, and a `"Daha fazla"` action. Flipping to the back (`03b-kart-arka.png`) collapses the sheet to ~130 px (a ~100 px vertical jump) and shows *only* `camouflage` and `kamuflaj, gizlenme` — repeating content already on the front while removing the definition, CEFR level, and audio button, adding zero new context, and still labeling the toggle `"Daha fazla"`.
- **Fix:** Make the expanded/back view genuinely additive (e.g., show the tapped sentence's Turkish translation, word root/part of speech, and `"Bu bağlamda yeniden sor"`), keep a consistent `min-height: 220px` or animate height smoothly (`220ms cubic-bezier(0.2, 0.8, 0.2, 1)`), keep the speaker button accessible, and change the back action label to `"Ön yüz"` or `"Daha az"`. If no extra details exist for a word, omit `"Daha fazla"`.
- **Severity:** high

### Reading prose bleeds through a 2–3 px gap underneath the word card bottom sheet
- **Where:** 03-kelime-karti-koyu.png, 03-kelime-karti.png, 03b-kart-arka.png
- **Problem:** Along the very bottom edge of the screen beneath `"Daha fazla"`, white serif letter ascenders from the underlying article text (`into the water and escape...`) peek through a 2–3 px horizontal gap below the bottom sheet.
- **Fix:** Anchor `#sheet` flush to `bottom: 0` with top-only rounding (`border-radius: 24px 24px 0 0`), `margin-bottom: 0`, and `padding-bottom: calc(16px + env(safe-area-inset-bottom))` so underlying text can never appear below the card.
- **Severity:** high

### Light-mode word card has no backdrop separation and slices horizontally through body text
- **Where:** 03-kelime-karti.png, 03b-kart-arka.png
- **Problem:** The `#FFFFFF` bottom sheet sits directly on top of the `#FFFFFF` reading page without a dimmed backdrop scrim or a visible top border, and its shadow is barely perceptible. As a result, the prose line `"large fish are always hunting for a soft meal."` (and `"octopus can also shoot a cloud of dark ink"` on the back) is cut horizontally in half across the letterforms right where it meets the card header.
- **Fix:** Add a light backdrop scrim over the reader (`rgba(0, 0, 0, 0.16)` in light mode, `rgba(0, 0, 0, 0.45)` in dark mode, fading in over `180ms ease-out`), a `1px solid rgba(0, 0, 0, 0.08)` top border (`rgba(255, 255, 255, 0.12)` in dark mode), and a clearer upward shadow (`0 -8px 24px rgba(0, 0, 0, 0.10)`).
- **Severity:** high

### Word card gives no feedback or toggle indicating whether the word is saved to Defter
- **Where:** 03-kelime-karti.png, 03b-kart-arka.png, 03-kelime-karti-koyu.png
- **Problem:** Saving tapped words to `Defter` for spaced review is core to Dal, yet neither face of the word card shows whether `"camouflage"` was added to `Defter` or allows undoing an accidental tap without exiting the reader.
- **Fix:** Add a compact bookmark/status pill on the card header or footer (e.g., warm amber tint `"✓ Defterde"` that toggles to `"+ Deftere ekle"` / `"Defterden çıkar"` on tap, with at least a `44×44 px` hit area and subtle `150ms ease` state transition).
- **Severity:** high

### Empty-balance error card has a non-tappable URL, promotes "Tekrar dene" as a primary blue CTA, and cannot be dismissed
- **Where:** 10-hata-bakiye.png
- **Problem:** In `"Anthropic hesabında kredi kalmamış. console.anthropic.com → Billing'den bakiye ekleyince yeniden çalışır."`, `console.anthropic.com` is plain unclickable text on mobile, there is no shortcut to `Ayarlar` to swap API keys, and `"Tekrar dene"` uses a filled `#007AFF` primary button — competing visually with `"5 kelimeyi tekrar et"` above even though retrying immediately without adding credit will always fail. The card also lacks a warning icon, border, and `×` close button, sits awkwardly *below* the grey Wikipedia helper caption rather than directly under the input, and pushes `"Devam ettiklerin"` completely below the fold.
- **Fix:** Place the error card `8px` directly below the input with a `1px solid rgba(220, 38, 38, 0.22)` border, leading coral warning icon, and top-right `44×44 px` `×` dismiss button. Rewrite as `"Anthropic hesabında bakiye kalmamış. Bakiye yükledikten veya farklı bir anahtar girdikten sonra yeniden deneyebilirsin."` with a tappable external link/button `"Bakiye yükle ↗"` (`https://console.anthropic.com/settings/billing`), a secondary action `"Anahtarı değiştir"`, and a quiet outline/text `"Tekrar dene"` button.
- **Severity:** high

### Library tiles leave their top 60% empty, expose permanent trash buttons on every card, and omit level and progress
- **Where:** 04-kitaplik.png
- **Problem:** Every tile in the 2-column `Kitaplık` grid (~180×205 px) leaves its upper ~110 px blank except for a bare destructive trash icon (`🗑`) in the top-right corner — placing 6 delete icons directly under the right-hand scrolling thumb. Essential reading metadata is missing: `"The Octopus: A Clever Animal"` (40% read on Home) displays only `"21 Ara"` with no progress bar or in-progress indicator, completed texts display only lowercase `"bitti"`, and none of the cards show their CEFR level (`B1`, `A2`, etc.).
- **Fix:** Remove the permanent trash icon from cover tiles (move delete into a `"⋯"` menu, long-press action sheet, or top-bar `"Düzenle"` mode) and place a subtle CEFR level pill (`B1`, `12px` semibold) in the top-left corner. At the bottom of in-progress cards, render a `3px` progress bar plus `"%40 · 21 Ara"`; on finished cards, render capitalized `"✓ Bitti"` (using warm amber `#B45309` for the check) alongside the date or reading length.
- **Severity:** high

### Global bottom tab bar with notification badges stays pinned inside the pushed reading screen
- **Where:** 02-okuyucu.png, 02-okuyucu-koyu.png
- **Problem:** Even though the reader is a drill-down detail view with `< Geri` in the top-left, the 5-tab navigation bar remains permanently fixed at the bottom. It consumes ~60 px of vertical reading space, crowds the bottom line of prose (`"cannot see."` sits ~6 px above the tab bar divider), and keeps bright red (`6` / `5`) and grey (`12`) badges competing for attention right below the text.
- **Fix:** Hide the bottom tab bar on pushed reader screens (matching iOS `hidesBottomBarWhenPushed` and Apple Books) and give the prose container `padding-bottom: calc(32px + env(safe-area-inset-bottom))`, or auto-hide top/bottom chrome smoothly (`200ms ease`) when scrolling down.
- **Severity:** medium

### Static Turkish translation uses interactive `#007AFF` blue and fails dark-mode contrast (~3.3:1)
- **Where:** 03-kelime-karti.png, 03-kelime-karti-koyu.png
- **Problem:** On the word card front, the non-interactive Turkish translation `"kamuflaj, gizlenme"` uses the exact same `#007AFF` / `#0071E3` action blue as the tappable `"Daha fazla"` button below it, making static text look like a link while weakening real controls. In dark mode (`03-kelime-karti-koyu.png`), that deep cobalt blue against the `#1C1C1E` card drops to ~3.3:1 contrast (failing WCAG AA 4.5:1) and causes color vibration; `"Daha fazla"` and the speaker glyph look similarly dim.
- **Fix:** Color the static Turkish meaning in high-contrast neutral text (`#1C1C1E` in light mode, `#F2F2F7` in dark mode, `18px` semibold) so blue is strictly reserved for interactive elements, and lighten dark-mode interactive blue accents on `#1C1C1E` surfaces to iOS dark tint `#0A84FF` / `#409CFF` (≥5.5:1 contrast).
- **Severity:** medium

### Word card close button (`×`) is undersized (~30 px) and visually lopsided next to the ~44 px speaker button
- **Where:** 03-kelime-karti.png, 03-kelime-karti-koyu.png
- **Problem:** At the top right of the word card, the speaker button is a prominent ~44 px blue-tinted circle while the adjacent close (`×`) button is a ~30 px grey circle — falling below the `44×44 px` minimum touch target and looking mismatched side by side.
- **Fix:** Give both buttons a `44×44 px` tap target and matched visual circle dimensions (e.g., `36×36 px` circles centered in `44×44 px` hit boxes, `8px` apart, aligned on the same horizontal centerline).
- **Severity:** medium

### Dark-mode reader sets pure `#FFFFFF` serif body text on pitch-black `#000000` and uses a muddy olive highlight
- **Where:** 02-okuyucu-koyu.png, 03-kelime-karti-koyu.png
- **Problem:** Pure `#FFFFFF` `Literata` body copy on pure `#000000` produces ~21:1 contrast halation around serif strokes, tiring the eyes over multi-paragraph reading. When a word is tapped (`03-kelime-karti-koyu.png`), the dark highlight box behind `camouflage` turns murky olive-khaki (`#5C4D14`), and in both themes adjacent characters (`is` and the trailing period `.`) touch the highlight box edge.
- **Fix:** Soften the dark reading page to Apple Books Night tones (`#121214` or `#161618` background with `#E5E5EA` / `#D8D8DC` body prose, keeping `#F5F5F7` for the H1 title), switch the dark tapped-word highlight to warm amber (`rgba(245, 158, 11, 0.28)` with `1px solid rgba(251, 191, 36, 0.40)`), and add `3px` horizontal padding with negative `margin-inline: -3px` (`border-radius: 6px`) so neighboring letters and punctuation don't collide with the highlight pill.
- **Severity:** medium

### Reader lacks any reading progress indicator and uses cramped 16 px horizontal margins
- **Where:** 02-okuyucu.png, 02-okuyucu-koyu.png
- **Problem:** Home displays a progress bar for `"The Octopus: A Clever Animal"`, but once inside the reader there is no progress line, scroll bar, or remaining length cue anywhere, leaving the reader unsure whether 2 paragraphs or 20 remain. Body prose also sits only ~16 px from the viewport edges, feeling tight for long-form serif reading on a 412 px screen.
- **Fix:** Add a `2px` progress bar pinned under the reader appbar (or a subtle `"%40 · ~2 dk kaldı"` caption) and increase reader prose horizontal padding from `16px` to `22–24px` (`line-height: 1.65`).
- **Severity:** medium

### "Devam ettiklerin" article thumbnail is an empty light-mode peach square (even in dark mode), with a short progress bar and no metadata
- **Where:** 01-oku.png, 01-oku-koyu.png
- **Problem:** In `01-oku-koyu.png`, the video row (`"How Smart Are Octopuses?"`) renders a dark-indigo tile containing a crisp white play icon, whereas the article row (`"The Octopus: A Clever Animal"`) renders a completely empty pastel peach square with no glyph inside — looking like a missing image in light mode and glaring brightly against the `#1C1C1E` card in dark mode. Moreover, the progress bar track stops ~70% across the text column rather than spanning to a clean right edge, and the row shows no CEFR level, percentage, or trailing chevron (`›`).
- **Fix:** Center a book/article icon (or `"B1"` badge) inside the `48×48 px` article tile and use a dark-adapted warm amber/slate surface in dark mode; add a secondary metadata line (`"B1 · %40 tamamlandı"` or `"3 dk kaldı"`), extend the progress track across the full text column width, and add a muted `›` chevron on the right.
- **Severity:** medium

### Awkward Turkish grammar in the daily goal card and empty hollow 0% progress ring
- **Where:** 01-oku.png, 01-oku-koyu.png, 10-hata-bakiye.png
- **Problem:** `"0 / 6 kelime tekrar"` omits the Turkish compound possessive suffix, and `"9 gün seri"` calques English `"9 day streak"`. Beside them, the `~68 px` progress ring at `0%` is a thick empty circle with blank space inside (resembling a stalled spinner or missing avatar), and the active streak flame icon is plain grey rather than Dal's warm amber streak accent.
- **Fix:** Change the copy to **`"0 / 6 kelime tekrarı"`** (or **`"Bugün 0 / 6 kelime"`**) and **`"9 günlük seri"`**; center `"0/6"` (or `"%0"` / a subtle repeat icon) inside the ring, reduce ring stroke slightly from ~11 px to `7–8 px`, and tint the flame glyph warm amber (`#D97706` light / `#F59E0B` dark) whenever streak ≥ 1.
- **Severity:** medium

### "Yeni metin" topic field uses a search magnifier, stays active when empty, lacks a clear button, and repeats its placeholder in chips
- **Where:** 01-oku.png, 01-oku-koyu.png, 10-hata-bakiye.png
- **Problem:** `"Yeni metin"` generates a new article rather than searching saved items, yet uses a magnifying glass (`🔍`) paired with a bright `#007AFF` send circle (`↑`) that appears active even when the input is completely empty (`01-oku.png`), and shows no inline `×` clear button when filled (`"Deniz kaplumbağaları"` in `10-hata-bakiye.png`). Below it, `"FİKİR LAZIMSA"` wastes one of five chips repeating `"Frankfurt Okulu"` (already in `"Bir konu yaz: Frankfurt Okulu"`) and mixes one untranslated English chip (`"Placebo effect"`) among four Turkish chips.
- **Fix:** Replace `🔍` with a document/sparkle/pen icon, style the `↑` button as muted/disabled (`#C7C7CC` light / `#3A3A3C` dark) until input is non-empty, add an iOS-style circular `×` clear button (`44×44 px` hit area) when text is entered, replace the duplicate `"Frankfurt Okulu"` chip with a fresh topic, and translate `"Placebo effect"` to `"Plasebo etkisi"` (or explicitly label it `"Placebo effect (EN)"`).
- **Severity:** medium

### Inconsistent card shadows and borders across Home in both light and dark mode
- **Where:** 01-oku.png, 01-oku-koyu.png
- **Problem:** In light mode (`01-oku.png`), the `"Bugün"` and `"Devam ettiklerin"` cards are flat, shadowless white blocks on `#F2F2F7`, while the `"Yeni metin"` bar and `"FİKİR LAZIMSA"` chips cast heavy diffuse drop shadows — mixing two different elevation systems on the same page. In dark mode (`01-oku-koyu.png`), `"Devam ettiklerin"` has a crisp `1px` grey outline while `"Bugün"`, `"Yeni metin"`, and the suggestion chips have no outline at all, nearly blending into `#000000`.
- **Fix:** Unify inline grouped surfaces: in light mode, remove drop shadows from `"Yeni metin"` and `"FİKİR LAZIMSA"` chips (use flat `#FFFFFF` with a subtle `1px solid rgba(0, 0, 0, 0.05)` border on `#F2F2F7`, reserving shadows for floating overlays); in dark mode, give all cards, inputs, and chips a consistent `#1C1C1E` fill with `1px solid rgba(255, 255, 255, 0.08)`.
- **Severity:** medium

### Active "Kitaplık" tab icon merges two book spines, "Tekrar" badge hides the arrow, and "Defter" wears a permanent count badge
- **Where:** 04-kitaplik.png, 01-oku.png, 01-oku-koyu.png
- **Problem:** When `"Kitaplık"` is active (`04-kitaplik.png`), the solid `#007AFF` fill fuses the left two vertical books into one thick blue block, losing the 3-book silhouette seen in the inactive outline icon. On `"Tekrar"`, the red badge (`6` / `5`) sits directly on top of the circular arrow's arrowhead, making the icon look like an empty ring `○`. Adjacent `"Defter"` permanently wears a grey `12` badge for total saved words, creating two side-by-side tab badges even though total vocabulary size is not an actionable alert.
- **Fix:** Leave a `1.5–2 px` negative-space gap between the first two filled book spines in the active `Kitaplık` SVG; rotate the `Tekrar` arrowhead to the left/bottom-left quadrant so top-right badges never occlude it; remove the permanent count badge from the `Defter` tab bar icon (display `"12 kelime"` inside the `Defter` screen header instead).
- **Severity:** medium

### Raw internal scoring telemetry exposed in reader subtitle and word card level label
- **Where:** 02-okuyucu.png, 02-okuyucu-koyu.png, 03-kelime-karti.png, 03-kelime-karti-koyu.png
- **Problem:** Under the reader title, `"Hedef 48, metin puanı 48 (B1)"` prints two identical internal 0–100 algorithm scores instead of reader-oriented info. On the word card, `"C1 (sıklığa göre tahmin)"` exposes internal frequency-fallback implementation notes to the learner.
- **Fix:** Replace the reader subtitle with a clean level badge and estimated reading time such as `"B1 · ~2 dk okuma"` (surfacing numeric scores only in a details popover or if target and text levels diverge), and simplify `"C1 (sıklığa göre tahmin)"` to `"Yaklaşık C1"` or a quiet `"~C1"` pill.
- **Severity:** low

### Oversized segmented control and no search or status filter in Kitaplık
- **Where:** 04-kitaplik.png
- **Problem:** The `"Metinlerim | Kitaplarım"` segmented control is ~48–50 px tall with excess vertical padding around the labels, feeling bulky compared to standard iOS segmented controls (`34–36 px` visual track), and `Metinlerim` offers no search bar or `"Tümü / Devam eden / Bitmiş"` filter once articles accumulate.
- **Fix:** Reduce the segmented track's visual height to `36px` (`3px` inner padding, `9px` border-radius, `14px` semibold text, keeping a `44px` outer hit area) and add a compact search/filter bar below it when ≥5 texts exist.
- **Severity:** low

### Ambiguous, visually lightweight `+` button in the top bar on Home and Library
- **Where:** 01-oku.png, 01-oku-koyu.png, 04-kitaplik.png
- **Problem:** On `"Bugün"`, `"Yeni metin"` is already right on the page, so the standalone `+` in the top-right appbar has no clear meaning, and its small thin cross (~18 px) looks optically lighter than the adjacent ~22 px settings gear (`⚙️`); in dark mode (`01-oku-koyu.png`), both top-bar icons use a noticeably darker blue than `#0A84FF`. On `Kitaplık` (`04-kitaplik.png`), `⚙️` disappears while `+` gives no hint whether it creates an AI text or imports an EPUB/TXT.
- **Fix:** Match stroke weight (`1.75–2 px`) and `22×22 px` optical sizing across appbar icons (`#0A84FF` in dark mode), remove the redundant `+` from `"Bugün"` (or open a labeled quick-add menu: `"Yeni metin"`, `"Kitap yükle"`, `"Video ekle"`), and use a clear contextual label/sheet on `Kitaplık`.
- **Severity:** low

### Scrolled Home capture remains at the top, with "Videolar" clipped flush against the tab bar
- **Where:** 01-oku.png, 01b-oku-asagi.png
- **Problem:** `01b-oku-asagi.png` ("home scrolled down") renders the exact same un-scrolled viewport as `01-oku.png`, with `"Videolar"` and `"Tümü"` sitting ~4 px above the bottom tab bar divider and all video cards hidden below. If scrolling is trapped inside an inner `overflow-y: auto` container rather than `document.scrollingElement`, document-level scroll fails and Android Chrome cannot auto-collapse its URL bar on downward scroll.
- **Fix:** Let the document root handle vertical scrolling on primary tab views (using `position: sticky` / `position: fixed` for top and bottom bars) so native browser chrome collapsing, pull-to-refresh, and scroll restoration work naturally, and ensure `24–32 px` of breathing room below the last home rail above the tab bar.
- **Severity:** low

END OF BATCH
