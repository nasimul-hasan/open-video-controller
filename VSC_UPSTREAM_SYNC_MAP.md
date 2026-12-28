# VSC Upstream Sync Map — Open Video Controller (Crystal Pro) v30.2.7

- **OVC Baseline:** `v30.2.7` (`userscript/open-video-controller.user.js` / `extension/content.js`, **6,539 lines**, GPL-3.0)
- **Upstream Reference:** [`igrigorik/videospeed`](https://github.com/igrigorik/videospeed) **`v0.12.0`** (MIT License — Copyright (c) 2014 Ilya Grigorik; full MIT notice included in `LICENSE` and `content.js` L95–107)
- **Sync Status:** **100% synced** with `v0.12.0` on pure speed arbitration (`silentWrite` + `onUserSeek`), intent classification, echo/loop protection, site heuristics, `<audio>` support, and visibility semantics — verified by a **10,000-step randomized differential test (0 unexpected divergences)** with **zero** `window.VSC` globals, **zero** `console.*` logging, and **zero** prototype/Shadow DOM/`history.pushState` monkey-patching.

---

## 1. Core Engine Module Mapping (`content.js` / Userscript)

| Upstream VSC `v0.12.0` Module | OVC `v30.2.7` Location | Parity Level | Exact Key Symbols & Constants | Notes / OVC Adaptations |
|---|---|---|---|---|
| `src/core/arbiter.js` (TLA+ `SpeedArbiter.tla`) | `content.js` **L109–248** (`SpeedArbiter`) | **Verbatim logic port + hardening** | `MODES` (`NO_OPINION`, `HOLDING`, `REARMABLE`, `SUPPRESSED`), `EVENTS`, `RATE_CLASSES`, `EFFECTS`, `DEFAULT_MAX_FIGHT = 4`, `DEFAULT_REARM_BUDGET = 1`, `silentWrite()`, `loadState()`, `makeState()`, `step()` | Ported `v0.12.0` `silentWrite` (fight #2+ sets `silent: true` to prevent async site veto loops). OVC hardening: `isValidSpeed` guards `NaN`/`Infinity`, and `INIT_NOISE` preserves `temporaryOverride`. Wrapped in private IIFE (no `window.VSC`). |
| `src/core/intent-classifier.js` | `content.js` **L250–577** (`IntentClassifier`) | **Verbatim logic port + hardening** | `VERDICTS` (`USER_INTENT`, `AUTONOMOUS`, `AMBIGUOUS`, `TEMPORARY_OVERRIDE`), `USER_GESTURE_WINDOW_MS = 300`, `CLICK_SEQUENCE_WINDOW_MS = 5000`, `NORMAL_RATE_EPSILON = 0.005`, `SEEK_RESET_WINDOW_MS = 1000`, `MEDIA_INIT_GRACE_MS = 2000`, `TEMPORARY_HOLD_RATE = 2.0`, `TEMPORARY_HOLD_RATE_EPSILON = 0.01`, `QUIET_CONTEXT_MS = 5000`, `LONG_PRESS_CLICK_MS = 400`, `LONG_PRESS_CLICK_GRACE_MS = 150`, `UNRESOLVED_BIND_MAX_AGE_MS = 5000`, `retractHandledKey()`, `hasActiveMousePointer()`, `releaseStuckMousePointers()` | OVC calls `retractHandledKey(e)` in `handleKeyDown` (**L4227, L4240, L4244, L4288**) restoring previous `lastInputAt`/`lastGestureAt`; guards own UI in `touchstart`/`pointermove`; tolerates `-25ms` Firefox RFP clock jitter; auto-prunes stale pointers >60s & stuck mouse pointers (`buttons === 0`). |
| `src/core/speed-arbitration.js` | `content.js` **L579–882** (`SpeedArbitration`) | **Verbatim logic port + hardening** | `FIGHT_WINDOW_MS = 3000`, `ECHO_TOLERANCE = 0.011`, `ECHO_TTL_MS = 500`, `ECHO_MAX_PENDING = 8`, `TEMPORARY_RELEASE_FALLBACK_MS = 250`, `onUserSeek()`, `isSurrendered()`, `noteWrite()`, `consumeEcho()`, `clearEchoTransaction()`, `observePropagatedEcho()`, `consumeEchoReaction()`, `stateFor()`, `conflictFor()`, `claimAuthority()`, `noteUserSet()`, `noteTemporaryOverrideEnd()`, `completeTemporaryOverride()`, `onExternalRate()`, `lifecycleTarget()`, `release()`, `armFightTimer()` | Ported `v0.12.0` `onUserSeek` (prevents false surrender during rapid seeking) & `silentWrite` (`suppressEchoPropagation`). Hardened `echoTransactions` as `WeakMap`, added `isSurrendered()` (covers `REARMABLE` + `SUPPRESSED`), `strongUserIntent` beats 250ms `releasePending`, uniform `[0.1, 16]` bounds. Glide Slider uses `{ suppressPropagation: true }` (**L4475**) during slides, then dispatches one clean propagated write on `pointerup`. |
| `src/content/inject.js` (capture-phase rate/input listeners) | `content.js` **L1304–1454** (`attachEarlyHooks`), **L1950–2015** (`_handleCaptureRateChange`, `_endNativeTempHold`), **L3991–4222** (`attachEventListeners`) | **Behavioral parity** | Capture-phase `ratechange`, `pointerdown`/`pointerup`/`pointercancel`/`click`, `keydown`/`keyup`, `seeking`/`seeked`, `loadedmetadata` | Runs at `@run-at document-start`; Shadow DOM root-node guard prevents double-handling; stops reactive echo loops via `consumeEchoReaction()` (**L1976**); notifies `onUserSeek` on `seeking` & `seekToTime()`. |

---

## 2. Site Handlers, Media Discovery & UX Parity Mapping

| Upstream VSC `v0.12.0` Module | OVC `v30.2.7` Location | What Was Adopted |
|---|---|---|
| `src/site-handlers/youtube-handler.js` | `content.js` **L73–76** (`SITES`), **L916** (`isYTHold` excludes `music.youtube.com`), **L1279** (`_shouldIgnoreMedia`), **L1892–1894** (`_isYouTubeHost`), **L4547–4551** (`getPreferredContainer`) | Exact domain matching (`_hostMatches`); ignores `.video-thumbnail` and `.ytp-ad-player-overlay`; supports `/embed/` `#player-controls`; preserves YouTube native 2× press-and-hold (`TEMPORARY_OVERRIDE`, excluded on `music.youtube.com`) and native Arrow/Space keys. |
| `src/site-handlers/netflix-handler.js` + `scripts/netflix.js` | `content.js` **L1281** (`_shouldIgnoreMedia`), **L2108–2126** (`seekToTime`) | Ignores `.preview-video` and `.billboard-row`; seeks via Netflix internal `videoPlayer.seek(ms)` API when accessible without injecting external page scripts. |
| `src/site-handlers/amazon-handler.js` | `content.js` **L1282–1285** (`_shouldIgnoreMedia`), **L4556–4559** (`getPreferredContainer`) | Ignores tiny `<200×100` non-`vjs-tech` Prime preview videos; mounts cleanly inside `.dv-player-container` / `.webPlayerContainer` / `[data-testid="video-player"]`. |
| `src/site-handlers/facebook-handler.js` | `content.js` **L1280** (`_shouldIgnoreMedia`) + Reels Physics Engine (**L1803–1870**) | Ignores `data-video-width="0"` placeholder videos; OVC's dedicated Reels glide tracker handles Facebook Reels / YouTube Shorts / Instagram / X smoothly. |
| `src/site-handlers/dailymotion-handler.js` | `content.js` **L4552–4555** (`getPreferredContainer`) | Mounts inside `.player` container on Dailymotion. |
| `src/site-handlers/frame-handler.js` | `content.js` **L4570–4600** (`getPreferredContainer`) | Promotes collapsed `<40px` video wrappers (including `frame.io`) to the nearest `overflow: hidden|clip` ancestor (`>= 150×120`). |
| `src/observers/media-observer.js` & `mutation-observer.js` | `content.js` **L1490–1580** (`_observeShadowRoot`, `_scanShadowRoot`, `_scanAccessibleIframes`, `_scanSubtreeShadows`), **L5615–5777** (`ensureVideoObservers`, `setupObservers`, `handleIntersection`, `_pruneDisconnectedMedia`, `handleMutation`) | Full HTML5 `<audio>` support (ignores silent notification audio until playing; visible `<audio controls>` + playing audio dock), open Shadow DOM scanning, accessible same-origin/`srcdoc` iframe scanning with top-viewport rect translation (`_getElementViewportRect`), shadow-host disconnect pruning, plus background-tab `_pendingVisEval` wakeup (**L1648–1685**). |
| `src/core/action-handler.js` | `content.js` **L2016–2021** (`_stepSpeed`), **L2083–2106** (`toggleCrossSpeed`), **L2134–2167** (`setTimeMarker`, `jumpToMarker`), **L4224–4289** (`handleKeyDown`), **L4420–4432** (`wheel` listener) | `0.10x` step with `1.00x` snap-crossing; `R` / `G` cross-toggle; `;` / `'` time markers with jump-back; `,` / `.` frame stepping; `Shift+S` screenshot; `Shift+O` Settings menu; `H` / `V` hide/show toggle; mouse wheel `±0.05x` (`Shift+Wheel` `±0.10x`). |
| `src/core/controller-visibility.js` | `content.js` **L2169–2215** (`_isPillHidden`, `_syncPillVisibility`, `togglePillVisibility`, `flashPillBriefly`) | Clean `Start Hidden` + manual hide/show override (`auto` / `show` / `hide`) + temporary pill flash on keyboard shortcuts. |
| `src/core/settings.js` & `storage-manager.js` | `extension/addon-tail.js` (**1,081L**), `extension/popup.html` (**269L**) & `popup.js` (**271L**), `extension/options.html` (**980L**) & `options.js` (**1,116L**) | Hostname-only domain rules + `/regex/` rules (with length guard), Remember Speed + Per-Site vs Global speed/volume scopes (`mvc_site_speeds` / `mvc_site_volumes`, LRU 200), Exclusive Shortcuts mode, Custom Modifier Chords (`Shift+symbol` safe), Global Power toggle, 1-Tap Current Site Bar, Saved Site Memory 1-tap clear, full JSON Export/Import backup. |

---

## 3. Intentionally NOT Ported from VSC (and Why)

1. **No `window.VSC` globals or `console.*` calls:** OVC keeps strict zero-footprint privacy and passes AMO static audits with zero console spam or global leakage.
2. **No `HTMLMediaElement.prototype`, `Element.prototype.attachShadow`, or `history.pushState` monkey-patching:** Preserves OVC's zero-monkey-patch invariant so strict CSP / Trusted Types sites and DRM players never break.
3. **No VSC Shadow-DOM badge UI:** OVC uses its own **Crystal Dewdrop Pro 120Hz Light-DOM `(0,3,1)` Zero-Blur Liquid Glass Bento UI**, GPU-isolated Glide Speed Slider (`0.10x–16.00x`), Physics Reels/Shorts Engine, Raw 300% WebAudio Booster, Audio Profiles (`Voice`/`Night`/`Bass`), Stereo→Mono, 0ms Ear-Safety Volume Guard, 1-Tap PNG Screenshot, Frame Stepping, Zoom/Auto-Fit Rotate/Mirror/Color Grades, precision rAF A–B Loop, Screen-Off Sleep Timer (`End`), and 9 Add-on Themes (`addon-themes.js`).

---

## 4. Upstream Sync Workflow (When VSC Releases `v0.12.1+`)

1. Diff upstream `src/core/arbiter.js`, `src/core/intent-classifier.js`, and `src/core/speed-arbitration.js` against the `v0.12.0` baseline.
2. Port state-machine or classifier changes strictly inside **L109–882** of `userscript/open-video-controller.user.js` (keep zero `console.*` and zero `window.VSC`).
3. Check upstream `src/site-handlers/` for newly added player selectors or ad/preview filters → reflect in `_shouldIgnoreMedia()` (**L1274–1288**) or `getPreferredContainer()` (**L4540–4601**).
4. Run `./scripts/build-addon.sh` (syncs `extension/content.js`, runs static audit & 3-way SHA-256 check), run the 10k differential test + Chromium & Firefox Playwright suites.
