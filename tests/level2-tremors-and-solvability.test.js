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
  AstrolabeSystem,
  TremorSystem,
  GameState
} = globalThis.CobaltAstrolabe;

function solveRingsGreedily(state) {
  let guard = 0;
  while (!state.alignment.allAligned && state.status === GAME_STATES.PLAYING && guard < 40) {
    guard += 1;
    const unalignedIndex = state.rings.findIndex((ring) => !ring.isAligned);
    if (unalignedIndex === -1) {
      break;
    }
    const ring = state.rings[unalignedIndex];
    const delta = AstrolabeSystem.shortestSignedDelta(ring.currentAngle, ring.targetBearing);
    const dir = delta >= 0 ? 1 : -1;
    const res = state.rotateRing(dir, unalignedIndex);
    assert.equal(res.rotated, true, `Rotation should succeed while solving (remaining=${state.movesRemaining})`);
  }
}

function runLevel2Tests() {
  const manager = new LevelManager(LEVEL_REGISTRY);
  const level1 = LEVEL_REGISTRY[0];
  const level2 = LEVEL_REGISTRY[1];

  // 1. Level 2 is locked until Level 1 is completed and is strictly more challenging
  assert.equal(manager.isLevelUnlocked('level-02'), false);
  assert.equal(manager.selectLevelById('level-02'), null);
  assert.ok(level2.moveBudget < level1.moveBudget, 'Level 2 must have a stricter move budget');
  assert.ok(
    level2.dawnDurationSeconds < level1.dawnDurationSeconds,
    'Level 2 must have a tighter dawn limit'
  );
  assert.equal(level2.tremorsEnabled, true);
  assert.equal(level2.referenceStars.length, 4, 'Level 2 uses 4 reference stars');

  // Complete Level 1 to unlock Level 2
  manager.markLevelCompleted('level-01');
  assert.equal(manager.isLevelUnlocked('level-02'), true);

  // 2. Tremor timing lifecycle: COOLDOWN -> WARNING -> ACTIVE -> COOLDOWN
  const state = new GameState();
  state.loadLevel(manager.selectLevelById('level-02'));
  state.setStatus(GAME_STATES.PLAYING);

  assert.equal(state.tremor.enabled, true);
  assert.equal(state.tremor.phase, 'COOLDOWN');
  assert.equal(state.movesRemaining, 10);

  // Advance through initial cooldown (8s) -> enters WARNING
  state.update(8.05);
  assert.equal(state.tremor.phase, 'WARNING', 'Should enter WARNING before active tremor');
  assert.ok(state.tremor.pendingRingIndex >= 0, 'Warning should identify target ring');
  assert.ok(state.tremor.message.startsWith('WARNING:'));

  // Advance through warning (3s) -> enters ACTIVE and applies controlled shift
  const movesBeforeTremor = state.movesRemaining;
  state.update(3.05);
  assert.equal(state.tremor.phase, 'ACTIVE', 'Should enter ACTIVE after warning');
  assert.ok(state.tremor.shockwaveTimer > 0, 'Active tremor should trigger visual shockwave');
  assert.ok(state.tremor.lastShift, 'First tremor should safely shift a ring');
  assert.equal(
    state.movesRemaining,
    movesBeforeTremor,
    'Tremor interference must not consume player move budget'
  );

  // Verify puzzle remains strictly solvable after tremor shift
  const minAfterFirst = TremorSystem.calculateMinMovesRequired(state.rings);
  assert.ok(
    minAfterFirst <= state.movesRemaining,
    `Must remain solvable after tremor (${minAfterFirst} <= ${state.movesRemaining})`
  );

  // Advance through active (0.9s) -> returns to COOLDOWN
  state.update(0.95);
  assert.equal(state.tremor.phase, 'COOLDOWN');
  assert.ok(state.tremor.timer > 9, 'Cooldown timer should reset');

  // 3. Complete Level 2 solve AFTER experiencing a tremor
  solveRingsGreedily(state);
  assert.equal(state.alignment.allAligned, true);
  const victory = state.confirmTriangulation();
  assert.equal(victory.valid, true, 'Level 2 must be solvable even after magnetic tremor');
  assert.equal(state.status, GAME_STATES.VICTORY);

  // 4. Exhaustive solvability guard test across low-budget edge cases
  const lowBudgetState = new GameState();
  lowBudgetState.loadLevel(level2);
  lowBudgetState.setStatus(GAME_STATES.PLAYING);
  lowBudgetState.budget.remaining = 2;
  lowBudgetState.movesRemaining = 2;
  // Set rings 1 step away from target (min moves = 2)
  lowBudgetState.rings[0].currentAngle = 75; // 1 step from 90
  lowBudgetState.rings[1].currentAngle = 210; // 1 step from 225
  lowBudgetState.checkAlignment();

  // Attempting to push ring 0 away (to 60 -> 2 steps) would make minMovesRequired = 3 > 2
  assert.equal(
    TremorSystem.canApplyShiftSafely(lowBudgetState.rings, 0, -1, 2),
    false,
    'Must block any tremor shift that would make remaining budget unsolvable'
  );

  // Force multiple tremor cycles at tight budget and confirm minMovesRequired never exceeds remaining
  for (let cycle = 0; cycle < 4; cycle += 1) {
    lowBudgetState.update(11.1); // cooldown
    lowBudgetState.update(3.1); // warning -> active
    const req = TremorSystem.calculateMinMovesRequired(lowBudgetState.rings);
    assert.ok(
      req <= lowBudgetState.budget.remaining,
      `Cycle ${cycle}: min moves (${req}) must never exceed remaining (${lowBudgetState.budget.remaining})`
    );
    lowBudgetState.update(1.0); // back to cooldown
  }

  // Confirm low-budget state is still 100% solvable
  solveRingsGreedily(lowBudgetState);
  const lowWin = lowBudgetState.confirmTriangulation();
  assert.equal(lowWin.valid, true);
  assert.equal(lowBudgetState.status, GAME_STATES.VICTORY);

  console.log('All Level 2 magnetic tremor and solvability tests passed.');
}

runLevel2Tests();
