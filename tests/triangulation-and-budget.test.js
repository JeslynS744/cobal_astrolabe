'use strict';

const assert = require('node:assert/strict');

require('../src/config/game-config.js');
require('../src/levels/level-registry.js');
require('../src/core/astrolabe-system.js');
require('../src/core/triangulation-system.js');
require('../src/core/move-budget-system.js');
require('../src/core/tremor-system.js');
require('../src/core/game-state.js');

const {
  GAME_STATES,
  LEVEL_REGISTRY,
  TriangulationSystem,
  MoveBudgetSystem,
  GameState
} = globalThis.CobaltAstrolabe;

function runTriangulationTests() {
  // 1. Every level introduces at least 3 identifiable star reference points
  LEVEL_REGISTRY.forEach((level) => {
    assert.ok(
      Array.isArray(level.referenceStars) && level.referenceStars.length >= 3,
      `${level.id} must define >= 3 reference stars`
    );
    const area = TriangulationSystem.calculateTriangleArea(level.referenceStars);
    assert.ok(area > 0.05, `${level.id} reference stars must form a valid celestial triangle`);
  });

  // 2. Angular separation math handles wrap-around
  assert.equal(TriangulationSystem.calculateAngularSeparation(350, 10), 20);
  assert.equal(TriangulationSystem.calculateAngularSeparation(45, 135), 90);

  // 3. Random / unaligned / partially aligned rotations cannot win
  const state = new GameState();
  state.loadLevel(LEVEL_REGISTRY[0]);
  state.setStatus(GAME_STATES.PLAYING);

  const initialConfirm = state.confirmTriangulation();
  assert.equal(initialConfirm.valid, false, 'Initial unaligned state must fail triangulation');
  assert.equal(state.triangulation.status, 'INVALID');
  assert.equal(state.triangulation.isSolved, false);

  // Random rotations without reaching exact target must still fail
  state.rotateRing(1, 0);
  state.rotateRing(-1, 1);
  const randomConfirm = state.confirmTriangulation();
  assert.equal(randomConfirm.valid, false, 'Random rotations must not win');
  assert.equal(state.triangulation.isSolved, false);

  // Aligning ONLY ring 0 (partial alignment) must still fail triangulation
  state.loadLevel(LEVEL_REGISTRY[0]);
  for (let i = 0; i < 3; i += 1) {
    state.rotateRing(1, 0); // 90 -> 135 (exact match for outer ring)
  }
  assert.equal(state.rings[0].isAligned, true);
  assert.equal(state.rings[1].isAligned, false);
  const partialConfirm = state.confirmTriangulation();
  assert.equal(partialConfirm.valid, false, 'Partial alignment must fail triangulation');
  assert.equal(state.triangulation.status, 'INVALID');

  // 4. Aligning BOTH rings and confirming succeeds across all levels
  LEVEL_REGISTRY.forEach((level) => {
    const levelState = new GameState();
    levelState.loadLevel(level);
    levelState.setStatus(GAME_STATES.PLAYING);

    // Solve ring 0 and ring 1 via exact step rotations
    levelState.rings.forEach((ring, idx) => {
      while (ring.currentAngle !== ring.targetBearing) {
        const res = levelState.rotateRing(1, idx);
        assert.equal(res.rotated, true, `${level.id} should remain within move budget while solving`);
      }
    });

    assert.equal(levelState.alignment.allAligned, true);
    const validConfirm = levelState.confirmTriangulation();
    assert.equal(validConfirm.valid, true, `${level.id} exact alignment must pass triangulation`);
    assert.equal(levelState.triangulation.status, 'VALID');
    assert.equal(levelState.triangulation.isSolved, true);
  });
}

function runMoveBudgetTests() {
  // 5. Pure MoveBudgetSystem rules: consume 1 per rotation, refund 1 only on exact match
  const budget = MoveBudgetSystem.createState(5);
  assert.equal(budget.remaining, 5);
  assert.equal(budget.totalBudget, 5);

  // Incorrect move consumes 1, refunds 0
  const miss1 = MoveBudgetSystem.consumeMove(budget, false, false);
  assert.equal(miss1.allowed, true);
  assert.equal(miss1.consumed, 1);
  assert.equal(miss1.refunded, 0);
  assert.equal(budget.remaining, 4);

  // Exact match consumes 1 and refunds 1 (net 0 for matching step)
  const hit1 = MoveBudgetSystem.consumeMove(budget, true, false);
  assert.equal(hit1.allowed, true);
  assert.equal(hit1.consumed, 1);
  assert.equal(hit1.refunded, 1);
  assert.equal(budget.remaining, 4);
  assert.equal(budget.refundsEarned, 1);

  // Drain remaining 4 moves with incorrect alignments
  for (let i = 0; i < 4; i += 1) {
    MoveBudgetSystem.consumeMove(budget, false, false);
  }
  assert.equal(budget.remaining, 0);
  assert.equal(budget.isExhausted, true);

  // Further moves must be blocked
  const blocked = MoveBudgetSystem.consumeMove(budget, false, false);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);

  // 6. End-to-end GameState integration: budget prevents rotation once exhausted
  const state = new GameState();
  state.loadLevel({
    ...LEVEL_REGISTRY[0],
    moveBudget: 3
  });
  state.setStatus(GAME_STATES.PLAYING);

  assert.equal(state.movesRemaining, 3);

  // 3 off-target rotations on outer ring (90 -> 75 -> 60 -> 45)
  state.rotateRing(-1, 0);
  assert.equal(state.movesRemaining, 2);
  state.rotateRing(-1, 0);
  assert.equal(state.movesRemaining, 1);
  state.rotateRing(-1, 0);
  assert.equal(state.movesRemaining, 0);
  assert.equal(state.budget.isExhausted, true);

  // 4th rotation must be rejected and angle must remain unchanged at 45
  const blockedMove = state.rotateRing(-1, 0);
  assert.equal(blockedMove.rotated, false);
  assert.equal(blockedMove.reason, 'BUDGET_EXHAUSTED');
  assert.equal(state.rings[0].currentAngle, 45, 'Ring must not rotate when budget is exhausted');

  // 7. Solving Level 1 from initial state earns exact-match refunds and keeps budget positive
  const solveState = new GameState();
  solveState.loadLevel(LEVEL_REGISTRY[0]); // budget: 12, outer: 90->135 (3 steps), inner: 345->45 (4 steps)
  solveState.setStatus(GAME_STATES.PLAYING);

  for (let i = 0; i < 3; i += 1) {
    solveState.rotateRing(1, 0);
  }
  for (let i = 0; i < 4; i += 1) {
    solveState.rotateRing(1, 1);
  }
  // 7 rotations consumed 7, refunded 2 (one per ring match) -> 12 - 7 + 2 = 7 remaining
  assert.equal(solveState.budget.movesUsed, 7);
  assert.equal(solveState.budget.refundsEarned, 2);
  assert.equal(solveState.movesRemaining, 7);

  const solved = solveState.confirmTriangulation();
  assert.equal(solved.valid, true);
}

runTriangulationTests();
runMoveBudgetTests();
console.log('All TriangulationSystem and MoveBudgetSystem tests passed.');
