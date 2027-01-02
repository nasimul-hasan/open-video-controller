# 💎 Open Video Controller (Crystal Pro) — v30.2.8

[![GitHub Release](https://img.shields.io/github/v/release/nasimul-hasan/open-video-controller?label=Release&color=38bdf8&style=flat-square)](https://github.com/nasimul-hasan/open-video-controller/releases)
[![Firefox AMO Users](https://img.shields.io/amo/users/open_video_controller?label=Firefox%20AMO%20Users&logo=firefox-browser&logoColor=white&color=ff7139&style=flat-square)](https://addons.mozilla.org/firefox/addon/open_video_controller/)
[![Firefox AMO Rating](https://img.shields.io/amo/rating/open_video_controller?label=AMO%20Rating&color=30d158&style=flat-square)](https://addons.mozilla.org/firefox/addon/open_video_controller/reviews/)
[![GreasyFork Installs](https://img.shields.io/greasyfork/dt/547797?label=GreasyFork%20Installs&color=670000&style=flat-square)](https://greasyfork.org/en/scripts/547797/)
[![License: GPL-3.0](https://img.shields.io/github/license/nasimul-hasan/open-video-controller?color=0284c7&style=flat-square)](LICENSE)
[![Permissions: storage only](https://img.shields.io/badge/Permissions-storage%20only-30d158?style=flat-square)](extension/manifest.json)

**Ultra-light Liquid Glass HTML5 Video & Audio Controller for Mobile & PC** — available both as a standalone **Firefox MV3 Add-on** (Desktop & Android) and a zero-dependency **Userscript** (`@grant none`).

- 🦊 **Firefox Add-ons (AMO):** https://addons.mozilla.org/firefox/addon/open_video_controller/
- 📜 **GreasyFork Userscript (#547797):** https://greasyfork.org/en/scripts/547797/
- 📄 **License:** GPL-3.0 *(pure speed arbitration modules ported from `igrigorik/videospeed` v0.12.0+ under MIT — see [LICENSE](LICENSE) and [VSC_UPSTREAM_SYNC_MAP.md](VSC_UPSTREAM_SYNC_MAP.md))*

---

## 📸 Preview

<table>
  <tr>
    <td width="66%" valign="top" align="center">
      <img src="docs/screenshots/crystal-pro-ui.png" alt="Crystal Dewdrop Pro Floating Pill and 3-Tab Bento Settings Menu" width="100%" />
      <br />
      <sub><strong>Crystal Dewdrop Pro UI</strong> — Floating Liquid Glass pill + 3-Tab Bento Settings (A–B Loop, Time Markers, 300% Booster, Audio Profiles &amp; Live ETA)</sub>
    </td>
    <td width="34%" valign="top" align="center">
      <img src="docs/screenshots/addon-popup.png" alt="Firefox Add-on Quick Remote Popup and Full-Tab Settings" width="100%" />
      <br />
      <sub><strong>Firefox Add-on UI</strong> — 1-Tap Site Bar, Live Speed Deck, 9 Liquid Glass Themes &amp; Full-Tab Settings Dashboard</sub>
    </td>
  </tr>
</table>

---

## ✨ Key Highlights

- **🧠 Smart Speed Arbitration (TLA+-Verified VSC v0.12.0+ Engine):** Stops sites, ads, and seek events from silently resetting your playback speed (`silentWrite` stops async veto loops; `onUserSeek` prevents false surrender during fast skipping; `AbortSignal.any()` echo-listener cleanup prevents listener leaks), cleanly adopts manual native player speed changes, preserves YouTube's native `2×` press-and-hold without fighting, allows speed shortcuts while player `<input type="range">` seek/volume bars are focused, and catches lazy Web Component Shadow DOM players via `customElements.whenDefined()`.
- **⚡ 120Hz Ultra-Light GPU Architecture & Precision Speed Menu (`0.10× – 16.00×`):** Zero `backdrop-filter` blur anywhere for 6× faster Android menu opens, active-only GPU layer promotion (zero idle GPU memory on Android Firefox), zero background `PerformanceObserver`, `style`-only video mutation tracking, color-coded mirror-symmetric fine controls (`−0.25 | −0.05 | +0.05 | +0.25` in warm amber vs cool sky) with an inline **minimize/expand chevron** that collapses presets into a sleek saved fine-speed bar, 12 uniform 2-decimal presets (`0.50× – 4.00×` in a `3×4` natural grid), `2:1` column-aligned inline `Custom (0.10× – 16.00×) | Set` input, live pill controls while menus stay open (skip or play/pause directly without dismissing, tap outside to close), full-pill drag from any button (with magnetic corner snap), and `lostpointercapture` safety.
- **🧊 Crystal Dewdrop Pro UI + Quick Remote Popup & Full-Tab Settings:** Crystal-clear liquid-glass floating pill (`color-scheme`, `forced-colors` & `prefers-reduced-motion` ready) with auto-fade, single-pass idle-prewarmed translucent Bento Settings menu (with `dvh` mobile viewport support, `Element.checkVisibility()` visibility detection, native `scrollend` settling, `[popover]:popover-open` & `dialog:modal` Top-Layer support, CSS Color 4 modal detection, and zero-polling `MutationObserver` boot), in-place `CSSStyleSheet.replaceSync()` live theme switching across Shadow DOM roots, plus an **ultra-light Quick Remote Popup** (`⏻ ON/OFF`, top-precedence **1-Tap Current Site Bar**, **Live Speed Deck**, and 1-tap section jumpers) paired with a dedicated **Full-Tab Settings Dashboard** (`Add-on Details → Settings` — zero extra permissions, 9 Liquid Glass Themes, 3 dock sizes, Per-Site Rules with pasted-URL auto-extract, native `<dialog>` destructive confirmations, Top-Layer toast notifications, auto-saving Config & Modifier Shortcuts with `field-sizing: content`, Custom CSS, and hardened prototype-safe 7-filter JSON Backup/Restore).
- **📱 Physics Reels & Shorts Engine:** Tracks YouTube Shorts, Facebook Reels, Instagram, X/Twitter, and Reddit feeds smoothly using native `scrollend` settling without blocking native vertical swipes.
- **🎧 0ms Zero-Spike Headphone Safety + Raw 300% Booster + Audio Profiles & Mono:** Instant volume guard prevents sudden 100% volume blasts on video switches (while respecting site mute and keyboard volume); raw un-limited **300% WebAudio Booster** (`latencyHint: 'playback'`, click-free `cancelAndHoldAtTime` ramps, `'interrupted'` recovery, and 15s idle `AudioContext.suspend()` battery saver), session-only **Audio Profiles** (`Voice Clarity`, `Night Mode` dynamic compressor, `Bass Boost`), **Stereo → Mono** downmix, CORS / `302` redirect-taint / `file://` opaque-origin safety, full multi-video cleanup on `Reset All` & site disable, and full **HTML5 `<audio>`** player support (with zero-rAF event-driven A–B Loop).
- **📸 1-Tap Screenshot, True-FPS Frame Step, Smart Rotate, rVFC A–B Loop & Sleep Timer (`15m / 30m / 45m / 60m / End`):** 1-tap PNG video screenshot (`Shift+S`) preserving rotation/mirror/color filters *(note: DRM streams and certain hardware-locked Android Gecko MSE/SABR streams block frame readback at the browser level)*, `requestVideoFrameCallback`-powered true-FPS `−1f / +1f` frame stepping (`,` / `.`) and frame-aligned A–B Loop with instant jump, `50%–300%` Zoom, `90°/270°` Auto-Fit Rotate, Mirror Flip, 1-tap Color Grades + fine filters, Time Markers (`;` / `'`), Live ETA, PiP (with Shadow DOM + `disablePictureInPicture` + Safari fallback), and a Sleep Timer (`15m`, `30m`, `45m`, `60m`, custom `1–600m`, & **End of Video** mode that works on looping Shorts/Reels too).
- **🛡️ 100% Clean, Private & Zero-Monkey-Patch:** `@grant none`, `permissions: ["storage"]` only, zero `innerHTML`/`eval`/`console.*`, zero prototype/`attachShadow`/`history.pushState` monkey-patching, `AbortController` gesture teardown, `pagehide` settings flush, and hardened Symbol-guarded boot & WebExtension bridge.

---

## 👆 Pill Controls & PC Shortcuts

Floating pill layout: `[ ⏪ Rewind | ▶️ Play/Pause | 1.00× Speed | ⏩ Forward | ⚙️ Settings ]` *(drag from anywhere on the pill to reposition; pill buttons stay live even while Speed or Settings menus are open)*

| Control | Tap / Click | Hold / Wheel |
|---|---|---|
| **⏪ Rewind** | Rewind by Skip Step (`10s`) *(works without closing open menus)* | **Hold:** Quick-Skip menu (`−5s` to `−60s`) |
| **▶️ Play / Pause** | Play / Pause / Replay *(works without closing open menus)* | **Hold:** Reset pill to default video corner |
| **⚡ Speed** | Minimizable `3×4` Preset (`0.50×–4.00×`) + color-coded `±0.05/±0.25` Fine + Custom menu | **Hold:** Toggle `1.00× ↔ Fast` · **Wheel (PC):** `±0.05×` (`Shift`: `±0.10×`) |
| **⏩ Forward** | Forward by Skip Step (`10s`) *(works without closing open menus)* | **Hold:** Quick-Skip menu (`+5s` to `+60s`) |
| **⚙️ Settings** | 3-Tab Bento Settings (`Shift+O`) + 1-Tap Camera + Live ETA | **Hold & Release:** Temporary `2.0×` Speed Boost |

**Default PC Keyboard Shortcuts** *(auto-paused inside inputs, nested Shadow DOM inputs & IME composition; customizable in the Firefox Add-on)*:
- `[` / `S` and `]` / `D`: Decrease / Increase speed by `0.10×`
- `\` / `R`: Toggle `1.00×` ↔ last custom speed · `G`: Toggle Fast speed (`1.80×` ↔ `1.00×`)
- `Z` / `X` *(or `←` / `→` outside YouTube)*: Rewind / Forward
- `,` / `.` *(outside YouTube)*: Frame Step `−1f` / `+1f` · `Shift+S`: 1-Tap PNG Screenshot · `Shift+O`: Open / Close Settings Menu
- `;` / `'`: Set Time Marker / Jump to Marker & Return
- `Space` *(outside YouTube)*: Play / Pause · `P`: PiP · `H` / `V`: Hide / Show pill · `Esc`: Close menu

---

## 📁 Repository Structure

```text
open-video-controller/
├── README.md
├── LICENSE                                  # GPL-3.0 + MIT Third-Party Notice (VSC)
├── PROJECT_INSTRUCTIONS.md                  # Architecture map, invariants & handover guide
├── VSC_UPSTREAM_SYNC_MAP.md                 # Upstream VSC v0.12.0 parity map
├── userscript/
│   └── open-video-controller.user.js        # GreasyFork userscript (single source of truth)
├── extension/                               # Firefox MV3 Add-on source
│   ├── manifest.json
│   ├── content.js                           # Exact byte-for-byte copy of userscript
│   ├── addon-tail.js                        # Cross-tab storage sync, site rules, shortcuts, popup bridge
│   ├── addon-themes.js                      # 9 Liquid Glass themes, dock sizes, custom CSS
│   ├── popup.html                           # Ultra-light Quick Remote popup (Power, Site Bar, Speed Deck)
│   ├── popup.js
│   ├── options.html                         # Full-Tab Settings Dashboard (Style, Sites, Config, Keys)
│   ├── options.js
│   └── icon.svg
├── docs/
│   ├── greasyfork-description.html          # GreasyFork HTML description (#547797)
│   └── screenshots/                         # Real UI & Add-on screenshots
└── scripts/
    └── build-addon.sh                       # Syncs content.js, runs static audit & builds release zip
```

---

## 🛠️ Building the Firefox Add-on Locally

```bash
./scripts/build-addon.sh
```

This copies `userscript/open-video-controller.user.js` → `extension/content.js`, checks JS syntax with `node --check`, verifies AMO/security invariants and 3-way SHA-256 parity, and outputs `dist/open-video-controller-<version>.zip`.

---

## 🤝 Contributing & Pull Requests

Pull Requests and bug reports are very welcome! Before opening a PR, please check [PROJECT_INSTRUCTIONS.md](PROJECT_INSTRUCTIONS.md) and keep these core rules intact:

1. **Single Source of Truth:** Edit `userscript/open-video-controller.user.js` (never diverge `extension/content.js`) and run `./scripts/build-addon.sh` so both stay byte-identical.
2. **AMO & Security Safety:** Zero `innerHTML`, `outerHTML`, `eval`, `new Function`, `console.*`, or prototype/`attachShadow`/`history.pushState` monkey-patching; keep `permissions: ["storage"]` only.
3. **120Hz Mobile Performance:** Zero `backdrop-filter` anywhere (pill, menu, or toast), active-only `will-change` during drag, and zero background `PerformanceObserver`.
4. **Upstream VSC Parity:** If touching `SpeedArbiter`, `IntentClassifier`, or `SpeedArbitration`, update [VSC_UPSTREAM_SYNC_MAP.md](VSC_UPSTREAM_SYNC_MAP.md) accordingly.

---

## 👤 Author & Support

- **Author:** Nasimul Hasan Maruf
- **Email:** nh.nasimul@gmail.com
- **GitHub:** https://github.com/nasimul-hasan/open-video-controller
