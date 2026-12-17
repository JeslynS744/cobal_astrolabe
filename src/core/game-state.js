'use strict';

(function registerGameState(namespace) {
  const {
    GAME_STATES,
    DEFAULT_SETTINGS,
    AstrolabeSystem,
    TriangulationSystem,
    MoveBudgetSystem,
    TremorSystem
  } = namespace;

  const ALLOWED_TRANSITIONS = Object.freeze({
    [GAME_STATES.BOOT]: [GAME_STATES.MAIN_MENU, GAME_STATES.PLAYING],
    [GAME_STATES.MAIN_MENU]: [
      GAME_STATES.LEVEL_SELECT,
      GAME_STATES.PLAY_MANUAL,
      GAME_STATES.SETTINGS,
      GAME_STATES.PLAYING
    ],
    [GAME_STATES.LEVEL_SELECT]: [GAME_STATES.MAIN_MENU, GAME_STATES.PLAYING],
    [GAME_STATES.PLAY_MANUAL]: [GAME_STATES.MAIN_MENU],
    [GAME_STATES.SETTINGS]: [GAME_STATES.MAIN_MENU],
    [GAME_STATES.PLAYING]: [
      GAME_STATES.PAUSED,
      GAME_STATES.VICTORY,
      GAME_STATES.GAME_OVER,
      GAME_STATES.LEVEL_SELECT,
      GAME_STATES.MAIN_MENU
    ],
    [GAME_STATES.PAUSED]: [
      GAME_STATES.PLAYING,
      GAME_STATES.LEVEL_SELECT,
      GAME_STATES.MAIN_MENU
    ],
    [GAME_STATES.VICTORY]: [
      GAME_STATES.PLAYING,
      GAME_STATES.LEVEL_SELECT,
      GAME_STATES.MAIN_MENU
    ],
    [GAME_STATES.GAME_OVER]: [
      GAME_STATES.PLAYING,
      GAME_STATES.LEVEL_SELECT,
      GAME_STATES.MAIN_MENU
    ]
  });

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
      this.tremorsEnabled = false;
      this.failureReason = null;
      this.failureMessage = '';
      this.selectedRingIndex = 0;
      this.hoveredRingIndex = -1;
      this.rings = [];
      this.budget = MoveBudgetSystem.createState(0);
      this.alignment = AstrolabeSystem.evaluateLevelAlignment([]);
      this.triangulation = TriangulationSystem.createStateFromLevel(null, []);
      this.tremor = TremorSystem.createStateFromLevel(null);
      this.settings = { ...DEFAULT_SETTINGS };
      this.pointer = {
        x: null,
        y: null,
        isDown: false,
        isInside: false
      };
    }

    /**
     * Transitions the current lifecycle status while guarding against duplicate
     * or conflicting state transitions.
     * @param {string} nextStatus
     * @returns {boolean} True if transition was applied
     */
    setStatus(nextStatus) {
      if (!Object.values(GAME_STATES).includes(nextStatus)) {
        throw new Error(`Invalid game state value: ${nextStatus}`);
      }
      if (this.status === nextStatus) {
        return false;
      }
      const allowed = ALLOWED_TRANSITIONS[this.status] || [];
      if (!allowed.includes(nextStatus)) {
        return false;
      }
      this.status = nextStatus;
      return true;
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
     * Returns true when the current run has ended in VICTORY or GAME_OVER.
     * @returns {boolean}
     */
    isEndState() {
      return this.status === GAME_STATES.VICTORY || this.status === GAME_STATES.GAME_OVER;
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
     * Resets runtime counters, move budget, rings, failure state, and triangulation state.
     */
    resetCurrentLevel() {
      this.elapsedSeconds = 0;
      this.lastAction = null;
      this.dawnProgress = 0;
      this.failureReason = null;
      this.failureMessage = '';
      this.selectedRingIndex = 0;
      this.hoveredRingIndex = -1;

      if (this.activeLevel) {
        this.rings = AstrolabeSystem.createRingsFromLevel(this.activeLevel);
        this.budget = MoveBudgetSystem.createState(this.activeLevel.moveBudget);
        this.tremorsEnabled = Boolean(this.activeLevel.tremorsEnabled);
      } else {
        this.rings = [];
        this.budget = MoveBudgetSystem.createState(0);
        this.tremorsEnabled = false;
      }

      this.moveBudget = this.budget.totalBudget;
      this.movesRemaining = this.budget.remaining;
      this.alignment = AstrolabeSystem.evaluateLevelAlignment(this.rings);
      this.triangulation = TriangulationSystem.createStateFromLevel(this.activeLevel, this.rings);
      this.tremor = TremorSystem.createStateFromLevel(this.activeLevel);
    }

    /**
     * Selects a specific altitude ring by index while in PLAYING state.
     * @param {number} ringIndex
     * @returns {boolean}
     */
    selectRing(ringIndex) {
      if (this.status !== GAME_STATES.PLAYING) {
        return false;
      }
      if (ringIndex >= 0 && ringIndex < this.rings.length) {
        this.selectedRingIndex = ringIndex;
        return true;
      }
      return false;
    }

    /**
     * Cycles the selected altitude ring forward or backward while in PLAYING state.
     * @param {number} delta
     * @returns {boolean}
     */
    cycleSelectedRing(delta) {
      if (this.status !== GAME_STATES.PLAYING || this.rings.length === 0) {
        return false;
      }
      const count = this.rings.length;
      this.selectedRingIndex = ((this.selectedRingIndex + delta) % count + count) % count;
      return true;
    }

    /**
     * Rotates the target ring if PLAYING and move budget permits, consumes 1 move,
     * refunds 1 step only on exact-match alignment, and triggers GAME_OVER if
     * the move budget is exhausted.
     * @param {number} direction - +1 for clockwise, -1 for counter-clockwise
     * @param {number} [ringIndex]
     * @returns {object}
     */
    rotateRing(direction, ringIndex = this.selectedRingIndex) {
      if (this.status !== GAME_STATES.PLAYING) {
        const reason =
          this.status === GAME_STATES.GAME_OVER && this.failureReason === 'BUDGET_EXHAUSTED'
            ? 'BUDGET_EXHAUSTED'
            : `STATE_${this.status}`;
        return {
          rotated: false,
          reason,
          ringIndex,
          newAngle: this.rings[ringIndex] ? this.rings[ringIndex].currentAngle : null,
          isAligned: Boolean(this.rings[ringIndex] && this.rings[ringIndex].isAligned),
          budget: this.budget,
          alignment: this.alignment
        };
      }

      if (!MoveBudgetSystem.canPerformMove(this.budget)) {
        const blockedBudget = MoveBudgetSystem.consumeMove(this.budget, false, false);
        this.triggerGameOver(
          'BUDGET_EXHAUSTED',
          'Your move budget was exhausted before completing star triangulation.'
        );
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

      if (budgetResult.isExhausted) {
        this.triggerGameOver(
          'BUDGET_EXHAUSTED',
          'Your move budget was exhausted before completing star triangulation.'
        );
      }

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
     * Validates star-bearing triangulation against the level's reference stars.
     * Transitions to VICTORY only if PLAYING, before dawn limit, all rings aligned,
     * and triangulation succeeds.
     * @returns {object}
     */
    confirmTriangulation() {
      if (this.status !== GAME_STATES.PLAYING) {
        return {
          valid: false,
          status: this.triangulation.status,
          message: `Cannot triangulate in ${this.status} state.`,
          alignedCount: this.alignment.alignedCount,
          totalRings: this.alignment.totalRings
        };
      }

      if (this.dawnProgress >= 1) {
        this.triggerGameOver(
          'DAWN_REACHED',
          'Dawn broke over the observatory shaft before triangulation could lock.'
        );
        return {
          valid: false,
          status: 'INVALID',
          message: this.failureMessage,
          alignedCount: this.alignment.alignedCount,
          totalRings: this.alignment.totalRings
        };
      }

      const result = TriangulationSystem.validateTriangulation(this.triangulation, this.rings);
      this.alignment = AstrolabeSystem.evaluateLevelAlignment(this.rings);

      if (result.valid) {
        this.setStatus(GAME_STATES.VICTORY);
      }

      return result;
    }

    /**
     * Transitions from PLAYING to GAME_OVER once without conflicting end-state flips.
     * @param {'BUDGET_EXHAUSTED'|'DAWN_REACHED'} reason
     * @param {string} message
     * @returns {boolean}
     */
    triggerGameOver(reason, message) {
      if (this.status !== GAME_STATES.PLAYING) {
        return false;
      }
      this.failureReason = reason;
      this.failureMessage = message;
      return this.setStatus(GAME_STATES.GAME_OVER);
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
     * Advances ambient backdrop timing, dawn timer, and ring visual transitions.
     * @param {number} deltaSeconds
     */
    update(deltaSeconds) {
      if (this.settings.ambientMotion) {
        this.ambientSeconds += deltaSeconds;
      }

      if (this.status === GAME_STATES.PLAYING) {
        this.elapsedSeconds += deltaSeconds;

        const dawnDuration = Math.max(
          1,
          (this.activeLevel && this.activeLevel.dawnDurationSeconds) || 120
        );
        this.dawnProgress = Math.min(1, this.elapsedSeconds / dawnDuration);

        AstrolabeSystem.updateVisuals(this.rings, deltaSeconds);
        TriangulationSystem.updateVisuals(this.triangulation, deltaSeconds);
        MoveBudgetSystem.updateVisuals(this.budget, deltaSeconds);

        const tremorResult = TremorSystem.update(
          this.tremor,
          this.rings,
          this.budget,
          deltaSeconds
        );
        if (tremorResult.shifted) {
          this.checkAlignment();
        }

        if (this.dawnProgress >= 1) {
          this.triggerGameOver(
            'DAWN_REACHED',
            'Dawn broke over the cavern before star triangulation was completed.'
          );
        }
      } else if (this.status === GAME_STATES.VICTORY || this.status === GAME_STATES.GAME_OVER) {
        // Allow post-completion ring/triangulation visual animations to finish cleanly
        AstrolabeSystem.updateVisuals(this.rings, deltaSeconds);
        TriangulationSystem.updateVisuals(this.triangulation, deltaSeconds);
        MoveBudgetSystem.updateVisuals(this.budget, deltaSeconds);
      }
    }
  }

  namespace.GameState = GameState;
})((typeof window !== 'undefined' ? window : globalThis).CobaltAstrolabe);
