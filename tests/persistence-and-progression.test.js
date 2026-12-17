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
require('../src/core/game-state.js');

const {
  GAME_STATES,
  LEVEL_REGISTRY,
  ProgressionStore,
  LevelManager,
  GameState
} = globalThis.CobaltAstrolabe;

function createMockStorage() {
  const map = new Map();
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
    dump() {
      return map;
    }
  };
}

function runPersistenceAndProgressionTests() {
  const mockStorage = createMockStorage();

  // --- SESSION 1: Fresh player before any completions ---
  const store1 = new ProgressionStore(mockStorage);
  const manager1 = new LevelManager(LEVEL_REGISTRY, store1);

  assert.equal(manager1.isLevelUnlocked('level-01'), true);
  assert.equal(manager1.isLevelUnlocked('level-02'), false);
  assert.equal(manager1.selectLevelById('level-02'), null, 'Direct access to locked Level 2 must fail');

  // Player tweaks settings in Session 1
  const state1 = new GameState();
  state1.updateSettings({
    audioEnabled: false,
    musicVolume: 40,
    sfxVolume: 65,
    particlesEnabled: false
  });
  store1.saveSettings(state1.settings);

  // Play and complete Level 1
  const level1 = manager1.selectLevelById('level-01');
  state1.loadLevel(level1);
  state1.setStatus(GAME_STATES.PLAYING);
  for (let i = 0; i < 3; i += 1) state1.rotateRing(1, 0);
  for (let i = 0; i < 4; i += 1) state1.rotateRing(1, 1);
  state1.update(18.5);
  const win1 = state1.confirmTriangulation();
  assert.equal(win1.valid, true);

  const newlyUnlocked = manager1.markLevelCompleted('level-01', {
    movesRemaining: state1.movesRemaining,
    totalBudget: state1.moveBudget,
    elapsedSeconds: state1.elapsedSeconds,
    refundsEarned: state1.budget.refundsEarned
  });
  assert.deepEqual(newlyUnlocked, ['level-02']);
  assert.equal(manager1.isLevelUnlocked('level-02'), true);

  // Preserves unlocked levels when navigating back to menus / restarting runs
  state1.setStatus(GAME_STATES.LEVEL_SELECT);
  assert.equal(manager1.isLevelUnlocked('level-02'), true);
  state1.setStatus(GAME_STATES.MAIN_MENU);
  assert.equal(manager1.isLevelUnlocked('level-02'), true);

  // --- SESSION 2: Simulated Browser Refresh (new Store, LevelManager, GameState) ---
  const store2 = new ProgressionStore(mockStorage);
  const manager2 = new LevelManager(LEVEL_REGISTRY, store2);
  const state2 = new GameState();
  const saved2 = store2.load();
  if (saved2.settings) {
    state2.updateSettings(saved2.settings);
  }

  // Unlocked progression & completion summary survive browser refresh
  assert.equal(manager2.isLevelCompleted('level-01'), true, 'Level 1 completion must persist');
  assert.equal(manager2.isLevelUnlocked('level-02'), true, 'Level 2 unlock must persist across refresh');

  const summaryAfterRefresh = manager2.getLevelSummary('level-01');
  assert.ok(summaryAfterRefresh);
  assert.equal(summaryAfterRefresh.completions, 1);
  assert.equal(summaryAfterRefresh.bestMovesRemaining, 7);
  assert.equal(summaryAfterRefresh.bestTimeSeconds, 18.5);

  // Preserved user settings survive browser refresh
  assert.equal(state2.settings.audioEnabled, false);
  assert.equal(state2.settings.musicVolume, 40);
  assert.equal(state2.settings.sfxVolume, 65);
  assert.equal(state2.settings.particlesEnabled, false);

  // Direct access to Level 2 now succeeds after refresh
  const unlockedLevel2 = manager2.selectLevelById('level-02');
  assert.ok(unlockedLevel2);
  assert.equal(unlockedLevel2.id, 'level-02');

  // Player replays completed Level 1 faster (10s) and saves updated completion summary
  const replayLevel1 = manager2.selectLevelById('level-01');
  assert.ok(replayLevel1, 'Completed Level 1 must remain replayable');
  manager2.markLevelCompleted('level-01', {
    movesRemaining: 6,
    totalBudget: 12,
    elapsedSeconds: 10.2,
    refundsEarned: 2
  });

  // --- SESSION 3: Simulated Second Refresh verifying best summary tracking ---
  const store3 = new ProgressionStore(mockStorage);
  const manager3 = new LevelManager(LEVEL_REGISTRY, store3);
  const summary3 = manager3.getLevelSummary('level-01');
  assert.equal(summary3.completions, 2);
  assert.equal(summary3.bestMovesRemaining, 7, 'Best moves should keep highest remaining (7 > 6)');
  assert.equal(summary3.bestTimeSeconds, 10.2, 'Best time should update to faster 10.2s');
  assert.equal(manager3.isLevelUnlocked('level-02'), true);

  // Resetting progression clears unlocks/completions while preserving settings
  manager3.resetProgression();
  const store4 = new ProgressionStore(mockStorage);
  const manager4 = new LevelManager(LEVEL_REGISTRY, store4);
  assert.equal(manager4.isLevelCompleted('level-01'), false);
  assert.equal(manager4.isLevelUnlocked('level-02'), false);
  assert.equal(store4.load().settings.musicVolume, 40, 'Settings preserved when resetting progress');

  // Graceful handling of corrupted localStorage JSON
  mockStorage.setItem(ProgressionStore.STORAGE_KEY, '{corrupt-json!!!');
  const corruptStore = new ProgressionStore(mockStorage);
  const corruptManager = new LevelManager(LEVEL_REGISTRY, corruptStore);
  assert.equal(corruptManager.isLevelUnlocked('level-01'), true);
  assert.equal(corruptManager.isLevelUnlocked('level-02'), false);

  console.log('All persistence, browser refresh, replay, and direct-access guard tests passed.');
}

runPersistenceAndProgressionTests();
