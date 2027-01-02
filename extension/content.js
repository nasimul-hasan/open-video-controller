// ==UserScript==
// @name         Open Video Controller (Crystal Pro): Speed, 300% Booster, Zoom [Mobile & PC]
// @namespace    https://github.com/nasimul-hasan/open-video-controller
// @version      30.2.8
// @author       Nasimul Hasan Maruf
// @description  Ultra-light Liquid Glass HTML5 Video & Audio Controller for Mobile & PC: TLA+-Verified Smart Speed Arbitration (VSC v0.12.0), Physics Reels Engine, Precision Speed Menu (0.1x-16x), Raw 300% Audio Booster, Audio Profiles (Voice/Night/Bass) & Mono, 1-Tap Snapshot, Frame Step, Precise A-B Loop, Time Markers, Sleep Timer (incl. End of Video), Auto-Fit Rotate/Zoom, Color Grades, Live ETA, PiP & Shortcuts.
// @homepageURL  https://github.com/nasimul-hasan/open-video-controller
// @supportURL   https://github.com/nasimul-hasan/open-video-controller/issues
// @license      GPL-3.0
// @icon         data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 128 128'><defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='%23e8f6ff'/><stop offset='.5' stop-color='%234aa3ff'/><stop offset='1' stop-color='%230062ec'/></linearGradient></defs><rect width='128' height='128' rx='29' fill='url(%23g)'/><path d='M36 42a44 44 0 0 1 70 42' fill='none' stroke='%23003bb8' stroke-width='11' stroke-linecap='round' opacity='.55'/><polygon points='30,36 74,64 30,92' fill='%23fff'/><line x1='52' y1='86' x2='90' y2='54' stroke='%23fff' stroke-width='7' stroke-linecap='round'/><circle cx='52' cy='86' r='9' fill='%230066eb' stroke='%23fff' stroke-width='4'/></svg>
// @match        *://*/*
// @match        file:///*
// @grant        none
// @run-at       document-start
// ==/UserScript==

(function () {
'use strict';
const PCT = v => `${Math.round(v * 100)}%`;
const PAS = { passive: true }, CAP = { capture: true, passive: true };
const STOP_PROP = e => e.stopPropagation();
const SPEED_FMT = (() => {
  try { return new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  catch { return { format: n => n.toFixed(2) }; }
})();
const ETA_FMT = (() => {
  try { return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', hour12: true }); }
  catch { return null; }
})();
const MEDIA_EV = ['loadstart', 'emptied', 'seeking', 'seeked', 'play', 'playing', 'ended', 'loadedmetadata', 'volumechange'];
const VOL_DESC = (() => {
  try {
    const d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'volume');
    return (d?.get && d?.set) ? d : null;
  } catch { return null; }
})();
const C = {
  KEEP_IN_SCREEN: false,
  MIN_VIDEO_AREA: 140 * 140,
  PRIMARY_MIN_AREA: 50000,
  PRIMARY_MIN_SHARE: 0.14,
  EDGE: 12,
  RIGHT_OFFSET: 30,
  REELS_BOTTOM_OFFSET: 82,
  CORNER_SNAP_DIST: 42,
  MAX_Z: 2147483647,
  FADE_TIMEOUT: 3200,
  FADE_OPACITY: 0.22,
  HOLD_MS: 280,
  HOLD_VIBRATE: 12,
  DRAG_PX: 7,
  SPEED_ROWS: [[0.5, 0.75, 1], [1.25, 1.5, 1.75], [2, 2.5, 2.75], [3, 3.5, 4]],
  SKIPS: [5, 10, 15, 30, 60],
  SLEEPS: [0, 15, 30, 45, 60],
  MUT_DEBOUNCE: 250,
  STORE_DEBOUNCE: 250,
  VIS_GUARDIAN_MS: 200,
  FILTERS: {
    brightness: [0.2, 2, 1, PCT], contrast: [0.2, 2, 1, PCT], saturate: [0, 3, 1, PCT],
    grayscale: [0, 1, 0, PCT], sepia: [0, 1, 0, PCT], invert: [0, 1, 0, PCT],
    'hue-rotate': [0, 360, 0, v => `${Math.round(v)}°`]
  },
  GRADES: [
    ['off', 'Off', {}],
    ['dim', 'Dim', { brightness: 0.74, contrast: 1.06 }],
    ['vivid', 'Vivid', { contrast: 1.12, saturate: 1.32 }],
    ['bw', 'B&W', { grayscale: 1, contrast: 1.14 }],
    ['warm', 'Warm', { sepia: 0.28, brightness: 0.96, saturate: 1.08 }]
  ]
};
const SITES = {
  'm.youtube.com': { parentSelector: '#player', observerRootSelector: 'ytm-app, body' },
  'www.youtube.com': { parentSelector: '#movie_player', observerRootSelector: 'ytd-app, ytd-page-manager, body' },
  'www.youtube-nocookie.com': { parentSelector: '#movie_player', observerRootSelector: 'body' }
};
const VID_EV = ['ended', 'play', 'pause', 'volumechange', 'loadedmetadata'];
const ICONS = {
  rewind: 'M10.6 6.8c.7-.5 1.6 0 1.6.9v8.6c0 .9-.9 1.4-1.6.9l-6.1-4.3a1.1 1.1 0 0 1 0-1.8l6.1-4.3Zm8.6 0c.7-.5 1.6 0 1.6.9v8.6c0 .9-.9 1.4-1.6.9l-6.1-4.3a1.1 1.1 0 0 1 0-1.8l6.1-4.3Z',
  play: 'M7.5 5.9c0-.9 1-1.5 1.8-1l9.8 5.9c.8.5.8 1.6 0 2.1l-9.8 5.9c-.8.5-1.8-.1-1.8-1V5.9Z',
  pause: 'M7 5.5A1.5 1.5 0 0 1 8.5 4h1A1.5 1.5 0 0 1 11 5.5v13A1.5 1.5 0 0 1 9.5 20h-1A1.5 1.5 0 0 1 7 18.5v-13Zm6 0A1.5 1.5 0 0 1 14.5 4h1A1.5 1.5 0 0 1 17 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-1A1.5 1.5 0 0 1 13 18.5v-13Z',
  replay: 'M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z',
  forward: 'M13.4 6.8c-.7-.5-1.6 0-1.6.9v8.6c0 .9.9 1.4 1.6.9l6.1-4.3a1.1 1.1 0 0 0 0-1.8l-6.1-4.3Zm-8.6 0c-.7-.5-1.6 0-1.6.9v8.6c0 .9.9 1.4 1.6.9l6.1-4.3a1.1 1.1 0 0 0 0-1.8L4.8 6.8Z',
  settings: { stroke: true, d: 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z', circle: [12, 12, 3.2] },
  pip: 'M19 11h-8v6h8v-6zm4 8V4.98C23 3.88 22.1 3 21 3H3c-1.1 0-2 .88-2 1.98V19c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2zm-2 .02H3V4.97h18v14.05z',
  pin: 'M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3A8.994 8.994 0 0 0 13 3.06V1h-2v2.06A8.994 8.994 0 0 0 3.06 11H1v2h2.06A8.994 8.994 0 0 0 11 20.94V23h2v-2.06A8.994 8.994 0 0 0 20.94 13H23v-2h-2.06zM12 19c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z',
  hidePill: 'M5 17h14v2H5v-2zm7-3 5-5-1.41-1.41L13 10.17V3h-2v7.17L8.41 7.59 7 9l5 5z',
  flip: 'M15 21h2v-2h-2v2zm4-12h2V7h-2v2zM3 5v14c0 1.1.9 2 2 2h4v-2H5V5h4V3H5c-1.1 0-2 .9-2 2zm16-2v2h2c0-1.1-.9-2-2-2zm-8 20h2V1h-2v22zm8-6h2v-2h-2v2zM15 5h2V3h-2v2zm4 8h2v-2h-2v2zm0 8c1.1 0 2-.9 2-2h-2v2z',
  volOn: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z',
  volOff: 'M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z',
  bolt: 'M11 21h-1l1-7H7.5c-.58 0-.57-.32-.38-.66l.1-.16C8.51 10.89 10.45 7.49 13 3h1l-1 7h3.51c.49 0 .56.33.47.51l-.07.15C12.96 17.55 11 21 11 21z',
  mic: 'M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.36-.98.85C16.52 14.2 14.47 16 12 16s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V20c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z',
  bookmark: 'M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z',
  camera: 'M4 7a2 2 0 0 1 2-2h2.2l1.2-1.5A1.5 1.5 0 0 1 10.6 3h2.8a1.5 1.5 0 0 1 1.2.5L15.8 5H18a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Zm8 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0-2a2 2 0 1 1 0-4 2 2 0 0 1 0 4Z',
  mono: 'M12 3a7 7 0 0 0-7 7v4a3 3 0 0 0 3 3h1v-6H7v-1a5 5 0 0 1 10 0v1h-2v6h1a3 3 0 0 0 3-3v-4a7 7 0 0 0-7-7Zm0 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  chevron: { stroke: true, d: 'M6 9l6 6 6-6' }
};

/* ============================================================================
 * VSC PURE ARBITRATION ENGINE — MIT License — Copyright (c) 2014 Ilya Grigorik
 * Upstream: https://github.com/igrigorik/videospeed (v0.12.0)
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, subject to the following conditions: The above
 * copyright notice and this permission notice shall be included in all copies
 * or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS",
 * WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED
 * TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NONINFRINGEMENT.
 * Modules: SpeedArbiter, IntentClassifier, SpeedArbitration (zero logs/globals).
 * ============================================================================ */
const SpeedArbiter = (() => {
  const MODES = Object.freeze({
    NO_OPINION: 'NO_OPINION',
    HOLDING: 'HOLDING',
    REARMABLE: 'REARMABLE',
    SUPPRESSED: 'SUPPRESSED'
  });
  const EVENTS = Object.freeze({
    USER_SET: 'USER_SET',
    TEMPORARY_OVERRIDE_START: 'TEMPORARY_OVERRIDE_START',
    TEMPORARY_OVERRIDE_END: 'TEMPORARY_OVERRIDE_END',
    EXT_RATE: 'EXT_RATE',
    LIFECYCLE: 'LIFECYCLE',
    FIGHT_WINDOW_EXPIRE: 'FIGHT_WINDOW_EXPIRE'
  });
  const RATE_CLASSES = Object.freeze({
    USER_INTENT: 'USER_INTENT',
    AUTONOMOUS: 'AUTONOMOUS',
    INIT_NOISE: 'INIT_NOISE'
  });
  const EFFECTS = Object.freeze({
    WRITE: 'WRITE',
    PERSIST: 'PERSIST',
    SYNC_UI: 'SYNC_UI'
  });
  const DEFAULT_MAX_FIGHT = 4;
  const DEFAULT_REARM_BUDGET = 1;
  const isValidSpeed = s => typeof s === 'number' && Number.isFinite(s) && s > 0;

  const makeState = (mode, desired, fightCount, warQuiet, rearmBudget, temporaryOverride = false) =>
    Object.freeze({
      mode,
      desired,
      fightCount,
      warQuiet: warQuiet ?? true,
      rearmBudget: rearmBudget ?? DEFAULT_REARM_BUDGET,
      temporaryOverride
    });

  const effect = (type, speed) => Object.freeze({ type, speed });
  const silentWrite = speed => Object.freeze({ type: EFFECTS.WRITE, speed, silent: true });

  const loadState = init => {
    const { siteRuleSpeed = null, rememberedSpeed = null, rememberEnabled = false } = init || {};
    if (isValidSpeed(siteRuleSpeed)) return makeState(MODES.HOLDING, siteRuleSpeed, 0);
    if (rememberEnabled && isValidSpeed(rememberedSpeed)) return makeState(MODES.HOLDING, rememberedSpeed, 0);
    return makeState(MODES.NO_OPINION, null, 0);
  };

  const step = (state, event, options = {}) => {
    const maxFight = options.maxFight ?? DEFAULT_MAX_FIGHT;
    switch (event.type) {
      case EVENTS.USER_SET:
        if (!isValidSpeed(event.speed)) return { state, effects: [] };
        return {
          state: makeState(MODES.HOLDING, event.speed, 0, true, DEFAULT_REARM_BUDGET),
          effects: [
            effect(EFFECTS.WRITE, event.speed),
            effect(EFFECTS.PERSIST, event.speed),
            effect(EFFECTS.SYNC_UI, event.speed)
          ]
        };
      case EVENTS.TEMPORARY_OVERRIDE_START:
        if (state.mode === MODES.NO_OPINION || state.desired === null) {
          return { state, effects: [effect(EFFECTS.SYNC_UI, event.speed)] };
        }
        return {
          state: makeState(state.mode, state.desired, state.fightCount, state.warQuiet, state.rearmBudget, true),
          effects: [effect(EFFECTS.SYNC_UI, event.speed)]
        };
      case EVENTS.TEMPORARY_OVERRIDE_END: {
        const next = makeState(state.mode, state.desired, state.fightCount, state.warQuiet, state.rearmBudget);
        if (next.mode === MODES.HOLDING && next.desired !== null) {
          const effects = [];
          if (event.speed !== next.desired) effects.push(effect(EFFECTS.WRITE, next.desired));
          effects.push(effect(EFFECTS.SYNC_UI, next.desired));
          return { state: next, effects };
        }
        return { state: next, effects: [effect(EFFECTS.SYNC_UI, event.speed)] };
      }
      case EVENTS.LIFECYCLE:
        if (state.temporaryOverride) return { state, effects: [] };
        if (state.mode === MODES.HOLDING) return { state, effects: [effect(EFFECTS.WRITE, state.desired)] };
        if (state.mode === MODES.REARMABLE) {
          return {
            state: makeState(MODES.HOLDING, state.desired, 0, true, state.rearmBudget),
            effects: [effect(EFFECTS.WRITE, state.desired)]
          };
        }
        return { state, effects: [] };
      case EVENTS.EXT_RATE: {
        const rate = event.speed;
        if (event.rateClass === RATE_CLASSES.INIT_NOISE) {
          return { state, effects: [] };
        }
        const activeState = state.temporaryOverride
          ? makeState(state.mode, state.desired, state.fightCount, state.warQuiet, state.rearmBudget)
          : state;
        switch (event.rateClass) {
          case RATE_CLASSES.USER_INTENT:
            if (!isValidSpeed(rate)) return { state: activeState, effects: [] };
            return {
              state: makeState(MODES.HOLDING, rate, 0, true, DEFAULT_REARM_BUDGET),
              effects: [effect(EFFECTS.PERSIST, rate), effect(EFFECTS.SYNC_UI, rate)]
            };
          case RATE_CLASSES.AUTONOMOUS:
            if (activeState.mode === MODES.HOLDING && isValidSpeed(activeState.desired) && rate !== activeState.desired) {
              if (activeState.fightCount < maxFight) {
                const warQuiet = activeState.fightCount === 0 ? !!event.quiet : activeState.warQuiet && !!event.quiet;
                return {
                  state: makeState(MODES.HOLDING, activeState.desired, activeState.fightCount + 1, warQuiet, activeState.rearmBudget),
                  effects: [activeState.fightCount === 0 ? effect(EFFECTS.WRITE, activeState.desired) : silentWrite(activeState.desired)]
                };
              }
              const fullyQuiet = activeState.warQuiet && !!event.quiet;
              const nextMode = fullyQuiet && activeState.rearmBudget > 0 ? MODES.REARMABLE : MODES.SUPPRESSED;
              const nextBudget = nextMode === MODES.REARMABLE ? activeState.rearmBudget - 1 : activeState.rearmBudget;
              return {
                state: makeState(nextMode, activeState.desired, 0, true, nextBudget),
                effects: [effect(EFFECTS.SYNC_UI, rate)]
              };
            }
            return { state: activeState, effects: [effect(EFFECTS.SYNC_UI, rate)] };
          default:
            return { state: activeState, effects: [] };
        }
      }
      case EVENTS.FIGHT_WINDOW_EXPIRE:
        if (state.fightCount === 0) return { state, effects: [] };
        return {
          state: makeState(state.mode, state.desired, 0, true, state.rearmBudget, state.temporaryOverride),
          effects: []
        };
      default:
        return { state, effects: [] };
    }
  };

  return Object.freeze({ MODES, EVENTS, RATE_CLASSES, EFFECTS, DEFAULT_MAX_FIGHT, DEFAULT_REARM_BUDGET, loadState, step });
})();

const IntentClassifier = (() => {
  const VERDICTS = Object.freeze({
    SELF: 'SELF',
    USER_INTENT: 'USER_INTENT',
    TEMPORARY_OVERRIDE: 'TEMPORARY_OVERRIDE',
    AUTONOMOUS: 'AUTONOMOUS',
    INIT_NOISE: 'INIT_NOISE'
  });
  const TARGET_RULES = Object.freeze({ pointerHoldArms: false, spacebarArms: false });
  const USER_GESTURE_WINDOW_MS = 300;
  const CLICK_SEQUENCE_WINDOW_MS = 5000;
  const NORMAL_RATE_EPSILON = 0.005;
  const SEEK_RESET_WINDOW_MS = 1000;
  const MEDIA_INIT_GRACE_MS = 2000;
  const TEMPORARY_HOLD_RATE = 2.0;
  const TEMPORARY_HOLD_RATE_EPSILON = 0.01;
  const QUIET_CONTEXT_MS = 5000;
  const LONG_PRESS_CLICK_MS = 400;
  const LONG_PRESS_CLICK_GRACE_MS = 150;
  const UNRESOLVED_BIND_MAX_AGE_MS = 5000;
  const BOUND_HOLD_MAX_AGE_MS = 60000;

  const isNativeSpeedShortcutKey = event => (
    event.key === '<' ||
    event.key === '>' ||
    ((event.code === 'Comma' || event.keyCode === 188) && event.shiftKey) ||
    ((event.code === 'Period' || event.keyCode === 190) && event.shiftKey)
  );

  const normTs = ts => {
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    if (typeof ts !== 'number' || !Number.isFinite(ts) || ts <= 0) return now;
    if (now > 0 && ts > now + 60000) return now;
    return ts;
  };

  class Classifier {
    constructor(options = {}) {
      this.rules = options.rules || TARGET_RULES;
      this.minRate = options.minRate ?? 0.07;
      this.lastGestureAt = 0;
      this.prevGestureAt = 0;
      this.lastClickAt = 0;
      this.prevClickAt = 0;
      this.clicksByMedia = new WeakMap();
      this.lastInputAt = 0;
      this.prevInputAt = 0;
      this.activePointerIds = new Set();
      this.activePointersByMedia = new WeakMap();
      this.pointerOwners = new Map();
      this.spaceHoldActive = false;
      this.spaceHoldMedia = null;
      this.longPressEndAt = 0;
      this.seeksByMedia = new WeakMap();
      this.mediaInitByMedia = new WeakMap();
    }
    observeInput(event) {
      const ts = normTs(event?.timeStamp);
      this.prevInputAt = this.lastInputAt;
      this.lastInputAt = ts;
    }
    observeUnhandledKey(event) {
      const ts = normTs(event?.timeStamp);
      this.prevInputAt = this.lastInputAt;
      this.lastInputAt = ts;
      const isSpace = event.code === 'Space' || event.keyCode === 32;
      if (isNativeSpeedShortcutKey(event)) {
        this.prevGestureAt = this.lastGestureAt;
        this.lastGestureAt = ts;
      }
      if (this.rules.spacebarArms && isSpace) {
        this.spaceHoldActive = true;
        this.spaceHoldMedia ||= this.soleActivePointerMedia();
      }
    }
    observeKeyEnd(event) {
      const ts = normTs(event?.timeStamp);
      this.prevInputAt = this.lastInputAt;
      this.lastInputAt = ts;
      const isSpace = event.code === 'Space' || event.keyCode === 32;
      if (!this.rules.spacebarArms || !isSpace || !this.spaceHoldActive) return null;
      const media = this.spaceHoldMedia;
      this.spaceHoldActive = false;
      this.spaceHoldMedia = null;
      return media && !this.hasActiveTemporaryHoldFor(media, ts) ? media : null;
    }
    observeClick(event, media = null) {
      const ts = normTs(event?.timeStamp);
      this.prevInputAt = this.lastInputAt;
      this.lastInputAt = ts;
      const sinceLongPress = ts - this.longPressEndAt;
      if (this.longPressEndAt > 0 && sinceLongPress >= 0 && sinceLongPress < LONG_PRESS_CLICK_GRACE_MS) return;
      const ledger = media ? this.getClickLedger(media) : this;
      ledger.prevClickAt = ledger.lastClickAt;
      ledger.lastClickAt = ts;
    }
    observeSeek(media, timeStamp) { if (media) this.seeksByMedia.set(media, normTs(timeStamp)); }
    observeMediaInit(media, timeStamp) { if (media) this.mediaInitByMedia.set(media, normTs(timeStamp)); }
    getClickLedger(media) {
      let ledger = this.clicksByMedia.get(media);
      if (!ledger) { ledger = { lastClickAt: 0, prevClickAt: 0 }; this.clicksByMedia.set(media, ledger); }
      return ledger;
    }
    _pruneStalePointers(timeStamp) {
      const ts = normTs(timeStamp);
      const staleIds = [];
      for (const [id, entry] of this.pointerOwners) {
        const age = ts - (entry.downAt ?? 0);
        if (!Number.isFinite(age)) continue;
        if (!entry.media && age > UNRESOLVED_BIND_MAX_AGE_MS) staleIds.push(id);
        else if (entry.media && age > BOUND_HOLD_MAX_AGE_MS) staleIds.push(id);
      }
      for (let i = 0; i < staleIds.length; i++) this.removePointer(staleIds[i]);
    }
    hasActiveMousePointer() {
      for (const entry of this.pointerOwners.values()) {
        if (entry.pointerType === 'mouse') return true;
      }
      return false;
    }
    releaseStuckMousePointers(timeStamp) {
      const released = new Set();
      const ids = [];
      for (const [id, entry] of this.pointerOwners) {
        if (entry.pointerType === 'mouse') ids.push(id);
      }
      const ts = normTs(timeStamp);
      for (let i = 0; i < ids.length; i++) {
        const entry = this.pointerOwners.get(ids[i]);
        this.removePointer(ids[i]);
        if (entry?.media && !this.hasActiveTemporaryHoldFor(entry.media, ts)) released.add(entry.media);
      }
      return [...released];
    }
    observePointerDown(event, media = null) {
      const ts = normTs(event?.timeStamp);
      this.prevInputAt = this.lastInputAt;
      this.lastInputAt = ts;
      if (!this.rules.pointerHoldArms || !Number.isInteger(event.pointerId)) return;
      this._pruneStalePointers(ts);
      this.removePointer(event.pointerId);
      const owner = media || (this.spaceHoldActive ? this.spaceHoldMedia : null);
      if (owner) this.getPointerLedger(owner).add(event.pointerId);
      else this.activePointerIds.add(event.pointerId);
      this.pointerOwners.set(event.pointerId, { media: owner, downAt: ts, pointerType: event.pointerType || '' });
    }
    observePointerEnd(event) {
      const ts = normTs(event?.timeStamp);
      this.prevInputAt = this.lastInputAt;
      this.lastInputAt = ts;
      if (!this.rules.pointerHoldArms) return [];
      if (!Number.isInteger(event.pointerId)) return this.clearPointerHolds();
      const entry = this.pointerOwners.get(event.pointerId) || null;
      if (entry && ts - entry.downAt >= LONG_PRESS_CLICK_MS) this.longPressEndAt = ts;
      this.removePointer(event.pointerId);
      this._pruneStalePointers(ts);
      const media = entry?.media || null;
      return media && !this.hasActiveTemporaryHoldFor(media, ts) ? [media] : [];
    }
    getPointerLedger(media) {
      let ledger = this.activePointersByMedia.get(media);
      if (!ledger) { ledger = new Set(); this.activePointersByMedia.set(media, ledger); }
      return ledger;
    }
    removePointer(pointerId) {
      const entry = this.pointerOwners.get(pointerId);
      if (!entry) { this.activePointerIds.delete(pointerId); return; }
      if (entry.media) this.activePointersByMedia.get(entry.media)?.delete(pointerId);
      else this.activePointerIds.delete(pointerId);
      this.pointerOwners.delete(pointerId);
    }
    clearPointerHolds() {
      const media = new Set();
      this.activePointerIds.clear();
      for (const entry of this.pointerOwners.values()) {
        if (entry.media) { media.add(entry.media); this.activePointersByMedia.get(entry.media)?.clear(); }
      }
      this.pointerOwners.clear();
      return [...media];
    }
    clearTemporaryHolds() {
      const media = new Set(this.clearPointerHolds());
      if (this.spaceHoldMedia) media.add(this.spaceHoldMedia);
      this.spaceHoldActive = false;
      this.spaceHoldMedia = null;
      return [...media];
    }
    soleActivePointerMedia() {
      let media = null;
      for (const entry of this.pointerOwners.values()) {
        if (!entry.media || (media && entry.media !== media)) return null;
        media = entry.media;
      }
      return media;
    }
    activePointerFor(media, timeStamp) {
      if (!media) return null;
      const ts = normTs(timeStamp);
      this._pruneStalePointers(ts);
      const scoped = this.activePointersByMedia.get(media);
      if (scoped?.size) return scoped.values().next().value;
      let pointerId = null, newest = -Infinity;
      for (const id of this.activePointerIds) {
        const downAt = this.pointerOwners.get(id)?.downAt ?? 0;
        if (this.isStaleUnresolvedPress(downAt, ts)) continue;
        if (downAt >= newest) { newest = downAt; pointerId = id; }
      }
      if (pointerId === null) return null;
      this.activePointerIds.delete(pointerId);
      this.getPointerLedger(media).add(pointerId);
      const entry = this.pointerOwners.get(pointerId);
      if (entry) entry.media = media;
      else this.pointerOwners.set(pointerId, { media, downAt: ts, pointerType: '' });
      return pointerId;
    }
    isStaleUnresolvedPress(downAt, timeStamp) {
      const age = normTs(timeStamp) - downAt;
      return Number.isFinite(age) && age > UNRESOLVED_BIND_MAX_AGE_MS;
    }
    hasActiveTemporaryHoldFor(media, timeStamp) {
      if (!media) return false;
      const ts = normTs(timeStamp);
      this._pruneStalePointers(ts);
      if ((this.activePointersByMedia.get(media)?.size ?? 0) > 0 || (this.spaceHoldActive && (!this.spaceHoldMedia || this.spaceHoldMedia === media))) return true;
      for (const id of this.activePointerIds) {
        if (!this.isStaleUnresolvedPress(this.pointerOwners.get(id)?.downAt ?? 0, ts)) return true;
      }
      return false;
    }
    isTemporaryOverride(ctx) {
      if (typeof ctx.rate !== 'number' || Math.abs(ctx.rate - TEMPORARY_HOLD_RATE) > TEMPORARY_HOLD_RATE_EPSILON) return false;
      if (this.rules.pointerHoldArms && this.activePointerFor(ctx.media, ctx.timeStamp) !== null) {
        if (this.spaceHoldActive && !this.spaceHoldMedia) this.spaceHoldMedia = ctx.media || null;
        return true;
      }
      if (this.rules.spacebarArms && this.spaceHoldActive && (!this.spaceHoldMedia || this.spaceHoldMedia === ctx.media)) {
        this.spaceHoldMedia = ctx.media || null;
        return true;
      }
      return false;
    }
    intentEvidence(ctx) {
      const cts = normTs(ctx.timeStamp);
      const withinWindow = ts => ts > 0 && cts - ts >= -25 && cts - ts < USER_GESTURE_WINDOW_MS;
      const ledgers = [this];
      const mediaLedger = ctx.media ? this.clicksByMedia.get(ctx.media) : null;
      if (mediaLedger) ledgers.push(mediaLedger);
      const clickInWindow = ledgers.some(l => withinWindow(l.lastClickAt));
      const clickSequence = ledgers.some(l => withinWindow(l.lastClickAt) && l.prevClickAt > 0 && l.lastClickAt - l.prevClickAt <= CLICK_SEQUENCE_WINDOW_MS);
      const keyIntent = withinWindow(this.lastGestureAt);
      return { clickInWindow, keyIntent, strong: keyIntent || clickSequence };
    }
    isSideEffectNormalReset(ctx) {
      if (!ctx.media) return false;
      if (ctx.media.seeking) return true;
      const cts = normTs(ctx.timeStamp);
      const within = (ts, windowMs) => typeof ts === 'number' && cts - ts >= -25 && cts - ts < windowMs;
      const latestClick = Math.max(this.lastClickAt, this.clicksByMedia.get(ctx.media)?.lastClickAt || 0);
      const seekTs = this.seeksByMedia.get(ctx.media);
      const seekCaused = within(seekTs, SEEK_RESET_WINDOW_MS) && (latestClick <= 0 || seekTs >= latestClick - 30);
      return seekCaused || within(this.mediaInitByMedia.get(ctx.media), MEDIA_INIT_GRACE_MS);
    }
    hasStrongIntent(ctx) { return this.intentEvidence(ctx).strong; }
    classify(ctx) {
      if (ctx.detail && ctx.detail.origin === 'videoSpeed') return VERDICTS.SELF;
      if (ctx.readyState < 1) return VERDICTS.INIT_NOISE;
      if (typeof ctx.rate === 'number' && !Number.isNaN(ctx.rate) && ctx.rate <= this.minRate) return VERDICTS.INIT_NOISE;
      const { clickInWindow, keyIntent, strong } = this.intentEvidence(ctx);
      const isNormalReset = Math.abs(ctx.rate - 1.0) < NORMAL_RATE_EPSILON;
      if (strong) {
        if (isNormalReset && !keyIntent && this.isSideEffectNormalReset(ctx)) return VERDICTS.AUTONOMOUS;
        return VERDICTS.USER_INTENT;
      }
      if (this.isTemporaryOverride(ctx)) return VERDICTS.TEMPORARY_OVERRIDE;
      if (clickInWindow && !isNormalReset) return VERDICTS.USER_INTENT;
      return VERDICTS.AUTONOMOUS;
    }
    isQuietContext(timeStamp) { return this.lastInputAt === 0 || normTs(timeStamp) - this.lastInputAt >= QUIET_CONTEXT_MS; }
    clearTemporaryHoldsForMedia(media) {
      const ownedPointers = [];
      for (const [pointerId, entry] of this.pointerOwners) {
        if (entry.media === media) ownedPointers.push(pointerId);
      }
      for (const pointerId of ownedPointers) this.removePointer(pointerId);
      this.activePointersByMedia.delete(media);
      if (this.spaceHoldMedia === media) { this.spaceHoldActive = false; this.spaceHoldMedia = null; }
    }
    retractHandledKey(event) {
      const ts = normTs(event?.timeStamp);
      if (this.lastInputAt === ts) this.lastInputAt = this.prevInputAt;
      if (isNativeSpeedShortcutKey(event) && this.lastGestureAt === ts) this.lastGestureAt = this.prevGestureAt;
      if ((event.code === 'Space' || event.keyCode === 32) && this.spaceHoldActive) {
        this.spaceHoldActive = false;
        this.spaceHoldMedia = null;
      }
    }
    consumeGesture(media = null) {
      this.lastGestureAt = 0; this.prevGestureAt = 0; this.lastClickAt = 0; this.prevClickAt = 0;
      if (media) {
        this.clicksByMedia.delete(media);
        this.mediaInitByMedia.delete(media);
        this.clearTemporaryHoldsForMedia(media);
      } else {
        this.mediaInitByMedia = new WeakMap();
        this.clearTemporaryHolds();
      }
    }
    releaseMedia(media) {
      this.clicksByMedia.delete(media); this.seeksByMedia.delete(media); this.mediaInitByMedia.delete(media);
      for (const [pointerId, entry] of this.pointerOwners) {
        if (entry.media === media) this.removePointer(pointerId);
      }
      this.activePointersByMedia.delete(media);
      if (this.spaceHoldMedia === media) { this.spaceHoldActive = false; this.spaceHoldMedia = null; }
    }
    reset() {
      this.lastGestureAt = 0; this.prevGestureAt = 0; this.lastClickAt = 0; this.prevClickAt = 0;
      this.lastInputAt = 0; this.prevInputAt = 0; this.longPressEndAt = 0;
      this.clearTemporaryHolds();
      this.clicksByMedia = new WeakMap(); this.activePointersByMedia = new WeakMap();
      this.seeksByMedia = new WeakMap(); this.mediaInitByMedia = new WeakMap();
    }
  }
  Classifier.VERDICTS = VERDICTS;
  Classifier.TARGET_RULES = TARGET_RULES;
  Classifier.isNativeSpeedShortcutKey = isNativeSpeedShortcutKey;
  return Classifier;
})();

class SpeedArbitration {
  constructor(hooks, classifierOpts) {
    this.hooks = hooks;
    this.classifier = new IntentClassifier(classifierOpts);
    this.authorityEpoch = 0;
    this.conflicts = new WeakMap();
    this.timedConflicts = new Set();
    this.pendingWrites = new WeakMap();
    this.echoTransactions = new WeakMap();
    this._echoAc = new AbortController();
    this.temporaryReleaseTimers = new WeakMap();
    this.pendingTemporaryReleaseTimers = new Set();
  }
  noteWrite(video, rate, { suppressPropagation = false } = {}) {
    let queue = this.pendingWrites.get(video);
    if (!queue) { queue = []; this.pendingWrites.set(video, queue); }
    queue.push({ rate, at: performance.now(), epoch: this.authorityEpoch, suppressPropagation });
    if (queue.length > SpeedArbitration.ECHO_MAX_PENDING) queue.shift();
  }
  consumeEcho(video, rate) {
    let queue = this.pendingWrites.get(video);
    if (!queue || queue.length === 0) return false;
    const now = performance.now();
    queue = queue.filter(w => w.epoch === this.authorityEpoch && now - w.at <= SpeedArbitration.ECHO_TTL_MS);
    if (queue.length === 0) { this.pendingWrites.delete(video); return false; }
    this.pendingWrites.set(video, queue);
    const idx = queue.findIndex(w => Math.abs(w.rate - rate) <= SpeedArbitration.ECHO_TOLERANCE);
    if (idx === -1) {
      const visibleWrites = queue.filter(w => !w.suppressPropagation);
      if (visibleWrites.length === 0) this.pendingWrites.delete(video);
      else this.pendingWrites.set(video, visibleWrites);
      return false;
    }
    const echo = queue[idx];
    queue.splice(0, idx + 1);
    return echo;
  }
  observePropagatedEcho(video, event, echo) {
    this.clearEchoTransaction(video);
    const ac = new AbortController();
    let sig;
    if (typeof AbortSignal?.any === 'function') {
      sig = AbortSignal.any([this._echoAc.signal, ac.signal]);
    } else {
      sig = ac.signal;
      this._echoAc.signal.addEventListener('abort', () => ac.abort(), { once: true, signal: ac.signal });
    }
    const tx = { epoch: echo.epoch, expectedRate: echo.rate, sourceEvent: event, observedRate: null, ac, listener: null };
    tx.listener = targetEvent => {
      if (targetEvent !== tx.sourceEvent || this.echoTransactions.get(video) !== tx) return;
      ac.abort();
      tx.listener = null;
      if (tx.epoch !== this.authorityEpoch) { this.clearEchoTransaction(video); return; }
      const observedRate = video.playbackRate;
      if (Math.abs(observedRate - tx.expectedRate) <= SpeedArbitration.ECHO_TOLERANCE) { this.clearEchoTransaction(video); return; }
      tx.sourceEvent = null;
      tx.observedRate = observedRate;
    };
    this.echoTransactions.set(video, tx);
    video.addEventListener('ratechange', tx.listener, { signal: sig });
  }
  clearEchoTransaction(video) {
    const tx = video && this.echoTransactions.get(video);
    if (!tx) return;
    tx.ac?.abort();
    if (tx.listener) video.removeEventListener('ratechange', tx.listener);
    this.echoTransactions.delete(video);
  }
  clearAllEchoTransactions() {
    this._echoAc.abort();
    this._echoAc = new AbortController();
    this.echoTransactions = new WeakMap();
  }
  consumeEchoReaction(video, event) {
    const tx = this.echoTransactions.get(video);
    if (!tx) return false;
    if (tx.epoch !== this.authorityEpoch) { this.clearEchoTransaction(video); return false; }
    if (tx.observedRate === null) {
      const active = tx.sourceEvent !== event && Number.isFinite(tx.sourceEvent?.eventPhase) && tx.sourceEvent.eventPhase !== Event.NONE;
      if (active) return null;
      this.clearEchoTransaction(video);
      return false;
    }
    const match = Math.abs(tx.observedRate - video.playbackRate) <= SpeedArbitration.ECHO_TOLERANCE;
    this.clearEchoTransaction(video);
    return match;
  }
  stateFor(video) {
    const desired = this.hooks.getSharedAuthority();
    if (desired === null || desired === undefined) return { state: SpeedArbiter.loadState({}), conflict: null };
    const conflict = this.conflictFor(video);
    return {
      conflict,
      state: {
        mode: conflict.mode, desired, fightCount: conflict.fightCount,
        warQuiet: conflict.warQuiet, rearmBudget: conflict.rearmBudget,
        temporaryOverride: conflict.temporaryOverride
      }
    };
  }
  conflictFor(video) {
    let conflict = this.conflicts.get(video);
    if (!conflict || conflict.epoch !== this.authorityEpoch) {
      if (conflict) this.clearFightTimer(conflict);
      conflict = {
        epoch: this.authorityEpoch,
        mode: SpeedArbiter.MODES.HOLDING,
        fightCount: 0,
        warQuiet: true,
        rearmBudget: SpeedArbiter.DEFAULT_REARM_BUDGET,
        temporaryOverride: conflict?.temporaryOverride ?? false,
        fightTimer: null
      };
      this.conflicts.set(video, conflict);
    }
    return conflict;
  }
  applyState(conflict, state) {
    if (!conflict) return;
    conflict.mode = state.mode; conflict.fightCount = state.fightCount;
    conflict.warQuiet = state.warQuiet; conflict.rearmBudget = state.rearmBudget;
    conflict.temporaryOverride = state.temporaryOverride;
  }
  resetEpoch() {
    this.clearAllEchoTransactions();
    this.authorityEpoch += 1;
    for (const conflict of this.timedConflicts) { clearTimeout(conflict.fightTimer); conflict.fightTimer = null; }
    this.timedConflicts.clear();
  }
  claimAuthority(speed, { persist = true } = {}) {
    if (persist) this.hooks.persistAuthority(speed);
    this.resetEpoch();
  }
  noteUserSet(video, speed, { startsAuthorityEpoch = true, persist = false } = {}) {
    if (startsAuthorityEpoch) this.claimAuthority(speed, { persist });
    else if (persist) this.hooks.persistAuthority(speed);
    const { state } = this.stateFor(video);
    const result = SpeedArbiter.step(state, { type: SpeedArbiter.EVENTS.USER_SET, speed });
    this.applyState(this.conflictFor(video), result.state);
  }
  isTemporaryOverride(video) { return Boolean(video && this.conflicts.get(video)?.temporaryOverride); }
  isSuppressed(video) {
    const c = video && this.conflicts.get(video);
    return Boolean(c && c.epoch === this.authorityEpoch && c.mode === SpeedArbiter.MODES.SUPPRESSED);
  }
  isSurrendered(video) {
    const c = video && this.conflicts.get(video);
    return Boolean(c && c.epoch === this.authorityEpoch && (c.mode === SpeedArbiter.MODES.SUPPRESSED || c.mode === SpeedArbiter.MODES.REARMABLE));
  }
  noteTemporaryOverrideEnd(video) {
    const conflict = this.conflicts.get(video);
    if (!conflict?.temporaryOverride || this.temporaryReleaseTimers.has(video)) return;
    const entry = { video, timer: null };
    entry.timer = setTimeout(() => {
      this.pendingTemporaryReleaseTimers.delete(entry);
      if (this.temporaryReleaseTimers.get(video) !== entry) return;
      this.temporaryReleaseTimers.delete(video);
      if (this.stateFor(video).state.temporaryOverride) this.completeTemporaryOverride(video, video.playbackRate);
    }, SpeedArbitration.TEMPORARY_RELEASE_FALLBACK_MS);
    this.temporaryReleaseTimers.set(video, entry);
    this.pendingTemporaryReleaseTimers.add(entry);
  }
  completeTemporaryOverride(video, observedRate, event = null) {
    this.clearTemporaryReleaseTimer(video);
    const { state, conflict } = this.stateFor(video);
    if (!state.temporaryOverride) return false;
    const { state: next, effects } = SpeedArbiter.step(state, {
      type: SpeedArbiter.EVENTS.TEMPORARY_OVERRIDE_END, speed: observedRate
    });
    this.applyState(conflict, next);
    const write = effects.find(e => e.type === SpeedArbiter.EFFECTS.WRITE);
    const sync = effects.find(e => e.type === SpeedArbiter.EFFECTS.SYNC_UI);
    if (write && this.hooks.isRateLockEnabled()) {
      this.hooks.writeRate(video, write.speed);
      event?.stopImmediatePropagation?.();
    }
    if (sync) this.hooks.syncIndicator(video, write && this.hooks.isRateLockEnabled() ? write.speed : observedRate);
    return true;
  }
  clearTemporaryReleaseTimer(video) {
    const entry = this.temporaryReleaseTimers.get(video);
    if (!entry) return;
    clearTimeout(entry.timer);
    this.temporaryReleaseTimers.delete(video);
    this.pendingTemporaryReleaseTimers.delete(entry);
  }
  onExternalRate(video, event, verdict, { suppressRetryEcho = false } = {}) {
    const rawRate = video.playbackRate;
    const { state, conflict } = this.stateFor(video);
    const strongUserIntent = verdict === IntentClassifier.VERDICTS.USER_INTENT && this.classifier.hasStrongIntent({ media: video, timeStamp: event.timeStamp });
    const releasePending = this.temporaryReleaseTimers.has(video);
    const isStrongNonNormal = strongUserIntent && Math.abs(rawRate - 1.0) >= 0.005;
    if (state.temporaryOverride && verdict !== IntentClassifier.VERDICTS.TEMPORARY_OVERRIDE && (!strongUserIntent || (releasePending && !isStrongNonNormal))) {
      this.completeTemporaryOverride(video, rawRate, event);
      return;
    }
    if (verdict === IntentClassifier.VERDICTS.TEMPORARY_OVERRIDE) {
      this.clearTemporaryReleaseTimer(video);
      const { state: next, effects } = SpeedArbiter.step(state, { type: SpeedArbiter.EVENTS.TEMPORARY_OVERRIDE_START, speed: rawRate });
      this.applyState(conflict, next);
      const sync = effects.find(e => e.type === SpeedArbiter.EFFECTS.SYNC_UI);
      if (sync) {
        this.hooks.syncIndicator(video, sync.speed);
        if (!state.temporaryOverride) this.hooks.onTempOverrideStart?.();
      }
      return;
    }
    if (!this.hooks.isRateLockEnabled()) {
      if (verdict === IntentClassifier.VERDICTS.USER_INTENT && Number.isFinite(rawRate) && rawRate >= 0.1 && rawRate <= 16) {
        const adopted = Math.round(rawRate * 100) / 100;
        this.clearTemporaryReleaseTimer(video);
        this.classifier.consumeGesture(video);
        this.claimAuthority(adopted, { persist: true });
        this.hooks.syncIndicator(video, adopted);
      } else {
        this.hooks.syncIndicator(video, rawRate);
      }
      return;
    }
    let rateClass = verdict;
    let speedForDecision = rawRate;
    if (state.mode === SpeedArbiter.MODES.HOLDING && Math.abs(rawRate - state.desired) <= 0.01) {
      speedForDecision = state.desired;
      if (rateClass === IntentClassifier.VERDICTS.USER_INTENT) rateClass = IntentClassifier.VERDICTS.AUTONOMOUS;
    }
    const previousFightCount = state.fightCount;
    const { state: next, effects } = SpeedArbiter.step(state, {
      type: SpeedArbiter.EVENTS.EXT_RATE,
      speed: speedForDecision,
      rateClass,
      quiet: this.classifier.isQuietContext(event.timeStamp)
    });
    if (effects.some(e => e.type === SpeedArbiter.EFFECTS.PERSIST)) {
      if (!Number.isFinite(rawRate) || rawRate < 0.1 || rawRate > 16) {
        this.hooks.syncIndicator(video, rawRate);
        return;
      }
      const adopted = Math.round(rawRate * 100) / 100;
      if (conflict) this.clearFightTimer(conflict);
      this.clearTemporaryReleaseTimer(video);
      this.classifier.consumeGesture(video);
      this.claimAuthority(adopted, { persist: true });
      this.applyState(this.conflictFor(video), next);
      this.hooks.syncIndicator(video, adopted);
      return;
    }
    this.applyState(conflict, next);
    if (next.fightCount > previousFightCount) {
      this.armFightTimer(conflict);
      const silent = suppressRetryEcho || effects.some(e => e.type === SpeedArbiter.EFFECTS.WRITE && e.silent);
      this.hooks.writeRate(video, state.desired, { suppressEchoPropagation: silent });
      event.stopImmediatePropagation();
      return;
    }
    if ((next.mode === SpeedArbiter.MODES.SUPPRESSED || next.mode === SpeedArbiter.MODES.REARMABLE) && next.mode !== state.mode) {
      this.clearFightTimer(conflict);
      this.hooks.onSurrender?.(next.mode, rawRate);
    }
    this.hooks.syncIndicator(video, rawRate);
  }
  onUserSeek(video, timeStamp) {
    const conflict = video && this.conflicts.get(video);
    if (!conflict || conflict.epoch !== this.authorityEpoch || conflict.fightCount === 0) return;
    if (this.classifier.isQuietContext(timeStamp)) return;
    const { state } = this.stateFor(video);
    const { state: next } = SpeedArbiter.step(state, { type: SpeedArbiter.EVENTS.FIGHT_WINDOW_EXPIRE });
    this.clearFightTimer(conflict);
    this.applyState(conflict, next);
  }
  lifecycleTarget(video) {
    const { state, conflict } = this.stateFor(video);
    const { state: next, effects } = SpeedArbiter.step(state, { type: SpeedArbiter.EVENTS.LIFECYCLE });
    this.applyState(conflict, next);
    const write = effects.find(e => e.type === SpeedArbiter.EFFECTS.WRITE);
    return write ? write.speed : null;
  }
  release(video) {
    const conflict = this.conflicts.get(video);
    if (conflict) { this.clearFightTimer(conflict); this.conflicts.delete(video); }
    this.pendingWrites.delete(video);
    this.clearEchoTransaction(video);
    this.clearTemporaryReleaseTimer(video);
    this.classifier.releaseMedia(video);
  }
  armFightTimer(conflict) {
    if (!conflict) return;
    this.clearFightTimer(conflict);
    const epoch = conflict.epoch;
    conflict.fightTimer = setTimeout(() => {
      this.timedConflicts.delete(conflict);
      conflict.fightTimer = null;
      if (conflict.epoch === epoch && epoch === this.authorityEpoch) {
        const desired = this.hooks.getSharedAuthority();
        if (desired === null || desired === undefined) return;
        const { state } = SpeedArbiter.step({
          mode: conflict.mode, desired, fightCount: conflict.fightCount,
          warQuiet: conflict.warQuiet, rearmBudget: conflict.rearmBudget,
          temporaryOverride: conflict.temporaryOverride
        }, { type: SpeedArbiter.EVENTS.FIGHT_WINDOW_EXPIRE });
        this.applyState(conflict, state);
      }
    }, SpeedArbitration.FIGHT_WINDOW_MS);
    this.timedConflicts.add(conflict);
  }
  clearFightTimer(conflict) {
    if (!conflict || conflict.fightTimer === null) return;
    clearTimeout(conflict.fightTimer);
    conflict.fightTimer = null;
    this.timedConflicts.delete(conflict);
  }
}
SpeedArbitration.FIGHT_WINDOW_MS = 3000;
SpeedArbitration.ECHO_TOLERANCE = 0.011;
SpeedArbitration.ECHO_TTL_MS = 500;
SpeedArbitration.ECHO_MAX_PENDING = 8;
SpeedArbitration.TEMPORARY_RELEASE_FALLBACK_MS = 250;

class MobileVideoController {
  constructor() {
    if (document.contentType && !/html|video\/|audio\/|application\/ogg/i.test(document.contentType)) return;
    Object.assign(this, {
      activeVideo: null, userSelectedVideo: null, userSelectedHard: false, lastUserTap: null, _pendingTap: null,
      _playSeq: 0, lastPositionedVideo: null, lastVideoSrc: '', visibleVideos: new Set(), _trackedAudios: new Set(), _earlyVideos: new Set(),
      _observedRoots: new WeakSet(), _observedVideos: new WeakSet(), _awaitedCustomEls: new Set(), _shadowAwaitedCustomEls: new Set(), _observedDocs: new WeakSet(), _volGuarded: new WeakSet(), _vidMeta: new WeakMap(), _videoFps: new WeakMap(), _onMedia: null, _onRateChange: null,
      audioNodes: new WeakMap(), origStyles: new WeakMap(), _origContainerPos: new WeakMap(), sharedAudioCtx: null, _sharedSheet: null,
      _fsLayer: null, _touchTap: null, _innerHasSticky: false, _storeChecked: false, _store: null,
      _pendingSaves: new Map(), _iconCache: new Map(), _abAudioAc: null, _tlSel: null, _uidSeq: 0, _bodyObserver: null,
      currentScrollParent: null, _detCache: null, _pinCache: null,
      isUIBuilt: false, isDOMReady: false, _hiddenByUser: false, _visOverride: 'auto', _isAudioMode: false, _siteDisabled: false, _siteRule: null, _pendingVisEval: false,
      hasSetWrapPos: false, isManuallyPositioned: false,
      manualOffset: null, isCurrentVideoReels: false, hasPendingReelsBridge: false, lastSlideContainer: null,
      needsSlideSettle: false, isPageSwiping: false, isGliding: false, _inGlideEnd: false, _lastAutoSettle: '', _lastWheelGlide: 0, memoryGraceGen: 0, candRetryCount: 0,
      mode: 'idle', suppressTapUntil: 0, _abortGesture: null, _abortDrag: null, activeTab: 'audio',
      isTicking: false, isTickingDrag: false, boosterEnabled: false, voiceClarity: false, audioProfile: 'off', monoAudio: false,
      sleepMins: 0, sleepEndAt: 0, sleepEndOfVideo: false, _sleepEndMaxT: 0, _sleepFadeSpan: 5000, _sleepFading: false, _sleepRestores: [], _menuPrewarmScheduled: false,
      _abVfcId: null, _abVfcVideo: null,
      isTempSpeedBoost: false, isInternalChange: false, lastRealUserEvent: Date.now(), longPressDirection: 0,
      lastCustomRateBeforeReset: 1.8, _speedBeforeReset: null, _hasSessionSpeed: false, _sessionRate: 1.0, _hasSavedRate: false,
      _initRateApplied: new WeakMap(), _initObservedSrc: new WeakMap(), _nativeTempHold: false, _lastKeySig: '',
      _lastPlayIcon: '', _lastMutedIcon: null,
      _lastSpeedTxt: '', _uiOpacity: '', _panelMeasured: false,
      _lastContainerCheck: 0, _bodyStaticCache: { val: false, time: 0 }, _lastHref: location.href, _onUrlChange: null,
      volFightCount: 0, lastVolFightTime: 0,
      volFightPauseUntil: 0, _loudClampCount: 0, _loudClampWin: 0, _internalVolWrite: false, _allowSiteVolUntil: 0, _isDraggingSiteVol: false, _isDraggingOwnVol: false,
      currentPos: { x: 0, y: 0 }, ui: { width: 204, height: 34 }, timers: {},
      dragData: { isDragging: false, pointerId: null },
      touchSwipeData: { tracking: false, startX: 0, startY: 0, lastEndTime: 0 },
      abLoop: { a: null, b: null, active: false },
      marker: { time: null, returnTo: null }
    });
    if (document.readyState !== 'loading') this._purgeDeadOrphans();
    const isYTHold = this._isYouTubeHost() && location.hostname.toLowerCase() !== 'music.youtube.com';
    this._arb = new SpeedArbitration({
      getSharedAuthority: () => this._getSharedAuthoritySpeed(),
      persistAuthority: rate => this._adoptExternalSpeed(rate),
      isRateLockEnabled: () => Boolean(this.settings?.selfCorrect),
      writeRate: (v, speed, opts) => this._writeRateRaw(v, speed, opts),
      syncIndicator: v => {
        if (v === this.activeVideo) {
          this._nativeTempHold = this._arb.isTemporaryOverride(v);
          this.updateSpeedDisplay();
          this.updateStatusLED();
        }
      },
      onTempOverrideStart: () => this.showToast('⚡ Native 2.00× Hold'),
      onSurrender: mode => this.showToast(mode === SpeedArbiter.MODES.REARMABLE ? '⏸️ Site locking speed — will retry on play/seek' : '⏸️ Site locking speed — paused locally')
    }, {
      rules: Object.freeze({ pointerHoldArms: isYTHold, spacebarArms: isYTHold }),
      minRate: 0.07
    });
    this.timeUpdateHandler = this.handleTimeUpdate.bind(this);
    this.boundScrollHandler = this.onScrollChange.bind(this);
    this.boundScrollEndHandler = this.onScrollEnd.bind(this);
    this.debouncedMutationEval = this.debounce(() => this.evaluateActive(), C.MUT_DEBOUNCE);
    this.debouncedIntersectionEval = this.debounce(() => this.evaluateActive(), 65);
    this.loadSettings();
    this.attachEarlyHooks();
    this._attachWakeHooks();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.safeInit(), { once: true });
    } else {
      this.safeInit();
    }
  }

  _getStore() {
    if (!this._storeChecked) {
      this._storeChecked = true;
      try { this._store = window.localStorage; } catch { this._store = null; }
    }
    return this._store;
  }

  _getSR(el) {
    if (!el) return null;
    if (el.shadowRoot) return el.shadowRoot;
    try { return el.openOrClosedShadowRoot || null; } catch { return null; }
  }

  fsEl() {
    let fs = document.fullscreenElement || document.webkitFullscreenElement || null;
    for (let sr; (sr = this._getSR(fs))?.fullscreenElement;) fs = sr.fullscreenElement;
    return fs;
  }

  vp() {
    const v = window.visualViewport;
    return {
      width: v ? v.width : window.innerWidth,
      height: v ? v.height : window.innerHeight,
      ox: v ? v.offsetLeft : 0,
      oy: v ? v.offsetTop : 0,
      w: window.innerWidth || document.documentElement.clientWidth,
      h: window.innerHeight || document.documentElement.clientHeight
    };
  }

  clr(name) {
    clearTimeout(this.timers[name]);
    this.timers[name] = null;
    if (name.startsWith('save_')) this._pendingSaves?.delete(name.slice(5));
  }
  debounce(fn, ms) { let id; return (...a) => { clearTimeout(id); id = setTimeout(() => fn(...a), ms); }; }
  stopEv(el, evs = ['touchstart', 'touchend', 'mousedown', 'mouseup', 'click']) {
    evs.forEach(ev => el.addEventListener(ev, STOP_PROP, PAS));
  }
  clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  clampTime(t) { return this.clamp(t, 0, Number.isFinite(this.activeVideo?.duration) ? this.activeVideo.duration : Infinity); }
  setSliderFill(sl) {
    if (!sl) return;
    const lo = parseFloat(sl.min) || 0, hi = parseFloat(sl.max) || 100, v = parseFloat(sl.value) || 0;
    sl.style.setProperty('--pct', `${this.clamp(hi > lo ? ((v - lo) / (hi - lo)) * 100 : 0, 0, 100).toFixed(1)}%`);
  }

  pulseBtn(btn) {
    btn.classList.add('mvc-hold-pulse');
    setTimeout(() => btn.classList.remove('mvc-hold-pulse'), 140);
  }

  swallowNextClick(ms = 140, onlyOutside = false) {
    const eat = ev => {
      const tgt = ev.composedPath?.()[0] || ev.target;
      if (!onlyOutside || !this.isControllerOrMenuTarget(tgt)) {
        ev.stopPropagation();
        ev.preventDefault();
      }
    };
    if (typeof AbortSignal?.timeout === 'function') {
      window.addEventListener('click', eat, { capture: true, once: true, signal: AbortSignal.timeout(ms) });
    } else {
      window.addEventListener('click', eat, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', eat, { capture: true }), ms);
    }
  }

  abortActiveGesture() {
    const fn = this._abortGesture, dfn = this._abortDrag;
    this._abortGesture = null;
    this._abortDrag = null;
    if (fn) fn();
    if (dfn) dfn();
    if (this.mode !== 'idle') this.mode = 'idle';
  }

  markInternalChange() {
    this.isInternalChange = true;
    clearTimeout(this.timers.internalChange);
    this.timers.internalChange = setTimeout(() => { this.isInternalChange = false; }, 60);
  }

  safeInit() {
    if (!(document.documentElement instanceof HTMLElement)) return;
    if (document.body) {
      this._bodyObserver?.disconnect(); this._bodyObserver = null;
      this.init();
      return;
    }
    if (!this._bodyObserver && typeof MutationObserver === 'function') {
      const mo = new MutationObserver(() => {
        if (document.body) {
          mo.disconnect();
          if (this._bodyObserver === mo) this._bodyObserver = null;
          this.init();
        }
      });
      this._bodyObserver = mo;
      mo.observe(document.documentElement, { childList: true });
      window.addEventListener('load', () => {
        mo.disconnect();
        if (this._bodyObserver === mo) this._bodyObserver = null;
        if (document.body) this.init();
      }, { once: true });
    }
  }

  _getElementViewportRect(el) {
    const r = el.getBoundingClientRect();
    if (!el.ownerDocument || el.ownerDocument === document) return r;
    try {
      const fe = el.ownerDocument.defaultView?.frameElement;
      if (!fe) return r;
      const fr = fe.getBoundingClientRect();
      const dx = fr.left + (fe.clientLeft || 0), dy = fr.top + (fe.clientTop || 0);
      return { left: r.left + dx, right: r.right + dx, top: r.top + dy, bottom: r.bottom + dy, width: r.width, height: r.height, x: r.left + dx, y: r.top + dy };
    } catch { return r; }
  }

  getVRect(v, snap = null) { return (snap && v === this.activeVideo) ? snap : this._getElementViewportRect(v); }
  getComposedParentElement(el) {
    if (!el) return null;
    if (el.assignedSlot) return el.assignedSlot;
    if (el.parentElement) return el.parentElement;
    const root = el.getRootNode?.();
    return (root?.host?.nodeType === 1) ? root.host : null;
  }

  composedContains(anc, node) {
    if (!anc || !node) return false;
    if (anc === node || anc.contains?.(node)) return true;
    let cur = this.getComposedParentElement(node);
    for (let d = 0; cur && d < 64; d++) {
      if (cur === anc) return true;
      cur = this.getComposedParentElement(cur);
    }
    return false;
  }

  findMatchingComposedAncestor(video, sel) {
    if (!video || !sel) return null;
    const direct = video.closest?.(sel);
    if (direct?.isConnected) return direct;
    let cur = this.getComposedParentElement(video);
    for (let d = 0; cur && d < 32; d++) {
      if (cur.nodeType === 1 && cur.isConnected && cur.matches?.(sel)) return cur;
      cur = this.getComposedParentElement(cur);
    }
    return null;
  }

  _getSharedSheet() {
    if (this._sharedSheet !== null) return this._sharedSheet || null;
    try {
      if (typeof CSSStyleSheet === 'function' && 'adoptedStyleSheets' in document) {
        const sh = new CSSStyleSheet();
        sh.replaceSync(this._getStyles());
        this._sharedSheet = sh;
        return sh;
      }
    } catch {}
    this._sharedSheet = false;
    return null;
  }

  _adoptSheet(root) {
    const sh = this._getSharedSheet();
    if (!sh || !root || !('adoptedStyleSheets' in root)) return false;
    try {
      const cur = root.adoptedStyleSheets;
      if (!cur.includes(sh)) {
        try { cur.push(sh); } catch { root.adoptedStyleSheets = [...cur, sh]; }
      }
      return true;
    } catch { return false; }
  }

  ensureContainerStyles(container) {
    if (!container?.isConnected) return false;
    const root = container.getRootNode?.();
    if (!root || root === document) {
      this.injectStyles();
      const el = document.getElementById('mvc-styles');
      return Boolean(el?.sheet || (document.adoptedStyleSheets && this._sharedSheet && document.adoptedStyleSheets.includes(this._sharedSheet)));
    }
    if (root.nodeType === 11) {
      if (this._adoptSheet(root)) return true;
      try {
        let s = root.querySelector('#mvc-styles');
        if (!s) {
          s = document.createElement('style');
          s.id = 'mvc-styles';
          const nonce = document.querySelector('style[nonce], script[nonce]')?.nonce;
          if (nonce) s.nonce = nonce;
          s.textContent = this._getStyles();
          root.appendChild(s);
        }
        return Boolean(s.sheet);
      } catch { return false; }
    }
    return false;
  }

  _cleanupFsLayer(keepRoot = null) {
    const layer = this._fsLayer;
    if (!layer) return;
    if (keepRoot && layer.isConnected && layer.getRootNode() === keepRoot) return;
    const body = document.body;
    if (body) {
      if (this.ui.wrap?.parentElement === layer) body.appendChild(this.ui.wrap);
      [this.ui.backdrop, this.ui.toast, this.ui.speedMenu, this.ui.skipMenu, this.ui.settingsMenu].forEach(el => {
        if (el?.parentElement === layer) body.appendChild(el);
      });
    }
    layer.remove();
    this._fsLayer = null;
  }

  _getFsMount(fs) {
    if (!fs || fs.tagName === 'VIDEO' || fs.tagName === 'IFRAME') return null;
    const sr = this._getSR(fs);
    if (sr) {
      if (!this._fsLayer || !this._fsLayer.isConnected || this._fsLayer.getRootNode() !== sr) {
        this._cleanupFsLayer(sr);
        const layer = this.createEl('div', 'mvc-fs-layer');
        sr.appendChild(layer);
        this._fsLayer = layer;
      }
      if (this.ensureContainerStyles(this._fsLayer)) return this._fsLayer;
      this._cleanupFsLayer();
      return null;
    }
    return this.ensureContainerStyles(fs) ? fs : null;
  }

  _isEditable(el, key = null) {
    let cur = el;
    for (let d = 0; cur && d < 16; d++) {
      if (cur.nodeType === 1) {
        const tag = cur.tagName;
        if (tag === 'INPUT') {
          const tp = (cur.type || '').toLowerCase();
          if (tp === 'range') return key === null ? true : /^(Arrow|Page|Home$|End$)/.test(key);
          if (tp === 'button' || tp === 'submit' || tp === 'reset' || tp === 'checkbox' || tp === 'radio' || tp === 'file') return false;
          return true;
        }
        if (tag === 'TEXTAREA' || tag === 'SELECT' || cur.isContentEditable) return true;
        if (cur.matches?.('[contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="searchbox"]')) return true;
      }
      cur = this.getComposedParentElement(cur);
    }
    return false;
  }

  _isEditableFocused(key = null) {
    let ae = document.activeElement, sr;
    for (let d = 0; ae && (sr = this._getSR(ae))?.activeElement && d < 12; d++) ae = sr.activeElement;
    return this._isEditable(ae, key);
  }

  _isElementVisible(el, minOpacity = 0) {
    if (!el?.isConnected) return false;
    if (typeof el.checkVisibility === 'function') {
      try {
        if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) return false;
        return minOpacity > 0 ? parseFloat(getComputedStyle(el).opacity) > minOpacity : true;
      } catch {}
    }
    const st = getComputedStyle(el);
    return st.visibility !== 'hidden' && st.display !== 'none' && parseFloat(st.opacity) > minOpacity;
  }

  _hasStickyInsideScroller(v, sp) {
    if (!v || !sp || sp === window || sp === document.body || sp === document.documentElement) return false;
    let cur = this.getComposedParentElement(v);
    for (let d = 0; cur && cur !== sp && cur !== document.body && cur !== document.documentElement && d < 24; d++) {
      const pos = getComputedStyle(cur).position;
      if (pos === 'sticky' || pos === 'fixed') return true;
      cur = this.getComposedParentElement(cur);
    }
    return false;
  }

  canSkipInnerScrollerPositioning() {
    const sp = this.currentScrollParent;
    return Boolean(
      !this.fsEl() && !this._innerHasSticky &&
      this.activeVideo?.isConnected && this.lastPositionedVideo === this.activeVideo &&
      this.ui.wrap?.isConnected && this.ui.wrap.style.display === 'block' &&
      sp && sp !== window && sp !== document.body && sp !== document.documentElement &&
      sp.isConnected && this.ui.wrap.parentElement === sp && this.composedContains(sp, this.activeVideo)
    );
  }

  _setNativeVolume(v, val) {
    if (!v) return;
    const safe = this.clamp(Number.isFinite(val) ? val : 1, 0, 1);
    this._internalVolWrite = true;
    try {
      if (VOL_DESC?.set) VOL_DESC.set.call(v, safe);
      else v.volume = safe;
    } finally {
      this._internalVolWrite = false;
    }
  }

  _guardVideoVolume(v) {
    if (!v || !VOL_DESC || this._volGuarded.has(v) || this._siteDisabled) return;
    const own = Object.getOwnPropertyDescriptor(v, 'volume');
    if (own && !own.configurable) return;
    try {
      const getVol = () => VOL_DESC.get.call(v);
      const setVol = val => {
        if (this._siteDisabled || this._internalVolWrite || this._sleepFading || !this.settings.hasCustomVol) {
          return VOL_DESC.set.call(v, val);
        }
        const userSite = v === this.activeVideo && (this._isDraggingSiteVol || Date.now() < this._allowSiteVolUntil);
        if (userSite) return VOL_DESC.set.call(v, val);
        const n = Number(val);
        if (!Number.isFinite(n) || n < 0 || n > 1) return VOL_DESC.set.call(v, val);
        const want = this.clamp(this.settings.volume, 0, 100) / 100;
        return VOL_DESC.set.call(v, n <= want ? n : want);
      };
      Object.defineProperty(v, 'volume', { configurable: true, get: getVol, set: setVol });
      if (v.wrappedJSObject && typeof exportFunction === 'function' && window.wrappedJSObject?.Object) {
        try {
          const wv = v.wrappedJSObject;
          const wOwn = window.wrappedJSObject.Object.getOwnPropertyDescriptor(wv, 'volume');
          if (!wOwn || wOwn.configurable) {
            const d = new window.wrappedJSObject.Object();
            d.configurable = true;
            d.get = exportFunction(getVol, window);
            d.set = exportFunction(setVol, window);
            window.wrappedJSObject.Object.defineProperty(wv, 'volume', d);
          }
        } catch {}
      }
      this._volGuarded.add(v);
    } catch {}
  }

  _removeVolumeGuard(v) {
    if (!v || !this._volGuarded.has(v)) return;
    this._volGuarded.delete(v);
    try { delete v.volume; } catch {}
    try { if (v.wrappedJSObject) delete v.wrappedJSObject.volume; } catch {}
  }

  _enforceCustomVolume(v) {
    if (!v || this._siteDisabled || !this.settings.hasCustomVol || this._sleepFading) return;
    this._guardVideoVolume(v);
    const tv = this.clamp(this.settings.volume, 0, 100) / 100;
    const cur = VOL_DESC?.get ? VOL_DESC.get.call(v) : v.volume;
    if (cur > tv + 0.004 || (!v.muted && tv > 0 && Math.abs(cur - tv) > 0.004)) {
      this.markInternalChange();
      this._setNativeVolume(v, tv);
    }
  }

  _hostMatches(domain) {
    const h = (location.hostname || '').toLowerCase();
    return h === domain || h.endsWith('.' + domain);
  }

  _shouldIgnoreMedia(v, rect = null) {
    if (!v || v.dataset?.mvcSnapClone) return true;
    if (v.srcObject && (typeof v.srcObject.getTracks === 'function' || (typeof MediaStream === 'function' && v.srcObject instanceof MediaStream))) return true;
    const h = (location.hostname || '').toLowerCase();
    if (v.tagName === 'VIDEO') {
      if ((this._hostMatches('youtube.com') || this._hostMatches('youtube-nocookie.com')) && (v.classList?.contains('video-thumbnail') || Boolean(v.closest?.('.ytp-ad-player-overlay')))) return true;
      if (this._hostMatches('facebook.com') && v.getAttribute?.('data-video-width') === '0') return true;
      if (this._hostMatches('netflix.com') && (v.classList?.contains('preview-video') || Boolean(v.closest?.('.billboard-row')))) return true;
      if ((/(?:^|\.)amazon\.[a-z.]+$/.test(h) || /(?:^|\.)primevideo\.[a-z.]+$/.test(h)) && v.readyState >= 2 && !v.classList?.contains('vjs-tech')) {
        const r = rect || this._getElementViewportRect(v);
        if (r.width > 0 && r.height > 0 && (r.width < 200 || r.height < 100)) return true;
      }
    }
    return false;
  }

  _enforceAllVideos() {
    if (this._siteDisabled || !this.settings.hasCustomVol || this._sleepFading) return;
    this.visibleVideos.forEach(ov => { if (ov?.isConnected && ov !== this.activeVideo && !this._shouldIgnoreMedia(ov)) this._enforceCustomVolume(ov); });
    if (this.settings.audioSupport) {
      this._trackedAudios.forEach(oa => { if (oa?.isConnected && oa !== this.activeVideo && !this._shouldIgnoreMedia(oa)) this._enforceCustomVolume(oa); });
    }
    try {
      const all = document.getElementsByTagName('video');
      for (let i = 0; i < all.length; i++) {
        if (all[i] !== this.activeVideo && !this._shouldIgnoreMedia(all[i])) this._enforceCustomVolume(all[i]);
      }
    } catch {}
  }

  attachEarlyHooks() {
    const onMedia = e => {
      const v = e.composedPath ? e.composedPath()[0] : e.target;
      const tag = v?.tagName;
      if (tag !== 'VIDEO' && tag !== 'AUDIO') return;
      if (e.currentTarget && v.getRootNode && e.currentTarget !== v.getRootNode()) return;
      if (e.type === 'seeking') {
        this._arb.classifier.observeSeek(v, e.timeStamp);
        this._arb.onUserSeek(v, e.timeStamp);
        if (this.sleepEndOfVideo && v === this.activeVideo && v.loop && Number.isFinite(v.duration) && v.duration > 1 && this._sleepEndMaxT >= v.duration - 0.6 && v.currentTime < Math.min(0.6, v.duration * 0.35)) {
          this._finishSleepEndOfVideo(v);
        }
        return;
      }
      if (e.type === 'seeked') {
        this._arb.classifier.observeSeek(v, e.timeStamp);
        if (this.sleepEndOfVideo && v === this.activeVideo && v.loop && Number.isFinite(v.duration) && v.duration > 1 && this._sleepEndMaxT >= v.duration - 0.6 && v.currentTime < Math.min(0.6, v.duration * 0.35)) {
          this._finishSleepEndOfVideo(v);
          return;
        }
        if (v.readyState >= 2 && this.settings.selfCorrect && !this._siteDisabled && !this._shouldIgnoreMedia(v)) {
          this._applyInitialSpeedIfNeeded(v, 'seeked');
        }
        return;
      }
      if (e.type === 'loadstart' || e.type === 'emptied') {
        this._arb.clearEchoTransaction(v);
        this._arb.classifier.observeMediaInit(v, e.timeStamp);
        if (e.type === 'emptied') return;
      }
      if (this._siteDisabled) {
        if ((e.type === 'play' || e.type === 'playing') && this.audioNodes.get(v)) this._resumeAudioCtx();
        if (tag === 'VIDEO' && !this.isDOMReady) this._earlyVideos.add(v);
        return;
      }
      if (e.type === 'volumechange' && this.isInternalChange) return;
      if (tag === 'AUDIO') {
        if (!this.settings.audioSupport) return;
        if (this._shouldIgnoreMedia(v)) return;
        this._trackedAudios.add(v);
        const userSiteVolA = v === this.activeVideo && (this._isDraggingSiteVol || Date.now() < this._allowSiteVolUntil);
        if (e.type !== 'ended' && !userSiteVolA && (e.type !== 'volumechange' || v !== this.activeVideo)) this._enforceCustomVolume(v);
        if (!this.isDOMReady || !document.body) return;
        if ((e.type === 'play' || e.type === 'playing') && (this.audioNodes.get(v) || this.boosterEnabled || this.voiceClarity || this.audioProfile !== 'off' || this.monoAudio)) {
          this._resumeAudioCtx();
        }
        if (e.type === 'loadstart') return;
        if (e.type === 'ended') { const m = this._vidMeta.get(v) || {}; m.endedAt = Date.now(); this._vidMeta.set(v, m); return; }
        if (e.type === 'play' || e.type === 'playing' || e.type === 'loadedmetadata') {
          if (v === this.activeVideo) {
            this._applyInitialSpeedIfNeeded(v, e.type);
            this.updatePlayPauseIcon(); this.updateSpeedDisplay(); this.throttledPositionOnVideo();
          } else if (!this.activeVideo || this._isAudioMode) this.debouncedIntersectionEval();
        }
        return;
      }
      if (this._shouldIgnoreMedia(v)) return;
      const userSiteVol = v === this.activeVideo && (this._isDraggingSiteVol || Date.now() < this._allowSiteVolUntil);
      if (e.type !== 'ended' && !userSiteVol && (e.type !== 'volumechange' || v !== this.activeVideo)) this._enforceCustomVolume(v);
      if (!this.isDOMReady || !document.body) {
        this._earlyVideos.add(v);
        return;
      }
      const inVp = v === this.activeVideo || this.isVideoInViewport(v);
      if (!this.isUIBuilt && inVp) this.wakeUpUI();
      if (e.type !== 'volumechange' && e.type !== 'ended' && e.type !== 'loadstart') {
        if (inVp || this.activeVideo === v) this._applyInitialSpeedIfNeeded(v, e.type);
        if (this.audioNodes.get(v) || this.boosterEnabled || this.voiceClarity || this.audioProfile !== 'off' || this.monoAudio) {
          this._resumeAudioCtx();
        }
      }
      this.ensureVideoObservers();
      this.intersectionObserver.observe(v);
      if (e.type === 'loadstart') return;
      if (e.type === 'ended') { const m = this._vidMeta.get(v) || {}; m.endedAt = Date.now(); this._vidMeta.set(v, m); return; }
      if (e.type === 'play' || e.type === 'playing') {
        const r = v === this.activeVideo ? null : this._getElementViewportRect(v);
        const vm = this._vidMeta.get(v);
        const isLoop = Boolean(vm?.endedAt && Date.now() - vm.endedAt < 1500);
        const userInit = this.isUserInitiatedPlay(v, r);
        if (userInit || !vm?.playSeq || (e.type === 'play' && !isLoop)) this._vidMeta.set(v, Object.assign(vm || {}, { playSeq: ++this._playSeq }));
        if (userInit) {
          if (!v.muted && v.volume > 0.001) {
            this.setUserSelection(v, false);
          } else {
            const vr = r || this._getElementViewportRect(v);
            const area = vr.width * vr.height;
            const vpArea = Math.max(1, (window.innerWidth || 1) * (window.innerHeight || 1));
            if (area >= C.PRIMARY_MIN_AREA || area / vpArea >= C.PRIMARY_MIN_SHARE) this.setUserSelection(v, false);
          }
        }
        if (v === this.activeVideo) {
          this.updatePlayPauseIcon(); this.updateSpeedDisplay();
          if (
            (this.needsSlideSettle && this.isVideoSettledInViewport(v)) ||
            (e.type === 'playing' && !this.isCurrentVideoReels && !this.isManuallyPositioned && v.clientHeight > window.innerHeight * 0.65)
          ) {
            this._detCache = null; this.throttledPositionOnVideo();
          }
          return;
        }
        if (this.isVideoInViewport(v, r)) {
          this.visibleVideos.add(v);
          const vh = this.vp().h;
          const midSwipe = r.height > vh * 0.65 && (r.top > vh * 0.2 || r.bottom < vh * 0.8);
          this.clr('playSwitch');
          if (!midSwipe) this.evaluateActive();
          else this.timers.playSwitch = setTimeout(() => this.evaluateActive(), 120);
        }
      } else if (e.type === 'loadedmetadata') {
        if (v === this.activeVideo) {
          this._detCache = null; this.throttledPositionOnVideo();
        } else if (this.isVideoInViewport(v)) {
          this.visibleVideos.add(v); this.debouncedIntersectionEval();
        }
      } else if (e.type === 'volumechange' && !this.isInternalChange && !this._sleepFading && !v.paused && !v.ended) {
        if (!v.muted && v.volume > 0.001) {
          this.setUserSelection(v, false); this._vidMeta.set(v, Object.assign(this._vidMeta.get(v) || {}, { playSeq: ++this._playSeq }));
          if (v !== this.activeVideo && this.isVideoInViewport(v)) { this.visibleVideos.add(v); this.debouncedIntersectionEval(); }
        } else if (v === this.activeVideo && this.visibleVideos.size > 1) {
          this.debouncedIntersectionEval();
        }
      }
    };
    this._onMedia = onMedia;
    this._onRateChange = e => this._handleCaptureRateChange(e);
    this._observedDocs.add(document);
    MEDIA_EV.forEach(ev => document.addEventListener(ev, onMedia, CAP));
    document.addEventListener('ratechange', this._onRateChange, true);
    const onShadowTap = e => {
      if (this._siteDisabled) return;
      const path = e.composedPath?.();
      if (!path) return;
      let foundVid = false;
      for (let i = 0; i < path.length; i++) {
        const n = path[i];
        if (n?.nodeType === 11 && n.host && this._scanShadowRoot(n, false)) foundVid = true;
      }
      if (foundVid) this.evaluateActive();
    };
    document.addEventListener('pointerdown', onShadowTap, CAP);
  }

  _triggerNavCheck() {
    if (this._siteDisabled) return;
    this.clr('navEval');
    this.timers.navEval = setTimeout(() => {
      if (this._siteDisabled) return;
      const cur = location.pathname + location.search;
      const changed = cur !== this._lastNavUrl;
      this._lastNavUrl = cur;
      this._detCache = null; this._pinCache = null; this._bodyStaticCache.time = 0; this._lastContainerCheck = 0;
      if (changed) {
        this.clearUserSelection();
        this._visOverride = 'auto';
        this._syncPillVisibility();
      }
      this.guardianCheck(); this.debouncedIntersectionEval();
      if (this.activeVideo?.isConnected) {
        if (!this.isPageSwiping && !this.isGliding) this.throttledPositionOnVideo();
      } else if (!this.isPageSwiping && !this.isGliding && !this.timers.idleCleanup) {
        this.scheduleIdleCleanup({ reelsDelay: 500 });
      }
    }, 250);
  }

  _attachNavHooks() {
    this._lastNavUrl = location.pathname + location.search;
    this._lastHref = location.href;
    const onNav = () => {
      const href = location.href;
      const changed = href !== this._lastHref;
      this._lastHref = href;
      if (changed) this._onUrlChange?.();
      this._triggerNavCheck();
    };
    window.addEventListener('popstate', onNav, PAS);
    window.addEventListener('hashchange', onNav, PAS);
    window.addEventListener('yt-navigate-finish', onNav, PAS);
    try {
      if (typeof window.Navigation === 'function' && window.navigation instanceof window.Navigation && typeof window.navigation.addEventListener === 'function') {
        window.navigation.addEventListener('currententrychange', onNav, PAS);
      }
    } catch {}
  }

  _observeShadowRoot(sr) {
    if (!sr || this._observedRoots.has(sr) || !this._onMedia) return;
    this._observedRoots.add(sr);
    MEDIA_EV.forEach(ev => sr.addEventListener(ev, this._onMedia, CAP));
    if (this._onRateChange) sr.addEventListener('ratechange', this._onRateChange, true);
  }

  _awaitCustomElement(el, inShadow = false) {
    const reg = window.customElements;
    const name = el?.localName;
    if (!reg || typeof reg.get !== 'function' || typeof reg.whenDefined !== 'function' || !name || !name.includes('-') || name.startsWith('mvc-')) return;
    try { if (reg.get(name)) return; } catch { return; }
    if (inShadow || (el.getRootNode && el.getRootNode() !== document)) this._shadowAwaitedCustomEls.add(name);
    if (this._awaitedCustomEls.has(name)) return;
    this._awaitedCustomEls.add(name);
    reg.whenDefined(name).then(() => {
      this._awaitedCustomEls.delete(name);
      const fromShadow = this._shadowAwaitedCustomEls.delete(name);
      if (this._siteDisabled || !this.isDOMReady || !document.body) return;
      if (!fromShadow) {
        const els = document.getElementsByTagName(name);
        let hasSR = false;
        for (let i = 0; i < els.length; i++) {
          if (this._getSR(els[i])) { hasSR = true; break; }
        }
        if (!hasSR) return;
      }
      if (this._scanSubtreeShadows(document.body, { left: 400 })) this.evaluateActive();
    }, () => {
      this._awaitedCustomEls.delete(name);
      this._shadowAwaitedCustomEls.delete(name);
    });
  }

  _scanShadowRoot(sr, evalNow = true, depth = 0) {
    if (!sr || sr.nodeType !== 11 || !sr.host || this._siteDisabled || depth > 4) return false;
    this._observeShadowRoot(sr);
    let found = false;
    const auds = this.settings?.audioSupport ? sr.querySelectorAll?.('audio') : null;
    if (auds?.length) {
      for (let j = 0; j < auds.length; j++) {
        if (!this._shouldIgnoreMedia(auds[j])) {
          this._enforceCustomVolume(auds[j]);
          this._trackedAudios.add(auds[j]);
          found = true;
        }
      }
    }
    const vs = sr.querySelectorAll?.('video');
    if (vs?.length) {
      if (!this.isDOMReady || !document.body) {
        for (let j = 0; j < vs.length; j++) this._earlyVideos.add(vs[j]);
        return false;
      }
      if (!this.isUIBuilt) this.wakeUpUI();
      this.ensureVideoObservers();
      for (let j = 0; j < vs.length; j++) {
        const v = vs[j];
        if (this._shouldIgnoreMedia(v)) continue;
        this._enforceCustomVolume(v);
        if (!this._observedVideos.has(v)) {
          this._observedVideos.add(v);
          this.intersectionObserver.observe(v);
        }
        if (this.isVideoInViewport(v)) this.visibleVideos.add(v);
        found = true;
      }
    }
    if (depth < 4 && typeof document.createTreeWalker === 'function') {
      const tw = document.createTreeWalker(sr, NodeFilter.SHOW_ELEMENT);
      for (let i = 0, c = tw.nextNode(); c && i < 60; i++, c = tw.nextNode()) {
        const nsr = this._getSR(c);
        if (nsr) { if (this._scanShadowRoot(nsr, false, depth + 1)) found = true; }
        else if (c.tagName.includes('-')) this._awaitCustomElement(c, true);
      }
    }
    if (found && evalNow) this.evaluateActive();
    return found;
  }

  _scanAccessibleIframes(root = document) {
    let found = false;
    try {
      const frames = root.getElementsByTagName?.('iframe');
      if (!frames?.length) return false;
      const lim = Math.min(frames.length, 24);
      for (let i = 0; i < lim; i++) {
        try {
          const f = frames[i], doc = f.contentDocument;
          if (!doc || doc.location?.href?.startsWith('http')) continue;
          if (f.contentWindow && f.contentWindow[Symbol.for('ovc.crystal.pro.active')]) continue;
          if (!this._observedDocs.has(doc) && this._onMedia) {
            this._observedDocs.add(doc);
            MEDIA_EV.forEach(ev => doc.addEventListener(ev, this._onMedia, CAP));
            if (this._onRateChange) doc.addEventListener('ratechange', this._onRateChange, true);
          }
          const vs = doc.querySelectorAll?.('video');
          if (vs?.length) {
            if (!this.isUIBuilt && !this._siteDisabled) this.wakeUpUI();
            this.ensureVideoObservers();
            const fWide = f.getBoundingClientRect().width >= 140;
            for (let j = 0; j < vs.length; j++) {
              const v = vs[j];
              if (this._shouldIgnoreMedia(v)) continue;
              this._enforceCustomVolume(v);
              if (!this._observedVideos.has(v)) {
                this._observedVideos.add(v);
                try { this.intersectionObserver.observe(v); } catch {}
              }
              if (fWide) { this.visibleVideos.add(v); found = true; }
            }
          }
          if (this.settings.audioSupport) {
            const as = doc.querySelectorAll?.('audio');
            if (as?.length) {
              for (let j = 0; j < as.length; j++) {
                if (!this._shouldIgnoreMedia(as[j])) {
                  this._enforceCustomVolume(as[j]);
                  this._trackedAudios.add(as[j]);
                  found = true;
                }
              }
            }
          }
        } catch {}
      }
    } catch {}
    return found;
  }

  _scanSubtreeShadows(root, budget = { left: 150 }) {
    if (!root || root.nodeType !== 1 || budget.left <= 0 || this._siteDisabled) return false;
    let found = false;
    let sr;
    if ((sr = this._getSR(root))) { if (this._scanShadowRoot(sr, false)) found = true; }
    else if (root.tagName.includes('-')) this._awaitCustomElement(root, false);
    if (root.firstElementChild !== null && root.getElementsByTagName) {
      const all = root.getElementsByTagName('*');
      const lim = Math.min(all.length, budget.left);
      budget.left -= lim;
      for (let i = 0; i < lim; i++) {
        const c = all[i];
        if ((sr = this._getSR(c))) { if (this._scanShadowRoot(sr, false)) found = true; }
        else if (c.tagName.includes('-')) this._awaitCustomElement(c, false);
      }
    }
    return found;
  }

  _restoreContainerPosition(el) {
    if (!el || !this._origContainerPos.has(el)) return;
    const prev = this._origContainerPos.get(el);
    this._origContainerPos.delete(el);
    try { el.style.position = prev; } catch {}
  }

  applySiteRule(rule) {
    const prevDisabled = this._siteDisabled;
    const prevSpeed = this._siteRule?.speed;
    this._siteRule = rule && typeof rule === 'object' ? { enabled: rule.enabled !== false, speed: Number.isFinite(rule.speed) ? this.clamp(rule.speed, 0.1, 16) : null } : null;
    this._siteDisabled = Boolean(this._siteRule && this._siteRule.enabled === false);
    if (this._siteDisabled) {
      this._cancelSleepTimer(true);
      this.boosterEnabled = false; this.voiceClarity = false; this.audioProfile = 'off'; this.monoAudio = false;
      for (const m of this._getTrackedMedia(false)) {
        const nd = this.audioNodes.get(m);
        if (nd?.gainNode) this._setGainValue(nd, 1, false);
        if (nd?.hp && nd?.vocal && this.sharedAudioCtx) {
          const t = this.sharedAudioCtx.currentTime;
          this._rampParam(nd.hp.frequency, 10, t, 0.01);
          if (nd.bass) this._rampParam(nd.bass.gain, 0, t, 0.01);
          this._rampParam(nd.vocal.gain, 0, t, 0.01);
        }
        if (nd) this._syncAudioRouting(m);
        this._removeVolumeGuard(m);
      }
      this._scheduleAudioSuspend();
      if (this.activeVideo) this.setActiveVideo(null, { immediateHide: true });
      this._earlyVideos.clear();
      if (this.ui.wrap?.parentElement) this._restoreContainerPosition(this.ui.wrap.parentElement);
      if (this.anyMenuOpen()) this.hideAllMenus();
      if (this.ui.wrap) this.ui.wrap.style.display = 'none';
      return;
    }
    if (prevDisabled && this.isDOMReady && document.body) {
      this._observedVideos = new WeakSet();
      if (!this.mutationObserver) this.setupObservers();
      else {
        const vs = document.querySelectorAll('video');
        if (vs.length) {
          this.wakeUpUI(); this.ensureVideoObservers();
          vs.forEach(v => { if (!this._shouldIgnoreMedia(v)) { this._enforceCustomVolume(v); this._observedVideos.add(v); this.intersectionObserver.observe(v); if (this.isVideoInViewport(v)) this.visibleVideos.add(v); } });
        }
        if (this._earlyVideos.size) {
          this.ensureVideoObservers();
          for (const v of this._earlyVideos) {
            if (v?.isConnected && !this._shouldIgnoreMedia(v)) {
              this._enforceCustomVolume(v); this._observedVideos.add(v); this.intersectionObserver.observe(v);
              if (this.isVideoInViewport(v)) this.visibleVideos.add(v);
            }
          }
          this._earlyVideos.clear();
        }
        if (this.settings.audioSupport) document.querySelectorAll('audio').forEach(a => { if (!this._shouldIgnoreMedia(a)) { this._enforceCustomVolume(a); this._trackedAudios.add(a); } });
        this._scanSubtreeShadows(document.body, { left: 400 });
        this._scanAccessibleIframes(document);
        this.evaluateActive();
      }
    } else if (this._siteRule?.speed !== prevSpeed && !this._hasSessionSpeed && this.activeVideo) {
      this._initRateApplied.delete(this.activeVideo);
      this._applyInitialSpeedIfNeeded(this.activeVideo);
      this.updateSpeedDisplay();
    }
  }

  _attachWakeHooks() {
    const onWake = ev => {
      if (document.hidden) {
        this._flushPendingSaves();
        this.abortActiveGesture();
        this._endNativeTempHold();
        this._stopABRaf();
        return;
      }
      if (this.abLoop.active && this.activeVideo) this._syncABRaf();
      if (this.sleepEndAt > 0 && !this._siteDisabled) {
        if (Date.now() >= this.sleepEndAt) this._finishSleepTimer();
        else if (!this._sleepFading && Date.now() >= this.sleepEndAt - 5000) this._startSleepFade();
        else if (this._sleepFading) this._tickSleepFade();
      }
      if (this._siteDisabled || !this.isDOMReady) return;
      if (ev?.persisted) { this._detCache = null; this._pinCache = null; }
      const missingUI = !this.activeVideo?.isConnected || (this.isUIBuilt && !this.ui.wrap?.isConnected);
      if (this._pendingVisEval || missingUI || ev?.persisted) {
        this._pendingVisEval = false;
        this._rescanMediaNow();
        this.clr('wakeSettle');
        this.timers.wakeSettle = setTimeout(() => {
          if (!document.hidden && !this._siteDisabled) {
            if (!this.activeVideo?.isConnected) this._rescanMediaNow();
            else this.guardianCheck();
          }
        }, C.VIS_GUARDIAN_MS);
      } else if (this.activeVideo) {
        this.clr('wakeSettle');
        this.timers.wakeSettle = setTimeout(() => this.guardianCheck(), C.VIS_GUARDIAN_MS);
      }
    };
    document.addEventListener('visibilitychange', onWake, PAS);
    window.addEventListener('pageshow', onWake, PAS);
    window.addEventListener('focus', () => {
      if (!document.hidden && !this._siteDisabled && this.isDOMReady && (this._pendingVisEval || !this.activeVideo?.isConnected)) onWake();
    }, PAS);
  }

  _rescanMediaNow() {
    if (this._siteDisabled || !this.isDOMReady || !document.body) return;
    if (!this.mutationObserver) {
      this.setupObservers();
      return;
    }
    let found = false;
    const vs = document.querySelectorAll('video');
    if (vs.length) {
      this.ensureVideoObservers();
      for (let i = 0; i < vs.length; i++) {
        const v = vs[i];
        if (this._shouldIgnoreMedia(v)) continue;
        found = true;
        this._enforceCustomVolume(v);
        this.intersectionObserver.observe(v);
        if (this.isVideoInViewport(v)) this.visibleVideos.add(v);
      }
    }
    if (this.settings.audioSupport) {
      const as = document.querySelectorAll('audio');
      for (let i = 0; i < as.length; i++) {
        if (this._shouldIgnoreMedia(as[i])) continue;
        this._enforceCustomVolume(as[i]);
        this._trackedAudios.add(as[i]);
        found = true;
      }
    }
    if (!this.visibleVideos.size) {
      if (this._scanSubtreeShadows(document.body, { left: 400 })) found = true;
      if (this._scanAccessibleIframes(document)) found = true;
    }
    if (found || this.visibleVideos.size || this._trackedAudios.size) {
      if (!this.isUIBuilt && this.visibleVideos.size) this.wakeUpUI();
      this.evaluateActive();
    }
  }

  _purgeDeadOrphans() {
    if (this.isUIBuilt) return;
    try {
      document.querySelectorAll('.mvc-ui-wrap, .mvc-menu, .mvc-backdrop, .mvc-toast, .mvc-fs-layer, #mvc-styles').forEach(n => n.remove());
    } catch {}
  }

  init() {
    if (this.isDOMReady) return;
    this.isDOMReady = true;
    this._purgeDeadOrphans();
    if (this._siteDisabled) { this._earlyVideos.clear(); return; }
    this.setupObservers();
    if (this._earlyVideos.size) {
      let hasVis = false;
      this.ensureVideoObservers();
      for (const v of this._earlyVideos) {
        if (v?.isConnected && !this._shouldIgnoreMedia(v)) {
          this._enforceCustomVolume(v);
          this.intersectionObserver.observe(v);
          if (this.isVideoInViewport(v)) { this.visibleVideos.add(v); hasVis = true; }
        }
      }
      this._earlyVideos.clear();
      if (hasVis) this.wakeUpUI();
      if (!document.hidden) this.evaluateActive();
      else this._pendingVisEval = true;
      setTimeout(() => this.evaluateActive(), 60);
    }
  }

  wakeUpUI() {
    if (this.isUIBuilt) return;
    this.isUIBuilt = true;
    this.injectStyles();
    this.createMainUI();
    this.attachEventListeners();
    this._attachNavHooks();
    this.videoResizeObserver = new ResizeObserver(() => {
      this._detCache = null; this._pinCache = null;
      if (this.settings.transform?.ratio === 'fit' && Math.abs(this.settings.transform?.rotation || 0) % 180 === 90) this.applyVideoTransform();
      this.throttledPositionOnVideo();
    });
  }

  isVideoInViewport(v, rect = null) {
    if (!v?.isConnected || this._shouldIgnoreMedia(v, rect)) return false;
    const r = rect || this._getElementViewportRect(v);
    if (r.width * r.height < C.MIN_VIDEO_AREA) return false;
    if (v.tagName === 'VIDEO' && v.readyState === 0 && v.videoWidth === 0 && v.paused && Math.abs(r.width - 300) <= 2 && Math.abs(r.height - 150) <= 2) return false;
    const { w: vw, h: vh } = this.vp();
    const rot90 = v === this.activeVideo && ((this.settings?.transform?.rotation || 0) % 180) !== 0;
    const ow = rot90 ? v.offsetHeight : v.offsetWidth, oh = rot90 ? v.offsetWidth : v.offsetHeight;
    const baseW = ow > 0 ? Math.min(r.width, ow) : r.width, baseH = oh > 0 ? Math.min(r.height, oh) : r.height;
    return (Math.min(r.bottom, vh) - Math.max(r.top, 0) >= Math.min(baseH, vh) * 0.25) &&
           (Math.min(r.right, vw) - Math.max(r.left, 0) >= Math.min(baseW, vw) * 0.25);
  }

  getValidSlideContainerRect(video = this.activeVideo) {
    const el = this.lastSlideContainer;
    if (!el?.isConnected || !video || !this.composedContains(el, video)) { this.lastSlideContainer = null; return null; }
    const r = el.getBoundingClientRect();
    return (r.width >= 40 && r.height >= 40) ? r : null;
  }

  isVideoSettledInViewport(v, rect = null) {
    if (!v?.isConnected) return false;
    const r = this.getVRect(v, rect);
    if (r.width < 40 || r.height < 40) return false;
    const vp = this.vp(), docH = document.documentElement.clientHeight || window.innerHeight;
    const kb = Boolean(window.visualViewport && Math.max(window.innerHeight, docH) - vp.height > 150);
    const barDelta = kb ? 0 : Math.min(140, Math.max(0, Math.max(window.innerHeight, vp.height, docH) - Math.min(window.innerHeight, vp.height, docH)));
    const barShift = Math.min(barDelta, Math.max(0, window.scrollY));
    const clip = this.getValidSlideContainerRect(v);
    const visBottom = (clip && r.height > clip.height + 15) ? Math.min(r.bottom, clip.bottom) : r.bottom;
    return r.top + barShift >= -15 && r.top <= 85 && visBottom <= Math.max(vp.h, vp.height) + 15;
  }

  startPostSwipeGlideTracker() {
    cancelAnimationFrame(this.timers.glideRaf);
    this.isGliding = true;
    const t0 = performance.now();
    let lastTop = null, lastBot = null, lastActive = null;
    let stableFrames = 0, stableStart = null, lastEval = -100, frames = 0;
    const step = now => {
      frames++;
      const curNow = now || performance.now();
      const elapsed = curNow - t0;
      if (this.mode !== 'idle') { this.isGliding = false; this.needsSlideSettle = false; return; }
      if (this.isPageSwiping) { this.isGliding = false; return; }
      let evalDone = false, changed = false;
      const evalNow = () => {
        if (evalDone) return;
        const prev = this.activeVideo;
        evalDone = true; lastEval = elapsed;
        this.evaluateActive();
        if (this.activeVideo && this.activeVideo !== prev) changed = true;
      };
      const finishPos = er => {
        this._inGlideEnd = true;
        try { this.positionOnVideo(er); } finally { this._inGlideEnd = false; }
      };
      if (frames === 1 || elapsed - lastEval >= 45 || !this.activeVideo) evalNow();
      if (!this.activeVideo?.isConnected) {
        stableFrames = 0; stableStart = null; lastTop = null; lastBot = null;
        if (elapsed < 550) { this.timers.glideRaf = requestAnimationFrame(step); return; }
        evalNow(); this.isGliding = false;
        if (this.activeVideo?.isConnected) {
          if (this.isVideoSettledInViewport(this.activeVideo)) this.needsSlideSettle = false;
          if (!changed) finishPos();
        } else {
          this.needsSlideSettle = false;
          if (!this.timers.idleCleanup) this.scheduleIdleCleanup({ reelsDelay: 500 });
        }
        return;
      }
      const fv = this.activeVideo, vr = this._getElementViewportRect(fv);
      if (vr.width < 40 || vr.height < 40) {
        stableFrames = 0; stableStart = null; lastTop = null; lastBot = null;
        if (elapsed < 650) { this.timers.glideRaf = requestAnimationFrame(step); return; }
        evalNow(); this.isGliding = false;
        if (this.activeVideo?.isConnected) {
          const er = this.activeVideo === fv ? vr : null;
          if (this.isVideoSettledInViewport(this.activeVideo, er)) this.needsSlideSettle = false;
          if (!changed) finishPos(er);
        } else this.needsSlideSettle = false;
        return;
      }
      if (this.activeVideo === lastActive && lastTop !== null && Math.abs(vr.top - lastTop) < 0.5 && Math.abs(vr.bottom - lastBot) < 0.5) {
        stableFrames++;
        if (stableStart === null) stableStart = curNow;
      } else { stableFrames = 0; stableStart = null; }
      lastTop = vr.top; lastBot = vr.bottom; lastActive = this.activeVideo;
      const settled = stableFrames >= 6 && stableStart !== null && (curNow - stableStart >= 95) && this.isVideoSettledInViewport(this.activeVideo, vr);
      if (!settled && elapsed < 650) {
        if (!changed && !this.canSkipInnerScrollerPositioning()) this.positionOnVideo(vr);
        this.timers.glideRaf = requestAnimationFrame(step);
      } else {
        evalNow(); this.isGliding = false;
        const er = this.activeVideo === fv ? vr : null;
        if (this.activeVideo && this.isVideoSettledInViewport(this.activeVideo, er)) this.needsSlideSettle = false;
        if (!changed) finishPos(er);
      }
    };
    this.timers.glideRaf = requestAnimationFrame(step);
  }

  getOverlayRoot() {
    const fs = this.fsEl(), m = this._getFsMount(fs);
    if (!this._getSR(fs)) this._cleanupFsLayer();
    if (m) return m;
    const dlg = this.activeVideo && this.findMatchingComposedAncestor(this.activeVideo, this._topLayerSelector());
    if (dlg && this.ensureContainerStyles(dlg)) return dlg;
    return document.body;
  }

  syncOverlayRoot() {
    const root = this.getOverlayRoot();
    if (!root) return;
    const prevP = this.ui.backdrop?.parentElement;
    if (prevP && prevP !== root && ((prevP.tagName === 'DIALOG' && !prevP.open) || (prevP.hasAttribute?.('popover') && this._topLayerSelector().includes('popover') && !prevP.matches?.(':popover-open'))) && this.anyMenuOpen()) this.hideAllMenus();
    if (root !== document.body) this.ensureContainerStyles(root);
    [this.ui.backdrop, this.ui.toast, this.ui.speedMenu, this.ui.skipMenu, this.ui.settingsMenu].forEach(el => {
      if (el && el.parentElement !== root) root.appendChild(el);
    });
  }

  _isYouTubeHost() {
    return this._hostMatches('youtube.com') || this._hostMatches('youtube-nocookie.com');
  }

  _resolveGestureMedia(e) {
    const controlled = new Set();
    if (this.activeVideo?.isConnected) controlled.add(this.activeVideo);
    this.visibleVideos.forEach(v => { if (v?.isConnected) controlled.add(v); });
    if (this.settings?.audioSupport) this._trackedAudios.forEach(a => { if (a?.isConnected) controlled.add(a); });
    if (controlled.size === 0) return null;
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [e.target];
    const direct = new Set(path.filter(n => controlled.has(n)));
    if (direct.size === 1) return direct.values().next().value;
    if (direct.size > 1 || controlled.size === 1) return null;
    if (this._isYouTubeHost()) {
      const tgt = path[0];
      const player = tgt?.closest?.('#movie_player, ytd-player, #player');
      const vid = player?.querySelector?.('video');
      if (vid && controlled.has(vid)) return vid;
    }
    return null;
  }

  _getSharedAuthoritySpeed() {
    if (this._hasSessionSpeed && Number.isFinite(this._sessionRate)) return this.clamp(this._sessionRate, 0.1, 16);
    if (Number.isFinite(this._siteRule?.speed)) return this.clamp(this._siteRule.speed, 0.1, 16);
    if (this.settings?.rememberSpeed !== false && this._hasSavedRate) {
      const r = parseFloat(this.settings.last_rate);
      if (Number.isFinite(r)) return this.clamp(r, 0.1, 16);
    }
    if (Number.isFinite(this.settings?.defaultSpeed) && Math.abs(this.settings.defaultSpeed - 1.0) > 0.01) {
      return this.clamp(this.settings.defaultSpeed, 0.1, 16);
    }
    return null;
  }

  _adoptExternalSpeed(rate) {
    const safe = this.clamp(Number.isFinite(rate) ? rate : 1.0, 0.1, 16);
    this._hasSessionSpeed = true;
    this._sessionRate = safe;
    if (Math.abs(safe - 1.0) > 0.04) this.lastCustomRateBeforeReset = safe;
    if (this.settings.rememberSpeed !== false) {
      this._hasSavedRate = true;
      this.saveSetting('last_rate', safe);
    } else {
      this.settings.last_rate = safe;
    }
  }

  _writeRateRaw(v, rate, { suppressEchoPropagation = false } = {}) {
    if (!v) return;
    const safe = this.clamp(Number.isFinite(rate) ? rate : 1.0, 0.1, 16);
    if (Math.abs(v.playbackRate - safe) >= 0.002) {
      this._arb.noteWrite(v, safe, { suppressPropagation: suppressEchoPropagation });
      v.playbackRate = safe;
    }
  }

  _handleCaptureRateChange(event) {
    const v = event.composedPath ? event.composedPath()[0] : event.target;
    if (!v || (v.tagName !== 'VIDEO' && v.tagName !== 'AUDIO')) return;
    if (event.currentTarget && v.getRootNode && event.currentTarget !== v.getRootNode()) return;

    const echo = this._arb.consumeEcho(v, v.playbackRate);
    if (echo) {
      if (echo.suppressPropagation) event.stopImmediatePropagation();
      else if (!this._siteDisabled && (v === this.activeVideo || !this.activeVideo?.isConnected)) {
        this._arb.observePropagatedEcho(v, event, echo);
      }
      if (v === this.activeVideo) { this.updateSpeedDisplay(); this.updateStatusLED(); }
      return;
    }

    if (this._siteDisabled || this._shouldIgnoreMedia(v)) {
      this._arb.clearEchoTransaction(v);
      return;
    }
    const controlled = v === this.activeVideo || (!this.activeVideo?.isConnected && (this.visibleVideos.has(v) || (this.settings?.audioSupport && this._trackedAudios.has(v))));
    if (!controlled) {
      this._arb.clearEchoTransaction(v);
      return;
    }

    const reactiveRewrite = this._arb.consumeEchoReaction(v, event);
    if (reactiveRewrite === null) {
      event.stopImmediatePropagation();
      return;
    }

    if (this.isTempSpeedBoost) {
      if (v === this.activeVideo) { this.updateSpeedDisplay(); this.updateStatusLED(); }
      return;
    }
    if (event.detail && event.detail.origin === 'videoSpeed') return;
    if (v.readyState < 1) return;
    if (!Number.isFinite(v.playbackRate) || v.playbackRate <= 0.07) return;

    const verdict = reactiveRewrite
      ? IntentClassifier.VERDICTS.AUTONOMOUS
      : this._arb.classifier.classify({
          media: v,
          rate: v.playbackRate,
          timeStamp: event.timeStamp,
          readyState: v.readyState,
          detail: event.detail
        });
    this._arb.onExternalRate(v, event, verdict, { suppressRetryEcho: reactiveRewrite });
    if (v === this.activeVideo) {
      this._nativeTempHold = this._arb.isTemporaryOverride(v);
      this.updateSpeedDisplay();
      this.updateStatusLED();
      this.showUI();
    }
  }

  _endNativeTempHold() {
    const released = this._arb.classifier.clearTemporaryHolds();
    released.forEach(m => this._arb.noteTemporaryOverrideEnd(m));
    if (this.activeVideo && this._arb.isTemporaryOverride(this.activeVideo)) {
      this._arb.noteTemporaryOverrideEnd(this.activeVideo);
    }
  }

  _stepSpeed(cur, delta) {
    const base = Number.isFinite(cur) ? cur : 1.0;
    let next = Math.round((base + delta) * 100) / 100;
    if ((base > 1.001 && next < 0.999) || (base < 0.999 && next > 1.001)) next = 1.0;
    return this.clamp(next, 0.1, 16);
  }

  _applyInitialSpeedIfNeeded(v, earlyType = null) {
    if (!v || earlyType === 'loadstart' || this.isTempSpeedBoost || this._arb.isTemporaryOverride(v)) return;
    const srcKey = v.currentSrc || v.src || '__nosrc__';
    if ((earlyType === null || earlyType === 'loadedmetadata') && this._initObservedSrc.get(v) !== srcKey) {
      this._initObservedSrc.set(v, srcKey);
      this._arb.classifier.observeMediaInit(v, performance.now());
    }
    if (this.settings.selfCorrect) {
      const target = this._arb.lifecycleTarget(v);
      if (target === null) return;
      if (Math.abs(v.playbackRate - target) > 0.01) this._writeRateRaw(v, target);
      if (v === this.activeVideo) { this.updateSpeedDisplay(); this.updateStatusLED(); }
      return;
    }
    if (earlyType === 'seeked') return;
    if (this._initRateApplied.get(v) === srcKey) return;
    const target = this._getSharedAuthoritySpeed();
    if (target === null) return;
    this._initRateApplied.set(v, srcKey);
    if (Math.abs(v.playbackRate - target) > 0.01) this._writeRateRaw(v, target);
    if (v === this.activeVideo) { this.updateSpeedDisplay(); this.updateStatusLED(); }
  }

  getEffectiveDefaultSpeed() {
    const sr = this._siteRule?.speed;
    const d = Number.isFinite(sr) ? sr : (this.settings.defaultSpeed || 1.0);
    return this.clamp(Number.isFinite(d) ? d : 1.0, 0.1, 16);
  }

  getDesiredSpeed() {
    if (this._hasSessionSpeed && Number.isFinite(this._sessionRate)) return this.clamp(this._sessionRate, 0.1, 16);
    if (Number.isFinite(this._siteRule?.speed)) return this.clamp(this._siteRule.speed, 0.1, 16);
    if (this.settings.rememberSpeed === false) return this.getEffectiveDefaultSpeed();
    const r = parseFloat(this.settings.last_rate) || this.settings.defaultSpeed || 1.0;
    return this.clamp(Number.isFinite(r) ? r : 1.0, 0.1, 16);
  }

  setVideoRate(v, rate, save = true, trackCustom = true, immediateSave = true) {
    if (!v) return;
    const safe = this.clamp(Number.isFinite(rate) ? rate : 1.0, 0.1, 16);
    if (trackCustom && Math.abs(safe - 1.0) > 0.04) this.lastCustomRateBeforeReset = safe;
    if (save) {
      this._hasSessionSpeed = true;
      this._sessionRate = safe;
      this._initRateApplied.set(v, v.currentSrc || v.src || '__nosrc__');
      this._arb.noteUserSet(v, safe, { startsAuthorityEpoch: true, persist: false });
      if (this.settings.rememberSpeed !== false) {
        this._hasSavedRate = true;
        this.saveSetting('last_rate', safe, immediateSave);
      } else {
        this.settings.last_rate = safe;
      }
    }
    this._writeRateRaw(v, safe);
    if (v === this.activeVideo) {
      this._nativeTempHold = this._arb.isTemporaryOverride(v);
      this.updateStatusLED();
    }
  }

  toggleCrossSpeed(target, crossTarget = null, immediateSave = true) {
    if (!this.activeVideo) return 1.0;
    const cur = this.activeVideo.playbackRate;
    let next = target;
    if (Math.abs(cur - target) < 0.04) {
      if (this._speedBeforeReset !== null && Math.abs(this._speedBeforeReset - target) >= 0.04) {
        next = this._speedBeforeReset;
        this._speedBeforeReset = null;
      } else if (crossTarget && Math.abs(crossTarget - target) >= 0.04) {
        this._speedBeforeReset = cur;
        next = crossTarget;
      } else {
        next = Math.abs(target - 1.0) < 0.04 ? (this.lastCustomRateBeforeReset || this.settings.preferredSpeed || 1.8) : 1.0;
      }
    } else {
      this._speedBeforeReset = cur;
      next = target;
    }
    next = this.clamp(Math.round(next * 100) / 100, 0.1, 16);
    this.setVideoRate(this.activeVideo, next, true, true, immediateSave);
    this.updateSpeedDisplay();
    this.highlightActiveSpeedInMenu();
    return next;
  }

  seekToTime(v, targetSec) {
    if (!v) return;
    const t = this.clamp(Number.isFinite(targetSec) ? targetSec : 0, 0, Number.isFinite(v.duration) ? v.duration : Infinity);
    const now = performance.now();
    this._arb.classifier.observeSeek(v, now);
    this._arb.onUserSeek(v, now);
    if (this._hostMatches('netflix.com')) {
      try {
        const nf = window.netflix || window.wrappedJSObject?.netflix;
        const vp = nf?.appContext?.state?.playerApp?.getAPI?.()?.videoPlayer;
        const sid = vp?.getAllPlayerSessionIds?.()?.[0];
        if (sid !== undefined) {
          const player = vp.getVideoPlayerBySessionId(sid);
          if (player?.seek) { player.seek(Math.max(0, Math.round(t * 1000))); return; }
        }
      } catch {}
    }
    v.currentTime = t;
  }

  resetMarkerState() {
    this.marker = { time: null, returnTo: null, jumpedAt: 0 };
    this._syncMarkerUI?.();
    this.updateStatusLED();
  }

  setTimeMarker() {
    if (!this.activeVideo) return;
    this.marker = { time: this.activeVideo.currentTime, returnTo: null, jumpedAt: 0 };
    this._syncMarkerUI?.();
    this.updateStatusLED();
    this.vibrate(8);
    this.showToast(`🔖 Marked at ${this.formatTime(this.marker.time)}`);
  }

  jumpToMarker() {
    const v = this.activeVideo;
    if (!v) return;
    if (typeof this.marker.time !== 'number' || !Number.isFinite(this.marker.time)) {
      return this.showToast('🔖 Set a marker first (;)');
    }
    const cur = v.currentTime;
    const atMark = Math.abs(cur - this.marker.time) < 0.5 || (this.marker.jumpedAt > 0 && Date.now() - this.marker.jumpedAt < 1800 && Math.abs(cur - this.marker.time) < 2.5);
    if (this.marker.returnTo !== null && atMark) {
      const back = this.marker.returnTo;
      this.marker.returnTo = null;
      this.marker.jumpedAt = 0;
      this.seekToTime(v, back);
      this._syncMarkerUI?.();
      this.vibrate(8);
      this.showToast(`↩️ Returned to ${this.formatTime(back)}`);
    } else {
      this.marker.returnTo = cur;
      this.marker.jumpedAt = Date.now();
      this.seekToTime(v, this.marker.time);
      this._syncMarkerUI?.();
      this.vibrate(8);
      this.showToast(`🔖 Jumped to ${this.formatTime(this.marker.time)}`);
    }
  }

  _isPillHidden() {
    return Boolean(this._siteDisabled || this._visOverride === 'hide' || (this._visOverride === 'auto' && this.settings?.startHidden));
  }

  _syncPillVisibility() {
    this.clr('pillFlash');
    const hidden = this._isPillHidden();
    this._hiddenByUser = hidden;
    if (!this.ui.wrap) return;
    if (hidden) {
      if (this.anyMenuOpen()) this.hideAllMenus();
      this.ui.wrap.style.display = 'none';
    } else if (this.activeVideo?.isConnected) {
      if (!this.ui.wrap.isConnected) this.syncVideoContainer(this.activeVideo, true);
      this.ui.wrap.style.display = 'block';
      this.positionOnVideo();
      this.showUI(true);
    }
  }

  togglePillVisibility() {
    if (!this.isUIBuilt && document.body) this.wakeUpUI();
    if (!this.ui.wrap) return;
    const isVis = this.ui.wrap.style.display !== 'none' && this.ui.wrap.isConnected;
    this._visOverride = isVis ? 'hide' : 'show';
    this._syncPillVisibility();
    if (!isVis && (!this.activeVideo || !this.activeVideo.isConnected)) this.evaluateActive();
    this.showToast(isVis ? '🙈 Controller Hidden (H / V)' : '👀 Controller Shown');
  }

  flashPillBriefly(ms = 1500) {
    if (!this.settings.startHidden || this._visOverride !== 'auto' || this._siteDisabled || !this.activeVideo?.isConnected || !this.ui.wrap) return;
    this.clr('pillFlash');
    this._hiddenByUser = false;
    this.ui.wrap.style.display = 'block';
    this.positionOnVideo();
    this._uiOpacity = '1';
    this.ui.wrap.style.opacity = '1';
    this.timers.pillFlash = setTimeout(() => {
      this.timers.pillFlash = null;
      if (this._visOverride === 'auto' && this.settings.startHidden && !this.anyMenuOpen() && this.mode === 'idle') {
        this._hiddenByUser = true;
        if (this.ui.wrap) this.ui.wrap.style.display = 'none';
      }
    }, ms);
  }

  loadSettings() {
    const store = this._getStore();
    const read = (k, d, legacy = null) => {
      if (!store) return d;
      try {
        let v = store.getItem(k);
        if (v === null && legacy) v = store.getItem(legacy);
        return v === null ? d : JSON.parse(v);
      } catch { return d; }
    };
    const num = (v, lo, hi, d) => {
      const n = (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) ? Number(v) : NaN;
      return Number.isFinite(n) ? this.clamp(n, lo, hi) : d;
    };
    const bool = (v, d) => typeof v === 'boolean' ? v : d;
    const rawAuto = read('mvc_autoplayMode', 'off');
    let hasCustomVol = false, volume = 100;
    if (store) {
      try {
        const rawV = store.getItem('mvc_volume');
        if (rawV !== null) {
          const n = num(JSON.parse(rawV), -1, 300, NaN);
          if (!Number.isFinite(n) || n <= 0) store.removeItem('mvc_volume');
          else { hasCustomVol = true; volume = this.clamp(n, 1, 100); }
        }
      } catch {}
    }
    const rawT = read('mvc_transform', null);
    const t = (rawT && typeof rawT === 'object' && !Array.isArray(rawT)) ? rawT : {};
    const rRot = (typeof t.rotation === 'number' || (typeof t.rotation === 'string' && t.rotation.trim() !== '')) ? Number(t.rotation) : NaN;
    const transform = {
      ratio: ['fit', 'fill', 'stretch'].includes(t.ratio) ? t.ratio : 'fit',
      zoom: num(t.zoom, 0.5, 3, 1),
      rotation: Number.isFinite(rRot) ? (((Math.round(rRot / 90) * 90) % 360) + 360) % 360 : 0,
      flipX: bool(t.flipX, false)
    };
    const rawF = read('mvc_filters', null);
    const filters = {};
    if (rawF && typeof rawF === 'object' && !Array.isArray(rawF)) {
      for (const k of Object.keys(C.FILTERS)) {
        if (Object.hasOwn(rawF, k)) {
          const [lo, hi, def] = C.FILTERS[k];
          const n = num(rawF[k], lo, hi, NaN);
          if (Number.isFinite(n) && Math.abs(n - def) >= 0.01) filters[k] = n;
        }
      }
    }
    let hasSavedRate = false;
    if (store) { try { hasSavedRate = store.getItem('mvc_last_rate') !== null; } catch {} }
    this._hasSavedRate = hasSavedRate;
    const defaultSpeed = num(read('mvc_defaultSpeed', 1.0, 'mvc_default_speed'), 0.1, 16, 1.0);
    this.settings = {
      skipSeconds: Math.round(num(read('mvc_skipSeconds', 10, 'mvc_skip_seconds'), 1, 600, 10)),
      selfCorrect: bool(read('mvc_selfCorrect', true, 'mvc_self_correct'), true),
      rememberSpeed: bool(read('mvc_rememberSpeed', true), true),
      audioSupport: bool(read('mvc_audioSupport', true), true),
      startHidden: bool(read('mvc_startHidden', false), false),
      keepInScreen: bool(read('mvc_keepInScreen', C.KEEP_IN_SCREEN), C.KEEP_IN_SCREEN),
      keyboardShortcuts: bool(read('mvc_keyboardShortcuts', true), true),
      autoplayMode: ['off', 'next', 'loop'].includes(rawAuto) ? rawAuto : 'off',
      defaultSpeed,
      preferredSpeed: num(read('mvc_preferredSpeed', 1.8), 0.1, 16, 1.8),
      last_rate: num(read('mvc_last_rate', defaultSpeed), 0.1, 16, defaultSpeed),
      speedMenuCompact: bool(read('mvc_speedMenuCompact', false), false),
      hasCustomVol, volume, transform, filters
    };
    this.lastVolume = volume > 0 ? volume : 100;
    this._hiddenByUser = this._isPillHidden();
    if (Math.abs(this.settings.last_rate - 1.0) > 0.04) this.lastCustomRateBeforeReset = this.settings.last_rate;
    else this.lastCustomRateBeforeReset = this.settings.preferredSpeed || 1.8;
  }

  saveSetting(key, val, immediate = false) {
    this.settings[key] = val;
    this.clr(`save_${key}`);
    const store = this._getStore();
    if (!store) return;
    const write = () => {
      this.timers[`save_${key}`] = null;
      this._pendingSaves.delete(key);
      try { store.setItem(`mvc_${key}`, JSON.stringify(val)); } catch {}
    };
    if (immediate) write();
    else {
      this._pendingSaves.set(key, write);
      this.timers[`save_${key}`] = setTimeout(write, C.STORE_DEBOUNCE);
    }
  }

  _flushPendingSaves() {
    if (!this._pendingSaves?.size) return;
    const fns = [...this._pendingSaves.values()];
    this._pendingSaves.clear();
    for (const k of Object.keys(this.timers)) {
      if (k.startsWith('save_')) this.clr(k);
    }
    for (let i = 0; i < fns.length; i++) fns[i]();
  }

  createEl(tag, cls, props = {}) {
    const el = document.createElement(tag);
    if (tag === 'button' && !props.type) el.type = 'button';
    if (cls) el.className = cls;
    const { style, ...rest } = props;
    Object.assign(el, rest);
    if (style) Object.assign(el.style, style);
    return el;
  }

  shieldMenuEvents(menuEl) {
    const mark = () => { menuEl._mvcPointerDownSeen = true; };
    menuEl.addEventListener('pointerdown', mark, CAP);
    menuEl.addEventListener('click', e => {
      if (!menuEl._mvcPointerDownSeen && e.detail !== 0 && performance.now() - (menuEl._mvcOpenedAt || 0) < 450) {
        e.preventDefault(); e.stopImmediatePropagation();
      }
    }, { capture: true });
    menuEl.addEventListener('contextmenu', e => {
      const t = e.target?.tagName;
      if (t !== 'INPUT' && t !== 'SELECT' && t !== 'TEXTAREA') { e.preventDefault(); e.stopPropagation(); }
    });
    this.stopEv(menuEl, ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click']);
  }

  getIcon(name, size = 18) {
    let tpl = this._iconCache.get(name);
    if (!tpl) {
      const NS = 'http://www.w3.org/2000/svg';
      const def = ICONS[name];
      tpl = document.createElementNS(NS, 'svg');
      tpl.setAttribute('viewBox', '0 0 24 24');
      tpl.setAttribute('aria-hidden', 'true');
      if (name === 'play') tpl.classList.add('mvc-ico-play');
      if (def && typeof def === 'object' && def.stroke) {
        tpl.setAttribute('fill', 'none');
        tpl.setAttribute('stroke', 'currentColor');
        tpl.setAttribute('stroke-width', '2.1');
        tpl.setAttribute('stroke-linecap', 'round');
        tpl.setAttribute('stroke-linejoin', 'round');
        if (def.circle) {
          const c = document.createElementNS(NS, 'circle');
          c.setAttribute('cx', String(def.circle[0]));
          c.setAttribute('cy', String(def.circle[1]));
          c.setAttribute('r', String(def.circle[2]));
          tpl.appendChild(c);
        }
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', def.d || '');
        tpl.appendChild(p);
      } else {
        tpl.setAttribute('fill', 'currentColor');
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', typeof def === 'string' ? def : '');
        tpl.appendChild(p);
      }
      this._iconCache.set(name, tpl);
    }
    const svg = tpl.cloneNode(true);
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.style.width = svg.style.height = `${size}px`;
    return svg;
  }

  createMainUI() {
    const el = (t, c, p) => this.createEl(t, c, p); const u = this.ui;
    u.wrap = el('div', 'mvc-ui-wrap');
    u.panel = el('div', 'mvc-panel');
    u.backdrop = el('div', 'mvc-backdrop');
    u.toast = el('div', 'mvc-toast');
    u.toast.setAttribute('role', 'status');
    u.toast.setAttribute('aria-live', 'polite');
    this.getOverlayRoot().append(u.backdrop, u.toast);
    u.panel.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); });
    u.backdrop.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); });
    const mkBtn = (content, title, cls) => {
      const b = el('button', `mvc-btn ${cls}`, { tabIndex: -1, title });
      if (title) b.setAttribute('aria-label', title);
      if (content instanceof Element) b.appendChild(content);
      else b.textContent = content;
      this.stopEv(b);
      b.addEventListener('pointerdown', () => this.showUI(true));
      b.addEventListener('focus', () => b.blur());
      return b;
    };
    u.rewindBtn = mkBtn(this.getIcon('rewind', 17), `Rewind ${this.settings.skipSeconds}s (Z / ←)`, 'mvc-btn-rewind');
    u.playPauseBtn = mkBtn(this.getIcon('play', 17), 'Tap: Play/Pause (Space) | Hold: Reset Pos', 'mvc-btn-playpause');
    u.speedBtn = mkBtn('', 'Tap: Speed Menu | Wheel: ±0.05× | Hold: 1.0× ↔ Fast (R / G)', 'mvc-btn-speed');
    this._speedBtnTxt = document.createTextNode('1.00×');
    u.speedBtn.appendChild(this._speedBtnTxt);
    u.forwardBtn = mkBtn(this.getIcon('forward', 17), `Forward ${this.settings.skipSeconds}s (X / →)`, 'mvc-btn-forward');
    u.settingsBtn = mkBtn(this.getIcon('settings', 16), 'Tap: Settings (Shift+O) | Hold: 2× Boost', 'mvc-btn-settings');
    u.statusLed = el('span', 'mvc-status-led');
    u.settingsBtn.appendChild(u.statusLed);
    u.panel.append(u.rewindBtn, u.playPauseBtn, u.speedBtn, u.forwardBtn, u.settingsBtn);
    u.wrap.append(u.panel);
    u.wrap.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') this.showUI(true); }, PAS);
  }

  updateStatusLED() {
    const t = this.settings.transform;
    const fx = this.boosterEnabled || this.voiceClarity || this.audioProfile !== 'off' || this.monoAudio || this.abLoop.active ||
      t.ratio !== 'fit' || t.zoom !== 1 || t.rotation !== 0 || t.flipX ||
      Object.keys(this.settings.filters).length > 0;
    if (this.ui.statusLed) this.ui.statusLed.classList.toggle('mvc-led-on', fx || this.sleepEndAt > 0 || this.sleepEndOfVideo);
    if (this.ui.resetAllBtn) {
      const spdDiff = Boolean(this.activeVideo && Math.abs(this.activeVideo.playbackRate - 1.0) > 0.02);
      const volDiff = Boolean((this.settings.hasCustomVol && this.settings.volume !== 100) || (this._userMuted && this.activeVideo?.muted));
      const abSet = this.abLoop.a !== null || this.abLoop.b !== null || this.marker.time !== null;
      this.ui.resetAllBtn.classList.toggle('mvc-icon-lit', fx || spdDiff || volDiff || abSet);
    }
  }

  _getTrackedMedia(includeDom = false) {
    const all = typeof Set.prototype.union === 'function'
      ? this.visibleVideos.union(this._trackedAudios)
      : new Set([...this.visibleVideos, ...this._trackedAudios]);
    if (this.activeVideo) all.add(this.activeVideo);
    if (includeDom) {
      try { document.querySelectorAll('video, audio').forEach(m => all.add(m)); } catch {}
    }
    return all;
  }

  resetAll() {
    const v = this.activeVideo;
    this._speedBeforeReset = null;
    if (this.sleepEndAt > 0 || this.sleepEndOfVideo || this._sleepFading) this._cancelSleepTimer(true);
    if (v) { this.setVideoRate(v, 1.0, true, false); this.updateSpeedDisplay(); this.highlightActiveSpeedInMenu(); }
    else {
      this._hasSessionSpeed = false; this._sessionRate = 1.0;
      this._arb.resetEpoch();
      if (this.settings.rememberSpeed !== false) { this._hasSavedRate = true; this.saveSetting('last_rate', 1.0, true); }
      else this.settings.last_rate = 1.0;
    }
    this.settings.transform = { ratio: 'fit', zoom: 1, rotation: 0, flipX: false };
    this.saveSetting('transform', this.settings.transform, true);
    this.applyVideoTransform();
    this.settings.filters = {};
    this.saveSetting('filters', {}, true);
    this.applyVideoFilters();
    this.boosterEnabled = false;
    this.voiceClarity = false;
    this.audioProfile = 'off';
    this.monoAudio = false;
    for (const m of this._getTrackedMedia(true)) {
      const nd = this.audioNodes.get(m);
      if (nd?.gainNode) this._setGainValue(nd, 1);
      if (nd?.hp && nd?.vocal && this.sharedAudioCtx) {
        const now = this.sharedAudioCtx.currentTime;
        this._rampParam(nd.hp.frequency, 10, now, 0.02);
        if (nd.bass) this._rampParam(nd.bass.gain, 0, now, 0.02);
        this._rampParam(nd.vocal.gain, 0, now, 0.02);
      }
      if (nd) this._syncAudioRouting(m);
      this._removeVolumeGuard(m);
    }
    if (v) {
      this.markInternalChange();
      v.muted = false;
      this._setNativeVolume(v, 1);
    }
    this.settings.volume = 100;
    this.settings.hasCustomVol = false;
    this._userMuted = false;
    this.lastVolume = 100;
    this.clr('save_volume');
    try { this._getStore()?.removeItem('mvc_volume'); } catch {}
    this.resetABLoopState();
    this.resetMarkerState();
    this.syncSettingsUI();
    this.updateStatusLED();
    if (v) this.positionOnVideo();
    this.vibrate([10, 20, 10]);
    this.showToast('↺ Reset All: 1.00x · 100% · Normal');
  }

  setManualPositionState(isManual) {
    this.isManuallyPositioned = isManual;
    if (!isManual) this.manualOffset = null;
    this.ui.resetPosBtn?.classList.toggle('mvc-icon-lit', isManual);
  }

  resetToDefaultCorner() {
    this.setManualPositionState(false);
    this.lastPositionedVideo = null;
    this.hideAllMenus();
    this.positionOnVideo();
    this.vibrate([10, 30, 10]);
    this.showToast('📍 Reset to default corner');
  }

  _stopABRaf() {
    if (this.timers.abRaf) { cancelAnimationFrame(this.timers.abRaf); this.timers.abRaf = null; }
    this.clr('abAudio');
    this._abAudioAc?.abort(); this._abAudioAc = null;
    if (this._abVfcId != null && this._abVfcVideo?.cancelVideoFrameCallback) {
      try { this._abVfcVideo.cancelVideoFrameCallback(this._abVfcId); } catch {}
    }
    this._abVfcId = null;
    this._abVfcVideo = null;
  }

  _syncABRaf() {
    this._stopABRaf();
    const v = this.activeVideo;
    if (!this.abLoop.active || !v || document.hidden) return;
    const checkLoop = curT => {
      if (!v.paused && !v.seeking && this.abLoop.a != null && this.abLoop.b != null) {
        if (curT >= this.abLoop.b || curT < this.abLoop.a - 0.15) this.seekToTime(v, this.abLoop.a);
      }
    };
    if (v.tagName === 'VIDEO' && typeof v.requestVideoFrameCallback === 'function') {
      const onFrame = (_now, meta) => {
        this._abVfcId = null;
        if (!this.abLoop.active || v !== this.activeVideo || !v.isConnected || document.hidden) { this._abVfcVideo = null; return; }
        checkLoop(Number.isFinite(meta?.mediaTime) ? meta.mediaTime : v.currentTime);
        this._abVfcVideo = v;
        this._abVfcId = v.requestVideoFrameCallback(onFrame);
      };
      this._abVfcVideo = v;
      this._abVfcId = v.requestVideoFrameCallback(onFrame);
      return;
    }
    if (v.tagName === 'AUDIO') {
      const ac = new AbortController();
      this._abAudioAc = ac;
      const scheduleAudio = () => {
        this.clr('abAudio');
        if (!this.abLoop.active || v !== this.activeVideo || !v.isConnected || document.hidden || v.paused || v.seeking) return;
        checkLoop(v.currentTime);
        if (this.abLoop.b == null) return;
        const rate = v.playbackRate || 1;
        const rem = (this.abLoop.b - v.currentTime) / rate;
        if (rem > 0 && rem <= 0.65) {
          this.timers.abAudio = setTimeout(() => {
            this.timers.abAudio = null;
            if (this.abLoop.active && v === this.activeVideo && v.isConnected && !document.hidden) checkLoop(v.currentTime);
          }, Math.max(10, Math.round(rem * 1000)));
        }
      };
      const sig = { passive: true, signal: ac.signal };
      v.addEventListener('timeupdate', scheduleAudio, sig);
      v.addEventListener('play', scheduleAudio, sig);
      v.addEventListener('ratechange', scheduleAudio, sig);
      v.addEventListener('seeked', scheduleAudio, sig);
      v.addEventListener('pause', () => this.clr('abAudio'), sig);
      scheduleAudio();
      return;
    }
    const tick = () => {
      if (!this.abLoop.active || v !== this.activeVideo || !v.isConnected || document.hidden) { this.timers.abRaf = null; return; }
      checkLoop(v.currentTime);
      this.timers.abRaf = requestAnimationFrame(tick);
    };
    this.timers.abRaf = requestAnimationFrame(tick);
  }

  resetABLoopState() {
    this._stopABRaf();
    this.abLoop = { a: null, b: null, active: false };
    if (this.ui.abSetA) this.ui.abSetA.textContent = 'Set A';
    if (this.ui.abSetB) this.ui.abSetB.textContent = 'Set B';
    if (this.ui.abToggle) { this.ui.abToggle.textContent = 'Loop: Off'; this.ui.abToggle.classList.remove('mvc-btn-mint'); }
    this.toggleTimeUpdateListener();
    this.updateStatusLED();
  }

  setSleepTimer(mins, forceSet = false) {
    if (mins === 'end') {
      const wasEnd = this.sleepEndOfVideo;
      this._cancelSleepTimer(true);
      this.sleepEndOfVideo = forceSet ? true : !wasEnd;
      this._sleepEndMaxT = this.sleepEndOfVideo ? (this.activeVideo?.currentTime || 0) : 0;
      this.toggleTimeUpdateListener();
      this._syncSleepUI?.(); this.updateStatusLED(); this.refreshTelemetry();
      this.showToast(this.sleepEndOfVideo ? '⏰ Sleep Timer: End of Video' : '⏰ Sleep Timer: OFF');
      return;
    }
    const m = Math.round(Number(mins));
    this._cancelSleepTimer(false);
    this.sleepEndOfVideo = false;
    this._sleepEndMaxT = 0;
    if (!m || m < 1 || (!forceSet && m === this.sleepMins)) {
      this.sleepMins = 0;
      this.toggleTimeUpdateListener();
      this._syncSleepUI?.(); this.updateStatusLED(); this.refreshTelemetry();
      this.showToast('⏰ Sleep Timer: OFF');
      return;
    }
    this.sleepMins = this.clamp(m, 1, 600);
    const totalMs = this.sleepMins * 60000;
    this.sleepEndAt = Date.now() + totalMs;
    this.timers.sleep = setTimeout(() => this._startSleepFade(), Math.max(0, totalMs - 5000));
    this.toggleTimeUpdateListener();
    this._syncSleepUI?.(); this.updateStatusLED(); this.refreshTelemetry();
    this.showToast(`⏰ Sleep Timer: ${this.sleepMins}m (5s fade)`);
  }

  _finishSleepEndOfVideo(v = this.activeVideo) {
    if (!this.sleepEndOfVideo) return;
    this.sleepEndOfVideo = false;
    this._sleepEndMaxT = 0;
    try { v?.pause?.(); } catch {}
    this.toggleTimeUpdateListener();
    this._syncSleepUI?.(); this.updateStatusLED(); this.refreshTelemetry();
    this.updateSpeedDisplay(); this.updatePlayPauseIcon();
    this.showToast('⏰ Sleep Timer: Paused at video end', 2600);
  }

  _setGainValue(nd, val, smooth = true) {
    if (!nd?.gainNode) return;
    const g = nd.gainNode.gain, ctx = this.sharedAudioCtx;
    if (ctx) {
      this._rampParam(g, val, ctx.currentTime, smooth ? 0.015 : 0);
      return;
    }
    g.value = val;
  }

  _restoreSleepVol() {
    if (!this._sleepRestores?.length) return;
    const list = this._sleepRestores;
    this._sleepRestores = [];
    for (let i = 0; i < list.length; i++) {
      const { v, vol, gain } = list[i];
      if (v?.isConnected) {
        this.markInternalChange();
        this._setNativeVolume(v, vol);
        const nd = this.audioNodes.get(v);
        if (nd?.gainNode) this._setGainValue(nd, gain, false);
      }
    }
  }

  _cancelSleepTimer(resetSelected = true) {
    this.clr('sleep');
    clearInterval(this.timers.sleepFade); this.timers.sleepFade = null;
    if (this._sleepFading) this._restoreSleepVol();
    else this._sleepRestores = [];
    this._sleepFading = false;
    this.sleepEndAt = 0;
    this.sleepEndOfVideo = false;
    this._sleepEndMaxT = 0;
    if (resetSelected) this.sleepMins = 0;
    this.toggleTimeUpdateListener();
  }

  _abortSleepFadeByUser(restoreVol = false) {
    if (!this._sleepFading) return;
    if (!restoreVol) this._sleepRestores = [];
    this._cancelSleepTimer(true);
    this._syncSleepUI?.(); this.updateStatusLED(); this.refreshTelemetry();
    this.showToast('⏰ Sleep Fade cancelled');
  }

  _finishSleepTimer() {
    if (this._siteDisabled) return this._cancelSleepTimer(true);
    this.clr('sleep');
    clearInterval(this.timers.sleepFade); this.timers.sleepFade = null;
    const curV = this.activeVideo, wasFading = this._sleepFading;
    this._sleepFading = false; this.sleepEndAt = 0; this.sleepMins = 0; this.sleepEndOfVideo = false; this._sleepEndMaxT = 0;
    const allMedia = this._getTrackedMedia(true);
    if (this._sleepRestores?.length) this._sleepRestores.forEach(x => { if (x?.v) allMedia.add(x.v); });
    let pausedAny = false;
    for (const m of allMedia) {
      if (m && !m.paused && !m.ended) {
        try { m.pause(); pausedAny = true; } catch {}
      }
    }
    this._scheduleAudioSuspend();
    if (curV) this.updatePlayPauseIcon();
    if (wasFading) this._restoreSleepVol();
    else this._sleepRestores = [];
    this.toggleTimeUpdateListener();
    this._syncSleepUI?.(); this.updateStatusLED(); this.refreshTelemetry();
    this.showToast(pausedAny || wasFading ? '⏰ Sleep Timer ended — Paused' : '⏰ Sleep Timer ended', 2600);
  }

  _tickSleepFade() {
    if (!this._sleepFading) return;
    if (this._siteDisabled) return this._cancelSleepTimer(true);
    const av = this.activeVideo, lastEntry = this._sleepRestores?.at(-1);
    const rv = lastEntry?.v;
    const curV = (av && !av.paused && !av.ended) ? av : (rv?.isConnected && !rv.paused && !rv.ended ? rv : av);
    const rem = this.sleepEndAt - Date.now();
    if (rem <= 0 || !curV) return this._finishSleepTimer();
    if (!this._sleepRestores.some(x => x.v === curV)) {
      const ndNew = this.audioNodes.get(curV);
      this._sleepRestores.push({ v: curV, vol: curV.volume, gain: ndNew?.gainNode ? ndNew.gainNode.gain.value : 1 });
    }
    const k = this.clamp(rem / this._sleepFadeSpan, 0, 1) ** 1.5;
    for (let i = 0; i < this._sleepRestores.length; i++) {
      const entry = this._sleepRestores[i];
      if (!entry.v?.isConnected || entry.v.muted) continue;
      this.markInternalChange();
      this._setNativeVolume(entry.v, entry.vol * k);
      const nd = this.audioNodes.get(entry.v);
      if (nd?.gainNode && entry.gain > 1) this._setGainValue(nd, 1 + (entry.gain - 1) * k, false);
    }
  }

  _startSleepFade() {
    this.clr('sleep');
    if (this._siteDisabled) return this._cancelSleepTimer(true);
    if (this._sleepFading) return;
    let v = this.activeVideo;
    if (!v || v.paused || v.ended) {
      try { v = [...document.querySelectorAll('video, audio')].find(x => !x.paused && !x.ended) || v; } catch {}
    }
    if (!v || v.paused || v.ended) return this._finishSleepTimer();
    const rem = this.sleepEndAt - Date.now();
    if (rem <= 0) {
      this._sleepFading = true;
      return this._finishSleepTimer();
    }
    const nd = this.audioNodes.get(v);
    this._sleepFading = true;
    this._sleepFadeSpan = this.clamp(rem, 1000, 5000);
    this._sleepRestores = [{ v, vol: v.volume, gain: nd?.gainNode ? nd.gainNode.gain.value : 1 }];
    clearInterval(this.timers.sleepFade);
    this.timers.sleepFade = setInterval(() => this._tickSleepFade(), 100);
    this._tickSleepFade();
  }

  ensureSkipMenu() {
    if (this.ui.skipMenu) { this.syncOverlayRoot(); return; }
    const el = (t, c, p) => this.createEl(t, c, p);
    this.ui.skipMenu = el('div', 'mvc-menu mvc-skip-menu');
    this.shieldMenuEvents(this.ui.skipMenu);
    C.SKIPS.forEach(d => {
      const opt = el('button', 'mvc-skip-btn', { textContent: `${d}s` });
      opt.dataset.duration = String(d);
      opt.onclick = e => {
        e.stopPropagation(); e.preventDefault();
        if (this.activeVideo && this.longPressDirection) {
          const delta = this.longPressDirection * d;
          this.seekToTime(this.activeVideo, this.activeVideo.currentTime + delta);
          this.showUI(true); this.vibrate(8);
          opt.style.transform = 'scale(0.9)'; setTimeout(() => { opt.style.transform = ''; }, 100);
          this.showToast(`${delta > 0 ? '+' : '−'}${d}s`);
        }
      };
      this.ui.skipMenu.appendChild(opt);
    });
    this.getOverlayRoot().appendChild(this.ui.skipMenu);
  }

  updateSkipMenuDirection(dir) {
    if (!this.ui.skipMenu) return;
    const fwd = dir > 0;
    this.ui.skipMenu.classList.toggle('mvc-skip-forward', fwd);
    this.ui.skipMenu.classList.toggle('mvc-skip-rewind', !fwd);
    const pfx = fwd ? '+' : '−';
    this.ui.skipMenu.querySelectorAll('.mvc-skip-btn').forEach(b => { b.textContent = `${pfx}${b.dataset.duration}s`; });
  }

  syncSpeedMenuCompact() {
    const m = this.ui.speedMenu, btn = this.ui.speedCompactBtn;
    if (!m) return;
    const compact = Boolean(this.settings.speedMenuCompact);
    m.classList.toggle('mvc-speed-compact', compact);
    if (btn) {
      btn.setAttribute('aria-expanded', String(!compact));
      const lbl = compact ? 'Show speed presets' : 'Minimize to fine controls';
      btn.title = lbl;
      btn.setAttribute('aria-label', lbl);
    }
  }

  ensureSpeedMenu() {
    if (this.ui.speedMenu) { this.syncOverlayRoot(); this.syncSpeedMenuCompact(); return; }
    const el = (t, c, p) => this.createEl(t, c, p);
    this.ui.speedMenu = el('div', 'mvc-menu mvc-speed-list');
    this.shieldMenuEvents(this.ui.speedMenu);
    const pickRate = (sp, close = true) => {
      if (!this.activeVideo) return this.hideAllMenus();
      if (close && this.activeVideo.paused) this.activeVideo.play().catch(() => {});
      this.setVideoRate(this.activeVideo, sp, true);
      this.updateSpeedDisplay(); this.highlightActiveSpeedInMenu();
      if (close) this.hideAllMenus();
    };
    const adjustFine = delta => {
      if (!this.activeVideo) return;
      const next = this._stepSpeed(this.activeVideo.playbackRate, delta);
      this.setVideoRate(this.activeVideo, next, true);
      this.updateSpeedDisplay(); this.highlightActiveSpeedInMenu();
      this.vibrate(8); this.showToast(`Speed: ${next.toFixed(2)}×`);
    };
    const fineRow = el('div', 'mvc-speed-fine-row');
    const mkFine = (txt, fn, ariaLabel, tierCls) => {
      const b = el('button', `mvc-fine-btn ${tierCls}`, { textContent: txt, ariaLabel });
      b.onclick = e => { e.stopPropagation(); e.preventDefault(); fn(); };
      return b;
    };
    const compactBtn = el('button', 'mvc-speed-toggle', { type: 'button' });
    compactBtn.appendChild(this.getIcon('chevron', 14));
    this.ui.speedCompactBtn = compactBtn;
    this.syncSpeedMenuCompact();
    compactBtn.onclick = e => {
      e.stopPropagation(); e.preventDefault();
      const next = !this.ui.speedMenu.classList.contains('mvc-speed-compact');
      this.saveSetting('speedMenuCompact', next, true);
      this.syncSpeedMenuCompact();
      this.vibrate(6);
      this.placeMenu(this.ui.speedMenu, this.ui.speedBtn, next ? this.ui.speedMenu._mvcOpenAbove : null);
    };
    fineRow.append(
      mkFine('−0.25', () => adjustFine(-0.25), 'Decrease speed by 0.25×', 'mvc-fine-lg'),
      mkFine('−0.05', () => adjustFine(-0.05), 'Decrease speed by 0.05×', 'mvc-fine-sm'),
      mkFine('+0.05', () => adjustFine(0.05), 'Increase speed by 0.05×', 'mvc-fine-sm'),
      mkFine('+0.25', () => adjustFine(0.25), 'Increase speed by 0.25×', 'mvc-fine-lg'),
      compactBtn
    );
    const rowsWrap = el('div', 'mvc-speed-rows');
    C.SPEED_ROWS.forEach(rowVals => {
      const rEl = el('div', 'mvc-speed-row');
      rowVals.forEach(sp => {
        const opt = el('button', 'mvc-speed-item', { textContent: `${SPEED_FMT.format(sp)}×` });
        opt.dataset.sp = String(sp);
        opt.onclick = e => { e.stopPropagation(); e.preventDefault(); this.vibrate(6); pickRate(sp, true); };
        rEl.appendChild(opt);
      });
      rowsWrap.appendChild(rEl);
    });
    const customRow = el('div', 'mvc-custom-speed-row');
    const customInp = el('input', 'mvc-settings-input mvc-custom-inp', {
      type: 'number', step: 0.05, min: 0.1, max: 16, inputMode: 'decimal', placeholder: 'Custom (1.00×)', ariaLabel: 'Custom playback speed'
    });
    const applyBtn = el('button', 'mvc-custom-speed-btn', { textContent: 'Set' });
    const commitCustom = () => {
      if (!this.activeVideo) return this.hideAllMenus();
      const r = customInp.valueAsNumber;
      if (Number.isFinite(r) && r >= 0.1 && r <= 16) {
        customInp.value = ''; pickRate(r, true); this.showToast(`Speed: ${r.toFixed(2)}×`);
      } else this.showToast('Invalid speed (0.1 - 16)');
    };
    applyBtn.onclick = e => { e.stopPropagation(); e.preventDefault(); commitCustom(); };
    customInp.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); commitCustom(); }
    });
    customInp.addEventListener('keyup', e => e.stopPropagation(), PAS);
    customRow.append(customInp, applyBtn);
    this.ui.customSpeedInp = customInp;
    this.ui.speedMenu.append(fineRow, rowsWrap, customRow);
    this.getOverlayRoot().appendChild(this.ui.speedMenu);
  }

  highlightActiveSpeedInMenu() {
    if (!this.ui.speedMenu || !this.activeVideo) return;
    const cur = this.activeVideo.playbackRate;
    this.ui.speedMenu.querySelectorAll('[data-sp]').forEach(opt => {
      opt.classList.toggle('mvc-opt-active', Math.abs(parseFloat(opt.dataset.sp) - cur) < 0.02);
    });
    if (this.ui.customSpeedInp) this.ui.customSpeedInp.placeholder = `Custom (${cur.toFixed(2)}×)`;
  }

  getTelemetry() {
    const sleepRem = this.sleepEndAt > 0 ? Math.max(0, Math.ceil((this.sleepEndAt - Date.now()) / 1000)) : 0;
    const sleepTag = this.sleepEndOfVideo ? ' · ⏰ End' : (sleepRem > 0 ? ` · ⏰ ${this.formatTime(sleepRem)}` : '');
    const v = this.activeVideo;
    if (!v) { return { live: false, short: sleepTag ? `No video${sleepTag}` : 'No video', detail: `No active video${sleepTag}` }; }
    if (!Number.isFinite(v.duration) || v.duration <= 0) {
      return { live: true, short: sleepTag ? `● LIVE${sleepTag}` : '● LIVE STREAM', detail: `● Live stream active${sleepTag}` };
    }
    const rate = v.playbackRate || 1;
    const rawRem = Math.max(0, v.duration - v.currentTime);
    const realRem = rawRem / rate;
    const end = new Date(Date.now() + realRem * 1000);
    const eta = ETA_FMT ? ETA_FMT.format(end) : `${end.getHours() % 12 || 12}:${String(end.getMinutes()).padStart(2, '0')} ${end.getHours() >= 12 ? 'PM' : 'AM'}`;
    const saved = rawRem - realRem;
    const saveTxt = saved >= 5 ? ` · saving ${this.formatTime(saved)}` : (saved <= -5 ? ` · +${this.formatTime(-saved)} slower` : '');
    return {
      live: false,
      short: sleepTag ? `${this.formatTime(realRem)} left${sleepTag}` : `${this.formatTime(realRem)} left · ${eta}`,
      detail: `⏱️ ${this.formatTime(realRem)} left (${rate.toFixed(2)}×) · Ends ${eta}${saveTxt}${sleepTag}`
    };
  }

  refreshTelemetry() {
    if (this.ui.teleBadge) {
      const t = this.getTelemetry();
      this.ui.teleBadge.textContent = t.short;
      this.ui.teleBadge.classList.toggle('mvc-tele-live', t.live);
    }
    if (this.ui.sleepLbl) {
      if (this.sleepEndOfVideo) this.ui.sleepLbl.textContent = 'Sleep · End';
      else if (this.sleepEndAt > 0) {
        const rem = Math.max(0, Math.ceil((this.sleepEndAt - Date.now()) / 1000));
        this.ui.sleepLbl.textContent = rem >= 60 ? `Sleep · ${Math.ceil(rem / 60)}m` : `Sleep · ${rem}s`;
      } else this.ui.sleepLbl.textContent = 'Sleep';
    }
  }

  ensureSettingsMenu() {
    if (this.ui.settingsMenu) { this.syncOverlayRoot(); this.syncSettingsUI(); return; }
    const el = (t, c, p) => this.createEl(t, c, p);
    this.ui.settingsMenu = el('div', 'mvc-menu mvc-bento-menu');
    this.shieldMenuEvents(this.ui.settingsMenu);
    const mkSlider = (label, props, fmt) => {
      const { oninput, onchange, ...inputProps } = props;
      const row = el('div', 'mvc-settings-row');
      const sid = label ? `mvc-sl-${++this._uidSeq}` : '';
      const lbl = label ? el('label', 'mvc-settings-label', { textContent: label, htmlFor: sid }) : null;
      const slider = el('input', 'mvc-settings-slider', Object.assign({ type: 'range' }, sid ? { id: sid } : {}, inputProps));
      const valEl = el('span', 'mvc-settings-value', { textContent: fmt(inputProps.value) });
      this.setSliderFill(slider);
      this.stopEv(slider, ['pointerdown', 'touchstart', 'touchmove']);
      slider.addEventListener('pointerdown', e => { try { slider.setPointerCapture(e.pointerId); } catch {} }, PAS);
      slider.oninput = e => { this.setSliderFill(slider); valEl.textContent = fmt(e.target.value); oninput?.(e.target.value); };
      slider.onchange = e => { this.setSliderFill(slider); onchange?.(e.target.value); };
      if (lbl) row.append(lbl, slider, valEl);
      else row.append(slider, valEl);
      return { row, slider, valueEl: valEl };
    };
    const mkSwitch = (title, sub, isOn, onToggle) => {
      const init = Boolean(isOn());
      const sw = el('button', `mvc-sw ${init ? 'mvc-sw-on' : ''}`);
      sw.setAttribute('role', 'switch');
      sw.setAttribute('aria-label', title);
      sw.setAttribute('aria-checked', String(init));
      sw.appendChild(el('span', 'mvc-sw-knob'));
      const meta = el('div', 'mvc-sw-meta');
      meta.append(el('div', 'mvc-sw-title', { textContent: title }), el('div', 'mvc-sw-sub', { textContent: sub }));
      const row = el('div', 'mvc-sw-row');
      row.append(meta, sw);
      row.onclick = () => { onToggle(); const on = Boolean(isOn()); sw.classList.toggle('mvc-sw-on', on); sw.setAttribute('aria-checked', String(on)); };
      return { row, sw };
    };
    const mkStepper = (label, getVal, min, max, step, onCommit) => {
      const sid = `mvc-st-${++this._uidSeq}`;
      const inp = el('input', 'mvc-step-inp', {
        id: sid, type: 'number', min, max, step, value: getVal(),
        inputMode: step < 1 ? 'decimal' : 'numeric'
      });
      const curNum = () => { const v = inp.valueAsNumber; return Number.isFinite(v) ? v : getVal(); };
      const commit = raw => {
        const n = typeof raw === 'number' ? raw : parseFloat(raw);
        if (Number.isFinite(n)) {
          const cl = this.clamp(n, min, max);
          const c = step < 1 ? Math.round(cl * 100) / 100 : Math.round(cl);
          inp.value = c; onCommit(c);
        } else inp.value = getVal();
      };
      const dec = el('button', 'mvc-step-btn', { textContent: '−', ariaLabel: `Decrease ${label}` });
      const inc = el('button', 'mvc-step-btn', { textContent: '+', ariaLabel: `Increase ${label}` });
      dec.onclick = () => commit(curNum() - step);
      inc.onclick = () => commit(curNum() + step);
      inp.onchange = () => commit(inp.value);
      inp.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Enter') { e.preventDefault(); commit(inp.value); inp.blur(); }
      });
      inp.addEventListener('keyup', e => e.stopPropagation(), PAS);
      const box = el('div', 'mvc-stepper');
      box.append(dec, inp, inc);
      const row = el('div', 'mvc-settings-row');
      row.append(el('label', 'mvc-settings-label', { textContent: label, htmlFor: sid }), box);
      return { row, inp };
    };
    const headRow = el('div', 'mvc-head-row');
    this.ui.teleBadge = el('button', 'mvc-tele-badge', { textContent: '00:00 left', title: 'Tap for ETA & speed time-savings' });
    this.ui.teleBadge.onclick = () => {
      if (typeof MVC_VIBES !== 'undefined' && MVC_VIBES.ENABLE_TIME_LEFT) MVC_VIBES.showTimeLeft(this);
      else { this.vibrate(8); this.showToast(this.getTelemetry().detail, 2600); }
    };
    const mkHeadIcon = (icon, title, cls, fn) => {
      const b = el('button', `mvc-icon-btn ${cls}`, { title });
      if (title) b.setAttribute('aria-label', title);
      b.appendChild(this.getIcon(icon, 14));
      b.onclick = fn;
      return b;
    };
    this.ui.resetAllBtn = mkHeadIcon('replay', 'Reset All (Speed, Zoom, Filters, Audio, A-B)', '', () => this.resetAll());
    const snapBtn = mkHeadIcon('camera', 'Save Video Screenshot PNG (Shift+S)', '', () => this.takeScreenshot());
    const pipBtn = mkHeadIcon('pip', 'Picture-in-Picture (P)', '', () => this.togglePiP());
    this.ui.resetPosBtn = mkHeadIcon('pin', 'Reset Controller to Default Corner', '', () => this.resetToDefaultCorner());
    const hideBtn = mkHeadIcon('hidePill', 'Hide Controller (H / V)', 'mvc-icon-danger', () => {
      this._visOverride = 'hide';
      this._syncPillVisibility();
      this.showToast('🙈 Controller Hidden (H / V)');
    });
    const headActs = el('div', 'mvc-head-acts');
    headActs.append(this.ui.resetAllBtn, snapBtn, pipBtn, this.ui.resetPosBtn, hideBtn);
    headRow.append(this.ui.teleBadge, headActs);
    const tabs = [['audio', 'Audio & Loop'], ['visual', 'Visuals'], ['engine', 'Engine']];
    const tabBar = el('div', 'mvc-tab-bar');
    tabBar.setAttribute('role', 'tablist');
    this.ui.tabBtns = {}; this.ui.tabPanes = {};
    const repositionSettings = () => {
      if (this.ui.settingsMenu.style.display === 'flex') {
        this.placeMenu(this.ui.settingsMenu, this.ui.settingsBtn, this.ui.settingsMenu._mvcOpenAbove);
      }
    };
    const switchTab = id => {
      this.activeTab = id;
      tabs.forEach(([k]) => {
        const active = k === id;
        this.ui.tabBtns[k].classList.toggle('mvc-tab-active', active);
        this.ui.tabBtns[k].setAttribute('aria-selected', String(active));
        this.ui.tabPanes[k].classList.toggle('mvc-pane-active', active);
      });
      repositionSettings();
    };
    tabs.forEach(([id, lbl]) => {
      const active = id === this.activeTab;
      const b = el('button', `mvc-tab-btn ${active ? 'mvc-tab-active' : ''}`, { textContent: lbl });
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(active));
      b.onclick = () => switchTab(id);
      this.ui.tabBtns[id] = b;
      tabBar.appendChild(b);
    });
    const audioPane = el('div', `mvc-tab-pane ${this.activeTab === 'audio' ? 'mvc-pane-active' : ''}`);
    audioPane.setAttribute('role', 'tabpanel');
    const abCard = el('div', 'mvc-bento-card');
    const abLbl = el('div', 'mvc-card-lbl', { textContent: 'A–B LOOP & TIME MARKER' });
    const abRow = el('div', 'mvc-settings-row');
    const setA = el('button', 'mvc-settings-btn mvc-grow', { textContent: 'Set A' });
    const setB = el('button', 'mvc-settings-btn mvc-grow', { textContent: 'Set B' });
    const toggleLoop = el('button', 'mvc-settings-btn mvc-grow', { textContent: 'Loop: Off' });
    const clearLoop = el('button', 'mvc-settings-btn', { textContent: '↺', title: 'Reset A-B' });
    clearLoop.setAttribute('aria-label', 'Reset A-B');
    this.ui.abSetA = setA; this.ui.abSetB = setB; this.ui.abToggle = toggleLoop;
    const syncAB = () => {
      if (this.abLoop.a !== null && this.abLoop.b !== null && this.abLoop.a > this.abLoop.b) [this.abLoop.a, this.abLoop.b] = [this.abLoop.b, this.abLoop.a];
      if (this.abLoop.active && (this.abLoop.a == null || this.abLoop.b == null || Math.abs(this.abLoop.b - this.abLoop.a) < 0.25)) {
        this.abLoop.active = false;
        this.toggleTimeUpdateListener(); this.updateStatusLED();
      }
      setA.textContent = this.abLoop.a !== null ? `A ${this.formatTime(this.abLoop.a)}` : 'Set A';
      setB.textContent = this.abLoop.b !== null ? `B ${this.formatTime(this.abLoop.b)}` : 'Set B';
      toggleLoop.textContent = `Loop: ${this.abLoop.active ? 'On' : 'Off'}`;
      toggleLoop.classList.toggle('mvc-btn-mint', this.abLoop.active);
      this.updateStatusLED();
    };
    this._syncABUI = syncAB;
    setA.onclick = () => { if (this.activeVideo) { this.abLoop.a = this.activeVideo.currentTime; syncAB(); } };
    setB.onclick = () => { if (this.activeVideo) { this.abLoop.b = this.activeVideo.currentTime; syncAB(); } };
    toggleLoop.onclick = () => {
      if (this.abLoop.a == null || this.abLoop.b == null) return this.showToast('Set point A and B first');
      if (!this.abLoop.active && Math.abs(this.abLoop.b - this.abLoop.a) < 0.25) return this.showToast('Points A & B too close');
      this.abLoop.active = !this.abLoop.active; syncAB();
      if (this.abLoop.active && this.activeVideo) {
        if (this.activeVideo.currentTime < this.abLoop.a || this.activeVideo.currentTime >= this.abLoop.b) {
          this.seekToTime(this.activeVideo, this.abLoop.a);
        }
        this._syncABRaf();
      } else this._stopABRaf();
      this.toggleTimeUpdateListener(); this.updateStatusLED();
    };
    clearLoop.onclick = () => this.resetABLoopState();
    abRow.append(setA, setB, toggleLoop, clearLoop);
    const markRow = el('div', 'mvc-settings-row');
    const markSet = el('button', 'mvc-settings-btn mvc-flex-btn mvc-grow', { title: 'Set Time Marker (;)' });
    const markTxt = el('span', '', { textContent: 'Mark (;)' });
    markSet.append(this.getIcon('bookmark', 12), markTxt);
    const markJump = el('button', 'mvc-settings-btn mvc-grow', { textContent: "Jump (')", title: "Jump to Marker / Return (')" });
    const markClear = el('button', 'mvc-settings-btn', { textContent: '↺', title: 'Clear Marker' });
    markClear.setAttribute('aria-label', 'Clear Marker');
    this.ui.markSetBtn = markSet; this.ui.markJumpBtn = markJump;
    this._syncMarkerUI = () => {
      const hasMark = typeof this.marker.time === 'number' && Number.isFinite(this.marker.time);
      const hasRet = hasMark && this.marker.returnTo !== null;
      markTxt.textContent = hasMark ? `Mark ${this.formatTime(this.marker.time)}` : 'Mark (;)';
      markSet.classList.toggle('mvc-btn-cyan', hasMark);
      markJump.textContent = hasRet ? '↩ Return' : "Jump (')";
      markJump.classList.toggle('mvc-btn-mint', hasRet);
      this.updateStatusLED();
    };
    markSet.onclick = () => this.setTimeMarker();
    markJump.onclick = () => this.jumpToMarker();
    markClear.onclick = () => { this.resetMarkerState(); this.showToast('🔖 Marker cleared'); };
    markRow.append(markSet, markJump, markClear);
    abCard.append(abLbl, abRow, markRow);
    const volCard = el('div', 'mvc-bento-card');
    const initVol = this.activeVideo?.muted ? 0 : this._getDisplayVolume();
    const volCtrl = mkSlider('', {
      min: 0, max: this.boosterEnabled ? 300 : 100, step: 1, value: initVol, ariaLabel: 'Volume',
      oninput: v => this.updateVolume(v, true),
      onchange: v => {
        const p = parseFloat(v);
        this.updateVolume(v, true);
        if (Number.isFinite(p) && p > 0) { this.lastVolume = p; this.saveSetting('volume', p, true); }
        this._enforceAllVideos();
      }
    }, v => `${Math.round(v)}%`);
    let volAc = null;
    volCtrl.slider.addEventListener('pointerdown', () => {
      volAc?.abort();
      volAc = new AbortController();
      this._isDraggingOwnVol = true;
      if (this.settings.volume > 0) this.lastVolume = this.settings.volume;
      const endVolDrag = ev => {
        if (ev?.type === 'lostpointercapture' && ev.target !== volCtrl.slider) return;
        this._isDraggingOwnVol = false;
        volAc?.abort();
        volAc = null;
      };
      const opt = { capture: true, signal: volAc.signal };
      window.addEventListener('pointerup', endVolDrag, opt);
      window.addEventListener('pointercancel', endVolDrag, opt);
      window.addEventListener('blur', endVolDrag, { signal: volAc.signal });
      volCtrl.slider.addEventListener('lostpointercapture', endVolDrag, { signal: volAc.signal });
    }, PAS);
    this.ui.volSlider = volCtrl.slider; this.ui.volValueEl = volCtrl.valueEl;
    this.ui.muteBtn = el('button', 'mvc-settings-btn mvc-mute-btn');
    this._lastMutedIcon = null;
    this.updateMuteButtonIcon();
    this.ui.muteBtn.onclick = () => this.toggleMute();
    volCtrl.row.insertBefore(this.ui.muteBtn, volCtrl.slider);
    const fxRow = el('div', 'mvc-settings-row');
    const mkAudioBar = (icon, label) => {
      const b = el('button', 'mvc-boost-bar mvc-grow');
      const l = el('span', 'mvc-flex-btn');
      l.append(this.getIcon(icon, 13), document.createTextNode(label));
      const pill = el('span', 'mvc-boost-pill', { textContent: 'OFF' });
      b.append(l, pill);
      return { btn: b, pill };
    };
    const boostUI = mkAudioBar('bolt', 'Boost');
    const monoUI = mkAudioBar('mono', 'Mono');
    const profSeg = el('div', 'mvc-segmented-group');
    const profBtns = {};
    [['off', 'Off'], ['voice', 'Voice'], ['night', 'Night'], ['bass', 'Bass']].forEach(([id, lbl]) => {
      const b = el('button', 'mvc-seg-btn', { textContent: lbl });
      profBtns[id] = b;
      b.onclick = () => {
        const next = (id !== 'off' && this.audioProfile === id) ? 'off' : id;
        if (!this.setAudioProfile(next, this.activeVideo)) {
          return this.showToast('⚠️ Audio Profile blocked by site CORS');
        }
        const names = { off: 'Audio Profile: Normal', voice: '🎙️ Voice Clarity ON', night: '🌙 Night Mode ON', bass: '🎵 Bass Boost ON' };
        this.showToast(names[next] || 'Audio Profile updated');
      };
      profSeg.appendChild(b);
    });
    const profRow = el('div', 'mvc-settings-row');
    profRow.append(el('span', 'mvc-settings-label', { textContent: 'Audio' }), profSeg);
    this._syncBoostUI = () => {
      const blocked = this._isCorsBlocked(this.activeVideo);
      const boostBlocked = Boolean(this.boosterEnabled && blocked);
      const monoBlocked = Boolean(this.monoAudio && blocked);
      boostUI.btn.classList.toggle('mvc-boost-on', this.boosterEnabled && !boostBlocked);
      boostUI.pill.textContent = this.boosterEnabled ? (boostBlocked ? 'CORS' : '300%') : 'OFF';
      monoUI.btn.classList.toggle('mvc-boost-on', this.monoAudio && !monoBlocked);
      monoUI.pill.textContent = this.monoAudio ? (monoBlocked ? 'CORS' : 'ON') : 'OFF';
      Object.entries(profBtns).forEach(([k, b]) => b.classList.toggle('mvc-seg-active', k === (blocked ? 'off' : this.audioProfile)));
      volCtrl.slider.max = (this.boosterEnabled && !boostBlocked) ? 300 : 100;
      this.setSliderFill(volCtrl.slider);
      this.updateStatusLED();
    };
    boostUI.btn.onclick = () => {
      if (!this.boosterEnabled) {
        this.boosterEnabled = true;
        if (!this.setupAudioBooster(this.activeVideo)) {
          this.boosterEnabled = false; this._syncBoostUI();
          return this.showToast('⚠️ Booster blocked by site CORS policy');
        }
        this._syncAudioRouting(this.activeVideo);
        this._syncBoostUI(); this.updateVolume(this.settings.volume, false); this.showToast('🔊 Raw 300% Audio Booster ON');
      } else {
        this.boosterEnabled = false;
        this._syncAudioRouting(this.activeVideo);
        if (this.settings.volume > 100) this.saveSetting('volume', 100, true);
        this._syncBoostUI(); this.updateVolume(Math.min(this.settings.volume, 100), false); this.showToast('🔈 Audio Booster OFF (100%)');
      }
    };
    monoUI.btn.onclick = () => {
      if (!this.toggleMonoAudio(this.activeVideo)) {
        return this.showToast('⚠️ Mono Audio blocked by site CORS');
      }
      this.showToast(this.monoAudio ? '🎧 Mono Audio ON' : '🎧 Stereo Audio');
    };
    fxRow.append(boostUI.btn, monoUI.btn);
    volCard.append(fxRow, profRow, volCtrl.row);
    audioPane.append(abCard, volCard);
    const visualPane = el('div', `mvc-tab-pane ${this.activeTab === 'visual' ? 'mvc-pane-active' : ''}`);
    visualPane.setAttribute('role', 'tabpanel');
    const tCard = el('div', 'mvc-bento-card');
    const segGroup = el('div', 'mvc-segmented-group');
    const segBtns = {};
    ['Fit', 'Fill', 'Stretch'].forEach(lbl => {
      const v = lbl.toLowerCase();
      const b = el('button', 'mvc-seg-btn', { textContent: lbl });
      segBtns[v] = b;
      b.onclick = () => { this.settings.transform.ratio = v; this._syncTransformUI(); this.saveSetting('transform', this.settings.transform, true); this.applyVideoTransform(); this.positionOnVideo(); };
      segGroup.appendChild(b);
    });
    const rotBtn = el('button', 'mvc-settings-btn mvc-grow', { textContent: '↻ 0°', title: 'Rotate 90° (auto-fits in Fit mode)' });
    rotBtn.onclick = () => { this.settings.transform.rotation = ((this.settings.transform.rotation || 0) + 90) % 360; this._syncTransformUI(); this.saveSetting('transform', this.settings.transform, true); this.applyVideoTransform(); this.positionOnVideo(); };
    const flipBtn = el('button', 'mvc-settings-btn mvc-flex-btn mvc-grow', { title: 'Mirror / Flip Horizontal' });
    flipBtn.append(this.getIcon('flip', 14), document.createTextNode('Mirror'));
    flipBtn.onclick = () => { this.settings.transform.flipX = !this.settings.transform.flipX; this._syncTransformUI(); this.saveSetting('transform', this.settings.transform, true); this.applyVideoTransform(); };
    const tReset = el('button', 'mvc-settings-btn', { textContent: '↺', title: 'Reset Transform' });
    tReset.setAttribute('aria-label', 'Reset Transform');
    const zoomCtrl = mkSlider('Zoom:', {
      min: 0.5, max: 3, step: 0.05, value: this.settings.transform.zoom || 1,
      oninput: v => { this.settings.transform.zoom = parseFloat(v); this.applyVideoTransform(); this.positionOnVideo(); },
      onchange: () => this.saveSetting('transform', this.settings.transform, true)
    }, PCT);
    zoomCtrl.valueEl.classList.add('mvc-tap-reset');
    zoomCtrl.valueEl.title = 'Tap to reset Zoom to 100%';
    zoomCtrl.valueEl.onclick = () => {
      this.settings.transform.zoom = 1; this._syncTransformUI();
      this.saveSetting('transform', this.settings.transform, true);
      this.applyVideoTransform(); this.positionOnVideo();
    };
    this._syncTransformUI = () => {
      const t = this.settings.transform;
      Object.entries(segBtns).forEach(([k, b]) => b.classList.toggle('mvc-seg-active', k === (t.ratio || 'fit')));
      rotBtn.textContent = `↻ ${t.rotation || 0}°`;
      rotBtn.classList.toggle('mvc-btn-cyan', Boolean(t.rotation));
      flipBtn.classList.toggle('mvc-btn-cyan', Boolean(t.flipX));
      zoomCtrl.slider.value = t.zoom || 1; this.setSliderFill(zoomCtrl.slider);
      zoomCtrl.valueEl.textContent = PCT(t.zoom || 1);
    };
    tReset.onclick = () => {
      this.settings.transform = { ratio: 'fit', zoom: 1, rotation: 0, flipX: false };
      this.saveSetting('transform', this.settings.transform, true);
      this._syncTransformUI(); this.applyVideoTransform(); this.positionOnVideo();
    };
    const tRow2 = el('div', 'mvc-settings-row');
    tRow2.append(rotBtn, flipBtn, tReset);
    const frameBack = el('button', 'mvc-settings-btn mvc-grow', { textContent: '◀ −1f', title: 'Step Back 1 Frame (,)' });
    const frameFwd = el('button', 'mvc-settings-btn mvc-grow', { textContent: '+1f ▶', title: 'Step Forward 1 Frame (.)' });
    frameBack.onclick = () => this.stepFrame(-1);
    frameFwd.onclick = () => this.stepFrame(1);
    const frameRow = el('div', 'mvc-settings-row');
    frameRow.append(el('span', 'mvc-settings-label', { textContent: 'Frame' }), frameBack, frameFwd);
    tCard.append(segGroup, tRow2, frameRow, zoomCtrl.row);
    const fCard = el('div', 'mvc-bento-card');
    const gradeRow = el('div', 'mvc-grade-row');
    const gradeBtns = {};
    const fSelect = el('select', 'mvc-settings-select', { ariaLabel: 'Video color filter' });
    Object.keys(C.FILTERS).forEach(f => fSelect.add(new Option(f[0].toUpperCase() + f.slice(1), f)));
    const syncGrades = () => {
      const cur = this.settings.filters, ck = Object.keys(cur);
      C.GRADES.forEach(([id, , vals]) => {
        const pk = Object.keys(vals);
        gradeBtns[id].classList.toggle('mvc-grade-active', ck.length === pk.length && pk.every(k => Math.abs((cur[k] ?? -99) - vals[k]) < 0.02));
      });
    };
    const fCtrl = mkSlider('', {
      value: 1, ariaLabel: 'Filter intensity',
      oninput: v => {
        const k = fSelect.value, def = C.FILTERS[k][2], n = parseFloat(v);
        const thr = k === 'hue-rotate' ? 0.5 : 0.008;
        if (Math.abs(n - def) < thr) delete this.settings.filters[k];
        else this.settings.filters[k] = n;
        this.applyVideoFilters(); syncGrades();
      },
      onchange: () => this.saveSetting('filters', this.settings.filters, true)
    }, v => C.FILTERS[fSelect.value][3](parseFloat(v)));
    this._syncFilterUI = () => {
      const f = fSelect.value, [lo, hi, def, fmt] = C.FILTERS[f], cur = this.settings.filters[f] ?? def;
      fCtrl.slider.min = lo; fCtrl.slider.max = hi; fCtrl.slider.step = f === 'hue-rotate' ? 1 : 0.01;
      fCtrl.slider.value = cur; this.setSliderFill(fCtrl.slider);
      const parsedCur = parseFloat(cur);
      fCtrl.valueEl.textContent = fmt(Number.isFinite(parsedCur) ? parsedCur : def);
      syncGrades();
    };
    C.GRADES.forEach(([id, name, vals]) => {
      const b = el('button', 'mvc-grade-chip', { textContent: name });
      gradeBtns[id] = b;
      b.onclick = () => { this.settings.filters = { ...vals }; this.saveSetting('filters', this.settings.filters, true); this.applyVideoFilters(); this._syncFilterUI(); };
      gradeRow.appendChild(b);
    });
    fSelect.onchange = () => this._syncFilterUI();
    const fReset = el('button', 'mvc-settings-btn', { textContent: 'Reset' });
    fReset.onclick = () => { this.settings.filters = {}; this.saveSetting('filters', {}, true); this.applyVideoFilters(); this._syncFilterUI(); };
    const fRow1 = el('div', 'mvc-settings-row');
    fRow1.append(fSelect, fReset);
    fCard.append(gradeRow, fRow1, fCtrl.row);
    visualPane.append(tCard, fCard);
    const enginePane = el('div', `mvc-tab-pane ${this.activeTab === 'engine' ? 'mvc-pane-active' : ''}`);
    enginePane.setAttribute('role', 'tabpanel');
    const eCard1 = el('div', 'mvc-bento-card');
    const spdStep = mkStepper('Default Speed', () => this.settings.defaultSpeed, 0.1, 16, 0.25, v => {
      this._hasSessionSpeed = false;
      this.saveSetting('defaultSpeed', v, true);
      if (this.settings.rememberSpeed !== false) { this._hasSavedRate = true; this.saveSetting('last_rate', v, true); }
      else this.settings.last_rate = v;
      this._arb.resetEpoch();
      if (this.activeVideo) {
        this._initRateApplied.set(this.activeVideo, this.activeVideo.currentSrc || this.activeVideo.src || '__nosrc__');
        this._writeRateRaw(this.activeVideo, this.getDesiredSpeed());
        this.updateSpeedDisplay();
        this.updateStatusLED();
      }
    });
    const fastStep = mkStepper('Fast Speed (G)', () => this.settings.preferredSpeed, 0.1, 16, 0.1, v => {
      this.saveSetting('preferredSpeed', v, true);
      if (Math.abs(this.lastCustomRateBeforeReset - 1.0) < 0.04) this.lastCustomRateBeforeReset = v;
      this.showToast(`⚡ Fast Speed: ${v.toFixed(2)}×`);
    });
    const skpStep = mkStepper('Skip Step (sec)', () => this.settings.skipSeconds, 1, 600, 5, v => {
      this.saveSetting('skipSeconds', v, true); this.updateSkipButtonText();
    });
    const autoSeg = el('div', 'mvc-segmented-group');
    const autoBtns = {};
    ['off', 'loop', 'next'].forEach(m => {
      const b = el('button', 'mvc-seg-btn', { textContent: m[0].toUpperCase() + m.slice(1) });
      autoBtns[m] = b;
      b.onclick = () => { this.saveSetting('autoplayMode', m, true); this._syncEngineUI(); };
      autoSeg.appendChild(b);
    });
    const autoRow = el('div', 'mvc-settings-row');
    autoRow.append(el('span', 'mvc-settings-label', { textContent: 'On End' }), autoSeg);
    const sleepSeg = el('div', 'mvc-segmented-group');
    const sleepBtns = {};
    const sleepCustomRow = el('div', 'mvc-sleep-custom-row');
    const sleepCustomInp = el('input', 'mvc-settings-input mvc-custom-inp', {
      type: 'number', min: 1, max: 600, step: 5, inputMode: 'numeric', placeholder: 'Custom min (1–600)', ariaLabel: 'Custom sleep timer minutes'
    });
    const sleepCustomSet = el('button', 'mvc-settings-btn mvc-btn-cyan', { textContent: 'Set' });
    const toggleSleepCustom = show => {
      sleepCustomRow.classList.toggle('mvc-open', show);
      repositionSettings();
      if (show) sleepCustomInp.focus();
    };
    const commitSleepCustom = () => {
      const n = parseInt(sleepCustomInp.value, 10);
      if (Number.isFinite(n) && n >= 1 && n <= 600) {
        sleepCustomInp.value = '';
        toggleSleepCustom(false);
        this.setSleepTimer(n, true);
      } else this.showToast('Enter 1–600 minutes');
    };
    sleepCustomSet.onclick = e => { e.stopPropagation(); commitSleepCustom(); };
    sleepCustomInp.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); commitSleepCustom(); }
    });
    sleepCustomInp.addEventListener('keyup', e => e.stopPropagation(), PAS);
    sleepCustomRow.append(sleepCustomInp, sleepCustomSet);
    this.ui.sleepCustomRow = sleepCustomRow;
    C.SLEEPS.forEach(m => {
      const b = el('button', 'mvc-seg-btn', { textContent: m ? `${m}m` : 'Off' });
      sleepBtns[m] = b;
      b.onclick = () => { toggleSleepCustom(false); this.setSleepTimer(m); };
      sleepSeg.appendChild(b);
      if (m === 0) {
        const endBtn = el('button', 'mvc-seg-btn', { textContent: 'End', title: 'Pause when current video ends' });
        sleepBtns.end = endBtn;
        endBtn.onclick = () => { toggleSleepCustom(false); this.setSleepTimer('end'); };
        sleepSeg.appendChild(endBtn);
      }
    });
    const sleepCustomBtn = el('button', 'mvc-seg-btn', { textContent: 'Set', title: 'Set custom sleep minutes (1–600)' });
    sleepCustomBtn.onclick = () => toggleSleepCustom(!sleepCustomRow.classList.contains('mvc-open'));
    sleepSeg.classList.add('mvc-seg-compact');
    sleepSeg.appendChild(sleepCustomBtn);
    const sleepLbl = el('span', 'mvc-settings-label', { textContent: 'Sleep' });
    this.ui.sleepLbl = sleepLbl;
    const sleepRow = el('div', 'mvc-settings-row');
    sleepRow.append(sleepLbl, sleepSeg);
    this._syncSleepUI = () => {
      const activeM = this.sleepEndAt > 0 ? this.sleepMins : 0;
      const isEnd = Boolean(this.sleepEndOfVideo);
      const isCustom = !isEnd && activeM > 0 && !C.SLEEPS.includes(activeM);
      C.SLEEPS.forEach(m => sleepBtns[m].classList.toggle('mvc-seg-active', !isEnd && !isCustom && m === activeM));
      if (sleepBtns.end) sleepBtns.end.classList.toggle('mvc-seg-active', isEnd);
      sleepCustomBtn.classList.toggle('mvc-seg-active', isCustom);
      sleepCustomBtn.textContent = isCustom ? `${activeM}m` : 'Set';
      this.refreshTelemetry();
    };
    eCard1.append(spdStep.row, fastStep.row, skpStep.row, autoRow, sleepRow, sleepCustomRow);
    const eCard2 = el('div', 'mvc-bento-card');
    const lockSw = mkSwitch('Rate Lock', 'Smart arbitration against site resets', () => this.settings.selfCorrect, () => {
      this.settings.selfCorrect = !this.settings.selfCorrect;
      this.saveSetting('selfCorrect', this.settings.selfCorrect, true);
      if (this.settings.selfCorrect) {
        this._arb.resetEpoch();
        if (this.activeVideo && !this.isTempSpeedBoost && !this._arb.isTemporaryOverride(this.activeVideo)) {
          this._hasSessionSpeed = true; this._sessionRate = this.activeVideo.playbackRate;
          this._arb.noteUserSet(this.activeVideo, this.activeVideo.playbackRate, { startsAuthorityEpoch: false, persist: false });
          if (this.settings.rememberSpeed !== false) { this._hasSavedRate = true; this.saveSetting('last_rate', this.activeVideo.playbackRate, true); }
        }
      }
      this.showToast(`🔒 Lock Rate: ${this.settings.selfCorrect ? 'ON' : 'OFF'}`);
    });
    const remSw = mkSwitch('Remember Speed', 'Persist last speed across reloads & tabs', () => this.settings.rememberSpeed, () => {
      this.settings.rememberSpeed = !this.settings.rememberSpeed;
      this.saveSetting('rememberSpeed', this.settings.rememberSpeed, true);
      if (!this.settings.rememberSpeed) {
        this._hasSessionSpeed = false;
        this._hasSavedRate = false;
      } else if (this.activeVideo) {
        this._hasSavedRate = true;
        this.saveSetting('last_rate', this.activeVideo.playbackRate, true);
      }
      this._arb.resetEpoch();
      this.showToast(`🧠 Remember Speed: ${this.settings.rememberSpeed ? 'ON' : 'OFF'}`);
    });
    const audSw = mkSwitch('Audio Elements', 'Control HTML5 <audio> & podcast players', () => this.settings.audioSupport, () => {
      this.settings.audioSupport = !this.settings.audioSupport;
      this.saveSetting('audioSupport', this.settings.audioSupport, true);
      if (this.settings.audioSupport) {
        try { document.querySelectorAll('audio').forEach(a => this._trackedAudios.add(a)); } catch {}
        this.evaluateActive();
      } else if (this._isAudioMode) {
        this._isAudioMode = false;
        this.setActiveVideo(null, { immediateHide: true });
      }
      this.showToast(`🎧 Audio Support: ${this.settings.audioSupport ? 'ON' : 'OFF'}`);
    });
    const hidSw = mkSwitch('Start Hidden', 'Keep pill hidden until H / V pressed', () => this.settings.startHidden, () => {
      this.settings.startHidden = !this.settings.startHidden;
      this.saveSetting('startHidden', this.settings.startHidden, true);
      this._visOverride = 'auto';
      this._syncPillVisibility();
      this.showToast(`🙈 Start Hidden: ${this.settings.startHidden ? 'ON' : 'OFF'}`);
    });
    const pinSw = mkSwitch('Pin Inside Screen', 'Clamp pill inside top/bottom edges', () => this.settings.keepInScreen, () => {
      this.settings.keepInScreen = !this.settings.keepInScreen;
      this.saveSetting('keepInScreen', this.settings.keepInScreen, true);
      this.positionOnVideo(); this.showToast(`Keep In-Screen: ${this.settings.keepInScreen ? 'ON' : 'OFF'}`);
    });
    const kbSw = mkSwitch('PC Keyboard Shortcuts', "[ ]/S D Speed · R/G Toggle · ,/. Frame · Shift+S Snap", () => this.settings.keyboardShortcuts, () => {
      this.settings.keyboardShortcuts = !this.settings.keyboardShortcuts;
      this.saveSetting('keyboardShortcuts', this.settings.keyboardShortcuts, true);
      this.showToast(`PC Shortcuts: ${this.settings.keyboardShortcuts ? 'ON' : 'OFF'}`);
    });
    eCard2.append(lockSw.row, remSw.row, audSw.row, hidSw.row, pinSw.row, kbSw.row);
    enginePane.append(eCard1, eCard2);
    this._syncEngineUI = () => {
      spdStep.inp.value = this.settings.defaultSpeed;
      fastStep.inp.value = this.settings.preferredSpeed;
      skpStep.inp.value = this.settings.skipSeconds;
      Object.entries(autoBtns).forEach(([k, b]) => b.classList.toggle('mvc-seg-active', k === this.settings.autoplayMode));
      this._syncSleepUI();
      const setSw = (x, v) => { x.sw.classList.toggle('mvc-sw-on', v); x.sw.setAttribute('aria-checked', String(Boolean(v))); };
      setSw(lockSw, this.settings.selfCorrect);
      setSw(remSw, this.settings.rememberSpeed);
      setSw(audSw, this.settings.audioSupport);
      setSw(hidSw, this.settings.startHidden);
      setSw(pinSw, this.settings.keepInScreen);
      setSw(kbSw, this.settings.keyboardShortcuts);
    };
    this.ui.tabPanes = { audio: audioPane, visual: visualPane, engine: enginePane };
    this.ui.settingsMenu.append(headRow, tabBar, audioPane, visualPane, enginePane);
    this.getOverlayRoot().appendChild(this.ui.settingsMenu);
    this.syncSettingsUI();
  }

  _getDisplayVolume() {
    const v = this.activeVideo;
    if (v?.muted) return 0;
    const canBoost = Boolean(this.boosterEnabled && !this._isCorsBlocked(v));
    if (canBoost) return this.settings.volume;
    if (this.settings.hasCustomVol) return Math.min(100, this.settings.volume);
    return Math.round((v?.volume ?? 1) * 100);
  }

  syncSettingsUI() {
    if (!this.ui.settingsMenu) return;
    this.setManualPositionState(this.isManuallyPositioned);
    this._syncBoostUI?.();
    this._syncVolSlider(this._getDisplayVolume());
    this.updateMuteButtonIcon();
    this._syncABUI?.();
    this._syncMarkerUI?.();
    this._syncTransformUI?.();
    this._syncFilterUI?.();
    this._syncEngineUI?.();
    this.refreshTelemetry();
  }

  togglePiP() {
    const v = this.activeVideo;
    if (!v) return;
    if (v.tagName === 'AUDIO') return this.showToast('🚫 PiP is for video only');
    if (document.pictureInPictureEnabled && typeof v.requestPictureInPicture === 'function') {
      const pipEl = v.getRootNode?.()?.pictureInPictureElement || document.pictureInPictureElement;
      if (pipEl) document.exitPictureInPicture().catch(() => {});
      else if (v.disablePictureInPicture) return this.showToast('🚫 PiP disabled by site');
      else v.requestPictureInPicture().catch(() => this.showToast('🚫 PiP blocked by site'));
      this.hideAllMenus();
    } else if (typeof v.webkitSetPresentationMode === 'function' && (!v.webkitSupportsPresentationMode || v.webkitSupportsPresentationMode('picture-in-picture'))) {
      try {
        v.webkitSetPresentationMode(v.webkitPresentationMode === 'picture-in-picture' ? 'inline' : 'picture-in-picture');
        this.hideAllMenus();
      } catch { this.showToast('🚫 PiP blocked by site'); }
    } else this.showToast('🚫 PiP not supported in this browser');
  }

  _probeVideoFps(v) {
    if (!v || v.tagName !== 'VIDEO' || typeof v.requestVideoFrameCallback !== 'function') return;
    const src = v.currentSrc || v.src || '';
    const existing = this._videoFps.get(v);
    if (existing && existing.src === src && (existing.step > 0 || existing.probing)) return;
    if (v.playbackRate > 1.05) return;
    if (existing?.vfcId != null && typeof v.cancelVideoFrameCallback === 'function') {
      try { v.cancelVideoFrameCallback(existing.vfcId); } catch {}
    }
    const rec = { src, step: 0, probing: true, vfcId: null };
    this._videoFps.set(v, rec);
    let firstT = null, firstF = 0, tries = 0;
    const onFrame = (_now, meta) => {
      rec.vfcId = null;
      if (!v.isConnected || this._videoFps.get(v) !== rec || (v.currentSrc || v.src || '') !== src) { rec.probing = false; return; }
      const mt = meta?.mediaTime, pf = meta?.presentedFrames;
      if (Number.isFinite(mt) && Number.isFinite(pf) && !v.paused && !v.seeking && v.playbackRate <= 1.05) {
        if (firstT === null) { firstT = mt; firstF = pf; }
        else {
          const dt = mt - firstT, df = pf - firstF;
          if (df >= 3 && dt > 0.02 && dt < 1.5) {
            const rawFps = df / dt;
            if (rawFps >= 10 && rawFps <= 144) {
              const std = [23.976, 24, 25, 29.97, 30, 50, 59.94, 60, 120];
              let fps = rawFps;
              for (let i = 0; i < std.length; i++) {
                if (Math.abs(rawFps - std[i]) / std[i] < 0.04) { fps = std[i]; break; }
              }
              rec.step = 1 / fps;
              rec.probing = false;
              return;
            }
          }
          if (dt < 0 || dt > 1.5) { firstT = mt; firstF = pf; }
        }
      } else { firstT = null; }
      if (++tries < 12) rec.vfcId = v.requestVideoFrameCallback(onFrame);
      else rec.probing = false;
    };
    try { rec.vfcId = v.requestVideoFrameCallback(onFrame); } catch { rec.probing = false; }
  }

  stepFrame(dir = 1) {
    const v = this.activeVideo;
    if (!v) return;
    if (v.tagName === 'AUDIO') return this.showToast('🚫 Frame step is for video only');
    if (!v.paused) { v.pause(); this.updatePlayPauseIcon(); }
    const rec = this._videoFps.get(v);
    const curSrc = v.currentSrc || v.src || '';
    const frameDur = (rec && rec.src === curSrc && rec.step > 0) ? rec.step : (1 / 30);
    const step = (dir >= 0 ? 1 : -1) * frameDur;
    const next = this.clampTime((v.currentTime || 0) + step);
    this.seekToTime(v, next);
    const ms = String(Math.floor((next % 1) * 100)).padStart(2, '0');
    this.vibrate(5);
    this.showToast(`🎞️ ${dir >= 0 ? '+1f' : '−1f'} · ${this.formatTime(next)}.${ms}`);
  }

  _isGeckoSentinelPx(r, g, b, a) {
    // Firefox Gecko dom/canvas/TexUnpackBlob.cpp clears failed SurfaceTexture blits to gl->fClearColor(0.2, 0.0, 0.2, 1.0) => RGBA(51, 0, 51, 255)
    return r >= 50 && r <= 52 && g <= 1 && b >= 50 && b <= 52 && a >= 254;
  }

  _classifyPixels(buf, w, h) {
    if (!buf || !w || !h) return { state: 'blank', px: '0,0,0,0' };
    const pts = [0.15, 0.32, 0.5, 0.68, 0.85];
    let opaque = 0, sent = 0;
    const cx = Math.min(w - 1, Math.floor(w * 0.5)), cy = Math.min(h - 1, Math.floor(h * 0.5));
    const ci = (cy * w + cx) * 4;
    const px = `${buf[ci]},${buf[ci + 1]},${buf[ci + 2]},${buf[ci + 3]}`;
    for (let yi = 0; yi < pts.length; yi++) {
      const y = Math.min(h - 1, Math.floor(h * pts[yi]));
      for (let xi = 0; xi < pts.length; xi++) {
        const x = Math.min(w - 1, Math.floor(w * pts[xi]));
        const i = (y * w + x) * 4;
        const a = buf[i + 3];
        if (a > 0) {
          opaque++;
          if (this._isGeckoSentinelPx(buf[i], buf[i + 1], buf[i + 2], a)) sent++;
        }
      }
    }
    if (!opaque) return { state: 'blank', px };
    if (sent === pts.length * pts.length) return { state: 'sentinel', px };
    return { state: 'ok', px };
  }

  _classifyCanvas(ctx, w, h) {
    let opaque = 0, sent = 0, px = '0,0,0,0';
    const pc = document.createElement('canvas');
    pc.width = 8; pc.height = 8;
    const pctx = pc.getContext('2d', { willReadFrequently: true });
    if (pctx && ctx.canvas) {
      pctx.imageSmoothingEnabled = false;
      pctx.drawImage(ctx.canvas, 0, 0, 8, 8);
      const data = pctx.getImageData(0, 0, 8, 8).data;
      const coords = [1, 4, 6];
      for (let yi = 0; yi < 3; yi++) {
        for (let xi = 0; xi < 3; xi++) {
          const i = (coords[yi] * 8 + coords[xi]) * 4;
          const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
          if (yi === 1 && xi === 1) px = `${r},${g},${b},${a}`;
          if (a > 0) {
            opaque++;
            if (this._isGeckoSentinelPx(r, g, b, a)) sent++;
          }
        }
      }
    } else {
      const pts = [0.2, 0.5, 0.8];
      for (let yi = 0; yi < pts.length; yi++) {
        const y = Math.min(h - 1, Math.floor(h * pts[yi]));
        for (let xi = 0; xi < pts.length; xi++) {
          const x = Math.min(w - 1, Math.floor(w * pts[xi]));
          const d = ctx.getImageData(x, y, 1, 1).data;
          if (yi === 1 && xi === 1) px = `${d[0]},${d[1]},${d[2]},${d[3]}`;
          if (d[3] > 0) {
            opaque++;
            if (this._isGeckoSentinelPx(d[0], d[1], d[2], d[3])) sent++;
          }
        }
      }
    }
    if (!opaque) return { state: 'blank', px };
    if (sent === 9) return { state: 'sentinel', px };
    return { state: 'ok', px };
  }

  _pixelsHaveAlpha(buf, w, h) {
    return this._classifyPixels(buf, w, h).state === 'ok';
  }

  _canvasHasPixels(ctx, w, h) {
    return this._classifyCanvas(ctx, w, h).state === 'ok';
  }

  _cleanStreamUrl(raw, isYT) {
    try {
      const u = new URL(raw, location.href);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
      if (/googlevideo\.com$/i.test(u.hostname) && u.pathname.includes('videoplayback')) {
        if (u.searchParams.has('sabr')) return { sabr: true, url: null };
        const mime = (u.searchParams.get('mime') || '').toLowerCase();
        if (!mime.startsWith('video/')) return null;
        const sp = new Set((u.searchParams.get('sparams') || '').split(','));
        for (const k of ['range', 'rn', 'rbuf', 'ump', 'srfvp', 'alr', 'rb']) {
          if (!sp.has(k)) u.searchParams.delete(k);
        }
        return {
          url: u.href,
          mime,
          key: `gv:${u.searchParams.get('id') || ''}|${u.searchParams.get('itag') || ''}`,
          isCross: u.origin !== location.origin
        };
      }
      if (isYT) return null;
      if (/(?:^|[/?&_=-])audio(?:[/?&_=-]|$)|mime=audio/i.test(u.pathname + u.search)) return null;
      if (!/\.(?:mp4|webm|m4v)(?:$)/i.test(u.pathname) && !/mime=video/i.test(u.search)) return null;
      u.searchParams.delete('bytestart');
      u.searchParams.delete('byteend');
      return { url: u.href, mime: '', key: u.origin + u.pathname, isCross: u.origin !== location.origin };
    } catch { return null; }
  }

  _findDetachCloneUrls(v, rawSrc, vw, vh) {
    const candidates = [];
    const seen = new Set();
    const addCand = (url, crossOrigin, tag, key) => {
      if (!url || candidates.length >= 4) return;
      const k = key || url;
      if (seen.has(k)) return;
      seen.add(k);
      candidates.push({ url, crossOrigin, tag });
    };
    if (/^https?:\/\//i.test(rawSrc)) {
      let isCross = false;
      try { isCross = new URL(rawSrc, location.href).origin !== location.origin; } catch {}
      addCand(rawSrc, isCross ? 'anonymous' : null, isCross ? 'cors' : 'clone', rawSrc);
      return { candidates, diag: `cand=${candidates.length}(direct)` };
    }
    if (!rawSrc.startsWith('blob:')) return { candidates, diag: 'cand=0(non-url)' };

    const isYT = this._isYouTubeHost();
    const probeV = document.createElement('video');
    const canPlay = m => {
      if (!m) return true;
      try { return Boolean(probeV.canPlayType(m) || probeV.canPlayType(m.split(';')[0])); } catch { return true; }
    };

    // Source 1: W3C Resource Timing (on-demand scan only when user taps Screenshot — zero background observer overhead)
    const pool = [];
    try {
      const perfEntries = performance.getEntriesByType?.('resource') || [];
      for (let i = 0; i < perfEntries.length; i++) {
        const n = perfEntries[i]?.name;
        if (n) pool.push(n);
      }
    } catch {}
    let gvTotal = 0, gvSabr = 0, perfAdded = 0;
    for (let i = pool.length - 1; i >= 0 && perfAdded < 2; i--) {
      const raw = pool[i];
      if (isYT && /googlevideo\.com\/videoplayback/i.test(raw)) gvTotal++;
      const cleaned = this._cleanStreamUrl(raw, isYT);
      if (!cleaned) continue;
      if (cleaned.sabr) { gvSabr++; continue; }
      if (!canPlay(cleaned.mime)) continue;
      const before = candidates.length;
      addCand(cleaned.url, cleaned.isCross ? 'anonymous' : null, isYT ? 'yt-perf' : 'res', cleaned.key);
      if (candidates.length > before) perfAdded++;
    }

    // Source 2: YouTube Player Response (read-only metadata for active videoId)
    let prUrls = 0, prTotal = 0;
    if (isYT) {
      try {
        const curVid = new URLSearchParams(location.search).get('v')
          || /\/(?:shorts|embed|live)\/([^/?#]+)/.exec(location.pathname)?.[1]
          || '';
        const pw = window.wrappedJSObject || window;
        const mpEl = document.getElementById('movie_player') || document.querySelector('.html5-video-player');
        const mp = mpEl?.wrappedJSObject || mpEl;
        let pr = null;
        try { if (typeof mp?.getPlayerResponse === 'function') pr = mp.getPlayerResponse(); } catch {}
        if (!pr || (curVid && pr?.videoDetails?.videoId && pr.videoDetails.videoId !== curVid)) {
          const initPr = pw?.ytInitialPlayerResponse;
          if (initPr && (!curVid || !initPr?.videoDetails?.videoId || initPr.videoDetails.videoId === curVid)) pr = initPr;
        }
        const sd = pr?.streamingData;
        const targetH = Math.min(vh || 720, 1080);
        const pickBest = (list, preferTarget) => {
          let best = null, bestScore = -1e9;
          if (!list || !list.length) return null;
          for (let i = 0; i < list.length; i++) {
            const f = list[i];
            if (!f) continue;
            const mime = String(f.mimeType || '');
            if (!mime.toLowerCase().startsWith('video/')) continue;
            prTotal++;
            const u = f.url;
            if (typeof u !== 'string' || !u.startsWith('http')) continue;
            prUrls++;
            if (!canPlay(mime)) continue;
            const h = Number(f.height) || 0;
            const mp4Bonus = /video\/mp4/i.test(mime) ? 40 : 0;
            const score = preferTarget
              ? (mp4Bonus - Math.abs(h - targetH) - (h > 1080 ? 500 : 0))
              : (h + mp4Bonus);
            if (score > bestScore) { bestScore = score; best = { url: u, itag: f.itag || '' }; }
          }
          return best;
        };
        const hd = pickBest(sd?.adaptiveFormats, true);
        if (hd) {
          const c = this._cleanStreamUrl(hd.url, true);
          addCand(c?.url || hd.url, 'anonymous', 'yt-hd', c?.key || `pr-hd:${hd.itag}`);
        }
        const prog = pickBest(sd?.formats, false);
        if (prog) {
          const c = this._cleanStreamUrl(prog.url, true);
          addCand(c?.url || prog.url, 'anonymous', 'yt-mp4', c?.key || `pr-mp4:${prog.itag}`);
        }
      } catch {}
    }

    const diag = isYT
      ? `cand=${candidates.length}(perf:${perfAdded},pr:${prUrls}/${prTotal},gv:${gvTotal},sabr:${gvSabr})`
      : `cand=${candidates.length}(res:${perfAdded})`;
    return { candidates, diag };
  }

  _captureVideoViaWebGL(v, vw, vh) {
    const glC = document.createElement('canvas');
    glC.width = 1; glC.height = 1;
    const glOpts = { preserveDrawingBuffer: false, antialias: false, depth: false, stencil: false };
    const gl = glC.getContext('webgl2', glOpts) || glC.getContext('webgl', glOpts);
    if (!gl) return { canvas: null, method: 'no-webgl', glErr: -1, state: 'blank', px: '' };
    const srcC = document.createElement('canvas');
    srcC.width = vw; srcC.height = vh;
    const sctx = srcC.getContext('2d');
    if (!sctx) {
      try { gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch {}
      return { canvas: null, method: 'no-2d', glErr: 0, state: 'blank', px: '' };
    }
    // Allocate ImageData in the page canvas compartment so putImageData passes Firefox WebExtension Xray checks (zero-copy readPixels)
    const imgData = sctx.createImageData(vw, vh);
    const buf = new Uint8Array(imgData.data.buffer, imgData.data.byteOffset, imgData.data.byteLength);
    let tex = null, fb = null, gotPixels = false, method = 'webgl-empty', glErr = 0, state = 'blank', px = '';
    try {
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
      fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) {
        gl.readPixels(0, 0, vw, vh, gl.RGBA, gl.UNSIGNED_BYTE, buf);
        const cls = this._classifyPixels(buf, vw, vh);
        state = cls.state; px = cls.px;
        if (state === 'ok') { gotPixels = true; method = 'webgl-fbo'; }
        else if (state === 'sentinel') { method = 'webgl-gecko-lock'; }
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(fb); fb = null;
      if (!gotPixels && state !== 'sentinel') {
        glC.width = vw; glC.height = vh;
        const vs = gl.createShader(gl.VERTEX_SHADER);
        gl.shaderSource(vs, 'attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,p.y*.5+.5);gl_Position=vec4(p,0.,1.);}');
        gl.compileShader(vs);
        const fs = gl.createShader(gl.FRAGMENT_SHADER);
        gl.shaderSource(fs, 'precision mediump float;varying vec2 u;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,u);}');
        gl.compileShader(fs);
        const prog = gl.createProgram();
        gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog); gl.useProgram(prog);
        const vbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, 'p');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.viewport(0, 0, vw, vh);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.readPixels(0, 0, vw, vh, gl.RGBA, gl.UNSIGNED_BYTE, buf);
        gl.deleteBuffer(vbo); gl.deleteProgram(prog); gl.deleteShader(vs); gl.deleteShader(fs);
        const cls2 = this._classifyPixels(buf, vw, vh);
        state = cls2.state; px = cls2.px;
        if (state === 'ok') { gotPixels = true; method = 'webgl-quad'; }
        else if (state === 'sentinel') { method = 'webgl-gecko-lock'; }
      }
      glErr = gl.getError();
    } finally {
      try { if (fb) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); } } catch {}
      try { if (tex) { gl.bindTexture(gl.TEXTURE_2D, null); gl.deleteTexture(tex); } } catch {}
      try { gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch {}
    }
    if (!gotPixels) return { canvas: null, method, glErr, state, px };
    sctx.putImageData(imgData, 0, 0);
    return { canvas: srcC, method, glErr, state, px };
  }

  takeScreenshot() {
    const v = this.activeVideo;
    if (!v) return;
    if (v.tagName === 'AUDIO') return this.showToast('🚫 Screenshot is for video only');
    const vw = v.videoWidth || 0, vh = v.videoHeight || 0;
    if (v.readyState < 2 || vw < 2 || vh < 2) return this.showToast('⏳ Wait for video frame to load');
    const t0 = performance.now();
    const rawSrc = v.currentSrc || v.src || '';
    const srcType = v.srcObject ? 'srcObj' : (rawSrc.startsWith('blob:') ? 'blob' : (rawSrc ? 'url' : 'none'));
    const reportDiag = (method, ok, glErr = 0, err = '', bytes = 0, extra = '', capW = vw, capH = vh) => {
      this._lastSnapDiag = { method, vw: capW, vh: capH, ok, glErr, err, srcType, bytes, extra, ms: Math.round(performance.now() - t0) };
      this._onSnapDiag?.(this._lastSnapDiag);
    };
    try {
      const { rotation = 0, flipX = false } = this.settings.transform || {};
      const rot = ((rotation % 360) + 360) % 360;
      const swap = rot === 90 || rot === 270;
      const canvas = document.createElement('canvas');
      canvas.width = swap ? vh : vw;
      canvas.height = swap ? vw : vh;
      const ctx = canvas.getContext('2d', { willReadFrequently: true }) || canvas.getContext('2d');
      if (!ctx) { reportDiag('no-2d', false); return this.showToast('⚠️ Screenshot unavailable'); }
      const filterEntries = Object.entries(this.settings.filters || {});
      const filterCss = (filterEntries.length && 'filter' in ctx)
        ? filterEntries.map(([k, val]) => k === 'hue-rotate' ? `hue-rotate(${val}deg)` : `${k}(${val})`).join(' ')
        : '';
      const drawSource = (src, sw = vw, sh = vh) => {
        const cw = swap ? sh : sw, ch = swap ? sw : sh;
        if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        if (filterCss) ctx.filter = filterCss;
        ctx.translate(canvas.width / 2, canvas.height / 2);
        if (rot) ctx.rotate((rot * Math.PI) / 180);
        if (flipX) ctx.scale(-1, 1);
        ctx.drawImage(src, -sw / 2, -sh / 2, sw, sh);
        ctx.restore();
      };
      const host = (location.hostname || 'video').replace(/[^a-z0-9.-]/gi, '_').slice(0, 32);
      const tSec = Math.floor(v.currentTime || 0);
      const fname = `ovc-${host}-${String(Math.floor(tSec / 60)).padStart(2, '0')}m${String(tSec % 60).padStart(2, '0')}s.png`;
      const exportPng = (method, glErr = 0, extra = '', capW = vw, capH = vh) => {
        canvas.toBlob(blob => {
          if (!blob) {
            reportDiag(method, false, glErr, 'null-blob', 0, extra, capW, capH);
            this.showToast('⚠️ Screenshot blocked by site CORS/DRM');
            return;
          }
          try {
            const url = URL.createObjectURL(blob);
            // Click a detached <a> so host SPA routers (e.g. m.youtube.com document/body click listeners) can never hijack or navigate away
            const a = document.createElement('a');
            a.rel = 'noopener';
            a.href = url;
            a.download = fname;
            a.click();
            setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 60000);
            reportDiag(method, true, glErr, '', blob.size || 0, extra, capW, capH);
            this.vibrate(8);
            this.showToast('📸 Screenshot saved!');
          } catch (ex) {
            reportDiag(method, false, glErr, ex?.name || 'dl-err', 0, extra, capW, capH);
            this.showToast('⚠️ Screenshot download failed');
          }
        }, 'image/png');
      };

      const captureSync = (targetV, pfx = '') => {
        const sw = targetV.videoWidth || vw, sh = targetV.videoHeight || vh;
        // Stage 1: Fast native Canvas2D drawImage
        try {
          drawSource(targetV, sw, sh);
          const c1 = this._classifyCanvas(ctx, canvas.width, canvas.height);
          if (c1.state === 'ok') return { ok: true, method: pfx + '2d', glErr: 0, px: c1.px, sw, sh };
        } catch (s1Err) {
          if (s1Err?.name === 'SecurityError') throw s1Err;
        }
        // Stage 2: WebGL RGBA texImage2D rescue (fixes Firefox Android Bug 1526207 SurfaceTexture blank canvas)
        const glRes = this._captureVideoViaWebGL(targetV, sw, sh);
        if (glRes.canvas) {
          drawSource(glRes.canvas, sw, sh);
          const c2 = this._classifyCanvas(ctx, canvas.width, canvas.height);
          if (c2.state === 'ok') return { ok: true, method: pfx + glRes.method, glErr: glRes.glErr, px: glRes.px || c2.px, sw, sh };
        }
        return { ok: false, method: pfx + glRes.method, glErr: glRes.glErr, state: glRes.state, px: glRes.px, sw, sh };
      };

      const tryStage4DetachClone = (baseMethod, baseGlErr, baseReason, basePx = '') => {
        if (v.mediaKeys || this._snapCloning) {
          reportDiag(baseMethod, false, baseGlErr, baseReason, 0, basePx ? `px=${basePx}` : '');
          this.showToast('⚠️ Screenshot blocked by browser/DRM');
          return;
        }
        const { candidates, diag: candDiag } = this._findDetachCloneUrls(v, rawSrc, vw, vh);
        if (!candidates.length) {
          const errTag = baseReason === 'gecko-lock' ? 'gecko-lock-no-url' : baseReason;
          reportDiag(baseMethod, false, baseGlErr, errTag, 0, `${candDiag}${basePx ? ' px=' + basePx : ''}`);
          this.showToast(baseReason === 'gecko-lock' ? '⚠️ Firefox Android blocked HW video frame' : '⚠️ Screenshot blocked by browser/DRM');
          return;
        }

        this._snapCloning = true;
        this.showToast('⏳ Capturing frame...', 2200);
        const targetT = Number.isFinite(v.currentTime) && v.currentTime > 0.05 ? v.currentTime : 0;
        const perTimeout = candidates.length > 1 ? 3500 : 4500;
        let lastErr = baseReason;

        const runCandidate = idx => {
          if (idx >= candidates.length) {
            this._snapCloning = false;
            reportDiag(baseMethod, false, baseGlErr, lastErr, 0, `${candDiag}${basePx ? ' px=' + basePx : ''}`);
            this.showToast(baseReason === 'gecko-lock' ? '⚠️ Firefox Android blocked HW video frame' : '⚠️ Screenshot blocked by site CORS/DRM');
            return;
          }
          const cand = candidates[idx];
          const tv = document.createElement('video');
          tv.dataset.mvcSnapClone = '1';
          if (cand.crossOrigin) tv.crossOrigin = cand.crossOrigin;
          tv.muted = true;
          tv.playsInline = true;
          tv.preload = 'auto';
          const tvAc = new AbortController();
          let readyAc = null, settled = false, nudging = false, timer = null, nudgeTimer = null, nudgeVfcId = null;
          const cleanupTv = () => {
            clearTimeout(timer);
            clearTimeout(nudgeTimer);
            if (nudgeVfcId != null && typeof tv.cancelVideoFrameCallback === 'function') {
              try { tv.cancelVideoFrameCallback(nudgeVfcId); } catch {}
              nudgeVfcId = null;
            }
            readyAc?.abort(); readyAc = null;
            tvAc.abort();
            try { tv.pause(); tv.removeAttribute('src'); tv.load(); } catch {}
          };
          const failOne = reason => {
            if (settled) return;
            settled = true;
            lastErr = reason;
            cleanupTv();
            runCandidate(idx + 1);
          };
          const attemptCapture = (nudged = false) => {
            if (settled || (nudging && !nudged)) return;
            if (tv.readyState < 2 || (tv.videoWidth || 0) < 2 || (tv.videoHeight || 0) < 2) {
              readyAc?.abort();
              readyAc = new AbortController();
              const onReady = () => { readyAc?.abort(); readyAc = null; attemptCapture(nudged); };
              tv.addEventListener('loadeddata', onReady, { once: true, signal: readyAc.signal });
              tv.addEventListener('canplay', onReady, { once: true, signal: readyAc.signal });
              return;
            }
            readyAc?.abort(); readyAc = null;
            try {
              const r = captureSync(tv, `${cand.tag}-`);
              if (r.ok) {
                settled = true;
                this._snapCloning = false;
                cleanupTv();
                exportPng(r.method, r.glErr, `px=${r.px} ${candDiag}`, r.sw, r.sh);
                return;
              }
              if (r.state === 'blank' && !nudged) {
                nudging = true;
                let nudgeDone = false;
                const finishNudge = () => {
                  if (nudgeDone || settled) return;
                  nudgeDone = true;
                  clearTimeout(nudgeTimer); nudgeTimer = null;
                  if (nudgeVfcId != null && typeof tv.cancelVideoFrameCallback === 'function') {
                    try { tv.cancelVideoFrameCallback(nudgeVfcId); } catch {}
                    nudgeVfcId = null;
                  }
                  try { tv.pause(); } catch {}
                  attemptCapture(true);
                };
                // Brief muted decode nudge on detached video so Android MediaCodec outputs the seeked frame
                try {
                  if (typeof tv.requestVideoFrameCallback === 'function') nudgeVfcId = tv.requestVideoFrameCallback(finishNudge);
                  const p = tv.play();
                  if (p?.catch) p.catch(() => {});
                } catch {}
                nudgeTimer = setTimeout(finishNudge, 140);
                return;
              }
              failOne(r.state === 'sentinel' ? 'clone-gecko-lock' : 'clone-blank');
            } catch (cex) {
              failOne(cex?.name || 'clone-err');
            }
          };

          timer = setTimeout(() => failOne('clone-timeout'), perTimeout);
          tv.addEventListener('error', () => failOne('clone-load-err'), { once: true, signal: tvAc.signal });
          tv.addEventListener('loadedmetadata', () => {
            if (settled) return;
            if ((tv.videoWidth || 0) < 2 || (tv.videoHeight || 0) < 2) {
              failOne('audio-only');
              return;
            }
            if (targetT > 0) {
              try {
                const dur = Number.isFinite(tv.duration) && tv.duration > 0.1 ? tv.duration - 0.05 : targetT;
                tv.addEventListener('seeked', () => attemptCapture(false), { once: true, signal: tvAc.signal });
                tv.currentTime = Math.min(targetT, Math.max(0, dur));
              } catch { attemptCapture(false); }
            } else {
              attemptCapture(false);
            }
          }, { once: true, signal: tvAc.signal });
          tv.src = cand.url;
        };

        runCandidate(0);
      };

      // Direct capture on active video: Stage 1 (2D) -> Stage 2 (WebGL) -> Stage 3 (ImageBitmap) -> Stage 4 (Detached Offscreen Clone)
      let res = null;
      try {
        res = captureSync(v, '');
      } catch (ex) {
        if (ex?.name === 'SecurityError') {
          tryStage4DetachClone('cors-err', 0, 'SecurityError', '');
          return;
        }
        throw ex;
      }
      if (res.ok) {
        exportPng(res.method, res.glErr, res.px ? `px=${res.px}` : '', res.sw, res.sh);
        return;
      }

      // Stage 3: Async createImageBitmap fallback (skip if Stage 2 already hit Gecko SurfaceTexture lock -> go straight to Stage 4)
      if (res.state !== 'sentinel' && typeof createImageBitmap === 'function') {
        createImageBitmap(v).then(bmp => {
          try {
            try { drawSource(bmp, res.sw, res.sh); }
            finally { try { bmp.close?.(); } catch {} }
            const c3 = this._classifyCanvas(ctx, canvas.width, canvas.height);
            if (c3.state === 'ok') {
              exportPng('bitmap', res.glErr, `px=${c3.px}`, res.sw, res.sh);
              return;
            }
            tryStage4DetachClone(res.method + '+bmp-empty', res.glErr, c3.state === 'sentinel' ? 'gecko-lock' : 'blank-frame', c3.px);
          } catch (ex) {
            tryStage4DetachClone('bitmap', res.glErr, ex?.name || 'bmp-err', res.px);
          }
        }, ex => {
          tryStage4DetachClone(res.method + '+bmp-rej', res.glErr, ex?.name || 'bmp-rej', res.px);
        });
        return;
      }

      tryStage4DetachClone(res.method, res.glErr, res.state === 'sentinel' ? 'gecko-lock' : 'blank-frame', res.px);
    } catch (ex) {
      const eMsg = ex?.message ? `${ex.name || 'Err'}:${String(ex.message).slice(0, 48)}` : (ex?.name || 'SecurityError');
      reportDiag('err', false, 0, eMsg);
      this.showToast('⚠️ Screenshot blocked by site CORS/DRM');
    }
  }

  updateSkipButtonText() {
    const rw = `Rewind ${this.settings.skipSeconds}s (Z / ←)`, fw = `Forward ${this.settings.skipSeconds}s (X / →)`;
    this.ui.rewindBtn.title = rw; this.ui.rewindBtn.setAttribute('aria-label', rw);
    this.ui.forwardBtn.title = fw; this.ui.forwardBtn.setAttribute('aria-label', fw);
  }

  isControllerOrMenuTarget(t) {
    if (!t || !(t instanceof Node)) return false;
    return Boolean(
      this.ui.wrap?.contains(t) || this.ui.settingsMenu?.contains(t) ||
      this.ui.speedMenu?.contains(t) || this.ui.skipMenu?.contains(t) ||
      this.ui.backdrop?.contains(t)
    );
  }

  isNativeVolumeControl(t, isTouch = false) {
    if (!t || !(t instanceof Element) || this.isControllerOrMenuTarget(t)) return false;
    if (!isTouch && t === this.activeVideo && this.activeVideo.controls) return true;
    if (t.closest('[class*="mute" i], [aria-label*="mute" i], [title*="mute" i]')) return false;
    const sl = t.closest('input[type="range"], [role="slider"], .ytp-volume-panel, .ytp-volume-slider, [class*="volume-slider" i], [class*="volumeslider" i], [class*="volume_slider" i], [class*="volume-bar" i], [class*="volumebar" i], [class*="volume-track" i], [class*="volume-range" i]');
    if (!sl) return false;
    return Boolean(
      sl.matches('.ytp-volume-panel, .ytp-volume-slider, [class*="volume" i], [id*="volume" i], [aria-label*="volume" i], [title*="volume" i], [aria-label*="sound" i]') ||
      sl.closest('[class*="volume" i], [id*="volume" i], [aria-label*="volume" i], [title*="volume" i], [aria-label*="sound" i]')
    );
  }

  bindDockBtn(btn, { onTap, holdDelay, onHold, onHoldEnd }) {
    let down = null, timer = null, ac = null, lastTapAt = 0;
    const cleanup = () => {
      clearTimeout(timer); timer = null;
      btn.classList.remove('mvc-pressed');
      ac?.abort(); ac = null;
      if (this._abortGesture === cancelPending) this._abortGesture = null;
    };
    const cancelPending = () => {
      if (!down) return;
      const wasHeld = down.held; down = null; cleanup();
      if (wasHeld) {
        onHoldEnd?.();
        this.suppressTapUntil = Date.now() + 140;
        if (this.mode === 'hold') this.mode = 'idle';
      }
    };
    const onUp = e => {
      if (!down || e.pointerId !== down.id) return;
      const d = down; down = null; cleanup();
      if (d.held) {
        onHoldEnd?.(e);
        this.suppressTapUntil = Date.now() + 140;
        if (this.mode === 'hold') this.mode = 'idle';
        return;
      }
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (this.mode === 'idle' && Date.now() >= this.suppressTapUntil && dx * dx + dy * dy <= 324) {
        const now = Date.now();
        if (now - lastTapAt >= 55) { lastTapAt = now; onTap(e); }
      }
    };
    const onCancel = e => { if (down && (e.pointerId === undefined || e.pointerId === down.id)) cancelPending(); };
    btn.addEventListener('pointerdown', e => {
      if ((e.pointerType === 'mouse' && e.button !== 0) || this.mode !== 'idle') return;
      this.abortActiveGesture();
      down = { id: e.pointerId, x: e.clientX, y: e.clientY, held: false };
      this._abortGesture = cancelPending;
      btn.classList.add('mvc-pressed');
      ac = new AbortController();
      const opt = { capture: true, signal: ac.signal };
      window.addEventListener('pointerup', onUp, opt);
      window.addEventListener('pointercancel', onCancel, opt);
      if (onHold) {
        timer = setTimeout(() => {
          if (!down || this.mode !== 'idle') return;
          down.held = true; this.mode = 'hold';
          btn.classList.remove('mvc-pressed');
          this.pulseBtn(btn);
          onHold();
        }, typeof holdDelay === 'function' ? holdDelay() : holdDelay);
      }
    });
    btn.onclick = e => {
      e.stopPropagation();
      if (e.detail === 0 && this.mode === 'idle' && Date.now() >= this.suppressTapUntil) onTap(e);
    };
  }

  attachEventListeners() {
    const isMenuInp = m => {
      let ae = document.activeElement, sr;
      for (let d = 0; ae && (sr = this._getSR(ae))?.activeElement && d < 12; d++) ae = sr.activeElement;
      return Boolean(ae && m?.contains(ae) && (ae.tagName === 'INPUT' || ae.tagName === 'SELECT' || ae.tagName === 'TEXTAREA'));
    };
    const onResize = () => {
      this._panelMeasured = false;
      this._bodyStaticCache.time = 0;
      this._pinCache = null;
      if (this.activeVideo && this.currentScrollParent && this.currentScrollParent !== window) {
        this._innerHasSticky = this._hasStickyInsideScroller(this.activeVideo, this.currentScrollParent);
      }
      if (this.activeVideo && !this.dragData?.isDragging && !this.isGliding) this.positionOnVideo();
      const place = (m, anchor) => {
        if (m?.style.display !== 'flex') return false;
        this.placeMenu(m, anchor, isMenuInp(m) ? (m._mvcOpenAbove ?? null) : null);
        return true;
      };
      if (!place(this.ui.speedMenu, this.ui.speedBtn) && !place(this.ui.settingsMenu, this.ui.settingsBtn)) place(this.ui.skipMenu, this.ui.panel);
      if (this.ui.toast?.classList.contains('mvc-toast-on')) this._syncToastBottom();
    };
    window.addEventListener('resize', onResize, PAS);
    window.addEventListener('scroll', e => { if (this.activeVideo) this.onScrollChange(e); }, PAS);
    if ('onscrollend' in window) window.addEventListener('scrollend', this.boundScrollEndHandler, PAS);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', onResize, PAS);
      window.visualViewport.addEventListener('scroll', e => { if (this.activeVideo) this.onScrollChange(e); if (this.ui.toast?.classList.contains('mvc-toast-on')) this._syncToastBottom(); }, PAS);
    }
    const fsEv = 'onfullscreenchange' in document ? 'fullscreenchange' : 'webkitfullscreenchange';
    document.addEventListener(fsEv, () => { this.onFullScreenChange(); setTimeout(() => this.guardianCheck(), 400); }, PAS);
    window.addEventListener('blur', e => {
      if (e.target === window) { this.abortActiveGesture(); this._endNativeTempHold(); }
    }, PAS);
    window.addEventListener('pagehide', () => {
      this._flushPendingSaves();
      this.abortActiveGesture(); this._endNativeTempHold();
    }, PAS);
    window.addEventListener('click', e => {
      if (!e.isTrusted) return;
      const tgt = e.composedPath?.()[0] || e.target;
      if (!this.isControllerOrMenuTarget(tgt)) this._arb.classifier.observeClick(e, this._resolveGestureMedia(e));
    }, CAP);
    window.addEventListener('pointerdown', e => {
      const tgt = e.composedPath?.()[0] || e.target;
      const own = this.isControllerOrMenuTarget(tgt);
      if (e.pointerType === 'touch') {
        if (own || this.mode !== 'idle') this.touchSwipeData.tracking = false;
        else { this.touchSwipeData.tracking = true; this.touchSwipeData.startX = e.clientX; this.touchSwipeData.startY = e.clientY; }
      }
      if (!e.isTrusted) return;
      if (!own) {
        const tap = { x: e.clientX, y: e.clientY, time: Date.now(), moved: false };
        this._pendingTap = tap; this.lastUserTap = tap;
        if (e.pointerType !== 'mouse' || e.button === 0) {
          this._arb.classifier.observePointerDown(e, this._resolveGestureMedia(e));
        }
      }
      if (this.activeVideo) {
        this.lastRealUserEvent = Date.now();
        this.showUI(true);
        if (!own && this.isNativeVolumeControl(tgt, e.pointerType === 'touch')) { this._isDraggingSiteVol = true; this._allowSiteVolUntil = Date.now() + 600; }
      }
    }, CAP);
    window.addEventListener('touchstart', e => {
      if (!e.isTrusted) return;
      const tgt = e.composedPath?.()[0] || e.target;
      const own = this.isControllerOrMenuTarget(tgt);
      if (!own) this._arb.classifier.observeInput(e);
      const t = e.touches?.[0];
      if (!own && t) {
        const now = Date.now();
        if (this.mode === 'idle' && !this.touchSwipeData.tracking) {
          this.touchSwipeData.tracking = true; this.touchSwipeData.startX = t.clientX; this.touchSwipeData.startY = t.clientY;
        }
        if (!this._pendingTap || now - this._pendingTap.time > 40) {
          const tap = { x: t.clientX, y: t.clientY, time: now, moved: false };
          this.lastUserTap = tap; this._touchTap = tap;
        } else this._touchTap = null;
      } else this._touchTap = null;
      if (this.activeVideo) {
        this.lastRealUserEvent = Date.now();
        this.showUI(true);
        if (!own && this.isNativeVolumeControl(tgt, true)) this._allowSiteVolUntil = Date.now() + 600;
      }
    }, CAP);
    window.addEventListener('keydown', e => {
      if (!e.isTrusted || !this.activeVideo) return;
      const tgt = e.composedPath?.()[0] || e.target;
      if (this._isEditable(tgt, e.key) || this._isEditableFocused(e.key)) return;
      if (!e.ctrlKey && !e.altKey && !e.metaKey) this._arb.classifier.observeUnhandledKey(e);
      else this._arb.classifier.observeInput(e);
      if (e.key === 'Control' || e.key === 'Shift' || e.key === 'Alt' || e.key === 'Meta') return;
      this.lastRealUserEvent = Date.now(); this.showUI(true);
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        if (!this.isCurrentVideoReels) this._allowSiteVolUntil = Date.now() + 450;
        else if (this.isCurrentVideoReels && !this.isPageSwiping && !this.isGliding && this.mode === 'idle' && !this.anyMenuOpen()) {
          const now = performance.now();
          if (now - this._lastWheelGlide >= 120) { this._lastWheelGlide = now; this.startPostSwipeGlideTracker(); }
        }
      }
    }, CAP);
    window.addEventListener('keyup', e => {
      if (!e.isTrusted) return;
      const releasedMedia = this._arb.classifier.observeKeyEnd(e);
      if (releasedMedia) this._arb.noteTemporaryOverrideEnd(releasedMedia);
    }, CAP);
    window.addEventListener('pointermove', e => {
      if (this.dragData.isDragging) return;
      if (e.isTrusted) {
        if (e.pointerType === 'mouse' && e.buttons === 0 && this._arb.classifier.hasActiveMousePointer()) {
          this._arb.classifier.releaseStuckMousePointers(e.timeStamp).forEach(m => this._arb.noteTemporaryOverrideEnd(m));
        }
        const tgt = e.composedPath?.()[0] || e.target;
        if (!this.isControllerOrMenuTarget(tgt)) this._arb.classifier.observeInput(e);
      }
      const pt = this._pendingTap;
      if (pt && !pt.moved) { const dx = e.clientX - pt.x, dy = e.clientY - pt.y; if (dx * dx + dy * dy > 144) pt.moved = true; }
    }, CAP);
    window.addEventListener('touchmove', e => {
      const tt = this._touchTap, t0 = e.touches?.[0];
      if (tt && !tt.moved && t0) { const dx = t0.clientX - tt.x, dy = t0.clientY - tt.y; if (dx * dx + dy * dy > 144) tt.moved = true; }
      if (this.mode !== 'idle') { this.touchSwipeData.tracking = false; this.isPageSwiping = false; return; }
      const tgt = e.composedPath?.()[0] || e.target;
      if (this.isControllerOrMenuTarget(tgt)) return;
      if (!this.isPageSwiping) {
        if (!this.touchSwipeData.tracking) return;
        if (t0) { const dx = t0.clientX - this.touchSwipeData.startX, dy = t0.clientY - this.touchSwipeData.startY; if (dx * dx + dy * dy < C.DRAG_PX * C.DRAG_PX) return; }
        this.isPageSwiping = true; this.isGliding = false;
        cancelAnimationFrame(this.timers.glideRaf);
      }
      if (this.activeVideo && !this.canSkipInnerScrollerPositioning()) this.throttledPositionOnVideo();
    }, CAP);
    const finishSwipe = e => {
      if (e.type === 'touchend' || e.type === 'touchcancel') {
        if (e.touches?.length > 0) return;
        const tt = this._touchTap; this._touchTap = null;
        if (e.type === 'touchend' && e.isTrusted && tt && !tt.moved && !this.isPageSwiping && this.mode === 'idle' && Date.now() - tt.time < 550) {
          const ct = e.changedTouches?.[0];
          if (ct) {
            const dx = ct.clientX - tt.x, dy = ct.clientY - tt.y;
            if (dx * dx + dy * dy <= 144) this.focusVideoAtTap(ct.clientX, ct.clientY);
          }
        }
      }
      this.touchSwipeData.tracking = false;
      const tgt = e.composedPath?.()[0] || e.target;
      if (this.isControllerOrMenuTarget(tgt) || this.mode !== 'idle' || Date.now() < this.suppressTapUntil) return;
      if (this.isPageSwiping || (this.needsSlideSettle && !this.isGliding)) {
        const now = performance.now();
        this.isPageSwiping = false;
        if (this.isGliding && now - this.touchSwipeData.lastEndTime < 80) return;
        this.touchSwipeData.lastEndTime = now;
        if (this.activeVideo || this.visibleVideos.size > 0) this.startPostSwipeGlideTracker();
      }
    };
    const onPointerEnd = e => {
      if (this._isDraggingSiteVol) { this._isDraggingSiteVol = false; this._allowSiteVolUntil = Date.now() + 400; }
      const tap = this._pendingTap; this._pendingTap = null; this._touchTap = null;
      if (e.type === 'pointerup' && e.isTrusted && tap && !tap.moved && Date.now() - tap.time < 550) {
        const dx = e.clientX - tap.x, dy = e.clientY - tap.y;
        if (dx * dx + dy * dy <= 144) this.focusVideoAtTap(e.clientX, e.clientY);
      }
      if (e.isTrusted) {
        const released = this._arb.classifier.observePointerEnd(e);
        released.forEach(m => this._arb.noteTemporaryOverrideEnd(m));
      }
      if (e.pointerType === 'touch' || e.type === 'pointercancel') finishSwipe(e);
    };
    window.addEventListener('pointerup', onPointerEnd, CAP);
    window.addEventListener('pointercancel', onPointerEnd, CAP);
    window.addEventListener('touchend', finishSwipe, CAP);
    window.addEventListener('touchcancel', finishSwipe, CAP);
    window.addEventListener('wheel', e => {
      const tgt = e.composedPath?.()[0] || e.target;
      if (e.isTrusted && this.activeVideo && this.isNativeVolumeControl(tgt)) this._allowSiteVolUntil = Date.now() + 450;
      if (this.isCurrentVideoReels && !this.isPageSwiping && !this.isGliding && this.mode === 'idle' && Math.abs(e.deltaY) >= 4 && !this.isControllerOrMenuTarget(tgt) && !this._isEditable(tgt)) {
        const now = performance.now();
        if (now - this._lastWheelGlide >= 120) { this._lastWheelGlide = now; this.startPostSwipeGlideTracker(); }
      }
    }, CAP);
    window.addEventListener('keydown', e => this.handleKeyDown(e), { capture: false });
    let bdId = null;
    ['touchstart', 'touchend'].forEach(ev => this.ui.backdrop.addEventListener(ev, e => { if (e.cancelable) e.preventDefault(); e.stopPropagation(); }, { passive: false }));
    this.ui.backdrop.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button !== 0) return; e.stopPropagation(); bdId = e.pointerId; });
    this.ui.backdrop.addEventListener('pointerup', e => {
      e.stopPropagation();
      if (bdId !== e.pointerId) return;
      bdId = null; this.hideAllMenus();
      if (e.pointerType !== 'touch') this.swallowNextClick(120, true);
    });
    this.ui.backdrop.addEventListener('pointercancel', () => { bdId = null; });
    this.ui.backdrop.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (bdId !== null) { bdId = null; this.hideAllMenus(); } });
    this.attachPanelDragListeners();
    const openQuickSkip = dir => {
      this.hideAllMenus();
      this.longPressDirection = dir;
      this.ensureSkipMenu(); this.updateSkipMenuDirection(dir);
      const sm = this.ui.skipMenu;
      sm._mvcPointerDownSeen = false; sm._mvcOpenedAt = performance.now();
      sm.style.visibility = 'hidden'; sm.style.left = '0px'; sm.style.top = '0px'; sm.style.display = 'flex';
      this.placeMenu(sm, this.ui.panel);
      sm.style.visibility = '';
      this.vibrate(10); this.showBackdrop(); this.clr('hide');
    };
    this.bindDockBtn(this.ui.rewindBtn, { onTap: () => { this.showUI(true); this.doSkip(-1); }, holdDelay: () => C.HOLD_MS, onHold: () => openQuickSkip(-1) });
    this.bindDockBtn(this.ui.forwardBtn, { onTap: () => { this.showUI(true); this.doSkip(1); }, holdDelay: () => C.HOLD_MS, onHold: () => openQuickSkip(1) });
    this.bindDockBtn(this.ui.playPauseBtn, { onTap: () => { this.showUI(true); this.handlePlayPauseClick(); }, holdDelay: () => C.HOLD_MS + 40, onHold: () => this.resetToDefaultCorner() });
    this.bindDockBtn(this.ui.speedBtn, {
      onTap: () => { this.ensureSpeedMenu(); this.highlightActiveSpeedInMenu(); this.toggleMenu(this.ui.speedMenu, this.ui.speedBtn); },
      holdDelay: () => C.HOLD_MS,
      onHold: () => {
        if (!this.activeVideo) return;
        if (this.anyMenuOpen() && this.ui.speedMenu?.style.display !== 'flex') this.hideAllMenus();
        const next = this.toggleCrossSpeed(1.0, this.settings.preferredSpeed || 1.8, true);
        this.highlightActiveSpeedInMenu();
        this.showToast(`↺ Speed: ${next.toFixed(2)}×`);
        this.vibrate(C.HOLD_VIBRATE);
      }
    });
    this.ui.speedBtn.addEventListener('wheel', e => {
      if (e.ctrlKey || e.metaKey || !this.activeVideo || this.mode !== 'idle') return;
      e.preventDefault(); e.stopPropagation();
      const step = e.shiftKey ? 0.1 : 0.05;
      const dir = e.deltaY < 0 ? 1 : (e.deltaY > 0 ? -1 : 0);
      if (!dir) return;
      const n = this._stepSpeed(this.activeVideo.playbackRate, dir * step);
      this.setVideoRate(this.activeVideo, n, true);
      this.updateSpeedDisplay(); this.highlightActiveSpeedInMenu();
      this.showUI(true);
      this.showToast(`🖱️ Speed: ${n.toFixed(2)}×`);
    }, { passive: false });
    let preRate = 1.0;
    this.bindDockBtn(this.ui.settingsBtn, {
      onTap: () => { this.ensureSettingsMenu(); this.toggleMenu(this.ui.settingsMenu, this.ui.settingsBtn); },
      holdDelay: () => C.HOLD_MS + 40,
      onHold: () => {
        if (!this.activeVideo) return;
        if (this.anyMenuOpen() && this.ui.speedMenu?.style.display !== 'flex') this.hideAllMenus();
        this.isTempSpeedBoost = true; preRate = this.activeVideo.playbackRate;
        const boostRate = preRate >= 1.95 ? Math.min(16, Math.round(preRate * 1.5 * 100) / 100) : 2.0;
        this.setVideoRate(this.activeVideo, boostRate, false, false);
        this.updateSpeedDisplay(); this.highlightActiveSpeedInMenu();
        this.showToast(`⚡ ${boostRate.toFixed(2)}x Hold Boost`); this.vibrate(14);
        this.ui.settingsBtn.style.transform = 'scale(0.88)'; this.ui.settingsBtn.style.color = '#ffd60a';
      },
      onHoldEnd: e => {
        if (!this.isTempSpeedBoost || !this.activeVideo) return;
        if (e?.cancelable) e.preventDefault();
        this.isTempSpeedBoost = false;
        this.setVideoRate(this.activeVideo, preRate, false, false);
        this.updateSpeedDisplay(); this.highlightActiveSpeedInMenu(); this.showToast(`✨ Restored ${preRate.toFixed(2)}x`);
        this.ui.settingsBtn.style.transform = ''; this.ui.settingsBtn.style.color = '';
      }
    });
  }

  handleKeyDown(e) {
    if (this._siteDisabled) return;
    if (e.key === 'Escape' && !e.defaultPrevented && this.anyMenuOpen()) {
      e.preventDefault(); this._arb.classifier.retractHandledKey(e); this.hideAllMenus(); return;
    }
    if (!this.settings.keyboardShortcuts || !this.activeVideo || e.defaultPrevented || e.isComposing || (e.key === 'Unidentified' && !e.code) || e.key === 'Process' || e.key === 'Dead' || e.ctrlKey || e.altKey || e.metaKey) return;
    const t = e.composedPath?.()[0] || e.target;
    if (this._isEditable(t, e.key) || this._isEditableFocused(e.key)) return;
    const sig = `${e.code || e.key}:${e.timeStamp}`;
    if (sig === this._lastKeySig) return;
    const k = e.key.toLowerCase(), c = e.code, ascii = /^[\x20-\x7e]$/.test(e.key), isYT = this._isYouTubeHost();
    const matchKey = (ch, code) => ascii ? k === ch : c === code;
    if (e.shiftKey) {
      if (matchKey('s', 'KeyS')) {
        this._lastKeySig = sig;
        e.preventDefault(); this.takeScreenshot(); this.flashPillBriefly();
        this._arb.classifier.retractHandledKey(e);
      } else if (matchKey('o', 'KeyO') && this.ui.settingsBtn) {
        this._lastKeySig = sig;
        e.preventDefault(); this.ensureSettingsMenu(); this.toggleMenu(this.ui.settingsMenu, this.ui.settingsBtn);
        this._arb.classifier.retractHandledKey(e);
      }
      return;
    }
    this._lastKeySig = sig;
    let handled = true;
    if (k === '[' || matchKey('s', 'KeyS') || (!ascii && c === 'BracketLeft')) {
      e.preventDefault();
      const n = this._stepSpeed(this.activeVideo.playbackRate, -0.1);
      this.setVideoRate(this.activeVideo, n, true, true, !e.repeat); this.updateSpeedDisplay(); this.highlightActiveSpeedInMenu(); this.flashPillBriefly(); this.showToast(`⏪ Speed: ${n.toFixed(2)}x`);
    } else if (k === ']' || matchKey('d', 'KeyD') || (!ascii && c === 'BracketRight')) {
      e.preventDefault();
      const n = this._stepSpeed(this.activeVideo.playbackRate, 0.1);
      this.setVideoRate(this.activeVideo, n, true, true, !e.repeat); this.updateSpeedDisplay(); this.highlightActiveSpeedInMenu(); this.flashPillBriefly(); this.showToast(`⏩ Speed: ${n.toFixed(2)}x`);
    } else if (k === '\\' || matchKey('r', 'KeyR') || (!ascii && c === 'Backslash')) {
      e.preventDefault();
      const n = this.toggleCrossSpeed(1.0, this.settings.preferredSpeed || 1.8, !e.repeat);
      this.flashPillBriefly(); this.showToast(`↺ Speed: ${n.toFixed(2)}x`);
    } else if (matchKey('g', 'KeyG')) {
      e.preventDefault();
      const n = this.toggleCrossSpeed(this.settings.preferredSpeed || 1.8, 1.0, !e.repeat);
      this.flashPillBriefly(); this.showToast(`⚡ Speed: ${n.toFixed(2)}x`);
    } else if (matchKey('z', 'KeyZ') || (!isYT && e.key === 'ArrowLeft')) {
      e.preventDefault(); this.doSkip(-1); this.flashPillBriefly(); this.showToast(`−${this.settings.skipSeconds}s`);
    } else if (matchKey('x', 'KeyX') || (!isYT && e.key === 'ArrowRight')) {
      e.preventDefault(); this.doSkip(1); this.flashPillBriefly(); this.showToast(`+${this.settings.skipSeconds}s`);
    } else if (!isYT && (k === ',' || (!ascii && c === 'Comma'))) {
      e.preventDefault(); this.stepFrame(-1); this.flashPillBriefly();
    } else if (!isYT && (k === '.' || (!ascii && c === 'Period'))) {
      e.preventDefault(); this.stepFrame(1); this.flashPillBriefly();
    } else if (k === ';' || (!ascii && c === 'Semicolon')) {
      e.preventDefault(); this.setTimeMarker(); this.flashPillBriefly();
    } else if (k === "'" || (!ascii && c === 'Quote')) {
      e.preventDefault(); this.jumpToMarker(); this.flashPillBriefly();
    } else if (!isYT && (e.key === ' ' || c === 'Space') && (!t || t === document.body || t === this.activeVideo || this.ui.wrap?.contains(t))) {
      e.preventDefault(); this.handlePlayPauseClick();
    } else if (matchKey('p', 'KeyP')) {
      e.preventDefault(); this.togglePiP();
    } else if ((matchKey('h', 'KeyH') || matchKey('v', 'KeyV')) && this.ui.wrap) {
      e.preventDefault();
      this.togglePillVisibility();
    } else {
      handled = false;
    }
    if (handled) this._arb.classifier.retractHandledKey(e);
  }

  setWrapPosition(x, y) {
    if (!this.ui.wrap) return;
    const rx = Math.round(x), ry = Math.round(y);
    if (this.hasSetWrapPos && rx === this.currentPos.x && ry === this.currentPos.y) return;
    this.currentPos.x = rx; this.currentPos.y = ry; this.hasSetWrapPos = true;
    this.ui.wrap.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
  }

  _topLayerSelector() {
    if (this._tlSel === null) {
      let pop = false;
      try { pop = typeof CSS?.supports === 'function' && CSS.supports('selector(:popover-open)'); } catch {}
      this._tlSel = pop ? 'dialog:modal, [popover]:popover-open' : 'dialog:modal';
    }
    return this._tlSel;
  }

  _isFixedCB(st) {
    if (!st) return false;
    return st.transform !== 'none' ||
      (st.translate && st.translate !== 'none') ||
      (st.scale && st.scale !== 'none') ||
      (st.rotate && st.rotate !== 'none') ||
      st.filter !== 'none' ||
      st.perspective !== 'none' ||
      (st.backdropFilter && st.backdropFilter !== 'none') ||
      (st.contentVisibility === 'auto' || st.contentVisibility === 'hidden') ||
      /\b(layout|paint|strict|content)\b/.test(st.contain || '') ||
      /\b(transform|translate|scale|rotate|perspective|filter|backdrop-filter|contain)\b/.test(st.willChange || '');
  }

  getPreferredContainer(video, knownScrollParent = null) {
    const fs = this.fsEl(), m = this._getFsMount(fs);
    if (m) return m;
    const dlg = video && this.findMatchingComposedAncestor(video, this._topLayerSelector());
    if (dlg && this.ensureContainerStyles(dlg)) return dlg;
    if (video?.tagName === 'AUDIO') return document.body;
    const rawHost = (location.hostname || '').toLowerCase(), host = rawHost.replace(/^www\./, '');
    if (this._isYouTubeHost() && location.pathname.startsWith('/embed/')) {
      if (document.body?.querySelector(':scope > #player-controls')) return document.body;
      const embP = this.findMatchingComposedAncestor(video, '#player');
      if (embP?.querySelector(':scope > #player-controls') && this.ensureContainerStyles(embP)) return embP;
    }
    if (this._hostMatches('dailymotion.com')) {
      const dm = this.findMatchingComposedAncestor(video, '.player');
      if (dm && this.ensureContainerStyles(dm)) return dm;
    }
    if ((/(?:^|\.)amazon\.[a-z.]+$/.test(rawHost) || /(?:^|\.)primevideo\.[a-z.]+$/.test(rawHost)) && !video?.classList?.contains('vjs-tech')) {
      const amz = this.findMatchingComposedAncestor(video, '.dv-player-container, .webPlayerContainer, [data-testid="video-player"]');
      if (amz && this.ensureContainerStyles(amz)) return amz;
    }
    let cand = null;
    const sc = SITES[rawHost] || SITES[host];
    if (sc?.parentSelector) {
      const sm = this.findMatchingComposedAncestor(video, sc.parentSelector);
      if (sm && this.ensureContainerStyles(sm)) cand = sm;
    }
    if (!cand) {
      const sp = knownScrollParent !== null ? knownScrollParent : this.findScrollableParent(video);
      if (sp && sp !== window && sp !== document.body && sp !== document.documentElement && this.ensureContainerStyles(sp)) cand = sp;
    }
    if (cand && cand !== document.body && video) {
      const cr = cand.getBoundingClientRect(), vr = video.getBoundingClientRect();
      if ((cr.width < 40 || cr.height < 40) && vr.width >= 100 && vr.height >= 100) {
        let up = this.getComposedParentElement(cand), promoted = null;
        for (let d = 0; up && up !== document.body && up !== document.documentElement && d < 16; d++) {
          const st = getComputedStyle(up);
          if (st.overflowX === 'hidden' || st.overflowX === 'clip' || st.overflowY === 'hidden' || st.overflowY === 'clip') {
            const ur = up.getBoundingClientRect();
            if (ur.width >= 150 && ur.height >= 120 && this.ensureContainerStyles(up)) { promoted = up; break; }
          }
          up = this.getComposedParentElement(up);
        }
        cand = promoted || document.body;
      }
    } else if (!cand && this._hostMatches('frame.io') && video) {
      const p0 = this.getComposedParentElement(video);
      if (p0 && p0 !== document.body) {
        const pr = p0.getBoundingClientRect();
        if (pr.width < 40 || pr.height < 40) {
          let up = this.getComposedParentElement(p0);
          for (let d = 0; up && up !== document.body && up !== document.documentElement && d < 16; d++) {
            const st = getComputedStyle(up);
            if (st.overflowX === 'hidden' || st.overflowX === 'clip' || st.overflowY === 'hidden' || st.overflowY === 'clip') {
              const ur = up.getBoundingClientRect();
              if (ur.width >= 150 && ur.height >= 120 && this.ensureContainerStyles(up)) return up;
            }
            up = this.getComposedParentElement(up);
          }
        }
      }
    }
    return cand || document.body;
  }

  getUntransformedVideoBox(snap = null) {
    if (!this.activeVideo) return null;
    const v = this.activeVideo, vr = this.getVRect(v, snap);
    const z = Math.max(0.1, this.settings.transform.zoom || 1);
    const rot90 = ((this.settings.transform.rotation || 0) % 180) !== 0;
    let effZoom = z;
    if (this.settings.transform.ratio === 'fit' && rot90) {
      const cw = v.clientWidth || v.videoWidth || 0, ch = v.clientHeight || v.videoHeight || 0;
      if (cw > 0 && ch > 0) effZoom = +(z * Math.min(cw / ch, ch / cw)).toFixed(4);
    }
    const w = (rot90 ? vr.height : vr.width) / effZoom, h = (rot90 ? vr.width : vr.height) / effZoom;
    return { vr, layoutWidth: w, layoutHeight: h, untransformedLeft: vr.left + (vr.width - w) / 2, untransformedTop: vr.top + (vr.height - h) / 2 };
  }

  _isStaticBody(now) {
    const c = this._bodyStaticCache;
    if (c.time > 0 && now - c.time < 2000) return c.val;
    const isCB = st => st.position !== 'static' || this._isFixedCB(st);
    c.cb = isCB(getComputedStyle(document.body)) ? 'body' : (isCB(getComputedStyle(document.documentElement)) ? 'html' : 'icb');
    c.val = c.cb === 'icb';
    c.time = now;
    return c.val;
  }

  _getPinLockState(now) {
    const v = this.activeVideo, c = this._pinCache;
    if (c && c.video === v && now - c.time < 500) return c;
    const htmlOv = getComputedStyle(document.documentElement).overflowY;
    const bodyOv = document.body ? getComputedStyle(document.body).overflowY : '';
    const rootLocked = htmlOv === 'hidden' || htmlOv === 'clip' || bodyOv === 'hidden' || bodyOv === 'clip';
    let fixedVid = false;
    if (this._isStaticBody(now)) {
      let fixedBelow = getComputedStyle(v).position === 'fixed';
      let el = this.getComposedParentElement(v);
      for (let d = 0; el && el !== document.body && el !== document.documentElement && d < 24; d++) {
        const st = getComputedStyle(el);
        if (st.position === 'fixed') fixedBelow = true;
        else if (fixedBelow && this._isFixedCB(st)) fixedBelow = false;
        el = this.getComposedParentElement(el);
      }
      fixedVid = fixedBelow;
    }
    this._pinCache = { video: v, time: now, rootLocked, fixedVid };
    return this._pinCache;
  }

  _hasSlideStack(containerEl, isInner, minSlideW, minSlideH, maxH, minVH, isTallTrack = false) {
    if (!containerEl?.children?.length) return false;
    let track = containerEl;
    for (let u = 0; u < 5; u++) {
      if (!track.children || track.children.length !== 1) break;
      const only = track.children[0];
      if (!only?.children?.length) break;
      track = only;
      if (track.children.length >= 2) break;
    }
    if (!track.children || track.children.length < 2) return false;
    let activeSlide = null, cur = this.activeVideo;
    for (let d = 0; cur && d < 32; d++) {
      const p = this.getComposedParentElement(cur);
      if (p === track) { if (cur.parentElement === track) activeSlide = cur; break; }
      cur = p;
    }
    if (!activeSlide) return false;
    const cCh = containerEl.clientHeight, hTol = isInner ? 28 : 48, sTol = isInner ? 32 : 80;
    const aCh = activeSlide.clientHeight, aR = activeSlide.getBoundingClientRect();
    const refH = isTallTrack ? aCh : cCh;
    if (aCh < minSlideH || aCh > maxH || aR.width < minSlideW || aR.height < minSlideH || Math.abs(aCh - refH) > hTol || activeSlide.scrollHeight > aCh + sTol) return false;
    const next = []; let nc = activeSlide.nextElementSibling;
    while (nc && next.length < 4) { next.push(nc); nc = nc.nextElementSibling; }
    const prev = []; let pc = activeSlide.previousElementSibling;
    while (pc && prev.length < 7 - next.length) { prev.unshift(pc); pc = pc.previousElementSibling; }
    while (nc && prev.length + 1 + next.length < 8) { next.push(nc); nc = nc.nextElementSibling; }
    const sibs = prev.concat(next);
    for (let i = 0; i < sibs.length; i++) {
      const sib = sibs[i], sCh = sib.clientHeight, sCw = sib.clientWidth;
      if (sCh < minSlideH || sCh > maxH || sCw < minSlideW || Math.abs(sCh - refH) > hTol || sib.scrollHeight > sCh + sTol) continue;
      const sR = sib.getBoundingClientRect();
      if (sR.width < minSlideW || sR.height < minSlideH) continue;
      if (Math.min(sR.right, aR.right) - Math.max(sR.left, aR.left) >= minSlideW * 0.75 && Math.abs(sR.top - aR.top) >= minVH * 0.70) return true;
    }
    return false;
  }

  calculateDefaultLocalCoords(snap = null) {
    if (!this.activeVideo || !this.ui.wrap) return null;
    if (!this._panelMeasured) {
      const pw = this.ui.panel.offsetWidth, ph = this.ui.panel.offsetHeight;
      if (pw > 0 && ph > 0) { this.ui.width = pw; this.ui.height = ph; this._panelMeasured = true; }
    }
    if (this.activeVideo.tagName === 'AUDIO') {
      const v = this.vp(), ar = this._getElementViewportRect(this.activeVideo);
      const minX = v.ox + C.EDGE, maxX = Math.max(minX, v.ox + v.width - this.ui.width - C.EDGE);
      const minY = v.oy + C.EDGE, maxY = Math.max(minY, v.oy + v.height - this.ui.height - C.EDGE);
      const visAudio = this._isElementVisible(this.activeVideo, 0.02) && ar.width >= 120 && ar.height >= 20 && ar.bottom > 0 && ar.top < v.h;
      if (!visAudio) {
        this.ui.wrap.classList.add('mvc-audio-dock');
        const defX = this.clamp(v.ox + v.width - this.ui.width - 18, minX, maxX);
        const defY = this.clamp(v.oy + v.height - this.ui.height - 22, minY, maxY);
        const wantX = (this.isManuallyPositioned && this.manualOffset) ? this.manualOffset.x : defX;
        const wantY = (this.isManuallyPositioned && this.manualOffset) ? this.manualOffset.y : defY;
        return {
          x: this.clamp(wantX, minX, maxX), y: this.clamp(wantY, minY, maxY),
          defaultX: defX, defaultY: defY,
          minLocalX: minX, maxLocalX: maxX, minLocalY: minY, maxLocalY: maxY,
          settleKey: 'audio-dock'
        };
      }
      this.ui.wrap.classList.remove('mvc-audio-dock');
      const defL = this.clamp(ar.right - this.ui.width, minX, maxX);
      const aboveY = ar.top - this.ui.height - 6;
      const defT = aboveY >= minY ? aboveY : Math.min(ar.bottom + 6, maxY);
      const wantL = (this.isManuallyPositioned && this.manualOffset) ? (ar.left + this.manualOffset.x) : defL;
      const wantT = (this.isManuallyPositioned && this.manualOffset) ? (ar.top + this.manualOffset.y) : defT;
      const nowA = performance.now(), parent = this.ui.wrap.parentElement || document.body;
      let ox, oy;
      if (parent === document.body && this._isStaticBody(nowA)) { ox = -window.scrollX; oy = -window.scrollY; }
      else {
        const cb = (parent === document.body && this._bodyStaticCache.cb === 'html') ? document.documentElement : parent;
        const pr = cb.getBoundingClientRect(), custom = cb !== document.body && cb !== document.documentElement;
        ox = pr.left - (custom ? cb.scrollLeft : 0) + (cb.clientLeft || 0);
        oy = pr.top - (custom ? cb.scrollTop : 0) + (cb.clientTop || 0);
      }
      return {
        x: this.clamp(wantL, minX, maxX) - ox, y: wantT - oy,
        defaultX: defL - ox, defaultY: defT - oy,
        minLocalX: minX - ox, maxLocalX: maxX - ox, minLocalY: minY - oy, maxLocalY: maxY - oy,
        settleKey: 'audio-vis'
      };
    }
    if (this.ui.wrap.classList.contains('mvc-audio-dock')) this.ui.wrap.classList.remove('mvc-audio-dock');
    const box = this.getUntransformedVideoBox(snap);
    if (!box || box.vr.width < 40 || box.vr.height < 40) return null;
    const { vr, layoutWidth, layoutHeight, untransformedLeft, untransformedTop } = box;
    const v = this.vp();
    const docClientH = document.documentElement.clientHeight || window.innerHeight;
    const layoutH = Math.max(window.innerHeight, docClientH);
    const kbShrink = Boolean(window.visualViewport && layoutH - v.height > 150);
    const minVH = kbShrink ? Math.min(window.innerHeight, docClientH) : Math.min(window.innerHeight, v.height, docClientH);
    const maxVH = Math.max(window.innerHeight, v.height, docClientH);
    const barDelta = kbShrink ? 0 : Math.min(140, Math.max(0, maxVH - minVH));
    const barShift = Math.min(barDelta, Math.max(0, window.scrollY));
    const isInIframe = window.self !== window.top;
    const hasInnerScroller = Boolean(this.currentScrollParent && this.currentScrollParent !== window);
    const isTall = layoutHeight > minVH * 0.65 && (!this._isEditableFocused() || this.isCurrentVideoReels);
    const isGestureMoving = this.isPageSwiping || this.isGliding;
    const isMoving = isGestureMoving || this.hasPendingReelsBridge;
    const minSlideH = minVH * 0.78, maxH = maxVH + 85;
    const minSlideW = Math.min(v.width * 0.80, Math.max(180, layoutWidth * 0.88));
    const curVw = Math.round(v.width), curMinVH = Math.round(minVH);
    const curSrc = this.activeVideo.currentSrc || this.activeVideo.src || '';
    const now = performance.now();
    const cache = this._detCache, nearTop = window.scrollY <= barDelta + 15;
    const cacheBase = Boolean(
      isTall && cache && cache.video === this.activeVideo && cache.src === curSrc &&
      cache.scrollParent === this.currentScrollParent && Math.abs(cache.vw - curVw) <= 2 &&
      Math.abs(cache.minVH - curMinVH) <= (isGestureMoving ? 120 : 2) &&
      (isGestureMoving || cache.nearTop === nearTop) &&
      (!cache.slideEl || cache.slideEl.isConnected)
    );
    const posCache = Boolean(cache && (cache.isSlide || cache.isInner));
    const useCache = cacheBase && (isGestureMoving || (posCache && now - cache.time < 900) || (!posCache && now - cache.time < 180));
    let matchedSlideRect = null, vidClipR = null, hasModal = false, isSlide = false, isInner = false, complete = false;
    if (useCache) {
      hasModal = cache.hasModal; isSlide = cache.isSlide; isInner = cache.isInner; complete = true;
      this.lastSlideContainer = cache.slideEl;
      matchedSlideRect = this.getValidSlideContainerRect(this.activeVideo);
      const vc = cache.vidClipEl;
      if (vc) {
        if (vc === cache.slideEl && matchedSlideRect) {
          if (matchedSlideRect.height >= Math.max(this.ui.height + 30, 80)) vidClipR = matchedSlideRect;
        } else if (vc.isConnected && this.composedContains(vc, this.activeVideo)) {
          const vcr = vc.getBoundingClientRect();
          if (vcr.width >= 40 && vcr.height >= Math.max(this.ui.height + 30, 80)) vidClipR = vcr;
        }
      }
    } else if (isTall) {
      const htmlOv = getComputedStyle(document.documentElement).overflowY;
      const bodyOv = document.body ? getComputedStyle(document.body).overflowY : '';
      const rootLocked = htmlOv === 'hidden' || htmlOv === 'clip' || bodyOv === 'hidden' || bodyOv === 'clip';
      let clipEl = null, clipR = null, vidClipEl = null, touchLocked = false, stack = false, snapStage = false, fixed = false, reached = false;
      const vidPos = getComputedStyle(this.activeVideo).position;
      let fixedBelow = vidPos === 'fixed', absBelow = vidPos === 'absolute';
      let el = this.getComposedParentElement(this.activeVideo);
      for (let d = 0; el && d < 32; d++) {
        if (el === document.documentElement) { reached = true; break; }
        const role = el.getAttribute?.('role');
        if (role === 'dialog' || role === 'alertdialog' || el.getAttribute?.('aria-modal') === 'true' || el.tagName === 'DIALOG' || (el.hasAttribute?.('popover') && this._topLayerSelector().includes('popover') && el.matches?.(':popover-open'))) hasModal = true;
        const ch = el.clientHeight, st = getComputedStyle(el);
        const isBody = el === document.body;
        const clipped = st.overflowY === 'hidden' || st.overflowY === 'clip', tl = st.touchAction === 'none';
        const cbFixed = this._isFixedCB(st);
        const canClipVideo = (!fixedBelow || cbFixed) && (!absBelow || st.position !== 'static' || cbFixed);
        if (!isBody && clipped && canClipVideo && !vidClipEl) {
          const er = el.getBoundingClientRect();
          if (
            er.height >= Math.max(this.ui.height + 30, 80) &&
            layoutHeight > er.height + 15 &&
            er.width >= Math.min(layoutWidth * 0.75, 140) &&
            er.bottom > untransformedTop && er.top < untransformedTop + layoutHeight
          ) {
            vidClipEl = el; vidClipR = er;
          }
        }
        if (!hasInnerScroller && ch >= minSlideH && ch <= maxH) {
          const scrollOv = st.overflowY === 'auto' || st.overflowY === 'scroll' || st.overflowY === 'overlay';
          const snapAx = scrollOv ? (st.scrollSnapType || '').trim().split(/\s+/)[0].toLowerCase() : '';
          const vSnapEl = snapAx === 'y' || snapAx === 'both' || snapAx === 'block';
          if (clipped || tl || vSnapEl) {
            const er = (vidClipEl === el) ? vidClipR : el.getBoundingClientRect();
            if (er.width >= minSlideW && er.height >= minSlideH && er.top + barShift >= -75 && er.top <= 75) {
              if (vSnapEl) {
                if (!isBody && layoutHeight >= ch * 0.80 && er.top + barShift >= -25 && er.bottom >= minVH - 60) {
                  snapStage = true;
                  if (!clipEl) { clipEl = el; clipR = er; }
                }
              } else {
                if (!stack && this._hasSlideStack(el, false, minSlideW, minSlideH, maxH, minVH)) stack = true;
                if (d < 8 && tl && clipped && Math.abs(er.top + barShift) <= 50) {
                  touchLocked = true;
                  if (!clipEl || !el.contains(clipEl)) { clipEl = el; clipR = er; }
                } else if (!clipEl && !isBody) { clipEl = el; clipR = er; }
              }
            }
          }
        } else if (!hasInnerScroller && !stack && !isBody && ch > maxH && el.children?.length >= 2) {
          if (st.position === 'fixed' || rootLocked) {
            const er = el.getBoundingClientRect();
            if (er.width >= minSlideW && er.top <= maxVH && er.bottom >= 0 && this._hasSlideStack(el, false, minSlideW, minSlideH, maxH, minVH, true)) {
              stack = true;
            }
          }
        }
        if (st.position === 'fixed') { fixed = true; fixedBelow = true; absBelow = false; }
        else if (st.position === 'absolute') { if (cbFixed) fixedBelow = false; absBelow = true; }
        else { if (cbFixed) { fixedBelow = false; absBelow = false; } else if (st.position !== 'static') absBelow = false; }
        el = this.getComposedParentElement(el);
      }
      complete = reached;
      if (!clipEl && vidClipEl) { clipEl = vidClipEl; clipR = vidClipR; }
      const pageUnscrollable = nearTop && (document.documentElement.scrollHeight <= maxVH * 1.12 || rootLocked);
      const visTop = clipR ? Math.max(vr.top, clipR.top) : vr.top;
      const visBot = clipR ? Math.min(vr.bottom, clipR.bottom) : vr.bottom;
      const visH = visBot - visTop;
      const fullVid = visH >= minVH * 0.85 && visTop + barShift >= -20 && visTop <= 75 && visBot >= minVH - 60 && visBot <= Math.max(v.height, v.oy + v.height) + 30;
      if (reached && !hasInnerScroller) {
        if (stack || snapStage || (!hasModal && fullVid && (pageUnscrollable || touchLocked))) {
          this.lastSlideContainer = clipEl; matchedSlideRect = clipR; isSlide = !isInIframe;
        }
      }
      if (reached && hasInnerScroller) {
        const sp = this.currentScrollParent, spCh = sp.clientHeight;
        if (spCh >= minSlideH && spCh <= maxH) {
          const axis = (getComputedStyle(sp).scrollSnapType || '').trim().split(/\s+/)[0].toLowerCase();
          const vSnap = axis === 'y' || axis === 'both' || axis === 'block';
          if (sp.scrollHeight > spCh * 1.30) {
            if ((layoutHeight >= spCh * 0.80 || vSnap) && ((!(hasModal || fixed) && vSnap) || (vSnap && layoutHeight >= spCh * 0.80) || this._hasSlideStack(sp, true, minSlideW, minSlideH, maxH, minVH))) isInner = true;
          } else if (vSnap && layoutHeight >= spCh * 0.80) {
            const spR = sp.getBoundingClientRect();
            if (spR.width >= minSlideW && spR.height >= minSlideH && spR.top + barShift >= -25 && spR.top <= 75 && spR.bottom >= minVH - 60) isInner = true;
          }
        }
      }
      if (reached) {
        this._detCache = { video: this.activeVideo, src: curSrc, scrollParent: this.currentScrollParent, vw: curVw, minVH: curMinVH, nearTop, time: now, slideEl: this.lastSlideContainer, vidClipEl, hasModal, isSlide, isInner };
      }
    } else {
      this._detCache = null;
    }
    const canBridge = !hasInnerScroller && isTall && complete && ((useCache && this.isCurrentVideoReels) || (isMoving && !hasModal && (vr.top < -25 || vr.top > 25)));
    if (isSlide || isInner) {
      this.isCurrentVideoReels = true;
      this.hasPendingReelsBridge = false;
      if (isInner) this.lastSlideContainer = null;
    } else if (!canBridge) {
      this.isCurrentVideoReels = false;
      this.hasPendingReelsBridge = false;
      this.lastSlideContainer = null;
    }
    const lockedFull = !hasInnerScroller && (isSlide || (isTall && this.isCurrentVideoReels));
    const isFs = Boolean(this.fsEl());
    const rawBot = untransformedTop + layoutHeight;
    let effBot = rawBot;
    const vpBot = Math.min(v.oy + v.height, v.h);
    const slideCr = lockedFull ? (matchedSlideRect || this.getValidSlideContainerRect(this.activeVideo)) : null;
    const cr = slideCr || vidClipR;
    const settledTop = Math.abs(vr.top + barShift) <= 15;
    if (lockedFull) {
      if (cr && layoutHeight > cr.height + 15) {
        const cap = (!isGestureMoving && settledTop) ? Math.min(cr.bottom, vpBot) : cr.bottom;
        effBot = Math.max(untransformedTop + this.ui.height + 20, Math.min(rawBot, cap));
      } else if (cr && !isGestureMoving && settledTop && cr.bottom > vpBot + 15 && layoutHeight > v.height + 15) {
        effBot = Math.max(untransformedTop + this.ui.height + 20, Math.min(rawBot, vpBot));
      } else if (!cr && layoutHeight > v.height + 15) {
        const cap = (!isGestureMoving && settledTop) ? vpBot : (untransformedTop + v.height);
        effBot = Math.max(untransformedTop + this.ui.height + 20, Math.min(rawBot, cap));
      }
    } else if (vidClipR && rawBot > vidClipR.bottom + 15) {
      const visTop = Math.max(untransformedTop, vidClipR.top);
      effBot = Math.max(visTop + this.ui.height + 20, Math.min(rawBot, vidClipR.bottom));
    }
    this.needsSlideSettle = Boolean(lockedFull && (vr.top > 15 || effBot > vpBot + 15 || vr.top + barShift < -15));
    if (this.hasPendingReelsBridge && !isGestureMoving) {
      this.hasPendingReelsBridge = false;
      if (!(isSlide || isInner) && this.isCurrentVideoReels) this.throttledPositionOnVideo();
    }
    const defL = untransformedLeft + layoutWidth - this.ui.width - C.RIGHT_OFFSET;
    let defT = effBot - this.ui.height - 10;
    if (isFs || (!isInIframe && isTall && (isInner || lockedFull))) defT -= C.REELS_BOTTOM_OFFSET;
    const wantL = (this.isManuallyPositioned && this.manualOffset) ? (untransformedLeft + this.manualOffset.x) : defL;
    const wantT = (this.isManuallyPositioned && this.manualOffset) ? (untransformedTop + this.manualOffset.y) : defT;
    const minX = v.ox + C.EDGE, maxX = Math.max(minX, v.ox + v.width - this.ui.width - C.EDGE);
    const minY = v.oy + C.EDGE, maxY = Math.max(minY, v.oy + v.height - this.ui.height - C.EDGE);
    const cL = this.clamp(wantL, minX, maxX), dcL = this.clamp(defL, minX, maxX);
    let clampY = isFs;
    if (!clampY && this.settings.keepInScreen && !hasInnerScroller) {
      if (lockedFull) {
        clampY = !isGestureMoving && !this.needsSlideSettle;
      } else {
        const ps = this._getPinLockState(now);
        const docEl = document.documentElement;
        const unscrollableDoc = ps.rootLocked || (
          window.scrollY <= 1 &&
          docEl.scrollHeight <= maxVH + 2 &&
          (!document.body || document.body.scrollHeight <= maxVH + 2)
        );
        clampY = ps.fixedVid || unscrollableDoc;
      }
    }
    const cT = clampY ? this.clamp(wantT, minY, maxY) : wantT;
    const dcT = clampY ? this.clamp(defT, minY, maxY) : defT;
    const parent = this.ui.wrap.parentElement || document.body;
    let ox, oy;
    if (parent === document.body && this._isStaticBody(now)) {
      ox = -window.scrollX; oy = -window.scrollY;
    } else {
      const cb = (parent === document.body && this._bodyStaticCache.cb === 'html') ? document.documentElement : parent;
      const pr = cb.getBoundingClientRect();
      const custom = cb !== document.body && cb !== document.documentElement;
      ox = pr.left - (custom ? cb.scrollLeft : 0) + (cb.clientLeft || 0);
      oy = pr.top - (custom ? cb.scrollTop : 0) + (cb.clientTop || 0);
    }
    return {
      x: cL - ox, y: cT - oy,
      defaultX: dcL - ox, defaultY: dcT - oy,
      minLocalX: minX - ox, maxLocalX: maxX - ox,
      minLocalY: minY - oy, maxLocalY: maxY - oy,
      settleKey: `${Math.round(vr.top)}:${Math.round(effBot)}`
    };
  }

  attachPanelDragListeners() {
    this.stopEv(this.ui.panel);
    const plat = navigator.userAgentData?.platform || navigator.platform || '';
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/mac/i.test(plat) && navigator.maxTouchPoints > 1);
    this.ui.panel.addEventListener(
      'touchmove',
      e => { if (isIOS && e.cancelable) e.preventDefault(); e.stopImmediatePropagation(); },
      isIOS ? { passive: false } : PAS
    );
    this.ui.panel.onpointerdown = e => {
      if ((e.pointerType === 'mouse' && e.button !== 0) || this.mode !== 'idle') return;
      e.stopPropagation(); this.showUI(true);
      if (this._abortDrag) { const prev = this._abortDrag; this._abortDrag = null; prev(); }
      const pid = e.pointerId;
      const dragAc = new AbortController();
      this.dragData = {
        pointerId: pid, startLocalX: this.currentPos.x, startLocalY: this.currentPos.y,
        currentLocalX: this.currentPos.x, currentLocalY: this.currentPos.y,
        startX: e.clientX, startY: e.clientY, dx: 0, dy: 0,
        minLocalX: 0, maxLocalX: window.innerWidth, minLocalY: 0, maxLocalY: window.innerHeight,
        defaultX: 0, defaultY: 0, snappedToCorner: false, isDragging: false
      };
      const detachDrag = () => {
        dragAc.abort();
        try { if (this.ui.panel.hasPointerCapture(pid)) this.ui.panel.releasePointerCapture(pid); } catch {}
        this.ui.panel.classList.remove('mvc-dragging');
        this.ui.wrap?.classList.remove('mvc-active-gpu');
        if (this._abortDrag === abortDrag) this._abortDrag = null;
      };
      const abortDrag = () => {
        detachDrag();
        if (this.mode === 'drag') this.mode = 'idle';
        this.isTickingDrag = false;
        this.dragData = { isDragging: false, pointerId: null };
      };
      const onMove = me => {
        if (me.pointerId !== pid || this.mode === 'hold') return;
        const rdx = me.clientX - this.dragData.startX, rdy = me.clientY - this.dragData.startY;
        if (!this.dragData.isDragging && rdx * rdx + rdy * rdy > C.DRAG_PX * C.DRAG_PX) {
          if (this._abortGesture) { const g = this._abortGesture; this._abortGesture = null; g(); }
          const c = this.calculateDefaultLocalCoords();
          if (c) Object.assign(this.dragData, { minLocalX: c.minLocalX, maxLocalX: c.maxLocalX, minLocalY: c.minLocalY, maxLocalY: c.maxLocalY, defaultX: c.defaultX, defaultY: c.defaultY });
          this.dragData.startX = me.clientX; this.dragData.startY = me.clientY;
          this.dragData.dx = 0; this.dragData.dy = 0;
          this.dragData.isDragging = true; this.mode = 'drag';
          if (this.anyMenuOpen()) this.hideAllMenus();
          this.ui.panel.classList.add('mvc-dragging');
          this.ui.wrap?.classList.add('mvc-active-gpu');
          try { this.ui.panel.setPointerCapture(pid); } catch {}
          this.ui.panel.addEventListener('lostpointercapture', onEnd, dSig);
          this.showUI(true); this.vibrate(6);
        }
        if (this.dragData.isDragging) {
          this.dragData.dx = me.clientX - this.dragData.startX;
          this.dragData.dy = me.clientY - this.dragData.startY;
          me.stopPropagation(); me.stopImmediatePropagation();
          if (!this.isTickingDrag) { this.isTickingDrag = true; requestAnimationFrame(() => this.updateDragPosition()); }
        }
      };
      const onEnd = ee => {
        if (ee?.type === 'lostpointercapture' && ee.target !== this.ui.panel) return;
        if (ee && ee.pointerId !== undefined && ee.pointerId !== pid) return;
        detachDrag();
        if (this.dragData.isDragging) {
          this.setWrapPosition(this.dragData.currentLocalX, this.dragData.currentLocalY);
          const wr = this.ui.wrap.getBoundingClientRect();
          let switched = null;
          if (!this.dragData.snappedToCorner && this.visibleVideos.size > 1 && this.activeVideo) {
            const cx = wr.left + wr.width / 2, cy = wr.top + wr.height / 2;
            const cr = this._getElementViewportRect(this.activeVideo);
            if (cx < cr.left || cx > cr.right || cy < cr.top || cy > cr.bottom) {
              for (const ov of this.visibleVideos) {
                if (ov === this.activeVideo || !ov.isConnected) continue;
                const or = this._getElementViewportRect(ov);
                if (!this.isVideoInViewport(ov, or)) continue;
                if (!this._isElementVisible(ov)) continue;
                if (cx >= or.left && cx <= or.right && cy >= or.top && cy <= or.bottom) { switched = ov; break; }
              }
            }
          }
          if (switched) {
            this.setUserSelection(switched, true); this.setManualPositionState(false); this.setActiveVideo(switched);
            this.vibrate([10, 20, 10]); this.showToast('🧲 Switched Video');
          } else if (this.dragData.snappedToCorner) {
            this.setManualPositionState(false); this.showToast('🧲 Snapped to Default Corner');
          } else {
            if (this.ui.wrap.classList.contains('mvc-audio-dock')) {
              this.manualOffset = { x: wr.left, y: wr.top };
            } else if (this.activeVideo?.tagName === 'AUDIO') {
              const ar = this._getElementViewportRect(this.activeVideo);
              this.manualOffset = { x: wr.left - ar.left, y: wr.top - ar.top };
            } else {
              const box = this.getUntransformedVideoBox();
              if (box) this.manualOffset = { x: wr.left - box.untransformedLeft, y: wr.top - box.untransformedTop };
            }
            this.setManualPositionState(true);
          }
          this.suppressTapUntil = Date.now() + 140;
          if (ee?.pointerType !== 'touch') this.swallowNextClick(140);
        }
        if (this.mode === 'drag') this.mode = 'idle';
        this.dragData.isDragging = false; this.dragData.pointerId = null;
        this.clr('hide'); this.timers.hide = setTimeout(() => this.hideUI(), C.FADE_TIMEOUT);
      };
      this._abortDrag = abortDrag;
      const dSig = { signal: dragAc.signal };
      window.addEventListener('pointermove', onMove, { passive: true, signal: dragAc.signal });
      window.addEventListener('pointerup', onEnd, dSig);
      window.addEventListener('pointercancel', onEnd, dSig);
    };
  }

  updateDragPosition() {
    this.isTickingDrag = false;
    if (!this.dragData.isDragging) return;
    let nx = this.clamp(this.dragData.startLocalX + this.dragData.dx, this.dragData.minLocalX, this.dragData.maxLocalX);
    let ny = this.clamp(this.dragData.startLocalY + this.dragData.dy, this.dragData.minLocalY, this.dragData.maxLocalY);
    const ddx = nx - this.dragData.defaultX, ddy = ny - this.dragData.defaultY;
    if (ddx * ddx + ddy * ddy < C.CORNER_SNAP_DIST * C.CORNER_SNAP_DIST) {
      nx = this.dragData.defaultX; ny = this.dragData.defaultY;
      if (!this.dragData.snappedToCorner) { this.dragData.snappedToCorner = true; this.vibrate(10); }
    } else this.dragData.snappedToCorner = false;
    this.dragData.currentLocalX = Math.round(nx);
    this.dragData.currentLocalY = Math.round(ny);
    if (this.ui.wrap) this.ui.wrap.style.transform = `translate3d(${this.dragData.currentLocalX}px, ${this.dragData.currentLocalY}px, 0)`;
  }

  setUserSelection(v, hard = false) {
    if (!v) return this.clearUserSelection();
    const keep = this.userSelectedHard && this.userSelectedVideo === v;
    this.userSelectedVideo = v; this.userSelectedHard = Boolean(hard) || keep;
  }
  clearUserSelection() { this.userSelectedVideo = null; this.userSelectedHard = false; }
  getComposedAncestors(el) {
    const s = new Set(); let cur = el;
    for (let d = 0; cur && d < 80; d++) { s.add(cur); cur = this.getComposedParentElement(cur); }
    return s;
  }

  isFloatingFixedWidget(v, vw, vh) {
    let cur = this.getComposedParentElement(v);
    for (let d = 0; cur && cur !== document.body && cur !== document.documentElement && d < 24; d++) {
      if (getComputedStyle(cur).position === 'fixed') {
        const er = cur.getBoundingClientRect();
        if (er.width < vw * 0.80 || er.height < vh * 0.65) return true;
      }
      cur = this.getComposedParentElement(cur);
    }
    return false;
  }

  hitTestPoint(x, y, cands, vw, vh, checkModal = false, hitRoot = document, blockDialog = false) {
    let stack;
    try { stack = hitRoot.elementsFromPoint(this.clamp(Math.round(x), 0, Math.max(0, vw - 1)), this.clamp(Math.round(y), 0, Math.max(0, vh - 1))); }
    catch { return { hit: null, modal: false }; }
    if (!stack?.length) return { hit: null, modal: false };
    const single = cands.length === 1 ? cands[0] : null;
    const stackIdx = new Map();
    for (let s = 0; s < stack.length; s++) stackIdx.set(stack[s], s);
    const isModalBg = (n, st) => {
      if (st.position !== 'fixed' || st.visibility === 'hidden' || st.display === 'none' || parseFloat(st.opacity) < 0.9) return false;
      const bg = st.backgroundColor || '';
      if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') return false;
      const alphaM = bg.match(/\/\s*(none|[\d.]+)(%?)\s*\)|rgba\(\s*[^,]+,\s*[^,]+,\s*[^,]+,\s*(none|[\d.]+)(%?)\s*\)/i);
      if (alphaM) {
        const rawStr = alphaM[1] ?? alphaM[3];
        const isPct = Boolean(alphaM[2] || alphaM[4]);
        const a = rawStr.toLowerCase() === 'none' ? 0 : (isPct ? parseFloat(rawStr) / 100 : parseFloat(rawStr));
        if (Number.isFinite(a) && a < 0.9) return false;
      } else if (!/^(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)\(/i.test(bg)) {
        return false;
      }
      const er = n.getBoundingClientRect();
      return er.width >= vw * 0.85 && er.height >= vh * 0.85;
    };
    const isDlg = n => n.tagName === 'DIALOG' || n.getAttribute?.('aria-modal') === 'true' || ['dialog', 'alertdialog'].includes(n.getAttribute?.('role'));
    const isValidPlayerNode = (c, node) => {
      if (node === c.v || !c.r) return true;
      const nr = node.getBoundingClientRect();
      return nr.width <= Math.max(c.r.width * 1.4, vw) &&
        nr.height <= Math.max(c.r.height * 1.4, vh * 1.15) &&
        node.scrollHeight <= Math.max(nr.height + 80, vh * 1.25);
    };
    for (let i = 0; i < stack.length; i++) {
      const el = stack[i];
      if (this.isControllerOrMenuTarget(el)) continue;
      if (single && el === single.v) return { hit: single, modal: false };
      if (el === document.body || el === document.documentElement) break;
      let cur = el;
      for (let d = 0; cur && cur !== document.body && cur !== document.documentElement && d < 32; d++) {
        if (d > 0 && (stackIdx.get(cur) ?? -1) > i) break;
        let match = null, count = 0;
        for (let k = 0; k < cands.length; k++) {
          const c = cands[k];
          if (!c.chain) c.chain = this.getComposedAncestors(c.v);
          if (c.chain.has(cur) && (!single || isValidPlayerNode(c, cur))) { match = c; count++; }
        }
        if (count === 1) return { hit: match, modal: false };
        if (count > 1) break;
        if (checkModal) {
          if (isModalBg(cur, getComputedStyle(cur))) return { hit: null, modal: true };
          if (isDlg(cur)) { if (blockDialog) return { hit: null, modal: false }; break; }
        }
        cur = this.getComposedParentElement(cur);
      }
    }
    return { hit: null, modal: false };
  }

  isVideoOccludedByCandidate(t, o, vw, vh) {
    const l = Math.max(t.visL, o.visL), r = Math.min(t.visR, o.visR), tp = Math.max(t.visT, o.visT), b = Math.min(t.visB, o.visB);
    if (r - l < 4 || b - tp < 4 || (r - l) * (b - tp) < t.visibleArea * 0.50) return false;
    const r1 = t.v.getRootNode?.(), r2 = o.v.getRootNode?.();
    const root = (r1 && r1 === r2 && typeof r1.elementsFromPoint === 'function') ? r1 : document;
    return this.hitTestPoint((l + r) / 2, (tp + b) / 2, [t, o], vw, vh, false, root).hit === o;
  }

  isCoveredByFixedModal(c, vw, vh) {
    if (c.visR - c.visL < 4 || c.visB - c.visT < 4) return false;
    return this.hitTestPoint((c.visL + c.visR) / 2, (c.visT + c.visB) / 2, [c], vw, vh, true).modal;
  }

  isUserInitiatedPlay(v, rect = null) {
    if (!v) return false;
    if (!v.muted && v.volume > 0.001) return true;
    const tap = this.lastUserTap;
    if (tap && !tap.moved && Date.now() - tap.time < 1600) {
      const r = rect || v.getBoundingClientRect();
      if (tap.x >= r.left - 20 && tap.x <= r.right + 20 && tap.y >= r.top - 20 && tap.y <= r.bottom + 20) return true;
    }
    return false;
  }

  focusVideoAtTap(x, y) {
    if (!this.visibleVideos.size) return;
    const { w: vw, h: vh } = this.vp(), viewArea = Math.max(1, vw * vh), matched = [];
    for (const v of this.visibleVideos) {
      if (!v.isConnected) continue;
      const r = this._getElementViewportRect(v);
      if (x < r.left - 10 || x > r.right + 10 || y < r.top - 10 || y > r.bottom + 10) continue;
      if (!this._isElementVisible(v)) continue;
      matched.push({ v, r, totalArea: r.width * r.height, chain: null });
    }
    if (!matched.length) return;
    const res = this.hitTestPoint(x, y, matched, vw, vh, true, document, true);
    const ch = res.modal ? null : res.hit;
    if (!ch || (ch.totalArea < C.PRIMARY_MIN_AREA && ch.totalArea / viewArea < C.PRIMARY_MIN_SHARE)) return;
    this.setUserSelection(ch.v, false);
    if (ch.v !== this.activeVideo) this.debouncedIntersectionEval();
  }

  evaluateActive(isRetry = false) {
    if (this._siteDisabled) return;
    if (document.hidden) { this._pendingVisEval = true; return; }
    this._pendingVisEval = false;
    let best = null, pending = false, selValid = false;
    const { w: vw, h: vh } = this.vp(), viewArea = Math.max(1, vw * vh), maxDist = Math.max(1, Math.hypot(vw / 2, vh / 2));
    const cands = []; let maxArea = 0, maxW = 0;
    for (const v of this.visibleVideos) {
      if (!v.isConnected) { this.visibleVideos.delete(v); continue; }
      const r = this._getElementViewportRect(v);
      if (r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) { this.visibleVideos.delete(v); continue; }
      const visL = Math.max(r.left, 0), visR = Math.min(r.right, vw), visT = Math.max(r.top, 0), visB = Math.min(r.bottom, vh);
      if (visR <= visL || visB <= visT || !this.isVideoInViewport(v, r)) continue;
      if (!this._isElementVisible(v)) { pending = true; continue; }
      const totalArea = Math.max(1, r.width * r.height), visibleArea = (visR - visL) * (visB - visT);
      const baseArea = (v.offsetWidth > 0 && v.offsetHeight > 0) ? Math.min(totalArea, v.offsetWidth * v.offsetHeight) : totalArea;
      const visibleRatio = Math.min(1, visibleArea / Math.max(1, Math.min(baseArea, viewArea))), areaShare = visibleArea / viewArea, totalShare = totalArea / viewArea;
      const isPlaying = !v.paused && !v.ended && v.readyState >= 1 && visibleRatio >= 0.25;
      const isAudible = isPlaying && !v.muted && v.volume > 0.001;
      if (totalArea > maxArea) maxArea = totalArea;
      if (r.width > maxW) maxW = r.width;
      cands.push({ v, r, visL, visR, visT, visB, totalArea, visibleArea, visibleRatio, areaShare, totalShare, isPlaying, isAudible, playSeq: this._vidMeta.get(v)?.playSeq || 0, isPrimary: false, score: 0, chain: null });
    }
    let maxSeq = 0, otherFullPlay = false; const multi = cands.length > 1;
    for (let i = 0; i < cands.length; i++) {
      const c = cands[i];
      const big = c.totalArea >= C.PRIMARY_MIN_AREA || c.totalShare >= C.PRIMARY_MIN_SHARE;
      const mini = multi && c.totalArea < maxArea * 0.30 && c.r.width < maxW * 0.65;
      const floatAd = multi && !c.isAudible && c.totalShare < 0.45 && this.isFloatingFixedWidget(c.v, vw, vh);
      c.isPrimary = big && !mini && !floatAd;
      if (c.isPlaying && c.isPrimary && c.visibleRatio >= 0.50 && c.playSeq > maxSeq) maxSeq = c.playSeq;
      if (c.v !== this.userSelectedVideo && c.isPlaying && c.isPrimary && c.visibleRatio >= 0.85) otherFullPlay = true;
    }
    for (let i = 0; i < cands.length; i++) {
      const c = cands[i];
      const center = 1 - Math.min(1, Math.hypot((c.visL + c.visR) / 2 - vw / 2, (c.visT + c.visB) / 2 - vh / 2) / maxDist);
      const prom = c.visibleRatio * 1.15 + center * 0.85 + Math.sqrt(c.areaShare) * 0.55;
      const isSel = c.v === this.userSelectedVideo && (this.userSelectedHard ? c.visibleRatio >= 0.35 : (c.isPrimary && (c.visibleRatio >= 0.75 || (c.visibleRatio >= 0.50 && !otherFullPlay))));
      if (isSel || (c.v === this.userSelectedVideo && c.isAudible)) selValid = true;
      const rec = (c.isPlaying && c.isPrimary && c.playSeq > 0 && c.playSeq === maxSeq && c.visibleRatio >= 0.50) ? 1.25 : 0;
      if (isSel && this.userSelectedHard) c.score = 50 + prom + (c.isPlaying ? 1 : 0);
      else if (c.isAudible) c.score = 40 + prom + (c.v === this.userSelectedVideo ? 0.25 : 0);
      else if (isSel) c.score = 20 + prom + (c.isPlaying ? 1 : 0);
      else if (c.isPlaying && c.isPrimary) c.score = 10 + prom + rec;
      else if (c.v === this.activeVideo && c.visibleRatio >= 0.55 && c.isPrimary) c.score = 4 + prom;
      else if (c.isPrimary) c.score = 1 + prom;
      else c.score = c.areaShare * (c.isPlaying ? 2 : 1);
    }
    if (multi) cands.sort((a, b) => b.score - a.score);
    for (let i = 0; i < cands.length; i++) {
      const c = cands[i]; let occ = false;
      if (multi) { for (let j = 0; j < cands.length; j++) if (i !== j && this.isVideoOccludedByCandidate(c, cands[j], vw, vh)) { occ = true; break; } }
      if (!occ && this.isCoveredByFixedModal(c, vw, vh)) { occ = true; pending = true; }
      if (occ) { if (c.v === this.userSelectedVideo) selValid = false; continue; }
      best = c.v; break;
    }
    if (this.userSelectedVideo && !selValid) this.clearUserSelection();
    if (!best && this.settings.audioSupport) {
      if (!this._trackedAudios.size) {
        try {
          const as = document.getElementsByTagName('audio');
          for (let i = 0; i < as.length; i++) this._trackedAudios.add(as[i]);
        } catch {}
      }
      let bestAudio = null, bestAudioScore = -1;
      for (const a of this._trackedAudios) {
        if (!a?.isConnected) { this._trackedAudios.delete(a); continue; }
        const hasSrc = Boolean(a.currentSrc || a.src || a.srcObject || a.querySelector?.('source[src]'));
        const playing = !a.paused && !a.ended && a.readyState >= 1;
        const ar = this._getElementViewportRect(a);
        const vis = this._isElementVisible(a, 0.02) && ar.width >= 120 && ar.height >= 20 && ar.bottom > 0 && ar.top < vh;
        if (!playing && !(vis && a.controls && (hasSrc || a.readyState >= 1))) continue;
        if (!a.controls && Number.isFinite(a.duration) && a.duration > 0 && a.duration < 3) continue;
        const sc = (playing ? 20 : 0) + (!a.muted && a.volume > 0.001 ? 5 : 0) + (vis ? 4 : 0) + (a === this.activeVideo ? 2 : 0);
        if (sc > bestAudioScore) { bestAudioScore = sc; bestAudio = a; }
      }
      if (bestAudio) best = bestAudio;
    }
    this._isAudioMode = Boolean(best && best.tagName === 'AUDIO');
    if (best && !this.isUIBuilt) this.wakeUpUI();
    this.setActiveVideo(best);
    this.scheduleCandidateRetry(!best && pending, isRetry);
  }

  scheduleCandidateRetry(needed, isRetry) {
    this.clr('candRetry');
    if (!isRetry) this.candRetryCount = 0;
    if (!needed || this.activeVideo || this.candRetryCount >= 20) return;
    const delay = Math.min(120 * Math.pow(2, this.candRetryCount++), 500);
    this.timers.candRetry = setTimeout(() => {
      this.timers.candRetry = null;
      if (!this.isPageSwiping && !this.isGliding) this.evaluateActive(true);
    }, delay);
  }

  scheduleIdleCleanup({ immediateHide = false, reelsDelay = 900, retrySettle = true } = {}) {
    this.clr('idleCleanup');
    const gen = ++this.memoryGraceGen;
    const reelsHold = this.isCurrentVideoReels || this.hasPendingReelsBridge;
    const waitMs = reelsHold ? reelsDelay : (immediateHide ? 0 : 250);
    this.timers.idleCleanup = setTimeout(() => {
      this.timers.idleCleanup = null;
      if (gen !== this.memoryGraceGen || this.activeVideo) return;
      if (reelsHold) {
        if (this.isPageSwiping || this.isGliding) return this.scheduleIdleCleanup({ reelsDelay: 250, retrySettle });
        if (this.needsSlideSettle && retrySettle) return this.scheduleIdleCleanup({ reelsDelay: 250, retrySettle: false });
        this.evaluateActive();
        if (this.activeVideo) return;
      }
      this.isCurrentVideoReels = false; this.hasPendingReelsBridge = false; this.needsSlideSettle = false;
      this.lastSlideContainer = null; this._detCache = null;
      if (this.anyMenuOpen()) this.hideAllMenus();
      if (this.ui.wrap) this.ui.wrap.style.display = 'none';
    }, waitMs);
  }

  syncVideoContainer(v, preserveManual = true) {
    if (!v?.isConnected || !this.ui.wrap) return false;
    const nsp = this.findScrollableParent(v), spChanged = nsp !== this.currentScrollParent;
    this._lastContainerCheck = performance.now();
    if (spChanged) {
      if (this.currentScrollParent && this.currentScrollParent !== window) {
        this.currentScrollParent.removeEventListener('scroll', this.boundScrollHandler);
        if ('onscrollend' in window) this.currentScrollParent.removeEventListener('scrollend', this.boundScrollEndHandler);
      }
      this.currentScrollParent = nsp;
      this._innerHasSticky = this._hasStickyInsideScroller(v, nsp);
      if (nsp && nsp !== window) {
        nsp.addEventListener('scroll', this.boundScrollHandler, PAS);
        if ('onscrollend' in window) nsp.addEventListener('scrollend', this.boundScrollEndHandler, PAS);
      }
      this.lastPositionedVideo = null; this._detCache = null;
    }
    const target = this.getPreferredContainer(v, nsp);
    if (!this.ui.wrap.isConnected || this.ui.wrap.parentElement !== target) {
      this.attachUIToVideo(v, preserveManual, target);
      return true;
    }
    return spChanged;
  }

  setActiveVideo(v, opts = {}) {
    if (this.activeVideo === v) {
      if (v?.isConnected) {
        ++this.memoryGraceGen; this.clr('idleCleanup');
        const now = performance.now();
        const spInvalid = this.currentScrollParent && this.currentScrollParent !== window && (!this.currentScrollParent.isConnected || !this.composedContains(this.currentScrollParent, v));
        const needCheck = !this.ui.wrap?.isConnected || spInvalid || (now - this._lastContainerCheck >= 400);
        if (needCheck) {
          const changed = this.syncVideoContainer(v, true);
          if ((changed && this.lastPositionedVideo !== v) || (this.needsSlideSettle && this.isVideoSettledInViewport(v))) {
            this.throttledPositionOnVideo();
          }
        } else if (this.needsSlideSettle && this.isVideoSettledInViewport(v)) {
          this.throttledPositionOnVideo();
        }
      }
      return;
    }
    ++this.memoryGraceGen; this.clr('idleCleanup'); this._detCache = null; this._pinCache = null;
    this.abortActiveGesture();
    this._endNativeTempHold();
    if (!(this.isPageSwiping || this.isGliding || this.needsSlideSettle || this.hasPendingReelsBridge)) {
      this.needsSlideSettle = false; this.isCurrentVideoReels = false; this.hasPendingReelsBridge = false; this.lastSlideContainer = null;
    }
    if (this.activeVideo) {
      this.restoreVideoStyles(this.activeVideo);
      this.activeVideo.removeEventListener('timeupdate', this.timeUpdateHandler);
      VID_EV.forEach(ev => this.activeVideo.removeEventListener(ev, this));
      this.videoResizeObserver?.disconnect(); this.videoMutationObserver?.disconnect();
      if (this.currentScrollParent && this.currentScrollParent !== window) {
        this.currentScrollParent.removeEventListener('scroll', this.boundScrollHandler);
        if ('onscrollend' in window) this.currentScrollParent.removeEventListener('scrollend', this.boundScrollEndHandler);
      }
      this.currentScrollParent = null; this._innerHasSticky = false;
    }
    if (this.isTempSpeedBoost) {
      this.isTempSpeedBoost = false;
      if (this.ui.settingsBtn) { this.ui.settingsBtn.style.transform = ''; this.ui.settingsBtn.style.color = ''; }
    }
    this._stopABRaf();
    if (this.abLoop.active || this.abLoop.a !== null || this.abLoop.b !== null) this.resetABLoopState();
    if (this.marker.time !== null || this.marker.returnTo !== null) this.resetMarkerState();
    this.activeVideo = v;
    this._visOverride = 'auto';
    this._hiddenByUser = this._isPillHidden();
    this._userMuted = false;
    this._sleepEndMaxT = 0;
    this._nativeTempHold = Boolean(v && this._arb.isTemporaryOverride(v));
    this.volFightCount = 0; this.lastVolFightTime = 0; this.volFightPauseUntil = 0;
    this.lastPositionedVideo = null;
    this._lastAutoSettle = '';
    this.lastVideoSrc = v ? (v.currentSrc || v.src || '') : '';
    this.dragData = { isDragging: false, pointerId: null };
    this.mode = 'idle';
    if (v) {
      if (!this.isUIBuilt) this.wakeUpUI();
      this._applyInitialSpeedIfNeeded(v);
      if (v.tagName === 'VIDEO') this._probeVideoFps(v);
      this.applyVideoTransform();
      this.applyVideoFilters();
      this.currentScrollParent = this.findScrollableParent(v);
      this._innerHasSticky = this._hasStickyInsideScroller(v, this.currentScrollParent);
      this._lastContainerCheck = performance.now();
      if (this.currentScrollParent && this.currentScrollParent !== window) {
        this.currentScrollParent.addEventListener('scroll', this.boundScrollHandler, PAS);
        if ('onscrollend' in window) this.currentScrollParent.addEventListener('scrollend', this.boundScrollEndHandler, PAS);
      }
      this.attachUIToVideo(v, false, this.getPreferredContainer(v, this.currentScrollParent));
      this.videoResizeObserver.observe(v);
      if (!this.videoMutationObserver) {
        this.videoMutationObserver = new MutationObserver(() => {
          this._detCache = null; this._pinCache = null; this.throttledPositionOnVideo();
        });
      }
      this.videoMutationObserver.observe(v, { attributes: true, attributeFilter: ['style'] });
      this.updateVolume(this.settings.volume, false);
      if (this.audioProfile !== 'off' || this.voiceClarity || this.monoAudio || this.audioNodes.has(v)) {
        const prof = this.audioProfile !== 'off' ? this.audioProfile : (this.voiceClarity ? 'voice' : 'off');
        if (prof !== 'off' || this.audioNodes.has(v)) this.setAudioProfile(prof, v);
        if (this.monoAudio && this.setupAudioBooster(v)) this._syncAudioRouting(v);
      }
      this.toggleTimeUpdateListener();
      this.updateSpeedDisplay(); this.updatePlayPauseIcon(); this.updateStatusLED();
      if (this.ui.settingsMenu?.style.display === 'flex') this.syncSettingsUI();
      if (!this.ui.settingsMenu && !this._menuPrewarmScheduled) {
        this._menuPrewarmScheduled = true;
        const warm = () => {
          this._menuPrewarmScheduled = false;
          if (this.ui.settingsMenu || this._siteDisabled) return;
          if (this.activeVideo && this.mode === 'idle' && !document.hidden) {
            this.ensureSettingsMenu();
          } else if (this.activeVideo && (this._prewarmTries = (this._prewarmTries || 0) + 1) <= 3) {
            this._menuPrewarmScheduled = true;
            this.timers.prewarmMenu = setTimeout(warm, 900);
          }
        };
        if (typeof requestIdleCallback === 'function') requestIdleCallback(warm, { timeout: 1400 });
        else this.timers.prewarmMenu = setTimeout(warm, 650);
      }
    } else {
      this._scheduleAudioSuspend();
      if (this.isCurrentVideoReels) this.hasPendingReelsBridge = true;
      this.scheduleIdleCleanup({ immediateHide: Boolean(opts.immediateHide), reelsDelay: 900 });
    }
  }

  attachUIToVideo(video, preserveManual = false, precomputedTarget = null) {
    const target = precomputedTarget || this.getPreferredContainer(video, this.currentScrollParent);
    if (this.ui.wrap.parentElement && this.ui.wrap.parentElement !== target) {
      this._restoreContainerPosition(this.ui.wrap.parentElement);
    }
    if (target !== document.body && getComputedStyle(target).position === 'static') {
      if (!this._origContainerPos.has(target)) this._origContainerPos.set(target, target.style.position);
      target.style.position = 'relative';
    }
    if (this.ui.wrap.parentElement !== target) {
      this.hasSetWrapPos = false; this._bodyStaticCache.time = 0; target.appendChild(this.ui.wrap);
    }
    this.syncOverlayRoot();
    const hide = this._isPillHidden();
    this._hiddenByUser = hide;
    this.ui.wrap.style.display = hide ? 'none' : 'block';
    this._panelMeasured = false;
    if (!preserveManual) this.setManualPositionState(false);
    this.positionOnVideo();
    this.showUI(true); this.updateSpeedDisplay(); this.updatePlayPauseIcon(); this.updateStatusLED();
    VID_EV.forEach(ev => video.addEventListener(ev, this));
  }

  positionOnVideo(snap = null) {
    if (!this.activeVideo || !this.ui.wrap || this.dragData?.isDragging) return;
    const c = this.calculateDefaultLocalCoords(snap);
    if (c) {
      this.setWrapPosition(c.x, c.y);
      this.lastPositionedVideo = this.activeVideo;
      if (this.needsSlideSettle && !this.isPageSwiping && !this.isGliding && !this._inGlideEnd && this.mode === 'idle') {
        const sk = c.settleKey || '';
        if (sk && this._lastAutoSettle !== sk) {
          this._lastAutoSettle = sk;
          this.startPostSwipeGlideTracker();
        }
      }
      if (this.ui.backdrop?.style.display === 'block') this.syncBackdropCutout();
    }
  }

  handleEvent(e) {
    const v = this.activeVideo;
    if (!v) return;
    switch (e.type) {
      case 'loadedmetadata': {
        const src = v.currentSrc || v.src || '';
        if (src && src !== this.lastVideoSrc) {
          this.lastVideoSrc = src; this._detCache = null; this._userMuted = false; this._sleepEndMaxT = 0;
          this.resetABLoopState(); this.resetMarkerState();
          this._visOverride = 'auto';
          this._syncPillVisibility();
          this._applyInitialSpeedIfNeeded(v);
        }
        this._syncLateAudioFx(v);
        if (v.tagName === 'VIDEO') this._probeVideoFps(v);
        this.updateSpeedDisplay(); this.updatePlayPauseIcon(); this.throttledPositionOnVideo();
        break;
      }
      case 'ended':
        if (this.sleepEndOfVideo) {
          this._finishSleepEndOfVideo(v);
          break;
        }
        if (this.abLoop.active && this.abLoop.a != null && this.abLoop.b != null) { this.seekToTime(v, this.abLoop.a); v.play().catch(() => {}); }
        else if (this.settings.autoplayMode === 'loop') { this.seekToTime(v, 0); v.play().catch(() => {}); }
        else if (this.settings.autoplayMode === 'next' && this._isYouTubeHost()) {
          document.querySelector('.ytp-next-button, .player-controls-content button[aria-label*="Next"]')?.click();
        }
        this._scheduleAudioSuspend();
        this.updateSpeedDisplay(); this.updatePlayPauseIcon();
        break;
      case 'play':
      case 'pause':
        if (e.type === 'play') {
          if (this.audioNodes.has(v)) this._resumeAudioCtx();
          this._syncLateAudioFx(v);
          if (v.tagName === 'VIDEO') this._probeVideoFps(v);
        } else {
          this._scheduleAudioSuspend();
        }
        this.updatePlayPauseIcon(); this.updateSpeedDisplay();
        if (e.type === 'pause' && this.visibleVideos.size > 1 && !this.isPageSwiping && !this.isGliding) {
          for (const ov of this.visibleVideos) {
            if (ov !== v && ov.isConnected && !ov.paused && !ov.ended && ov.readyState >= 1 && !ov.muted && ov.volume > 0.001) { this.debouncedIntersectionEval(); break; }
          }
        } else if (e.type === 'pause' && this._isAudioMode && v.tagName === 'AUDIO') {
          this.debouncedIntersectionEval();
        } else if (this.needsSlideSettle && this.isVideoSettledInViewport(v)) this.throttledPositionOnVideo();
        this.showUI();
        break;
      case 'volumechange': {
        if (this._sleepFading) return;
        const userSite = this._isDraggingSiteVol || Date.now() < this._allowSiteVolUntil;
        if (this.settings.hasCustomVol && !userSite) {
          this._guardVideoVolume(v);
          const want = this.clamp(this.settings.volume, 0, 100) / 100;
          const cur = VOL_DESC?.get ? VOL_DESC.get.call(v) : v.volume;
          const louder = cur > want + 0.004;
          if (louder || (!v.muted && cur > 0.001 && want > 0 && Math.abs(cur - want) > 0.004)) {
            const now = Date.now();
            if (louder) {
              if (now - this._loudClampWin > 1000) { this._loudClampWin = now; this._loudClampCount = 0; }
              if (++this._loudClampCount <= 25) { this.markInternalChange(); this._setNativeVolume(v, want); }
            } else if (now >= this.volFightPauseUntil) {
              if (now - this.lastVolFightTime > 1500) this.volFightCount = 0;
              this.lastVolFightTime = now;
              if (++this.volFightCount > 8) { this.volFightPauseUntil = now + 2000; this.volFightCount = 0; }
              else { this.markInternalChange(); this._setNativeVolume(v, want); }
            }
          }
          this._syncVolSlider(this._getDisplayVolume());
        } else if (!this.isInternalChange) {
          const real = Math.round(v.volume * 100);
          if (!this.boosterEnabled || (userSite && real < 100)) {
            if (!v.muted) {
              if (this.boosterEnabled && real < 100) {
                const nd = this.audioNodes.get(v);
                if (nd?.gainNode) this._setGainValue(nd, this._getTargetGain(real));
              }
              if (real > 0) {
                this.settings.volume = real; this.lastVolume = real;
                if (this.settings.hasCustomVol) this.saveSetting('volume', real);
              } else if (!this.settings.hasCustomVol) this.settings.volume = 0;
            }
            this._syncVolSlider(v.muted ? 0 : real);
          } else this._syncVolSlider(this._getDisplayVolume());
        }
        if (!v.muted) this._userMuted = false;
        this.updateMuteButtonIcon(); this.updateStatusLED();
        break;
      }
    }
  }

  _syncVolSlider(pct) {
    if (this.ui.volSlider && !this._isDraggingOwnVol) {
      this.ui.volSlider.value = pct;
      this.setSliderFill(this.ui.volSlider);
    }
    if (this.ui.volValueEl) this.ui.volValueEl.textContent = `${Math.round(pct)}%`;
  }

  handleTimeUpdate() {
    const v = this.activeVideo;
    if (!v) return;
    if (this.sleepEndOfVideo && Number.isFinite(v.duration) && v.duration > 1) {
      if (v.loop && this._sleepEndMaxT >= v.duration - 0.6 && v.currentTime < Math.min(0.6, v.duration * 0.35)) {
        this._finishSleepEndOfVideo(v);
        return;
      }
      if (v.currentTime > this._sleepEndMaxT) this._sleepEndMaxT = v.currentTime;
    }
    if (this.sleepEndAt > 0) {
      const now = Date.now();
      if (now >= this.sleepEndAt) { this._finishSleepTimer(); return; }
      if (!this._sleepFading && now >= this.sleepEndAt - 5000) this._startSleepFade();
    }
    if (this.abLoop.active && this.abLoop.a != null && this.abLoop.b != null && !v.seeking) {
      if (v.currentTime >= this.abLoop.b || v.currentTime < this.abLoop.a - 0.15) this.seekToTime(v, this.abLoop.a);
    }
  }

  toggleTimeUpdateListener() {
    if (!this.activeVideo) return;
    this.activeVideo.removeEventListener('timeupdate', this.timeUpdateHandler);
    if (this.abLoop.active || this.sleepEndAt > 0 || this.sleepEndOfVideo) this.activeVideo.addEventListener('timeupdate', this.timeUpdateHandler);
  }

  findScrollableParent(el) {
    let p = this.getComposedParentElement(el);
    while (p && p !== document.body && p !== document.documentElement) {
      if (p.scrollHeight > p.clientHeight + 2) {
        const ov = getComputedStyle(p).overflowY;
        if (ov === 'scroll' || ov === 'auto' || ov === 'overlay') return p;
      }
      p = this.getComposedParentElement(p);
    }
    return window;
  }

  ensureVideoObservers() {
    if (this.intersectionObserver) return;
    this.intersectionObserver = new IntersectionObserver(e => this.handleIntersection(e), { threshold: [0.04, 0.15, 0.3, 0.45, 0.6, 0.75] });
    this.sizeObserver = new ResizeObserver(entries => {
      let hit = false;
      for (let i = 0; i < entries.length; i++) {
        const v = entries[i].target;
        if (!v.isConnected) { this.sizeObserver.unobserve(v); continue; }
        const box = entries[i].borderBoxSize?.[0];
        if (box && (box.inlineSize < 40 || box.blockSize < 40)) continue;
        if (v === this.activeVideo || !this.isVideoInViewport(v)) continue;
        this.visibleVideos.add(v); hit = true;
      }
      if (hit) this.debouncedIntersectionEval();
    });
  }

  setupObservers() {
    const existing = document.querySelectorAll('video');
    let found = existing.length > 0;
    if (found) {
      this.wakeUpUI();
      this.ensureVideoObservers();
      existing.forEach(v => {
        if (!this._shouldIgnoreMedia(v)) {
          this._enforceCustomVolume(v);
          this.intersectionObserver.observe(v);
          if (this.isVideoInViewport(v)) this.visibleVideos.add(v);
        }
      });
    }
    if (this.settings.audioSupport) {
      const auds = document.querySelectorAll('audio');
      if (auds.length) { auds.forEach(a => { this._enforceCustomVolume(a); this._trackedAudios.add(a); }); found = true; }
    }
    if (document.body && this._scanSubtreeShadows(document.body, { left: 600 })) found = true;
    if (this._scanAccessibleIframes(document)) found = true;
    if (found) {
      if (document.hidden) this._pendingVisEval = true;
      else this.evaluateActive();
      setTimeout(() => this.evaluateActive(), 80);
    }
    const rawH = (location.hostname || '').toLowerCase();
    const sc = SITES[rawH] || SITES[rawH.replace(/^www\./, '')];
    const root = (sc?.observerRootSelector && document.querySelector(sc.observerRootSelector)) || document.body;
    this.mutationObserver = new MutationObserver(m => this.handleMutation(m));
    this.mutationObserver.observe(root || document.documentElement, { childList: true, subtree: true });
  }

  handleIntersection(entries) {
    let reEval = false;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i], t = e.target;
      if (!t.isConnected) {
        this.intersectionObserver.unobserve(t); this.sizeObserver?.unobserve(t);
        this._arb.release(t); this._initRateApplied.delete(t); this._initObservedSrc.delete(t);
        if (this.visibleVideos.delete(t)) reEval = true;
        if (t === this.activeVideo) this.setActiveVideo(null);
        continue;
      }
      if (e.isIntersecting) {
        this.sizeObserver?.observe(t);
        const ir = e.intersectionRect, visPx = ir ? ir.width * ir.height : 0;
        const baseArea = (t.offsetWidth > 0 && t.offsetHeight > 0) ? t.offsetWidth * t.offsetHeight : (e.boundingClientRect.width * e.boundingClientRect.height);
        const effRatio = baseArea > 0 ? Math.max(e.intersectionRatio, visPx / baseArea) : e.intersectionRatio;
        if (effRatio >= 0.15) { this.visibleVideos.add(t); reEval = true; }
        else if (this.visibleVideos.delete(t)) {
          if (t === this.activeVideo) this.setActiveVideo(null);
          reEval = true;
        }
      } else {
        this.sizeObserver?.unobserve(t);
        if (this.visibleVideos.delete(t)) {
          if (t === this.activeVideo) {
            const r = e.boundingClientRect;
            const scrolledTop = r.width >= 40 && r.height >= 40 && r.bottom < 10 && !this.isCurrentVideoReels && !this.isPageSwiping && !this.isGliding;
            this.setActiveVideo(null, { immediateHide: scrolledTop });
          }
          reEval = true;
        }
      }
    }
    if (reEval) this.debouncedIntersectionEval();
  }

  _pruneDisconnectedMedia(act = this.activeVideo) {
    let actRem = false;
    const drop = m => {
      this.intersectionObserver?.unobserve(m); this.sizeObserver?.unobserve(m);
      this._arb.release(m); this._initRateApplied.delete(m); this._initObservedSrc.delete(m);
      if (m === this.userSelectedVideo) this.clearUserSelection();
      if (m === this.lastPositionedVideo) this.lastPositionedVideo = null;
      if (m === act) actRem = true;
    };
    for (const v of this.visibleVideos) {
      if (!v?.isConnected) { this.visibleVideos.delete(v); drop(v); }
    }
    for (const a of this._trackedAudios) {
      if (!a?.isConnected) { this._trackedAudios.delete(a); drop(a); }
    }
    return actRem;
  }

  handleMutation(muts) {
    if (location.href !== this._lastHref) {
      this._lastHref = location.href;
      this._onUrlChange?.();
      if (!this._siteDisabled) this._triggerNavCheck();
    }
    if (this._siteDisabled) return;
    let addedVid = false, actRem = false, actRep = false, rel = false, needPrune = false, chain = null;
    const act = this.activeVideo;
    const hasAct = n => {
      if (!act || !n) return false;
      if (!chain) chain = this.getComposedAncestors(act);
      return chain.has(n);
    };
    const dropVid = v => {
      if (v.isConnected) return;
      this.intersectionObserver?.unobserve(v); this.sizeObserver?.unobserve(v); this.visibleVideos.delete(v);
      this._trackedAudios.delete(v);
      this._arb.release(v); this._initRateApplied.delete(v); this._initObservedSrc.delete(v);
      if (v === this.userSelectedVideo) this.clearUserSelection();
      if (v === this.lastPositionedVideo) this.lastPositionedVideo = null;
      if (v === act) actRem = true;
    };
    const shBudget = { left: 150 };
    for (let m = 0; m < muts.length; m++) {
      const added = muts[m].addedNodes, removed = muts[m].removedNodes;
      for (let i = 0; i < added.length; i++) {
        const n = added[i];
        if (n.nodeType !== 1 || this.isControllerOrMenuTarget(n)) continue;
        if (act && hasAct(n)) { rel = true; if (act.isConnected) actRep = true; }
        if (this._scanSubtreeShadows(n, shBudget)) { rel = true; addedVid = true; }
        if (n.tagName === 'VIDEO') {
          if (!this._shouldIgnoreMedia(n)) { rel = true; this._enforceCustomVolume(n); this.ensureVideoObservers(); this.intersectionObserver.observe(n); addedVid = true; }
        } else if (n.tagName === 'AUDIO' && this.settings.audioSupport) {
          rel = true; this._enforceCustomVolume(n); this._trackedAudios.add(n); addedVid = true;
        } else if (n.tagName === 'IFRAME') {
          if (this._scanAccessibleIframes(n.parentElement || document)) { rel = true; addedVid = true; }
        } else if (n.firstElementChild !== null && n.getElementsByTagName) {
          const vs = n.getElementsByTagName('video');
          if (vs.length) {
            rel = true; this.ensureVideoObservers();
            for (let j = 0; j < vs.length; j++) {
              if (!this._shouldIgnoreMedia(vs[j])) { this._enforceCustomVolume(vs[j]); this.intersectionObserver.observe(vs[j]); addedVid = true; }
            }
          }
          if (this.settings.audioSupport) {
            const as = n.getElementsByTagName('audio');
            if (as.length) { rel = true; for (let j = 0; j < as.length; j++) { this._enforceCustomVolume(as[j]); this._trackedAudios.add(as[j]); addedVid = true; } }
          }
          if (n.getElementsByTagName('iframe').length && this._scanAccessibleIframes(n)) { rel = true; addedVid = true; }
        }
      }
      for (let i = 0; i < removed.length; i++) {
        const n = removed[i];
        if (n.nodeType !== 1) continue;
        if (act && hasAct(n)) { rel = true; if (act.isConnected) actRep = true; else actRem = true; }
        if (this.ui.wrap && (n === this.ui.wrap || (n.firstElementChild !== null && n.contains(this.ui.wrap)))) rel = true;
        if (n.tagName?.includes('-') || this._getSR(n)) needPrune = true;
        if (n.tagName === 'VIDEO' || n.tagName === 'AUDIO') { rel = true; dropVid(n); }
        else if (n !== this.ui.wrap && n.firstElementChild !== null && n.getElementsByTagName) {
          const vs = n.getElementsByTagName('video');
          if (vs.length) { rel = true; for (let j = 0; j < vs.length; j++) dropVid(vs[j]); }
          const as = n.getElementsByTagName('audio');
          if (as.length) { rel = true; for (let j = 0; j < as.length; j++) dropVid(as[j]); }
        }
      }
    }
    if (needPrune || this.visibleVideos.size > 8 || this._trackedAudios.size > 8) {
      if (this._pruneDisconnectedMedia(act)) { actRem = true; rel = true; }
    }
    if (act?.isConnected && this.ui.wrap && (!this.ui.wrap.isConnected || (addedVid && this.currentScrollParent === window && this.isCurrentVideoReels))) this.syncVideoContainer(act, true);
    if (!rel) return;
    if (actRem && (!act || !act.isConnected)) this.setActiveVideo(null);
    else if (actRep && act?.isConnected) { this._detCache = null; this._lastContainerCheck = 0; this.setActiveVideo(act); }
    if (addedVid || actRem || actRep || (act && !act.isConnected)) this.debouncedMutationEval();
  }

  throttledPositionOnVideo() {
    if (this.isTicking || this.isGliding) return;
    this.isTicking = true;
    requestAnimationFrame(() => {
      this.isTicking = false;
      if (!this.dragData?.isDragging && !this.isGliding && this.activeVideo) this.positionOnVideo();
    });
  }

  onScrollChange(ev = null) {
    if (this.visibleVideos.size > 1) this.debouncedIntersectionEval();
    const v = this.activeVideo;
    if (!v?.isConnected) return;
    const sp = this.currentScrollParent;
    if (sp && sp !== window) {
      if (!sp.isConnected || !this.composedContains(sp, v)) {
        if (this.syncVideoContainer(v, true) && this.lastPositionedVideo === v) return;
        return this.throttledPositionOnVideo();
      }
      if (ev?.target === sp && this.canSkipInnerScrollerPositioning()) return;
      const t = this.getPreferredContainer(v, sp);
      if (this.ui.wrap && (!this.ui.wrap.isConnected || this.ui.wrap.parentElement !== t)) return this.attachUIToVideo(v, true, t);
    }
    this.throttledPositionOnVideo();
  }

  onScrollEnd(ev = null) {
    if (this.mode !== 'idle' || this.isPageSwiping) return;
    if (ev?.target && ev.target !== document && ev.target !== window && ev.target !== this.currentScrollParent) return;
    if (!this.isGliding && !this.needsSlideSettle) return;
    if (this.isGliding) {
      if (!this.activeVideo?.isConnected || !this.isVideoSettledInViewport(this.activeVideo)) return;
      cancelAnimationFrame(this.timers.glideRaf);
      this.timers.glideRaf = null;
      this.isGliding = false;
    }
    this.evaluateActive();
    if (this.activeVideo?.isConnected && !this.dragData?.isDragging) {
      if (this.isVideoSettledInViewport(this.activeVideo)) this.needsSlideSettle = false;
      this._inGlideEnd = true;
      try { this.positionOnVideo(); } finally { this._inGlideEnd = false; }
    }
  }

  anyMenuOpen() {
    return [this.ui.speedMenu, this.ui.skipMenu, this.ui.settingsMenu].some(el => el && el.style.display === 'flex');
  }

  showUI(force = false) {
    if (!this.ui.wrap || !this.activeVideo || this._hiddenByUser) return;
    if (!this.ui.wrap.isConnected) this.syncVideoContainer(this.activeVideo, true);
    if (!force && Date.now() - this.lastRealUserEvent >= 4500) return;
    if (this._uiOpacity !== '1') { this._uiOpacity = '1'; this.ui.wrap.style.opacity = '1'; }
    this.clr('hide');
    if (this.mode === 'idle' && !this.activeVideo.paused && !this.anyMenuOpen()) {
      this.timers.hide = setTimeout(() => this.hideUI(), C.FADE_TIMEOUT);
    }
  }

  hideUI() {
    if (this.activeVideo?.paused || this.mode !== 'idle' || this.anyMenuOpen()) return;
    const op = String(C.FADE_OPACITY);
    if (this.ui.wrap && this._uiOpacity !== op) { this._uiOpacity = op; this.ui.wrap.style.opacity = op; }
  }

  syncBackdropCutout() {
    const bd = this.ui.backdrop, p = this.ui.panel;
    if (!bd || bd.style.display !== 'block') return;
    if (!p || !p.isConnected) { bd.style.clipPath = ''; return; }
    const pr = p.getBoundingClientRect(), br = bd.getBoundingClientRect();
    if (pr.width <= 0 || pr.height <= 0 || br.width <= 0 || br.height <= 0) { bd.style.clipPath = ''; return; }
    const l = Math.max(0, Math.round(pr.left - br.left));
    const t = Math.max(0, Math.round(pr.top - br.top));
    const r = Math.min(Math.round(br.width), Math.round(pr.right - br.left));
    const b = Math.min(Math.round(br.height), Math.round(pr.bottom - br.top));
    bd.style.clipPath = (l < r && t < b)
      ? `polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,${l}px ${t}px,${r}px ${t}px,${r}px ${b}px,${l}px ${b}px,${l}px ${t}px)`
      : '';
  }

  showBackdrop() { this.syncOverlayRoot(); this.ui.backdrop.style.display = 'block'; this.syncBackdropCutout(); }
  hideAllMenus() {
    [this.ui.speedMenu, this.ui.skipMenu, this.ui.settingsMenu].forEach(el => {
      if (!el) return;
      const ae = el.getRootNode?.()?.activeElement;
      if (ae && el.contains(ae)) try { ae.blur(); } catch {}
      el.style.display = 'none';
    });
    this.ui.sleepCustomRow?.classList.remove('mvc-open');
    if (this.ui.backdrop) { this.ui.backdrop.style.display = 'none'; this.ui.backdrop.style.clipPath = ''; }
    clearInterval(this.timers.telemetry); this.timers.telemetry = null;
    this.showUI(true);
  }

  toggleMenu(menuEl, anchorEl) {
    this.syncOverlayRoot();
    if (menuEl.style.display === 'flex') {
      this.hideAllMenus();
    } else {
      this.hideAllMenus();
      menuEl._mvcPointerDownSeen = false; menuEl._mvcOpenedAt = performance.now();
      menuEl.style.visibility = 'hidden';
      menuEl.style.left = '0px';
      menuEl.style.top = '0px';
      menuEl.style.display = 'flex';
      this.placeMenu(menuEl, anchorEl);
      menuEl.style.visibility = '';
      if (menuEl === this.ui.settingsMenu) {
        this.refreshTelemetry();
        this.timers.telemetry = setInterval(() => this.refreshTelemetry(), 1000);
      }
      this.showBackdrop(); this.clr('hide');
    }
  }

  placeMenu(menuEl, anchorEl, lockedAbove = null) {
    const { width: vw, height: vh, ox, oy } = this.vp(), edge = C.EDGE;
    const rect = anchorEl.getBoundingClientRect();
    const spaceAbove = rect.top - (oy + edge) - 8;
    const spaceBelow = (oy + vh) - rect.bottom - edge - 8;
    const fullH = Math.max(110, Math.floor(vh - edge * 2));
    let above = lockedAbove, measured = null;
    if (above === null) {
      menuEl.style.maxHeight = `${fullH}px`;
      measured = this.showAndMeasure(menuEl);
      above = spaceAbove >= measured.h || spaceAbove >= spaceBelow;
    }
    menuEl._mvcOpenAbove = above;
    if (menuEl === this.ui.speedMenu) menuEl.classList.toggle('mvc-opened-above', above);
    const avail = above ? spaceAbove : spaceBelow;
    const targetMaxH = avail >= 180 ? Math.floor(avail) : fullH;
    menuEl.style.maxHeight = `${targetMaxH}px`;
    const { w, h, cbX = 0, cbY = 0 } = (measured && targetMaxH >= measured.h) ? measured : this.showAndMeasure(menuEl);
    const minL = ox + edge, minT = oy + edge;
    const left = this.clamp(rect.left + rect.width / 2 - w / 2, minL, Math.max(minL, ox + vw - w - edge));
    const top = this.clamp(above ? rect.top - h - 8 : rect.bottom + 8, minT, Math.max(minT, oy + vh - h - edge));
    menuEl.style.left = `${Math.round(left - cbX)}px`;
    menuEl.style.top = `${Math.round(top - cbY)}px`;
    if (this.ui.backdrop?.style.display === 'block') this.syncBackdropCutout();
  }

  updatePlayPauseIcon() {
    if (!this.activeVideo || !this.ui.playPauseBtn) return;
    const name = this.activeVideo.ended ? 'replay' : (this.activeVideo.paused ? 'play' : 'pause');
    if (name === this._lastPlayIcon) return;
    this._lastPlayIcon = name;
    this.ui.playPauseBtn.replaceChildren(this.getIcon(name, 17));
  }

  updateSpeedDisplay() {
    if (!this.activeVideo || !this.ui.speedBtn) return;
    const txt = `${this.activeVideo.playbackRate.toFixed(2)}×`;
    if (txt === this._lastSpeedTxt) return;
    const lenChanged = txt.length !== this._lastSpeedTxt.length;
    if (lenChanged) this._panelMeasured = false;
    this._lastSpeedTxt = txt;
    if (this._speedBtnTxt) this._speedBtnTxt.data = txt;
    else this.ui.speedBtn.textContent = txt;
    if (lenChanged && this.ui.backdrop?.style.display === 'block') this.syncBackdropCutout();
  }

  handlePlayPauseClick() {
    if (!this.activeVideo) return;
    if (this.activeVideo.tagName === 'VIDEO') this.setUserSelection(this.activeVideo);
    if (this.activeVideo.paused || this.activeVideo.ended) {
      this.activeVideo.play().catch(() => {});
      this._applyInitialSpeedIfNeeded(this.activeVideo);
    } else {
      if (this.settings.selfCorrect && !this.isTempSpeedBoost && !this._arb.isTemporaryOverride(this.activeVideo) && !this._arb.isSurrendered(this.activeVideo)) {
        if (this.settings.rememberSpeed !== false) { this._hasSavedRate = true; this.saveSetting('last_rate', this.activeVideo.playbackRate, true); }
      }
      this.activeVideo.pause();
    }
    this.updatePlayPauseIcon();
  }

  doSkip(dir) {
    if (!this.activeVideo) return;
    if (this.activeVideo.tagName === 'VIDEO') this.setUserSelection(this.activeVideo);
    this.seekToTime(this.activeVideo, this.activeVideo.currentTime + dir * this.settings.skipSeconds);
  }

  onFullScreenChange() {
    if (!this.isUIBuilt) return;
    cancelAnimationFrame(this.timers.glideRaf);
    ++this.memoryGraceGen; this.clr('idleCleanup'); this.clr('candRetry');
    this.abortActiveGesture();
    this.isPageSwiping = false; this.touchSwipeData.tracking = false; this.isGliding = false;
    this.needsSlideSettle = false; this.isCurrentVideoReels = false; this.hasPendingReelsBridge = false;
    this.lastSlideContainer = null; this.lastPositionedVideo = null; this._detCache = null; this._pinCache = null; this._lastAutoSettle = '';
    this._panelMeasured = false; this._bodyStaticCache.time = 0; this._lastContainerCheck = 0;
    this.clearUserSelection(); this.hideAllMenus(); this.syncOverlayRoot();
    if (this.activeVideo?.isConnected) this.syncVideoContainer(this.activeVideo, false);
    if (!this._getSR(this.fsEl())) this._cleanupFsLayer();
    this.guardianCheck(); this.debouncedIntersectionEval();
    if (!this.activeVideo && this.ui.wrap) this.scheduleIdleCleanup({ reelsDelay: 900 });
  }

  guardianCheck() {
    if (!this.activeVideo || !this.ui.wrap) return;
    this.syncOverlayRoot();
    this.syncVideoContainer(this.activeVideo, true);
  }

  ensureOrigVideoStyles(v) {
    if (!v) return;
    const o = this.origStyles.get(v);
    if (!o) {
      this.origStyles.set(v, { objectFit: v.style.objectFit, transform: v.style.transform, filter: v.style.filter, t: false, f: false });
    } else {
      if (!o.t) { o.objectFit = v.style.objectFit; o.transform = v.style.transform; }
      if (!o.f) o.filter = v.style.filter;
    }
  }

  restoreVideoStyles(v) {
    const o = v && this.origStyles.get(v);
    if (!o || (!o.t && !o.f)) return;
    if (o.t) { v.style.objectFit = o.objectFit; v.style.transform = o.transform; o.t = false; }
    if (o.f) { v.style.filter = o.filter; o.f = false; }
    this.videoMutationObserver?.takeRecords();
  }

  applyVideoTransform() {
    const v = this.activeVideo; if (!v || v.tagName === 'AUDIO') return;
    const { ratio = 'fit', zoom = 1, rotation = 0, flipX = false } = this.settings.transform;
    if (ratio === 'fit' && zoom === 1 && rotation === 0 && !flipX) {
      const o = this.origStyles.get(v);
      if (o?.t) {
        v.style.objectFit = o.objectFit; v.style.transform = o.transform; o.t = false;
        this.videoMutationObserver?.takeRecords();
      }
    } else {
      this.ensureOrigVideoStyles(v);
      const o = this.origStyles.get(v);
      o.t = true;
      v.style.objectFit = ratio === 'fit' ? 'contain' : ratio === 'fill' ? 'cover' : 'fill';
      let effZoom = zoom;
      if (ratio === 'fit' && Math.abs(rotation) % 180 === 90) {
        const w = v.clientWidth || v.videoWidth || 0;
        const h = v.clientHeight || v.videoHeight || 0;
        if (w > 0 && h > 0) effZoom = +(zoom * Math.min(w / h, h / w)).toFixed(4);
      }
      const baseT = o.transform ? `${o.transform} ` : '';
      v.style.transform = `${baseT}scale(${flipX ? -effZoom : effZoom}, ${effZoom}) rotate(${rotation}deg)`;
      this.videoMutationObserver?.takeRecords();
    }
    this.updateStatusLED();
  }

  applyVideoFilters() {
    const v = this.activeVideo; if (!v || v.tagName === 'AUDIO') return;
    const entries = Object.entries(this.settings.filters);
    if (!entries.length) {
      const o = this.origStyles.get(v);
      if (o?.f) {
        v.style.filter = o.filter; o.f = false;
        this.videoMutationObserver?.takeRecords();
      }
    } else {
      this.ensureOrigVideoStyles(v);
      this.origStyles.get(v).f = true;
      v.style.filter = entries.map(([k, val]) => k === 'hue-rotate' ? `hue-rotate(${val}deg)` : `${k}(${val})`).join(' ');
      this.videoMutationObserver?.takeRecords();
    }
    this.updateStatusLED();
  }

  _syncLateAudioFx(v) {
    const needProf = this.audioProfile !== 'off' || this.voiceClarity;
    if (!v || (!this.boosterEnabled && !needProf && !this.monoAudio) || this.audioNodes.has(v)) return;
    if (!this._isCorsBlocked(v)) {
      if (this.boosterEnabled) this.updateVolume(this.settings.volume, false);
      if (needProf) this.setAudioProfile(this.audioProfile !== 'off' ? this.audioProfile : 'voice', v);
      if (this.monoAudio && this.setupAudioBooster(v)) this._syncAudioRouting(v);
    }
    this._syncBoostUI?.();
  }

  _isCorsBlocked(video) {
    if (!video) return false;
    if (this.audioNodes.has(video)) return !this.audioNodes.get(video);
    const src = video.currentSrc || video.src || video.querySelector?.('source[src]')?.src || '';
    if (!src && !video.srcObject) return false;
    if (src && !src.startsWith('blob:') && !src.startsWith('data:') && !video.crossOrigin) {
      try {
        const u = new URL(src, video.ownerDocument?.baseURI || location.href);
        if (u.origin === 'null' || location.origin === 'null') return true;
        if (u.origin !== location.origin) return true;
        if ((u.protocol === 'http:' || u.protocol === 'https:') && typeof performance?.getEntriesByName === 'function') {
          const entries = performance.getEntriesByName(u.href, 'resource');
          if (entries?.length) {
            const e = entries.at(-1);
            const opaque = ('responseStatus' in e)
              ? (e.responseStatus === 0 && e.duration > 0 && e.transferSize === 0 && e.decodedBodySize === 0)
              : (e.duration > 0 && e.requestStart === 0 && e.responseStart === 0 && e.transferSize === 0 && e.decodedBodySize === 0);
            if (opaque) return true;
          }
        }
      } catch {}
    }
    return false;
  }

  _rampParam(param, val, now, tc = 0) {
    if (!param) return;
    try {
      if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(now);
      else { param.cancelScheduledValues(now); param.setValueAtTime(param.value, now); }
      if (tc > 0 && this.sharedAudioCtx?.state === 'running') param.setTargetAtTime(val, now, tc);
      else param.setValueAtTime(val, now);
    } catch {}
  }

  _resumeAudioCtx() {
    this.clr('audioSuspend');
    const ctx = this.sharedAudioCtx;
    if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') {
      ctx.resume?.().catch(() => {});
    }
  }

  _scheduleAudioSuspend() {
    const ctx = this.sharedAudioCtx;
    if (!ctx || ctx.state !== 'running') return;
    this.clr('audioSuspend');
    this.timers.audioSuspend = setTimeout(() => {
      this.timers.audioSuspend = null;
      const c = this.sharedAudioCtx;
      if (!c || c.state !== 'running') return;
      for (const m of this._getTrackedMedia()) {
        if (m.isConnected && !m.paused && !m.ended && this.audioNodes.get(m)) return;
      }
      c.suspend?.().catch(() => {});
    }, 15000);
  }

  _syncAudioRouting(video) {
    const nd = video && this.audioNodes.get(video);
    if (!nd?.source || !this.sharedAudioCtx) return;
    const needNight = this.audioProfile === 'night';
    const needMono = Boolean(this.monoAudio);
    const wantFx = Boolean(this.boosterEnabled || this.audioProfile !== 'off' || this.voiceClarity || needMono);
    const routeKey = wantFx ? `fx${needNight ? '+n' : ''}${needMono ? '+m' : ''}` : 'bypass';
    const disconnectMutable = () => {
      try { nd.source.disconnect(); } catch {}
      try { nd.vocal.disconnect(); } catch {}
      try { nd.compressor.disconnect(); } catch {}
      try { nd.gainNode.disconnect(); } catch {}
      try { nd.monoNode.disconnect(); } catch {}
    };
    if (wantFx) {
      clearTimeout(nd.bypassTimer); nd.bypassTimer = null;
      if (nd.fxActive && nd.routeKey === routeKey) return;
      try {
        disconnectMutable();
        nd.source.connect(nd.hp);
        if (needNight) { nd.vocal.connect(nd.compressor); nd.compressor.connect(nd.gainNode); }
        else nd.vocal.connect(nd.gainNode);
        if (needMono) { nd.gainNode.connect(nd.monoNode); nd.monoNode.connect(this.sharedAudioCtx.destination); }
        else nd.gainNode.connect(this.sharedAudioCtx.destination);
        nd.fxActive = true;
        nd.routeKey = routeKey;
      } catch {}
    } else {
      if (!nd.fxActive && nd.routeKey === 'bypass') return;
      clearTimeout(nd.bypassTimer);
      nd.bypassTimer = setTimeout(() => {
        nd.bypassTimer = null;
        if ((video === this.activeVideo && (this.boosterEnabled || this.audioProfile !== 'off' || this.voiceClarity || this.monoAudio)) || (!nd.fxActive && nd.routeKey === 'bypass') || !this.sharedAudioCtx) return;
        try {
          disconnectMutable();
          nd.source.connect(this.sharedAudioCtx.destination);
          nd.fxActive = false;
          nd.routeKey = 'bypass';
        } catch {}
      }, 80);
    }
  }

  setupAudioBooster(video) {
    if (!video) return false;
    if (this.audioNodes.has(video)) {
      const nd = this.audioNodes.get(video);
      const ok = Boolean(nd);
      if (ok) {
        this._resumeAudioCtx();
        this._syncAudioRouting(video);
      }
      return ok;
    }
    const src = video.currentSrc || video.src || video.querySelector?.('source[src]')?.src || '';
    if (!src && !video.srcObject) return false;
    if (this._isCorsBlocked(video)) return false;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!this.sharedAudioCtx) {
        try { this.sharedAudioCtx = new AC({ latencyHint: 'playback' }); }
        catch { this.sharedAudioCtx = new AC(); }
      }
      this._resumeAudioCtx();
      const now = this.sharedAudioCtx.currentTime;
      const source = this.sharedAudioCtx.createMediaElementSource(video);
      const hp = this.sharedAudioCtx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.setValueAtTime(10, now); hp.Q.setValueAtTime(0.7, now);
      const bass = this.sharedAudioCtx.createBiquadFilter();
      bass.type = 'lowshelf'; bass.frequency.setValueAtTime(90, now); bass.gain.setValueAtTime(0, now);
      const vocal = this.sharedAudioCtx.createBiquadFilter();
      vocal.type = 'peaking'; vocal.frequency.setValueAtTime(2800, now); vocal.Q.setValueAtTime(1.0, now); vocal.gain.setValueAtTime(0, now);
      const gainNode = this.sharedAudioCtx.createGain();
      const comp = this.sharedAudioCtx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-24, now); comp.knee.setValueAtTime(18, now);
      comp.ratio.setValueAtTime(8, now); comp.attack.setValueAtTime(0.005, now); comp.release.setValueAtTime(0.25, now);
      const monoNode = this.sharedAudioCtx.createGain();
      monoNode.channelCount = 1;
      monoNode.channelCountMode = 'explicit';
      monoNode.channelInterpretation = 'speakers';
      hp.connect(bass); bass.connect(vocal);
      this.audioNodes.set(video, { source, hp, bass, vocal, gainNode, compressor: comp, monoNode, fxActive: false, routeKey: '' });
      this._syncAudioRouting(video);
      return true;
    } catch { this.audioNodes.set(video, null); return false; }
  }

  setAudioProfile(profile, video = this.activeVideo) {
    const p = (profile === 'voice' || profile === 'night' || profile === 'bass') ? profile : 'off';
    if (p !== 'off' && (!video || !this.setupAudioBooster(video))) return false;
    this.audioProfile = p;
    this.voiceClarity = (p === 'voice');
    const nd = video && this.audioNodes.get(video);
    if (nd?.hp && nd?.vocal && this.sharedAudioCtx) {
      if (p !== 'off') this._syncAudioRouting(video);
      const now = this.sharedAudioCtx.currentTime;
      const cfg = {
        off: { hp: 10, bass: 0, vocal: 0 },
        voice: { hp: 150, bass: -2, vocal: 5.5 },
        night: { hp: 80, bass: -2, vocal: 2 },
        bass: { hp: 28, bass: 6.5, vocal: 0 }
      }[p];
      this._rampParam(nd.hp.frequency, cfg.hp, now, 0.02);
      if (nd.bass) this._rampParam(nd.bass.gain, cfg.bass, now, 0.02);
      this._rampParam(nd.vocal.gain, cfg.vocal, now, 0.02);
      if (p === 'off') this._syncAudioRouting(video);
      this._applyAudioLevel(this.settings.volume);
    }
    this._syncBoostUI?.();
    this.updateStatusLED();
    return true;
  }

  toggleMonoAudio(video = this.activeVideo) {
    const next = !this.monoAudio;
    if (next && (!video || !this.setupAudioBooster(video))) return false;
    this.monoAudio = next;
    if (video) this._syncAudioRouting(video);
    this._syncBoostUI?.();
    this.updateStatusLED();
    return true;
  }

  applyVoiceClarity(video) {
    return this.setAudioProfile(this.voiceClarity ? 'voice' : 'off', video);
  }

  updateVolume(value, isUser = false) {
    if (!this.activeVideo) return;
    if (isUser) this._abortSleepFadeByUser(false);
    const vol = parseFloat(value);
    if (isUser && Number.isFinite(vol) && vol <= 0) {
      const prev = this.lastVolume > 0 ? this.lastVolume : (this.settings.volume > 0 ? this.settings.volume : 100);
      this._userMuted = true;
      this.markInternalChange(); this.activeVideo.muted = true;
      this._applyAudioLevel(prev); this.settings.volume = prev;
      if (this.settings.hasCustomVol) this.saveSetting('volume', prev, false);
      this._syncVolSlider(0); this.updateMuteButtonIcon(); this.updateStatusLED();
      return;
    }
    const newlyCustom = isUser && !this.settings.hasCustomVol;
    if (isUser) {
      this.settings.hasCustomVol = true; this.volFightCount = 0; this.volFightPauseUntil = 0;
      if (Number.isFinite(vol) && vol > 0) {
        this._userMuted = false;
        if (!this._isDraggingOwnVol) this.lastVolume = vol;
        this.saveSetting('volume', vol, false);
      }
    } else if (!this.settings.hasCustomVol && !this.boosterEnabled) {
      const real = Math.round(this.activeVideo.volume * 100);
      this.settings.volume = real; if (real > 0) this.lastVolume = real;
      this._syncVolSlider(this.activeVideo.muted ? 0 : real); this.updateMuteButtonIcon();
      return;
    }
    this.settings.volume = vol;
    if (this.settings.hasCustomVol) this._guardVideoVolume(this.activeVideo);
    this.markInternalChange();
    if (isUser && vol > 0 && this.activeVideo.muted) this.activeVideo.muted = false;
    this._applyAudioLevel(vol);
    if (newlyCustom) this._enforceAllVideos();
    this._syncVolSlider(this._getDisplayVolume());
    this.updateMuteButtonIcon(); this.updateStatusLED();
  }

  _getTargetGain(vol) {
    const boostGain = (this.boosterEnabled && vol > 100) ? this.clamp(vol, 100, 300) / 100 : 1;
    const makeup = this.audioProfile === 'night' ? 1.45 : 1;
    return Math.min(3.5, boostGain * makeup);
  }

  _applyAudioLevel(vol) {
    const v = this.activeVideo, nd = this.audioNodes.get(v);
    if (this.boosterEnabled) {
      this.setupAudioBooster(v);
      const n2 = this.audioNodes.get(v);
      if (vol <= 100 || !n2?.gainNode) {
        this._setNativeVolume(v, this.clamp(vol, 0, 100) / 100);
        if (n2?.gainNode) this._setGainValue(n2, this._getTargetGain(vol));
      } else {
        this._setNativeVolume(v, 1);
        this._setGainValue(n2, this._getTargetGain(vol));
      }
    } else {
      if (nd?.gainNode) this._setGainValue(nd, this._getTargetGain(Math.min(vol, 100)));
      this._syncAudioRouting(v);
      this._setNativeVolume(v, this.clamp(vol, 0, 100) / 100);
    }
  }

  toggleMute() {
    if (!this.activeVideo) return;
    this._abortSleepFadeByUser(true);
    const muted = this.settings.volume <= 0 || Boolean(this.activeVideo.muted);
    if (!muted) {
      this._userMuted = true;
      this.lastVolume = this.settings.volume > 0 ? this.settings.volume : 100;
      this.markInternalChange(); this.activeVideo.muted = true;
      this._syncVolSlider(0);
      this.updateMuteButtonIcon(); this.updateStatusLED();
    } else {
      this._userMuted = false;
      const restore = this.settings.volume > 0 ? this.settings.volume : (this.lastVolume || 100);
      this.markInternalChange(); this.activeVideo.muted = false;
      if (this.boosterEnabled) this.updateVolume(restore, false);
      else {
        if (this.settings.hasCustomVol || this.activeVideo.volume <= 0.001) this._setNativeVolume(this.activeVideo, this.clamp(restore, 1, 100) / 100);
        const d = Math.round(this.activeVideo.volume * 100);
        this.settings.volume = d;
        this._syncVolSlider(d);
        if (this.settings.hasCustomVol) this.saveSetting('volume', d, true);
        this.updateMuteButtonIcon(); this.updateStatusLED();
      }
    }
  }

  updateMuteButtonIcon() {
    if (!this.ui.muteBtn) return;
    const muted = this.settings.volume <= 0 || Boolean(this.activeVideo?.muted);
    if (muted === this._lastMutedIcon) return;
    this._lastMutedIcon = muted;
    const lbl = muted ? 'Unmute' : 'Mute';
    this.ui.muteBtn.title = lbl; this.ui.muteBtn.setAttribute('aria-label', lbl);
    this.ui.muteBtn.replaceChildren(this.getIcon(muted ? 'volOff' : 'volOn', 15));
  }

  formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '00:00';
    const t = Math.floor(sec), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    const mm = String(m).padStart(2, '0'), ss = String(s).padStart(2, '0');
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  }

  vibrate(ms = 10) { if (navigator.vibrate) try { navigator.vibrate(ms); } catch {} }
  _syncToastBottom() {
    if (!this.ui.toast) return;
    const v = this.vp(), layH = window.innerHeight || v.h;
    const kbOff = window.visualViewport ? Math.max(0, layH - (v.oy + v.height)) : 0;
    const gap = v.height < 260 ? 18 : 82;
    const bot = this.clamp(kbOff + gap, 14, Math.max(14, layH - v.oy - 50));
    this.ui.toast.style.bottom = `${Math.round(bot)}px`;
  }

  showToast(msg, ms = 1400) {
    if (!this.ui.toast) return;
    this.syncOverlayRoot();
    this._syncToastBottom();
    this.ui.toast.textContent = msg;
    this.ui.toast.classList.add('mvc-toast-on');
    this.clr('toast');
    this.timers.toast = setTimeout(() => {
      if (this.ui.toast) this.ui.toast.classList.remove('mvc-toast-on');
    }, ms);
  }

  showAndMeasure(el) {
    if (el.style.display === 'flex') {
      const r = el.getBoundingClientRect();
      return { w: r.width, h: r.height, cbX: r.left - (parseFloat(el.style.left) || 0), cbY: r.top - (parseFloat(el.style.top) || 0) };
    }
    const prev = { display: el.style.display, visibility: el.style.visibility, left: el.style.left, top: el.style.top };
    Object.assign(el.style, { display: 'flex', visibility: 'hidden', left: '0px', top: '0px' });
    const r = el.getBoundingClientRect();
    Object.assign(el.style, prev);
    return { w: r.width, h: r.height, cbX: r.left, cbY: r.top };
  }

  injectStyles() {
    const existing = document.getElementById('mvc-styles');
    if (existing?.sheet) return;
    if (this._sharedSheet && document.adoptedStyleSheets?.includes(this._sharedSheet)) return;
    if (!existing) {
      const target = document.head || document.documentElement;
      if (target) {
        const s = document.createElement('style');
        s.id = 'mvc-styles';
        const nonce = document.querySelector('style[nonce], script[nonce]')?.nonce;
        if (nonce) s.nonce = nonce;
        s.textContent = this._getStyles();
        target.appendChild(s);
        if (s.sheet) return;
        try { s.remove(); } catch {}
      }
    }
    this._adoptSheet(document);
  }

  _refreshStyles(remeasure = false) {
    const css = this._getStyles();
    if (this._sharedSheet && typeof this._sharedSheet.replaceSync === 'function') {
      try { this._sharedSheet.replaceSync(css); } catch {}
    }
    const docStyle = document.getElementById('mvc-styles');
    if (docStyle) docStyle.textContent = css;
    const fsRoot = this._fsLayer?.getRootNode?.();
    if (fsRoot && fsRoot !== document) {
      const fsStyle = fsRoot.querySelector?.('#mvc-styles');
      if (fsStyle) fsStyle.textContent = css;
    }
    const wrapRoot = this.ui?.wrap?.getRootNode?.();
    if (wrapRoot && wrapRoot !== document && wrapRoot !== fsRoot) {
      const wStyle = wrapRoot.querySelector?.('#mvc-styles');
      if (wStyle) wStyle.textContent = css;
    }
    if (this.isUIBuilt) {
      this.injectStyles();
      if (this._fsLayer?.isConnected) this.ensureContainerStyles(this._fsLayer);
      if (this.ui?.wrap?.isConnected) this.ensureContainerStyles(this.ui.wrap);
      if (remeasure) {
        this._panelMeasured = false;
        if (this.activeVideo) this.positionOnVideo();
      }
    }
  }

  _getStyles() {
    const z = C.MAX_Z, M = '.mvc-menu.mvc-menu', P = '.mvc-ui-wrap .mvc-panel';
    return `.mvc-ui-wrap,.mvc-menu,.mvc-toast{--mvc-scheme:dark;--mvc-accent:#38bdf8;--mvc-accent-hi:#bae6fd;--mvc-accent-deep:#0284c7;--mvc-cta-fg:#fff;--mvc-accent-subtle:rgba(56,189,248,.26);--mvc-accent-border:rgba(186,230,253,.74);--mvc-mint:#30d158;--mvc-text:#ffffff;--mvc-muted:rgba(241,245,249,.80);--mvc-solid-fill:linear-gradient(180deg,#ffffff 0%,#e0f2fe 100%);--mvc-solid-bd:#ffffff;--mvc-text-on-solid:#0f172a;--mvc-r-pill:999px;--mvc-r-pbtn:999px;--mvc-r-menu:25px;--mvc-r-speed:23px;--mvc-r-card:17px;--mvc-r-ctrl:999px;--mvc-r-item:13px;--mvc-r-track:999px;--mvc-r-seg:999px;--mvc-btn-w:35px;--mvc-btn-h:31px;--mvc-spd-minw:52px;--mvc-spd-fs:12.5px;--mvc-panel-gap:3.5px;--mvc-panel-pad:4.5px 5.5px;--mvc-panel-bg:radial-gradient(115% 75% at 18% -30%,rgba(255,255,255,.22) 0%,rgba(255,255,255,.02) 48%,rgba(8,14,26,.14) 100%),radial-gradient(85% 55% at 84% 130%,rgba(224,242,254,.16) 0%,transparent 58%);--mvc-panel-rim:0 none;--mvc-toast-rim:.5px solid rgba(255,255,255,.48);--mvc-rim-op:1;--mvc-rim-grad:radial-gradient(50% 120% at 8% 10%,rgba(255,255,255,.86) 0%,rgba(224,242,254,.34) 44%,rgba(255,255,255,.08) 76%),radial-gradient(50% 120% at 92% 90%,rgba(255,255,255,.78) 0%,rgba(186,230,253,.32) 44%,rgba(255,255,255,.06) 76%);--mvc-panel-sh:0 10px 26px -5px rgba(0,0,0,.38),0 2px 6px -1px rgba(0,0,0,.22),0 0 0 .5px rgba(8,14,26,.22),inset 0 1.2px 1.6px -0.4px rgba(255,255,255,.64),inset 0 -1.8px 3px -1.2px rgba(186,230,253,.42),inset 2.5px 0 3.5px -2px rgba(255,255,255,.32),inset -2.5px 0 3.5px -2px rgba(224,242,254,.28);--mvc-btn-bg:radial-gradient(100% 80% at 50% -18%,rgba(255,255,255,.20) 0%,rgba(255,255,255,.01) 56%,rgba(8,15,28,.12) 100%);--mvc-btn-bd:rgba(255,255,255,.32);--mvc-btn-sh:0 0 0 .5px rgba(6,12,24,.18),inset 0 1px .5px rgba(255,255,255,.74),inset 0 -.8px 1px rgba(186,230,253,.22);--mvc-btn-hover-bg:radial-gradient(110% 90% at 50% -10%,rgba(255,255,255,.34) 0%,rgba(255,255,255,.08) 68%,rgba(8,15,28,.12) 100%);--mvc-btn-hover-bd:rgba(255,255,255,.68);--mvc-play-bg:radial-gradient(105% 85% at 50% -12%,rgba(255,255,255,.26) 0%,rgba(255,255,255,.02) 60%,rgba(8,15,28,.11) 100%);--mvc-play-bd:rgba(255,255,255,.42);--mvc-spd-bg:radial-gradient(110% 90% at 50% -15%,rgba(186,230,253,.34) 0%,rgba(56,189,248,.12) 55%,rgba(12,74,110,.20) 100%);--mvc-spd-bd:rgba(186,230,253,.62);--mvc-spd-sh:0 0 0 .5px rgba(6,12,24,.22),inset 0 1.1px .5px rgba(255,255,255,.88),inset 0 -1px 1.1px rgba(125,211,252,.44);--mvc-spd-fg:#ffffff;--mvc-rw:#ffffff;--mvc-fw:#ffffff;--mvc-icon-sh:drop-shadow(0 1px 1.6px rgba(6,12,24,.86));--mvc-txt-sh:0 0 1.6px rgba(6,12,24,.95),0 1px 2.4px rgba(6,12,24,.75);--mvc-menu-bg:radial-gradient(120% 60% at 20% -10%,rgba(255,255,255,.26) 0%,transparent 60%),linear-gradient(168deg,rgba(16,26,42,.78) 0%,rgba(10,16,28,.84) 100%);--mvc-menu-bd:.5px solid rgba(255,255,255,.56);--mvc-menu-sh:0 0 0 .75px rgba(6,12,24,.32),0 20px 46px -8px rgba(0,0,0,.44),inset 0 1.4px .7px rgba(255,255,255,.82),inset 0 -1px 1.4px rgba(186,230,253,.24);--mvc-speed-bg:radial-gradient(120% 60% at 20% -10%,rgba(255,255,255,.24) 0%,transparent 60%),linear-gradient(168deg,rgba(16,26,42,.76) 0%,rgba(10,16,28,.82) 100%);--mvc-speed-bd:.5px solid rgba(255,255,255,.56);--mvc-card-bg:linear-gradient(180deg,rgba(255,255,255,.12) 0%,rgba(255,255,255,.04) 100%);--mvc-card-bd:rgba(255,255,255,.22);--mvc-well-bg:rgba(6,12,24,.34);--mvc-well-bd:rgba(255,255,255,.18);--mvc-ctrl-bg:linear-gradient(180deg,rgba(255,255,255,.16) 0%,rgba(255,255,255,.06) 100%);--mvc-ctrl-hover:rgba(255,255,255,.24);--mvc-ctrl-bd:rgba(255,255,255,.26);--mvc-tab-active-bg:linear-gradient(180deg,rgba(255,255,255,.32) 0%,rgba(56,189,248,.26) 100%);--mvc-tab-active-fg:#fff;--mvc-inp-bg:rgba(6,12,24,.40);--mvc-opt-bg:#101a2a;--mvc-opt-fg:#f8fafc;--mvc-track-bg:rgba(255,255,255,.26);--mvc-thumb-bg:#fff;--mvc-sw-off:rgba(15,23,42,.42);--mvc-toast-bg:radial-gradient(120% 100% at 50% -10%,rgba(255,255,255,.30) 0%,rgba(12,20,34,.58) 100%);--mvc-danger-fg:#fecdd3;--mvc-danger-bg:rgba(244,63,94,.20);--mvc-danger-bd:rgba(253,164,175,.38);--mvc-skip-rw-bg:radial-gradient(110% 90% at 20% 0%,rgba(255,228,230,.24) 0%,transparent 60%),linear-gradient(170deg,rgba(44,24,34,.78) 0%,rgba(18,12,18,.84) 100%);--mvc-skip-fw-bg:radial-gradient(110% 90% at 20% 0%,rgba(186,230,253,.26) 0%,transparent 60%),linear-gradient(170deg,rgba(16,38,52,.78) 0%,rgba(10,20,30,.84) 100%);--mvc-skip-rw-fg:#ffe4e6;--mvc-skip-fw-fg:#e0f2fe;--mvc-fine-sm-bg:linear-gradient(180deg,rgba(56,189,248,.26) 0%,rgba(14,116,144,.18) 100%);--mvc-fine-sm-hover:rgba(56,189,248,.36);--mvc-fine-sm-bd:rgba(125,211,252,.52);--mvc-fine-sm-fg:#e0f2fe;--mvc-fine-lg-bg:linear-gradient(180deg,rgba(251,191,36,.26) 0%,rgba(180,83,9,.18) 100%);--mvc-fine-lg-hover:rgba(251,191,36,.36);--mvc-fine-lg-bd:rgba(253,230,138,.52);--mvc-fine-lg-fg:#fef3c7;color-scheme:var(--mvc-scheme,dark);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-sizing:border-box;direction:ltr;text-transform:none;letter-spacing:-.01em;font-style:normal;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}
.mvc-ui-wrap svg,.mvc-menu svg{flex-shrink:0}.mvc-ui-wrap svg,.mvc-ui-wrap svg *,.mvc-menu svg,.mvc-menu svg *{pointer-events:none!important}
div.mvc-fs-layer.mvc-fs-layer{position:fixed!important;inset:0!important;z-index:${z - 4}!important;pointer-events:none!important;background:transparent!important;margin:0!important;padding:0!important;border:0!important}
.mvc-panel,.mvc-btn,.mvc-fine-btn,.mvc-speed-toggle,.mvc-speed-item,.mvc-custom-speed-btn,.mvc-skip-btn{user-select:none;-webkit-user-select:none}
.mvc-btn-speed,.mvc-fine-btn,.mvc-speed-item,.mvc-custom-inp,.mvc-skip-btn,.mvc-tele-badge,.mvc-settings-value,.mvc-boost-pill,.mvc-step-inp{font-variant-numeric:tabular-nums}
.mvc-ui-wrap :focus-visible,${M} :focus-visible{outline:2px solid var(--mvc-accent-hi)!important;outline-offset:2px}
.mvc-ui-wrap{position:absolute;left:0;top:0;z-index:${z - 2};contain:layout style;display:none;opacity:0;pointer-events:auto!important;transition:opacity .32s cubic-bezier(.22,1,.36,1)}
.mvc-ui-wrap.mvc-active-gpu{will-change:transform}
.mvc-ui-wrap.mvc-audio-dock{position:fixed!important;left:0!important;top:0!important}
${P}{position:relative;overflow:hidden;display:flex;align-items:center;gap:var(--mvc-panel-gap);padding:var(--mvc-panel-pad);width:fit-content;box-sizing:border-box;border-radius:var(--mvc-r-pill);color:var(--mvc-text);cursor:grab;background:var(--mvc-panel-bg);border:var(--mvc-panel-rim);box-shadow:var(--mvc-panel-sh);touch-action:none!important;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;pointer-events:auto!important;transition:transform .18s cubic-bezier(.22,1,.36,1),box-shadow .18s ease,border-color .18s ease}
${P}::before{content:"";contain:strict;position:absolute;inset:0;border-radius:inherit;padding:1px;opacity:var(--mvc-rim-op,1);background:var(--mvc-rim-grad);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;pointer-events:none}
${P}.mvc-dragging{cursor:grabbing;transform:scale(1.04);border-color:rgba(255,255,255,.72);box-shadow:0 18px 42px rgba(0,0,0,.46),0 2px 8px rgba(0,0,0,.28),inset 0 1.2px .8px rgba(255,255,255,.88)}
${P} button.mvc-btn{position:relative;appearance:none;margin:0;padding:0;width:var(--mvc-btn-w);height:var(--mvc-btn-h);min-width:0;min-height:0;max-width:none;max-height:none;border-radius:var(--mvc-r-pbtn);border:.5px solid var(--mvc-btn-bd);background:var(--mvc-btn-bg);box-shadow:var(--mvc-btn-sh);color:var(--mvc-text);font-family:inherit;font-size:15px;font-weight:600;line-height:1;text-transform:none;letter-spacing:-.01em;font-style:normal;display:flex;align-items:center;justify-content:center;cursor:pointer;box-sizing:border-box;pointer-events:auto!important;touch-action:none!important;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;transition:transform .12s cubic-bezier(.22,1,.36,1),background .14s ease,border-color .14s ease,filter .14s ease}
${P} button.mvc-btn svg{filter:var(--mvc-icon-sh)}
${P} button.mvc-btn svg.mvc-ico-play{transform:translateX(1px)}
@media(hover:hover){${P}:not(.mvc-dragging) button.mvc-btn:not(.mvc-btn-speed):hover{border-color:var(--mvc-btn-hover-bd);background:var(--mvc-btn-hover-bg)}${P}:not(.mvc-dragging) button.mvc-btn-speed:hover{filter:brightness(1.10)}}
${P}:not(.mvc-dragging) button.mvc-btn.mvc-pressed,${P}:not(.mvc-dragging) button.mvc-btn:not(.mvc-btn-speed):active{transform:scale(.88);background:linear-gradient(180deg,rgba(255,255,255,.36) 0%,rgba(255,255,255,.16) 100%);border-color:rgba(255,255,255,.58)}
${P} button.mvc-btn.mvc-hold-pulse{transform:scale(1.09)!important;border-color:rgba(255,255,255,.82)!important;background:rgba(255,255,255,.28)!important}
${P} button.mvc-btn-playpause{background:var(--mvc-play-bg);border-color:var(--mvc-play-bd)}
${P} button.mvc-btn-speed{contain:layout style;width:auto;min-width:var(--mvc-spd-minw);padding:0 10px;border-radius:var(--mvc-r-pbtn);cursor:pointer;font-size:var(--mvc-spd-fs);font-weight:700;letter-spacing:-.015em;color:var(--mvc-spd-fg);background:var(--mvc-spd-bg);border-color:var(--mvc-spd-bd);box-shadow:var(--mvc-spd-sh);text-shadow:var(--mvc-txt-sh)}
${P} button.mvc-btn-rewind{color:var(--mvc-rw)}${P} button.mvc-btn-forward{color:var(--mvc-fw)}${P} button.mvc-btn-settings{color:var(--mvc-text)}
.mvc-status-led{position:absolute;top:4.5px;right:5px;width:5.5px;height:5.5px;border-radius:999px;background:var(--mvc-accent);box-shadow:0 0 6px var(--mvc-accent),0 0 0 1px rgba(15,23,42,.45);opacity:0;transform:scale(.4);pointer-events:none;transition:opacity .2s ease,transform .2s cubic-bezier(.22,1,.36,1)}
.mvc-status-led.mvc-led-on{opacity:1;transform:scale(1)}
.mvc-backdrop{display:none;position:fixed;inset:0;z-index:${z - 3};background:transparent;pointer-events:auto;touch-action:none;overscroll-behavior:none}
${M}{display:none;flex-direction:column;position:fixed;z-index:${z - 1};contain:layout style;min-width:60px;max-height:82vh;max-height:82dvh;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.28) transparent;background:var(--mvc-menu-bg);border-radius:var(--mvc-r-menu);border:var(--mvc-menu-bd);box-shadow:var(--mvc-menu-sh);pointer-events:auto;touch-action:pan-y;-webkit-tap-highlight-color:transparent;padding:9px;color:var(--mvc-text)}
${M} :is(button,input,select){font-family:inherit;box-sizing:border-box;margin:0;min-width:0;min-height:0;max-width:none;max-height:none;text-transform:none;letter-spacing:-.01em;font-style:normal}
${M} input[type="number"]{appearance:textfield}
${M} input[type="number"]::-webkit-outer-spin-button,${M} input[type="number"]::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
${M} input::placeholder{color:var(--mvc-muted)}
${M} button{appearance:none;cursor:pointer}
.mvc-menu.mvc-speed-list{width:min(252px,calc(100vw - 24px));padding:8.5px;gap:6px;border-radius:var(--mvc-r-speed);touch-action:pan-y;overflow-y:auto;background:var(--mvc-speed-bg);border:var(--mvc-speed-bd)}
.mvc-menu.mvc-speed-list.mvc-opened-above{flex-direction:column-reverse}
.mvc-menu.mvc-speed-list.mvc-speed-compact{padding:6px 6.5px;gap:0;border-radius:var(--mvc-r-pill);overflow:hidden}
.mvc-speed-fine-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr)) 28px;gap:4px;align-items:stretch;padding-bottom:6px;border-bottom:.5px solid var(--mvc-well-bd)}
.mvc-speed-list.mvc-opened-above .mvc-speed-fine-row{padding-bottom:0;padding-top:6px;border-bottom:none;border-top:.5px solid var(--mvc-well-bd)}
.mvc-speed-list.mvc-speed-compact .mvc-speed-fine-row{padding-top:0;padding-bottom:0;border-top:none;border-bottom:none}
.mvc-speed-list.mvc-speed-compact .mvc-speed-rows,.mvc-speed-list.mvc-speed-compact .mvc-custom-speed-row{display:none}
.mvc-fine-btn,.mvc-speed-toggle,.mvc-speed-item,.mvc-custom-speed-btn,.mvc-skip-btn{font-weight:650;line-height:1;touch-action:manipulation}
${M} button.mvc-fine-btn{width:100%;padding:7px 2px;border-radius:var(--mvc-r-ctrl);font-size:11.5px;white-space:nowrap;color:var(--mvc-text);background:var(--mvc-ctrl-bg);border:.5px solid var(--mvc-ctrl-bd);box-shadow:0 1px 2.5px rgba(0,0,0,.16),inset 0 1px .4px rgba(255,255,255,.32);transition:transform .1s ease,background .14s ease,filter .14s ease}
${M} button.mvc-fine-btn.mvc-fine-sm{color:var(--mvc-fine-sm-fg);background:var(--mvc-fine-sm-bg);border-color:var(--mvc-fine-sm-bd)}
${M} button.mvc-fine-btn.mvc-fine-lg{color:var(--mvc-fine-lg-fg);background:var(--mvc-fine-lg-bg);border-color:var(--mvc-fine-lg-bd)}
@media(hover:hover){${M} button.mvc-fine-btn.mvc-fine-sm:hover{background:var(--mvc-fine-sm-hover)}${M} button.mvc-fine-btn.mvc-fine-lg:hover{background:var(--mvc-fine-lg-hover)}${M} button.mvc-speed-toggle:hover{background:var(--mvc-ctrl-hover);color:var(--mvc-text)}}
${M} button.mvc-fine-btn:active,${M} button.mvc-speed-toggle:active{transform:scale(.93)}
${M} button.mvc-fine-btn.mvc-fine-sm:active{background:var(--mvc-fine-sm-hover)}
${M} button.mvc-fine-btn.mvc-fine-lg:active{background:var(--mvc-fine-lg-hover)}
${M} button.mvc-speed-toggle{width:28px;padding:0;display:flex;align-items:center;justify-content:center;border-radius:var(--mvc-r-ctrl);color:var(--mvc-muted);background:var(--mvc-ctrl-bg);border:.5px solid var(--mvc-ctrl-bd);box-shadow:0 1px 2.5px rgba(0,0,0,.16),inset 0 1px .4px rgba(255,255,255,.28);transition:transform .1s ease,background .14s ease,color .14s ease}
${M} button.mvc-speed-toggle svg{transition:transform .18s cubic-bezier(.22,1,.36,1)}
.mvc-speed-list:not(.mvc-speed-compact):not(.mvc-opened-above) .mvc-speed-toggle svg,.mvc-speed-list.mvc-speed-compact.mvc-opened-above .mvc-speed-toggle svg{transform:rotate(180deg)}
.mvc-speed-rows{display:flex;flex-direction:column;gap:5px}
.mvc-speed-list.mvc-opened-above .mvc-speed-rows{flex-direction:column-reverse}
.mvc-speed-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
${M} button.mvc-speed-item{padding:8.5px 4px;border-radius:var(--mvc-r-item);font-size:13px;white-space:nowrap;color:var(--mvc-text);background:var(--mvc-ctrl-bg);border:.5px solid var(--mvc-ctrl-bd);box-shadow:0 1px 2px rgba(0,0,0,.14),inset 0 1px .4px rgba(255,255,255,.28);transition:transform .1s ease,background .14s ease,color .14s ease}
@media(hover:hover){${M} button.mvc-speed-item:not(.mvc-opt-active):hover{background:var(--mvc-ctrl-hover)}}
${M} button.mvc-speed-item.mvc-opt-active{color:var(--mvc-text-on-solid);font-weight:750;text-shadow:none;background:var(--mvc-solid-fill);border-color:var(--mvc-solid-bd);box-shadow:0 3px 10px rgba(0,0,0,.24),inset 0 1px 0 rgba(255,255,255,.8)}
${M} button.mvc-speed-item:active{transform:scale(.94)}
.mvc-custom-speed-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;align-items:stretch;padding-top:6px;border-top:.5px solid var(--mvc-well-bd)}
.mvc-speed-list.mvc-opened-above .mvc-custom-speed-row{padding-top:0;padding-bottom:6px;border-top:none;border-bottom:.5px solid var(--mvc-well-bd)}
.mvc-custom-inp{flex:1;width:auto!important;min-width:0;text-align:left!important;padding:5.5px 10px!important;border-radius:var(--mvc-r-ctrl)!important;background:var(--mvc-inp-bg)!important}
.mvc-custom-speed-row .mvc-custom-inp{grid-column:span 2;width:100%!important;font-size:12px!important;padding:6px 10px!important}
${M} button.mvc-custom-speed-btn{grid-column:span 1;width:100%;padding:6px 8px;border-radius:var(--mvc-r-ctrl);font-size:12px;font-weight:700;color:var(--mvc-cta-fg);text-shadow:none;background:linear-gradient(180deg,var(--mvc-accent) 0%,var(--mvc-accent-deep) 100%);border:.5px solid var(--mvc-accent-border);box-shadow:0 2px 6px color-mix(in srgb,var(--mvc-accent) 28%,transparent),inset 0 1px .5px rgba(255,255,255,.48);transition:transform .1s ease,filter .14s ease}
@media(hover:hover){${M} button.mvc-custom-speed-btn:hover{filter:brightness(1.08)}}
${M} button.mvc-custom-speed-btn:active{transform:scale(.93)}
.mvc-menu.mvc-skip-menu{flex-direction:row;gap:4px;padding:4px 5px;border-radius:var(--mvc-r-pill);flex-wrap:nowrap;align-items:center;overflow:hidden;touch-action:manipulation}
.mvc-menu.mvc-skip-menu.mvc-skip-rewind{background:var(--mvc-skip-rw-bg);border:.5px solid rgba(255,255,255,.34)}
.mvc-menu.mvc-skip-menu.mvc-skip-forward{background:var(--mvc-skip-fw-bg);border:.5px solid rgba(255,255,255,.34)}
${M} button.mvc-skip-btn{border-radius:var(--mvc-r-ctrl);padding:6.5px 11px;font-size:12.5px;color:var(--mvc-text);white-space:nowrap;transition:transform .1s ease,background .14s ease;background:var(--mvc-ctrl-bg);border:.5px solid var(--mvc-ctrl-bd);box-shadow:0 1px 2px rgba(0,0,0,.16),inset 0 1px .4px rgba(255,255,255,.32)}
.mvc-menu.mvc-skip-rewind button.mvc-skip-btn{color:var(--mvc-skip-rw-fg)}
.mvc-menu.mvc-skip-forward button.mvc-skip-btn{color:var(--mvc-skip-fw-fg)}
${M} button.mvc-skip-btn:active{transform:scale(.90);background:var(--mvc-ctrl-hover)}
.mvc-toast{position:fixed;z-index:${z};pointer-events:none;border:var(--mvc-toast-rim);opacity:0;visibility:hidden;inset-inline:0;margin-inline:auto;width:fit-content;bottom:82px;transform:translateY(8px) scale(.96);padding:8px 18px;border-radius:var(--mvc-r-pill);background:var(--mvc-toast-bg);box-shadow:0 10px 28px rgba(0,0,0,.38),inset 0 1px .6px rgba(255,255,255,.58);color:var(--mvc-text);font-size:13px;font-weight:650;max-width:88vw;text-align:center;text-shadow:var(--mvc-txt-sh);transition:opacity .24s ease,transform .24s cubic-bezier(.22,1,.36,1),visibility 0s linear .24s}
.mvc-toast.mvc-toast-on{opacity:1;visibility:visible;transform:translateY(0) scale(1);transition-delay:0s}
.mvc-bento-menu{gap:7px;width:min(314px,94vw)}
.mvc-head-row{display:flex;align-items:center;gap:6px}
${M} button.mvc-tele-badge{flex:1;min-width:0;contain:content;text-align:left;padding:6px 12px;border-radius:var(--mvc-r-ctrl);background:var(--mvc-ctrl-bg);border:.5px solid var(--mvc-ctrl-bd);color:var(--mvc-text);font-size:11.5px;font-weight:650;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:inset 0 1px 0 rgba(255,255,255,.20);transition:background .14s ease,transform .1s ease}
@media(hover:hover){${M} button.mvc-tele-badge:hover{background:var(--mvc-ctrl-hover)}}
${M} button.mvc-tele-badge.mvc-tele-live{color:var(--mvc-danger-fg);border-color:var(--mvc-danger-bd);background:var(--mvc-danger-bg)}
${M} button.mvc-tele-badge:active{transform:scale(.97)}
.mvc-head-acts{display:flex;gap:3.5px;flex-shrink:0}
${M} button.mvc-icon-btn{width:27px;height:27px;border-radius:var(--mvc-r-ctrl);color:var(--mvc-text);display:inline-flex;align-items:center;justify-content:center;background:var(--mvc-ctrl-bg);border:.5px solid var(--mvc-ctrl-bd);box-shadow:inset 0 1px 0 rgba(255,255,255,.22);transition:transform .12s cubic-bezier(.22,1,.36,1),background .14s ease,border-color .14s ease}
@media(hover:hover){${M} button.mvc-icon-btn:hover{background:var(--mvc-ctrl-hover)}}
${M} button.mvc-icon-btn.mvc-icon-lit{color:var(--mvc-accent-hi);background:var(--mvc-accent-subtle);border-color:var(--mvc-accent-border)}
${M} button.mvc-icon-btn.mvc-icon-danger{color:var(--mvc-danger-fg);background:var(--mvc-danger-bg);border-color:var(--mvc-danger-bd)}
${M} button.mvc-icon-btn:active{transform:scale(.89)}
.mvc-tab-bar{display:grid;grid-template-columns:repeat(3,1fr);gap:3px;padding:3px;border-radius:var(--mvc-r-track);background:var(--mvc-well-bg);border:.5px solid var(--mvc-well-bd);box-shadow:inset 0 1px 2px rgba(0,0,0,.24)}
${M} button.mvc-tab-btn{border:0;border-radius:var(--mvc-r-seg);padding:5.5px 4px;background:transparent;color:var(--mvc-muted);font-size:11.5px;font-weight:650;transition:color .15s ease,background .15s ease}
${M} button.mvc-tab-btn.mvc-tab-active{background:var(--mvc-tab-active-bg);color:var(--mvc-tab-active-fg);box-shadow:0 2px 6px rgba(0,0,0,.24),inset 0 1px 0 rgba(255,255,255,.32)}
.mvc-tab-pane{display:none;flex-direction:column;gap:6.5px}
.mvc-tab-pane.mvc-pane-active{display:flex}
.mvc-bento-card{display:flex;flex-direction:column;gap:6.5px;padding:8.5px 9.5px;border-radius:var(--mvc-r-card);background:var(--mvc-card-bg);border:.5px solid var(--mvc-card-bd);box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 2px 8px rgba(0,0,0,.12)}
.mvc-card-lbl{font-size:10px;font-weight:750;letter-spacing:.06em;color:var(--mvc-muted)}
.mvc-settings-row{display:flex;justify-content:space-between;align-items:center;gap:6px}
.mvc-settings-label{color:var(--mvc-text);white-space:nowrap;font-size:12px;font-weight:600}
.mvc-settings-value{color:var(--mvc-text);min-width:40px;text-align:right;font-size:12px;font-weight:700}
.mvc-tap-reset{cursor:pointer;color:var(--mvc-accent-hi);text-decoration:underline dotted var(--mvc-accent-border);text-underline-offset:3px}
.mvc-grow{flex:1}
${M} button.mvc-boost-bar{display:flex;align-items:center;justify-content:space-between;gap:5px;padding:6px 9px;border-radius:var(--mvc-r-ctrl);color:var(--mvc-text);font-size:11.5px;font-weight:650;background:var(--mvc-ctrl-bg);border:.5px solid var(--mvc-ctrl-bd);box-shadow:inset 0 1px 0 rgba(255,255,255,.18);transition:background .15s ease,border-color .15s ease,transform .1s ease}
${M} button.mvc-boost-bar:active{transform:scale(.96)}
.mvc-boost-pill{font-size:10px;font-weight:750;padding:2.5px 7.5px;border-radius:999px;background:rgba(255,255,255,.12);color:var(--mvc-muted)}
${M} button.mvc-boost-bar.mvc-boost-on{background:var(--mvc-accent-subtle);border-color:var(--mvc-accent-border);color:var(--mvc-text)}
${M} button.mvc-boost-bar.mvc-boost-on .mvc-boost-pill{background:var(--mvc-solid-fill);color:var(--mvc-text-on-solid)}
${M} input.mvc-settings-input{width:50px;background:var(--mvc-inp-bg);border:.5px solid var(--mvc-ctrl-bd);color:var(--mvc-text);border-radius:var(--mvc-r-ctrl);text-align:center;font-size:12.5px;padding:5px 8px;font-weight:650;box-shadow:inset 0 1px 2px rgba(0,0,0,.24)}
${M} input.mvc-settings-input:focus{border-color:var(--mvc-accent-border)}
${M} select.mvc-settings-select{background:var(--mvc-inp-bg);border:.5px solid var(--mvc-ctrl-bd);color:var(--mvc-text);border-radius:var(--mvc-r-ctrl);font-size:12px;font-weight:600;padding:5.5px 12px;flex-grow:1}
${M} select.mvc-settings-select option{background:var(--mvc-opt-bg);color:var(--mvc-opt-fg)}
.mvc-segmented-group{display:inline-flex;align-items:center;background:var(--mvc-well-bg);border:.5px solid var(--mvc-well-bd);border-radius:var(--mvc-r-track);padding:2.5px;gap:2px;flex:1;min-width:0}
.mvc-segmented-group.mvc-seg-compact{padding:2px;gap:1.5px}
${M} button.mvc-seg-btn{flex:1;border:0;background:transparent;color:var(--mvc-muted);font-size:10.8px;font-weight:650;padding:4.5px 5px;border-radius:var(--mvc-r-seg);white-space:nowrap;transition:color .14s ease,background .14s ease}
${M} .mvc-seg-compact button.mvc-seg-btn{padding:4.5px 2px;font-size:10px}
${M} button.mvc-seg-btn.mvc-seg-active{background:var(--mvc-tab-active-bg);color:var(--mvc-tab-active-fg);box-shadow:0 1.5px 5px rgba(0,0,0,.24),inset 0 1px 0 rgba(255,255,255,.32)}
.mvc-sleep-custom-row{display:none;align-items:center;gap:5px;padding-top:1px}
.mvc-sleep-custom-row.mvc-open{display:flex}
.mvc-grade-row{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}
${M} button.mvc-grade-chip{padding:5px 2px;border-radius:var(--mvc-r-ctrl);font-size:11px;font-weight:650;color:var(--mvc-muted);background:var(--mvc-ctrl-bg);border:.5px solid var(--mvc-ctrl-bd);transition:background .14s ease,color .14s ease,transform .1s ease}
${M} button.mvc-grade-chip:active{transform:scale(.94)}
${M} button.mvc-grade-chip.mvc-grade-active{background:var(--mvc-solid-fill);border-color:var(--mvc-solid-bd);color:var(--mvc-text-on-solid);font-weight:750;box-shadow:0 2px 6px rgba(0,0,0,.22)}
.mvc-stepper{display:inline-flex;align-items:center;border-radius:var(--mvc-r-track);overflow:hidden;border:.5px solid var(--mvc-ctrl-bd);background:var(--mvc-well-bg);padding:1.5px}
${M} button.mvc-step-btn{width:25px;height:23px;border:0;border-radius:var(--mvc-r-seg);background:var(--mvc-ctrl-bg);color:var(--mvc-text);font-size:14px;font-weight:650;transition:background .12s ease,transform .1s ease}
${M} button.mvc-step-btn:active{background:var(--mvc-ctrl-hover);transform:scale(.90)}
${M} input.mvc-step-inp{width:44px;height:23px;border:0;background:transparent;color:var(--mvc-text);text-align:center;font-size:12px;font-weight:700}
.mvc-sw-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:1.5px 0;cursor:pointer}
.mvc-sw-meta{display:flex;flex-direction:column;gap:1px;min-width:0}
.mvc-sw-title{font-size:12px;font-weight:650;color:var(--mvc-text)}
.mvc-sw-sub{font-size:10.3px;color:var(--mvc-muted);line-height:1.25}
${M} button.mvc-sw{position:relative;width:40px;height:23px;padding:0;flex-shrink:0;border-radius:999px;border:.5px solid var(--mvc-ctrl-bd);background-image:none;background-color:var(--mvc-sw-off);box-shadow:inset 0 1px 2px rgba(0,0,0,.24);transition:background-color .2s ease,border-color .2s ease}
.mvc-sw-knob{position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 2px 5px rgba(0,0,0,.36);transition:transform .2s cubic-bezier(.22,1,.36,1)}
${M} button.mvc-sw.mvc-sw-on{background-color:var(--mvc-mint);border-color:color-mix(in srgb,var(--mvc-mint) 65%,#fff)}
${M} button.mvc-sw.mvc-sw-on .mvc-sw-knob{transform:translateX(17px)}
${M} input.mvc-settings-slider{appearance:none;width:100%;flex-grow:1;height:26px;margin:0;padding:0;background:transparent;cursor:pointer;touch-action:none!important}
${M} :is(input.mvc-settings-slider,input.mvc-settings-input,select.mvc-settings-select,input.mvc-step-inp):focus:not(:focus-visible){outline:none}
${M} input.mvc-settings-slider::-webkit-slider-runnable-track{width:100%;height:6px;border-radius:999px;border:0;background:linear-gradient(90deg,var(--mvc-accent) var(--pct,50%),var(--mvc-track-bg) var(--pct,50%))}
${M} input.mvc-settings-slider::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:19px;height:19px;border-radius:50%;background:var(--mvc-thumb-bg);border:.5px solid rgba(0,0,0,.12);box-shadow:0 2px 7px rgba(0,0,0,.40),0 0 0 .5px rgba(255,255,255,.85);margin-top:-6.5px;transition:transform .14s cubic-bezier(.22,1,.36,1)}
${M} input.mvc-settings-slider:active::-webkit-slider-thumb{transform:scale(1.15)}
${M} input.mvc-settings-slider::-moz-range-track{width:100%;height:6px;border-radius:999px;border:0;background:linear-gradient(90deg,var(--mvc-accent) var(--pct,50%),var(--mvc-track-bg) var(--pct,50%))}
${M} input.mvc-settings-slider::-moz-range-thumb{box-sizing:border-box;width:19px;height:19px;border-radius:50%;background:var(--mvc-thumb-bg);border:.5px solid rgba(0,0,0,.12);box-shadow:0 2px 7px rgba(0,0,0,.40),0 0 0 .5px rgba(255,255,255,.85);transition:transform .14s cubic-bezier(.22,1,.36,1)}
${M} input.mvc-settings-slider:active::-moz-range-thumb{transform:scale(1.15)}
${M} button.mvc-settings-btn{font-size:11.5px;padding:5.5px 10px;color:var(--mvc-text);border-radius:var(--mvc-r-ctrl);white-space:nowrap;font-weight:650;background:var(--mvc-ctrl-bg);border:.5px solid var(--mvc-ctrl-bd);box-shadow:0 1px 2.5px rgba(0,0,0,.16),inset 0 1px 0 rgba(255,255,255,.20);transition:transform .1s ease,background .14s ease}
@media(hover:hover){${M} button.mvc-settings-btn:hover{background:var(--mvc-ctrl-hover)}}
${M} button.mvc-settings-btn.mvc-btn-mint{background:color-mix(in srgb,var(--mvc-mint) 34%,transparent);border-color:color-mix(in srgb,var(--mvc-mint) 62%,#fff);color:#fff}
${M} button.mvc-settings-btn.mvc-btn-cyan{background:var(--mvc-accent-subtle);border-color:var(--mvc-accent-border);color:var(--mvc-text)}
${M} button.mvc-settings-btn:active{background:var(--mvc-ctrl-hover);transform:scale(.95)}
.mvc-flex-btn{display:inline-flex;align-items:center;justify-content:center;gap:4.5px}
${M} button.mvc-mute-btn{padding:5.5px 7.5px;border-radius:var(--mvc-r-ctrl);flex-shrink:0}
@media(prefers-reduced-motion:reduce){.mvc-ui-wrap,${P},${P} button.mvc-btn,${M} button,${M} button.mvc-speed-toggle svg,.mvc-toast,.mvc-sw-knob,.mvc-status-led{transition:none!important}.mvc-toast{transform:none!important}${M} input.mvc-settings-slider::-webkit-slider-thumb{transition:none!important}${M} input.mvc-settings-slider::-moz-range-thumb{transition:none!important}}
@media(forced-colors:active){${P},${M},.mvc-toast{border:1px solid CanvasText!important}${P}::before{display:none!important}.mvc-status-led.mvc-led-on,.mvc-sw-knob{background:Highlight!important;border:1px solid CanvasText!important}${M} button.mvc-sw{border:1px solid ButtonText!important}${M} input.mvc-settings-slider::-webkit-slider-runnable-track{border:1px solid CanvasText}${M} input.mvc-settings-slider::-moz-range-track{border:1px solid CanvasText}}`;
  }
}

/* ==================== CUSTOM VIBE ADD-ONS (Edit/Remove Here) ==================== */
const MVC_VIBES = {
  ENABLE_TIME_LEFT: true,
  _qIdx: 0,
  QUOTES: [
    'SubhanAllah • Alhamdulillah • Allahu Akbar',
    'Greetings from Dhaka, Bangladesh',
    'Peace & blessings, InshaAllah'
  ],
  showTimeLeft(ctrl) {
    const quote = this.QUOTES[this._qIdx++ % this.QUOTES.length];
    const t = ctrl.getTelemetry();
    ctrl.showToast(t.live ? `✨ ${quote}` : `${t.detail} • ${quote}`, 3000);
    ctrl.vibrate(8);
  }
};
/* ==================== END CUSTOM VIBE ADD-ONS ==================== */
const _guardSym = Symbol.for('ovc.crystal.pro.active');
if (window[_guardSym]) return;
try { Object.defineProperty(window, _guardSym, { value: true }); } catch { window[_guardSym] = true; }
const ctrl = new MobileVideoController();
const _isExtApi = a => Boolean(
  a && typeof a === 'object' &&
  typeof a.runtime?.id === 'string' && a.runtime.id.length > 0 &&
  typeof a.runtime?.getURL === 'function' &&
  typeof a.storage?.local?.get === 'function' &&
  typeof a.storage?.local?.set === 'function' &&
  typeof a.storage?.onChanged?.addListener === 'function'
);
if (ctrl.settings && ((typeof browser !== 'undefined' && _isExtApi(browser)) || (typeof chrome !== 'undefined' && _isExtApi(chrome)))) {
  ctrl._C = C;
  try { Object.defineProperty(window, '__mvcCtrl', { value: ctrl }); } catch { window.__mvcCtrl = ctrl; }
}

})();
