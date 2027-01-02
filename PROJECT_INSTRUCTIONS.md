# Open Video Controller (Crystal Pro) — Project Instructions, Map & Handover (`v30.2.8`)

## 1. Project Identity
- **Project Name:** Open Video Controller (Crystal Pro): Speed, 300% Booster, Zoom [Mobile & PC]
- **Author:** Nasimul Hasan Maruf (`nh.nasimul@gmail.com`)
- **License:** GPL-3.0 (VSC pure arbitration modules ported under MIT — see `LICENSE` & `VSC_UPSTREAM_SYNC_MAP.md`)
- **Current Stable Baseline:** **`v30.2.8`** (Redesigned Precision Speed Menu with color-coded mirror fine controls `−0.25 | −0.05 | +0.05 | +0.25` [warm amber `±0.25` / cool sky `±0.05`], inline chevron minimize/expand toggle persisted across tabs via `mvc_speedMenuCompact`, `3×4` uniform 2-decimal grid `0.50×–4.00×`, and `2:1` column-aligned inline `Custom | Set`; live pill backdrop cutout `syncBackdropCutout()` via `clip-path: polygon(evenodd, ...)` keeping all 5 pill buttons interactive while menus are open even inside player stacking contexts; full-pill touch/mouse drag from any button incl. `1.00×` with child `lostpointercapture` guard; Sleep Timer `15m / 30m / 45m / 60m / End`; `requestVideoFrameCallback` true-FPS frame stepping & frame-aligned A–B Loop with zero-rAF `<audio>` A–B Loop; `Element.checkVisibility()` canonical flags, `customElements.whenDefined()`, `TreeWalker` Shadow scan, `[popover]:popover-open` + `dialog:modal` Top-Layer, consolidated `_isFixedCB`, CSS Color 4 modal detection, native `scrollend` settling, zero-polling `MutationObserver` boot, `pagehide` debounced-save flush, `AbortSignal.any()` echo-listener cleanup, click-free WebAudio `cancelAndHoldAtTime` ramps + `latencyHint: 'playback'` + 15s idle suspend; VSC post-`v0.12.0` commits `19a9c78`, `28d66df` & `5297d58`; in-place `CSSStyleSheet.replaceSync()` across Shadow DOM; native `<dialog>` confirmations, Top-Layer toast, prototype-safe 7-filter JSON backup, reproducible ZIP build, and zero-blur 120Hz Android GPU architecture)
- **GreasyFork Listing:** https://greasyfork.org/en/scripts/547797/
- **Firefox Add-on (AMO):** https://addons.mozilla.org/firefox/addon/open_video_controller/
- **Firefox Extension ID:** `{199632b5-8dd2-4205-899d-0b1f5ad03239}` (`strict_min_version: 128.0` for Desktop & Android, `permissions: ["storage"]` only, `data_collection_permissions.required: ["none"]`)
- **Primary Real-Device Test Target:** Android 10, Firefox Mobile (Gecko `rv:163+` with `privacy.resistFingerprinting` 16.67ms clock), `m.youtube.com` & `m.facebook.com/reel/`, Style `dewdrop/default/mono`.

---

## 2. Communication & Workflow Rules
- **Language:** Always explain everything to the author in **simple, friendly Bengali** (the author is not a coder — avoid heavy technical jargon).
- **Safe Versioning:** Never overwrite stable backups without bumping the version cleanly (`30.2.8` → `30.2.9` / `30.3.0`).
- **Verification Before Release:** Before calling any release ready, always run:
  1. `./scripts/build-addon.sh` (`node --check` on all JS files, expanded forbidden-API/manifest/asset static audit, reproducible ZIP packaging, 3-way SHA-256 parity check `userscript === extension/content.js === dist/zip/content.js`)
  2. Node.js differential test vs upstream VSC `v0.12.0` + pure-logic unit tests (incl. `SPEED_ROWS`/`SLEEPS` parity & `AbortSignal.any` echo-listener teardown)
  3. Automated Chromium + Firefox Playwright suites (security, features, popup + full-tab UI, `3×4` Speed Menu `2:1` alignment, color-coded `±0.05`/`±0.25` dark + Ceramic light tokens, Speed Menu minimize/expand persistence, stacking-context backdrop pill cutout for live pill controls, Sleep Timer `45m`, full-pill touch drag across all 5 buttons, Shadow DOM / `customElements.whenDefined` / `replaceSync`, `_isFixedCB`, CSS Color 4, `popover`, `scrollend`, `<dialog>` confirms, zero-blur / active-only `will-change` / zero `PerformanceObserver` checks)
