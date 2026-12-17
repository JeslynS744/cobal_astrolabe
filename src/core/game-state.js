'use strict';

(function registerGameState(namespace) {
  const { GAME_STATES } = namespace;

  /**
   * Holds core game lifecycle state, active level metadata, and timing.
   * Puzzle-specific mechanics will be attached here in future milestones.
   */
  class GameState {
    constructor() {
      this.status = GAME_STATES.BOOT;
      this.activeLevel = null;
      this.elapsedSeconds = 0;
      this.lastAction = null;
      this.pointer = {
        x: null,
        y: null,
        isDown: false,
        isInside: false
      };
    }

    /**
     * Transitions the current lifecycle status.
     * @param {string} nextStatus
     */
    setStatus(nextStatus) {
      if (!Object.values(GAME_STATES).includes(nextStatus)) {
        throw new Error(`Invalid game state transition: ${nextStatus}`);
      }
      this.status = nextStatus;
    }

    /**
     * Loads level metadata into state and resets per-run counters.
     * @param {object} levelData
     */
    loadLevel(levelData) {
      this.activeLevel = levelData ? { ...levelData } : null;
      this.elapsedSeconds = 0;
      this.lastAction = null;
    }

    /**
     * Resets runtime counters for the active level.
     */
    resetCurrentLevel() {
      this.elapsedSeconds = 0;
      this.lastAction = null;
    }

    /**
     * Records a normalized input action for future puzzle dispatch.
     * @param {string} action
     */
    recordInputAction(action) {
      this.lastAction = action;
    }

    /**
     * Updates normalized pointer coordinates in logical canvas space.
     * @param {number|null} x
     * @param {number|null} y
     * @param {boolean} isInside
     * @param {boolean} [isDown]
     */
    setPointer(x, y, isInside, isDown) {
      this.pointer.x = x;
      this.pointer.y = y;
      this.pointer.isInside = isInside;
      if (typeof isDown === 'boolean') {
        this.pointer.isDown = isDown;
      }
    }

    /**
     * Advances simulation timing when in PLAYING state.
     * @param {number} deltaSeconds
     */
    update(deltaSeconds) {
      if (this.status !== GAME_STATES.PLAYING) {
        return;
      }
      this.elapsedSeconds += deltaSeconds;
    }
  }

  namespace.GameState = GameState;
})(window.CobaltAstrolabe);
