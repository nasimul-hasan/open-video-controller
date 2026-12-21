# Open Video Controller (Crystal Pro) — Project Instructions, Map & Handover (`v30.1.10`)

## 1. Project Identity
- **Project Name:** Open Video Controller (Crystal Pro): Speed, 300% Booster, Zoom [Mobile & PC]
- **Author:** Nasimul Hasan Maruf (`nh.nasimul@gmail.com`)
- **License:** GPL-3.0 (VSC pure arbitration modules ported under MIT — see `VSC_UPSTREAM_SYNC_MAP.md`)
- **Current Stable Baseline:** **`v30.1.10`** (100% verified: 98/98 automated Playwright tests across Chromium & Firefox + real-device Android 10 / Firefox 163 verification)
- **GreasyFork Listing:** https://greasyfork.org/en/scripts/547797/
- **Firefox Add-on (AMO):** https://addons.mozilla.org/firefox/addon/open_video_controller/
- **Firefox Extension ID:** `{199632b5-8dd2-4205-899d-0b1f5ad03239}` (`strict_min_version: 128.0` for Desktop & Android, `permissions: ["storage"]` only, `data_collection_permissions.required: ["none"]`)
- **Primary Real-Device Test Target:** Android 10, Firefox Mobile (Gecko `rv:163+` with `privacy.resistFingerprinting` 16.67ms clock), `m.youtube.com` & `m.facebook.com/reel/`, Style `dewdrop/default/mono`.

---

## 2. Communication & Workflow Rules
- **Language:** Always explain everything to the author in **simple, friendly Bengali** (the author is not a coder — avoid heavy technical jargon).
- **Safe Versioning:** Never overwrite stable backups without bumping the version cleanly (`30.1.10` → `30.1.11` / `30.2.0`).
- **Verification Before Release:** Before calling any release ready, always run:
  1. `node --check` on all JS files (userscript + all add-on scripts + debug scripts)
  2. Forbidden-API static audit (`innerHTML`, `outerHTML`, `eval(`, `new Function`, `console.`, `window.VSC`, `eyeOff`, `👁`)
  3. 3-way SHA-256 parity check (`userscript === ext/content.js === Huge-x.zip/content.js`)
  4. Automated Chromium + Firefox Playwright suites (core suite, v30 suite, touch-glide & GPU isolation check)
- **GitHub Publishing:** When the author asks to upload/push to GitHub, sync `content.js` with the userscript, organize cleanly using the repo layout in §7, commit clearly, and push via the connected GitHub plugin.

---

## 3. Token-Saving Skill Routing Matrix (READ FIRST!)
Do **NOT** bulk-load skills at the start of a chat. Read this table first and call `lookup_skill` **ONLY** on the 0–2 skills matching the user's current request:

| Task Type in OVC | Skill(s) to Load | What to SKIP (Saves Tokens!) |
|---|---|---|
| **Any OVC task (first orientation)** | `ovc-crystal-pro` *(saved project skill — optional if you already read this file)* | Do not re-read full 5,519-line `content.js`; jump straight to line ranges in §4. |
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

## 4. Complete Project & Codebase Architecture Map (`v30.1.10`)

### A. Pinned Project Resources (5 Core Files)
1. `Open_Video_Controller_(Crystal_Pro)-_Speed__300__Booster__Zoom__Mobile_&_PC_-30.1.10.user.js` — Single-file Production Userscript (5,519 lines, byte-identical to `content.js`).
2. `Huge-30.1.10.zip` — Production Firefox MV3 Add-on bundle containing:
   - `manifest.json` (MV3, `v30.1.10`, `permissions: ["storage"]`, Gecko ID `{199632b5-8dd2-4205-899d-0b1f5ad03239}`, loads `content.js` → `addon-tail.js` → `addon-themes.js` at `document_start`, `all_frames: true`)
   - `content.js` (5,519 lines — **100% byte-identical** to the Userscript)
   - `addon-tail.js` (855 lines — MV3 `storage.local` cross-tab sync, per-site rules compiler, global power toggle, per-site vs global speed scope `mvc_site_speeds` LRU-200, custom modifier chords, exclusive shortcuts mode, popup live-deck command bridge, boost-safe volume sync)
   - `addon-themes.js` (309 lines — 9 themes: `dewdrop` default, `hydro`, `prism`, `vision`, `obsidian`, `ceramic`, `cinema`, `aurora`, `classic`; 3 dock sizes: `compact`/`default`/`large`; skip icon modes: `mono`/`tint`; domain-scoped Custom CSS injector)
   - `popup.html` (904 lines) & `popup.js` (737 lines) — Add-on toolbar popup with Live Speed Deck + 4 tabs (`Style`, `Sites`, `Config`, `Keys`) + JSON Export/Import backup
   - `icon.svg` (70 lines) — Vector app icon