- **GitHub Publishing:** **NEVER push to GitHub without explicit user permission.** When asked, commit cleanly and push via the connected GitHub plugin.

---

## 3. Token-Saving Skill Routing Matrix (READ FIRST!)
Do **NOT** bulk-load skills at the start of a chat. Read this table first and call `lookup_skill` **ONLY** on the 0–2 skills matching the user's current request:

| Task Type in OVC | Skill(s) to Load | What to SKIP (Saves Tokens!) |
|---|---|---|
| **Any OVC task (first orientation)** | `ovc-crystal-pro` *(saved project skill — optional if you already read this file)* | Do not re-read full 6,775-line `content.js`; jump straight to line ranges in §4. |
| **Bug fix, drag/Reels/Shorts, VSC arbitration, audio boost, site fix** | `systematic-debugging` *(only if root cause is unclear)* + `verification-before-completion` *(before final claim)* | **Skip ALL UI/design/typography/color/React skills.** |
| **Theme colors, Ceramic light mode, contrast tweaks** | `better-colors` ONLY | Skip `visual-design-foundations` & `frontend-design` (redundant overlap). |
| **Pill / menu / popup layout, spacing, or border/shadow polish** | `better-ui` **OR** `better-layout` (pick ONE) | Skip `responsive-design` (unless popup breakpoints change) and skip `web-app-development`. |
| **Drag / toast / menu animation or 60–120Hz GPU smoothness** | `better-motion` (`performance.md` / `drag.md`) | Skip all other design skills. |
| **Speed digit / font rendering tweak** | `better-typography` ONLY | Skip `visual-design-foundations`. |
| **Explicit UI/UX or accessibility audit** | `web-design-guidelines` ONLY | Do not stack multiple UI review skills. |
| **Code refactor / review (only if requested)** | `clean-code` *(read `clean-code.nano.md` first)* or `code-review-excellence` | Skip `clean-architecture` (OVC is a single-file userscript + thin MV3 bridge). |
| **GitHub repo / PR / release** | `github` ONLY | — |
| **Interactive visual preview/demo widget** | `generative_ui` ONLY | — |
| **NEVER load for OVC** | — | `canvas-design`, `web-app-development`, `migrate-workflows`, `vercel-react-best-practices`, `ui-ux-pro-max`, `ui-styling` (OVC is pure vanilla JS, zero frameworks). |

---

## 4. Complete Project & Codebase Architecture Map (`v30.2.8`)

### A. Core Project Files
1. `userscript/open-video-controller.user.js` — Single-file Production Userscript (**6,775 lines**, byte-identical to `extension/content.js`).
2. `dist/open-video-controller-30.2.8.zip` (reproducible build from `extension/`):
   - `manifest.json` (MV3, `v30.2.8`, `short_name: "OVC"`, `permissions: ["storage"]`, `options_ui: options.html (open_in_tab: true)`, `16/32/48/96/128` SVG icons, `match_origin_as_fallback: true`, Gecko ID `{199632b5-8dd2-4205-899d-0b1f5ad03239}`, loads `content.js` → `addon-tail.js` → `addon-themes.js` at `document_start`, `all_frames: true`)
   - `content.js` (**6,775 lines** — **100% byte-identical** to the Userscript)
   - `addon-tail.js` (**1,119 lines** — native MV3 Promise `storage.local` cross-tab sync with `pendingSync` gesture-safe retry, seamless legacy preset auto-upgrade, `_refreshStyles` on `MAX_Z` update, pre-compiled `compiledRules` cache + `RegExp.escape` + SPA refresh via `_onUrlChange`, global power toggle, prototype-safe null-proto `mvc_site_speeds` & `mvc_site_volumes` LRU-200, pre-parsed `parsedKeys` modifier chords incl. `Shift+O` & `Shift+symbol` with range-slider key support, exclusive shortcuts mode, active-site reporter clearing stale `mvc_active_site` on `file://`, `Temporal`→`Intl` `islamic-umalqura` idle-deferred greeting toast, popup live-deck bridge, boost-safe volume sync, `pagehide` timer cleanup)
   - `addon-themes.js` (**335 lines** — 9 themes with `Object.hasOwn()` prototype guard & Ceramic `--mvc-scheme:light;color-scheme:light` incl. Ceramic light `--mvc-fine-sm-*`/`--mvc-fine-lg-*` tokens; delegates to `ctrl._refreshStyles(true)` updating `document.adoptedStyleSheets` & all Shadow DOM roots simultaneously; 100% original crystal pill look + translucent 76–84% non-blur menus; 3 dock sizes; skip icon modes; comment- & quote-aware balanced brace-depth domain-scoped Custom CSS injector)
   - `popup.html` (**290 lines**) & `popup.js` (**277 lines**) — Ultra-light Quick Remote popup (native MV3 Promises, dynamic manifest version badge, `crypto.randomUUID()` command IDs, delegated speed/jump clicks, `aria-pressed`, `forced-colors` & `prefers-reduced-motion`, Power Switch, top-precedence 1-Tap Current Site Bar, Live Speed Deck, `⚙️ Open Full Settings` launcher, Developer Footer)
   - `options.html` (**1,059 lines**, `100dvh`) & `options.js` (**1,331 lines**) — Dedicated Full-Tab Settings Dashboard (`Add-on Details → Settings` or popup launcher, responsive `max-width: 640px`, Top-Layer `popover="manual"` bottom toast, native `<dialog closedby="any">` confirmations on all 6 destructive actions, `requestIdleCallback` hidden-tab hydration + CSS containment, full live `onChanged` sync across all tabs, roving-`tabindex` keyboard-accessible 4-tab UI, `role="radiogroup"` / `<label for>` accessibility, `URL.canParse()` pasted-URL rule cleanup, `field-sizing: content` shortcut inputs, auto-saving 17 Engine Configs & Modifier Shortcuts, Custom CSS, and hardened prototype-safe recency-sorted 7-filter `File.text()` 2 MB-capped JSON Backup/Restore)
   - `icon.svg` (**69 lines**) — Vector app icon
