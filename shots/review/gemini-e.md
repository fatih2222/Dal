### Bottom tab bar overlaps closing Settings sheet and backdrop scrim vanishes early
- **Where:** [video/v5-ayarlar-tema.webm](file:///C:/Users/Fatih/Desktop/Dal/shots/review/video/v5-ayarlar-tema.webm), t=0.8s, t=7.5s–7.8s
- **Problem:** Opening `Ayarlar` hides the bottom tab bar abruptly on the first animation frame (`t=0.8s`). On close (`t=7.5s–7.8s`), synchronization breaks twice: at `t=7.6s` the dimmed backdrop scrim snaps completely off (`0 ms`) while the sheet still covers the bottom ~200 px of the screen, and at `t=7.8s` the bottom tab bar reappears *on top of* the still-descending sheet so the 5 tab icons draw directly over the `"Ayarlar"` header while the word `"Ayarlar"` protrudes underneath the icons where tab labels belong.
- **Fix:** Never toggle bottom tab bar visibility when opening a modal sheet. Keep the tab bar stationary in the base layer, place the backdrop scrim (`z-index: 90`) and Settings sheet (`z-index: 100`) above it, and fade the scrim opacity smoothly (`opacity 260ms cubic-bezier(0.32, 0.72, 0, 1)`) in lockstep with the sheet's `translateY(0 → 100%)` transform.
- **Severity:** high

### Scrolled Settings content bleeds half-sliced underneath sticky header
- **Where:** [video/v5-ayarlar-tema.webm](file:///C:/Users/Fatih/Desktop/Dal/shots/review/video/v5-ayarlar-tema.webm), t=1.9s–7.5s; [v5-ayarlar-tema-kareler.png](file:///C:/Users/Fatih/Desktop/Dal/shots/review/v5-ayarlar-tema-kareler.png)
- **Problem:** Once the Settings sheet scrolls down to `GÖRÜNÜM` at `t=1.9s`, the sticky `"Ayarlar"` header bar shares the exact background color of the sheet (`#F2F2F7` / `#000000` / sepia) with no bottom hairline divider or clean scroll-edge mask. A 14 px strip of the `Günlük hedef` segmented control with horizontally sliced words (`"kelime  kelime  kelime  metin"`) stays stuck directly below `"Ayarlar"` across every theme from `t=1.9s` to `t=7.5s`.
- **Fix:** Make the sheet header a non-scrolling flex header above the scroll container (instead of sticky inside a padded scroll box) with `border-bottom: 0.5px solid var(--line)` once `scrollTop > 4`, `padding: 10px 16px 12px`, and `overflow: hidden` on the scroll viewport below it so partially scrolled cards clip cleanly against a crisp hairline.
- **Severity:** high

### Duplicate "Video" title collision and top-bar border flash on back navigation
- **Where:** [video/v6-video-ac-kelime.webm](file:///C:/Users/Fatih/Desktop/Dal/shots/review/video/v6-video-ac-kelime.webm), t=8.6s–8.8s
- **Problem:** Tapping `‹ Geri` from `How Smart Are Octopuses?` back to the `Video` tab immediately swaps the compact centered top-bar title to `"Video"` (with a visible full-width bottom border) while simultaneously fading in the expanded large `"Video"` title right below it on the left. For ~200 ms (`t=8.6s–8.7s`), two `"Video"` titles render on screen at once before the centered title and top hairline abruptly disappear at `t=8.8s`.
- **Fix:** When transitioning to a root screen at `scrollTop === 0`, hide the compact centered app-bar title and bottom divider immediately (only revealing them when `scrollTop > 36`), and animate push/pop screens horizontally (`translateX(0 → 100%)` over `280ms cubic-bezier(0.32, 0.72, 0, 1)`) so the outgoing header slides off with its own screen.
- **Severity:** high

### Transcript word tap and scroll produce zero visual response on Video player screen
- **Where:** [video/v6-video-ac-kelime.webm](file:///C:/Users/Fatih/Desktop/Dal/shots/review/video/v6-video-ac-kelime.webm), t=0.9s–8.5s; [v6-video-ac-kelime-kareler.png](file:///C:/Users/Fatih/Desktop/Dal/shots/review/v6-video-ac-kelime-kareler.png)
- **Problem:** Even though the offline player message explicitly promises `"transkripti yine de okuyabilirsin"`, during the entire 7.6-second interaction window (`t=0.9s–8.5s`) where a transcript word is tapped, the card is closed, and the transcript is scrolled, not a single pixel changes: no word press highlight appears, no word card/sheet opens, no offline/API-key feedback toast is shown, and the transcript never scrolls despite `"Let's take a closer look at how this"` being clipped mid-sentence at the bottom.
- **Fix:** Give every tapped word an immediate `<50ms` highlight (`background: var(--accent-soft); border-radius: 4px`), always open the word card (showing cached/local lexical level or an explicit inline offline/key message inside the card rather than failing silently), and verify the transcript container is independently scrollable (`overflow-y: auto; -webkit-overflow-scrolling: touch`) even when the YouTube player fails to initialize.
- **Severity:** high

### Bottom-tab switches flash near-white and shift vertically like page reloads
- **Where:** [video/v4-sekme-gecisi.webm](file:///C:/Users/Fatih/Desktop/Dal/shots/review/video/v4-sekme-gecisi.webm), t=0.7s, t=2.1s, t=3.5s, t=4.9s, t=6.3s, t=7.7s, t=9.0s; [video/v6-video-ac-kelime.webm](file:///C:/Users/Fatih/Desktop/Dal/shots/review/video/v6-video-ac-kelime.webm), t=0.7s
- **Problem:** Every bottom-tab switch fades the entire incoming view up from near-zero opacity (`opacity ≈ 0.15–0.35`) with a ~4–6 px upward shift over ~150 ms. At `t=9.0s` (Defter → Oku) and `t=0.7s` (Oku → Kitaplık), the screen flashes almost blank white before cards and headings snap back at `t=9.1s`/`0.8s`. The exact same white-fade transition is also used when pushing a child screen (`v6-video-ac-kelime.webm, t=0.7s`), erasing any spatial distinction between switching peer tabs and drilling into a detail view.
- **Fix:** Per Apple HIG, make peer bottom-tab switches instantaneous (`0ms`, no opacity wash-out, no vertical translate, keeping `#F2F2F7` completely steady), and reserve motion exclusively for hierarchical push/pop (`translateX(30% → 0)` / `translateX(100% → 0)`, `280ms cubic-bezier(0.32, 0.72, 0, 1)`) and bottom sheets.
- **Severity:** high

### Top app bar actions (`+` and `⚙`) vanish and jump slots across bottom tabs
- **Where:** [video/v4-sekme-gecisi.webm](file:///C:/Users/Fatih/Desktop/Dal/shots/review/video/v4-sekme-gecisi.webm), t=0.0s, t=0.8s, t=2.2s, t=3.6s, t=5.0s; [v4-sekme-gecisi-kareler.png](file:///C:/Users/Fatih/Desktop/Dal/shots/review/v4-sekme-gecisi-kareler.png)
- **Problem:** On `Oku` (`t=0.0s`), `+` sits left of `⚙` (`x ≈ 342px` and `x ≈ 384px`). Switching to `Kitaplık` (`t=0.8s`) or `Video` (`t=2.2s`) removes `⚙` and jumps `+` 42 px rightward into the exact corner slot `⚙` occupied. Switching to `Defter` (`t=3.6s`) or `Tekrar` (`t=5.0s`) removes both buttons, leaving an empty 48 px top band and forcing users to return to `Oku` just to reach Settings.
- **Fix:** Anchor `⚙` (`44×44 px`) permanently in the top-right corner across all 5 root tabs so Settings is always reachable and muscle memory holds; place `+` consistently in the second slot (`44 px` left of `⚙`) on `Oku`, `Kitaplık`, and `Video`.
- **Severity:** medium

### Harsh 1-frame full-screen flash on theme switches
- **Where:** [video/v5-ayarlar-tema.webm](file:///C:/Users/Fatih/Desktop/Dal/shots/review/video/v5-ayarlar-tema.webm), t=2.8s, t=4.4s, t=6.0s
- **Problem:** Tapping `Koyu` (`t=2.8s`), `Sepya` (`t=4.4s`), and `Açık` (`t=6.0s`) flips 100% of screen pixels between `#FFFFFF`/`#F2F2F7` and `#000000` in a single frame (`0ms`), producing a jarring strobe flash with no color crossfade or chip selection transition.
- **Fix:** When the user taps a theme chip, use `document.startViewTransition` (falling back to a temporary root class applying `transition: background-color 180ms ease, color 180ms ease, border-color 180ms ease` cleared after `200ms`) so surfaces and controls crossfade smoothly.
- **Severity:** medium

### Dark mode Settings sheet merges into pure black backdrop with nearly invisible grabber
- **Where:** [video/v5-ayarlar-tema.webm](file:///C:/Users/Fatih/Desktop/Dal/shots/review/video/v5-ayarlar-tema.webm), t=2.8s–4.3s; [v5-ayarlar-tema-kareler.png](file:///C:/Users/Fatih/Desktop/Dal/shots/review/v5-ayarlar-tema-kareler.png)
- **Problem:** In `Koyu` theme, both the dimmed background screen and the `Ayarlar` sheet surface render as pure `#000000` with no top border: the sheet's 28 px top rounded corners disappear completely into the black backdrop, the drag handle pill above `"Ayarlar"` drops to near-zero contrast, and the background `"21 ARALIK PAZARTESİ"` label and dark-blue `+ ⚙` icons look like stray elements floating inside the modal header.
- **Fix:** Follow iOS dark-mode sheet elevation: set the modal sheet background to `#1C1C1E` and grouped inner cards to `#2C2C2E` (or `#141416` sheet / `#1C1C1E` cards), add `box-shadow: 0 -1px 0 rgba(255,255,255,0.12)` along the top sheet edge, and set the grabber handle fill to `rgba(255,255,255,0.32)` (`36×5 px`).
- **Severity:** medium

### Missing tactile press feedback across tabs, chips, buttons, and cards
- **Where:** [video/v4-sekme-gecisi.webm](file:///C:/Users/Fatih/Desktop/Dal/shots/review/video/v4-sekme-gecisi.webm), t=0.6s, t=2.0s, t=3.4s, t=4.8s; [video/v5-ayarlar-tema.webm](file:///C:/Users/Fatih/Desktop/Dal/shots/review/video/v5-ayarlar-tema.webm), t=0.7s, t=2.8s, t=4.4s, t=7.5s; [video/v6-video-ac-kelime.webm](file:///C:/Users/Fatih/Desktop/Dal/shots/review/video/v6-video-ac-kelime.webm), t=0.6s, t=8.5s
- **Problem:** Interactive elements—including the 5 bottom tabs, top-bar `⚙` and `‹ Geri` buttons, Settings `×` button, theme pills (`Koyu`, `Sepya`, `Açık`), and the Video card—show no visible `:active` touch-down state before triggering, making taps feel stiff and unresponsive.
- **Fix:** Add universal `:active` feedback (`transform: scale(0.96); opacity: 0.72; transition: transform 80ms ease-out, opacity 80ms ease-out` on buttons, chips, and tab icons; subtle `background-color` darken or `scale(0.985)` on tappable cards).
- **Severity:** medium

### Settings toggles float dead-center on a second row and "Tekrarda boşluk doldurma" is miscategorized
- **Where:** [video/v5-ayarlar-tema.webm](file:///C:/Users/Fatih/Desktop/Dal/shots/review/video/v5-ayarlar-tema.webm), t=2.0s–7.4s; [v5-ayarlar-tema-kareler.png](file:///C:/Users/Fatih/Desktop/Dal/shots/review/v5-ayarlar-tema-kareler.png)
- **Problem:** `Titreşim` and `Tekrarda boşluk doldurma` place the setting label left-aligned on line 1, then place redundant `"Açık"` text + the iOS toggle switch *horizontally centered* in the middle of the card on line 2—breaking the left/right alignment grid and wasting ~40 px vertically per toggle. In addition, `"Tekrarda boşluk doldurma"` (a spaced-repetition quiz rule) sits inside `GÖRÜNÜM` (whose subtitle explicitly says `"Yazı boyu, satır aralığı ve renk teması"`).
- **Fix:** Render each toggle as a standard single-line `48 px` row (`display: flex; align-items: center; justify-content: space-between`: label on the left, switch flush right, removing the redundant `"Açık"` text), and move `"Tekrarda boşluk doldurma"` up into `TEKRAR VE GÜNLÜK HEDEF`.
- **Severity:** medium

### Bottom tab bar stays pinned on pushed Video player view, cramping and clipping transcript
- **Where:** [video/v6-video-ac-kelime.webm](file:///C:/Users/Fatih/Desktop/Dal/shots/review/video/v6-video-ac-kelime.webm), t=0.8s–8.5s; [v6-video-ac-kelime-kareler.png](file:///C:/Users/Fatih/Desktop/Dal/shots/review/v6-video-ac-kelime-kareler.png)
- **Problem:** On the pushed `How Smart Are Octopuses?` screen (which already has `‹ Geri` at top-left), keeping the ~65 px bottom tab bar pinned alongside the top bar (~52 px), 16:9 player (~195 px), and toolbar (~52 px) consumes ~40% of the 915 px viewport in chrome and slices the bottom sentence (`"Let's take a closer look at how this"`) cleanly in half against the tab bar border.
- **Fix:** Hide the bottom tab bar on pushed reader/player detail views (`videoplay`), freeing ~65 px for reading, and add `padding-bottom: calc(24px + env(safe-area-inset-bottom))` to the transcript list.
- **Severity:** medium

### Video error state leaves playback controls active blue, leaks dark corner artifacts, and has low button contrast
- **Where:** [video/v6-video-ac-kelime.webm](file:///C:/Users/Fatih/Desktop/Dal/shots/review/video/v6-video-ac-kelime.webm), t=0.8s–8.5s; [v6-video-ac-kelime-kareler.png](file:///C:/Users/Fatih/Desktop/Dal/shots/review/v6-video-ac-kelime-kareler.png)
- **Problem:** When the player fails (`"Video yüklenemedi..."`), three visual defects appear together: (1) playback-dependent controls (`1x Hız`, `↺ Tekrar`, `=| Dur`) and row `▶` icons remain bright active `#007AFF` blue even though playback is impossible; (2) dark curved corner crescents bleed out from behind the bottom-left and bottom-right rounded corners of the gray error box (`y ≈ 250px`); and (3) the secondary `[ YouTube'da aç ]` pill fill barely contrasts against the `#F2F2F7` card background.
- **Fix:** Dim playback-only toolbar buttons (`opacity: 0.35; pointer-events: none`) when the player is in an error state while keeping `TR Türkçe` and `••• Diğer` active; set `overflow: hidden; border-radius: 16px` with a matching background on the outer player frame so dark corners cannot bleed; give `YouTube'da aç` a `#FFFFFF` surface fill with `1px solid var(--line)`.
- **Severity:** medium

### `Defterim` header stack consumes >50% of screen height with cramped controls, sub-44 px chips, and double row lines
- **Where:** [video/v4-sekme-gecisi.webm](file:///C:/Users/Fatih/Desktop/Dal/shots/review/video/v4-sekme-gecisi.webm), t=3.6s–4.8s; [v4-sekme-gecisi-kareler.png](file:///C:/Users/Fatih/Desktop/Dal/shots/review/v4-sekme-gecisi-kareler.png)
- **Problem:** Five stacked header layers push the first saved word (`predator`) below `y ≈ 460px` (over half the screen). Inside that stack, the blue `Tekrar et (1 kelime)` button sits only ~6 px above the gray search bar (nearly colliding), the 6 wrapped chips (`Tümü 13` … `Sıra: son eklenen`) are ~32–34 px tall (under the 44 px tap target minimum), `"Sıra: son eklenen"` looks identical to a status filter chip with no sort icon, and every word row draws *both* a full-width gray progress track and a full-width list divider directly beneath it—creating noisy double horizontal rules across the whole list.
- **Fix:** Put the sort trigger (`↕ Son eklenen ▾`) right-aligned beside a single horizontally scrolling filter strip with `min-height: 40px` + `44 px` touch hit area, increase the gap below `Tekrar et` to `14 px`, and shrink each word's mastery bar to a compact `48×4 px` track right-aligned under `"Tanıdık"` instead of spanning 100% row width above the separator.
- **Severity:** medium

### Duplicate "Puan 43" fields in `OKUMA` and `Yazı` stepper disguised as a segmented control
- **Where:** [video/v5-ayarlar-tema.webm](file:///C:/Users/Fatih/Desktop/Dal/shots/review/video/v5-ayarlar-tema.webm), t=1.1s–2.5s; [v5-ayarlar-tema-kareler.png](file:///C:/Users/Fatih/Desktop/Dal/shots/review/v5-ayarlar-tema-kareler.png)
- **Problem:** In `OKUMA` (`t=1.2s`), `"Puan [ 43 ]"` appears twice within 90 px: first with a `Güncelle` button under `"Okur seviyen yanlış görünüyorsa düzelt"`, and again inline right after chip `C1` under `"Yeni metinlerin seviyesi"`. In `GÖRÜNÜM` (`t=2.0s`), the font-size stepper `Yazı: [ A−   %100   A+ ]` uses the exact same gray track styling as `Satır aralığı: [ Dar | Normal | Geniş ]` right below it, making `%100` look like an unselected middle segment with no button boundaries around `A−` and `A+`.
- **Fix:** Merge the duplicate score fields: display `"Okur seviyen: 43"` once with an inline `"Düzelt"` action, and keep `"Yeni metinlerin seviyesi"` purely as level chips (`Otomatik (43)`, `B1`, `B1+`, `B2`, `B2+`, `C1`). In `Yazı`, style `A−` and `A+` as distinct raised white pill/segment buttons flanking the non-interactive `%100` readout (or add `1px` vertical dividers) so it reads clearly as a stepper.
- **Severity:** medium

### `Video` tab permanently expands the full "Yeni video" form and uses mismatched card chrome vs `Kitaplık`
- **Where:** [video/v4-sekme-gecisi.webm](file:///C:/Users/Fatih/Desktop/Dal/shots/review/video/v4-sekme-gecisi.webm), t=0.8s, t=2.2s; [v4-sekme-gecisi-kareler.png](file:///C:/Users/Fatih/Desktop/Dal/shots/review/v4-sekme-gecisi-kareler.png)
- **Problem:** Even when saved videos already exist and `+` is present in the top app bar, the entire multi-step `"Yeni video"` form stays permanently expanded inline below a single half-width video card (`t=2.2s`), crowding 60% of the tab. Furthermore, adjacent shelf cards use conflicting top-right controls: `Video` cards use a heavy, high-contrast ~36 px solid dark-gray `•••` circle that overpowers the pale thumbnail placeholder, whereas `Kitaplık` cards (`t=0.8s`) put a bare ~16 px destructive `🗑` icon directly on the card face.
- **Fix:** When ≥1 video exists, collapse `"Yeni video"` into a bottom sheet (or expandable card) opened from `+` / `"Yeni video ekle"`, leaving `Video` as a clean library shelf like `Kitaplık`; unify top-right card actions on a subtle `32×32 px` translucent `•••` button (`44×44 px` touch target, `background: rgba(0,0,0,0.06)`) instead of bare delete icons or dark solid circles.
- **Severity:** medium

### Selected `Tekrar` tab icon stays thin-outlined and static `Defter 13` badge clutters tab bar
- **Where:** [v4-sekme-gecisi-kareler.png](file:///C:/Users/Fatih/Desktop/Dal/shots/review/v4-sekme-gecisi-kareler.png); [video/v4-sekme-gecisi.webm](file:///C:/Users/Fatih/Desktop/Dal/shots/review/video/v4-sekme-gecisi.webm), t=0.0s–6.2s
- **Problem:** Four bottom tabs (`Oku`, `Kitaplık`, `Video`, `Defter`) switch from outline icons to solid filled blue icons when active, but `Tekrar` (`t=5.0s`) remains a thin 1.5 px stroke icon that merely turns blue, looking visually unselected next to its peers. At the same time, `Defter` permanently wears a gray `13` pill badge (total saved words, not actionable) right beside `Tekrar`'s red `1` due badge, overlapping the filled blue notebook icon without a clean surface cutout border.
- **Fix:** Give `Tekrar` a filled active icon state (e.g., solid blue circle with white clockwise arrow, or 2.4 px bold stroke + filled center) to match the visual weight of the other 4 tabs, add a `2px solid var(--paper)` cutout ring on tab badges, and drop the non-actionable total word count badge (`13`) from the `Defter` tab icon.
- **Severity:** low

### Sub-44 px `"İlerleme ›"` link, inconsistent help-disclosure placement, and tight Video toolbar padding
- **Where:** [v4-sekme-gecisi-kareler.png](file:///C:/Users/Fatih/Desktop/Dal/shots/review/v4-sekme-gecisi-kareler.png); [v6-video-ac-kelime-kareler.png](file:///C:/Users/Fatih/Desktop/Dal/shots/review/v6-video-ac-kelime-kareler.png)
- **Problem:** On `Tekrar` (`v4, 5s`), `"İlerleme ›"` floats as naked ~20 px-tall inline text between the segmented control and the white review card (well under 44 px height), while `"▸ Tekrar nasıl planlanır?"` is tucked inside the white card 8 px below `"Tekrara başla"`—whereas `"▸ Kelimeler nasıl ilerler?"` on `Defterim` (`v4, 4s`) sits *above* the primary button outside any card. On `videoplay` (`v6, 1s`), the 5-item toolbar (`1x Hız` … `••• Diğer`) sits ~4 px below the video box with cramped ~10 px sublabels.
- **Fix:** Make `"İlerleme"` either a top-right app-bar button on `Tekrar` or a `44 px`-tall white card/pill row (`"İlerleme ve istatistikler ›"`), place `"▸ ... nasıl ...?"` disclosures consistently outside/below action cards with `min-height: 44px`, and give the video toolbar `8px 12px` vertical/horizontal padding (`min-height: 50px`, `11px` labels).
- **Severity:** low

### Inconsistent and awkward Turkish UI copy across review CTAs, Video toolbar, and headings
- **Where:** [v4-sekme-gecisi-kareler.png](file:///C:/Users/Fatih/Desktop/Dal/shots/review/v4-sekme-gecisi-kareler.png); [v6-video-ac-kelime-kareler.png](file:///C:/Users/Fatih/Desktop/Dal/shots/review/v6-video-ac-kelime-kareler.png)
- **Problem:** Several Turkish labels are inconsistent or awkward: (1) `"4 / 5 kelime tekrar"` on `Bugün` (`v4, 0s`) reads as a clipped telegraphic fragment, and the identical 1-word review CTA uses three different strings across tabs (`"1 kelimeyi tekrar et"` on `Oku`, `"Tekrar et (1 kelime)"` on `Defter`, `"Tekrara başla"` on `Tekrar`); (2) in the Video toolbar (`v6, 1s`), `"Dur"` sounds like an immediate "Stop!" command instead of a pause-per-line mode, and `"Tekrar"` collides with the `"Tekrar"` bottom tab directly below it; (3) `"Türkçe ya da İngilizce yazabilirsin. Metin Wikipedia'dan alınıp seviyene göre yazılır."` (`v4, 0s`) repeats *yaz-* twice in 12 words, followed by informal `"FİKİR LAZIMSA"`; (4) `"Defter"` tab opens `"Defterim"` while `"Kitaplık"`/`"Video"` stay non-possessive, and `Kitaplık` cards show lowercase `"bitti"` vs capitalized `"Devam ediyor"` on `Video`.
- **Fix:** Replace `"4 / 5 kelime tekrar"` with `"Bugün: 4 / 5 kelime"`, unify the review button copy on `"1 kelimeyi tekrar et"` (or `"Tekrara başla · 1 kelime"`), rename video toolbar `"Dur"` → `"Satırda dur"` and `"Tekrar"` → `"Tekrarla"`, tighten the `Yeni metin` helper to `"Konuyu Türkçe ya da İngilizce yaz; Wikipedia'dan seviyene uygun metin hazırlansın."` with section label `"ÖRNEK KONULAR"`, align `"Defter"` header with its tab label, and capitalize `"Bitti"`.
- **Severity:** low

END OF BATCH
