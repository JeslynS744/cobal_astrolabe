'use strict';

/**
 * Shared namespace for Cobalt Astrolabe.
 * Structured without bundler dependencies so the project runs cleanly via
 * both local HTTP servers and direct file:// opening.
 */
const _globalRoot = typeof window !== 'undefined' ? window : globalThis;
_globalRoot.CobaltAstrolabe = _globalRoot.CobaltAstrolabe || {};

(function registerConfig(namespace) {
  const GAME_STATES = Object.freeze({
    BOOT: 'BOOT',
    MAIN_MENU: 'MAIN_MENU',
    LEVEL_SELECT: 'LEVEL_SELECT',
    PLAY_MANUAL: 'PLAY_MANUAL',
    SETTINGS: 'SETTINGS',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    VICTORY: 'VICTORY',
    GAME_OVER: 'GAME_OVER'
  });

  const INPUT_ACTIONS = Object.freeze({
    SELECT_RING_PREV: 'SELECT_RING_PREV',
    SELECT_RING_NEXT: 'SELECT_RING_NEXT',
    SELECT_RING_OUTER: 'SELECT_RING_OUTER',
    SELECT_RING_INNER: 'SELECT_RING_INNER',
    ROTATE_CCW: 'ROTATE_CCW',
    ROTATE_CW: 'ROTATE_CW',
    CONFIRM_ALIGNMENT: 'CONFIRM_ALIGNMENT',
    TOGGLE_PAUSE: 'TOGGLE_PAUSE',
    RESET_LEVEL: 'RESET_LEVEL',
    BACK: 'BACK'
  });

  const DEFAULT_SETTINGS = Object.freeze({
    audioEnabled: true,
    musicVolume: 55,
    sfxVolume: 80,
    particlesEnabled: true,
    ambientMotion: true,
    showTelemetry: true
  });

  const GAME_CONFIG = Object.freeze({
    TITLE: 'COBALT ASTROLABE',
    VERSION: '0.3.0-stage',
    LOGICAL_WIDTH: 1280,
    LOGICAL_HEIGHT: 720,
    MAX_DELTA_SECONDS: 0.05,
    INPUT_TIMING: Object.freeze({
      KEY_COOLDOWN_MS: 85,
      CONFIRM_COOLDOWN_MS: 220,
      WHEEL_COOLDOWN_MS: 120,
      WHEEL_STEP_THRESHOLD: 40
    }),
    ASTROLABE: Object.freeze({
      CENTER_X: 640,
      CENTER_Y: 367,
      STEP_DEGREES: 15,
      RING_SPECS: Object.freeze([
        Object.freeze({ id: 'outer', radius: 176, bandWidth: 24, hitPadding: 10 }),
        Object.freeze({ id: 'inner', radius: 120, bandWidth: 22, hitPadding: 10 })
      ])
    }),
    THEME: Object.freeze({
      NAVY_ABYSS: '#040814',
      NAVY_DEEP: '#071126',
      NAVY_MID: '#0c1c3d',
      COBALT_DARK: '#163570',
      COBALT_PRIMARY: '#2563eb',
      COBALT_BRIGHT: '#3b82f6',
      COBALT_GLOW: '#60a5fa',
      COBALT_CYAN: '#38bdf8',
      SILVER_MUTED: '#94a3b8',
      SILVER_LIGHT: '#cbd5e1',
      GOLD_WARM: '#d4a656',
      GOLD_BRIGHT: '#f0c97d',
      GOLD_DEEP: '#8c6526',
      GRID_LINE: 'rgba(96, 165, 250, 0.11)',
      TEXT_PRIMARY: '#eaf1ff',
      TEXT_MUTED: '#94a3b8'
    }),
    KEY_BINDINGS: Object.freeze({
      ArrowUp: INPUT_ACTIONS.SELECT_RING_PREV,
      KeyW: INPUT_ACTIONS.SELECT_RING_PREV,
      ArrowDown: INPUT_ACTIONS.SELECT_RING_NEXT,
      KeyS: INPUT_ACTIONS.SELECT_RING_NEXT,
      Digit1: INPUT_ACTIONS.SELECT_RING_OUTER,
      Numpad1: INPUT_ACTIONS.SELECT_RING_OUTER,
      Digit2: INPUT_ACTIONS.SELECT_RING_INNER,
      Numpad2: INPUT_ACTIONS.SELECT_RING_INNER,
      ArrowLeft: INPUT_ACTIONS.ROTATE_CCW,
      KeyA: INPUT_ACTIONS.ROTATE_CCW,
      ArrowRight: INPUT_ACTIONS.ROTATE_CW,
      KeyD: INPUT_ACTIONS.ROTATE_CW,
      Enter: INPUT_ACTIONS.CONFIRM_ALIGNMENT,
      Space: INPUT_ACTIONS.TOGGLE_PAUSE,
      KeyP: INPUT_ACTIONS.TOGGLE_PAUSE,
      Escape: INPUT_ACTIONS.BACK,
      KeyR: INPUT_ACTIONS.RESET_LEVEL
    })
  });

  namespace.GAME_STATES = GAME_STATES;
  namespace.INPUT_ACTIONS = INPUT_ACTIONS;
  namespace.DEFAULT_SETTINGS = DEFAULT_SETTINGS;
  namespace.GAME_CONFIG = GAME_CONFIG;
})(_globalRoot.CobaltAstrolabe);
