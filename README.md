# 💎 Open Video Controller (Crystal Pro) — v30.1.10

**Ultra-light Liquid Glass HTML5 Video & Audio Controller for Mobile & PC** — available both as a standalone **Firefox MV3 Add-on** (Desktop & Android) and a zero-dependency **Userscript** (`@grant none`).

- 🦊 **Firefox Add-ons (AMO):** https://addons.mozilla.org/firefox/addon/open_video_controller/
- 📜 **GreasyFork Userscript (#547797):** https://greasyfork.org/en/scripts/547797/
- 📄 **License:** GPL-3.0 *(pure speed arbitration modules ported from `igrigorik/videospeed` v0.11.2 under MIT — see [VSC_UPSTREAM_SYNC_MAP.md](VSC_UPSTREAM_SYNC_MAP.md))*

---

## ✨ Key Highlights

- **🧠 Smart Speed Arbitration (TLA+-Verified VSC v0.11.2 Engine):** Stops sites, ads, and seek events from silently resetting your playback speed, while cleanly adopting manual native player speed changes and preserving YouTube's native `2×` press-and-hold without fighting.
- **⚡ 120Hz GPU-Isolated Glide Speed Slider (`0.10× – 16.00×`):** Instant live audio feedback while sliding, magnetic snap points, zero pill repaint or layout shift mid-slide, and passive touch handling on Android Firefox/Chrome.
- **🧊 Crystal Dewdrop Pro UI + 9 Add-on Themes:** Rimless liquid-glass floating pill with auto-fade, Fullscreen / Shadow DOM / `<dialog>` / Dark Reader precision, plus **9 themes** (`Dewdrop`, `Hydro`, `Prism`, `Vision`, `Obsidian`, `Ceramic`, `Cinema`, `Aurora`, `Classic`), **3 dock sizes**, **Per-Site Rules**, **Per-Site Speed Memory**, **Custom CSS**, **Custom Modifier Shortcuts**, **Live Speed Deck**, and **JSON Backup/Restore** in the Firefox Add-on.
- **📱 Physics Reels & Shorts Engine:** Tracks YouTube Shorts, Facebook Reels, Instagram, X/Twitter, and Reddit feeds smoothly without blocking native vertical swipes.
- **🎧 0ms Zero-Spike Headphone Safety + 300% DRC Audio Booster + Voice Clarity:** Instant volume guard prevents sudden 100% volume blasts on video switches, paired with a WebAudio Dynamic Range Compressor and full **HTML5 `<audio>`** player support.
- **🎛️ Visuals, Markers, A–B Loop & Screen-Off Sleep Timer:** `50%–300%` Zoom, `90°` Rotate, Mirror Flip, 1-tap Color Grades + fine filters, Time Markers (`;` / `'`), A–B Loop, Live ETA, PiP, and a 5-second fade-out Sleep Timer that works on auto-advancing playlists even with the screen off.
- **🛡️ 100% Clean, Private & Zero-Monkey-Patch:** `@grant none`, `permissions: ["storage"]` only, zero `innerHTML`/`eval`/`console.*`, and zero prototype or `attachShadow` overrides.

---

## 👆 Pill Controls & PC Shortcuts

Floating pill layout: `[ ⏪ Rewind | ▶️ Play/Pause | 1.00× Speed | ⏩ Forward | ⚙️ Settings ]`

| Control | Tap / Click | Hold / Slide / Wheel |
|---|---|---|
| **⏪ Rewind** | Rewind by Skip Step (`10s`) | **Hold:** Quick-Skip menu (`−5s` to `−60s`) |
| **▶️ Play / Pause** | Play / Pause / Replay | **Hold:** Reset pill to default video corner |
| **⚡ Speed** | 3-row Preset + Custom Speed menu | **Slide Up/Down:** Live `0.10×–16.00×` Glide · **Wheel:** `±0.05×` (`Shift`: `±0.10×`) · **Hold:** Toggle `1.00× ↔ Fast` |
| **⏩ Forward** | Forward by Skip Step (`10s`) | **Hold:** Quick-Skip menu (`+5s` to `+60s`) |
| **⚙️ Settings** | 3-Tab Bento Settings + Live ETA | **Hold & Release:** Temporary `2.0×` Speed Boost |

**Default PC Keyboard Shortcuts** *(auto-paused inside inputs & IME composition; customizable in the Firefox Add-on)*:
- `[` / `S` and `]` / `D`: Decrease / Increase speed by `0.10×`
- `\` / `R`: Toggle `1.00×` ↔ last custom speed · `G`: Toggle Fast speed (`1.80×` ↔ `1.00×`)
- `Z` / `X` *(or `←` / `→` outside YouTube)*: Rewind / Forward
- `;` / `'`: Set Time Marker / Jump to Marker & Return
- `Space` *(outside YouTube)*: Play / Pause · `P`: PiP · `H` / `V`: Hide / Show pill · `Esc`: Close menu

---

## 📁 Repository Structure

```text
open-video-controller/
├── README.md
├── LICENSE                                  # GPL-3.0
├── PROJECT_INSTRUCTIONS.md                  # Architecture map, invariants & handover guide
├── VSC_UPSTREAM_SYNC_MAP.md                 # Upstream VSC v0.11.2 parity map
├── userscript/
│   └── open-video-controller.user.js        # GreasyFork userscript (single source of truth)
├── extension/                               # Firefox MV3 Add-on source
│   ├── manifest.json
│   ├── content.js                           # Exact byte-for-byte copy of userscript
│   ├── addon-tail.js                        # Cross-tab storage sync, site rules, shortcuts, popup bridge
│   ├── addon-themes.js                      # 9 Liquid Glass themes, dock sizes, custom CSS
│   ├── popup.html
│   ├── popup.js
│   └── icon.svg
├── docs/
│   └── greasyfork-description.html          # GreasyFork HTML description (#547797)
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
2. **AMO & Security Safety:** Zero `innerHTML`, `outerHTML`, `eval`, `new Function`, `console.*`, or prototype/`attachShadow` monkey-patching; keep `permissions: ["storage"]` only.
3. **120Hz Mobile Performance:** Never add `backdrop-filter` to `.mvc-panel` or `.mvc-speed-toast`, and keep the speed HUD isolated for zero layout reflow during sliding.
4. **Upstream VSC Parity:** If touching `SpeedArbiter`, `IntentClassifier`, or `SpeedArbitration`, update [VSC_UPSTREAM_SYNC_MAP.md](VSC_UPSTREAM_SYNC_MAP.md) accordingly.

---

## 👤 Author & Support

- **Author:** Nasimul Hasan Maruf
- **Email:** nh.nasimul@gmail.com
- **GitHub:** https://github.com/nasimul-hasan/open-video-controller
