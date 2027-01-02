(function () {
  'use strict';

  const extApi = globalThis.browser ?? globalThis.chrome;
  const storeApi = extApi?.storage?.local;
  const APP_VER = (() => {
    try { return extApi?.runtime?.getManifest?.()?.version || '30.2.8'; } catch { return '30.2.8'; }
  })();

  const DEFAULT_CONFIG = {
    MIN_VIDEO_AREA: 19600,
    EDGE: 12,
    DEFAULT_RIGHT_OFFSET: 30,
    REELS_BOTTOM_OFFSET: 82,
    CORNER_SNAP_DIST: 42,
    MAX_Z_INDEX: 2147483647,
    UI_FADE_TIMEOUT: 3200,
    UI_FADE_OPACITY: 0.22,
    LONG_PRESS_DURATION_MS: 280,
    LONG_PRESS_VIBRATE_MS: 12,
    DRAG_THRESHOLD: 7,
    DEFAULT_SPEEDS: [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 2.75, 3, 3.5, 4],
    DEFAULT_SKIP_DURATIONS: [5, 10, 15, 30, 60],
    DEFAULT_SLEEPS: [15, 30, 45, 60],
    MUTATION_DEBOUNCE_MS: 250,
    STORAGE_DEBOUNCE_MS: 250,
    VISIBILITY_GUARDIAN_DELAY: 200
  };

  const ARRAY_KEYS = new Set(['DEFAULT_SPEEDS', 'DEFAULT_SKIP_DURATIONS', 'DEFAULT_SLEEPS']);
  const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

  const CONFIG_BOUNDS = {
    MIN_VIDEO_AREA: [100, 1000000],
    EDGE: [0, 120],
    DEFAULT_RIGHT_OFFSET: [0, 200],
    REELS_BOTTOM_OFFSET: [0, 300],
    CORNER_SNAP_DIST: [0, 200],
    MAX_Z_INDEX: [1000, 2147483647],
    UI_FADE_TIMEOUT: [300, 60000],
    UI_FADE_OPACITY: [0.05, 1],
    LONG_PRESS_DURATION_MS: [100, 2000],
    LONG_PRESS_VIBRATE_MS: [0, 100],
    DRAG_THRESHOLD: [2, 50],
    MUTATION_DEBOUNCE_MS: [50, 2000],
    STORAGE_DEBOUNCE_MS: [50, 2000],
    VISIBILITY_GUARDIAN_DELAY: [50, 2000]
  };

  const ARRAY_BOUNDS = {
    DEFAULT_SPEEDS: [0.1, 16],
    DEFAULT_SKIP_DURATIONS: [1, 600],
    DEFAULT_SLEEPS: [1, 600]
  };

  const DEFAULT_KEYS = {
    speedDown: '[', speedDownAlt: 's',
    speedUp: ']', speedUpAlt: 'd',
    speedReset: 'r', speedResetAlt: '\\',
    fastSpeed: 'g', fastSpeedAlt: 'None',
    skipBack: 'z', skipBackAlt: 'ArrowLeft',
    skipForward: 'x', skipForwardAlt: 'ArrowRight',
    setMark: ';', setMarkAlt: 'None',
    jumpMark: "'", jumpMarkAlt: 'None',
    playPause: 'Space', playPauseAlt: 'None',
    pip: 'p', pipAlt: 'None',
    hideUI: 'h', hideUIAlt: 'v',
    openSettings: 'Shift+o', openSettingsAlt: 'None',
    volUp: 'None', volUpAlt: 'None',
    volDown: 'None', volDownAlt: 'None',
    mute: 'None', muteAlt: 'None',
    screenshot: 'Shift+s', screenshotAlt: 'None',
    frameBack: ',', frameBackAlt: 'None',
    frameFwd: '.', frameFwdAlt: 'None'
  };

  const DEFAULT_STYLE = {
    theme: 'dewdrop',
    dockSize: 'default',
    skipIcons: 'mono'
  };

  const DEFAULT_SITE_RULES = [
    { pattern: 'imgur.com', enabled: false, speed: null },
    { pattern: 'teams.microsoft.com', enabled: false, speed: null },
    { pattern: 'meet.google.com', enabled: false, speed: null }
  ];

  const DEFAULT_CORE = {
    selfCorrect: true,
    rememberSpeed: true,
    audioSupport: true,
    startHidden: false,
    defaultSpeed: 1.0,
    preferredSpeed: 1.8
  };

  const cloneDefaultRules = () => (typeof structuredClone === 'function'
    ? structuredClone(DEFAULT_SITE_RULES)
    : DEFAULT_SITE_RULES.map(r => ({ ...r })));

  let currentStyle = { ...DEFAULT_STYLE };
  let addonEnabled = true;
  let exclusiveKeys = false;
  let speedScope = 'site';
  let volScope = 'global';
  let activeSite = null;
  let siteRules = cloneDefaultRules();
  let coreState = { ...DEFAULT_CORE };
  let savedSpeedCount = 0;
  let savedVolCount = 0;
  let savedCustomCss = '';

  const tabsBar = document.querySelector('.tabs');
  const tabStyleBtn = document.getElementById('tabStyleBtn');
  const tabSitesBtn = document.getElementById('tabSitesBtn');
  const tabConfigBtn = document.getElementById('tabConfigBtn');
  const tabKeysBtn = document.getElementById('tabKeysBtn');
  const secStyle = document.getElementById('secStyle');
  const secSites = document.getElementById('secSites');
  const secConfig = document.getElementById('secConfig');
  const secKeys = document.getElementById('secKeys');
  const statusMsg = document.getElementById('statusMsg');
  const confirmDialog = document.getElementById('confirmDialog');
  const confirmTitle = document.getElementById('confirmTitle');
  const confirmDesc = document.getElementById('confirmDesc');
  const confirmCancelBtn = document.getElementById('confirmCancelBtn');
  const confirmOkBtn = document.getElementById('confirmOkBtn');
  const versionBadge = document.getElementById('versionBadge');
  const disableArrowsBtn = document.getElementById('disableArrowsBtn');
  const powerToggleBtn = document.getElementById('powerToggleBtn');
  const currentSiteBar = document.getElementById('currentSiteBar');
  const curSiteHost = document.getElementById('curSiteHost');
  const curSiteRate = document.getElementById('curSiteRate');
  const curSiteToggleBtn = document.getElementById('curSiteToggleBtn');
  const curSitePinBtn = document.getElementById('curSitePinBtn');
  const customCssInput = document.getElementById('customCssInput');
  const addRuleForm = document.getElementById('addRuleForm');
  const newRulePattern = document.getElementById('newRulePattern');
  const newRuleMode = document.getElementById('newRuleMode');
  const newRuleSpeed = document.getElementById('newRuleSpeed');
  const siteRulesList = document.getElementById('siteRulesList');
  const siteMemSummary = document.getElementById('siteMemSummary');
  const clearSiteMemoryBtn = document.getElementById('clearSiteMemoryBtn');
  const swExclusive = document.getElementById('sw_exclusiveKeys');

  if (versionBadge) versionBadge.textContent = `v${APP_VER}`;

  let statusTimer = null;
  const showStatus = (text, isErr = false) => {
    if (!statusMsg) return;
    clearTimeout(statusTimer);
    statusMsg.classList.toggle('err', Boolean(isErr));
    if (typeof statusMsg.showPopover === 'function') {
      try { if (!statusMsg.matches(':popover-open')) statusMsg.showPopover(); } catch {}
    }
    statusMsg.textContent = text;
    statusMsg.classList.add('show');
    statusTimer = setTimeout(() => {
      statusMsg.classList.remove('show');
      if (typeof statusMsg.hidePopover === 'function') {
        try { if (statusMsg.matches(':popover-open')) statusMsg.hidePopover(); } catch {}
      }
      statusMsg.textContent = '';
    }, 2400);
  };

  let pendingConfirmResolve = null;
  const confirmAction = ({ title, desc, confirmLabel = 'Confirm', tone = 'danger' }) => {
    if (!confirmDialog || typeof confirmDialog.showModal !== 'function') return Promise.resolve(true);
    if (confirmDialog.open) confirmDialog.close('cancel');
    if (confirmTitle) confirmTitle.textContent = title;
    if (confirmDesc) confirmDesc.textContent = desc;
    if (confirmOkBtn) {
      confirmOkBtn.textContent = confirmLabel;
      confirmOkBtn.className = 'btn ' + (tone === 'warn' ? 'btn-warn' : 'btn-danger');
    }
    return new Promise(resolve => {
      pendingConfirmResolve = resolve;
      confirmDialog.returnValue = '';
      confirmDialog.showModal();
      confirmCancelBtn?.focus();
    });
  };
  confirmDialog?.addEventListener('close', () => {
    const res = pendingConfirmResolve;
    pendingConfirmResolve = null;
    if (res) res(confirmDialog.returnValue === 'confirm');
  });
  confirmDialog?.addEventListener('click', e => {
    if (e.target === confirmDialog) confirmDialog.close('cancel');
  });

  const storageGet = async keys => {
    if (!storeApi?.get) return {};
    try { return (await storeApi.get(keys)) || {}; } catch { return {}; }
  };

  const storageSet = async obj => {
    if (!storeApi?.set) return false;
    try { await storeApi.set(obj); return true; } catch { return false; }
  };

  const storageRemove = async keys => {
    if (!storeApi?.remove) return;
    try { await storeApi.remove(keys); } catch {}
  };

  const parseJsonSafe = (raw, fallback) => {
    if (raw === undefined || raw === null) return fallback;
    if (typeof raw !== 'string') return raw;
    try { return JSON.parse(raw); } catch { return fallback; }
  };

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const clampConfigVal = (k, n) => {
    const b = CONFIG_BOUNDS[k];
    return b ? clamp(n, b[0], b[1]) : n;
  };
  const sanitizeConfigArray = (k, rawArr) => {
    const [lo, hi] = ARRAY_BOUNDS[k] || [0.1, 600];
    const clean = (Array.isArray(rawArr) ? rawArr : [])
      .filter(n => Number.isFinite(n) && n > 0)
      .slice(0, 24)
      .map(n => clamp(Math.round(n * 100) / 100, lo, hi));
    return clean.length > 0 ? clean : DEFAULT_CONFIG[k];
  };

  const OLD_STOCK_SPEEDS = new Set(['0.75,1,1.25,1.5,1.75,2,2.5,3', '0.5,0.75,1,1.25,1.5,1.75,2,2.5,3']);
  const normalizeAddonConfig = raw => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return { cfg: { ...DEFAULT_CONFIG }, migrated: false };
    }
    const isLegacy = Object.keys(raw).some(k => !Object.hasOwn(DEFAULT_CONFIG, k));
    const out = {};
    Object.keys(DEFAULT_CONFIG).forEach(k => {
      if (!Object.hasOwn(raw, k)) {
        out[k] = Array.isArray(DEFAULT_CONFIG[k]) ? [...DEFAULT_CONFIG[k]] : DEFAULT_CONFIG[k];
      } else if (ARRAY_KEYS.has(k)) {
        const arr = Array.isArray(raw[k]) ? raw[k].map(Number) : [];
        const clean = sanitizeConfigArray(k, arr);
        if (isLegacy && k === 'DEFAULT_SPEEDS' && OLD_STOCK_SPEEDS.has(clean.join(','))) {
          out[k] = [...DEFAULT_CONFIG.DEFAULT_SPEEDS];
        } else if (isLegacy && k === 'DEFAULT_SLEEPS' && clean.join(',') === '15,30,60') {
          out[k] = [...DEFAULT_CONFIG.DEFAULT_SLEEPS];
        } else {
          out[k] = clean;
        }
      } else {
        const n = Number(raw[k]);
        out[k] = Number.isFinite(n) ? clampConfigVal(k, n) : DEFAULT_CONFIG[k];
      }
    });
    return { cfg: out, migrated: isLegacy };
  };

  /* ==================== 1. POWER SWITCH ==================== */
  const renderPower = () => {
    document.body.classList.toggle('addon-off', !addonEnabled);
    if (powerToggleBtn) {
      powerToggleBtn.classList.toggle('off', !addonEnabled);
      powerToggleBtn.setAttribute('aria-pressed', String(addonEnabled));
      powerToggleBtn.textContent = addonEnabled ? '⏻ ON' : '⏻ OFF';
    }
    renderCurrentSiteBar();
  };

  powerToggleBtn?.addEventListener('click', async () => {
    addonEnabled = !addonEnabled;
    renderPower();
    if (await storageSet({ mvc_addon_enabled: addonEnabled })) {
      showStatus(addonEnabled ? '⚡ Extension Enabled on all tabs!' : '⏸️ Extension Paused globally', !addonEnabled);
    }
  });

  /* ==================== 1B. 1-TAP CURRENT SITE BAR ==================== */
  const findMatchingHostRule = host => {
    if (!host) return null;
    for (let i = 0; i < siteRules.length; i++) {
      const r = siteRules[i];
      const pat = (r.pattern || '').trim().toLowerCase();
      if (!pat || pat.startsWith('/') || pat.includes('/')) continue;
      if (host === pat || host.endsWith('.' + pat)) return r;
    }
    return null;
  };

  const renderCurrentSiteBar = () => {
    if (!currentSiteBar || !curSiteHost || !curSiteRate || !curSiteToggleBtn || !curSitePinBtn) return;
    const host = (activeSite && typeof activeSite.host === 'string' && activeSite.host && !activeSite.host.startsWith('__'))
      ? activeSite.host.toLowerCase()
      : '';
    const stale = activeSite?.ts && Math.abs(Date.now() - Number(activeSite.ts)) > 86400000;
    if (!host || stale) {
      currentSiteBar.classList.remove('visible');
      return;
    }
    currentSiteBar.classList.add('visible');
    curSiteHost.textContent = host;
    curSiteHost.title = host;
    const rateNum = Number.isFinite(Number(activeSite.rate))
      ? clamp(Math.round(Number(activeSite.rate) * 100) / 100, 0.1, 16)
      : 1.0;
    curSiteRate.textContent = `${rateNum.toFixed(2)}×`;
    const exactRule = siteRules.find(r => r.pattern.toLowerCase() === host);
    const parentRule = !exactRule ? findMatchingHostRule(host) : null;
    const isExactDis = Boolean(exactRule && exactRule.enabled === false);
    const isRuleDis = !isExactDis && addonEnabled && (Boolean(parentRule && parentRule.enabled === false) || Boolean(activeSite.disabled));
    const isPinned = Boolean(exactRule && exactRule.enabled !== false && Number.isFinite(Number(exactRule.speed)));
    if (isExactDis) {
      curSiteToggleBtn.textContent = '✅ Enable';
      curSiteToggleBtn.className = 'site-bar-btn ok';
      curSiteToggleBtn.title = `Re-enable OVC on ${host}`;
    } else if (isRuleDis) {
      curSiteToggleBtn.textContent = '🚫 Rule Off';
      curSiteToggleBtn.className = 'site-bar-btn ok';
      curSiteToggleBtn.title = parentRule
        ? `Disabled by parent rule "${parentRule.pattern}" — click to edit in Sites tab`
        : 'Disabled by a Site Rule — click to edit in Sites tab';
    } else {
      curSiteToggleBtn.textContent = '🚫 Disable';
      curSiteToggleBtn.className = 'site-bar-btn danger';
      curSiteToggleBtn.title = `Disable OVC on ${host}`;
    }
    curSitePinBtn.textContent = isPinned ? `📌 ${Number(exactRule.speed).toFixed(2)}×` : `⚡ Pin ${rateNum.toFixed(2)}×`;
    curSitePinBtn.className = 'site-bar-btn' + (isPinned ? ' ok' : '');
    curSitePinBtn.title = isPinned ? `Unpin custom speed for ${host}` : `Pin ${rateNum.toFixed(2)}× as default for ${host}`;
  };

  curSiteToggleBtn?.addEventListener('click', () => {
    const host = (activeSite?.host || '').toLowerCase();
    if (!host) return;
    const idx = siteRules.findIndex(r => r.pattern.toLowerCase() === host);
    if (idx !== -1 && siteRules[idx].enabled === false) {
      siteRules.splice(idx, 1);
      if (activeSite) activeSite.disabled = false;
      renderSiteRules();
      persistSiteRules(`✅ Re-enabled OVC on ${host}`);
      return;
    }
    const parentRule = idx === -1 ? findMatchingHostRule(host) : null;
    if (idx === -1 && addonEnabled && (Boolean(parentRule && parentRule.enabled === false) || Boolean(activeSite?.disabled))) {
      switchTab('sites', true);
      showStatus(parentRule
        ? `Disabled by "${parentRule.pattern}" rule — edit or remove it here`
        : 'Disabled by a regex/site rule — edit or remove it here');
      return;
    }
    const entry = { pattern: host, enabled: false, speed: null };
    if (idx !== -1) siteRules.splice(idx, 1);
    siteRules.unshift(entry);
    if (activeSite) activeSite.disabled = true;
    renderSiteRules();
    persistSiteRules(`🚫 Disabled OVC on ${host}`);
  });

  curSitePinBtn?.addEventListener('click', () => {
    const host = (activeSite?.host || '').toLowerCase();
    if (!host) return;
    const rateNum = Number.isFinite(Number(activeSite?.rate))
      ? clamp(Math.round(Number(activeSite.rate) * 100) / 100, 0.1, 16)
      : 1.5;
    const idx = siteRules.findIndex(r => r.pattern.toLowerCase() === host);
    if (idx !== -1 && siteRules[idx].enabled !== false && Number.isFinite(Number(siteRules[idx].speed))) {
      siteRules.splice(idx, 1);
      renderSiteRules();
      persistSiteRules(`🗑️ Unpinned speed rule for ${host}`);
    } else {
      const entry = { pattern: host, enabled: true, speed: rateNum };
      if (idx !== -1) siteRules.splice(idx, 1);
      siteRules.unshift(entry);
      renderSiteRules();
      persistSiteRules(`⚡ Pinned ${rateNum.toFixed(2)}× for ${host}`);
    }
  });

  /* ==================== 2. TABS NAVIGATION ==================== */
  const TAB_DEFS = [
    ['style', tabStyleBtn, secStyle],
    ['sites', tabSitesBtn, secSites],
    ['config', tabConfigBtn, secConfig],
    ['keys', tabKeysBtn, secKeys]
  ];
  const VALID_TABS = new Set(TAB_DEFS.map(([id]) => id));
  let flushHiddenTabs = null;

  const switchTab = (name, updateHash = false) => {
    if (!VALID_TABS.has(name)) return;
    if (name !== 'style' && flushHiddenTabs) {
      const fn = flushHiddenTabs;
      flushHiddenTabs = null;
      fn();
    }
    TAB_DEFS.forEach(([id, btn, sec]) => {
      const on = id === name;
      if (btn) {
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-selected', String(on));
        btn.tabIndex = on ? 0 : -1;
      }
      if (sec) {
        sec.classList.toggle('active', on);
        sec.hidden = !on;
      }
    });
    if (updateHash) {
      try { history.replaceState(null, '', `#${name}`); } catch {}
    }
  };

  tabsBar?.addEventListener('click', e => {
    const btn = e.target.closest?.('.tab-btn');
    if (!btn) return;
    const found = TAB_DEFS.find(([, b]) => b === btn);
    if (found) switchTab(found[0], true);
  });

  tabsBar?.addEventListener('keydown', e => {
    const curIdx = TAB_DEFS.findIndex(([, b]) => b === document.activeElement);
    if (curIdx === -1) return;
    let nextIdx = -1;
    if (e.key === 'ArrowRight') nextIdx = (curIdx + 1) % TAB_DEFS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (curIdx - 1 + TAB_DEFS.length) % TAB_DEFS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = TAB_DEFS.length - 1;
    if (nextIdx === -1) return;
    e.preventDefault();
    const [nextId, nextBtn] = TAB_DEFS[nextIdx];
    switchTab(nextId, true);
    nextBtn?.focus();
  });

  /* ==================== 3. STYLE & CUSTOM CSS ==================== */
  const renderStyle = st => {
    currentStyle = { ...DEFAULT_STYLE, ...(st || {}) };
    if (currentStyle.theme === 'bubbles') currentStyle.theme = 'dewdrop';
    document.querySelectorAll('#themeList .theme-item').forEach(btn => {
      const on = btn.dataset.theme === currentStyle.theme;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-checked', String(on));
    });
    document.querySelectorAll('#dockSizeGroup .seg-opt').forEach(btn => {
      const on = btn.dataset.size === currentStyle.dockSize;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-checked', String(on));
    });
    document.querySelectorAll('#skipIconsGroup .seg-opt').forEach(btn => {
      const on = btn.dataset.skip === currentStyle.skipIcons;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-checked', String(on));
    });
  };

  const saveStyle = async (patch, msg) => {
    renderStyle({ ...currentStyle, ...patch });
    if (await storageSet({ mvc_addon_style: currentStyle })) {
      showStatus(msg || '✨ Style applied live to all tabs!');
    }
  };

  document.getElementById('themeList')?.addEventListener('click', e => {
    const btn = e.target.closest?.('.theme-item');
    if (!btn?.dataset.theme) return;
    const name = btn.querySelector('.theme-name')?.textContent || btn.dataset.theme;
    saveStyle({ theme: btn.dataset.theme }, `🎨 ${name} applied live!`);
  });

  document.getElementById('dockSizeGroup')?.addEventListener('click', e => {
    const btn = e.target.closest?.('.seg-opt');
    if (!btn?.dataset.size) return;
    saveStyle({ dockSize: btn.dataset.size }, `📐 Dock size: ${btn.textContent}`);
  });

  document.getElementById('skipIconsGroup')?.addEventListener('click', e => {
    const btn = e.target.closest?.('.seg-opt');
    if (!btn?.dataset.skip) return;
    saveStyle({ skipIcons: btn.dataset.skip }, `✨ Skip icons: ${btn.textContent}`);
  });

  document.getElementById('saveCustomCssBtn')?.addEventListener('click', async () => {
    const css = (customCssInput?.value || '').slice(0, 32768);
    savedCustomCss = css;
    if (await storageSet({ mvc_addon_custom_css: css })) {
      showStatus(css.trim() ? '✓ Custom CSS applied live!' : '✓ Custom CSS cleared!');
    }
  });

  document.getElementById('clearCustomCssBtn')?.addEventListener('click', async () => {
    const hasCss = Boolean((customCssInput?.value || '').trim() || savedCustomCss.trim());
    if (!hasCss) return showStatus('Custom CSS is already empty');
    const ok = await confirmAction({
      title: 'Clear Custom CSS?',
      desc: 'This will remove all custom CSS rules from every tab immediately.',
      confirmLabel: 'Clear CSS',
      tone: 'danger'
    });
    if (!ok) return;
    if (customCssInput) customCssInput.value = '';
    savedCustomCss = '';
    if (await storageSet({ mvc_addon_custom_css: '' })) showStatus('✓ Custom CSS cleared!');
  });

  document.getElementById('resetStyleBtn')?.addEventListener('click', async () => {
    const ok = await confirmAction({
      title: 'Reset Style to Default?',
      desc: 'This resets theme, dock size, skip icons, and clears Custom CSS.',
      confirmLabel: 'Reset Style',
      tone: 'warn'
    });
    if (!ok) return;
    if (customCssInput) customCssInput.value = '';
    savedCustomCss = '';
    renderStyle(DEFAULT_STYLE);
    if (await storageSet({ mvc_addon_style: DEFAULT_STYLE, mvc_addon_custom_css: '' })) {
      showStatus('↺ Style & CSS reset to Crystal Dewdrop Pro!');
    }
  });

  /* ==================== 4. PER-SITE RULES ENGINE (DOM SAFE) ==================== */
  const isValidPattern = raw => {
    const p = String(raw || '').trim();
    if (!p || p.length > 200) return false;
    if (!p.startsWith('/')) return true;
    const parts = p.split('/');
    if (parts.length < 3) return false;
    const hasFlags = /\/(?!.*(.).*\1)[dgimsuvy]*$/.test(p);
    const flags = hasFlags ? parts.pop() : '';
    const rx = parts.slice(1, hasFlags ? undefined : -1).join('/');
    if (!rx || rx.length > 180) return false;
    try { new RegExp(rx, flags); return true; } catch { return false; }
  };

  const sanitizeRules = list => {
    if (!Array.isArray(list)) return cloneDefaultRules();
    const out = [];
    for (let i = 0; i < list.length && out.length < 200; i++) {
      const r = list[i];
      if (!r || typeof r.pattern !== 'string') continue;
      const pat = r.pattern.trim();
      if (!pat || pat.length > 200 || !isValidPattern(pat)) continue;
      const enabled = r.enabled !== false;
      const sp = (enabled && Number.isFinite(Number(r.speed))) ? clamp(Math.round(Number(r.speed) * 100) / 100, 0.1, 16) : null;
      out.push({ pattern: pat, enabled, speed: sp });
    }
    return out;
  };

  const syncRuleSpeedInputVis = () => {
    if (!newRuleMode || !newRuleSpeed) return;
    newRuleSpeed.classList.toggle('is-hidden', newRuleMode.value !== 'speed');
  };
  newRuleMode?.addEventListener('change', syncRuleSpeedInputVis);
  syncRuleSpeedInputVis();

  const persistSiteRules = async msg => {
    if (await storageSet({ mvc_addon_site_rules: siteRules })) {
      showStatus(msg || '✓ Site rules updated live!');
    }
  };

  const renderSiteRules = (skipSiteBar = false) => {
    if (!siteRulesList) return;
    if (!skipSiteBar) renderCurrentSiteBar();
    if (!siteRules.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-note';
      empty.textContent = 'No site rules configured — OVC active on all sites.';
      siteRulesList.replaceChildren(empty);
      return;
    }
    const frag = document.createDocumentFragment();
    siteRules.forEach((rule, idx) => {
      const item = document.createElement('div');
      item.className = 'site-item';
      item.dataset.idx = String(idx);

      const patEl = document.createElement('span');
      patEl.className = 'site-pat';
      patEl.textContent = rule.pattern;
      patEl.title = rule.pattern;

      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'site-pill' + (rule.enabled === false ? ' disabled' : '');
      pill.textContent = rule.enabled === false ? '🚫 Disabled' : `⚡ ${(rule.speed || 1.5).toFixed(2)}×`;
      pill.title = 'Click to toggle Disable / Custom Speed';

      item.append(patEl, pill);

      if (rule.enabled !== false) {
        const spInp = document.createElement('input');
        spInp.type = 'number';
        spInp.className = 'site-spd-inp';
        spInp.min = '0.1';
        spInp.max = '16';
        spInp.step = '0.1';
        spInp.inputMode = 'decimal';
        spInp.ariaLabel = `Custom speed for ${rule.pattern}`;
        spInp.value = String(rule.speed || 1.5);
        item.appendChild(spInp);
      }

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'site-del';
      del.textContent = '✕';
      del.title = 'Remove Rule';
      del.ariaLabel = `Remove rule for ${rule.pattern}`;

      item.appendChild(del);
      frag.appendChild(item);
    });
    siteRulesList.replaceChildren(frag);
  };

  siteRulesList?.addEventListener('click', e => {
    const item = e.target.closest?.('.site-item');
    if (!item) return;
    const idx = Number(item.dataset.idx);
    const rule = siteRules[idx];
    if (!rule) return;
    if (e.target.closest?.('.site-pill')) {
      if (rule.enabled === false) {
        rule.enabled = true;
        rule.speed = rule.speed || 1.5;
      } else {
        rule.enabled = false;
        rule.speed = null;
      }
      renderSiteRules();
      persistSiteRules(`Updated rule: ${rule.pattern}`);
      return;
    }
    if (e.target.closest?.('.site-del')) {
      siteRules.splice(idx, 1);
      renderSiteRules();
      persistSiteRules('🗑️ Site rule removed');
    }
  });

  siteRulesList?.addEventListener('change', e => {
    const inp = e.target.closest?.('.site-spd-inp');
    const item = inp?.closest?.('.site-item');
    if (!inp || !item) return;
    const rule = siteRules[Number(item.dataset.idx)];
    if (!rule) return;
    const n = parseFloat(inp.value);
    if (Number.isFinite(n)) {
      rule.speed = clamp(Math.round(n * 100) / 100, 0.1, 16);
      renderSiteRules();
      persistSiteRules(`Speed ${rule.speed}× saved for ${rule.pattern}`);
    }
  });

  const addRuleHandler = () => {
    let pat = (newRulePattern?.value || '').trim();
    if (!pat) return showStatus('Enter a domain, path, or /regex/', true);
    if (/^https?:\/\//i.test(pat) && (typeof URL.canParse !== 'function' || URL.canParse(pat))) {
      try {
        const parsedUrl = new URL(pat);
        if (parsedUrl.hostname) pat = parsedUrl.hostname.toLowerCase().replace(/^www\./, '');
      } catch {}
    }
    if (!isValidPattern(pat)) return showStatus('Invalid /regex/ pattern syntax', true);
    const isSpd = newRuleMode?.value === 'speed';
    const spd = isSpd ? clamp(Math.round((parseFloat(newRuleSpeed?.value) || 1.5) * 100) / 100, 0.1, 16) : null;
    const existingIdx = siteRules.findIndex(r => r.pattern.toLowerCase() === pat.toLowerCase());
    const entry = { pattern: pat, enabled: isSpd, speed: spd };
    if (existingIdx !== -1) siteRules[existingIdx] = entry;
    else siteRules.unshift(entry);
    if (newRulePattern) newRulePattern.value = '';
    renderSiteRules();
    persistSiteRules(`✓ Rule saved for ${pat}`);
  };
  addRuleForm?.addEventListener('submit', e => {
    e.preventDefault();
    addRuleHandler();
  });

  const renderSiteMemory = () => {
    if (!siteMemSummary) return;
    const sLbl = savedSpeedCount === 1 ? '1 site speed' : `${savedSpeedCount} sites speed`;
    const vLbl = savedVolCount === 1 ? '1 site volume' : `${savedVolCount} sites volume`;
    siteMemSummary.textContent = `${sLbl} · ${vLbl}`;
    if (clearSiteMemoryBtn) clearSiteMemoryBtn.disabled = (savedSpeedCount === 0 && savedVolCount === 0);
  };

  clearSiteMemoryBtn?.addEventListener('click', async () => {
    if (savedSpeedCount === 0 && savedVolCount === 0) {
      showStatus('Site speed & volume memory is already empty');
      return;
    }
    const ok = await confirmAction({
      title: 'Clear Saved Site Memory?',
      desc: 'This clears auto-remembered speeds and volumes across websites. Your manual Site Rules stay intact.',
      confirmLabel: 'Clear Memory',
      tone: 'warn'
    });
    if (!ok) return;
    savedSpeedCount = 0;
    savedVolCount = 0;
    renderSiteMemory();
    if (await storageSet({ mvc_site_speeds: {}, mvc_site_volumes: {} })) {
      showStatus('🧹 Cleared saved per-site speed & volume memory!');
    }
  });

  document.getElementById('resetSiteRulesBtn')?.addEventListener('click', async () => {
    const ok = await confirmAction({
      title: 'Restore Default Site Rules?',
      desc: 'This replaces your custom site rules with the built-in defaults (imgur, Teams, Meet).',
      confirmLabel: 'Restore Defaults',
      tone: 'warn'
    });
    if (!ok) return;
    siteRules = cloneDefaultRules();
    renderSiteRules();
    persistSiteRules('↺ Restored default site rules!');
  });

  /* ==================== 5. CORE BEHAVIOR, 17 CONFIGS & JSON BACKUP ==================== */
  const CORE_LABELS = {
    selfCorrect: 'Smart Rate Lock',
    rememberSpeed: 'Remember Speed',
    audioSupport: 'HTML5 Audio',
    startHidden: 'Start Hidden'
  };
  const CORE_BOOL_KEYS = ['selfCorrect', 'rememberSpeed', 'audioSupport', 'startHidden'];

  const renderSpeedScope = () => {
    document.querySelectorAll('#speedScopeGroup .seg-opt').forEach(btn => {
      const on = btn.dataset.scope === speedScope;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-checked', String(on));
    });
  };

  document.getElementById('speedScopeGroup')?.addEventListener('click', async e => {
    const btn = e.target.closest?.('.seg-opt');
    if (!btn?.dataset.scope) return;
    speedScope = btn.dataset.scope === 'global' ? 'global' : 'site';
    renderSpeedScope();
    if (await storageSet({ mvc_addon_speed_scope: speedScope })) {
      showStatus(speedScope === 'site'
        ? '🌐 Speed Memory: Per-Site (separate per website)'
        : '🌍 Speed Memory: Global (synced across all sites)');
    }
  });

  const renderVolScope = () => {
    document.querySelectorAll('#volScopeGroup .seg-opt').forEach(btn => {
      const on = btn.dataset.vscope === volScope;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-checked', String(on));
    });
  };

  document.getElementById('volScopeGroup')?.addEventListener('click', async e => {
    const btn = e.target.closest?.('.seg-opt');
    if (!btn?.dataset.vscope) return;
    volScope = btn.dataset.vscope === 'site' ? 'site' : 'global';
    renderVolScope();
    if (await storageSet({ mvc_addon_vol_scope: volScope })) {
      showStatus(volScope === 'site'
        ? '🔊 Volume Memory: Per-Site (1–100% per website)'
        : '🌍 Volume Memory: Global (synced across all sites)');
    }
  });

  const renderCore = (respectFocus = false) => {
    CORE_BOOL_KEYS.forEach(k => {
      const btn = document.getElementById('sw_' + k);
      const on = Boolean(coreState[k]);
      if (btn) {
        btn.classList.toggle('on', on);
        btn.setAttribute('aria-checked', String(on));
      }
    });
    renderSpeedScope();
    renderVolScope();
    const defEl = document.getElementById('core_defaultSpeed');
    const prefEl = document.getElementById('core_preferredSpeed');
    if (defEl && (!respectFocus || document.activeElement !== defEl)) defEl.value = String(coreState.defaultSpeed);
    if (prefEl && (!respectFocus || document.activeElement !== prefEl)) prefEl.value = String(coreState.preferredSpeed);
  };

  CORE_BOOL_KEYS.forEach(k => {
    const btn = document.getElementById('sw_' + k);
    btn?.addEventListener('click', async () => {
      coreState[k] = !coreState[k];
      renderCore();
      if (await storageSet({ ['mvc_' + k]: JSON.stringify(coreState[k]) })) {
        showStatus(`✓ ${CORE_LABELS[k] || k}: ${coreState[k] ? 'ON' : 'OFF'}`);
      }
    });
  });

  const renderConfig = (cfg, respectFocus = false) => {
    Object.keys(DEFAULT_CONFIG).forEach(k => {
      const el = document.getElementById('cfg_' + k);
      if (!el || (respectFocus && document.activeElement === el)) return;
      const val = cfg[k] !== undefined ? cfg[k] : DEFAULT_CONFIG[k];
      el.value = Array.isArray(val) ? val.filter(n => n > 0).join(', ') : String(val);
    });
  };

  const saveCurrentConfigs = async msg => {
    const newCfg = {};
    Object.keys(DEFAULT_CONFIG).forEach(k => {
      const el = document.getElementById('cfg_' + k);
      if (!el) return;
      if (ARRAY_KEYS.has(k)) {
        const arr = el.value.split(',').map(s => parseFloat(s.trim()));
        newCfg[k] = sanitizeConfigArray(k, arr);
      } else {
        const parsed = parseFloat(el.value);
        newCfg[k] = Number.isFinite(parsed) ? clampConfigVal(k, parsed) : DEFAULT_CONFIG[k];
      }
    });
    renderConfig(newCfg);
    if (await storageSet({ mvc_addon_config: newCfg })) {
      showStatus(msg || '✓ Config auto-saved & applied live!');
    }
  };

  secConfig?.addEventListener('change', async e => {
    const el = e.target;
    if (!el?.id) return;
    if (el.id === 'core_defaultSpeed' || el.id === 'core_preferredSpeed') {
      const k = el.id.slice(5);
      const n = parseFloat(el.value);
      if (!Number.isFinite(n)) { el.value = String(coreState[k]); return; }
      const v = clamp(Math.round(n * 100) / 100, 0.1, 16);
      coreState[k] = v;
      el.value = String(v);
      const payload = { ['mvc_' + k]: JSON.stringify(v) };
      if (k === 'defaultSpeed' && coreState.rememberSpeed && speedScope === 'global') payload.mvc_last_rate = JSON.stringify(v);
      if (await storageSet(payload)) showStatus(`✓ ${k === 'defaultSpeed' ? 'Default' : 'Fast'} Speed: ${v}×`);
      return;
    }
    if (el.id.startsWith('cfg_') && Object.hasOwn(DEFAULT_CONFIG, el.id.slice(4))) {
      saveCurrentConfigs('✓ Config auto-saved & applied live!');
    }
  });

  document.getElementById('saveConfigBtn')?.addEventListener('click', () => {
    saveCurrentConfigs('✓ All Configs saved & applied live!');
  });

  document.getElementById('resetConfigBtn')?.addEventListener('click', async () => {
    const ok = await confirmAction({
      title: 'Reset All Configs to Default?',
      desc: 'This resets core behavior switches, memory scopes, and all 17 engine settings.',
      confirmLabel: 'Reset Configs',
      tone: 'warn'
    });
    if (!ok) return;
    coreState = { ...DEFAULT_CORE };
    speedScope = 'site';
    volScope = 'global';
    renderCore();
    renderConfig(DEFAULT_CONFIG);
    if (await storageSet({
      mvc_addon_config: DEFAULT_CONFIG,
      mvc_addon_speed_scope: 'site',
      mvc_addon_vol_scope: 'global',
      mvc_selfCorrect: 'true',
      mvc_rememberSpeed: 'true',
      mvc_audioSupport: 'true',
      mvc_startHidden: 'false',
      mvc_defaultSpeed: '1',
      mvc_preferredSpeed: '1.8'
    })) showStatus('↺ All Configs reset to defaults!');
  });

  /* ==================== 6. CHORD SHORTCUTS & EXCLUSIVE MODE ==================== */
  const renderExclusiveSw = () => {
    const on = Boolean(exclusiveKeys);
    if (swExclusive) {
      swExclusive.classList.toggle('on', on);
      swExclusive.setAttribute('aria-checked', String(on));
    }
  };

  swExclusive?.addEventListener('click', async () => {
    exclusiveKeys = !exclusiveKeys;
    renderExclusiveSw();
    if (await storageSet({ mvc_addon_exclusive_keys: exclusiveKeys })) {
      showStatus(`Exclusive Shortcuts: ${exclusiveKeys ? 'ON' : 'OFF'}`);
    }
  });

  const areArrowsCurrentlyEnabled = () => {
    return Object.keys(DEFAULT_KEYS).some(k => {
      const el = document.getElementById('key_' + k);
      return el && /(^|\+)Arrow(Left|Right|Up|Down)$/i.test(el.value.trim());
    });
  };

  const updateArrowToggleBtn = () => {
    if (!disableArrowsBtn) return;
    const enabled = areArrowsCurrentlyEnabled();
    disableArrowsBtn.textContent = enabled ? '🚫 Disable Arrow Keys (←/→)' : '✅ Enable Arrow Keys (←/→)';
    disableArrowsBtn.classList.toggle('btn-warn', enabled);
    disableArrowsBtn.classList.toggle('btn-ok', !enabled);
  };

  const renderKeys = keys => {
    Object.keys(DEFAULT_KEYS).forEach(k => {
      const el = document.getElementById('key_' + k);
      if (!el) return;
      const val = keys[k] !== undefined ? keys[k] : DEFAULT_KEYS[k];
      el.value = (!val || val === 'None') ? 'None' : (val === ' ' ? 'Space' : val);
    });
    updateArrowToggleBtn();
  };

  const CODE_TO_KEY = {
    Comma: ',', Period: '.', Slash: '/', Equal: '=', Minus: '-',
    BracketLeft: '[', BracketRight: ']', Backslash: '\\',
    Semicolon: ';', Quote: "'", Backquote: '`'
  };
  const IGNORED_RECORD_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'Dead', 'Process', 'Unidentified']);

  const formatRecordedChord = e => {
    const mods = [];
    if (e.ctrlKey) mods.push('Ctrl');
    if (e.altKey) mods.push('Alt');
    if (e.metaKey) mods.push('Meta');
    if (e.shiftKey) mods.push('Shift');
    const code = e.code || '';
    let base = e.key === ' ' ? 'Space' : e.key;
    if (/^Key([A-Z])$/.test(code)) base = code.slice(3).toLowerCase();
    else if (/^Digit([0-9])$/.test(code) && mods.length > 0) base = code.slice(5);
    else if (CODE_TO_KEY[code] && mods.length > 0) base = CODE_TO_KEY[code];
    else if (base.length === 1) base = base.toLowerCase();
    return mods.length ? `${mods.join('+')}+${base}` : base;
  };

  const saveCurrentKeys = async msg => {
    const newKeys = {};
    Object.keys(DEFAULT_KEYS).forEach(k => {
      const el = document.getElementById('key_' + k);
      if (!el) return;
      const v = el.value.trim();
      newKeys[k] = (!v || v === 'None') ? 'None' : v;
    });
    updateArrowToggleBtn();
    if (await storageSet({ mvc_addon_keys: newKeys })) {
      showStatus(msg || '✓ Custom shortcuts saved!');
    }
  };

  secKeys?.addEventListener('keydown', e => {
    const el = e.target;
    if (!el?.classList?.contains('key-input')) return;
    if (e.key === 'Tab') return;
    if (e.isComposing) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Escape') {
      el.blur();
      return;
    }
    if ((e.key === 'Backspace' || e.key === 'Delete') && !e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey) {
      el.value = 'None';
      el.blur();
      saveCurrentKeys('✓ Shortcut cleared & saved!');
      return;
    }
    if (IGNORED_RECORD_KEYS.has(e.key)) return;
    const chord = formatRecordedChord(e);
    el.value = chord;
    el.blur();
    saveCurrentKeys(`✓ Shortcut saved: ${chord}`);
  });

  document.getElementById('saveKeysBtn')?.addEventListener('click', () => {
    saveCurrentKeys('✓ Custom shortcuts saved!');
  });

  disableArrowsBtn?.addEventListener('click', () => {
    if (areArrowsCurrentlyEnabled()) {
      Object.keys(DEFAULT_KEYS).forEach(k => {
        const el = document.getElementById('key_' + k);
        if (el && /(^|\+)Arrow(Left|Right|Up|Down)$/i.test(el.value.trim())) el.value = 'None';
      });
      saveCurrentKeys('🚫 Arrow keys disabled for video!');
    } else {
      const backAlt = document.getElementById('key_skipBackAlt');
      const fwdAlt = document.getElementById('key_skipForwardAlt');
      if (backAlt) backAlt.value = 'ArrowLeft';
      if (fwdAlt) fwdAlt.value = 'ArrowRight';
      saveCurrentKeys('✅ Arrow keys enabled (← / →)!');
    }
  });

  document.getElementById('resetKeysBtn')?.addEventListener('click', async () => {
    const ok = await confirmAction({
      title: 'Reset All Keyboard Shortcuts?',
      desc: 'This restores all 18 primary/alt shortcuts and disables Exclusive Shortcuts mode.',
      confirmLabel: 'Reset Keys',
      tone: 'warn'
    });
    if (!ok) return;
    exclusiveKeys = false;
    renderExclusiveSw();
    renderKeys(DEFAULT_KEYS);
    if (await storageSet({ mvc_addon_keys: DEFAULT_KEYS, mvc_addon_exclusive_keys: false })) {
      showStatus('↺ Shortcuts reset to defaults!');
    }
  });

  /* ==================== 7. JSON EXPORT / IMPORT BACKUP ==================== */
  document.getElementById('exportJsonBtn')?.addEventListener('click', async () => {
    const all = await storageGet(null);
    const clean = {};
    Object.entries(all).forEach(([k, v]) => {
      if (k.startsWith('mvc_') && k !== 'mvc_popup_cmd' && k !== 'mvc_active_site' && k !== 'mvc_options_tab' && !k.startsWith('mvc_dbg_')) clean[k] = v;
    });
    const blob = new Blob([JSON.stringify({ app: 'open-video-controller', version: APP_VER, settings: clean }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `open-video-controller-${APP_VER}-backup.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    showStatus('⬇️ Backup JSON exported!');
  });

  const VALID_THEMES = new Set(['dewdrop', 'hydro', 'prism', 'vision', 'obsidian', 'ceramic', 'cinema', 'aurora', 'classic', 'bubbles']);
  const VALID_DOCK_SIZES = new Set(['compact', 'default', 'large']);
  const VALID_SKIP_ICONS = new Set(['mono', 'tint']);
  const VALID_AUTOPLAY_MODES = new Set(['off', 'next', 'loop']);
  const FILTER_BOUNDS = {
    brightness: [0.2, 2],
    contrast: [0.2, 2],
    saturate: [0, 3],
    grayscale: [0, 1],
    sepia: [0, 1],
    invert: [0, 1],
    'hue-rotate': [0, 360]
  };
  const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

  const importFileEl = document.getElementById('importJsonFile');
  document.getElementById('importJsonBtn')?.addEventListener('click', () => importFileEl?.click());
  importFileEl?.addEventListener('change', async () => {
    const f = importFileEl.files?.[0];
    importFileEl.value = '';
    if (!f) return;
    if (f.size > MAX_IMPORT_BYTES) {
      showStatus('⚠️ Backup file is too large (max 2 MB)', true);
      return;
    }
    try {
      const rawText = await f.text();
      const parsed = JSON.parse(rawText || '{}');
      const src = (parsed && typeof parsed.settings === 'object' && parsed.settings && !Array.isArray(parsed.settings)) ? parsed.settings : parsed;
      if (!src || typeof src !== 'object' || Array.isArray(src)) throw new Error('Invalid JSON');
      const safe = {};
      if (typeof src.mvc_addon_enabled === 'boolean') safe.mvc_addon_enabled = src.mvc_addon_enabled;
      if (typeof src.mvc_addon_exclusive_keys === 'boolean') safe.mvc_addon_exclusive_keys = src.mvc_addon_exclusive_keys;
      if (src.mvc_addon_speed_scope === 'site' || src.mvc_addon_speed_scope === 'global') safe.mvc_addon_speed_scope = src.mvc_addon_speed_scope;
      if (src.mvc_site_speeds && typeof src.mvc_site_speeds === 'object' && !Array.isArray(src.mvc_site_speeds)) {
        const cleanSp = Object.create(null);
        Object.entries(src.mvc_site_speeds)
          .sort((a, b) => (Number(b[1]?.t) || 0) - (Number(a[1]?.t) || 0))
          .slice(0, 200)
          .forEach(([h, v]) => {
            const low = typeof h === 'string' ? h.trim().toLowerCase() : '';
            if (low && low.length <= 160 && !BAD_KEYS.has(low) && v && Number.isFinite(Number(v.r)) && Number(v.r) >= 0.1 && Number(v.r) <= 16) {
              cleanSp[low] = { r: Math.round(Number(v.r) * 100) / 100, t: Number(v.t) || 0 };
            }
          });
        safe.mvc_site_speeds = { ...cleanSp };
      }
      if (src.mvc_addon_vol_scope === 'site' || src.mvc_addon_vol_scope === 'global') safe.mvc_addon_vol_scope = src.mvc_addon_vol_scope;
      if (src.mvc_site_volumes && typeof src.mvc_site_volumes === 'object' && !Array.isArray(src.mvc_site_volumes)) {
        const cleanVol = Object.create(null);
        Object.entries(src.mvc_site_volumes)
          .sort((a, b) => (Number(b[1]?.t) || 0) - (Number(a[1]?.t) || 0))
          .slice(0, 200)
          .forEach(([h, v]) => {
            const low = typeof h === 'string' ? h.trim().toLowerCase() : '';
            if (low && low.length <= 160 && !BAD_KEYS.has(low) && v && Number.isFinite(Number(v.v)) && Number(v.v) >= 1 && Number(v.v) <= 100) {
              cleanVol[low] = { v: Math.min(100, Math.max(1, Math.round(Number(v.v)))), t: Number(v.t) || 0 };
            }
          });
        safe.mvc_site_volumes = { ...cleanVol };
      }
      if (typeof src.mvc_addon_custom_css === 'string') safe.mvc_addon_custom_css = src.mvc_addon_custom_css.slice(0, 32768);
      if (Array.isArray(src.mvc_addon_site_rules)) safe.mvc_addon_site_rules = sanitizeRules(src.mvc_addon_site_rules);
      if (src.mvc_addon_style && typeof src.mvc_addon_style === 'object' && !Array.isArray(src.mvc_addon_style)) {
        const st = src.mvc_addon_style;
        const themeRaw = typeof st.theme === 'string' && VALID_THEMES.has(st.theme) ? st.theme : DEFAULT_STYLE.theme;
        safe.mvc_addon_style = {
          theme: themeRaw === 'bubbles' ? 'dewdrop' : themeRaw,
          dockSize: typeof st.dockSize === 'string' && VALID_DOCK_SIZES.has(st.dockSize) ? st.dockSize : DEFAULT_STYLE.dockSize,
          skipIcons: typeof st.skipIcons === 'string' && VALID_SKIP_ICONS.has(st.skipIcons) ? st.skipIcons : DEFAULT_STYLE.skipIcons
        };
      }
      if (src.mvc_addon_config && typeof src.mvc_addon_config === 'object' && !Array.isArray(src.mvc_addon_config)) {
        safe.mvc_addon_config = normalizeAddonConfig(src.mvc_addon_config).cfg;
      }
      if (src.mvc_addon_keys && typeof src.mvc_addon_keys === 'object' && !Array.isArray(src.mvc_addon_keys)) {
        const ks = { ...DEFAULT_KEYS };
        Object.keys(DEFAULT_KEYS).forEach(k => {
          if (Object.hasOwn(src.mvc_addon_keys, k) && typeof src.mvc_addon_keys[k] === 'string' && src.mvc_addon_keys[k].trim()) {
            ks[k] = src.mvc_addon_keys[k].trim().slice(0, 40);
          }
        });
        safe.mvc_addon_keys = ks;
      }
      if (src.mvc_volume !== undefined) {
        const v = Number(parseJsonSafe(src.mvc_volume, NaN));
        if (Number.isFinite(v) && v >= 1) safe.mvc_volume = JSON.stringify(Math.min(100, Math.max(1, Math.round(v))));
      }
      if (src.mvc_transform !== undefined) {
        const rawT = parseJsonSafe(src.mvc_transform, null);
        if (rawT && typeof rawT === 'object' && !Array.isArray(rawT)) {
          const ratio = ['fit', 'fill', 'stretch'].includes(rawT.ratio) ? rawT.ratio : 'fit';
          const zoom = Number.isFinite(Number(rawT.zoom)) ? clamp(Math.round(Number(rawT.zoom) * 100) / 100, 0.5, 3) : 1;
          const rot = Number(rawT.rotation);
          const rotation = [0, 90, 180, 270].includes(rot) ? rot : 0;
          const flipX = Boolean(rawT.flipX);
          safe.mvc_transform = JSON.stringify({ ratio, zoom, rotation, flipX });
        }
      }
      if (src.mvc_filters !== undefined) {
        const rawF = parseJsonSafe(src.mvc_filters, null);
        if (rawF && typeof rawF === 'object' && !Array.isArray(rawF)) {
          const cleanF = {};
          Object.entries(FILTER_BOUNDS).forEach(([fk, [lo, hi]]) => {
            if (Object.hasOwn(rawF, fk)) {
              const n = Number(rawF[fk]);
              if (Number.isFinite(n)) cleanF[fk] = clamp(n, lo, hi);
            }
          });
          safe.mvc_filters = JSON.stringify(cleanF);
        }
      }
      ['mvc_selfCorrect', 'mvc_rememberSpeed', 'mvc_audioSupport', 'mvc_startHidden', 'mvc_keepInScreen', 'mvc_keyboardShortcuts'].forEach(rk => {
        if (src[rk] !== undefined) {
          const b = parseJsonSafe(src[rk], null);
          if (typeof b === 'boolean') safe[rk] = JSON.stringify(b);
        }
      });
      ['mvc_defaultSpeed', 'mvc_preferredSpeed', 'mvc_last_rate'].forEach(rk => {
        if (src[rk] !== undefined) {
          const n = Number(parseJsonSafe(src[rk], NaN));
          if (Number.isFinite(n)) safe[rk] = JSON.stringify(clamp(Math.round(n * 100) / 100, 0.1, 16));
        }
      });
      if (src.mvc_skipSeconds !== undefined) {
        const n = Number(parseJsonSafe(src.mvc_skipSeconds, NaN));
        if (Number.isFinite(n)) safe.mvc_skipSeconds = JSON.stringify(clamp(Math.round(n), 1, 600));
      }
      if (src.mvc_autoplayMode !== undefined) {
        const m = parseJsonSafe(src.mvc_autoplayMode, null);
        if (typeof m === 'string' && VALID_AUTOPLAY_MODES.has(m)) safe.mvc_autoplayMode = JSON.stringify(m);
      }
      if (!Object.keys(safe).length) throw new Error('Empty backup');
      if (await storageSet(safe)) {
        await hydrateOptions();
        showStatus('⬆️ Backup imported & applied live!');
      }
    } catch {
      showStatus('⚠️ Invalid backup JSON file', true);
    }
  });

  /* ==================== 8. INITIAL HYDRATION ==================== */
  const hydrateOptions = async () => {
    const r = await storageGet(null);
    addonEnabled = r.mvc_addon_enabled !== false;
    exclusiveKeys = Boolean(r.mvc_addon_exclusive_keys);
    speedScope = r.mvc_addon_speed_scope === 'global' ? 'global' : 'site';
    volScope = r.mvc_addon_vol_scope === 'site' ? 'site' : 'global';
    activeSite = (r.mvc_active_site && typeof r.mvc_active_site === 'object') ? r.mvc_active_site : null;
    siteRules = Array.isArray(r.mvc_addon_site_rules)
      ? sanitizeRules(r.mvc_addon_site_rules)
      : cloneDefaultRules();
    savedSpeedCount = (r.mvc_site_speeds && typeof r.mvc_site_speeds === 'object' && !Array.isArray(r.mvc_site_speeds))
      ? Object.keys(r.mvc_site_speeds).length
      : 0;
    savedVolCount = (r.mvc_site_volumes && typeof r.mvc_site_volumes === 'object' && !Array.isArray(r.mvc_site_volumes))
      ? Object.keys(r.mvc_site_volumes).length
      : 0;

    const pSelf = parseJsonSafe(r.mvc_selfCorrect, true);
    const pRem = parseJsonSafe(r.mvc_rememberSpeed, true);
    const pAud = parseJsonSafe(r.mvc_audioSupport, true);
    const pHid = parseJsonSafe(r.mvc_startHidden, false);
    coreState = {
      selfCorrect: typeof pSelf === 'boolean' ? pSelf : true,
      rememberSpeed: typeof pRem === 'boolean' ? pRem : true,
      audioSupport: typeof pAud === 'boolean' ? pAud : true,
      startHidden: typeof pHid === 'boolean' ? pHid : false,
      defaultSpeed: clamp(Number(parseJsonSafe(r.mvc_defaultSpeed, 1.0)) || 1.0, 0.1, 16),
      preferredSpeed: clamp(Number(parseJsonSafe(r.mvc_preferredSpeed, 1.8)) || 1.8, 0.1, 16)
    };

    const { cfg, migrated: cfgMigrated } = normalizeAddonConfig(r.mvc_addon_config);
    if (cfgMigrated) storageSet({ mvc_addon_config: cfg });
    const keys = { ...DEFAULT_KEYS, ...(r.mvc_addon_keys || {}) };
    const style = { ...DEFAULT_STYLE, ...(r.mvc_addon_style || {}) };
    savedCustomCss = typeof r.mvc_addon_custom_css === 'string' ? r.mvc_addon_custom_css : '';
    if (customCssInput) customCssInput.value = savedCustomCss;

    const hashTab = (location.hash || '').replace(/^#/, '').toLowerCase();
    const storedReq = r.mvc_options_tab;
    const reqTab = (storedReq && typeof storedReq.tab === 'string' && Math.abs(Date.now() - Number(storedReq.ts || 0)) < 15000 && VALID_TABS.has(storedReq.tab))
      ? storedReq.tab
      : (VALID_TABS.has(hashTab) ? hashTab : null);
    if (storedReq) storageRemove('mvc_options_tab');

    renderPower();
    renderStyle(style);
    const hydrateHiddenTabs = () => {
      renderSiteRules(true);
      renderSiteMemory();
      renderCore();
      renderConfig(cfg);
      renderExclusiveSw();
      renderKeys(keys);
    };
    if (reqTab && reqTab !== 'style') {
      flushHiddenTabs = null;
      hydrateHiddenTabs();
      switchTab(reqTab, false);
    } else if (secStyle && !secStyle.classList.contains('active')) {
      flushHiddenTabs = null;
      hydrateHiddenTabs();
    } else {
      flushHiddenTabs = hydrateHiddenTabs;
      const runDeferred = () => {
        if (flushHiddenTabs === hydrateHiddenTabs) {
          flushHiddenTabs = null;
          hydrateHiddenTabs();
        }
      };
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(runDeferred, { timeout: 250 });
      } else {
        requestAnimationFrame(() => setTimeout(runDeferred, 0));
      }
    }
  };

  (storeApi?.onChanged ?? extApi?.storage?.onChanged)?.addListener?.((changes, area) => {
    if (area && area !== 'local') return;
    if (changes.mvc_active_site !== undefined) {
      activeSite = (changes.mvc_active_site.newValue && typeof changes.mvc_active_site.newValue === 'object')
        ? changes.mvc_active_site.newValue
        : null;
      renderCurrentSiteBar();
    }
    if (changes.mvc_addon_enabled !== undefined) {
      addonEnabled = changes.mvc_addon_enabled.newValue !== false;
      renderPower();
    }
    if (changes.mvc_addon_style !== undefined) {
      renderStyle(changes.mvc_addon_style.newValue || DEFAULT_STYLE);
    }
    if (changes.mvc_addon_custom_css !== undefined) {
      savedCustomCss = typeof changes.mvc_addon_custom_css.newValue === 'string' ? changes.mvc_addon_custom_css.newValue : '';
      if (customCssInput && document.activeElement !== customCssInput) customCssInput.value = savedCustomCss;
    }
    if (changes.mvc_addon_site_rules?.newValue) {
      siteRules = sanitizeRules(changes.mvc_addon_site_rules.newValue);
      renderSiteRules();
    }
    if (changes.mvc_site_speeds !== undefined || changes.mvc_site_volumes !== undefined) {
      if (changes.mvc_site_speeds !== undefined) {
        const sp = changes.mvc_site_speeds.newValue;
        savedSpeedCount = (sp && typeof sp === 'object' && !Array.isArray(sp)) ? Object.keys(sp).length : 0;
      }
      if (changes.mvc_site_volumes !== undefined) {
        const vl = changes.mvc_site_volumes.newValue;
        savedVolCount = (vl && typeof vl === 'object' && !Array.isArray(vl)) ? Object.keys(vl).length : 0;
      }
      renderSiteMemory();
    }
    if (changes.mvc_addon_speed_scope !== undefined) {
      speedScope = changes.mvc_addon_speed_scope.newValue === 'global' ? 'global' : 'site';
      renderSpeedScope();
    }
    if (changes.mvc_addon_vol_scope !== undefined) {
      volScope = changes.mvc_addon_vol_scope.newValue === 'site' ? 'site' : 'global';
      renderVolScope();
    }
    if (changes.mvc_addon_config !== undefined) {
      renderConfig(normalizeAddonConfig(changes.mvc_addon_config.newValue).cfg, true);
    }
    if (changes.mvc_addon_keys !== undefined) {
      renderKeys({ ...DEFAULT_KEYS, ...(changes.mvc_addon_keys.newValue || {}) });
    }
    if (changes.mvc_addon_exclusive_keys !== undefined) {
      exclusiveKeys = Boolean(changes.mvc_addon_exclusive_keys.newValue);
      renderExclusiveSw();
    }
    let coreChanged = false;
    CORE_BOOL_KEYS.forEach(k => {
      const ch = changes['mvc_' + k];
      if (ch !== undefined) {
        const b = parseJsonSafe(ch.newValue, DEFAULT_CORE[k]);
        if (typeof b === 'boolean') { coreState[k] = b; coreChanged = true; }
      }
    });
    ['defaultSpeed', 'preferredSpeed'].forEach(k => {
      const ch = changes['mvc_' + k];
      if (ch !== undefined) {
        const n = Number(parseJsonSafe(ch.newValue, NaN));
        if (Number.isFinite(n)) { coreState[k] = clamp(Math.round(n * 100) / 100, 0.1, 16); coreChanged = true; }
      }
    });
    if (coreChanged) renderCore(true);
    if (changes.mvc_options_tab?.newValue) {
      const t = changes.mvc_options_tab.newValue.tab;
      if (t && VALID_TABS.has(t)) {
        switchTab(t, true);
        storageRemove('mvc_options_tab');
      }
    }
  });

  hydrateOptions();
})();