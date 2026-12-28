# Open Video Controller (Crystal Pro) — Project Instructions, Map & Handover (`v30.2.7`)

## 1. Project Identity
- **Project Name:** Open Video Controller (Crystal Pro): Speed, 300% Booster, Zoom [Mobile & PC]
- **Author:** Nasimul Hasan Maruf (`nh.nasimul@gmail.com`)
- **License:** GPL-3.0 (VSC pure arbitration modules ported under MIT — see `LICENSE` & `VSC_UPSTREAM_SYNC_MAP.md`)
- **Current Stable Baseline:** **`v30.2.7`** (Zero `backdrop-filter` blur anywhere for 6× faster Android menu opens with translucent 76–84% glass menus and 100% preserved Dewdrop pill look, zero background `PerformanceObserver`, active-only `will-change` compositing (`60 FPS` on Android Firefox), `style`-only `videoMutationObserver`, transparent `.mvc-backdrop`, plus Full-Tab Settings, Deep Audit hardening & VSC `v0.12.0` sync)
- **GreasyFork Listing:** https://greasyfork.org/en/scripts/547797/
- **Firefox Add-on (AMO):** https://addons.mozilla.org/firefox/addon/open_video_controller/
- **Firefox Extension ID:** `{199632b5-8dd2-4205-899d-0b1f5ad03239}` (`strict_min_version: 128.0` for Desktop & Android, `permissions: ["storage"]` only, `data_collection_permissions.required: ["none"]`)
- **Primary Real-Device Test Target:** Android 10, Firefox Mobile (Gecko `rv:163+` with `privacy.resistFingerprinting` 16.67ms clock), `m.youtube.com` & `m.facebook.com/reel/`, Style `dewdrop/default/mono`.

---

## 2. Communication & Workflow Rules
- **Language:** Always explain everything to the author in **simple, friendly Bengali** (the author is not a coder — avoid heavy technical jargon).
- **Safe Versioning:** Never overwrite stable backups without bumping the version cleanly (`30.2.7` → `30.2.8` / `30.3.0`).
- **Verification Before Release:** Before calling any release ready, always run:
  1. `./scripts/build-addon.sh` (`node --check` on all JS files, forbidden-API static audit, `manifest.json` check, 3-way SHA-256 parity check `userscript === extension/content.js === dist/zip/content.js`)
  2. Node.js differential test vs upstream VSC `v0.12.0` + pure-logic unit tests
  3. Automated Chromium + Firefox Playwright suites (security, features, popup + full-tab UI, 120Hz glide slider `0px` shift, zero-blur / active-only `will-change` / zero `PerformanceObserver` checks)
- **GitHub Publishing:** **NEVER push to GitHub without explicit user permission.** When asked, commit cleanly and push via the connected GitHub plugin.

---

## 3. Token-Saving Skill Routing Matrix (READ FIRST!)
Do **NOT** bulk-load skills at the start of a chat. Read this table first and call `lookup_skill` **ONLY** on the 0–2 skills matching the user's current request:

| Task Type in OVC | Skill(s) to Load | What to SKIP (Saves Tokens!) |
|---|---|---|
| **Any OVC task (first orientation)** | `ovc-crystal-pro` *(saved project skill — optional if you already read this file)* | Do not re-read full 6,544-line `content.js`; jump straight to line ranges in §4. |
| **Bug fix, slider lag/jank, Reels/Shorts, VSC arbitration, audio boost, site fix** | `systematic-debugging` *(only if root cause is unclear)* + `verification-before-completion` *(before final claim)* | **Skip ALL UI/design/typography/color/React skills.** |
| **Theme colors, Ceramic light mode, contrast tweaks** | `better-colors` ONLY | Skip `visual-design-foundations` & `frontend-design` (redundant overlap). |
| **Pill / menu / popup layout, spacing, or border/shadow polish** | `better-ui` **OR** `better-layout` (pick ONE) | Skip `responsive-design` (unless popup breakpoints change) and skip `web-app-development`. |
| **Slide / toast / menu animation or 60–120Hz GPU smoothness** | `better-motion` (`performance.md` / `drag.md`) | Skip all other design skills. |
| **Speed digit / font rendering tweak** | `better-typography` ONLY | Skip `visual-design-foundations`. |
| **Explicit UI/UX or accessibility audit** | `web-design-guidelines` ONLY | Do not stack multiple UI review skills. |
| **Code refactor / review (only if requested)** | `clean-code` *(read `clean-code.nano.md` first)* or `code-review-excellence` | Skip `clean-architecture` (OVC is a single-file userscript + thin MV3 bridge). |
| **GitHub repo / PR / release** | `github` ONLY | — |
| **Interactive visual preview/demo widget** | `generative_ui` ONLY | — |
| **NEVER load for OVC** | — | `canvas-design`, `web-app-development`, `migrate-workflows`, `vercel-react-best-practices`, `ui-ux-pro-max`, `ui-styling` (OVC is pure vanilla JS, zero frameworks). |

