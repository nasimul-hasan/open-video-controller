# VSC Upstream Sync Map — Open Video Controller (Crystal Pro) v30.1.10

- **OVC Baseline:** `v30.1.10` (`Open_Video_Controller_(Crystal_Pro)-_Speed__300__Booster__Zoom__Mobile_&_PC_-30.1.10.user.js` / `Huge-30.1.10.zip/content.js`, 5,519 lines, GPL-3.0)
- **Upstream Reference:** [`igrigorik/videospeed`](https://github.com/igrigorik/videospeed) **`v0.11.2`** (MIT License — Copyright (c) 2014 Ilya Grigorik)
- **Sync Status:** **100% synced** on pure speed arbitration, intent classification, echo/loop protection, site heuristics, `<audio>` support, and visibility semantics — with **zero** `window.VSC` globals, **zero** `console.*` logging, and **zero** prototype/Shadow DOM monkey-patching.

---

## 1. Core Engine Module Mapping (`content.js` / Userscript)

| Upstream VSC `v0.11.2` Module | OVC `v30.1.10` Location | Parity Level | Exact Key Symbols & Constants | Notes / OVC Adaptations |
|---|---|---|---|---|
| `src/core/arbiter.js` (TLA+ `SpeedArbiter.tla`) | `content.js` **L97–232** (`SpeedArbiter`) | **Verbatim logic port** | `MODES` (`NO_OPINION`, `HOLDING`, `REARMABLE`, `SUPPRESSED`), `EVENTS`, `RATE_CLASSES`, `EFFECTS`, `DEFAULT_MAX_FIGHT = 4`, `DEFAULT_REARM_BUDGET = 1`, `loadState()`, `makeState()`, `step()` | Pure functional state machine, wrapped in private IIFE (no `window.VSC`). |
| `src/core/intent-classifier.js` | `content.js` **L233–492** (`IntentClassifier`) | **Verbatim logic port** | `VERDICTS` (`USER_INTENT`, `AUTONOMOUS`, `AMBIGUOUS`, `TEMPORARY_OVERRIDE`), `USER_GESTURE_WINDOW_MS = 300`, `CLICK_SEQUENCE_WINDOW_MS = 5000`, `NORMAL_RATE_EPSILON = 0.005`, `SEEK_RESET_WINDOW_MS = 1000`, `MEDIA_INIT_GRACE_MS = 2000`, `TEMPORARY_HOLD_RATE = 2.0`, `TEMPORARY_HOLD_RATE_EPSILON = 0.01`, `QUIET_CONTEXT_MS = 5000`, `LONG_PRESS_CLICK_MS = 400`, `LONG_PRESS_CLICK_GRACE_MS = 150`, `UNRESOLVED_BIND_MAX_AGE_MS = 5000`, `retractHandledKey()` | Plus OVC calls `this._arb.classifier.retractHandledKey(e)` in `handleKeyDown` (**L3373, L3418**) so OVC's own shortcuts never pollute external-intent heuristics. |
| `src/core/speed-arbitration.js` | `content.js` **L493–776** (`SpeedArbitration`) | **Verbatim logic port** | `FIGHT_WINDOW_MS = 3000`, `ECHO_TOLERANCE = 0.011`, `ECHO_TTL_MS = 500`, `ECHO_MAX_PENDING = 8`, `TEMPORARY_RELEASE_FALLBACK_MS = 250`, `noteWrite()`, `consumeEcho()`, `observePropagatedEcho()`, `consumeEchoReaction()`, `stateFor()`, `conflictFor()`, `claimAuthority()`, `noteUserSet()`, `noteTemporaryOverrideEnd()`, `completeTemporaryOverride()`, `onExternalRate()`, `lifecycleTarget()`, `release()`, `armFightTimer()` | Wired to OVC controller hooks (`getDesiredSpeed`, `isRateLockOn`, `adoptExternalSpeed`, `writeRateRaw`). Uses `{ suppressPropagation: true }` during Glide Speed Slider live writes (**L3606**) so host players see 0 intermediate `ratechange` events while sliding, then dispatches one clean propagated write on `pointerup` (**L3531–3535**). |
| `src/content/inject.js` (capture-phase rate/input listeners) | `content.js` **L1165–1284** (`attachEarlyHooks`), **L1742–1800** (`_handleCaptureRateChange`, `_endNativeTempHold`), **L3145–3369** (`attachEventListeners`) | **Behavioral parity** | Capture-phase `ratechange`, `pointerdown`/`pointerup`/`pointercancel`/`click`, `keydown`/`keyup`, `seeking`, `loadedmetadata` | Runs at `@run-at document-start`; stops reactive echo loops via `consumeEchoReaction()` (**L1761–1765**) and suppresses mid-slide echoes cleanly. |

---

## 2. Site Handlers, Media Discovery & UX Parity Mapping

| Upstream VSC `v0.11.2` Module | OVC `v30.1.10` Location | What Was Adopted |
|---|---|---|
| `src/site-handlers/youtube-handler.js` | `content.js` **L68–70** (`SITES`), **L1140** (`_shouldIgnoreMedia`), **L1683–1687** (`_isYouTubeHost`), **L3677–3681** (`getPreferredContainer`) | Ignores `.video-thumbnail` and `.ytp-ad-player-overlay`; supports `/embed/` `#player-controls`; preserves YouTube native 2× press-and-hold (`TEMPORARY_OVERRIDE`) and native Arrow/Space keys. |
| `src/site-handlers/netflix-handler.js` + `scripts/netflix.js` | `content.js` **L1142** (`_shouldIgnoreMedia`), **L1897–1907** (`seekToTime`) | Ignores `.preview-video` and `.billboard-row`; seeks via Netflix internal `videoPlayer.seek(ms)` API when accessible without injecting external page scripts. |
| `src/site-handlers/amazon-handler.js` | `content.js` **L1143–1146** (`_shouldIgnoreMedia`), **L3686–3689** (`getPreferredContainer`) | Ignores tiny `<200×100` non-`vjs-tech` Prime preview videos; mounts cleanly inside `.dv-player-container` / `.webPlayerContainer` / `[data-testid="video-player"]`. |
| `src/site-handlers/facebook-handler.js` | `content.js` **L1141** (`_shouldIgnoreMedia`) + Reels Physics Engine (**L1561–1662**, **L3782–3819**) | Ignores `data-video-width="0"` placeholder videos; OVC's dedicated Reels glide tracker handles Facebook Reels / YouTube Shorts / Instagram / X smoothly. |
| `src/site-handlers/dailymotion-handler.js` | `content.js` **L3682–3685** (`getPreferredContainer`) | Mounts inside `.player` container on Dailymotion. |
| `src/site-handlers/frame-handler.js` | `content.js` **L3700–3730** (`getPreferredContainer`) | Promotes collapsed `<40px` video wrappers (including `frame.io`) to the nearest `overflow: hidden|clip` ancestor (`>= 150×120`). |
| `src/observers/media-observer.js` & `mutation-observer.js` | `content.js` **L1333–1415** (`_observeShadowRoot`, `_scanShadowRoot`, `_scanAccessibleIframes`, `_scanSubtreeShadows`), **L4702–4851** (`ensureVideoObservers`, `setupObservers`, `handleIntersection`, `handleMutation`) | Full HTML5 `<audio>` support (visible `<audio controls>` + hidden 0×0 playing audio dock), open Shadow DOM scanning, accessible same-origin iframe scanning, plus background-tab `_pendingVisEval` wakeup (**L1445–1525**). |
| `src/core/action-handler.js` | `content.js` **L1801–1806** (`_stepSpeed`), **L1868–1891** (`toggleCrossSpeed`), **L1911–1950** (`setTimeMarker`, `jumpToMarker`), **L3370–3419** (`handleKeyDown`), **L3547–3558** (`wheel` listener) | `0.10x` step with `1.00x` snap-crossing; `R` / `G` cross-toggle; `;` / `'` time markers with jump-back; `H` / `V` hide/show toggle; mouse wheel `±0.05x` (`Shift+Wheel` `±0.10x`). |
| `src/core/controller-visibility.js` | `content.js` **L1952–1998** (`_isPillHidden`, `_syncPillVisibility`, `togglePillVisibility`, `flashPillBriefly`) | Clean `Start Hidden` + manual hide/show override (`auto` / `show` / `hide`) + temporary pill flash on keyboard shortcuts. |
| `src/core/settings.js` & `storage-manager.js` | `extension/addon-tail.js` (**L1–855**), `extension/popup.html`, `extension/popup.js` | Per-site rules (domain / substring / `/regex/`, default excludes `imgur.com`, `teams.microsoft.com`, `meet.google.com`), Remember Speed + Per-Site vs Global speed scope (`mvc_site_speeds`, LRU capped at 200 hosts), Exclusive Shortcuts mode, Custom Modifier Chords, Global Power toggle, JSON Export/Import backup. |

---

## 3. Intentionally NOT Ported from VSC (and Why)

1. **No `window.VSC` globals or `console.*` calls:** OVC keeps strict zero-footprint privacy and passes AMO static audits with zero console spam or global leakage.
2. **No `HTMLMediaElement.prototype` or `Element.prototype.attachShadow` monkey-patching:** Preserves OVC's zero-monkey-patch invariant so strict CSP / Trusted Types sites and DRM players never break.
3. **No VSC Shadow-DOM badge UI:** OVC uses its own **Crystal Dewdrop Pro 120Hz Light-DOM `(0,3,1)` Liquid Glass Bento UI**, GPU-isolated Glide Speed Slider (`0.10x–16.00x`), Physics Reels/Shorts Engine, 300% DRC Audio Booster, Voice Clarity, 0ms Ear-Safety Volume Guard, Zoom/Rotate/Mirror/Color Grades, A–B Loop, Screen-Off Sleep Timer, and 9 Add-on Themes (`addon-themes.js`).

---

## 4. Upstream Sync Workflow (When VSC Releases `v0.11.3+`)

1. Diff upstream `src/core/arbiter.js`, `src/core/intent-classifier.js`, and `src/core/speed-arbitration.js` against the `v0.11.2` baseline.
2. Port state-machine or classifier changes strictly inside **L97–776** of `content.js` (keep zero `console.*` and zero `window.VSC`).
3. Check upstream `src/site-handlers/` for newly added player selectors or ad/preview filters → reflect in `_shouldIgnoreMedia()` (**L1136–1149**) or `getPreferredContainer()` (**L3670–3732**).
4. Keep `userscript` === `extension/content.js` byte-for-byte identical, bump version cleanly, and run the full verification suite (`verify_v30_1_X.py` + `test_ovc.py` + `touch_glide` across Chromium & Firefox).
