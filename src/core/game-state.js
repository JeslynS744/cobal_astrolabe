'use strict';

(function registerGameState(namespace) {
  const {
    GAME_STATES,
    DEFAULT_SETTINGS,
    AstrolabeSystem,
    TriangulationSystem,
    MoveBudgetSystem
  } = namespace;

  /**
   * Holds core game lifecycle state, navigation screen state, settings,
   * active level metadata, astrolabe ring state, triangulation state, and move budget.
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
      this.budget = MoveBudgetSystem.createState(0);
      this.alignment = AstrolabeSystem.evaluateLevelAlignment([]);
      this.triangulation = TriangulationSystem.createStateFromLevel(null, []);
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
     * Loads level metadata and initializes rings, move budget, and triangulation state.
     * @param {object} levelData
     */
    loadLevel(levelData) {
      this.activeLevel = levelData ? { ...levelData } : null;
      this.resetCurrentLevel();
    }

    /**
     * Resets runtime counters, move budget, rings, and triangulation state.
     */
    resetCurrentLevel() {
      this.elapsedSeconds = 0;
      this.lastAction = null;
      this.dawnProgress = 0;
      this.selectedRingIndex = 0;
      this.hoveredRingIndex = -1;

      if (this.activeLevel) {
        this.rings = AstrolabeSystem.createRingsFromLevel(this.activeLevel);
        this.budget = MoveBudgetSystem.createState(this.activeLevel.moveBudget);
      } else {
        this.rings = [];
        this.budget = MoveBudgetSystem.createState(0);
      }

      this.moveBudget = this.budget.totalBudget;
      this.movesRemaining = this.budget.remaining;
      this.alignment = AstrolabeSystem.evaluateLevelAlignment(this.rings);
      this.triangulation = TriangulationSystem.createStateFromLevel(this.activeLevel, this.rings);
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
     * Rotates the target ring if move budget permits, consumes 1 move,
     * refunds 1 step only on exact-match alignment, and syncs triangulation state.
     * @param {number} direction - +1 for clockwise, -1 for counter-clockwise
     * @param {number} [ringIndex]
     * @returns {object}
     */
    rotateRing(direction, ringIndex = this.selectedRingIndex) {
      if (this.triangulation.isSolved) {
        return {
          rotated: false,
          reason: 'SECTOR_SOLVED',
          ringIndex,
          newAngle: this.rings[ringIndex] ? this.rings[ringIndex].currentAngle : null,
          isAligned: Boolean(this.rings[ringIndex] && this.rings[ringIndex].isAligned),
          budget: this.budget,
          alignment: this.alignment
        };
      }

      if (!MoveBudgetSystem.canPerformMove(this.budget)) {
        const blockedBudget = MoveBudgetSystem.consumeMove(this.budget, false, false);
        return {
          rotated: false,
          reason: 'BUDGET_EXHAUSTED',
          ringIndex,
          newAngle: this.rings[ringIndex] ? this.rings[ringIndex].currentAngle : null,
          isAligned: Boolean(this.rings[ringIndex] && this.rings[ringIndex].isAligned),
          budget: blockedBudget,
          alignment: this.alignment
        };
      }

      const targetRing = this.rings[ringIndex];
      const wasAlignedBefore = Boolean(targetRing && targetRing.isAligned);
      const rotateResult = AstrolabeSystem.rotateRing(this.rings, ringIndex, direction);

      if (!rotateResult.rotated) {
        return {
          ...rotateResult,
          reason: 'INVALID_ROTATION',
          budget: this.budget,
          alignment: this.alignment
        };
      }

      const budgetResult = MoveBudgetSystem.consumeMove(
        this.budget,
        rotateResult.isAligned,
        wasAlignedBefore
      );
      this.movesRemaining = this.budget.remaining;
      this.alignment = AstrolabeSystem.evaluateLevelAlignment(this.rings);
      TriangulationSystem.syncStarMatches(this.triangulation, this.rings);

      return {
        ...rotateResult,
        budget: budgetResult,
        alignment: this.alignment
      };
    }

    /**
     * Runs the reusable level alignment check on current rings.
     * @returns {object}
     */
    checkAlignment() {
      this.alignment = AstrolabeSystem.evaluateLevelAlignment(this.rings);
      TriangulationSystem.syncStarMatches(this.triangulation, this.rings);
      return this.alignment;
    }

    /**
     * Validates star-bearing triangulation against the sector's reference stars.
     * @returns {object}
     */
    confirmTriangulation() {
      const result = TriangulationSystem.validateTriangulation(this.triangulation, this.rings);
      this.alignment = AstrolabeSystem.evaluateLevelAlignment(this.rings);
      return result;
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
     * Advances ambient backdrop timing, active stage timing, and feedback timers.
     * @param {number} deltaSeconds
     */
    update(deltaSeconds) {
      if (this.settings.ambientMotion) {
        this.ambientSeconds += deltaSeconds;
      }

      if (this.status === GAME_STATES.PLAYING) {
        this.elapsedSeconds += deltaSeconds;
        AstrolabeSystem.updateVisuals(this.rings, deltaSeconds);
        TriangulationSystem.updateVisuals(this.triangulation, deltaSeconds);
        MoveBudgetSystem.updateVisuals(this.budget, deltaSeconds);
      }
    }
  }

  namespace.GameState = GameState;
})((typeof window !== 'undefined' ? window : globalThis).CobaltAstrolabe);