---

## 4. Complete Project & Codebase Architecture Map (`v30.2.7`)

### A. Core Project Files
1. `userscript/open-video-controller.user.js` — Single-file Production Userscript (**6,544 lines**, byte-identical to `extension/content.js`).
2. `dist/open-video-controller-30.2.7.zip` (built from `extension/`):
   - `manifest.json` (MV3, `v30.2.7`, `permissions: ["storage"]`, `options_ui: options.html (open_in_tab: true)`, Gecko ID `{199632b5-8dd2-4205-899d-0b1f5ad03239}`, loads `content.js` → `addon-tail.js` → `addon-themes.js` at `document_start`, `all_frames: true`)
   - `content.js` (**6,544 lines** — **100% byte-identical** to the Userscript)
   - `addon-tail.js` (**1,081 lines** — MV3 `storage.local` cross-tab sync with `pendingSync` slide-safe retry, hostname-only per-site rules compiler + SPA refresh, global power toggle, `mvc_site_speeds` & `mvc_site_volumes` LRU-200, custom modifier chords incl. `Shift+O` & `Shift+symbol`, exclusive shortcuts mode, deferred greeting toast for Android speed, popup live-deck bridge, boost-safe volume sync)
   - `addon-themes.js` (**330 lines** — 9 themes: `dewdrop` default, `hydro`, `prism`, `vision`, `obsidian`, `ceramic`, `cinema`, `aurora`, `classic`; 100% original crystal pill look + translucent 76–84% non-blur menus; 3 dock sizes; skip icon modes; balanced brace-depth domain-scoped Custom CSS injector)
   - `popup.html` (**269 lines**) & `popup.js` (**271 lines**) — Ultra-light uBlock-Origin-style Quick Remote popup (reads only 3 storage keys: Power Switch, 1-Tap Current Site Bar with `addonEnabled` guard & `.ok` Pin highlight, Live Speed Deck, `⚙️ Open Full Settings` launcher with 4 tab quick-jump buttons, coarse-pointer Android full-width fit, and Developer Footer)
   - `options.html` (**980 lines**) & `options.js` (**1,116 lines**) — Dedicated Full-Tab Settings Dashboard (`Add-on Details → Settings` or popup launcher, responsive `max-width: 640px`, floating bottom toast, deferred hidden-tab hydration + CSS containment, 4 full-ARIA `tablist`/`tabpanel` tabs: `Style`, `Sites` with `Enter`-to-add & `Saved Site Memory` 1-tap clear, `Config` with auto-save & hardened JSON Backup/Restore, `Keys` with auto-save `Shift+symbol` chord recorder, and Developer Footer)
   - `icon.svg` (**69 lines**) — Vector app icon
3. `PROJECT_INSTRUCTIONS.md` — This handover guide, architecture map, invariants & skill router.
4. `VSC_UPSTREAM_SYNC_MAP.md` — Exact line-by-line mapping between upstream `igrigorik/videospeed` (`v0.12.0`) and OVC (`v30.2.7`).
5. `docs/greasyfork-description.html` — Ready-to-paste GreasyFork HTML description for script `#547797`.

