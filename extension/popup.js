(() => {
  'use strict';

  const extApi = globalThis.browser ?? globalThis.chrome;
  const storeApi = extApi?.storage?.local;

  const DEFAULT_SITE_RULES = [
    { pattern: 'imgur.com', enabled: false, speed: null },
    { pattern: 'teams.microsoft.com', enabled: false, speed: null },
    { pattern: 'meet.google.com', enabled: false, speed: null }
  ];
  const cloneDefaultRules = () => (typeof structuredClone === 'function'
    ? structuredClone(DEFAULT_SITE_RULES)
    : DEFAULT_SITE_RULES.map(r => ({ ...r })));

  let addonEnabled = true;
  let activeSite = null;
  let siteRules = cloneDefaultRules();
  let cmdSeq = 0;

  const versionBadge = document.getElementById('versionBadge');
  const powerToggleBtn = document.getElementById('powerToggleBtn');
  const currentSiteBar = document.getElementById('currentSiteBar');
  const curSiteHost = document.getElementById('curSiteHost');
  const curSiteRate = document.getElementById('curSiteRate');
  const curSitePinBtn = document.getElementById('curSitePinBtn');
  const curSiteToggleBtn = document.getElementById('curSiteToggleBtn');
  const liveSpeedDeck = document.getElementById('liveSpeedDeck');
  const openSettingsBtn = document.getElementById('openSettingsBtn');
  const jumpRow = document.getElementById('jumpRow');
  const statusMsg = document.getElementById('statusMsg');

  try {
    const ver = extApi?.runtime?.getManifest?.()?.version;
    if (ver && versionBadge) versionBadge.textContent = `v${ver}`;
  } catch {}

  let statusTimer = null;
  const showStatus = (text, isWarn = false) => {
    if (!statusMsg) return;
    statusMsg.textContent = text;
    statusMsg.classList.toggle('warn', Boolean(isWarn));
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { statusMsg.textContent = ''; }, 2400);
  };

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const storageGet = async keys => {
    try { return (await storeApi?.get(keys)) || {}; }
    catch { return {}; }
  };
  const storageSet = async obj => {
    try { await storeApi?.set(obj); return true; }
    catch { return false; }
  };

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

  /* ==================== 1. POWER SWITCH & LIVE SPEED DECK ==================== */
  const renderPower = () => {
    document.body.classList.toggle('addon-off', !addonEnabled);
    if (powerToggleBtn) {
      powerToggleBtn.classList.toggle('off', !addonEnabled);
      powerToggleBtn.textContent = addonEnabled ? '⏻ ON' : '⏻ OFF';
      powerToggleBtn.setAttribute('aria-pressed', String(addonEnabled));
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

  liveSpeedDeck?.addEventListener('click', async e => {
    const btn = e.target.closest('.deck-btn[data-cmd]');
    if (!btn) return;
    if (!addonEnabled) {
      showStatus('Enable ⏻ ON first to control media', true);
      return;
    }
    const action = btn.dataset.cmd;
    const val = btn.dataset.val !== undefined ? parseFloat(btn.dataset.val) : null;
    const id = typeof crypto?.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}_${++cmdSeq}`;
    const cmd = { id, ts: Date.now(), action, val };
    if (await storageSet({ mvc_popup_cmd: cmd })) {
      showStatus(action === 'toggleHide'
        ? '👀 Show/Hide ready — return to video tab!'
        : `⚡ Sent ${btn.textContent.trim()} to active player`);
    }
  });

  /* ==================== 2. 1-TAP CURRENT SITE BAR ==================== */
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
      curSiteToggleBtn.classList.remove('danger');
      curSiteToggleBtn.classList.add('ok');
      curSiteToggleBtn.title = `Re-enable OVC on ${host}`;
    } else if (isRuleDis) {
      curSiteToggleBtn.textContent = '🚫 Rule Off';
      curSiteToggleBtn.classList.remove('danger');
      curSiteToggleBtn.classList.add('ok');
      curSiteToggleBtn.title = parentRule
        ? `Disabled by parent rule "${parentRule.pattern}" — click to edit in Sites tab`
        : 'Disabled by a Site Rule — click to edit in Sites tab';
    } else {
      curSiteToggleBtn.textContent = '🚫 Disable';
      curSiteToggleBtn.classList.remove('ok');
      curSiteToggleBtn.classList.add('danger');
      curSiteToggleBtn.title = `Disable OVC on ${host}`;
    }

    curSitePinBtn.textContent = isPinned ? `📌 ${Number(exactRule.speed).toFixed(2)}×` : `⚡ Pin ${rateNum.toFixed(2)}×`;
    curSitePinBtn.classList.toggle('ok', isPinned);
    curSitePinBtn.title = isPinned
      ? `Click to unpin ${Number(exactRule.speed).toFixed(2)}× for ${host}`
      : `Always start ${host} at ${rateNum.toFixed(2)}×`;
  };

  curSiteToggleBtn?.addEventListener('click', async () => {
    const host = (activeSite?.host || '').toLowerCase();
    if (!host) return;
    const idx = siteRules.findIndex(r => r.pattern.toLowerCase() === host);
    if (idx !== -1 && siteRules[idx].enabled === false) {
      siteRules.splice(idx, 1);
      if (activeSite) activeSite.disabled = false;
      renderCurrentSiteBar();
      if (await storageSet({ mvc_addon_site_rules: siteRules })) showStatus(`✅ Re-enabled OVC on ${host}`);
      return;
    }
    const broader = idx === -1 ? findMatchingHostRule(host) : null;
    if (idx === -1 && addonEnabled && (Boolean(broader && broader.enabled === false) || Boolean(activeSite?.disabled))) {
      await openFullSettings('sites');
      return;
    }
    const entry = { pattern: host, enabled: false, speed: null };
    if (idx !== -1) siteRules.splice(idx, 1);
    siteRules.unshift(entry);
    if (activeSite) activeSite.disabled = true;
    renderCurrentSiteBar();
    if (await storageSet({ mvc_addon_site_rules: siteRules })) showStatus(`🚫 Disabled OVC on ${host}`);
  });

  curSitePinBtn?.addEventListener('click', async () => {
    const host = (activeSite?.host || '').toLowerCase();
    if (!host) return;
    const rateNum = Number.isFinite(Number(activeSite?.rate))
      ? clamp(Math.round(Number(activeSite.rate) * 100) / 100, 0.1, 16)
      : 1.5;
    const idx = siteRules.findIndex(r => r.pattern.toLowerCase() === host);
    if (idx !== -1 && siteRules[idx].enabled !== false && Number.isFinite(Number(siteRules[idx].speed))) {
      siteRules.splice(idx, 1);
      renderCurrentSiteBar();
      if (await storageSet({ mvc_addon_site_rules: siteRules })) showStatus(`🗑️ Unpinned speed rule for ${host}`);
    } else {
      const entry = { pattern: host, enabled: true, speed: rateNum };
      if (idx !== -1) siteRules.splice(idx, 1);
      siteRules.unshift(entry);
      renderCurrentSiteBar();
      if (await storageSet({ mvc_addon_site_rules: siteRules })) showStatus(`⚡ Pinned ${rateNum.toFixed(2)}× for ${host}`);
    }
  });

  /* ==================== 3. OPEN FULL SETTINGS PAGE (ZERO EXTRA PERMISSIONS) ==================== */
  const openFullSettings = async tab => {
    if (tab) await storageSet({ mvc_options_tab: { tab, ts: Date.now() } });
    if (extApi?.runtime?.openOptionsPage) {
      try {
        await extApi.runtime.openOptionsPage();
        try { window.close(); } catch {}
        return;
      } catch {}
    }
    const hash = tab ? `#${tab}` : '';
    const url = extApi?.runtime?.getURL ? extApi.runtime.getURL(`options.html${hash}`) : `options.html${hash}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  openSettingsBtn?.addEventListener('click', () => { openFullSettings(null); });
  jumpRow?.addEventListener('click', e => {
    const btn = e.target.closest('.jump-btn[data-tab]');
    if (btn) openFullSettings(btn.dataset.tab);
  });

  /* ==================== 4. ULTRA-LIGHT INITIAL HYDRATION (3 KEYS ONLY) ==================== */
  (async () => {
    const r = await storageGet(['mvc_addon_enabled', 'mvc_active_site', 'mvc_addon_site_rules']);
    addonEnabled = r.mvc_addon_enabled !== false;
    activeSite = (r.mvc_active_site && typeof r.mvc_active_site === 'object') ? r.mvc_active_site : null;
    siteRules = Array.isArray(r.mvc_addon_site_rules)
      ? sanitizeRules(r.mvc_addon_site_rules)
      : cloneDefaultRules();
    renderPower();
  })();

  (storeApi?.onChanged ?? extApi?.storage?.onChanged)?.addListener?.((changes, area) => {
    if (area && area !== 'local') return;
    if (changes.mvc_active_site !== undefined) {
      activeSite = (changes.mvc_active_site.newValue && typeof changes.mvc_active_site.newValue === 'object')
        ? changes.mvc_active_site.newValue
        : null;
      renderCurrentSiteBar();
    }
    if (changes.mvc_addon_site_rules?.newValue) {
      siteRules = sanitizeRules(changes.mvc_addon_site_rules.newValue);
      renderCurrentSiteBar();
    }
    if (changes.mvc_addon_enabled !== undefined) {
      addonEnabled = changes.mvc_addon_enabled.newValue !== false;
      renderPower();
    }
  });
})();