3. `PROJECT_INSTRUCTIONS.md` — This handover guide, architecture map, invariants & skill router.
4. `VSC_UPSTREAM_SYNC_MAP.md` — Exact line-by-line mapping between upstream `igrigorik/videospeed` (`v0.12.0` + post-`v0.12.0` commits `19a9c78`, `28d66df`, `5297d58`) and OVC (`v30.2.8`).
5. `docs/greasyfork-description.html` — Ready-to-paste GreasyFork HTML description for script `#547797`.

### B. Internal Code Map of `content.js` / Userscript (`v30.2.8` — Jump Straight to Lines!)
| Line Range | Section / Class | Responsibility |
|---|---|---|
| **L1–112** | Header, `C`, `SITES`, `ICONS`, `STOP_PROP`, `SPEED_FMT`, `ETA_FMT`, MIT Notice | Userscript metadata (`@version 30.2.8`, `@match file:///*`), constants (`C`, `SPEED_ROWS` 3×4 grid `0.50×–4.00×`, `SLEEPS: [0, 15, 30, 45, 60]`), hoisted `STOP_PROP` & cached `Intl` formatters, site selectors, SVG icons (incl. `chevron`), VSC MIT notice |
| **L113–252** | `SpeedArbiter` | TLA+-verified pure state machine (VSC `v0.12.0`: `silentWrite`, `isValidSpeed`, `INIT_NOISE` preserves `temporaryOverride`) |
| **L254–581** | `IntentClassifier` | Classifies external `ratechange` (`USER_INTENT`, `AUTONOMOUS`, `AMBIGUOUS`, `TEMPORARY_OVERRIDE`), `!Number.isNaN(ctx.rate)`, `retractHandledKey` prev-timestamp restore, stuck mouse pointer release, `-25ms` RFP clock jitter tolerance |
| **L583–898** | `SpeedArbitration` | `WeakMap` `echoTransactions`, leak-free `AbortController` + `AbortSignal.any()` echo listener cleanup, reactive loop-breaker, `onUserSeek` (VSC `v0.12.0`), `isSurrendered` (covers `REARMABLE` + `SUPPRESSED`), `strongUserIntent` beats `releasePending`, uniform `[0.1, 16]` bounds |
| **L900–1364** | `MobileVideoController` Core & Volume Guard | Constructor (`_observedVideos`, `_videoFps`, `_awaitedCustomEls`, `_pendingSaves`, `_iconCache`, `_abAudioAc`), `AbortSignal.timeout` `swallowNextClick`, zero-polling `safeInit()`, `_adoptSheet`, `_getElementViewportRect` / `getVRect`, range-safe `_isEditable(el, key)` & `_isEditableFocused(key)` (VSC `19a9c78`), canonical `Element.checkVisibility()` `_isElementVisible()`, 0ms `_guardVideoVolume`, `_hostMatches`, cross-realm MediaStream `_shouldIgnoreMedia` |
| **L1365–1888** | Boot, Hooks & Media Wakeup | `attachEarlyHooks` (`document_start`), zero-monkey-patch `_attachNavHooks` (`_onUrlChange` callback), lazy `customElements.whenDefined()` `_awaitCustomElement` (VSC `28d66df`), `TreeWalker` capped Shadow DOM scan & accessible iframe scan, `_restoreContainerPosition`, `applySiteRule` (shared `_getTrackedMedia` + `_rampParam`), `_attachWakeHooks` (`_flushPendingSaves` on `pagehide`/hidden), `_purgeDeadOrphans`, `init`, `wakeUpUI` |
| **L1889–2010** | Reels Physics, Top-Layer & Containing-Block | `isVideoInViewport` (iframe-safe), `startPostSwipeGlideTracker` (`_getElementViewportRect`), native `scrollend` settling (`onScrollEnd`), `_topLayerSelector` (`dialog:modal, [popover]:popover-open`), consolidated `_isFixedCB`, `getOverlayRoot` / `syncOverlayRoot` |
| **L2011–2333** | Rate Control, Markers & Visibility | `_isYouTubeHost`, `_handleCaptureRateChange`, `setVideoRate`, `toggleCrossSpeed`, `seekToTime` (Netflix API + `onUserSeek`), Time Markers (`;`/`'`), `_isPillHidden`/`togglePillVisibility` |
| **L2334–2701** | Persistence, Main UI & Hybrid A–B Loop | `loadSettings` (`Object.hasOwn`, incl. `speedMenuCompact`), `saveSetting` (`_pendingSaves` + `_flushPendingSaves`), cached template SVG `getIcon`, `createMainUI`, multi-media `resetAll`, rVFC A–B Loop for `<video>` + zero-rAF event-driven timer A–B Loop for `<audio>` |
| **L2702–2858** | Screen-Off Sleep Timer | `setSleepTimer` (`15m`, `30m`, `45m`, `60m`, custom, `end` incl. looping videos), `_finishSleepEndOfVideo`, multi-video `_sleepRestores` 5s `_rampParam` fade & pause-all, `_siteDisabled` guards |
| **L2859–4253** | Menus, Telemetry, True-FPS Step & Screenshot | `ensureSkipMenu`, `syncSpeedMenuCompact` & `ensureSpeedMenu` (color-coded `±0.25`/`±0.05` fine steps, inline minimize/expand chevron toggle, `3×4` 2-decimal grid, `2:1` custom row), `getTelemetry` (cached `ETA_FMT`/`SPEED_FMT`), `ensureSettingsMenu` (3-tab `role="tabpanel"` ARIA Bento, `<label htmlFor>`, `valueAsNumber`, `lostpointercapture` vol drag), `syncSettingsUI`, `togglePiP` (Shadow DOM + `disablePictureInPicture` + Safari fallback), `_probeVideoFps` (cancels superseded vFC) + `stepFrame`, `takeScreenshot` (fresh `8×8` probe canvas, `preserveDrawingBuffer: false`, rVFC Stage 4 decode nudge, `createImageBitmap.close()` in `finally`) |
| **L4254–4667** | Global Input, Dock Gestures & Shortcuts | `bindDockBtn` (`AbortController`, all 5 dock buttons incl. `speedBtn` tap/hold + PC `wheel` `±0.05×`, menu-preserving hold actions on `speedBtn`/`settingsBtn`), `attachEventListeners` (native `scrollend`, single `fullscreenchange`, `pagehide` flush, depth-capped Shadow input check), `handleKeyDown` (`Shift+S`, `Shift+O`, `retractHandledKey`, range-slider safe, `e.key === 'Unidentified' && !e.code` IME guard) |
| **L4668–5233** | Positioning & Full-Pill Drag | `getPreferredContainer` (`_topLayerSelector`), `getUntransformedVideoBox` (`effZoom` 90°/270° auto-fit), `calculateDefaultLocalCoords` (`_isFixedCB`, `_isElementVisible`), `attachPanelDragListeners` (full-pill drag from any button, `AbortController`, target-guarded `lostpointercapture`, passive `pointermove`, `userAgentData` iOS check, `.mvc-active-gpu`) |
| **L5234–5984** | Active Video Selection & Observers | `hitTestPoint` (CSS Color 4 `oklch`/`lab`/`color()` modal check), `focusVideoAtTap` & `evaluateActive` (`_isElementVisible`, `_getElementViewportRect`), `setActiveVideo` (`_probeVideoFps`, `style`-only `videoMutationObserver`, idle Settings menu pre-warm), `attachUIToVideo`, `positionOnVideo` (syncs backdrop cutout), `handleEvent` (`_probeVideoFps`, `_scheduleAudioSuspend`), `handleTimeUpdate`, `setupObservers` (`borderBoxSize` pre-filter, normalized `SITES` lookup), `_pruneDisconnectedMedia`, `handleMutation` |
| **L5985–6208** | Show/Hide, Menus, Fullscreen & Transform/Filters | `showUI`/`hideUI`, `syncBackdropCutout` (`clip-path: polygon(evenodd, ...)` live pill cutout), single-pass `toggleMenu`/`placeMenu`, `updateSpeedDisplay` (width-change cutout sync), `handlePlayPauseClick` (`play()` before rate apply, `isSurrendered`), `onFullScreenChange`, `applyVideoTransform` (`90°/270°` Auto-Fit), `applyVideoFilters` |
| **L6209–6519** | Raw 300% Booster, Profiles & Mono | `_syncLateAudioFx`, `_isCorsBlocked` (`getEntriesByName` + `responseStatus` + `302` redirect taint + `file://` opaque-origin guard), `_rampParam` (`cancelAndHoldAtTime`), `_resumeAudioCtx` (`'interrupted'` recovery), `_scheduleAudioSuspend` (15s idle suspend), `_syncAudioRouting`, `setupAudioBooster` (`latencyHint: 'playback'`), `setAudioProfile`, `toggleMonoAudio`, `updateVolume`, `toggleMute` |
| **L6520–6775** | Toasts, Styles & Boot IIFE | `showToast`, `showAndMeasure`, `injectStyles` (`<style id="mvc-styles">` first with `document.adoptedStyleSheets` CSP fallback) & `_refreshStyles`, `_getStyles` (`color-scheme`, `82dvh`, zero `backdrop-filter`, 76–84% translucent menus, color-coded `--mvc-fine-sm-*`/`--mvc-fine-lg-*` tokens & `.mvc-speed-compact` pill bar, `color-mix()`, `overscroll-behavior: none`, `scrollbar-width: thin`, `touch-action: pan-y`, `prefers-reduced-motion`, `forced-colors`, active-drag-only `will-change`, SVG `pointer-events: none` shield, `:focus-visible`, Light-DOM `(0,3,1)`), `Symbol.for` boot guard & strict `_isExtApi` `__mvcCtrl` bridge |