3. `PROJECT_INSTRUCTIONS.md` — This handover guide, architecture map, invariants & skill router.
4. `VSC_UPSTREAM_SYNC_MAP.md` — Exact line-by-line mapping between upstream `igrigorik/videospeed` (`v0.11.2`) and OVC (`v30.1.10`).
5. `greasyfork_description_547797.html` — Ready-to-paste GreasyFork HTML description for script `#547797`.
*(Optional diagnostic pair for mobile profiling: `Huge-30.1.10-DEBUG.zip` + `...-30.1.10-debug.user.js`, adding `addon-debug.js` with RFP-safe vSync profiler & on-screen HUD.)*

### B. Internal Code Map of `content.js` / Userscript (Jump Straight to Lines!)
| Line Range | Section / Class | Responsibility |
|---|---|---|
| **L1–90** | Header, `C`, `SITES`, `ICONS` | Userscript metadata, physics/UI constants (`C`), site parent selectors, SVG path icons |
| **L97–232** | `SpeedArbiter` | TLA+-verified pure state machine (`NO_OPINION` / `HOLDING` / `REARMABLE` / `SUPPRESSED`) |
| **L233–492** | `IntentClassifier` | Classifies external `ratechange` as `USER_INTENT`, `AUTONOMOUS`, `AMBIGUOUS`, or `TEMPORARY_OVERRIDE` |
| **L493–776** | `SpeedArbitration` | Echo queue (`ECHO_TOLERANCE=0.011`), reactive echo loop-breaker, fight timer (`3000ms`), temp-override release |
| **L778–1164** | `MobileVideoController` core & Volume Guard | Constructor, Shadow DOM helpers, 0ms `_guardVideoVolume`, `_shouldIgnoreMedia` (YT/FB/Netflix/Prime) |
| **L1165–1560** | Boot, Hooks & Media Wakeup | `attachEarlyHooks` (`document_start`), SPA nav hooks, Shadow/iframe scan, `applySiteRule`, background-tab `_attachWakeHooks` (`_pendingVisEval`), `_purgeDeadOrphans`, `init`, `wakeUpUI` |
| **L1561–1682** | Reels Physics & Overlay Root | `startPostSwipeGlideTracker`, viewport settling, `getOverlayRoot` / `syncOverlayRoot` |
| **L1683–1998** | Rate Control, Markers & Visibility | `_handleCaptureRateChange`, `setVideoRate`, `toggleCrossSpeed`, `seekToTime` (incl. Netflix API), Time Markers (`;`/`'`), `_isPillHidden`/`togglePillVisibility` |
| **L1999–2265** | Persistence & Main UI Shell | `loadSettings`, `saveSetting`, `createMainUI` (persistent Text nodes `_speedBtnTxt` & `_speedToastTxt` inside `<span class="mvc-speed-val">`), `resetAll` |
| **L2266–2394** | Screen-Off Sleep Timer | `setSleepTimer`, 5s smooth audio fade-out (`_tickSleepFade`, `_startSleepFade`, `_finishSleepTimer`) |
| **L2395–3065** | Menus & Telemetry | `ensureSkipMenu`, `ensureSpeedMenu`, `getTelemetry` (Live ETA), `ensureSettingsMenu` (3-tab Bento), `syncSettingsUI`, `togglePiP` |
| **L3066–3420** | Global Input & Shortcuts | `bindDockBtn`, `attachEventListeners`, `handleKeyDown` (with `retractHandledKey` & IME protection) |
| **L3421–3661** | **120Hz Glide Speed Slider** | `_getSpeedToastPos`, `attachSpeedButtonListeners` (pre-measured `offsetWidth`, static pill during slide), `_commitLiveSlideRate`, `updateSpeedSlider` (0ms start, 110ms/0.025× live macrotask writes + 110ms pause settle, cached JS state) |
| **L3662–4214** | Positioning & Panel Drag | `getPreferredContainer` (YT embed, Dailymotion, Prime, Frame.io), `calculateDefaultLocalCoords`, `attachPanelDragListeners` (Android passive `touchmove`, iOS `preventDefault`) |
| **L4215–4877** | Active Video Selection & Observers | `hitTestPoint`, `evaluateActive`, `setActiveVideo`, `handleEvent`, `setupObservers`, `handleIntersection`, `handleMutation`, `onScrollChange` |
| **L4878–5073** | Show/Hide, Menus, Fullscreen, Transform/Filters | `showUI`/`hideUI`, `toggleMenu`/`placeMenu` (`mvc-opened-above`), `onFullScreenChange`, `applyVideoTransform` (Zoom/Rotate/Mirror/Ratio), `applyVideoFilters` |
| **L5074–5271** | 300% DRC Audio Booster & Voice Clarity | `_syncLateAudioFx`, `_isCorsBlocked`, `setupAudioBooster` (WebAudio DRC), `applyVoiceClarity`, `updateVolume`, `toggleMute` |
| **L5272–5519** | Toasts, Styles & Boot IIFE | `showToast`, `showSpeedToast`, `injectStyles`, `_getStyles` (Light-DOM `(0,3,1)`, GPU-isolated `.mvc-speed-val`, zero `backdrop-filter` on pill/toast), MV3 `__mvcCtrl` bridge |

---

