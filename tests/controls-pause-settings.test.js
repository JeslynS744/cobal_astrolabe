'use strict';

const assert = require('node:assert/strict');

require('../src/config/game-config.js');
require('../src/levels/level-registry.js');
require('../src/levels/progression-store.js');
require('../src/levels/level-manager.js');
require('../src/core/astrolabe-system.js');
require('../src/core/triangulation-system.js');
require('../src/core/move-budget-system.js');
require('../src/core/tremor-system.js');
require('../src/core/audio-system.js');
require('../src/core/game-state.js');
require('../src/controls/input-controller.js');

const {
  GAME_STATES,
  INPUT_ACTIONS,
  LEVEL_REGISTRY,
  ProgressionStore,
  AstrolabeSystem,
  AudioSystem,
  InputController,
  GameState
} = globalThis.CobaltAstrolabe;

function createMockStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

function runControlAntiRepeatTests() {
  let fakeNow = 1000;
  const firedActions = [];

  const mockCanvas = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }),
    addEventListener: () => {},
    removeEventListener: () => {}
  };

  const controller = new InputController(mockCanvas, {
    nowProvider: () => fakeNow,
    onAction: (action, _event, source) => firedActions.push({ action, source })
  });

  // 1. Direct ring selection bindings Digit1 / Digit2
  controller._handleKeyDown({ code: 'Digit2', repeat: false, target: {}, preventDefault() {} });
  controller._handleKeyDown({ code: 'Digit1', repeat: false, target: {}, preventDefault() {} });
  assert.deepEqual(
    firedActions.map((e) => e.action),
    [INPUT_ACTIONS.SELECT_RING_INNER, INPUT_ACTIONS.SELECT_RING_OUTER]
  );

  // 2. Ignore auto-repeated keydown events (held key)
  firedActions.length = 0;
  controller._handleKeyDown({ code: 'KeyD', repeat: false, target: {}, preventDefault() {} });
  controller._handleKeyDown({ code: 'KeyD', repeat: true, target: {}, preventDefault() {} });
  controller._handleKeyDown({ code: 'KeyD', repeat: true, target: {}, preventDefault() {} });
  assert.equal(firedActions.length, 1, 'Held key repeat events must be ignored');

  // 3. Debounce rapid accidental double-tap within cooldown (85ms)
  fakeNow += 30;
  controller._handleKeyDown({ code: 'KeyD', repeat: false, target: {}, preventDefault() {} });
  assert.equal(firedActions.length, 1, 'Double-tap within 85ms must be ignored');

  fakeNow += 90;
  controller._handleKeyDown({ code: 'KeyD', repeat: false, target: {}, preventDefault() {} });
  assert.equal(firedActions.length, 2, 'Tap after cooldown must be accepted');

  // 4. Accumulate tiny wheel/trackpad ticks and enforce wheel cooldown
  firedActions.length = 0;
  fakeNow = 5000;
  controller._handleWheel({ deltaY: 15, preventDefault() {} });
  controller._handleWheel({ deltaY: 15, preventDefault() {} });
  assert.equal(firedActions.length, 0, 'Sub-threshold wheel deltas should accumulate');

  controller._handleWheel({ deltaY: 15, preventDefault() {} }); // total 45 >= 40
  assert.equal(firedActions.length, 1);
  assert.equal(firedActions[0].action, INPUT_ACTIONS.ROTATE_CW);
  assert.equal(firedActions[0].source, 'wheel');

  // Immediate burst within 120ms cooldown is blocked
  fakeNow += 40;
  controller._handleWheel({ deltaY: 60, preventDefault() {} });
  assert.equal(firedActions.length, 1, 'Wheel burst inside 120ms cooldown must be blocked');
}

