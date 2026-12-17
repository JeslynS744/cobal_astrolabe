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
    TITLE: 'TITLE',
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
    CONFIRM: 'CONFIRM'
  });

  const GAME_CONFIG = Object.freeze({
    TITLE: 'G1108: Cobalt Astrolabe',
    VERSION: '0.1.0-setup',
    LOGICAL_WIDTH: 1280,
    LOGICAL_HEIGHT: 720,
    MAX_DELTA_SECONDS: 0.05,
    THEME: Object.freeze({
      BACKGROUND_PRIMARY: '#060c1a',
      BACKGROUND_SECONDARY: '#0c1832',
      GRID_LINE: 'rgba(96, 165, 250, 0.12)',
      ACCENT_COBALT: '#3b82f6',
      ACCENT_COBALT_SOFT: 'rgba(96, 165, 250, 0.25)',
      ACCENT_BRASS: '#d4a656',
      TEXT_PRIMARY: '#eaf1ff',
      TEXT_MUTED: '#8fa6cb'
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
      Escape: INPUT_ACTIONS.TOGGLE_PAUSE,
      KeyR: INPUT_ACTIONS.RESET_LEVEL,
      Enter: INPUT_ACTIONS.CONFIRM
    })
  });

  namespace.GAME_STATES = GAME_STATES;
  namespace.INPUT_ACTIONS = INPUT_ACTIONS;
  namespace.GAME_CONFIG = GAME_CONFIG;
})(window.CobaltAstrolabe);