---

## 5. Single-Source-of-Truth Rule (CRITICAL)
- The **Userscript** (`userscript/open-video-controller.user.js`) and the **Firefox Add-on's `extension/content.js`** MUST ALWAYS remain **100% byte-for-byte identical**.
- Add-on-only features (popup bridge, `storage.local` cross-tab sync, per-site rules, themes, live config overrides, full-tab settings) belong strictly inside `addon-tail.js`, `addon-themes.js`, `popup.html`, `popup.js`, `options.html`, and `options.js`.
- `content.js` exposes `ctrl._C = C` and `window.__mvcCtrl = ctrl` ONLY when `_isExtApi` confirms a real WebExtension environment (`runtime.id`, `runtime.getURL`, `storage.local.get/set`, `storage.onChanged.addListener`).
- `C.HOLD_MS`, `C.DRAG_PX * C.DRAG_PX`, and `C.CORNER_SNAP_DIST * C.CORNER_SNAP_DIST` must always be read live from `C` so `addon-tail.js` stays minimal.

---

## 6. Non-Negotiable Technical & Safety Invariants
1. **Userscript Headers:** Keep `@grant none`, `@run-at document-start`, `@match *://*/*`, `@match file:///*`, `@namespace https://github.com/nasimul-hasan/open-video-controller`, and `@license GPL-3.0`.
2. **AMO & Security Compliance:** ZERO `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval(`, `new Function`, string `setTimeout`/`setInterval`, `console.*`, or `window.VSC`. Build all DOM strictly via `document.createElement` / `createElementNS` and `textContent` / `Text.data`. `manifest.json` must use `permissions: ["storage"]` only (no `background`, no `host_permissions`, `data_collection_permissions.required: ["none"]`). Keep `Symbol.for('ovc.crystal.pro.active')` boot guard (no `window.__mvcActive`, no `mvc-ping` event fingerprinting) and strict `_isExtApi` bridge check.
3. **No Single-Eye Icon:** Never use `👁` or `eyeOff` icon; use clear text (`Show/Hide`) or the `hidePill` chevron icon.
4. **Zero Monkey-Patching:** Never override `attachShadow`, `HTMLMediaElement.prototype`, `history.pushState`, or host site globals.
5. **CSS Isolation & Theme Integrity:** Keep Light-DOM `(0,3,1)` selector specificity (`.mvc-ui-wrap .mvc-panel`, `.mvc-menu.mvc-menu`). Preserve the original Dewdrop/Hydro/Prism crystal pill styling (`::before` specular rim + SVG icon shadow). Ceramic defines light-mode overrides and `--mvc-scheme: light` in `addon-themes.js`. Keep `:focus-visible` outlines visible on all menu inputs/sliders, and maintain `prefers-reduced-motion` + `forced-colors` rules.
6. **120Hz Ultra-Light Android GPU Architecture (Verified on Real Android 10 / Firefox 163):**
   - **ZERO `backdrop-filter` anywhere** (`.mvc-panel`, `.mvc-menu`, `.mvc-toast`, or `<dialog>::backdrop`) — menus use translucent 76–84% glass gradients with `contain: layout style` and transparent `.mvc-backdrop` (6× faster Android menu open, zero WebRender blur stalls).
   - **Active-only GPU Promotion:** Do NOT keep permanent `will-change` on idle `.mvc-ui-wrap`; promote `.mvc-ui-wrap.mvc-active-gpu` (`will-change: transform`) strictly during active pill drag and release immediately on drag end.
   - **Zero background `PerformanceObserver` & `style`-only `videoMutationObserver`:** Never instantiate a persistent `PerformanceObserver` across tabs/iframes (scan `performance.getEntriesByName(url, 'resource')` strictly on-demand inside CORS/screenshot checks); observe only `attributeFilter: ['style']` on `videoMutationObserver` (`videoResizeObserver` already handles size changes).
   - **Target-Guarded Pointer Capture:** Always attach `lostpointercapture` strictly after `setPointerCapture(pid)` and guard callbacks with `ev.target === capturingEl` so bubbling implicit touch-capture release from child buttons never aborts pill drag.
   - Keep idle Settings menu pre-warm, single-pass `toggleMenu` frame-tree open, and idle-deferred `Temporal`→`Intl` greeting lookup so Firefox Android Settings opens instantaneously.
