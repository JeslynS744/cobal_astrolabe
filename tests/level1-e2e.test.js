'use strict';

const assert = require('node:assert/strict');

require('../src/config/game-config.js');
require('../src/levels/level-registry.js');
require('../src/levels/level-manager.js');
require('../src/core/astrolabe-system.js');
require('../src/core/triangulation-system.js');
require('../src/core/move-budget-system.js');
require('../src/core/tremor-system.js');
require('../src/core/game-state.js');

const {
  GAME_STATES,
  LEVEL_REGISTRY,
  LevelManager,
  GameState
} = globalThis.CobaltAstrolabe;

/**
 * End-to-end playthrough test for Level 1 – Introductory Astrolabe:
 * Boot -> Main Menu -> Level Select -> Level 1 Start ->
 * Align Outer Ring -> Attempt Invalid Triangulation ->
 * Align Inner Ring -> Complete Triangulation -> Victory & Level 2 Unlock.
 */
function runLevel1EndToEndTest() {
  const levelManager = new LevelManager(LEVEL_REGISTRY);
  const state = new GameState();

  // 1. Boot -> Main Menu -> Level Selection
  assert.equal(state.setStatus(GAME_STATES.MAIN_MENU), true);
  assert.equal(state.setStatus(GAME_STATES.LEVEL_SELECT), true);
  assert.equal(levelManager.isLevelUnlocked('level-01'), true);
  assert.equal(levelManager.isLevelUnlocked('level-02'), false);

  // 2. Select and start Level 1
  const level1 = levelManager.selectLevelById('level-01');
  assert.ok(level1, 'Level 1 must be selectable');
  state.loadLevel(level1);
  assert.equal(state.setStatus(GAME_STATES.PLAYING), true);

  // Verify Level 1 specification constraints
  assert.equal(state.rings.length, 2, 'Level 1 uses two altitude rings');
  assert.equal(state.tremorsEnabled, false, 'Level 1 must have no active magnetic tremors');
  assert.equal(state.moveBudget, 12);
  assert.equal(state.movesRemaining, 12);
  assert.equal(state.triangulation.referenceStars.length, 3);
  assert.ok(level1.onboardingHints && level1.onboardingHints.step1);

  // 3. Step Outer Ring from 90° -> 135° (3 steps clockwise)
  assert.equal(state.selectedRingIndex, 0);
  state.rotateRing(1); // 105° (11 moves left)
  state.rotateRing(1); // 120° (10 moves left)
  const outerAlign = state.rotateRing(1); // 135° -> exact match! (10 - 1 + 1 = 10 moves left)
  assert.equal(outerAlign.newAngle, 135);
  assert.equal(outerAlign.isAligned, true);
  assert.equal(state.movesRemaining, 10);
  assert.equal(state.alignment.alignedCount, 1);

  // 4. Premature triangulation before Inner Ring is aligned must fail cleanly
  const premature = state.confirmTriangulation();
  assert.equal(premature.valid, false);
  assert.equal(state.status, GAME_STATES.PLAYING);
  assert.equal(state.triangulation.status, 'INVALID');
  assert.equal(levelManager.isLevelUnlocked('level-02'), false);

  // 5. Switch to Inner Ring (index 1) and step from 345° -> 45° (4 steps clockwise)
  state.cycleSelectedRing(1);
  assert.equal(state.selectedRingIndex, 1);

  state.rotateRing(1); // 0° (9 moves left)
  state.rotateRing(1); // 15° (8 moves left)
  state.rotateRing(1); // 30° (7 moves left)
  const innerAlign = state.rotateRing(1); // 45° -> exact match! (7 - 1 + 1 = 7 moves left)

  assert.equal(innerAlign.newAngle, 45);
  assert.equal(innerAlign.isAligned, true);
  assert.equal(state.rings[0].currentAngle, 135, 'Outer ring must remain aligned at 135°');
  assert.equal(state.movesRemaining, 7);
  assert.equal(state.alignment.allAligned, true);

  // Advance simulation slightly (well before 120s dawn limit)
  state.update(15);
  assert.ok(state.dawnProgress > 0 && state.dawnProgress < 0.2);

  // 6. Complete triangulation -> Victory + Unlock Level 2
  const finalTriangulation = state.confirmTriangulation();
  assert.equal(finalTriangulation.valid, true);
  assert.equal(state.status, GAME_STATES.VICTORY);
  assert.equal(state.triangulation.status, 'VALID');
  assert.equal(state.triangulation.isSolved, true);

  const unlocked = levelManager.markLevelCompleted(level1.id);
  assert.deepEqual(unlocked, ['level-02']);
  assert.equal(levelManager.isLevelCompleted('level-01'), true);
  assert.equal(levelManager.isLevelUnlocked('level-02'), true);

  console.log('Level 1 end-to-end playthrough test passed.');
}

runLevel1EndToEndTest();