### B. Internal Code Map of `content.js` / Userscript (`v30.2.7` — Jump Straight to Lines!)
| Line Range | Section / Class | Responsibility |
|---|---|---|
| **L1–107** | Header, `C`, `SITES`, `ICONS`, MIT Notice | Userscript metadata (`@version 30.2.7`, `@match file:///*`, fixed SVG icon stops), constants (`C`), site selectors, SVG icons, VSC MIT notice |
| **L109–248** | `SpeedArbiter` | TLA+-verified pure state machine (VSC `v0.12.0`: `silentWrite`, `isValidSpeed`, `INIT_NOISE` preserves `temporaryOverride`) |
| **L250–577** | `IntentClassifier` | Classifies external `ratechange` (`USER_INTENT`, `AUTONOMOUS`, `AMBIGUOUS`, `TEMPORARY_OVERRIDE`), `retractHandledKey` prev-timestamp restore, stuck mouse pointer release, `-25ms` RFP clock jitter tolerance |
| **L579–882** | `SpeedArbitration` | `WeakMap` `echoTransactions` + `clearEchoTransaction`, reactive loop-breaker, `onUserSeek` (VSC `v0.12.0`), `isSurrendered` (covers `REARMABLE` + `SUPPRESSED`), `strongUserIntent` beats `releasePending`, uniform `[0.1, 16]` bounds |
| **L884–1303** | `MobileVideoController` Core & Volume Guard | Constructor, `_getElementViewportRect` / `getVRect`, composed Shadow DOM `_isEditableFocused`, 0ms `_guardVideoVolume` / `_removeVolumeGuard`, `_hostMatches`, `_shouldIgnoreMedia` (`MediaStream`, YT/FB/Netflix/Prime) |
| **L1304–1769** | Boot, Hooks & Media Wakeup | `attachEarlyHooks` (`document_start`, root-node guard, loop sleep wrap, `_siteDisabled` AudioContext resume), zero-monkey-patch `_attachNavHooks`, Shadow/iframe scan, `_restoreContainerPosition`, `applySiteRule`, `_attachWakeHooks`, `_purgeDeadOrphans`, `init`, `wakeUpUI` (zero background `PerformanceObserver`) |
| **L1770–1891** | Reels Physics & Overlay Root | `isVideoInViewport` (iframe-safe), `startPostSwipeGlideTracker`, viewport settling, `getOverlayRoot` / `syncOverlayRoot` |
| **L1892–2215** | Rate Control, Markers & Visibility | `_isYouTubeHost`, `_handleCaptureRateChange` (root-node guard), `setVideoRate`, `toggleCrossSpeed`, `seekToTime` (Netflix API + `onUserSeek`), Time Markers (`;`/`'`), `_isPillHidden`/`togglePillVisibility` |
| **L2216–2508** | Persistence, Main UI & A–B Loop | `loadSettings`, `saveSetting`, `createMainUI` (`role="status"` toast, persistent `_speedBtnTxt` & `_speedToastTxt`), `resetAll` (cancels sleep + removes volume guard), precision rAF A–B Loop |
| **L2509–2673** | Screen-Off Sleep Timer | `setSleepTimer` (presets, custom, `end` incl. looping videos), `_finishSleepEndOfVideo`, multi-video `_sleepRestores` 5s fade & pause-all, `_siteDisabled` guards |
| **L2674–3932** | Menus, Telemetry, Frame Step & Screenshot | `ensureSkipMenu`, `ensureSpeedMenu`, `getTelemetry` (Live ETA), `ensureSettingsMenu` (3-tab ARIA Bento), `syncSettingsUI`, `togglePiP`, `stepFrame`, `takeScreenshot` (WebGL/2D/DRM-safe PNG, on-demand resource scan only) |
| **L3933–4290** | Global Input & Shortcuts | `bindDockBtn`, `attachEventListeners` (own-UI input guard, stuck mouse pointer release, body-focus Arrow volume), `handleKeyDown` (`Shift+S`, `Shift+O`, `retractHandledKey`, IME & nested Shadow input protection) |
| **L4291–4541** | **120Hz Glide Speed Slider** | `_getSpeedToastPos`, `attachSpeedButtonListeners` (pre-measured `offsetWidth`, `.mvc-active-gpu` active-only `will-change`, static pill), `_commitLiveSlideRate` (L4468–4480, `{ suppressPropagation: true }` L4477), `updateSpeedSlider` (0ms start, 110ms/0.025× macrotask writes + 110ms settle) |
| **L4542–5117** | Positioning & Panel Drag | `getPreferredContainer` (exact domain checks), `getUntransformedVideoBox` (`effZoom` 90°/270° auto-fit fix), `calculateDefaultLocalCoords`, `attachPanelDragListeners` (`.mvc-active-gpu` active-only `will-change`, Android passive `touchmove`, iOS `preventDefault`) |
| **L5118–5825** | Active Video Selection & Observers | `hitTestPoint`, `evaluateActive` (iframe-safe), `setActiveVideo` (`style`-only `videoMutationObserver`, idle Settings menu pre-warm with retry), `attachUIToVideo` (container position save/restore), `handleEvent`, `handleTimeUpdate`, `setupObservers`, `_pruneDisconnectedMedia`, `handleMutation` (SPA href check + shadow-host prune) |
| **L5826–6027** | Show/Hide, Menus, Fullscreen & Transform/Filters | `showUI`/`hideUI`, single-pass `toggleMenu`/`placeMenu` (zero multi-rebuild on Firefox Android), `handlePlayPauseClick` (`isSurrendered`), `onFullScreenChange`, `applyVideoTransform` (`90°/270°` Auto-Fit), `applyVideoFilters` |
| **L6028–6298** | Raw 300% Booster, Profiles & Mono | `_syncLateAudioFx`, `_isCorsBlocked` (incl. `302` redirect taint check), `_syncAudioRouting` (clean FX bypass), `setupAudioBooster`, `setAudioProfile` (`voice`/`night`/`bass`), `toggleMonoAudio`, `updateVolume`, `toggleMute` |
| **L6299–6544** | Toasts, Styles & Boot IIFE | `showToast`, `showSpeedToast`, `showAndMeasure`, `injectStyles`, `_getStyles` (zero `backdrop-filter` anywhere, 76–84% translucent menus, original Dewdrop crystal pill, transparent `.mvc-backdrop`, active-only `will-change`, `:focus-visible`, Light-DOM `(0,3,1)`, GPU-isolated `.mvc-speed-val`), `Symbol.for` boot guard & strict `_isExtApi` `__mvcCtrl` bridge (L6527–6544) |

