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
  LEVEL_REGISTRY,
  ProgressionStore,
  LevelManager,
  AstrolabeSystem,
  TriangulationSystem,
  TremorSystem,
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

function solveStateToVictory(state) {
  let guard = 0;
  while (!state.alignment.allAligned && state.status === GAME_STATES.PLAYING && guard < 30) {
    guard += 1;
    const idx = state.rings.findIndex((r) => !r.isAligned);
    const ring = state.rings[idx];
    const delta = AstrolabeSystem.shortestSignedDelta(ring.currentAngle, ring.targetBearing);
    const res = state.rotateRing(delta >= 0 ? 1 : -1, idx);
    assert.equal(res.rotated, true);
  }
  assert.equal(state.alignment.allAligned, true);
  const confirm = state.confirmTriangulation();
  assert.equal(confirm.valid, true);
  assert.equal(state.status, GAME_STATES.VICTORY);
}

function runComprehensiveFunctionalTests() {
  const storage = createMockStorage();
  const store = new ProgressionStore(storage);
  const manager = new LevelManager(LEVEL_REGISTRY, store);
  const state = new GameState();

  // 1. Main menu, Play Manual, Settings, Level Selection navigation & guards
  assert.equal(state.status, GAME_STATES.BOOT);
  assert.equal(state.setStatus(GAME_STATES.MAIN_MENU), true);
  assert.equal(state.setStatus(GAME_STATES.PLAY_MANUAL), true);
  assert.equal(state.setStatus(GAME_STATES.MAIN_MENU), true);
  assert.equal(state.setStatus(GAME_STATES.SETTINGS), true);
  assert.equal(state.setStatus(GAME_STATES.MAIN_MENU), true);
  assert.equal(state.setStatus(GAME_STATES.LEVEL_SELECT), true);

  // Conflicting transition directly from MENU -> VICTORY / GAME_OVER / PAUSED must fail
  assert.equal(state.setStatus(GAME_STATES.VICTORY), false);
  assert.equal(state.setStatus(GAME_STATES.GAME_OVER), false);
  assert.equal(state.setStatus(GAME_STATES.PAUSED), false);

  // 2. Locked Level 2 cannot be accessed before Level 1 completion
  assert.equal(manager.isLevelUnlocked('level-01'), true);
  assert.equal(manager.isLevelUnlocked('level-02'), false);
  assert.equal(manager.selectLevelById('level-02'), null);
  assert.equal(manager.selectLevelById('nonexistent-level'), null);

  // 3. Invalid rotation inputs (zero direction / invalid ring index) do not consume moves
  const level1 = manager.selectLevelById('level-01');
  state.loadLevel(level1);
  assert.equal(state.setStatus(GAME_STATES.PLAYING), true);

  const zeroDir = state.rotateRing(0, 0);
  assert.equal(zeroDir.rotated, false);
  assert.equal(state.movesRemaining, level1.moveBudget);

  const badIndex = state.rotateRing(1, 99);
  assert.equal(badIndex.rotated, false);
  assert.equal(state.movesRemaining, level1.moveBudget);

  // 4. Complete Level 1 -> Victory -> Unlock Level 2 -> Persist across refresh
  solveStateToVictory(state);
  manager.markLevelCompleted('level-01', {
    movesRemaining: state.movesRemaining,
    totalBudget: state.moveBudget,
    elapsedSeconds: 14.5,
    refundsEarned: state.budget.refundsEarned
  });
  assert.equal(manager.isLevelCompleted('level-01'), true);
  assert.equal(manager.isLevelUnlocked('level-02'), true);

  // Simulated browser refresh
  const refreshedManager = new LevelManager(LEVEL_REGISTRY, new ProgressionStore(storage));
  assert.equal(refreshedManager.isLevelCompleted('level-01'), true);
  assert.equal(refreshedManager.isLevelUnlocked('level-02'), true);

  // 5. Complete Level 2 amidst magnetic tremors -> Victory & Summary Persistence
  const level2 = refreshedManager.selectLevelById('level-02');
  assert.ok(level2);
  const state2 = new GameState();
  state2.loadLevel(level2);
  assert.equal(state2.setStatus(GAME_STATES.PLAYING), true);
  assert.equal(state2.tremorsEnabled, true);

  // Trigger one full tremor cycle before solving
  state2.update(8.05);
  assert.equal(state2.tremor.phase, 'WARNING');
  state2.update(3.05);
  assert.equal(state2.tremor.phase, 'ACTIVE');
  state2.update(0.95);
  assert.equal(state2.tremor.phase, 'COOLDOWN');

  // Verify Pause stops timers & preserves state in Level 2
  const prePauseDawn = state2.dawnProgress;
  const prePauseMoves = state2.movesRemaining;
  assert.equal(state2.setStatus(GAME_STATES.PAUSED), true);
  state2.update(30);
  assert.equal(state2.dawnProgress, prePauseDawn);
  assert.equal(state2.movesRemaining, prePauseMoves);
  assert.equal(state2.setStatus(GAME_STATES.PLAYING), true);

  // Solve Level 2 to Victory
  solveStateToVictory(state2);
  refreshedManager.markLevelCompleted('level-02', {
    movesRemaining: state2.movesRemaining,
    totalBudget: state2.moveBudget,
    elapsedSeconds: state2.elapsedSeconds,
    refundsEarned: state2.budget.refundsEarned
  });
  assert.equal(refreshedManager.isLevelCompleted('level-02'), true);
  assert.ok(refreshedManager.getLevelSummary('level-02'));
  assert.equal(refreshedManager.getNextUnlockedLevel(), null, 'No level beyond Level 2');

  // 6. Verify Dawn Limit Game Over works on Level 2 as well
  const dawnState = new GameState();
  dawnState.loadLevel(level2);
  dawnState.setStatus(GAME_STATES.PLAYING);
  dawnState.update(level2.dawnDurationSeconds);
  assert.equal(dawnState.status, GAME_STATES.GAME_OVER);
  assert.equal(dawnState.failureReason, 'DAWN_REACHED');

  // Restart after Game Over restores clean playable state
  dawnState.resetCurrentLevel();
  assert.equal(dawnState.setStatus(GAME_STATES.PLAYING), true);
  assert.equal(dawnState.dawnProgress, 0);
  assert.equal(dawnState.movesRemaining, level2.moveBudget);

  // 7. Verify TriangulationSystem rejects degenerate/collinear star sets
  const collinearArea = TriangulationSystem.calculateTriangleArea([
    { bearing: 0 },
    { bearing: 180 },
    { bearing: 0 }
  ]);
  assert.ok(collinearArea < 0.05);

  // 8. Verify TremorSystem never mutates rings when disabled
  const l1State = new GameState();
  l1State.loadLevel(level1);
  l1State.setStatus(GAME_STATES.PLAYING);
  const beforeAngles = l1State.rings.map((r) => r.currentAngle);
  l1State.update(20);
  assert.deepEqual(
    l1State.rings.map((r) => r.currentAngle),
    beforeAngles,
    'Level 1 must never experience tremor shifts'
  );

  console.log('All comprehensive functional and edge-case tests passed.');
}

runComprehensiveFunctionalTests();