7. **0ms Ear-Safety Volume Protection & Cross-Tab Sync:**
   - Synchronous 0ms volume guard clamps site volume blasts while allowing site mute (`volume = 0`), keyboard ArrowUp/Down volume, and clean removal on `resetAll()` / site disable.
   - `addon-tail.js` preserves active Boost (`>100%`) across non-volume cross-tab syncs, queues cross-tab updates received mid-gesture (`pendingSync`), and resets Boost cleanly on `↺ Reset All`.
8. **Background-Tab Wakeup & Layout Behavior:**
   - Preserve `_pendingVisEval` wakeup on `visibilitychange`/`pageshow`/`focus`, `_flushPendingSaves()` on `pagehide`/hidden, `_purgeDeadOrphans()` in `init()`, `mvc-opened-above` Speed Menu stacking, `90°/270°` `effZoom` pill anchoring, and Fullscreen / Shadow DOM / `<dialog>` / `[popover]` / `srcdoc` iframe / Reels & Shorts / Dark Reader compatibility.

---

## 7. Repository Structure
```text
open-video-controller/
├── README.md
├── LICENSE                                  # GPL-3.0 + MIT Third-Party Notice (VSC)
├── PROJECT_INSTRUCTIONS.md                  # This handover guide & project map
├── VSC_UPSTREAM_SYNC_MAP.md                 # Upstream VSC v0.12.0+ parity map
├── userscript/
│   └── open-video-controller.user.js        # Main GreasyFork userscript (v30.2.8)
├── extension/                               # Firefox MV3 Add-on source
│   ├── manifest.json
│   ├── content.js                           # Exact byte-for-byte copy of userscript
│   ├── addon-tail.js
│   ├── addon-themes.js
│   ├── popup.html                           # Ultra-light Quick Remote popup
│   ├── popup.js
│   ├── options.html                         # Dedicated Full-Tab Settings Dashboard
│   ├── options.js
│   └── icon.svg
├── docs/
│   └── greasyfork-description.html          # GreasyFork HTML description (#547797)
└── scripts/
    └── build-addon.sh                       # Copies userscript -> extension/content.js, audits & zips reproducibly
```