function runStateGuardAndPauseTests() {
  // Test consistent control and pause behavior across BOTH levels
  LEVEL_REGISTRY.forEach((level) => {
    const state = new GameState();
    state.loadLevel(level);
    state.setStatus(GAME_STATES.PLAYING);

    // Rotate outer ring once and switch to inner ring
    const r1 = state.rotateRing(1, 0);
    assert.equal(r1.rotated, true);
    assert.equal(state.selectRing(1), true);
    assert.equal(state.selectedRingIndex, 1);

    const expectedMoves = level.moveBudget - 1;
    assert.equal(state.movesRemaining, expectedMoves);

    // Advance 10 seconds of gameplay
    state.update(10);
    const savedElapsed = state.elapsedSeconds;
    const savedDawn = state.dawnProgress;
    const savedOuterAngle = state.rings[0].currentAngle;
    const savedInnerAngle = state.rings[1].currentAngle;

    // Pause -> timers freeze and inputs are rejected
    assert.equal(state.setStatus(GAME_STATES.PAUSED), true);
    state.update(25);
    assert.equal(state.elapsedSeconds, savedElapsed, `${level.id}: pause must freeze elapsed timer`);
    assert.equal(state.dawnProgress, savedDawn, `${level.id}: pause must freeze dawn progress`);

    assert.equal(state.selectRing(0), false, `${level.id}: selectRing blocked while PAUSED`);
    assert.equal(state.cycleSelectedRing(1), false, `${level.id}: cycle blocked while PAUSED`);
    assert.equal(state.rotateRing(1).rotated, false, `${level.id}: rotate blocked while PAUSED`);
    assert.equal(state.confirmTriangulation().valid, false);
    assert.equal(state.rings[1].currentAngle, savedInnerAngle);

    // Resume -> puzzle state and move budget preserved
    assert.equal(state.setStatus(GAME_STATES.PLAYING), true);
    assert.equal(state.selectedRingIndex, 1);
    assert.equal(state.movesRemaining, expectedMoves);
    assert.equal(state.rings[0].currentAngle, savedOuterAngle);
    assert.equal(state.rings[1].currentAngle, savedInnerAngle);

    // Restart from paused/playing restores clean initial level state
    assert.equal(state.setStatus(GAME_STATES.PAUSED), true);
    state.resetCurrentLevel();
    assert.equal(state.setStatus(GAME_STATES.PLAYING), true);
    assert.equal(state.movesRemaining, level.moveBudget);
    assert.equal(state.elapsedSeconds, 0);
    assert.equal(state.dawnProgress, 0);
  });

  // Verify inputs blocked during VICTORY and GAME_OVER
  const endState = new GameState();
  endState.loadLevel(LEVEL_REGISTRY[0]);
  endState.setStatus(GAME_STATES.PLAYING);
  for (let i = 0; i < 3; i += 1) endState.rotateRing(1, 0);
  for (let i = 0; i < 4; i += 1) endState.rotateRing(1, 1);
  assert.equal(endState.confirmTriangulation().valid, true);
  assert.equal(endState.status, GAME_STATES.VICTORY);

  assert.equal(endState.selectRing(0), false, 'selectRing blocked in VICTORY');
  assert.equal(endState.rotateRing(1, 0).rotated, false, 'rotateRing blocked in VICTORY');

  const loseState = new GameState();
  loseState.loadLevel({ ...LEVEL_REGISTRY[0], dawnDurationSeconds: 5 });
  loseState.setStatus(GAME_STATES.PLAYING);
  loseState.update(5);
  assert.equal(loseState.status, GAME_STATES.GAME_OVER);
  assert.equal(loseState.selectRing(1), false, 'selectRing blocked in GAME_OVER');
  assert.equal(loseState.rotateRing(1, 0).rotated, false, 'rotateRing blocked in GAME_OVER');
}

function runSettingsPersistenceTests() {
  const storage = createMockStorage();
  const storeA = new ProgressionStore(storage);
  const stateA = new GameState();
  const audio = new AudioSystem();

  stateA.updateSettings({
    audioEnabled: false,
    musicVolume: 20,
    sfxVolume: 95,
    particlesEnabled: false,
    ambientMotion: false,
    showTelemetry: false
  });
  audio.applySettings(stateA.settings);
  storeA.saveSettings(stateA.settings);

  // Safe no-op audio calls when AudioContext is absent / muted
  assert.equal(audio.isMuted(), true);
  audio.playRotate();
  audio.playMatch();
  audio.playIncorrectAlignment();
  audio.playTremorWarning();
  audio.playTremorImpact();
  audio.playVictory();
  audio.playGameOver();
  audio.playError();
  audio.playUiClick();
  audio.playSfxPreview();
  audio.unlock();
  audio.destroy();

  // Triangulation animation advances cleanly on VICTORY
  const animState = new GameState();
  animState.loadLevel(LEVEL_REGISTRY[0]);
  animState.setStatus(GAME_STATES.PLAYING);
  for (let i = 0; i < 3; i += 1) animState.rotateRing(1, 0);
  for (let i = 0; i < 4; i += 1) animState.rotateRing(1, 1);
  assert.equal(animState.confirmTriangulation().valid, true);
  assert.equal(animState.triangulation.lockAnimProgress, 0);
  animState.update(0.3);
  assert.ok(animState.triangulation.lockAnimProgress > 0);
  animState.update(0.5);
  assert.equal(animState.triangulation.lockAnimProgress, 1);

  // Simulated browser refresh
  const storeB = new ProgressionStore(storage);
  const loaded = storeB.load();
  const stateB = new GameState();
  stateB.updateSettings(loaded.settings);

  assert.equal(stateB.settings.audioEnabled, false);
  assert.equal(stateB.settings.musicVolume, 20);
  assert.equal(stateB.settings.sfxVolume, 95);
  assert.equal(stateB.settings.particlesEnabled, false);
  assert.equal(stateB.settings.ambientMotion, false);
  assert.equal(stateB.settings.showTelemetry, false);
}

runControlAntiRepeatTests();
runStateGuardAndPauseTests();
runSettingsPersistenceTests();
console.log('All controls, anti-repeat, pause, and settings persistence tests passed.');
