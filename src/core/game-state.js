'use strict';

(function registerGameState(namespace) {
  const { GAME_STATES, DEFAULT_SETTINGS, AstrolabeSystem } = namespace;

  /**
   * Holds core game lifecycle state, navigation screen state, settings,
   * active level metadata, and astrolabe ring state.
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
      this.hoveredRingIndex = -1;
      this.rings = [];
      this.alignment = AstrolabeSystem.evaluateLevelAlignment([]);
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
     * Loads level metadata and initializes altitude rings into state.
     * @param {object} levelData
     */
    loadLevel(levelData) {
      this.activeLevel = levelData ? { ...levelData } : null;
      this.resetCurrentLevel();
    }

    /**
     * Resets runtime counters and astrolabe ring positions for the active level.
     */
    resetCurrentLevel() {
      this.elapsedSeconds = 0;
      this.lastAction = null;
      this.dawnProgress = 0;
      this.selectedRingIndex = 0;
      this.hoveredRingIndex = -1;

      if (this.activeLevel) {
        this.moveBudget = this.activeLevel.moveBudget || 12;
        this.movesRemaining = this.moveBudget;
        this.rings = AstrolabeSystem.createRingsFromLevel(this.activeLevel);
      } else {
        this.moveBudget = 0;
        this.movesRemaining = 0;
        this.rings = [];
      }

      this.alignment = AstrolabeSystem.evaluateLevelAlignment(this.rings);
    }

    /**
     * Selects a specific altitude ring by index.
     * @param {number} ringIndex
     */
    selectRing(ringIndex) {
      if (ringIndex >= 0 && ringIndex < this.rings.length) {
        this.selectedRingIndex = ringIndex;
      }
    }

    /**
     * Cycles the selected altitude ring forward or backward.
     * @param {number} delta
     */
    cycleSelectedRing(delta) {
      if (this.rings.length === 0) {
        return;
      }
      const count = this.rings.length;
      this.selectedRingIndex = ((this.selectedRingIndex + delta) % count + count) % count;
    }

    /**
     * Rotates the target ring (defaults to currently selected) by one fixed increment
     * and updates level alignment state.
     * @param {number} direction - +1 for clockwise, -1 for counter-clockwise
     * @param {number} [ringIndex]
     * @returns {{rotated: boolean, ringIndex: number, newAngle: number|null, direction: number, isAligned: boolean, alignment: object}}
     */
    rotateRing(direction, ringIndex = this.selectedRingIndex) {
      const result = AstrolabeSystem.rotateRing(this.rings, ringIndex, direction);
      this.alignment = AstrolabeSystem.evaluateLevelAlignment(this.rings);
      return {
        ...result,
        alignment: this.alignment
      };
    }

    /**
     * Runs the reusable level alignment check on current rings.
     * @returns {object}
     */
    checkAlignment() {
      this.alignment = AstrolabeSystem.evaluateLevelAlignment(this.rings);
      return this.alignment;
    }

    /**
     * Sets the currently hovered ring index (-1 when none).
     * @param {number} ringIndex
     */
    setHoveredRing(ringIndex) {
      this.hoveredRingIndex = ringIndex;
    }

    /**
     * Records a normalized input action for telemetry.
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
     * Advances ambient backdrop timing, active stage timing, and ring visuals.
     * @param {number} deltaSeconds
     */
    update(deltaSeconds) {
      if (this.settings.ambientMotion) {
        this.ambientSeconds += deltaSeconds;
      }

      if (this.status === GAME_STATES.PLAYING) {
        this.elapsedSeconds += deltaSeconds;
        AstrolabeSystem.updateVisuals(this.rings, deltaSeconds);
      }
    }
  }

  namespace.GameState = GameState;
})((typeof window !== 'undefined' ? window : globalThis).CobaltAstrolabe);
