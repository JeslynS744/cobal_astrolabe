'use strict';

(function registerLevelManager(namespace) {
  /**
   * Manages level catalog lookup, unlock progression, completion status,
   * and access enforcement for locked levels.
   */
  class LevelManager {
    /**
     * @param {readonly object[]} levels
     */
    constructor(levels) {
      this.levels = Array.isArray(levels) ? levels : [];
      this.currentIndex = 0;
      this.completedLevelIds = new Set();
      this.unlockedLevelIds = new Set();

      this.levels.forEach((level, index) => {
        if (level.unlockedByDefault === true || (level.unlockedByDefault === undefined && index === 0)) {
          this.unlockedLevelIds.add(level.id);
        }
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
     * Returns level metadata annotated with current unlock and completion flags.
     * @returns {object[]}
     */
    getLevelsWithStatus() {
      return this.levels.map((level) => ({
        ...level,
        isUnlocked: this.isLevelUnlocked(level.id),
        isCompleted: this.isLevelCompleted(level.id)
      }));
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
     * Marks a level as completed and unlocks any levels that require it.
     * @param {string} levelId
     * @returns {string[]} Newly unlocked level IDs
     */
    markLevelCompleted(levelId) {
      const exists = this.levels.some((level) => level.id === levelId);
      if (!exists) {
        return [];
      }

      this.completedLevelIds.add(levelId);
      const newlyUnlocked = [];

      this.levels.forEach((level) => {
        if (level.requiredLevelId === levelId && !this.unlockedLevelIds.has(level.id)) {
          this.unlockedLevelIds.add(level.id);
          newlyUnlocked.push(level.id);
        }
      });

      return newlyUnlocked;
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
