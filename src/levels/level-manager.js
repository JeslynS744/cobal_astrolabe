'use strict';

(function registerLevelManager(namespace) {
  /**
   * Manages level catalog lookup, active sector index, and level switching.
   */
  class LevelManager {
    /**
     * @param {readonly object[]} levels
     */
    constructor(levels) {
      this.levels = Array.isArray(levels) ? levels : [];
      this.currentIndex = 0;
    }

    /**
     * Returns all registered levels.
     * @returns {readonly object[]}
     */
    getAllLevels() {
      return this.levels;
    }

    /**
     * Returns the currently selected level metadata, or null if empty.
     * @returns {object|null}
     */
    getCurrentLevel() {
      return this.levels[this.currentIndex] || null;
    }

    /**
     * Selects a level by its unique ID.
     * @param {string} levelId
     * @returns {object|null}
     */
    selectLevelById(levelId) {
      const index = this.levels.findIndex((level) => level.id === levelId);
      if (index === -1) {
        return null;
      }
      this.currentIndex = index;
      return this.getCurrentLevel();
    }

    /**
     * Advances to the next registered level, wrapping around if at the end.
     * @returns {object|null}
     */
    nextLevel() {
      if (this.levels.length === 0) {
        return null;
      }
      this.currentIndex = (this.currentIndex + 1) % this.levels.length;
      return this.getCurrentLevel();
    }
  }

  namespace.LevelManager = LevelManager;
})(window.CobaltAstrolabe);