---

## 5. Single-Source-of-Truth Rule (CRITICAL)
- The **Userscript** (`userscript/open-video-controller.user.js`) and the **Firefox Add-on's `extension/content.js`** MUST ALWAYS remain **100% byte-for-byte identical**.
- Add-on-only features (popup bridge, `storage.local` cross-tab sync, per-site rules, themes, live config overrides, full-tab settings) belong strictly inside `addon-tail.js`, `addon-themes.js`, `popup.html`, `popup.js`, `options.html`, and `options.js`.
- `content.js` exposes `ctrl._C = C` and `window.__mvcCtrl = ctrl` ONLY when `_isExtApi` confirms a real WebExtension environment (`runtime.id`, `runtime.getURL`, `storage.local.get/set`, `storage.onChanged.addListener`).
- `C.HOLD_MS`, `C.DRAG_PX * C.DRAG_PX`, and `C.CORNER_SNAP_DIST * C.CORNER_SNAP_DIST` must always be read live from `C` so `addon-tail.js` stays minimal.

---

## 6. Non-Negotiable Technical & Safety Invariants
1. **Userscript Headers:** Keep `@grant none`, `@run-at document-start`, `@match *://*/*`, `@match file:///*`, `@namespace https://github.com/nasimul-hasan/open-video-controller`, and `@license GPL-3.0`.
2. **AMO & Security Compliance:** ZERO `innerHTML`, `outerHTML`, `eval(`, `new Function`, `console.*`, or `window.VSC`. Build all DOM strictly via `document.createElement` / `createElementNS` and `textContent` / `Text.data`. `manifest.json` must use `permissions: ["storage"]` only. Keep `Symbol.for('ovc.crystal.pro.active')` boot guard (no `window.__mvcActive`, no `mvc-ping` event fingerprinting) and strict `_isExtApi` bridge check.
3. **No Single-Eye Icon:** Never use `👁` or `eyeOff` icon; use clear text (`Show/Hide`) or the `hidePill` chevron icon.
4. **Zero Monkey-Patching:** Never override `attachShadow`, `HTMLMediaElement.prototype`, `history.pushState`, or host site globals.
5. **CSS Isolation & Theme Integrity:** Keep Light-DOM `(0,3,1)` selector specificity (`.mvc-ui-wrap .mvc-panel`, `.mvc-menu.mvc-menu`). Preserve the original Dewdrop/Hydro/Prism crystal pill styling (`::before` specular rim + SVG icon shadow, auto-suppressed during `.mvc-sliding`). Never hardcode opaque colors in `.mvc-sliding` or `.mvc-speed-toast.snapped` that break light/gold themes (use `--mvc-snap-fg` / `--mvc-snap-bd` tokens; Ceramic defines light-mode overrides in `addon-themes.js`). Keep `:focus-visible` outlines visible on all menu inputs/sliders.
6. **120Hz Glide Slider & Ultra-Light Android GPU Architecture (Verified on Real Android 10 / Firefox 163):**
   - **ZERO `backdrop-filter` anywhere** (`.mvc-panel`, `.mvc-menu`, and `.mvc-speed-toast`) — menus use translucent 76–84% glass gradients with `contain: layout style` and transparent `.mvc-backdrop` (6× faster Android menu open, zero WebRender blur stalls).
   - **Active-only `will-change` (`60 FPS` verified on Android 10):** Do NOT keep permanent `will-change` on idle `.mvc-ui-wrap` or hidden `.mvc-speed-toast`; promote `.mvc-ui-wrap.mvc-active-gpu` only during active speed slide / panel drag, and `.mvc-speed-toast.mvc-toast-on` only while visible.
   - **Zero background `PerformanceObserver` & `style`-only `videoMutationObserver`:** Never instantiate a persistent `PerformanceObserver` across tabs/iframes (scan `performance.getEntriesByType('resource')` strictly on-demand inside screenshot fallback); observe only `attributeFilter: ['style']` on `videoMutationObserver` (`videoResizeObserver` already handles size changes).
   - Keep `.mvc-speed-val` on its own isolated GPU layer (`contain: strict; transform: translateZ(0)`) and update digits via persistent `Text.data`.
   - Keep `.mvc-panel` static during slide (`0px` shift, pre-measured `offsetWidth`, box-shadow rim), `0ms`-start + `110ms`/`0.025×` live macrotask writes with `{ suppressPropagation: true }` + `110ms` settle + passive `touchmove` on Android.
   - Keep idle Settings menu pre-warm, single-pass `toggleMenu` frame-tree open, and deferred greeting `Intl` calendar lookup so Firefox Android Settings opens instantaneously.
