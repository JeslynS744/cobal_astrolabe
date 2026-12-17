'use strict';

(function registerGameState(namespace) {
  const { GAME_STATES, DEFAULT_SETTINGS } = namespace;

  /**
   * Holds core game lifecycle state, navigation screen state, settings,
   * active level metadata, and visual layout stubs.
   */
  class GameState {
    constructor() {
      this.status = GAME_STATES.BOOT;
      this.activeLevel = null;
      this.elapsedSeconds = 0;
      this.ambientSeconds = 0;
      this.lastAction = null;
      this.moveBudget = 0;
      this.movesRemaining = 0;
      this.dawnProgress = 0;
      this.selectedRingIndex = 0;
      this.rings = [];
      this.settings = { ...DEFAULT_SETTINGS };
      this.pointer = {
        x: null,
        y: null,
        isDown: false,
        isInside: false
      };
    }

    /**
     * Transitions the current lifecycle or navigation status.
     * @param {string} nextStatus
     */
    setStatus(nextStatus) {
      if (!Object.values(GAME_STATES).includes(nextStatus)) {
        throw new Error(`Invalid game state transition: ${nextStatus}`);
      }
      this.status = nextStatus;
    }

    /**
     * Returns true when the active screen is part of the menu shell.
     * @returns {boolean}
     */
    isMenuScreen() {
      return (
        this.status === GAME_STATES.MAIN_MENU ||
        this.status === GAME_STATES.LEVEL_SELECT ||
        this.status === GAME_STATES.PLAY_MANUAL ||
        this.status === GAME_STATES.SETTINGS
      );
    }

    /**
     * Merges updated user preferences into state.
     * @param {Partial<typeof DEFAULT_SETTINGS>} partialSettings
     */
    updateSettings(partialSettings) {
      this.settings = {
        ...this.settings,
        ...partialSettings
      };
    }

    /**
     * Loads level metadata and visual ring stubs into state.
     * @param {object} levelData
     */
    loadLevel(levelData) {
      this.activeLevel = levelData ? { ...levelData } : null;
      this.resetCurrentLevel();
    }

    /**
     * Resets runtime counters and visual ring positions for the active level.
     */
    resetCurrentLevel() {
      this.elapsedSeconds = 0;
      this.lastAction = null;
      this.dawnProgress = 0;
      this.selectedRingIndex = 0;

      if (this.activeLevel) {
        this.moveBudget = this.activeLevel.moveBudget || 12;
        this.movesRemaining = this.moveBudget;
        this.rings = Array.isArray(this.activeLevel.rings)
          ? this.activeLevel.rings.map((ring) => ({
              ...ring,
              currentAngle: ring.initialAngle
            }))
          : [];
      } else {
        this.moveBudget = 0;
        this.movesRemaining = 0;
        this.rings = [];
      }
    }

    /**
     * Records a normalized input action for telemetry/future puzzle dispatch.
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
     * Advances ambient backdrop timing and active stage timing.
     * @param {number} deltaSeconds
     */
    update(deltaSeconds) {
      if (this.settings.ambientMotion) {
        this.ambientSeconds += deltaSeconds;
      }

      if (this.status === GAME_STATES.PLAYING) {
        this.elapsedSeconds += deltaSeconds;
      }
    }
  }

  namespace.GameState = GameState;
})(window.CobaltAstrolabe);
