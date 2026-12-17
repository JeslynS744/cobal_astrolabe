'use strict';

/**
 * Shared namespace for G1108: Cobalt Astrolabe.
 * Structured without bundler dependencies so the project runs cleanly via
 * both local HTTP servers and direct file:// opening.
 */
window.CobaltAstrolabe = window.CobaltAstrolabe || {};

(function registerConfig(namespace) {
  const GAME_STATES = Object.freeze({
    BOOT: 'BOOT',
    MAIN_MENU: 'MAIN_MENU',
    LEVEL_SELECT: 'LEVEL_SELECT',
    PLAY_MANUAL: 'PLAY_MANUAL',
    SETTINGS: 'SETTINGS',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED'
  });

  const INPUT_ACTIONS = Object.freeze({
    MOVE_UP: 'MOVE_UP',
    MOVE_DOWN: 'MOVE_DOWN',
    MOVE_LEFT: 'MOVE_LEFT',
    MOVE_RIGHT: 'MOVE_RIGHT',
    TOGGLE_PAUSE: 'TOGGLE_PAUSE',
    RESET_LEVEL: 'RESET_LEVEL',
    CONFIRM: 'CONFIRM',
    BACK: 'BACK'
  });

  const DEFAULT_SETTINGS = Object.freeze({
    particlesEnabled: true,
    ambientMotion: true,
    masterVolume: 75,
    showTelemetry: true
  });

  const GAME_CONFIG = Object.freeze({
    TITLE: 'COBALT ASTROLABE',
    SUBTITLE_CODE: 'G1108',
    VERSION: '0.2.0-menu',
    LOGICAL_WIDTH: 1280,
    LOGICAL_HEIGHT: 720,
    MAX_DELTA_SECONDS: 0.05,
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
      ArrowUp: INPUT_ACTIONS.MOVE_UP,
      KeyW: INPUT_ACTIONS.MOVE_UP,
      ArrowDown: INPUT_ACTIONS.MOVE_DOWN,
      KeyS: INPUT_ACTIONS.MOVE_DOWN,
      ArrowLeft: INPUT_ACTIONS.MOVE_LEFT,
      KeyA: INPUT_ACTIONS.MOVE_LEFT,
      ArrowRight: INPUT_ACTIONS.MOVE_RIGHT,
      KeyD: INPUT_ACTIONS.MOVE_RIGHT,
      Space: INPUT_ACTIONS.TOGGLE_PAUSE,
      KeyP: INPUT_ACTIONS.TOGGLE_PAUSE,
      Escape: INPUT_ACTIONS.BACK,
      KeyR: INPUT_ACTIONS.RESET_LEVEL,
      Enter: INPUT_ACTIONS.CONFIRM
    })
  });

  namespace.GAME_STATES = GAME_STATES;
  namespace.INPUT_ACTIONS = INPUT_ACTIONS;
  namespace.DEFAULT_SETTINGS = DEFAULT_SETTINGS;
  namespace.GAME_CONFIG = GAME_CONFIG;
})(window.CobaltAstrolabe);
