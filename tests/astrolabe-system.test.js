'use strict';

const assert = require('node:assert/strict');

// Load core modules in dependency order into globalThis.CobaltAstrolabe
require('../src/config/game-config.js');
require('../src/levels/level-registry.js');
require('../src/core/astrolabe-system.js');
require('../src/core/game-state.js');

const {
  GAME_CONFIG,
  GAME_STATES,
  LEVEL_REGISTRY,
  AstrolabeSystem,
  GameState
} = globalThis.CobaltAstrolabe;

function runTests() {
  const state = new GameState();
  state.loadLevel(LEVEL_REGISTRY[0]);
  state.setStatus(GAME_STATES.PLAYING);

  // 1. Initializes two altitude rings with independent current and target positions
  assert.equal(state.rings.length, 2, 'Should initialize two altitude rings');
  assert.equal(state.rings[0].currentAngle, 30);
  assert.equal(state.rings[0].targetBearing, 135);
  assert.equal(state.rings[1].currentAngle, 255);
  assert.equal(state.rings[1].targetBearing, 45);
  assert.equal(state.selectedRingIndex, 0);

  // 2. Rotating outer ring clockwise increments by fixed step (15 deg) without moving inner ring
  const innerBefore = state.rings[1].currentAngle;
  const outerResult = state.rotateRing(1, 0);
  assert.equal(outerResult.rotated, true);
  assert.equal(state.rings[0].currentAngle, 45);
  assert.equal(state.rings[1].currentAngle, innerBefore, 'Inner ring must remain unchanged');
  assert.equal(state.rings[0].feedbackTimer, 1, 'Rotating ring should trigger feedback timer');
  assert.equal(state.rings[1].feedbackTimer, 0, 'Unrotated ring should not trigger feedback');

  // 3. Selecting and rotating inner ring counter-clockwise leaves outer ring untouched
  state.selectRing(1);
  assert.equal(state.selectedRingIndex, 1);
  const outerBefore = state.rings[0].currentAngle;
  state.rotateRing(-1);
  assert.equal(state.rings[1].currentAngle, 240);
  assert.equal(state.rings[0].currentAngle, outerBefore, 'Outer ring must remain unchanged');

  // 4. Angle normalization across 0 / 360 boundary
  state.rings[0].currentAngle = 345;
  state.rotateRing(1, 0);
  assert.equal(state.rings[0].currentAngle, 0, '345 + 15 should wrap cleanly to 0');
  state.rotateRing(-1, 0);
  assert.equal(state.rings[0].currentAngle, 345, '0 - 15 should wrap cleanly to 345');

  // 5. Cycling selected ring wraps cleanly between rings 0 and 1
  state.selectRing(0);
  state.cycleSelectedRing(-1);
  assert.equal(state.selectedRingIndex, 1);
  state.cycleSelectedRing(1);
  assert.equal(state.selectedRingIndex, 0);

  // 6. Visual interpolation and feedback decay advance smoothly inside GameState.update()
  state.rings[0].visualAngle = 330;
  state.rings[0].currentAngle = 345;
  state.rings[0].feedbackTimer = 1;
  state.update(0.05);
  assert.ok(
    state.rings[0].visualAngle > 330 && state.rings[0].visualAngle <= 345,
    'visualAngle should ease toward currentAngle'
  );
  assert.ok(
    state.rings[0].feedbackTimer < 1 && state.rings[0].feedbackTimer > 0,
    'feedbackTimer should decay during update'
  );

  // 7. Logical coordinate hit-testing distinguishes outer ring, inner ring, and empty space
  const { CENTER_X, CENTER_Y, RING_SPECS } = GAME_CONFIG.ASTROLABE;
  assert.equal(
    AstrolabeSystem.getRingIndexAtPoint(CENTER_X + RING_SPECS[0].radius, CENTER_Y, state.rings),
    0,
    'Should detect outer ring'
  );
  assert.equal(
    AstrolabeSystem.getRingIndexAtPoint(CENTER_X, CENTER_Y - RING_SPECS[1].radius, state.rings),
    1,
    'Should detect inner ring'
  );
  assert.equal(
    AstrolabeSystem.getRingIndexAtPoint(CENTER_X, CENTER_Y, state.rings),
    -1,
    'Center hub should not match an altitude ring'
  );

  // 8. Bearing calculation matches 0 deg = top, increasing clockwise
  assert.equal(Math.round(AstrolabeSystem.getBearingAtPoint(CENTER_X, CENTER_Y - 100)), 0);
  assert.equal(Math.round(AstrolabeSystem.getBearingAtPoint(CENTER_X + 100, CENTER_Y)), 90);
  assert.equal(Math.round(AstrolabeSystem.getBearingAtPoint(CENTER_X, CENTER_Y + 100)), 180);
  assert.equal(Math.round(AstrolabeSystem.getBearingAtPoint(CENTER_X - 100, CENTER_Y)), 270);

  console.log('All AstrolabeSystem rotation and independence tests passed (8/8).');
}

runTests();
