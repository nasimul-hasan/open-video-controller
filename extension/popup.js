(function () {
  'use strict';

  const extApi = (typeof browser !== 'undefined' && browser.storage) ? browser : chrome;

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
    SLIDER_SENSITIVITY: 0.0045,
    SLIDER_POWER: 1.12,
    SNAP_THRESHOLD: 0.07,
    SNAP_STRENGTH: 0.85,
    DEFAULT_SPEEDS: [0.5, 0.75, 1.25, 1.5, 1.75, 2, 2.5, 3, 4],
    DEFAULT_SKIP_DURATIONS: [5, 10, 15, 30, 60],
    DEFAULT_SLEEPS: [15, 30, 60],
    DEFAULT_SNAP_POINTS: [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.5, 4],
    SPEED_TOAST_FADE_DELAY: 600,
    MUTATION_DEBOUNCE_MS: 250,
    STORAGE_DEBOUNCE_MS: 250,
    VISIBILITY_GUARDIAN_DELAY: 200
  };

  const ARRAY_KEYS = ['DEFAULT_SPEEDS', 'DEFAULT_SKIP_DURATIONS', 'DEFAULT_SLEEPS', 'DEFAULT_SNAP_POINTS'];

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

  let currentStyle = Object.assign({}, DEFAULT_STYLE);
  let addonEnabled = true;
  let exclusiveKeys = false;
  let speedScope = 'site';
  let volScope = 'global';
  let activeSite = null;
  let siteRules = DEFAULT_SITE_RULES.map(r => Object.assign({}, r));
  let coreState = Object.assign({}, DEFAULT_CORE);
  let cmdSeq = 0;

  const tabStyleBtn = document.getElementById('tabStyleBtn');
  const tabSitesBtn = document.getElementById('tabSitesBtn');
  const tabConfigBtn = document.getElementById('tabConfigBtn');
  const tabKeysBtn = document.getElementById('tabKeysBtn');
  const secStyle = document.getElementById('secStyle');
  const secSites = document.getElementById('secSites');
  const secConfig = document.getElementById('secConfig');
  const secKeys = document.getElementById('secKeys');
  const statusMsg = document.getElementById('statusMsg');
  const disableArrowsBtn = document.getElementById('disableArrowsBtn');
  const powerToggleBtn = document.getElementById('powerToggleBtn');
  const currentSiteBar = document.getElementById('currentSiteBar');
  const curSiteHost = document.getElementById('curSiteHost');
  const curSiteRate = document.getElementById('curSiteRate');
  const curSiteToggleBtn = document.getElementById('curSiteToggleBtn');
  const curSitePinBtn = document.getElementById('curSitePinBtn');
  const customCssInput = document.getElementById('customCssInput');
  const newRulePattern = document.getElementById('newRulePattern');
  const newRuleMode = document.getElementById('newRuleMode');
  const newRuleSpeed = document.getElementById('newRuleSpeed');
  const siteRulesList = document.getElementById('siteRulesList');
  const swExclusive = document.getElementById('sw_exclusiveKeys');

  let statusTimer = null;
  const showStatus = (text, isErr = false) => {
    clearTimeout(statusTimer);
    statusMsg.style.color = isErr ? '#fda4af' : '#30d158';
    statusMsg.textContent = text;
    statusTimer = setTimeout(() => { statusMsg.textContent = ''; }, 2300);
  };

  const storageGet = (keys, cb) => {
    if (typeof browser !== 'undefined' && browser.storage?.local) {
      browser.storage.local.get(keys).then(cb).catch(() => cb({}));
    } else {
      extApi.storage.local.get(keys, cb);
    }
  };

  const storageSet = (obj, cb) => {
    if (typeof browser !== 'undefined' && browser.storage?.local) {
      browser.storage.local.set(obj).then(() => cb && cb()).catch(() => {});
    } else {
      extApi.storage.local.set(obj, cb || (() => {}));
    }
  };

  const parseJsonSafe = (raw, fallback) => {
    if (raw === undefined || raw === null) return fallback;
    if (typeof raw !== 'string') return raw;
    try { return JSON.parse(raw); } catch { return fallback; }
  };

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  /* ==================== 1. POWER SWITCH & LIVE SPEED DECK ==================== */
  const renderPower = () => {
    document.body.classList.toggle('addon-off', !addonEnabled);
    if (powerToggleBtn) {
      powerToggleBtn.classList.toggle('off', !addonEnabled);
      powerToggleBtn.textContent = addonEnabled ? '⏻ ON' : '⏻ OFF';
    }
  };

  if (powerToggleBtn) {
    powerToggleBtn.addEventListener('click', () => {
      addonEnabled = !addonEnabled;
      renderPower();
      storageSet({ mvc_addon_enabled: addonEnabled }, () => {
        showStatus(addonEnabled ? '⚡ Extension Enabled on all tabs!' : '⏸️ Extension Paused globally', !addonEnabled);
      });
    });
  }

  document.querySelectorAll('#liveSpeedDeck .deck-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!addonEnabled) {
        showStatus('Enable ⏻ ON first to control media', true);
        return;
      }
      const action = btn.dataset.cmd;
      const val = btn.dataset.val !== undefined ? parseFloat(btn.dataset.val) : null;
      const cmd = { id: `${Date.now()}_${++cmdSeq}`, ts: Date.now(), action, val };
      storageSet({ mvc_popup_cmd: cmd }, () => {
        showStatus(action === 'toggleHide'
          ? '👀 Show/Hide ready — return to video tab!'
          : `⚡ Sent ${btn.textContent.trim()} to active player`);
      });
    });
  });

  /* ==================== 1B. 1-TAP CURRENT SITE BAR ==================== */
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
    const rule = siteRules.find(r => r.pattern.toLowerCase() === host);
    const isDis = Boolean(rule && rule.enabled === false);
    const isPinned = Boolean(rule && rule.enabled !== false && Number.isFinite(Number(rule.speed)));
    curSiteToggleBtn.textContent = isDis ? '✅ Enable' : '🚫 Disable';
    curSiteToggleBtn.className = 'site-bar-btn ' + (isDis ? 'ok' : 'danger');
    curSitePinBtn.textContent = isPinned ? `📌 ${Number(rule.speed).toFixed(2)}×` : `⚡ Pin ${rateNum.toFixed(2)}×`;
    curSitePinBtn.className = 'site-bar-btn' + (isPinned ? ' ok' : '');
    curSitePinBtn.title = isPinned ? `Unpin custom speed for ${host}` : `Pin ${rateNum.toFixed(2)}× as default for ${host}`;
  };

  curSiteToggleBtn?.addEventListener('click', () => {
    const host = (activeSite?.host || '').toLowerCase();
    if (!host) return;
    const idx = siteRules.findIndex(r => r.pattern.toLowerCase() === host);
    if (idx !== -1 && siteRules[idx].enabled === false) {
      siteRules.splice(idx, 1);
      renderSiteRules();
      persistSiteRules(`✅ Re-enabled OVC on ${host}`);
    } else {
      const entry = { pattern: host, enabled: false, speed: null };
      if (idx !== -1) siteRules[idx] = entry;
      else siteRules.unshift(entry);
      renderSiteRules();
      persistSiteRules(`🚫 Disabled OVC on ${host}`);
    }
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
      if (idx !== -1) siteRules[idx] = entry;
      else siteRules.unshift(entry);
      renderSiteRules();
      persistSiteRules(`⚡ Pinned ${rateNum.toFixed(2)}× for ${host}`);
    }
  });

  /* ==================== 2. TABS NAVIGATION ==================== */
  const switchTab = name => {
    [
      ['style', tabStyleBtn, secStyle],
      ['sites', tabSitesBtn, secSites],
      ['config', tabConfigBtn, secConfig],
      ['keys', tabKeysBtn, secKeys]
    ].forEach(([id, btn, sec]) => {
      const on = id === name;
      if (btn) btn.classList.toggle('active', on);
      if (sec) sec.classList.toggle('active', on);
    });
  };

  if (tabStyleBtn) tabStyleBtn.addEventListener('click', () => switchTab('style'));
  if (tabSitesBtn) tabSitesBtn.addEventListener('click', () => switchTab('sites'));
  if (tabConfigBtn) tabConfigBtn.addEventListener('click', () => switchTab('config'));
  if (tabKeysBtn) tabKeysBtn.addEventListener('click', () => switchTab('keys'));

  /* ==================== 3. STYLE & CUSTOM CSS ==================== */
  const renderStyle = st => {
    currentStyle = Object.assign({}, DEFAULT_STYLE, st || {});
    if (currentStyle.theme === 'bubbles') currentStyle.theme = 'dewdrop';
    document.querySelectorAll('#themeList .theme-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.theme === currentStyle.theme);
    });
    document.querySelectorAll('#dockSizeGroup .seg-opt').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.size === currentStyle.dockSize);
    });
    document.querySelectorAll('#skipIconsGroup .seg-opt').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.skip === currentStyle.skipIcons);
    });
  };

  const saveStyle = (patch, msg) => {
    renderStyle(Object.assign({}, currentStyle, patch));
    storageSet({ mvc_addon_style: currentStyle }, () => {
      showStatus(msg || '✨ Style applied live to all tabs!');
    });
  };

  document.querySelectorAll('#themeList .theme-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const name = btn.querySelector('.theme-name')?.textContent || btn.dataset.theme;
      saveStyle({ theme: btn.dataset.theme }, `🎨 ${name} applied live!`);
    });
  });

  document.querySelectorAll('#dockSizeGroup .seg-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      saveStyle({ dockSize: btn.dataset.size }, `📐 Dock size: ${btn.textContent}`);
    });
  });

  document.querySelectorAll('#skipIconsGroup .seg-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      saveStyle({ skipIcons: btn.dataset.skip }, `✨ Skip icons: ${btn.textContent}`);
    });
  });

  document.getElementById('saveCustomCssBtn')?.addEventListener('click', () => {
    const css = (customCssInput?.value || '').slice(0, 32768);
    storageSet({ mvc_addon_custom_css: css }, () => {
      showStatus(css.trim() ? '✓ Custom CSS applied live!' : '✓ Custom CSS cleared!');
    });
  });

  document.getElementById('clearCustomCssBtn')?.addEventListener('click', () => {
    if (customCssInput) customCssInput.value = '';
    storageSet({ mvc_addon_custom_css: '' }, () => {
      showStatus('✓ Custom CSS cleared!');
    });
  });

  document.getElementById('resetStyleBtn')?.addEventListener('click', () => {
    if (customCssInput) customCssInput.value = '';
    renderStyle(DEFAULT_STYLE);
    storageSet({ mvc_addon_style: DEFAULT_STYLE, mvc_addon_custom_css: '' }, () => {
      showStatus('↺ Style & CSS reset to Crystal Dewdrop Pro!');
    });
  });

  /* ==================== 4. PER-SITE RULES ENGINE (DOM SAFE) ==================== */
  const isValidPattern = raw => {
    const p = String(raw || '').trim();
    if (!p) return false;
    if (!p.startsWith('/')) return true;
    const parts = p.split('/');
    if (parts.length < 3) return false;
    const hasFlags = /\/(?!.*(.).*\1)[gimsuy]*$/.test(p);
    const flags = hasFlags ? parts.pop() : '';
    const rx = parts.slice(1, hasFlags ? undefined : -1).join('/');
    if (!rx) return false;
    try { new RegExp(rx, flags); return true; } catch { return false; }
  };

  const sanitizeRules = list => {
    if (!Array.isArray(list)) return DEFAULT_SITE_RULES.map(r => Object.assign({}, r));
    const out = [];
    for (let i = 0; i < list.length && out.length < 200; i++) {
      const r = list[i];
      if (!r || typeof r.pattern !== 'string') continue;
      const pat = r.pattern.trim();
      if (!pat) continue;
      const enabled = r.enabled !== false;
      const sp = (enabled && Number.isFinite(Number(r.speed))) ? clamp(Math.round(Number(r.speed) * 100) / 100, 0.1, 16) : null;
      out.push({ pattern: pat, enabled, speed: sp });
    }
    return out;
  };

  const syncRuleSpeedInputVis = () => {
    if (!newRuleMode || !newRuleSpeed) return;
    newRuleSpeed.style.display = newRuleMode.value === 'speed' ? 'block' : 'none';
  };
  newRuleMode?.addEventListener('change', syncRuleSpeedInputVis);
  syncRuleSpeedInputVis();

  const persistSiteRules = msg => {
    storageSet({ mvc_addon_site_rules: siteRules }, () => {
      showStatus(msg || '✓ Site rules updated live!');
    });
  };

  const renderSiteRules = () => {
    if (!siteRulesList) return;
    siteRulesList.replaceChildren();
    renderCurrentSiteBar();
    if (!siteRules.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-note';
      empty.textContent = 'No site rules configured — OVC active on all sites.';
      siteRulesList.appendChild(empty);
      return;
    }
    siteRules.forEach((rule, idx) => {
      const item = document.createElement('div');
      item.className = 'site-item';

      const patEl = document.createElement('span');
      patEl.className = 'site-pat';
      patEl.textContent = rule.pattern;
      patEl.title = rule.pattern;

      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'site-pill' + (rule.enabled === false ? ' disabled' : '');
      pill.textContent = rule.enabled === false ? '🚫 Disabled' : `⚡ ${(rule.speed || 1.5).toFixed(2)}×`;
      pill.title = 'Click to toggle Disable / Custom Speed';
      pill.addEventListener('click', () => {
        if (rule.enabled === false) {
          rule.enabled = true;
          rule.speed = rule.speed || 1.5;
        } else {
          rule.enabled = false;
          rule.speed = null;
        }
        renderSiteRules();
        persistSiteRules(`Updated rule: ${rule.pattern}`);
      });

      item.append(patEl, pill);

      if (rule.enabled !== false) {
        const spInp = document.createElement('input');
        spInp.type = 'number';
        spInp.className = 'site-spd-inp';
        spInp.min = '0.1';
        spInp.max = '16';
        spInp.step = '0.1';
        spInp.value = String(rule.speed || 1.5);
        spInp.addEventListener('change', () => {
          const n = parseFloat(spInp.value);
          if (Number.isFinite(n)) {
            rule.speed = clamp(Math.round(n * 100) / 100, 0.1, 16);
            renderSiteRules();
            persistSiteRules(`Speed ${rule.speed}× saved for ${rule.pattern}`);
          }
        });
        item.appendChild(spInp);
      }

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'site-del';
      del.textContent = '✕';
      del.title = 'Remove Rule';
      del.addEventListener('click', () => {
        siteRules.splice(idx, 1);
        renderSiteRules();
        persistSiteRules('🗑️ Site rule removed');
      });

      item.appendChild(del);
      siteRulesList.appendChild(item);
    });
  };

  document.getElementById('addSiteRuleBtn')?.addEventListener('click', () => {
    const pat = (newRulePattern?.value || '').trim();
    if (!pat) return showStatus('Enter a domain, path, or /regex/', true);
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
  });

  document.getElementById('resetSiteRulesBtn')?.addEventListener('click', () => {
    siteRules = DEFAULT_SITE_RULES.map(r => Object.assign({}, r));
    renderSiteRules();
    persistSiteRules('↺ Restored default site rules!');
  });

  /* ==================== 5. CORE BEHAVIOR, 23 CONFIGS & JSON BACKUP ==================== */
  const renderSpeedScope = () => {
    document.querySelectorAll('#speedScopeGroup .seg-opt').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.scope === speedScope);
    });
  };

  document.querySelectorAll('#speedScopeGroup .seg-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      speedScope = btn.dataset.scope === 'global' ? 'global' : 'site';
      renderSpeedScope();
      storageSet({ mvc_addon_speed_scope: speedScope }, () => {
        showStatus(speedScope === 'site'
          ? '🌐 Speed Memory: Per-Site (separate per website)'
          : '🌍 Speed Memory: Global (synced across all sites)');
      });
    });
  });

  const renderVolScope = () => {
    document.querySelectorAll('#volScopeGroup .seg-opt').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.vscope === volScope);
    });
  };

  document.querySelectorAll('#volScopeGroup .seg-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      volScope = btn.dataset.vscope === 'site' ? 'site' : 'global';
      renderVolScope();
      storageSet({ mvc_addon_vol_scope: volScope }, () => {
        showStatus(volScope === 'site'
          ? '🔊 Volume Memory: Per-Site (1–100% per website)'
          : '🌍 Volume Memory: Global (synced across all sites)');
      });
    });
  });

  const renderCore = () => {
    ['selfCorrect', 'rememberSpeed', 'audioSupport', 'startHidden'].forEach(k => {
      const btn = document.getElementById('sw_' + k);
      if (btn) btn.classList.toggle('on', Boolean(coreState[k]));
    });
    renderSpeedScope();
    renderVolScope();
    const defEl = document.getElementById('core_defaultSpeed');
    const prefEl = document.getElementById('core_preferredSpeed');
    if (defEl) defEl.value = String(coreState.defaultSpeed);
    if (prefEl) prefEl.value = String(coreState.preferredSpeed);
  };

  ['selfCorrect', 'rememberSpeed', 'audioSupport', 'startHidden'].forEach(k => {
    const btn = document.getElementById('sw_' + k);
    if (!btn) return;
    btn.addEventListener('click', () => {
      coreState[k] = !coreState[k];
      renderCore();
      storageSet({ ['mvc_' + k]: JSON.stringify(coreState[k]) }, () => {
        showStatus(`✓ ${k}: ${coreState[k] ? 'ON' : 'OFF'}`);
      });
    });
  });

  ['defaultSpeed', 'preferredSpeed'].forEach(k => {
    const inp = document.getElementById('core_' + k);
    if (!inp) return;
    inp.addEventListener('change', () => {
      const n = parseFloat(inp.value);
      if (!Number.isFinite(n)) { inp.value = String(coreState[k]); return; }
      const v = clamp(Math.round(n * 100) / 100, 0.1, 16);
      coreState[k] = v;
      inp.value = String(v);
      const payload = { ['mvc_' + k]: JSON.stringify(v) };
      if (k === 'defaultSpeed' && coreState.rememberSpeed && speedScope === 'global') payload.mvc_last_rate = JSON.stringify(v);
      storageSet(payload, () => showStatus(`✓ ${k === 'defaultSpeed' ? 'Default' : 'Fast'} Speed: ${v}×`));
    });
  });

  const renderConfig = cfg => {
    Object.keys(DEFAULT_CONFIG).forEach(k => {
      const el = document.getElementById('cfg_' + k);
      if (!el) return;
      const val = cfg[k] !== undefined ? cfg[k] : DEFAULT_CONFIG[k];
      el.value = Array.isArray(val) ? val.filter(n => n > 0).join(', ') : String(val);
    });
  };

  document.getElementById('saveConfigBtn').addEventListener('click', () => {
    const newCfg = {};
    Object.keys(DEFAULT_CONFIG).forEach(k => {
      const el = document.getElementById('cfg_' + k);
      if (!el) return;
      if (ARRAY_KEYS.includes(k)) {
        const arr = el.value.split(',').map(s => parseFloat(s.trim())).filter(n => Number.isFinite(n) && n > 0);
        newCfg[k] = arr.length > 0 ? arr : DEFAULT_CONFIG[k];
      } else {
        const parsed = parseFloat(el.value);
        newCfg[k] = Number.isFinite(parsed) ? parsed : DEFAULT_CONFIG[k];
      }
    });
    storageSet({ mvc_addon_config: newCfg }, () => {
      showStatus('✓ All Configs saved & applied live!');
    });
  });

  document.getElementById('resetConfigBtn').addEventListener('click', () => {
    coreState = Object.assign({}, DEFAULT_CORE);
    speedScope = 'site';
    volScope = 'global';
    renderCore();
    renderConfig(DEFAULT_CONFIG);
    storageSet({
      mvc_addon_config: DEFAULT_CONFIG,
      mvc_addon_speed_scope: 'site',
      mvc_addon_vol_scope: 'global',
      mvc_selfCorrect: 'true',
      mvc_rememberSpeed: 'true',
      mvc_audioSupport: 'true',
      mvc_startHidden: 'false',
      mvc_defaultSpeed: '1',
      mvc_preferredSpeed: '1.8'
    }, () => showStatus('↺ All Configs reset to defaults!'));
  });

  /* ==================== 6. CHORD SHORTCUTS & EXCLUSIVE MODE ==================== */
  const renderExclusiveSw = () => {
    if (swExclusive) swExclusive.classList.toggle('on', Boolean(exclusiveKeys));
  };

  swExclusive?.addEventListener('click', () => {
    exclusiveKeys = !exclusiveKeys;
    renderExclusiveSw();
    storageSet({ mvc_addon_exclusive_keys: exclusiveKeys }, () => {
      showStatus(`Exclusive Shortcuts: ${exclusiveKeys ? 'ON' : 'OFF'}`);
    });
  });

  const areArrowsCurrentlyEnabled = () => {
    return Object.keys(DEFAULT_KEYS).some(k => {
      const el = document.getElementById('key_' + k);
      return el && /(^|\+)Arrow(Left|Right|Up|Down)$/i.test(el.value.trim());
    });
  };

  const updateArrowToggleBtn = () => {
    if (!disableArrowsBtn) return;
    if (areArrowsCurrentlyEnabled()) {
      disableArrowsBtn.textContent = '🚫 Disable Arrow Keys (←/→)';
      disableArrowsBtn.style.background = 'rgba(255, 159, 10, 0.16)';
      disableArrowsBtn.style.borderColor = 'rgba(255, 159, 10, 0.38)';
      disableArrowsBtn.style.color = '#ffd60a';
    } else {
      disableArrowsBtn.textContent = '✅ Enable Arrow Keys (←/→)';
      disableArrowsBtn.style.background = 'rgba(48, 209, 88, 0.20)';
      disableArrowsBtn.style.borderColor = 'rgba(48, 209, 88, 0.45)';
      disableArrowsBtn.style.color = '#4ade80';
    }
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

  const formatRecordedChord = e => {
    const mods = [];
    if (e.ctrlKey) mods.push('Ctrl');
    if (e.altKey) mods.push('Alt');
    if (e.metaKey) mods.push('Meta');
    const code = e.code || '';
    let base = e.key === ' ' ? 'Space' : e.key;
    if (e.shiftKey) {
      const isLetterOrNamed = /^Key[A-Z]$/.test(code) || base.length > 1 || base === 'Space';
      if (isLetterOrNamed || mods.length > 0) mods.push('Shift');
    }
    if (/^Key([A-Z])$/.test(code)) base = code.slice(3).toLowerCase();
    else if (/^Digit([0-9])$/.test(code) && (e.ctrlKey || e.altKey || e.shiftKey || e.metaKey)) base = code.slice(5);
    else if (base.length === 1) base = base.toLowerCase();
    return mods.length ? `${mods.join('+')}+${base}` : base;
  };

  Object.keys(DEFAULT_KEYS).forEach(k => {
    const el = document.getElementById('key_' + k);
    if (!el) return;
    el.addEventListener('keydown', e => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape' || e.key === 'Tab') {
        el.blur();
        return;
      }
      if ((e.key === 'Backspace' || e.key === 'Delete') && !e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey) {
        el.value = 'None';
        el.blur();
        updateArrowToggleBtn();
        return;
      }
      if (['Shift', 'Control', 'Alt', 'Meta', 'Dead', 'Process'].includes(e.key)) return;
      el.value = formatRecordedChord(e);
      el.blur();
      updateArrowToggleBtn();
    });
  });

  const saveCurrentKeys = msg => {
    const newKeys = {};
    Object.keys(DEFAULT_KEYS).forEach(k => {
      const el = document.getElementById('key_' + k);
      if (!el) return;
      const v = el.value.trim();
      newKeys[k] = (!v || v === 'None') ? 'None' : v;
    });
    updateArrowToggleBtn();
    storageSet({ mvc_addon_keys: newKeys }, () => {
      showStatus(msg || '✓ Custom shortcuts saved!');
    });
  };

  document.getElementById('saveKeysBtn').addEventListener('click', () => {
    saveCurrentKeys('✓ Custom shortcuts saved!');
  });

  disableArrowsBtn.addEventListener('click', () => {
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

  document.getElementById('resetKeysBtn').addEventListener('click', () => {
    exclusiveKeys = false;
    renderExclusiveSw();
    renderKeys(DEFAULT_KEYS);
    storageSet({ mvc_addon_keys: DEFAULT_KEYS, mvc_addon_exclusive_keys: false }, () => {
      showStatus('↺ Shortcuts reset to defaults!');
    });
  });

  /* ==================== 7. JSON EXPORT / IMPORT BACKUP ==================== */
  document.getElementById('exportJsonBtn')?.addEventListener('click', () => {
    storageGet(null, all => {
      const clean = {};
      Object.entries(all || {}).forEach(([k, v]) => {
        if (k.startsWith('mvc_') && k !== 'mvc_popup_cmd' && k !== 'mvc_active_site') clean[k] = v;
      });
      const blob = new Blob([JSON.stringify({ app: 'open-video-controller', version: '30.2.4', settings: clean }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'open-video-controller-30.2.4-backup.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showStatus('⬇️ Backup JSON exported!');
    });
  });

  const importFileEl = document.getElementById('importJsonFile');
  document.getElementById('importJsonBtn')?.addEventListener('click', () => importFileEl?.click());
  importFileEl?.addEventListener('change', () => {
    const f = importFileEl.files?.[0];
    importFileEl.value = '';
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const src = (parsed && typeof parsed.settings === 'object' && parsed.settings) ? parsed.settings : parsed;
        if (!src || typeof src !== 'object' || Array.isArray(src)) throw new Error('Invalid JSON');
        const safe = {};
        if (typeof src.mvc_addon_enabled === 'boolean') safe.mvc_addon_enabled = src.mvc_addon_enabled;
        if (typeof src.mvc_addon_exclusive_keys === 'boolean') safe.mvc_addon_exclusive_keys = src.mvc_addon_exclusive_keys;
        if (src.mvc_addon_speed_scope === 'site' || src.mvc_addon_speed_scope === 'global') safe.mvc_addon_speed_scope = src.mvc_addon_speed_scope;
        if (src.mvc_site_speeds && typeof src.mvc_site_speeds === 'object' && !Array.isArray(src.mvc_site_speeds)) {
          const cleanSp = {};
          Object.entries(src.mvc_site_speeds).slice(0, 200).forEach(([h, v]) => {
            if (typeof h === 'string' && h && h.length <= 160 && v && Number.isFinite(Number(v.r)) && Number(v.r) >= 0.1 && Number(v.r) <= 16) {
              cleanSp[h.toLowerCase()] = { r: Math.round(Number(v.r) * 100) / 100, t: Number(v.t) || 0 };
            }
          });
          safe.mvc_site_speeds = cleanSp;
        }
        if (src.mvc_addon_vol_scope === 'site' || src.mvc_addon_vol_scope === 'global') safe.mvc_addon_vol_scope = src.mvc_addon_vol_scope;
        if (src.mvc_site_volumes && typeof src.mvc_site_volumes === 'object' && !Array.isArray(src.mvc_site_volumes)) {
          const cleanVol = {};
          Object.entries(src.mvc_site_volumes).slice(0, 200).forEach(([h, v]) => {
            if (typeof h === 'string' && h && h.length <= 160 && v && Number.isFinite(Number(v.v)) && Number(v.v) >= 1 && Number(v.v) <= 100) {
              cleanVol[h.toLowerCase()] = { v: Math.min(100, Math.max(1, Math.round(Number(v.v)))), t: Number(v.t) || 0 };
            }
          });
          safe.mvc_site_volumes = cleanVol;
        }
        if (typeof src.mvc_addon_custom_css === 'string') safe.mvc_addon_custom_css = src.mvc_addon_custom_css.slice(0, 32768);
        if (Array.isArray(src.mvc_addon_site_rules)) safe.mvc_addon_site_rules = sanitizeRules(src.mvc_addon_site_rules);
        if (src.mvc_addon_style && typeof src.mvc_addon_style === 'object') {
          safe.mvc_addon_style = Object.assign({}, DEFAULT_STYLE, src.mvc_addon_style);
        }
        if (src.mvc_addon_config && typeof src.mvc_addon_config === 'object') {
          const c = {};
          Object.keys(DEFAULT_CONFIG).forEach(k => {
            if (ARRAY_KEYS.includes(k)) {
              const arr = Array.isArray(src.mvc_addon_config[k]) ? src.mvc_addon_config[k].map(Number).filter(n => Number.isFinite(n) && n > 0) : [];
              c[k] = arr.length ? arr : DEFAULT_CONFIG[k];
            } else {
              const n = Number(src.mvc_addon_config[k]);
              c[k] = Number.isFinite(n) ? n : DEFAULT_CONFIG[k];
            }
          });
          safe.mvc_addon_config = c;
        }
        if (src.mvc_addon_keys && typeof src.mvc_addon_keys === 'object') {
          const ks = Object.assign({}, DEFAULT_KEYS);
          Object.keys(DEFAULT_KEYS).forEach(k => {
            if (typeof src.mvc_addon_keys[k] === 'string' && src.mvc_addon_keys[k].trim()) {
              ks[k] = src.mvc_addon_keys[k].trim().slice(0, 40);
            }
          });
          safe.mvc_addon_keys = ks;
        }
        ['mvc_selfCorrect', 'mvc_rememberSpeed', 'mvc_audioSupport', 'mvc_startHidden', 'mvc_keepInScreen', 'mvc_keyboardShortcuts', 'mvc_defaultSpeed', 'mvc_preferredSpeed', 'mvc_skipSeconds', 'mvc_last_rate', 'mvc_autoplayMode'].forEach(rk => {
          if (src[rk] !== undefined) safe[rk] = typeof src[rk] === 'string' ? src[rk] : JSON.stringify(src[rk]);
        });
        if (!Object.keys(safe).length) throw new Error('Empty backup');
        storageSet(safe, () => {
          hydratePopup();
          showStatus('⬆️ Backup imported & applied live!');
        });
      } catch {
        showStatus('⚠️ Invalid backup JSON file', true);
      }
    };
    reader.readAsText(f);
  });

  /* ==================== 8. INITIAL HYDRATION ==================== */
  const hydratePopup = () => {
    storageGet(null, res => {
      const r = res || {};
      addonEnabled = r.mvc_addon_enabled !== false;
      exclusiveKeys = Boolean(r.mvc_addon_exclusive_keys);
      speedScope = r.mvc_addon_speed_scope === 'global' ? 'global' : 'site';
      volScope = r.mvc_addon_vol_scope === 'site' ? 'site' : 'global';
      activeSite = (r.mvc_active_site && typeof r.mvc_active_site === 'object') ? r.mvc_active_site : null;
      siteRules = Array.isArray(r.mvc_addon_site_rules)
        ? sanitizeRules(r.mvc_addon_site_rules)
        : DEFAULT_SITE_RULES.map(x => Object.assign({}, x));

      coreState = {
        selfCorrect: typeof parseJsonSafe(r.mvc_selfCorrect, true) === 'boolean' ? parseJsonSafe(r.mvc_selfCorrect, true) : true,
        rememberSpeed: typeof parseJsonSafe(r.mvc_rememberSpeed, true) === 'boolean' ? parseJsonSafe(r.mvc_rememberSpeed, true) : true,
        audioSupport: typeof parseJsonSafe(r.mvc_audioSupport, true) === 'boolean' ? parseJsonSafe(r.mvc_audioSupport, true) : true,
        startHidden: typeof parseJsonSafe(r.mvc_startHidden, false) === 'boolean' ? parseJsonSafe(r.mvc_startHidden, false) : false,
        defaultSpeed: clamp(Number(parseJsonSafe(r.mvc_defaultSpeed, 1.0)) || 1.0, 0.1, 16),
        preferredSpeed: clamp(Number(parseJsonSafe(r.mvc_preferredSpeed, 1.8)) || 1.8, 0.1, 16)
      };

      const cfg = Object.assign({}, DEFAULT_CONFIG, r.mvc_addon_config || {});
      const keys = Object.assign({}, DEFAULT_KEYS, r.mvc_addon_keys || {});
      const style = Object.assign({}, DEFAULT_STYLE, r.mvc_addon_style || {});
      if (customCssInput) customCssInput.value = typeof r.mvc_addon_custom_css === 'string' ? r.mvc_addon_custom_css : '';

      renderPower();
      renderStyle(style);
      renderSiteRules();
      renderCurrentSiteBar();
      renderCore();
      renderConfig(cfg);
      renderExclusiveSw();
      renderKeys(keys);
    });
  };

  extApi?.storage?.onChanged?.addListener?.((changes, area) => {
    if (area !== 'local' && area) return;
    if (changes.mvc_active_site !== undefined) {
      activeSite = (changes.mvc_active_site.newValue && typeof changes.mvc_active_site.newValue === 'object')
        ? changes.mvc_active_site.newValue
        : null;
      renderCurrentSiteBar();
    }
  });

  hydratePopup();
})();