## 5. Single-Source-of-Truth Rule (CRITICAL)
- The **Userscript** and the **Firefox Add-on's `content.js`** MUST ALWAYS remain **100% byte-for-byte identical**.
- Add-on-only features (popup bridge, `storage.local` cross-tab sync, per-site rules, themes, live config overrides) belong strictly inside `addon-tail.js`, `addon-themes.js`, `popup.html`, and `popup.js`.
- `content.js` exposes `ctrl._C = C` and `window.__mvcCtrl = ctrl` ONLY when `browser.storage?.local` or `chrome.storage?.local` exists.
- `C.HOLD_MS`, `C.DRAG_PX * C.DRAG_PX`, and `C.CORNER_SNAP_DIST * C.CORNER_SNAP_DIST` must always be read live from `C` so `addon-tail.js` stays minimal.

---

## 6. Non-Negotiable Technical & Safety Invariants
1. **Userscript Headers:** Keep `@grant none`, `@run-at document-start`, `@match *://*/*`, and `@license GPL-3.0`.
2. **AMO & Security Compliance:** ZERO `innerHTML`, `outerHTML`, `eval(`, `new Function`, `console.*`, or `window.VSC`. Build all DOM strictly via `document.createElement` / `createElementNS` and `textContent` / `Text.data`. `manifest.json` must use `permissions: ["storage"]` only.
3. **No Single-Eye Icon:** Never use `👁` or `eyeOff` icon; use clear text (`Show/Hide`) or the `hidePill` chevron icon.
4. **Zero Monkey-Patching:** Never override `attachShadow`, `HTMLMediaElement.prototype`, or host site globals.
5. **CSS Isolation & Theme Integrity:** Keep Light-DOM `(0,3,1)` selector specificity (`.mvc-ui-wrap .mvc-panel`, `.mvc-menu.mvc-menu`). Never hardcode opaque colors in `.mvc-sliding` or `.mvc-speed-toast.snapped` that break light/gold themes (use `--mvc-snap-fg` / `--mvc-snap-bd` tokens; Ceramic defines light-mode overrides in `addon-themes.js`).
6. **120Hz Glide Slider Performance (Verified on Real Android 10 / Firefox 163):**
   - **NEVER** put `backdrop-filter` on `.mvc-panel` or `.mvc-speed-toast` (`backdrop-filter` is allowed ONLY on `.mvc-menu` when open).
   - Keep `.mvc-speed-val` on its own isolated GPU layer (`contain: strict; transform: translateZ(0)`) and update digits via persistent `Text.data` (zero `childList` mutations).
   - Keep `.mvc-panel` completely static during slide (no mid-slide `speedBtn` DOM updates; pre-measure `speedBtn.offsetWidth` on `pointerdown`; use box-shadow rim instead of border-width change on `.mvc-sliding` so slide entry causes `0px` layout shift).
   - Keep live audio responsive during the glide: `0ms` initial trigger (`lastRateWriteAt = 0`), `110ms` / `0.025×` macrotask (`setTimeout(0)`) writes with `{ suppressPropagation: true }` + `110ms` finger-pause settle + single propagated commit on `pointerup`.
   - Keep panel `touchmove` passive (`PAS`) on Android so APZ never stalls on the main thread (keep `{ passive: false }` only on iOS).
7. **0ms Ear-Safety Volume Protection & Cross-Tab Sync:**
   - Synchronous 0ms volume guard stops YouTube/Reels 100% bursts at low custom volume.
   - `addon-tail.js` preserves active Boost (`>100%`) when other tabs change non-volume settings, while still resetting Boost on `↺ Reset All` (`mvc_volume` removal). Keep echo suppression (`pendingWrites` / `selfWriteAt`).
8. **Background-Tab Install Wakeup & Layout Behavior:**
   - Preserve `_pendingVisEval` wakeup on `visibilitychange`/`pageshow`/`focus` and `_purgeDeadOrphans()` in `init()`.
   - Preserve `mvc-opened-above` (`flex-direction: column-reverse`) when Speed Menu opens above the pill, plus Fullscreen / Shadow DOM / `<dialog>` / Reels & Shorts / Dark Reader compatibility.

---

## 7. Target GitHub Repository Structure
```text
open-video-controller/
├── README.md
├── LICENSE                                  # GPL-3.0
├── PROJECT_INSTRUCTIONS.md                  # This handover guide & project map
├── VSC_UPSTREAM_SYNC_MAP.md                 # Upstream VSC v0.11.2 parity map
├── userscript/
│   └── open-video-controller.user.js        # Main GreasyFork userscript (v30.1.10)
├── extension/                               # Firefox MV3 Add-on source (Huge-30.1.10.zip)
│   ├── manifest.json
│   ├── content.js                           # Exact byte-for-byte copy of userscript
│   ├── addon-tail.js
│   ├── addon-themes.js
│   ├── popup.html
│   ├── popup.js
│   └── icon.svg
├── docs/
│   └── greasyfork-description.html          # GreasyFork HTML description (#547797)
└── scripts/
    └── build-addon.sh                       # Copies userscript -> extension/content.js & builds release zip
```
