(() => {
  'use strict';

  const ctrl = window.__mvcCtrl;
  const api = globalThis.browser ?? globalThis.chrome ?? null;
  const storeApi = api?.storage?.local;
  if (!ctrl || !ctrl.settings || !storeApi) return;

  const C = ctrl._C || null;
  const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const mem = new Map();
  const dirty = new Set();
  const pendingWrites = new Map();
  const selfWriteAt = new Map();
  let loaded = false;
  let greeted = false;
  let addonEnabled = true;
  let exclusiveKeys = false;
  let speedScope = 'site';
  let siteSpeeds = Object.create(null);
  let volScope = 'global';
  let siteVolumes = Object.create(null);
  let lastCmdId = '';

  const MAX_SITE_SPEEDS = 200;
  const MAX_SITE_VOLUMES = 200;
  const getSiteHost = () => {
    try {
      const h = (location.hostname || '').replace(/^(www|m)\./i, '').toLowerCase();
      return h || (location.protocol === 'file:' ? '__local_file__' : '__local__');
    } catch { return '__local__'; }
  };
  const SITE_HOST = getSiteHost();

  const sanitizeSiteSpeeds = raw => {
    const out = Object.create(null);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    const entries = Object.entries(raw).filter(([h, v]) => (
      typeof h === 'string' && h && h.length <= 160 && !BAD_KEYS.has(h.toLowerCase()) && v &&
      Number.isFinite(Number(v.r)) && Number(v.r) >= 0.1 && Number(v.r) <= 16
    ));
    entries.sort((a, b) => (Number(b[1].t) || 0) - (Number(a[1].t) || 0));
    for (let i = 0; i < Math.min(entries.length, MAX_SITE_SPEEDS); i++) {
      const [h, v] = entries[i];
      out[h.toLowerCase()] = { r: Math.round(Number(v.r) * 100) / 100, t: Number(v.t) || 0 };
    }
    return out;
  };

  const sanitizeSiteVolumes = raw => {
    const out = Object.create(null);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    const entries = Object.entries(raw).filter(([h, v]) => (
      typeof h === 'string' && h && h.length <= 160 && !BAD_KEYS.has(h.toLowerCase()) && v &&
      Number.isFinite(Number(v.v)) && Number(v.v) >= 1 && Number(v.v) <= 100
    ));
    entries.sort((a, b) => (Number(b[1].t) || 0) - (Number(a[1].t) || 0));
    for (let i = 0; i < Math.min(entries.length, MAX_SITE_VOLUMES); i++) {
      const [h, v] = entries[i];
      out[h.toLowerCase()] = { v: Math.min(100, Math.max(1, Math.round(Number(v.v)))), t: Number(v.t) || 0 };
    }
    return out;
  };

  const DEFAULT_SITE_RULES = [
    { pattern: 'imgur.com', enabled: false, speed: null },
    { pattern: 'teams.microsoft.com', enabled: false, speed: null },
    { pattern: 'meet.google.com', enabled: false, speed: null }
  ];
  const cloneDefaultRules = () => (typeof structuredClone === 'function'
    ? structuredClone(DEFAULT_SITE_RULES)
    : DEFAULT_SITE_RULES.map(r => ({ ...r })));
  let siteRules = cloneDefaultRules();
  let compiledRules = [];

  const ADDON_META_KEYS = new Set([
    'mvc_addon_config',
    'mvc_addon_keys',
    'mvc_addon_style',
    'mvc_addon_enabled',
    'mvc_addon_site_rules',
    'mvc_addon_custom_css',
    'mvc_addon_exclusive_keys',
    'mvc_addon_speed_scope',
    'mvc_site_speeds',
    'mvc_addon_vol_scope',
    'mvc_site_volumes',
    'mvc_active_site',
    'mvc_popup_cmd'
  ]);

  const toStoreVal = v => (typeof v === 'string' ? v : JSON.stringify(v));
  const isRuntimeKey = k => k.startsWith('mvc_') && !ADDON_META_KEYS.has(k);
  const trackSelfWrite = (k, p) => {
    selfWriteAt.set(k, performance.now());
    if (!p || typeof p.then !== 'function') return;
    pendingWrites.set(k, (pendingWrites.get(k) || 0) + 1);
    const done = () => {
      selfWriteAt.set(k, performance.now());
      const n = (pendingWrites.get(k) || 1) - 1;
      if (n <= 0) pendingWrites.delete(k);
      else pendingWrites.set(k, n);
    };
    p.then(done, done);
  };

  /* ==================== 1. SITE RULES COMPILER & MATCHER ==================== */
  const regStrip = /^[\r\t\f\v ]+|[\r\t\f\v ]+$/gm;
  const regEndsWithFlags = /\/(?!.*(.).*\1)[dgimsuvy]*$/;
  const escapeRegExp = typeof RegExp.escape === 'function'
    ? str => RegExp.escape(str)
    : str => str.replace(/[|\\{}()[\]^$+*?.]/g, '\\$&');

  const compilePattern = raw => {
    if (typeof raw !== 'string') return null;
    const pattern = raw.replace(regStrip, '');
    if (!pattern || pattern.length > 200) return null;
    if (pattern.startsWith('/')) {
      try {
        const parts = pattern.split('/');
        if (parts.length < 3) return null;
        const hasFlags = regEndsWithFlags.test(pattern);
        const rawFlags = hasFlags ? parts.pop() : '';
        const flags = rawFlags.replace(/[gy]/g, '');
        const regex = parts.slice(1, hasFlags ? undefined : -1).join('/');
        if (!regex || regex.length > 180) return null;
        return { rx: new RegExp(regex, flags), hostOnly: false };
      } catch {
        return null;
      }
    }
    const looksLikeDomain = pattern.includes('.') && !pattern.includes('/');
    if (looksLikeDomain) {
      return { domain: pattern.toLowerCase(), hostOnly: true };
    }
    return { rx: new RegExp(escapeRegExp(pattern), 'i'), hostOnly: false };
  };

  const setSiteRules = list => {
    siteRules = Array.isArray(list) ? list : cloneDefaultRules();
    compiledRules = [];
    for (let i = 0; i < siteRules.length; i++) {
      const rule = siteRules[i];
      const compiled = typeof rule?.pattern === 'string' ? compilePattern(rule.pattern) : null;
      if (compiled) compiledRules.push({ rule, compiled });
    }
  };
  setSiteRules(siteRules);

  const matchSiteRule = (href, hostname = location.hostname) => {
    if (!compiledRules.length) return null;
    const hostStr = String(hostname || '').toLowerCase();
    const safeHref = String(href || '').slice(0, 2048);
    for (let i = 0; i < compiledRules.length; i++) {
      const { rule, compiled } = compiledRules[i];
      if (compiled.hostOnly) {
        if (hostStr === compiled.domain || hostStr.endsWith('.' + compiled.domain)) return rule;
      } else if (compiled.rx.test(safeHref)) {
        return rule;
      }
    }
    return null;
  };

  const syncSiteAndPowerState = () => {
    if (typeof ctrl.applySiteRule !== 'function') return;
    if (!addonEnabled) {
      ctrl.applySiteRule({ enabled: false, speed: null });
      return;
    }
    const matched = matchSiteRule(location.href, location.hostname);
    ctrl.applySiteRule(matched);
  };

  ctrl._onUrlChange = syncSiteAndPowerState;
  window.addEventListener('popstate', syncSiteAndPowerState, { passive: true });
  window.addEventListener('hashchange', syncSiteAndPowerState, { passive: true });
  window.addEventListener('yt-navigate-finish', syncSiteAndPowerState, { passive: true });
  try {
    if (typeof window.Navigation === 'function' && window.navigation instanceof window.Navigation && typeof window.navigation.addEventListener === 'function') {
      window.navigation.addEventListener('currententrychange', syncSiteAndPowerState, { passive: true });
    }
  } catch {}

  /* ==================== 2. GLOBAL & PER-SITE EXTENSION STORAGE BRIDGE ==================== */
  let siteSpeedWriteChain = Promise.resolve();
  const readStorageKey = async key => {
    try {
      const res = await storeApi.get(key);
      return res?.[key];
    } catch { return undefined; }
  };

  const persistSiteSpeedPatch = (host, entryOrNull) => {
    const hKey = String(host || '').toLowerCase();
    if (!hKey || BAD_KEYS.has(hKey)) return;
    if (entryOrNull) {
      siteSpeeds[hKey] = entryOrNull;
      siteSpeeds = sanitizeSiteSpeeds(siteSpeeds);
    } else {
      delete siteSpeeds[hKey];
    }
    if (!loaded) dirty.add('mvc_site_speeds');
    selfWriteAt.set('mvc_site_speeds', performance.now());
    pendingWrites.set('mvc_site_speeds', (pendingWrites.get('mvc_site_speeds') || 0) + 1);
    const finishWrite = () => {
      selfWriteAt.set('mvc_site_speeds', performance.now());
      const n = (pendingWrites.get('mvc_site_speeds') || 1) - 1;
      if (n <= 0) pendingWrites.delete('mvc_site_speeds');
      else pendingWrites.set('mvc_site_speeds', n);
    };
    siteSpeedWriteChain = siteSpeedWriteChain.then(async () => {
      try {
        const freshRaw = await readStorageKey('mvc_site_speeds');
        const merged = sanitizeSiteSpeeds(freshRaw);
        const latestOwn = Object.hasOwn(siteSpeeds, hKey) ? siteSpeeds[hKey] : null;
        if (latestOwn) merged[hKey] = latestOwn;
        else delete merged[hKey];
        const cleanMerged = sanitizeSiteSpeeds(merged);
        siteSpeeds = cleanMerged;
        await storeApi.set({ mvc_site_speeds: { ...cleanMerged } });
      } catch {} finally {
        finishWrite();
      }
    }).catch(() => {});
  };

  let siteVolWriteChain = Promise.resolve();
  const persistSiteVolumePatch = (host, entryOrNull) => {
    const hKey = String(host || '').toLowerCase();
    if (!hKey || BAD_KEYS.has(hKey)) return;
    if (entryOrNull) {
      siteVolumes[hKey] = entryOrNull;
      siteVolumes = sanitizeSiteVolumes(siteVolumes);
    } else {
      delete siteVolumes[hKey];
    }
    if (!loaded) dirty.add('mvc_site_volumes');
    selfWriteAt.set('mvc_site_volumes', performance.now());
    pendingWrites.set('mvc_site_volumes', (pendingWrites.get('mvc_site_volumes') || 0) + 1);
    const finishWrite = () => {
      selfWriteAt.set('mvc_site_volumes', performance.now());
      const n = (pendingWrites.get('mvc_site_volumes') || 1) - 1;
      if (n <= 0) pendingWrites.delete('mvc_site_volumes');
      else pendingWrites.set('mvc_site_volumes', n);
    };
    siteVolWriteChain = siteVolWriteChain.then(async () => {
      try {
        const freshRaw = await readStorageKey('mvc_site_volumes');
        const merged = sanitizeSiteVolumes(freshRaw);
        const latestOwn = Object.hasOwn(siteVolumes, hKey) ? siteVolumes[hKey] : null;
        if (latestOwn) merged[hKey] = latestOwn;
        else delete merged[hKey];
        const cleanMerged = sanitizeSiteVolumes(merged);
        siteVolumes = cleanMerged;
        await storeApi.set({ mvc_site_volumes: { ...cleanMerged } });
      } catch {} finally {
        finishWrite();
      }
    }).catch(() => {});
  };

  const memStore = {
    getItem: k => {
      if (k === 'mvc_last_rate' && speedScope === 'site') {
        const entry = Object.hasOwn(siteSpeeds, SITE_HOST) ? siteSpeeds[SITE_HOST] : null;
        return (entry && Number.isFinite(entry.r)) ? String(entry.r) : null;
      }
      if (k === 'mvc_volume' && volScope === 'site') {
        const entry = Object.hasOwn(siteVolumes, SITE_HOST) ? siteVolumes[SITE_HOST] : null;
        return (entry && Number.isFinite(entry.v)) ? String(entry.v) : null;
      }
      return mem.has(k) ? mem.get(k) : null;
    },
    setItem: (k, v) => {
      if (k === 'mvc_last_rate' && speedScope === 'site') {
        const n = parseFloat(v);
        if (Number.isFinite(n) && n >= 0.1 && n <= 16) {
          persistSiteSpeedPatch(SITE_HOST, { r: Math.round(n * 100) / 100, t: Date.now() });
        }
        return;
      }
      if (k === 'mvc_volume' && volScope === 'site') {
        const n = parseFloat(v);
        if (Number.isFinite(n) && n > 0) {
          const clamped = Math.min(100, Math.max(1, Math.round(n)));
          persistSiteVolumePatch(SITE_HOST, { v: clamped, t: Date.now() });
        }
        return;
      }
      const s = String(v);
      mem.set(k, s);
      if (!loaded) dirty.add(k);
      try {
        const r = storeApi.set({ [k]: s });
        trackSelfWrite(k, r);
        r?.catch?.(() => {});
      } catch {}
    },
    removeItem: k => {
      if (k === 'mvc_last_rate' && speedScope === 'site') {
        persistSiteSpeedPatch(SITE_HOST, null);
        return;
      }
      if (k === 'mvc_volume' && volScope === 'site') {
        persistSiteVolumePatch(SITE_HOST, null);
        return;
      }
      mem.delete(k);
      if (!loaded) dirty.add(k);
      try {
        const r = storeApi.remove(k);
        trackSelfWrite(k, r);
        r?.catch?.(() => {});
      } catch {}
    }
  };

  ctrl._storeChecked = true;
  ctrl._store = memStore;

  let pendingSync = null;
  let pendingSyncTimer = null;
  const flushPendingSync = () => {
    clearTimeout(pendingSyncTimer);
    pendingSyncTimer = null;
    if (!pendingSync) return;
    if (ctrl.mode !== 'idle' || ctrl._isDraggingOwnVol) {
      pendingSyncTimer = setTimeout(flushPendingSync, 140);
      return;
    }
    const args = pendingSync;
    pendingSync = null;
    applySyncedSettings(args.volMode, args.rateUpdated, args.reconcileAuthority, args.reconcileAuthority);
  };

  const applySyncedSettings = (volMode = 'none', rateUpdated = false, allowInitialApply = false, reconcileAuthority = false) => {
    const prevBoostVol = (volMode === 'none' && ctrl.boosterEnabled && ctrl.settings.volume > 100) ? ctrl.settings.volume : null;
    const prevAudioSup = ctrl.settings.audioSupport;
    const prevStartHid = ctrl.settings.startHidden;
    ctrl.loadSettings();
    if (prevBoostVol !== null) {
      ctrl.settings.volume = prevBoostVol;
      ctrl.lastVolume = prevBoostVol;
    }
    if (reconcileAuthority) {
      ctrl._hasSessionSpeed = false;
      ctrl._arb?.resetEpoch?.();
    } else if (rateUpdated && ctrl.settings.rememberSpeed !== false && ctrl._hasSavedRate) {
      ctrl._hasSessionSpeed = true;
      ctrl._sessionRate = ctrl.settings.last_rate;
      ctrl._arb?.resetEpoch?.();
    } else if (rateUpdated) {
      ctrl._hasSessionSpeed = false;
      ctrl._arb?.resetEpoch?.();
    } else if (ctrl.settings.rememberSpeed === false) {
      ctrl._hasSessionSpeed = false;
    }
    if (ctrl.settings.startHidden !== prevStartHid) {
      ctrl._visOverride = 'auto';
      ctrl._syncPillVisibility?.();
    }
    if (ctrl.settings.audioSupport !== prevAudioSup) {
      if (!ctrl.settings.audioSupport && ctrl._isAudioMode) {
        ctrl._isAudioMode = false;
        ctrl.setActiveVideo(null, { immediateHide: true });
      } else if (ctrl.settings.audioSupport && !ctrl._siteDisabled) {
        try { document.querySelectorAll('audio').forEach(a => ctrl._trackedAudios?.add(a)); } catch {}
        ctrl.evaluateActive();
      }
    }
    const v = ctrl.activeVideo;
    if (volMode === 'removed') {
      ctrl.boosterEnabled = false;
      ctrl.voiceClarity = false;
      ctrl.audioProfile = 'off';
      ctrl.monoAudio = false;
      ctrl._userMuted = false;
      if (v) {
        const nd = ctrl.audioNodes?.get?.(v);
        if (nd?.gainNode) ctrl._setGainValue(nd, 1);
        if (nd?.hp && nd?.vocal && ctrl.sharedAudioCtx) {
          const t = ctrl.sharedAudioCtx.currentTime;
          if (typeof ctrl._rampParam === 'function') {
            ctrl._rampParam(nd.hp.frequency, 10, t, 0.02);
            if (nd.bass) ctrl._rampParam(nd.bass.gain, 0, t, 0.02);
            ctrl._rampParam(nd.vocal.gain, 0, t, 0.02);
          } else {
            nd.hp.frequency.setTargetAtTime(10, t, 0.02);
            if (nd.bass) nd.bass.gain.setTargetAtTime(0, t, 0.02);
            nd.vocal.gain.setTargetAtTime(0, t, 0.02);
          }
        }
        ctrl._syncAudioRouting(v);
        ctrl.markInternalChange();
        v.muted = false;
        ctrl._setNativeVolume(v, 1);
      }
    }
    if (v?.isConnected && !ctrl._siteDisabled) {
      if (ctrl.mode !== 'slide' && !ctrl.isTempSpeedBoost && !ctrl._nativeTempHold) {
        if (reconcileAuthority) {
          const target = ctrl._getSharedAuthoritySpeed
            ? (ctrl._getSharedAuthoritySpeed() ?? ctrl.getEffectiveDefaultSpeed())
            : ctrl.getDesiredSpeed();
          ctrl._initRateApplied?.set(v, v.currentSrc || v.src || '__nosrc__');
          if (Math.abs(v.playbackRate - target) > 0.01) {
            if (ctrl._writeRateRaw) ctrl._writeRateRaw(v, target);
            else ctrl.setVideoRate(v, target, false);
          }
        } else if (ctrl.settings.selfCorrect) {
          const dr = ctrl._getSharedAuthoritySpeed ? ctrl._getSharedAuthoritySpeed() : ctrl.getDesiredSpeed();
          if (dr !== null && Math.abs(v.playbackRate - dr) > 0.01) {
            if (ctrl._writeRateRaw) ctrl._writeRateRaw(v, dr);
            else ctrl.setVideoRate(v, dr, false);
          }
        } else if (rateUpdated || allowInitialApply) {
          ctrl._initRateApplied?.delete(v);
          ctrl._applyInitialSpeedIfNeeded?.(v);
        }
      }
      if (volMode === 'updated' && !ctrl._sleepFading) {
        let targetVol = ctrl.settings.volume;
        if (ctrl.boosterEnabled) {
          try {
            const rawN = Number(JSON.parse(memStore.getItem('mvc_volume')));
            if (Number.isFinite(rawN) && rawN > 0) targetVol = ctrl.clamp(rawN, 1, 300);
          } catch {}
        }
        ctrl.updateVolume(targetVol, false);
        ctrl._enforceAllVideos();
      } else if (ctrl.settings.hasCustomVol && prevBoostVol === null && !ctrl._sleepFading) {
        ctrl._enforceCustomVolume(v);
        ctrl._enforceAllVideos();
      }
      ctrl.applyVideoTransform();
      ctrl.applyVideoFilters();
      if (ctrl.isUIBuilt) {
        ctrl.updateSpeedDisplay();
        ctrl.updateSkipButtonText();
        ctrl.updateMuteButtonIcon();
        ctrl.updateStatusLED();
        ctrl.positionOnVideo();
      }
    } else if (ctrl.isUIBuilt) {
      ctrl.updateSkipButtonText();
      ctrl.updateStatusLED();
    }
    if (ctrl.ui?.settingsMenu) ctrl.syncSettingsUI();
  };

  /* ==================== 3. GLOBAL MVC_VIBES GREETINGS (DEFERRED FOR ZERO MENU LAG) ==================== */
  const getGlobalGreeting = () => {
    const now = new Date();
    const seen = (memStore.getItem('mvc_vibe_greet') || '').split(',').filter(Boolean);
    const pick = (key, msg) => {
      if (seen.includes(key)) return null;
      memStore.setItem('mvc_vibe_greet', [...seen.slice(-6), key].join(','));
      return msg;
    };
    let hy = null, m = 0, d = 0;
    try {
      if (typeof globalThis.Temporal?.Now?.plainDateISO === 'function') {
        const hd = globalThis.Temporal.Now.plainDateISO().withCalendar('islamic-umalqura');
        hy = hd.year; m = hd.month; d = hd.day;
      }
    } catch {}
    if (!m) {
      try {
        for (const cal of ['islamic-umalqura', 'islamic-civil']) {
          const fmt = new Intl.DateTimeFormat('en', { calendar: cal, year: 'numeric', month: 'numeric', day: 'numeric' });
          if (!fmt.resolvedOptions().calendar.includes('islamic')) continue;
          const parts = fmt.formatToParts(now);
          hy = parts.find(p => p.type === 'year')?.value || now.getFullYear();
          m = Number(parts.find(p => p.type === 'month')?.value);
          d = Number(parts.find(p => p.type === 'day')?.value);
          break;
        }
      } catch {}
    }
    if ((m === 10 && d >= 1 && d <= 3) || (m === 12 && d >= 10 && d <= 12)) {
      const msg = pick(`eid_${hy}_${m}`, '🌙 Eid Mubarak! Wishing you peace & joy • From Bangladesh');
      if (msg) return msg;
    }
    if (m === 9) {
      const msg = pick(`ram_${hy}`, '🌙 Ramadan Mubarak! Month of peace & reflection • From Bangladesh');
      if (msg) return msg;
    }
    if (now.getDay() === 5) {
      return pick(`fri_${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`, '🕌 Jummah Mubarak! Wishing you a blessed Friday • From Bangladesh');
    }
    if (!seen.length) return pick('welcome', '✨ Assalamu Alaikum (Peace be upon you)! Crafted in Bangladesh');
    return null;
  };

  const origToggle = ctrl.toggleMenu.bind(ctrl);
  ctrl.toggleMenu = function (menuEl, anchorEl) {
    origToggle(menuEl, anchorEl);
    if (!greeted && loaded && menuEl === ctrl.ui?.settingsMenu && menuEl.style.display === 'flex') {
      greeted = true;
      // Defer Hijri calendar initialization until after the menu paints (eliminates cold tap lag on Firefox Android)
      const showGreet = () => {
        const msg = getGlobalGreeting();
        if (msg) ctrl.showToast(msg, 2400);
      };
      if (typeof requestIdleCallback === 'function') requestIdleCallback(showGreet, { timeout: 400 });
      else setTimeout(showGreet, 160);
    }
  };

  /* ==================== 4. POPUP CONFIG (ALL 17) & CHORD SHORTCUTS ==================== */
  const CONFIG_MAP = {
    MIN_VIDEO_AREA: 'MIN_VIDEO_AREA',
    EDGE: 'EDGE',
    DEFAULT_RIGHT_OFFSET: 'RIGHT_OFFSET',
    REELS_BOTTOM_OFFSET: 'REELS_BOTTOM_OFFSET',
    CORNER_SNAP_DIST: 'CORNER_SNAP_DIST',
    MAX_Z_INDEX: 'MAX_Z',
    UI_FADE_TIMEOUT: 'FADE_TIMEOUT',
    UI_FADE_OPACITY: 'FADE_OPACITY',
    LONG_PRESS_DURATION_MS: 'HOLD_MS',
    LONG_PRESS_VIBRATE_MS: 'HOLD_VIBRATE',
    DRAG_THRESHOLD: 'DRAG_PX',
    DEFAULT_SKIP_DURATIONS: 'SKIPS',
    MUTATION_DEBOUNCE_MS: 'MUT_DEBOUNCE',
    STORAGE_DEBOUNCE_MS: 'STORE_DEBOUNCE',
    VISIBILITY_GUARDIAN_DELAY: 'VIS_GUARDIAN_MS'
  };
  const OLD_STOCK_SPEEDS = new Set(['0.75,1,1.25,1.5,1.75,2,2.5,3', '0.5,0.75,1,1.25,1.5,1.75,2,2.5,3']);
  const NEW_STOCK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 2.75, 3, 3.5, 4];
  const NEW_STOCK_SLEEPS = [15, 30, 45, 60];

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
  ctrl.customKeys = { ...DEFAULT_KEYS };

  const applyPopupConfig = cfg => {
    if (!C || !cfg || typeof cfg !== 'object') return;
    let zChanged = false, mutChanged = false, sleepsChanged = false;
    const isLegacyCfg = Object.keys(cfg).some(
      k => k !== 'KEEP_IN_SCREEN' && k !== 'DEFAULT_SPEEDS' && k !== 'DEFAULT_SLEEPS' && !Object.hasOwn(CONFIG_MAP, k)
    );
    Object.keys(cfg).forEach(k => {
      if (k === 'KEEP_IN_SCREEN') return;
      if (k === 'DEFAULT_SPEEDS' && Array.isArray(cfg[k]) && cfg[k].length) {
        const rawFlat = cfg[k].filter(n => Number.isFinite(n) && n >= 0.1 && n <= 16);
        const flat = (isLegacyCfg && OLD_STOCK_SPEEDS.has(rawFlat.join(','))) ? NEW_STOCK_SPEEDS : rawFlat;
        if (flat.length) {
          const rows = [];
          for (let i = 0; i < flat.length; i += 3) rows.push(flat.slice(i, i + 3));
          C.SPEED_ROWS = rows;
        }
        return;
      }
      if (k === 'DEFAULT_SLEEPS' && Array.isArray(cfg[k]) && cfg[k].length) {
        const rawMins = cfg[k].map(n => Math.round(n)).filter(n => Number.isFinite(n) && n >= 1 && n <= 600);
        const mins = (isLegacyCfg && rawMins.join(',') === '15,30,60') ? NEW_STOCK_SLEEPS : rawMins;
        if (mins.length) { C.SLEEPS = [0, ...mins]; sleepsChanged = true; }
        return;
      }
      const targetKey = CONFIG_MAP[k];
      if (targetKey && Object.hasOwn(C, targetKey)) {
        if (targetKey === 'MAX_Z' && C.MAX_Z !== cfg[k]) zChanged = true;
        if (targetKey === 'MUT_DEBOUNCE' && C.MUT_DEBOUNCE !== cfg[k]) mutChanged = true;
        C[targetKey] = cfg[k];
      }
    });

    if (mutChanged) {
      ctrl.debouncedMutationEval = ctrl.debounce(() => ctrl.evaluateActive(), C.MUT_DEBOUNCE);
    }
    if (zChanged && ctrl.isUIBuilt) {
      if (typeof ctrl._refreshStyles === 'function') ctrl._refreshStyles(false);
    }
    if (ctrl.ui) {
      if (ctrl.anyMenuOpen()) ctrl.hideAllMenus();
      if (ctrl.ui.speedMenu) { ctrl.ui.speedMenu.remove(); ctrl.ui.speedMenu = null; }
      if (ctrl.ui.skipMenu) { ctrl.ui.skipMenu.remove(); ctrl.ui.skipMenu = null; }
      if (sleepsChanged && ctrl.ui.settingsMenu) {
        ctrl.ui.settingsMenu.remove();
        ctrl.ui.settingsMenu = null;
        ctrl._lastMutedIcon = null;
      }
      if (ctrl.ui.wrap && !ctrl.anyMenuOpen()) {
        const curOp = parseFloat(ctrl.ui.wrap.style.opacity);
        if (Number.isFinite(curOp) && curOp < 0.99) {
          const op = String(C.FADE_OPACITY);
          ctrl._uiOpacity = op;
          ctrl.ui.wrap.style.opacity = op;
        }
      }
      if (ctrl.ui.wrap && ctrl.activeVideo) ctrl.positionOnVideo();
    }
  };

  const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta']);
  const CODE_FOR_CHAR = new Map([
    ['[', 'BracketLeft'], [']', 'BracketRight'], ['\\', 'Backslash'], [';', 'Semicolon'],
    ["'", 'Quote'], [',', 'Comma'], ['.', 'Period'], ['/', 'Slash'], ['-', 'Minus'], ['=', 'Equal'], ['`', 'Backquote']
  ]);

  const parseBinding = raw => {
    if (!raw || typeof raw !== 'string' || raw === 'None') return null;
    let ctrlM = false, altM = false, shiftM = false, metaM = false;
    let rest = raw.trim();
    if (!rest) return null;
    const modRx = /^(ctrl|control|alt|shift|meta|cmd)\+/i;
    let m;
    while ((m = rest.match(modRx))) {
      const mod = m[1].toLowerCase();
      if (mod === 'ctrl' || mod === 'control') ctrlM = true;
      else if (mod === 'alt') altM = true;
      else if (mod === 'shift') shiftM = true;
      else if (mod === 'meta' || mod === 'cmd') metaM = true;
      rest = rest.slice(m[0].length);
    }
    if (!rest) return null;
    const ck = (rest === ' ' || rest.toLowerCase() === 'space') ? 'space' : rest.toLowerCase();
    const isSingle = ck.length === 1;
    const isPunct = isSingle && ck.toLowerCase() === ck.toUpperCase() && !(ck >= '0' && ck <= '9');
    let expectedCode = '';
    if (ck === 'space') expectedCode = 'Space';
    else if (isSingle) {
      if (ck >= 'a' && ck <= 'z') expectedCode = 'Key' + ck.toUpperCase();
      else if (ck >= '0' && ck <= '9') expectedCode = 'Digit' + ck;
      else expectedCode = CODE_FOR_CHAR.get(ck) || '';
    }
    return { ctrl: ctrlM, alt: altM, shift: shiftM, meta: metaM, ck, isSingle, isPunct, expectedCode };
  };

  let parsedKeys = Object.create(null);
  let parsedKeysRef = null;
  const rebuildParsedKeys = keysObj => {
    const next = Object.create(null);
    const src = keysObj || DEFAULT_KEYS;
    for (const k of Object.keys(DEFAULT_KEYS)) {
      next[k] = parseBinding(Object.hasOwn(src, k) ? src[k] : DEFAULT_KEYS[k]);
    }
    parsedKeys = next;
    parsedKeysRef = src;
  };
  rebuildParsedKeys(ctrl.customKeys);

  const applyPopupKeys = keys => {
    if (!keys || typeof keys !== 'object') return;
    ctrl.customKeys = { ...DEFAULT_KEYS, ...keys };
    rebuildParsedKeys(ctrl.customKeys);
  };

  const matchParsedKey = (e, pk, ascii, code, b) => {
    if (!b) return false;
    if (Boolean(e.ctrlKey) !== b.ctrl || Boolean(e.altKey) !== b.alt || Boolean(e.metaKey) !== b.meta) return false;
    const isImplicitShiftedSymbol = !b.shift && Boolean(e.shiftKey) && ascii && b.isPunct && pk === b.ck;
    if (Boolean(e.shiftKey) !== b.shift && !isImplicitShiftedSymbol) return false;
    if (pk === b.ck) return true;
    if (!b.shift && ascii && b.isSingle) return false;
    if (b.expectedCode && code === b.expectedCode) return true;
    if (code && code.toLowerCase() === b.ck) return true;
    return false;
  };

  const consumeKey = e => {
    e.preventDefault();
    if (exclusiveKeys) {
      e.stopPropagation();
      e.stopImmediatePropagation();
    }
  };

  ctrl.handleKeyDown = function (e) {
    if (this._siteDisabled || !addonEnabled) return;
    if (e.key === 'Escape' && !e.defaultPrevented && this.anyMenuOpen()) {
      e.preventDefault(); this._arb?.classifier?.retractHandledKey?.(e); this.hideAllMenus(); return;
    }
    if (!this.settings.keyboardShortcuts || !this.activeVideo || e.defaultPrevented || e.isComposing || (e.key === 'Unidentified' && !e.code) || e.key === 'Process' || e.key === 'Dead') return;
    if (MODIFIER_KEYS.has(e.key)) return;
    const t = (e.composedPath && e.composedPath()[0]) || e.target;
    if (this._isEditable(t, e.key) || this._isEditableFocused(e.key)) return;

    const sig = `${e.code || e.key}:${e.timeStamp}`;
    if (sig === this._lastKeySig) return;
    this._lastKeySig = sig;

    const k = this.customKeys || DEFAULT_KEYS;
    if (parsedKeysRef !== k) rebuildParsedKeys(k);
    const isYT = this._isYouTubeHost ? this._isYouTubeHost() : location.hostname.includes('youtube.com');
    const isPlainArrow = !e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey && /^Arrow(Left|Right|Up|Down)$/i.test(e.key);
    if (isYT && isPlainArrow && !exclusiveKeys) return;

    const pk = e.key === ' ' ? 'space' : (e.key || '').toLowerCase();
    const ascii = /^[\x20-\x7e]$/.test(e.key || '');
    const code = e.code || '';
    const hit = (a, b) => matchParsedKey(e, pk, ascii, code, parsedKeys[a]) || matchParsedKey(e, pk, ascii, code, parsedKeys[b]);
    let handled = true;

    if (hit('speedDown', 'speedDownAlt')) {
      consumeKey(e);
      const n = this._stepSpeed ? this._stepSpeed(this.activeVideo.playbackRate, -0.1) : this.clamp(Math.round((this.activeVideo.playbackRate - 0.1) * 100) / 100, 0.1, 16);
      this.setVideoRate(this.activeVideo, n, true, true, !e.repeat);
      this.updateSpeedDisplay(); this.highlightActiveSpeedInMenu(); this.flashPillBriefly?.();
      this.showToast(`⏪ Speed: ${n.toFixed(2)}x`);
    } else if (hit('speedUp', 'speedUpAlt')) {
      consumeKey(e);
      const n = this._stepSpeed ? this._stepSpeed(this.activeVideo.playbackRate, 0.1) : this.clamp(Math.round((this.activeVideo.playbackRate + 0.1) * 100) / 100, 0.1, 16);
      this.setVideoRate(this.activeVideo, n, true, true, !e.repeat);
      this.updateSpeedDisplay(); this.highlightActiveSpeedInMenu(); this.flashPillBriefly?.();
      this.showToast(`⏩ Speed: ${n.toFixed(2)}x`);
    } else if (hit('speedReset', 'speedResetAlt')) {
      consumeKey(e);
      const n = this.toggleCrossSpeed(1.0, this.settings.preferredSpeed || 1.8, !e.repeat);
      this.flashPillBriefly?.();
      this.showToast(`↺ Speed: ${n.toFixed(2)}x`);
    } else if (hit('fastSpeed', 'fastSpeedAlt')) {
      consumeKey(e);
      const n = this.toggleCrossSpeed(this.settings.preferredSpeed || 1.8, 1.0, !e.repeat);
      this.flashPillBriefly?.();
      this.showToast(`⚡ Speed: ${n.toFixed(2)}x`);
    } else if (hit('skipBack', 'skipBackAlt')) {
      consumeKey(e); this.doSkip(-1); this.flashPillBriefly?.(); this.showToast(`−${this.settings.skipSeconds}s`);
    } else if (hit('skipForward', 'skipForwardAlt')) {
      consumeKey(e); this.doSkip(1); this.flashPillBriefly?.(); this.showToast(`+${this.settings.skipSeconds}s`);
    } else if (hit('setMark', 'setMarkAlt')) {
      consumeKey(e); this.setTimeMarker(); this.flashPillBriefly?.();
    } else if (hit('jumpMark', 'jumpMarkAlt')) {
      consumeKey(e); this.jumpToMarker(); this.flashPillBriefly?.();
    } else if (hit('playPause', 'playPauseAlt') && (!(isYT && !exclusiveKeys && (e.key === ' ' || e.code === 'Space'))) && (!t || t === document.body || t === this.activeVideo || this.ui.wrap?.contains(t) || exclusiveKeys)) {
      consumeKey(e); this.handlePlayPauseClick();
    } else if (hit('pip', 'pipAlt')) {
      consumeKey(e); this.togglePiP();
    } else if (hit('hideUI', 'hideUIAlt') && this.ui.wrap) {
      consumeKey(e); this.togglePillVisibility();
    } else if (hit('openSettings', 'openSettingsAlt') && this.ui.settingsBtn) {
      consumeKey(e); this.ensureSettingsMenu(); this.toggleMenu(this.ui.settingsMenu, this.ui.settingsBtn);
    } else if (hit('volUp', 'volUpAlt')) {
      consumeKey(e);
      const maxV = this.boosterEnabled ? 300 : 100;
      const baseV = this.activeVideo.muted ? 0 : this._getDisplayVolume();
      const nv = this.clamp(baseV + 5, 0, maxV);
      this.updateVolume(nv, true);
      if (nv > 0) { this.lastVolume = nv; this.saveSetting('volume', nv, !e.repeat); }
      this.flashPillBriefly?.(); this.showToast(`🔊 Volume: ${Math.round(nv)}%`);
    } else if (hit('volDown', 'volDownAlt')) {
      consumeKey(e);
      const maxV = this.boosterEnabled ? 300 : 100;
      const baseV = this.activeVideo.muted ? 0 : this._getDisplayVolume();
      const nv = this.clamp(baseV - 5, 0, maxV);
      this.updateVolume(nv, true);
      if (nv > 0) { this.lastVolume = nv; this.saveSetting('volume', nv, !e.repeat); }
      this.flashPillBriefly?.(); this.showToast(`🔉 Volume: ${Math.round(nv)}%`);
    } else if (hit('mute', 'muteAlt')) {
      consumeKey(e); this.toggleMute(); this.flashPillBriefly?.();
      this.showToast(this.activeVideo.muted ? '🔇 Muted' : `🔊 ${Math.round(this._getDisplayVolume())}%`);
    } else if (hit('screenshot', 'screenshotAlt')) {
      consumeKey(e); this.takeScreenshot?.(); this.flashPillBriefly?.();
    } else if (hit('frameBack', 'frameBackAlt') && !(isYT && !exclusiveKeys && !e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey && (e.key === ',' || e.code === 'Comma'))) {
      consumeKey(e); this.stepFrame?.(-1); this.flashPillBriefly?.();
    } else if (hit('frameFwd', 'frameFwdAlt') && !(isYT && !exclusiveKeys && !e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey && (e.key === '.' || e.code === 'Period'))) {
      consumeKey(e); this.stepFrame?.(1); this.flashPillBriefly?.();
    } else {
      handled = false;
    }

    if (handled) this._arb?.classifier?.retractHandledKey?.(e);
  };

  window.addEventListener('keydown', e => {
    if (exclusiveKeys) ctrl.handleKeyDown(e);
  }, { capture: true });

  /* ==================== 5. POPUP LIVE COMMAND DISPATCHER (DESKTOP + FIREFOX ANDROID) ==================== */
  let pendingPopupCmd = null;
  let clearCmdTimer = null;

  const consumePopupCmd = () => {
    clearTimeout(clearCmdTimer);
    clearCmdTimer = setTimeout(() => {
      try {
        const r = storeApi.remove('mvc_popup_cmd');
        r?.catch?.(() => {});
      } catch {}
    }, 180);
  };

  const handlePopupCommand = cmd => {
    if (!cmd || typeof cmd !== 'object' || !cmd.id || cmd.id === lastCmdId) return;
    if (typeof cmd.ts === 'number' && Math.abs(Date.now() - cmd.ts) > 45000) return;
    if (!addonEnabled || ctrl._siteDisabled) return;
    if (document.hidden) {
      pendingPopupCmd = cmd;
      return;
    }
    pendingPopupCmd = null;
    const v = ctrl.activeVideo;
    if (cmd.action === 'toggleHide') {
      const hasMedia = Boolean(ctrl.ui?.wrap || v?.isConnected || (isTopFrame && document.querySelector('video,audio')));
      if (!hasMedia) return;
      lastCmdId = cmd.id;
      ctrl.togglePillVisibility();
      consumePopupCmd();
      return;
    }
    if (!v?.isConnected) return;
    lastCmdId = cmd.id;
    if (cmd.action === 'setSpeed') {
      const sp = ctrl.clamp(Number(cmd.val) || 1.0, 0.1, 16);
      ctrl.setVideoRate(v, sp, true);
      ctrl.updateSpeedDisplay(); ctrl.highlightActiveSpeedInMenu(); ctrl.flashPillBriefly?.();
      ctrl.showToast(`⚡ Speed: ${sp.toFixed(2)}×`);
    } else if (cmd.action === 'adjustSpeed') {
      const d = Number(cmd.val) || 0;
      const n = ctrl._stepSpeed ? ctrl._stepSpeed(v.playbackRate, d) : ctrl.clamp(Math.round((v.playbackRate + d) * 100) / 100, 0.1, 16);
      ctrl.setVideoRate(v, n, true);
      ctrl.updateSpeedDisplay(); ctrl.highlightActiveSpeedInMenu(); ctrl.flashPillBriefly?.();
      ctrl.showToast(`⚡ Speed: ${n.toFixed(2)}×`);
    } else if (cmd.action === 'resetSpeed') {
      const n = ctrl.toggleCrossSpeed(1.0, ctrl.settings.preferredSpeed || 1.8, true);
      ctrl.flashPillBriefly?.(); ctrl.showToast(`↺ Speed: ${n.toFixed(2)}×`);
    } else if (cmd.action === 'fastSpeed') {
      const n = ctrl.toggleCrossSpeed(ctrl.settings.preferredSpeed || 1.8, 1.0, true);
      ctrl.flashPillBriefly?.(); ctrl.showToast(`⚡ Speed: ${n.toFixed(2)}×`);
    }
    consumePopupCmd();
  };

  const flushPendingPopupCmd = () => {
    if (document.hidden || !addonEnabled || ctrl._siteDisabled) return;
    if (pendingPopupCmd) {
      const cmd = pendingPopupCmd;
      pendingPopupCmd = null;
      handlePopupCommand(cmd);
      return;
    }
    Promise.resolve()
      .then(() => storeApi.get('mvc_popup_cmd'))
      .then(res => { if (res?.mvc_popup_cmd) handlePopupCommand(res.mvc_popup_cmd); })
      .catch(() => {});
  };

  /* ==================== 5B. ZERO-PERMISSION ACTIVE-SITE REPORTER ==================== */
  let activeSiteTimer = null;
  let lastActiveSiteSig = '';
  const isTopFrame = (() => { try { return window === window.top; } catch { return false; } })();

  const publishActiveSite = (force = false) => {
    if (!isTopFrame || document.hidden) return;
    if (!SITE_HOST || SITE_HOST.startsWith('__')) {
      if (force || lastActiveSiteSig !== '__none__') {
        lastActiveSiteSig = '__none__';
        Promise.resolve().then(() => storeApi.remove('mvc_active_site')).catch(() => {});
      }
      return;
    }
    if (ctrl.mode === 'slide') return;
    clearTimeout(activeSiteTimer);
    activeSiteTimer = setTimeout(() => {
      activeSiteTimer = null;
      if (document.hidden || ctrl.mode === 'slide') return;
      const v = ctrl.activeVideo;
      const rate = (v?.isConnected && Number.isFinite(v.playbackRate))
        ? Math.round(v.playbackRate * 100) / 100
        : (Number.isFinite(ctrl.settings?.last_rate) ? Math.round(ctrl.settings.last_rate * 100) / 100 : 1);
      const hasMedia = Boolean(v?.isConnected);
      const disabled = Boolean(ctrl._siteDisabled);
      const sig = `${SITE_HOST}|${rate}|${hasMedia ? 1 : 0}|${disabled ? 1 : 0}`;
      if (!force && sig === lastActiveSiteSig) return;
      lastActiveSiteSig = sig;
      Promise.resolve().then(() => storeApi.set({
        mvc_active_site: {
          host: SITE_HOST,
          rate,
          hasMedia,
          disabled,
          ts: Date.now()
        }
      })).catch(() => {});
    }, force ? 40 : 200);
  };

  if (isTopFrame) {
    if (typeof ctrl.setActiveVideo === 'function') {
      const origSetActive = ctrl.setActiveVideo.bind(ctrl);
      ctrl.setActiveVideo = function (v, opts) {
        const prev = ctrl.activeVideo;
        const ret = origSetActive(v, opts);
        if (prev !== ctrl.activeVideo) publishActiveSite(false);
        return ret;
      };
    }
    if (typeof ctrl.updateSpeedDisplay === 'function') {
      const origUpdSpd = ctrl.updateSpeedDisplay.bind(ctrl);
      ctrl.updateSpeedDisplay = function () {
        const ret = origUpdSpd();
        if (ctrl.mode !== 'slide') publishActiveSite(false);
        return ret;
      };
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { flushPendingPopupCmd(); publishActiveSite(true); }
  }, { passive: true });
  window.addEventListener('focus', () => { flushPendingPopupCmd(); publishActiveSite(true); }, { passive: true });
  window.addEventListener('pageshow', () => { flushPendingPopupCmd(); publishActiveSite(true); }, { passive: true });
  window.addEventListener('pagehide', () => {
    clearTimeout(pendingSyncTimer); pendingSyncTimer = null;
    clearTimeout(clearCmdTimer); clearCmdTimer = null;
    clearTimeout(activeSiteTimer); activeSiteTimer = null;
  }, { passive: true });

  /* ==================== 6. SINGLE HYDRATION & LIVE SYNC ==================== */
  const hydrate = data => {
    const rateWasDirty = dirty.has('mvc_last_rate') || dirty.has('mvc_site_speeds');
    loaded = true;
    if (data && typeof data === 'object') {
      if (typeof data.mvc_addon_enabled === 'boolean') addonEnabled = data.mvc_addon_enabled;
      if (typeof data.mvc_addon_exclusive_keys === 'boolean') exclusiveKeys = data.mvc_addon_exclusive_keys;
      if (data.mvc_addon_speed_scope === 'global' || data.mvc_addon_speed_scope === 'site') {
        speedScope = data.mvc_addon_speed_scope;
      }
      if (data.mvc_site_speeds && typeof data.mvc_site_speeds === 'object') {
        const loadedMap = sanitizeSiteSpeeds(data.mvc_site_speeds);
        if (dirty.has('mvc_site_speeds') && Object.hasOwn(siteSpeeds, SITE_HOST)) loadedMap[SITE_HOST] = siteSpeeds[SITE_HOST];
        siteSpeeds = loadedMap;
      }
      if (data.mvc_addon_vol_scope === 'global' || data.mvc_addon_vol_scope === 'site') {
        volScope = data.mvc_addon_vol_scope;
      }
      if (data.mvc_site_volumes && typeof data.mvc_site_volumes === 'object') {
        const loadedVolMap = sanitizeSiteVolumes(data.mvc_site_volumes);
        if (dirty.has('mvc_site_volumes') && Object.hasOwn(siteVolumes, SITE_HOST)) loadedVolMap[SITE_HOST] = siteVolumes[SITE_HOST];
        siteVolumes = loadedVolMap;
      }
      if (Array.isArray(data.mvc_addon_site_rules)) setSiteRules(data.mvc_addon_site_rules);
      if (data.mvc_addon_config) applyPopupConfig(data.mvc_addon_config);
      if (data.mvc_addon_keys) applyPopupKeys(data.mvc_addon_keys);
      for (const [k, val] of Object.entries(data)) {
        if (!isRuntimeKey(k) || dirty.has(k) || val === undefined) continue;
        mem.set(k, toStoreVal(val));
      }
    }
    dirty.clear();
    syncSiteAndPowerState();
    applySyncedSettings('none', false, !rateWasDirty);
    if (!ctrl._siteDisabled && ctrl.isDOMReady && (!ctrl.activeVideo || !ctrl.activeVideo.isConnected)) {
      if (document.hidden) ctrl._pendingVisEval = true;
      else if (typeof ctrl._rescanMediaNow === 'function') ctrl._rescanMediaNow();
      else ctrl.evaluateActive();
    }
    flushPendingPopupCmd();
    publishActiveSite(true);
  };

  Promise.resolve()
    .then(() => storeApi.get(null))
    .then(hydrate, () => { loaded = true; });

  (storeApi.onChanged ?? api.storage?.onChanged)?.addListener?.((changes, area) => {
    if (area && area !== 'local') return;
    if (changes.mvc_addon_config) applyPopupConfig(changes.mvc_addon_config.newValue);
    if (changes.mvc_addon_keys) applyPopupKeys(changes.mvc_addon_keys.newValue);
    if (changes.mvc_addon_exclusive_keys !== undefined) {
      exclusiveKeys = Boolean(changes.mvc_addon_exclusive_keys.newValue);
    }
    if (changes.mvc_addon_enabled !== undefined || changes.mvc_addon_site_rules !== undefined) {
      if (changes.mvc_addon_enabled !== undefined) {
        addonEnabled = changes.mvc_addon_enabled.newValue !== false;
      }
      if (changes.mvc_addon_site_rules !== undefined) {
        setSiteRules(Array.isArray(changes.mvc_addon_site_rules.newValue)
          ? changes.mvc_addon_site_rules.newValue
          : cloneDefaultRules());
      }
      syncSiteAndPowerState();
      publishActiveSite(false);
    }
    if (changes.mvc_popup_cmd !== undefined) {
      if (changes.mvc_popup_cmd.newValue) handlePopupCommand(changes.mvc_popup_cmd.newValue);
      else pendingPopupCmd = null;
    }

    const now = performance.now();
    let runtimeChanged = false;
    let volMode = 'none';
    let rateUpdated = false;
    let reconcileAuthority = false;

    if (changes.mvc_addon_speed_scope !== undefined) {
      const nextScope = changes.mvc_addon_speed_scope.newValue === 'global' ? 'global' : 'site';
      if (nextScope !== speedScope) {
        speedScope = nextScope;
        ctrl._hasSessionSpeed = false;
        reconcileAuthority = true;
        runtimeChanged = true;
      }
    }

    if (changes.mvc_site_speeds !== undefined) {
      const incoming = sanitizeSiteSpeeds(changes.mvc_site_speeds.newValue);
      const isEcho = (pendingWrites.get('mvc_site_speeds') || 0) > 0 || now - (selfWriteAt.get('mvc_site_speeds') || -1e9) < 120;
      if (isEcho) {
        const own = Object.hasOwn(siteSpeeds, SITE_HOST) ? siteSpeeds[SITE_HOST] : null;
        const merged = Object.assign(Object.create(null), incoming);
        if (own) merged[SITE_HOST] = own;
        else delete merged[SITE_HOST];
        siteSpeeds = sanitizeSiteSpeeds(merged);
      } else {
        const prevHostRate = Object.hasOwn(siteSpeeds, SITE_HOST) ? siteSpeeds[SITE_HOST]?.r : undefined;
        siteSpeeds = incoming;
        const nextHostRate = Object.hasOwn(siteSpeeds, SITE_HOST) ? siteSpeeds[SITE_HOST]?.r : undefined;
        if (speedScope === 'site' && nextHostRate !== prevHostRate) {
          runtimeChanged = true;
          if (nextHostRate !== undefined) rateUpdated = true;
          else { ctrl._hasSessionSpeed = false; reconcileAuthority = true; }
        }
      }
    }

    if (changes.mvc_addon_vol_scope !== undefined) {
      const nextVolScope = changes.mvc_addon_vol_scope.newValue === 'site' ? 'site' : 'global';
      if (nextVolScope !== volScope) {
        volScope = nextVolScope;
        runtimeChanged = true;
        if (memStore.getItem('mvc_volume') !== null) volMode = 'updated';
      }
    }

    if (changes.mvc_site_volumes !== undefined) {
      const incomingVol = sanitizeSiteVolumes(changes.mvc_site_volumes.newValue);
      const isEchoVol = (pendingWrites.get('mvc_site_volumes') || 0) > 0 || now - (selfWriteAt.get('mvc_site_volumes') || -1e9) < 120;
      if (isEchoVol) {
        const ownVol = Object.hasOwn(siteVolumes, SITE_HOST) ? siteVolumes[SITE_HOST] : null;
        const mergedVol = Object.assign(Object.create(null), incomingVol);
        if (ownVol) mergedVol[SITE_HOST] = ownVol;
        else delete mergedVol[SITE_HOST];
        siteVolumes = sanitizeSiteVolumes(mergedVol);
      } else {
        const prevHostVol = Object.hasOwn(siteVolumes, SITE_HOST) ? siteVolumes[SITE_HOST]?.v : undefined;
        siteVolumes = incomingVol;
        const nextHostVol = Object.hasOwn(siteVolumes, SITE_HOST) ? siteVolumes[SITE_HOST]?.v : undefined;
        if (volScope === 'site' && nextHostVol !== prevHostVol) {
          runtimeChanged = true;
          volMode = nextHostVol !== undefined ? 'updated' : 'removed';
        }
      }
    }

    for (const [k, ch] of Object.entries(changes)) {
      if (!isRuntimeKey(k)) continue;
      if ((pendingWrites.get(k) || 0) > 0 || now - (selfWriteAt.get(k) || -1e9) < 120) continue;
      if (ch.newValue === undefined) {
        if (mem.has(k) || k === 'mvc_volume') {
          mem.delete(k);
          if (k === 'mvc_last_rate' && speedScope === 'site') continue;
          if (k === 'mvc_volume' && volScope === 'site') continue;
          runtimeChanged = true;
          if (k === 'mvc_volume') volMode = 'removed';
          if (k === 'mvc_last_rate' && speedScope === 'global') {
            ctrl._hasSessionSpeed = false;
            reconcileAuthority = true;
          }
        }
      } else {
        const next = toStoreVal(ch.newValue);
        if (mem.get(k) !== next) {
          mem.set(k, next);
          if (k === 'mvc_last_rate') {
            if (speedScope === 'global') {
              runtimeChanged = true;
              rateUpdated = true;
            }
          } else if (k === 'mvc_volume') {
            if (volScope === 'global') {
              runtimeChanged = true;
              volMode = 'updated';
            }
          } else {
            runtimeChanged = true;
            if (k === 'mvc_defaultSpeed' && !ctrl._hasSessionSpeed && (speedScope !== 'site' || !Object.hasOwn(siteSpeeds, SITE_HOST))) {
              reconcileAuthority = true;
            }
          }
        }
      }
    }
    if (runtimeChanged) {
      if (ctrl.mode === 'idle' && !ctrl._isDraggingOwnVol) {
        pendingSync = null;
        clearTimeout(pendingSyncTimer);
        pendingSyncTimer = null;
        applySyncedSettings(volMode, rateUpdated, reconcileAuthority, reconcileAuthority);
      } else {
        pendingSync = {
          volMode: volMode !== 'none' ? volMode : (pendingSync?.volMode || 'none'),
          rateUpdated: Boolean(rateUpdated || pendingSync?.rateUpdated),
          reconcileAuthority: Boolean(reconcileAuthority || pendingSync?.reconcileAuthority)
        };
        if (!pendingSyncTimer) pendingSyncTimer = setTimeout(flushPendingSync, 140);
      }
    }
  });
})();