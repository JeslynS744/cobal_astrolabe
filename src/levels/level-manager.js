'use strict';

(function registerLevelManager(namespace) {
  /**
   * Manages level catalog lookup, unlock progression, completion summaries,
   * localStorage persistence hydration, and access enforcement for locked levels.
   */
  class LevelManager {
    /**
     * @param {readonly object[]} levels
     * @param {object|null} [progressionStore]
     */
    constructor(levels, progressionStore = null) {
      this.levels = Array.isArray(levels) ? levels : [];
      this.store = progressionStore;
      this.currentIndex = 0;
      this.completedLevelIds = new Set();
      this.unlockedLevelIds = new Set();
      this.levelSummaries = {};

      this._initDefaults();
      this._hydrateFromStore();
    }

    _initDefaults() {
      this.completedLevelIds.clear();
      this.unlockedLevelIds.clear();
      this.levelSummaries = {};

      this.levels.forEach((level, index) => {
        if (
          level.unlockedByDefault === true ||
          (level.unlockedByDefault === undefined && index === 0)
        ) {
          this.unlockedLevelIds.add(level.id);
        }
      });
    }

    _hydrateFromStore() {
      if (!this.store || typeof this.store.load !== 'function') {
        return;
      }

      const saved = this.store.load();
      const validIds = new Set(this.levels.map((level) => level.id));

      (saved.completedLevelIds || []).forEach((id) => {
        if (validIds.has(id)) {
          this.completedLevelIds.add(id);
        }
      });

      (saved.unlockedLevelIds || []).forEach((id) => {
        if (validIds.has(id)) {
          const level = this.levels.find((entry) => entry.id === id);
          if (level && (!level.requiredLevelId || this.completedLevelIds.has(level.requiredLevelId))) {
            this.unlockedLevelIds.add(id);
          }
        }
      });

      // Ensure any prerequisite completions also unlock their dependent levels
      this.levels.forEach((level) => {
        if (level.requiredLevelId && this.completedLevelIds.has(level.requiredLevelId)) {
          this.unlockedLevelIds.add(level.id);
        }
      });

      if (saved.levelSummaries && typeof saved.levelSummaries === 'object') {
        Object.keys(saved.levelSummaries).forEach((id) => {
          if (validIds.has(id) && saved.levelSummaries[id] && typeof saved.levelSummaries[id] === 'object') {
            this.levelSummaries[id] = { ...saved.levelSummaries[id] };
          }
        });
      }
    }

    /**
     * Persists current unlock, completion, and summary state via the store.
     */
    persist() {
      if (!this.store || typeof this.store.saveProgression !== 'function') {
        return false;
      }
      return this.store.saveProgression({
        unlockedLevelIds: Array.from(this.unlockedLevelIds),
        completedLevelIds: Array.from(this.completedLevelIds),
        levelSummaries: this.levelSummaries
      });
    }

    /**
     * Returns all registered levels.
     * @returns {readonly object[]}
     */
    getAllLevels() {
      return this.levels;
    }

    /**
     * Returns level metadata annotated with unlock, completion, and summary data.
     * @returns {object[]}
     */
    getLevelsWithStatus() {
      return this.levels.map((level) => ({
        ...level,
        isUnlocked: this.isLevelUnlocked(level.id),
        isCompleted: this.isLevelCompleted(level.id),
        completionSummary: this.getLevelSummary(level.id)
      }));
    }

    /**
     * Returns the saved completion summary for a level, or null if not yet completed.
     * @param {string} levelId
     * @returns {object|null}
     */
    getLevelSummary(levelId) {
      const summary = this.levelSummaries[levelId];
      return summary ? { ...summary } : null;
    }

    /**
     * Checks whether a level is currently unlocked.
     * @param {string} levelId
     * @returns {boolean}
     */
    isLevelUnlocked(levelId) {
      return this.unlockedLevelIds.has(levelId);
    }

    /**
     * Checks whether a level has been completed.
     * @param {string} levelId
     * @returns {boolean}
     */
    isLevelCompleted(levelId) {
      return this.completedLevelIds.has(levelId);
    }

    /**
     * Returns the currently selected level metadata, or null if empty.
     * @returns {object|null}
     */
    getCurrentLevel() {
      return this.levels[this.currentIndex] || null;
    }

    /**
     * Selects an unlocked level by ID. Refuses access to locked levels.
     * @param {string} levelId
     * @returns {object|null}
     */
    selectLevelById(levelId) {
      const index = this.levels.findIndex((level) => level.id === levelId);
      if (index === -1 || !this.isLevelUnlocked(levelId)) {
        return null;
      }
      this.currentIndex = index;
      return this.getCurrentLevel();
    }

    /**
     * Marks a level as completed, records its completion summary,
     * unlocks any levels requiring it, and persists progression.
     * @param {string} levelId
     * @param {object} [runStats]
     * @param {number} [runStats.movesRemaining]
     * @param {number} [runStats.totalBudget]
     * @param {number} [runStats.elapsedSeconds]
     * @param {number} [runStats.refundsEarned]
     * @returns {string[]} Newly unlocked level IDs
     */
    markLevelCompleted(levelId, runStats = {}) {
      const level = this.levels.find((entry) => entry.id === levelId);
      if (!level) {
        return [];
      }

      this.completedLevelIds.add(levelId);
      this._recordCompletionSummary(level, runStats);

      const newlyUnlocked = [];
      this.levels.forEach((candidate) => {
        if (candidate.requiredLevelId === levelId && !this.unlockedLevelIds.has(candidate.id)) {
          this.unlockedLevelIds.add(candidate.id);
          newlyUnlocked.push(candidate.id);
        }
      });

      this.persist();
      return newlyUnlocked;
    }

    _recordCompletionSummary(level, runStats) {
      const prev = this.levelSummaries[level.id] || null;
      const movesLeft = Number.isFinite(runStats.movesRemaining) ? runStats.movesRemaining : 0;
      const totalBudget = Number.isFinite(runStats.totalBudget)
        ? runStats.totalBudget
        : level.moveBudget;
      const elapsed = Number.isFinite(runStats.elapsedSeconds) ? runStats.elapsedSeconds : 0;
      const refunds = Number.isFinite(runStats.refundsEarned) ? runStats.refundsEarned : 0;

      this.levelSummaries[level.id] = {
        completions: (prev ? prev.completions : 0) + 1,
        totalBudget,
        bestMovesRemaining: prev
          ? Math.max(prev.bestMovesRemaining, movesLeft)
          : movesLeft,
        bestTimeSeconds: prev ? Math.min(prev.bestTimeSeconds, elapsed) : elapsed,
        lastMovesRemaining: movesLeft,
        lastTimeSeconds: elapsed,
        lastRefundsEarned: refunds,
        completedAt: new Date().toISOString()
      };
    }

    /**
     * Resets all progression to initial defaults and clears persisted progression.
     */
    resetProgression() {
      this._initDefaults();
      this.currentIndex = 0;
      if (this.store && typeof this.store.clearProgression === 'function') {
        this.store.clearProgression({ preserveSettings: true });
      }
    }

    /**
     * Returns the next unlocked level after the current one, or null if none exists.
     * @returns {object|null}
     */
    getNextUnlockedLevel() {
      for (let i = this.currentIndex + 1; i < this.levels.length; i += 1) {
        const candidate = this.levels[i];
        if (this.isLevelUnlocked(candidate.id)) {
          return candidate;
        }
      }
      return null;
    }

    /**
     * Advances to the next unlocked level if available.
     * @returns {object|null}
     */
    nextLevel() {
      const next = this.getNextUnlockedLevel();
      if (!next) {
        return null;
      }
      return this.selectLevelById(next.id);
    }
  }

  namespace.LevelManager = LevelManager;
})((typeof window !== 'undefined' ? window : globalThis).CobaltAstrolabe);