7. **0ms Ear-Safety Volume Protection & Cross-Tab Sync:**
   - Synchronous 0ms volume guard clamps site volume blasts while allowing site mute (`volume = 0`), keyboard ArrowUp/Down volume, and clean removal on `resetAll()` / site disable.
   - `addon-tail.js` preserves active Boost (`>100%`) across non-volume cross-tab syncs, queues cross-tab updates received mid-slide (`pendingSync`), and resets Boost cleanly on `↺ Reset All`.
8. **Background-Tab Wakeup & Layout Behavior:**
   - Preserve `_pendingVisEval` wakeup on `visibilitychange`/`pageshow`/`focus`, `_purgeDeadOrphans()` in `init()`, `mvc-opened-above` Speed Menu stacking, `90°/270°` `effZoom` pill anchoring, and Fullscreen / Shadow DOM / `<dialog>` / `srcdoc` iframe / Reels & Shorts / Dark Reader compatibility.

---

## 7. Repository Structure
```text
open-video-controller/
├── README.md
├── LICENSE                                  # GPL-3.0 + MIT Third-Party Notice (VSC)
├── PROJECT_INSTRUCTIONS.md                  # This handover guide & project map
├── VSC_UPSTREAM_SYNC_MAP.md                 # Upstream VSC v0.12.0 parity map
├── userscript/
│   └── open-video-controller.user.js        # Main GreasyFork userscript (v30.2.7)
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
    └── build-addon.sh                       # Copies userscript -> extension/content.js, audits & zips
```
