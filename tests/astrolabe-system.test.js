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

function runRotationTests() {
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
}

function runAlignmentTests() {
  // 9. Exact vs approximate/incorrect match checks
  assert.equal(AstrolabeSystem.isExactRingMatch(135, 135), true, 'Exact match should return true');
  assert.equal(AstrolabeSystem.isExactRingMatch(360, 0), true, 'Equivalent 360 and 0 should match');
  assert.equal(AstrolabeSystem.isExactRingMatch(-15, 345), true, 'Normalized negative angle should match');
  assert.equal(AstrolabeSystem.isExactRingMatch(134, 135), false, '1 deg off must not match');
  assert.equal(AstrolabeSystem.isExactRingMatch(135.2, 135), false, '0.2 deg off must not match');
  assert.equal(AstrolabeSystem.isExactRingMatch(120, 135), false, '1 step off (15 deg) must not match');
  assert.equal(AstrolabeSystem.isExactRingMatch(150, 135), false, '1 step past (15 deg) must not match');
  assert.equal(AstrolabeSystem.isExactRingMatch(NaN, 135), false, 'NaN must not match');

  // 10. Reusable level alignment check across BOTH levels (Sector 01 and Sector 02)
  [LEVEL_REGISTRY[0], LEVEL_REGISTRY[1]].forEach((level) => {
    const state = new GameState();
    state.loadLevel(level);
    state.setStatus(GAME_STATES.PLAYING);

    // Initially unaligned
    assert.equal(state.alignment.allAligned, false, `${level.id} should start unaligned`);
    assert.equal(state.alignment.alignedCount, 0);

    // Rotate ring 0 to one step shy of target -> still NOT aligned
    state.rings[0].currentAngle = AstrolabeSystem.normalizeAngle(state.rings[0].targetBearing - 15);
    let report = state.checkAlignment();
    assert.equal(report.alignedCount, 0, 'Approximate ring 0 position must not count');
    assert.equal(state.rings[0].isAligned, false);

    // Rotate ring 0 one step CW onto exact target -> aligned
    const hit0 = state.rotateRing(1, 0);
    assert.equal(hit0.isAligned, true, `${level.id} ring 0 exact match should detect alignment`);
    assert.equal(state.rings[0].alignFlashTimer, 1, 'Exact match should trigger alignFlashTimer');
    assert.equal(state.alignment.alignedCount, 1);
    assert.equal(state.alignment.allAligned, false, 'Only 1 of 2 rings aligned so far');

    // Rotate ring 1 onto exact target -> both aligned
    state.rings[1].currentAngle = AstrolabeSystem.normalizeAngle(state.rings[1].targetBearing + 15);
    state.checkAlignment();
    const hit1 = state.rotateRing(-1, 1);
    assert.equal(hit1.isAligned, true, `${level.id} ring 1 exact match should detect alignment`);
    assert.equal(state.alignment.alignedCount, 2);
    assert.equal(state.alignment.allAligned, true, `${level.id} should report allAligned=true`);
  });

  // 11. Repeated alignment attempts (align -> unalign -> realign -> unalign -> realign)
  const repeatState = new GameState();
  repeatState.loadLevel(LEVEL_REGISTRY[0]);
  repeatState.setStatus(GAME_STATES.PLAYING);

  // Move outer ring to 120 (one step before 135)
  repeatState.rings[0].currentAngle = 120;
  repeatState.checkAlignment();
  assert.equal(repeatState.rings[0].isAligned, false);

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    // Rotate onto exact match (135)
    const alignedRes = repeatState.rotateRing(1, 0);
    assert.equal(alignedRes.newAngle, 135);
    assert.equal(alignedRes.isAligned, true, `Attempt ${attempt}: should align on 135`);
    assert.equal(repeatState.rings[0].alignFlashTimer, 1, `Attempt ${attempt}: flash should trigger`);

    // Decay flash timer slightly
    repeatState.update(0.1);
    assert.ok(repeatState.rings[0].alignFlashTimer < 1);

    // Rotate off target (150) -> must immediately lose alignment
    const offRes = repeatState.rotateRing(1, 0);
    assert.equal(offRes.newAngle, 150);
    assert.equal(offRes.isAligned, false, `Attempt ${attempt}: 150 must not remain aligned`);
    assert.equal(repeatState.rings[0].alignFlashTimer, 0);

    // Rotate back one step CCW to 135 -> should re-align and re-trigger flash
    const backRes = repeatState.rotateRing(-1, 0);
    assert.equal(backRes.newAngle, 135);
    assert.equal(backRes.isAligned, true, `Attempt ${attempt}: returning to 135 must re-align`);
    assert.equal(repeatState.rings[0].alignFlashTimer, 1);

    // Step back to 120 before next iteration
    repeatState.rotateRing(-1, 0);
    assert.equal(repeatState.rings[0].isAligned, false);
  }
}

runRotationTests();
runAlignmentTests();
console.log('All AstrolabeSystem rotation and alignment tests passed (11/11).');
