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

function runLevelLockTests() {
  assert.equal(LEVEL_REGISTRY.length, 2, 'Should define exactly two levels');
  assert.equal(LEVEL_REGISTRY[0].title, 'Introductory Astrolabe');
  assert.equal(LEVEL_REGISTRY[1].title, 'Magnetic Mine Challenge');

  const manager = new LevelManager(LEVEL_REGISTRY);

  // Level 1 unlocked by default; Level 2 locked initially
  assert.equal(manager.isLevelUnlocked('level-01'), true);
  assert.equal(manager.isLevelUnlocked('level-02'), false);
  assert.equal(manager.isLevelCompleted('level-01'), false);

  // Attempting to select locked Level 2 must fail and keep currentIndex at 0
  const blockedSelect = manager.selectLevelById('level-02');
  assert.equal(blockedSelect, null, 'Locked level cannot be accessed');
  assert.equal(manager.getCurrentLevel().id, 'level-01');
  assert.equal(manager.getNextUnlockedLevel(), null, 'No unlocked next level before Level 1 completion');

  // Completing Level 1 unlocks Level 2
  const unlocked = manager.markLevelCompleted('level-01');
  assert.deepEqual(unlocked, ['level-02']);
  assert.equal(manager.isLevelCompleted('level-01'), true);
  assert.equal(manager.isLevelUnlocked('level-02'), true);

  // Now Level 2 can be selected
  const level2 = manager.selectLevelById('level-02');
  assert.ok(level2);
  assert.equal(level2.id, 'level-02');
}

function runVictoryAndFailureTests() {
  const manager = new LevelManager(LEVEL_REGISTRY);

  // 1. Victory requires all rings aligned + successful triangulation before dawn
  const winState = new GameState();
  winState.loadLevel(manager.selectLevelById('level-01'));
  winState.setStatus(GAME_STATES.PLAYING);

  for (let i = 0; i < 3; i += 1) {
    winState.rotateRing(1, 0);
  }
  for (let i = 0; i < 4; i += 1) {
    winState.rotateRing(1, 1);
  }

  const winResult = winState.confirmTriangulation();
  assert.equal(winResult.valid, true);
  assert.equal(winState.status, GAME_STATES.VICTORY);

  // Conflicting / duplicate transitions from VICTORY must be blocked
  assert.equal(winState.setStatus(GAME_STATES.VICTORY), false, 'Duplicate VICTORY blocked');
  assert.equal(winState.setStatus(GAME_STATES.GAME_OVER), false, 'VICTORY -> GAME_OVER blocked');
  assert.equal(winState.setStatus(GAME_STATES.PAUSED), false, 'VICTORY -> PAUSED blocked');
  assert.equal(winState.status, GAME_STATES.VICTORY);

  // Advancing dawn timer while already in VICTORY must not trigger GAME_OVER
  winState.update(500);
  assert.equal(winState.status, GAME_STATES.VICTORY);

  // 2. Game Over when move budget is exhausted
  const budgetFailState = new GameState();
  budgetFailState.loadLevel({ ...LEVEL_REGISTRY[0], moveBudget: 2 });
  budgetFailState.setStatus(GAME_STATES.PLAYING);

  budgetFailState.rotateRing(-1, 0); // 1 left
  assert.equal(budgetFailState.status, GAME_STATES.PLAYING);
  budgetFailState.rotateRing(-1, 0); // 0 left -> GAME_OVER
  assert.equal(budgetFailState.status, GAME_STATES.GAME_OVER);
  assert.equal(budgetFailState.failureReason, 'BUDGET_EXHAUSTED');

  // Conflicting transitions from GAME_OVER must be blocked
  assert.equal(budgetFailState.setStatus(GAME_STATES.GAME_OVER), false);
  assert.equal(budgetFailState.setStatus(GAME_STATES.VICTORY), false);
  assert.equal(budgetFailState.setStatus(GAME_STATES.PAUSED), false);
  const confirmAfterLoss = budgetFailState.confirmTriangulation();
  assert.equal(confirmAfterLoss.valid, false);
  assert.equal(budgetFailState.status, GAME_STATES.GAME_OVER);

  // Restarting cleanly resets to PLAYING
  budgetFailState.resetCurrentLevel();
  assert.equal(budgetFailState.setStatus(GAME_STATES.PLAYING), true);
  assert.equal(budgetFailState.movesRemaining, 2);
  assert.equal(budgetFailState.failureReason, null);

  // 3. Game Over when dawn limit is reached
  const dawnFailState = new GameState();
  dawnFailState.loadLevel({ ...LEVEL_REGISTRY[0], dawnDurationSeconds: 10 });
  dawnFailState.setStatus(GAME_STATES.PLAYING);

  dawnFailState.update(5);
  assert.equal(dawnFailState.dawnProgress, 0.5);
  assert.equal(dawnFailState.status, GAME_STATES.PLAYING);

  dawnFailState.update(5);
  assert.equal(dawnFailState.dawnProgress, 1);
  assert.equal(dawnFailState.status, GAME_STATES.GAME_OVER);
  assert.equal(dawnFailState.failureReason, 'DAWN_REACHED');
}

runLevelLockTests();
runVictoryAndFailureTests();
console.log('All LevelManager progression, Victory, and Game Over tests passed.');
