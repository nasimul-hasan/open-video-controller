(() => {
  'use strict';

  const ctrl = window.__mvcCtrl;
  const api = typeof browser !== 'undefined' ? browser : (typeof chrome !== 'undefined' ? chrome : null);
  const storeApi = api?.storage?.local;
  if (!ctrl || !storeApi || typeof ctrl._getStyles !== 'function') return;

  const DEFAULT_STYLE = { theme: 'dewdrop', dockSize: 'default', skipIcons: 'mono' };
  let curStyle = Object.assign({}, DEFAULT_STYLE);
  let curCustomCss = '';

  const ROOT = '.mvc-ui-wrap,.mvc-menu,.mvc-toast,.mvc-speed-toast';
  const P = '.mvc-ui-wrap .mvc-panel';
  const M = '.mvc-menu.mvc-menu';
  const NO_RIM = '--mvc-rim-op:0;';

  const TINT_PAIRS = {
    dewdrop: ['#fecdd3', '#bae6fd'],
    hydro: ['#fecdd3', '#bae6fd'],
    prism: ['#f9a8d4', '#7dd3fc'],
    vision: ['#fda4af', '#7dd3fc'],
    obsidian: ['#e5c07b', '#fde68a'],
    ceramic: ['#e11d48', '#0284c7'],
    cinema: ['#fb923c', '#fbbf24'],
    aurora: ['#fdba74', '#5eead4'],
    classic: ['#ff6961', '#32d74b']
  };

  /* Extra add-on themes live strictly here (never inside content.js).
     Default 'dewdrop' (Crystal Dewdrop Pro) is built directly into content.js. */
  const THEMES = {
    dewdrop: '',

    hydro: `${ROOT}{` +
      `--mvc-panel-gap:2.5px;--mvc-panel-pad:4.5px 6px;` +
      `--mvc-panel-bg:radial-gradient(115% 75% at 18% -30%,rgba(255,255,255,.24) 0%,rgba(255,255,255,.02) 46%,rgba(8,14,26,.10) 100%),radial-gradient(85% 55% at 84% 130%,rgba(255,244,226,.20) 0%,transparent 58%);` +
      `--mvc-panel-sh:0 12px 30px -6px rgba(0,0,0,.40),0 2px 6px -1px rgba(0,0,0,.20),inset 0 1.8px 3.2px -0.8px rgba(255,255,255,.58),inset 0 -3px 5px -2px rgba(255,255,255,.44),inset 4px 0 5.5px -3px rgba(186,230,253,.42),inset -4px 0 5.5px -3px rgba(254,215,170,.38);` +
      `--mvc-btn-bg:transparent;--mvc-btn-bd:transparent;--mvc-btn-sh:none;` +
      `--mvc-btn-hover-bg:rgba(255,255,255,.15);--mvc-btn-hover-bd:transparent;` +
      `--mvc-play-bg:transparent;--mvc-play-bd:transparent;` +
      `--mvc-spd-bg:rgba(255,255,255,.15);--mvc-spd-bd:transparent;` +
      `--mvc-spd-sh:inset 0 1px 1.2px rgba(255,255,255,.34),inset 0 -1px 1.4px rgba(186,230,253,.18)}`,

    prism: `${ROOT}{` +
      `--mvc-accent:#38bdf8;--mvc-accent-hi:#e0f2fe;--mvc-accent-deep:#6366f1;` +
      `--mvc-panel-bg:radial-gradient(90% 90% at 12% -10%,rgba(56,189,248,.22) 0%,transparent 52%),radial-gradient(90% 90% at 88% 110%,rgba(244,114,182,.18) 0%,transparent 52%),linear-gradient(180deg,rgba(255,255,255,.06) 0%,rgba(8,15,28,.14) 100%);` +
      `--mvc-rim-grad:radial-gradient(50% 120% at 8% 10%,rgba(186,230,253,.92) 0%,rgba(196,181,253,.44) 44%,rgba(255,255,255,.08) 78%),radial-gradient(50% 120% at 92% 90%,rgba(251,207,232,.90) 0%,rgba(125,211,252,.44) 44%,rgba(255,255,255,.06) 78%);` +
      `--mvc-spd-bg:linear-gradient(135deg,rgba(56,189,248,.28) 0%,rgba(168,85,247,.22) 100%);` +
      `--mvc-spd-bd:rgba(224,242,254,.68);` +
      `--mvc-menu-bg:radial-gradient(100% 50% at 15% 0%,rgba(56,189,248,.22) 0%,transparent 58%),radial-gradient(100% 50% at 88% 100%,rgba(244,114,182,.18) 0%,transparent 58%),linear-gradient(168deg,rgba(18,24,42,.56) 0%,rgba(10,14,26,.68) 100%);` +
      `--mvc-speed-bg:radial-gradient(100% 55% at 15% 0%,rgba(56,189,248,.22) 0%,transparent 58%),radial-gradient(100% 55% at 88% 100%,rgba(244,114,182,.18) 0%,transparent 58%),linear-gradient(168deg,rgba(18,24,42,.54) 0%,rgba(10,14,26,.66) 100%)}`,

    vision: `${ROOT}{${NO_RIM}` +
      `--mvc-accent:#38bdf8;--mvc-accent-hi:#7dd3fc;--mvc-accent-deep:#0a84ff;--mvc-cta-fg:#fff;` +
      `--mvc-panel-gap:3.5px;--mvc-panel-pad:4px 5px;` +
      `--mvc-panel-bg:radial-gradient(120% 90% at 20% 0%,rgba(255,255,255,.26) 0%,transparent 58%),linear-gradient(170deg,rgba(38,44,58,.50) 0%,rgba(18,22,32,.60) 55%,rgba(11,14,22,.68) 100%);` +
      `--mvc-panel-rim:.5px solid rgba(255,255,255,.40);` +
      `--mvc-panel-sh:0 12px 32px rgba(0,0,0,.36),0 2px 6px rgba(0,0,0,.22),0 0 0 .5px rgba(15,23,42,.28),inset 0 1px .6px rgba(255,255,255,.74),inset 0 -.6px .8px rgba(255,255,255,.14);` +
      `--mvc-btn-bg:linear-gradient(180deg,rgba(255,255,255,.15) 0%,rgba(255,255,255,.05) 100%);` +
      `--mvc-btn-bd:rgba(255,255,255,.20);` +
      `--mvc-btn-sh:0 1px 3px rgba(0,0,0,.20),inset 0 1px .4px rgba(255,255,255,.46);` +
      `--mvc-play-bg:linear-gradient(180deg,rgba(255,255,255,.23) 0%,rgba(255,255,255,.09) 100%);` +
      `--mvc-play-bd:rgba(255,255,255,.30);` +
      `--mvc-spd-bg:linear-gradient(180deg,rgba(255,255,255,.28) 0%,rgba(125,211,252,.18) 100%);` +
      `--mvc-spd-bd:rgba(255,255,255,.48);` +
      `--mvc-spd-sh:0 2px 6px rgba(0,0,0,.22),inset 0 1px .6px rgba(255,255,255,.80),inset 0 -.5px .5px rgba(0,0,0,.16);` +
      `--mvc-icon-sh:drop-shadow(0 1px 1.8px rgba(0,0,0,.66));--mvc-txt-sh:0 1px 2px rgba(0,0,0,.64);` +
      `--mvc-menu-bg:radial-gradient(120% 55% at 20% 0%,rgba(255,255,255,.14) 0%,transparent 62%),linear-gradient(168deg,rgba(32,38,50,.82) 0%,rgba(18,22,30,.88) 54%,rgba(11,14,20,.92) 100%);` +
      `--mvc-menu-bd:.5px solid rgba(255,255,255,.30);` +
      `--mvc-speed-bg:radial-gradient(115% 65% at 20% 0%,rgba(255,255,255,.20) 0%,transparent 60%),linear-gradient(168deg,rgba(34,40,54,.68) 0%,rgba(18,22,32,.76) 55%,rgba(11,14,22,.84) 100%);` +
      `--mvc-speed-bd:.5px solid rgba(255,255,255,.38)}`,

    obsidian: `${ROOT}{${NO_RIM}` +
      `--mvc-accent:#e5c07b;--mvc-accent-hi:#fde68a;--mvc-accent-deep:#b48332;--mvc-cta-fg:#18140d;` +
      `--mvc-accent-subtle:rgba(229,192,123,.22);--mvc-accent-border:rgba(243,210,140,.54);` +
      `--mvc-mint:#34d399;--mvc-text:#fafaf9;--mvc-muted:rgba(214,211,209,.70);` +
      `--mvc-solid-fill:linear-gradient(180deg,#fef3c7 0%,#e5c07b 100%);--mvc-solid-bd:rgba(254,243,199,.90);--mvc-text-on-solid:#18140d;` +
      `--mvc-panel-gap:3.5px;--mvc-panel-pad:4px 4.5px;` +
      `--mvc-panel-bg:radial-gradient(110% 80% at 20% 0%,rgba(243,210,140,.14) 0%,transparent 55%),linear-gradient(170deg,rgba(28,28,32,.76) 0%,rgba(15,15,18,.84) 55%,rgba(10,10,12,.90) 100%);` +
      `--mvc-panel-rim:.5px solid rgba(229,192,123,.34);` +
      `--mvc-panel-sh:0 14px 34px rgba(0,0,0,.52),0 0 0 .5px rgba(0,0,0,.40),inset 0 1px .5px rgba(254,243,199,.42),inset 0 -.6px .8px rgba(0,0,0,.35);` +
      `--mvc-btn-bg:linear-gradient(180deg,rgba(255,255,255,.08) 0%,rgba(255,255,255,.02) 100%);` +
      `--mvc-btn-bd:rgba(229,192,123,.20);` +
      `--mvc-play-bg:linear-gradient(180deg,rgba(229,192,123,.20) 0%,rgba(229,192,123,.06) 100%);` +
      `--mvc-play-bd:rgba(229,192,123,.38);` +
      `--mvc-spd-bg:linear-gradient(180deg,rgba(229,192,123,.28) 0%,rgba(161,115,44,.22) 100%);` +
      `--mvc-spd-bd:rgba(243,210,140,.58);--mvc-spd-fg:#fef3c7;` +
      `--mvc-menu-bg:radial-gradient(120% 50% at 20% 0%,rgba(229,192,123,.10) 0%,transparent 58%),linear-gradient(168deg,rgba(24,24,28,.88) 0%,rgba(13,13,16,.94) 100%);` +
      `--mvc-menu-bd:.5px solid rgba(229,192,123,.28);` +
      `--mvc-speed-bg:radial-gradient(115% 55% at 20% 0%,rgba(229,192,123,.12) 0%,transparent 58%),linear-gradient(168deg,rgba(24,24,28,.82) 0%,rgba(13,13,16,.90) 100%);` +
      `--mvc-speed-bd:.5px solid rgba(229,192,123,.32);` +
      `--mvc-card-bg:rgba(255,255,255,.04);--mvc-card-bd:rgba(229,192,123,.14);` +
      `--mvc-tab-active-bg:linear-gradient(180deg,rgba(229,192,123,.32) 0%,rgba(161,115,44,.24) 100%);` +
      `--mvc-toast-bg:linear-gradient(170deg,rgba(24,24,28,.88) 0%,rgba(12,12,15,.94) 100%);` +
      `--mvc-hud-bg:linear-gradient(170deg,rgba(24,24,28,.84) 0%,rgba(12,12,15,.92) 100%);--mvc-hud-fg:#fef3c7}`,

    ceramic: `${ROOT}{${NO_RIM}` +
      `--mvc-accent:#0284c7;--mvc-accent-hi:#0369a1;--mvc-accent-deep:#0369a1;--mvc-cta-fg:#ffffff;` +
      `--mvc-accent-subtle:rgba(2,132,199,.14);--mvc-accent-border:rgba(2,132,199,.42);` +
      `--mvc-mint:#16a34a;--mvc-text:#0f172a;--mvc-muted:#475569;` +
      `--mvc-solid-fill:linear-gradient(180deg,#0284c7 0%,#0369a1 100%);--mvc-solid-bd:#0369a1;--mvc-text-on-solid:#ffffff;` +
      `--mvc-panel-gap:3.5px;--mvc-panel-pad:4px 4.5px;` +
      `--mvc-panel-bg:radial-gradient(120% 90% at 20% 0%,rgba(255,255,255,.95) 0%,rgba(241,245,249,.82) 100%);` +
      `--mvc-panel-rim:.5px solid rgba(255,255,255,.92);--mvc-toast-rim:.5px solid rgba(15,23,42,.14);` +
      `--mvc-panel-sh:0 0 0 .75px rgba(15,23,42,.18),0 12px 30px rgba(15,23,42,.20),inset 0 1px .6px #ffffff;` +
      `--mvc-btn-bg:linear-gradient(180deg,rgba(255,255,255,.78) 0%,rgba(226,232,240,.52) 100%);` +
      `--mvc-btn-bd:rgba(15,23,42,.12);--mvc-btn-sh:0 1px 2px rgba(15,23,42,.10),inset 0 1px 0 #ffffff;` +
      `--mvc-btn-hover-bg:rgba(255,255,255,.95);--mvc-btn-hover-bd:rgba(2,132,199,.38);` +
      `--mvc-play-bg:linear-gradient(180deg,#ffffff 0%,#e2e8f0 100%);--mvc-play-bd:rgba(15,23,42,.16);` +
      `--mvc-spd-bg:linear-gradient(180deg,#0284c7 0%,#0369a1 100%);--mvc-spd-bd:#0369a1;` +
      `--mvc-spd-sh:0 2px 8px rgba(2,132,199,.30),inset 0 1px .4px rgba(255,255,255,.45);--mvc-spd-fg:#ffffff;` +
      `--mvc-rw:#0f172a;--mvc-fw:#0f172a;--mvc-icon-sh:none;--mvc-txt-sh:none;` +
      `--mvc-menu-bg:linear-gradient(168deg,rgba(255,255,255,.88) 0%,rgba(241,245,249,.94) 100%);` +
      `--mvc-menu-bd:.5px solid rgba(15,23,42,.16);` +
      `--mvc-menu-sh:0 22px 50px rgba(15,23,42,.24),0 0 0 .5px rgba(15,23,42,.12),inset 0 1px 0 #ffffff;` +
      `--mvc-speed-bg:linear-gradient(168deg,rgba(255,255,255,.86) 0%,rgba(241,245,249,.92) 100%);` +
      `--mvc-speed-bd:.5px solid rgba(15,23,42,.16);` +
      `--mvc-card-bg:rgba(255,255,255,.68);--mvc-card-bd:rgba(15,23,42,.10);` +
      `--mvc-well-bg:rgba(15,23,42,.08);--mvc-well-bd:rgba(15,23,42,.10);` +
      `--mvc-ctrl-bg:rgba(255,255,255,.84);--mvc-ctrl-hover:#ffffff;--mvc-ctrl-bd:rgba(15,23,42,.14);` +
      `--mvc-tab-active-bg:#ffffff;--mvc-tab-active-fg:#0f172a;` +
      `--mvc-inp-bg:#ffffff;--mvc-opt-bg:#ffffff;--mvc-opt-fg:#0f172a;` +
      `--mvc-track-bg:rgba(15,23,42,.16);--mvc-thumb-bg:#ffffff;--mvc-sw-off:rgba(15,23,42,.22);` +
      `--mvc-toast-bg:rgba(255,255,255,.94);--mvc-hud-bg:rgba(255,255,255,.94);--mvc-hud-fg:#0f172a;--mvc-snap-fg:#b45309;--mvc-snap-bd:rgba(217,119,6,.76);` +
      `--mvc-danger-fg:#be123c;--mvc-danger-bg:rgba(225,29,72,.10);--mvc-danger-bd:rgba(225,29,72,.28);` +
      `--mvc-skip-rw-bg:rgba(255,241,242,.92);--mvc-skip-fw-bg:rgba(240,249,255,.92);` +
      `--mvc-skip-rw-fg:#be123c;--mvc-skip-fw-fg:#0369a1}` +
      `${M} button.mvc-btn-mint{color:#fff}` +
      `.mvc-speed-toast{text-shadow:none;box-shadow:0 6px 12px rgba(15,23,42,.18),0 0 0 .75px rgba(15,23,42,.14)}`,

    cinema: `${ROOT}{${NO_RIM}` +
      `--mvc-accent:#f59e0b;--mvc-accent-hi:#fcd34d;--mvc-accent-deep:#d97706;--mvc-cta-fg:#181104;` +
      `--mvc-accent-subtle:rgba(245,158,11,.20);--mvc-accent-border:rgba(252,211,77,.52);` +
      `--mvc-mint:#22c55e;--mvc-text:#f4f4f5;--mvc-muted:rgba(161,161,170,.82);` +
      `--mvc-solid-fill:linear-gradient(180deg,#fcd34d 0%,#f59e0b 100%);--mvc-solid-bd:rgba(253,230,138,.88);--mvc-text-on-solid:#181104;` +
      `--mvc-r-pill:14px;--mvc-r-pbtn:10px;--mvc-r-menu:18px;--mvc-r-speed:16px;--mvc-r-card:12px;--mvc-r-ctrl:9px;--mvc-r-item:9px;--mvc-r-track:10px;--mvc-r-seg:8px;` +
      `--mvc-panel-gap:3.5px;--mvc-panel-pad:4px 4.5px;` +
      `--mvc-panel-bg:linear-gradient(180deg,rgba(28,28,31,.76) 0%,rgba(16,16,18,.86) 100%);` +
      `--mvc-panel-rim:.5px solid rgba(255,255,255,.20);` +
      `--mvc-panel-sh:0 14px 36px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.20);` +
      `--mvc-btn-bg:rgba(255,255,255,.06);--mvc-btn-bd:rgba(255,255,255,.10);--mvc-btn-sh:none;` +
      `--mvc-play-bg:rgba(255,255,255,.11);--mvc-play-bd:rgba(255,255,255,.18);` +
      `--mvc-spd-bg:linear-gradient(180deg,rgba(245,158,11,.26) 0%,rgba(180,83,9,.22) 100%);` +
      `--mvc-spd-bd:rgba(252,211,77,.50);--mvc-spd-fg:#fef3c7;` +
      `--mvc-menu-bg:linear-gradient(175deg,rgba(24,24,27,.90) 0%,rgba(12,12,14,.95) 100%);` +
      `--mvc-menu-bd:.5px solid rgba(255,255,255,.16);` +
      `--mvc-speed-bg:linear-gradient(175deg,rgba(24,24,27,.86) 0%,rgba(12,12,14,.92) 100%);` +
      `--mvc-speed-bd:.5px solid rgba(255,255,255,.20);` +
      `--mvc-card-bg:rgba(255,255,255,.035);--mvc-card-bd:rgba(255,255,255,.10);` +
      `--mvc-tab-active-bg:rgba(245,158,11,.28);` +
      `--mvc-toast-bg:rgba(18,18,21,.90);--mvc-hud-bg:rgba(18,18,21,.86);--mvc-hud-fg:#fcd34d}`,

    aurora: `${ROOT}{${NO_RIM}` +
      `--mvc-accent:#2dd4bf;--mvc-accent-hi:#99f6e4;--mvc-accent-deep:#0d9488;--mvc-cta-fg:#042420;` +
      `--mvc-accent-subtle:rgba(45,212,191,.24);--mvc-accent-border:rgba(153,246,228,.62);` +
      `--mvc-mint:#2dd4bf;--mvc-text:#f0fdfa;--mvc-muted:rgba(204,251,241,.74);` +
      `--mvc-solid-fill:linear-gradient(135deg,#99f6e4 0%,#2dd4bf 100%);--mvc-solid-bd:rgba(204,251,241,.88);--mvc-text-on-solid:#042420;` +
      `--mvc-panel-gap:3.5px;--mvc-panel-pad:4px 4.5px;` +
      `--mvc-panel-bg:radial-gradient(110% 80% at 18% 0%,rgba(45,212,191,.30) 0%,transparent 56%),radial-gradient(95% 80% at 88% 100%,rgba(251,146,60,.24) 0%,transparent 60%),linear-gradient(165deg,rgba(14,32,42,.56) 0%,rgba(9,19,28,.66) 100%);` +
      `--mvc-panel-rim:.5px solid rgba(153,246,228,.48);` +
      `--mvc-panel-sh:0 12px 30px -4px rgba(4,16,24,.46),inset 0 1.4px .8px rgba(204,251,241,.78),inset 0 -1.2px 1.4px rgba(254,215,170,.36);` +
      `--mvc-btn-bg:radial-gradient(circle at 50% 20%,rgba(204,251,241,.18) 0%,rgba(8,20,28,.22) 100%);` +
      `--mvc-btn-bd:rgba(153,246,228,.34);` +
      `--mvc-play-bg:radial-gradient(circle at 50% 20%,rgba(204,251,241,.28) 0%,rgba(13,148,136,.18) 100%);` +
      `--mvc-play-bd:rgba(153,246,228,.48);` +
      `--mvc-spd-bg:linear-gradient(135deg,rgba(45,212,191,.32) 0%,rgba(14,116,144,.32) 100%);` +
      `--mvc-spd-bd:rgba(153,246,228,.64);--mvc-spd-fg:#ccfbf1;` +
      `--mvc-menu-bg:radial-gradient(110% 45% at 15% 0%,rgba(45,212,191,.20) 0%,transparent 60%),radial-gradient(100% 45% at 90% 100%,rgba(251,146,60,.16) 0%,transparent 60%),linear-gradient(170deg,rgba(12,26,36,.76) 0%,rgba(8,16,24,.84) 100%);` +
      `--mvc-menu-bd:.5px solid rgba(153,246,228,.40);` +
      `--mvc-speed-bg:radial-gradient(110% 50% at 18% 0%,rgba(45,212,191,.22) 0%,transparent 60%),radial-gradient(95% 50% at 88% 100%,rgba(251,146,60,.16) 0%,transparent 60%),linear-gradient(170deg,rgba(12,26,36,.72) 0%,rgba(8,16,24,.82) 100%);` +
      `--mvc-speed-bd:.5px solid rgba(153,246,228,.44);` +
      `--mvc-card-bg:rgba(8,20,28,.34);--mvc-card-bd:rgba(153,246,228,.20);` +
      `--mvc-tab-active-bg:linear-gradient(135deg,rgba(45,212,191,.44) 0%,rgba(13,148,136,.36) 100%);` +
      `--mvc-skip-rw-bg:linear-gradient(170deg,rgba(62,32,20,.78) 0%,rgba(28,14,10,.86) 100%);--mvc-skip-rw-fg:#ffedd5;` +
      `--mvc-skip-fw-bg:linear-gradient(170deg,rgba(14,52,48,.78) 0%,rgba(8,26,24,.86) 100%);--mvc-skip-fw-fg:#ccfbf1;` +
      `--mvc-toast-bg:linear-gradient(165deg,rgba(14,30,40,.84) 0%,rgba(8,16,24,.90) 100%);` +
      `--mvc-hud-bg:linear-gradient(165deg,rgba(14,30,40,.80) 0%,rgba(8,18,26,.88) 100%);--mvc-hud-fg:#99f6e4}`,

    classic: `${ROOT}{${NO_RIM}` +
      `--mvc-accent:#38bdf8;--mvc-accent-hi:#70d7ff;--mvc-accent-deep:#0a58b4;` +
      `--mvc-r-pill:19px;--mvc-r-pbtn:15px;--mvc-r-menu:20px;--mvc-r-speed:19px;--mvc-r-card:14px;--mvc-r-ctrl:10px;--mvc-r-item:10px;--mvc-r-track:12px;--mvc-r-seg:9px;` +
      `--mvc-panel-gap:3.5px;--mvc-panel-pad:4px 4.5px;` +
      `--mvc-panel-bg:linear-gradient(165deg,rgba(255,255,255,.20) 0%,rgba(28,32,42,.36) 52%,rgba(12,14,20,.48) 100%);` +
      `--mvc-panel-rim:.5px solid rgba(255,255,255,.48);` +
      `--mvc-btn-bg:rgba(255,255,255,.10);--mvc-btn-bd:rgba(255,255,255,.24);` +
      `--mvc-play-bg:rgba(255,255,255,.16);--mvc-play-bd:rgba(255,255,255,.34);` +
      `--mvc-spd-bg:linear-gradient(180deg,rgba(56,189,248,.18) 0%,rgba(10,88,180,.36) 100%);` +
      `--mvc-spd-bd:rgba(125,218,255,.46);--mvc-spd-fg:#70d7ff}`
  };

  const SIZES = {
    compact: `${ROOT}{--mvc-btn-w:30px;--mvc-btn-h:26px;--mvc-spd-minw:44px;--mvc-spd-fs:11.5px;--mvc-panel-gap:2px;--mvc-panel-pad:3px 4.5px}${P} button.mvc-btn svg{width:15px!important;height:15px!important}`,
    default: '',
    large: `${ROOT}{--mvc-btn-w:42px;--mvc-btn-h:36px;--mvc-spd-minw:56px;--mvc-spd-fs:13.5px;--mvc-panel-gap:4px;--mvc-panel-pad:5px 7px}${P} button.mvc-btn svg{width:19px!important;height:19px!important}`
  };

  const preprocessDomainCSS = (css, hostname = location.hostname) => {
    if (typeof css !== 'string' || !css.trim()) return '';
    const norm = hostname.replace(/^www\./, '').toLowerCase();
    const matchesDomain = rawDom => {
      const d = String(rawDom || '').trim().replace(/^www\./, '').toLowerCase();
      return Boolean(d && (norm === d || norm.endsWith('.' + d)));
    };
    const rx = /:root\[style\*='--(?:mvc|vsc)-domain:\s*"([^"]+)"'\]([^{]*)\{/g;
    let out = '', pos = 0, m;
    while ((m = rx.exec(css))) {
      out += css.slice(pos, m.index);
      const bodyStart = rx.lastIndex;
      let depth = 1, i = bodyStart;
      while (i < css.length && depth > 0) {
        const ch = css[i];
        if (ch === '{') depth++;
        else if (ch === '}') depth--;
        i++;
      }
      if (depth !== 0) {
        out += css.slice(m.index);
        pos = css.length;
        break;
      }
      const body = css.slice(bodyStart, i - 1);
      if (matchesDomain(m[1])) {
        out += `${m[2].trim() || ':root'}{${body}}`;
      }
      pos = i;
      rx.lastIndex = i;
    }
    if (pos < css.length) out += css.slice(pos);
    return out;
  };

  const buildExtraCss = () => {
    const parts = [];
    const t = curStyle.theme in THEMES ? curStyle.theme : 'dewdrop';
    const sz = curStyle.dockSize in SIZES ? curStyle.dockSize : 'default';
    if (THEMES[t]) parts.push(THEMES[t]);
    if (SIZES[sz]) parts.push(SIZES[sz]);
    if (curStyle.skipIcons === 'tint') {
      const [rw, fw] = TINT_PAIRS[t] || TINT_PAIRS.dewdrop;
      parts.push(`${ROOT}{--mvc-rw:${rw};--mvc-fw:${fw}}`);
    }
    const userCss = preprocessDomainCSS(curCustomCss);
    if (userCss.trim()) parts.push(userCss);
    return parts.join('\n');
  };

  const origGetStyles = ctrl._getStyles.bind(ctrl);
  ctrl._getStyles = () => {
    const extra = buildExtraCss();
    return extra ? `${origGetStyles()}\n${extra}` : origGetStyles();
  };

  const refreshStyles = () => {
    const oldSheet = ctrl._sharedSheet;
    if (oldSheet && document.adoptedStyleSheets) {
      try { document.adoptedStyleSheets = document.adoptedStyleSheets.filter(s => s !== oldSheet); } catch {}
    }
    document.getElementById('mvc-styles')?.remove();
    const fsRoot = ctrl._fsLayer?.getRootNode?.();
    if (fsRoot && fsRoot !== document) {
      if (oldSheet && fsRoot.adoptedStyleSheets) {
        try { fsRoot.adoptedStyleSheets = fsRoot.adoptedStyleSheets.filter(s => s !== oldSheet); } catch {}
      }
      fsRoot.querySelector?.('#mvc-styles')?.remove();
    }
    const wrapRoot = ctrl.ui?.wrap?.getRootNode?.();
    if (wrapRoot && wrapRoot !== document && wrapRoot !== fsRoot) {
      if (oldSheet && wrapRoot.adoptedStyleSheets) {
        try { wrapRoot.adoptedStyleSheets = wrapRoot.adoptedStyleSheets.filter(s => s !== oldSheet); } catch {}
      }
      wrapRoot.querySelector?.('#mvc-styles')?.remove();
    }
    ctrl._sharedSheet = null;
    if (ctrl.isUIBuilt) {
      ctrl.injectStyles();
      if (ctrl._fsLayer?.isConnected) ctrl.ensureContainerStyles(ctrl._fsLayer);
      if (ctrl.ui?.wrap?.isConnected) ctrl.ensureContainerStyles(ctrl.ui.wrap);
      ctrl._panelMeasured = false;
      if (ctrl.activeVideo) ctrl.positionOnVideo();
    }
  };

  const applyStyleAndCss = (nextStyle, nextCss) => {
    let changed = false;
    if (nextStyle && typeof nextStyle === 'object') {
      const rawTheme = nextStyle.theme === 'bubbles' ? 'dewdrop' : nextStyle.theme;
      const merged = {
        theme: (typeof rawTheme === 'string' && rawTheme in THEMES) ? rawTheme : 'dewdrop',
        dockSize: (typeof nextStyle.dockSize === 'string' && nextStyle.dockSize in SIZES) ? nextStyle.dockSize : 'default',
        skipIcons: nextStyle.skipIcons === 'tint' ? 'tint' : 'mono'
      };
      if (merged.theme !== curStyle.theme || merged.dockSize !== curStyle.dockSize || merged.skipIcons !== curStyle.skipIcons) {
        curStyle = merged;
        changed = true;
      }
    }
    if (nextCss !== undefined) {
      const cleanCss = typeof nextCss === 'string' ? nextCss.slice(0, 32768) : '';
      if (cleanCss !== curCustomCss) {
        curCustomCss = cleanCss;
        changed = true;
      }
    }
    if (changed) refreshStyles();
  };

  try {
    const p = storeApi.get(['mvc_addon_style', 'mvc_addon_custom_css']);
    if (p && typeof p.then === 'function') {
      p.then(res => applyStyleAndCss(res?.mvc_addon_style, res?.mvc_addon_custom_css), () => {});
    } else {
      storeApi.get(['mvc_addon_style', 'mvc_addon_custom_css'], res => applyStyleAndCss(res?.mvc_addon_style, res?.mvc_addon_custom_css));
    }
  } catch {}

  if (api?.storage?.onChanged) {
    api.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local' && area) return;
      const hasStyle = Boolean(changes.mvc_addon_style);
      const hasCss = Boolean(changes.mvc_addon_custom_css);
      if (hasStyle || hasCss) {
        applyStyleAndCss(
          hasStyle ? changes.mvc_addon_style.newValue : undefined,
          hasCss ? (changes.mvc_addon_custom_css.newValue || '') : undefined
        );
      }
    });
  }
})();
