'use strict';

(function registerMoveBudgetSystem(namespace) {
  /**
   * Pure move-budget manager shared across all levels.
   * Consumes 1 move per valid ring rotation, refunds 1 step only on exact-match
   * alignment, and prevents further moves once the budget reaches zero.
   */
  class MoveBudgetSystem {
    /**
     * Creates a fresh move-budget state from a level's configured budget.
     * @param {number} moveBudget
     * @returns {{
     *   totalBudget: number,
     *   remaining: number,
     *   movesUsed: number,
     *   refundsEarned: number,
     *   isExhausted: boolean,
     *   lastEvent: string,
     *   feedbackTimer: number
     * }}
     */
    static createState(moveBudget) {
      const total =
        Number.isFinite(moveBudget) && moveBudget > 0 ? Math.floor(moveBudget) : 12;

      return {
        totalBudget: total,
        remaining: total,
        movesUsed: 0,
        refundsEarned: 0,
        isExhausted: false,
        lastEvent: 'INIT',
        feedbackTimer: 0
      };
    }

    /**
     * Checks whether at least one move remains in the budget.
     * @param {object} budgetState
     * @returns {boolean}
     */
    static canPerformMove(budgetState) {
      return Boolean(budgetState && budgetState.remaining > 0);
    }

    /**
     * Applies move consumption for a ring rotation and refunds 1 step only
     * when the ring newly achieves an exact-match alignment.
     * @param {object} budgetState
     * @param {boolean} isExactMatchAfterMove
     * @param {boolean} wasAlignedBeforeMove
     * @returns {{
     *   allowed: boolean,
     *   consumed: number,
     *   refunded: number,
     *   remaining: number,
     *   isExhausted: boolean
     * }}
     */
    static consumeMove(budgetState, isExactMatchAfterMove, wasAlignedBeforeMove) {
      if (!MoveBudgetSystem.canPerformMove(budgetState)) {
        if (budgetState) {
          budgetState.isExhausted = true;
          budgetState.lastEvent = 'BLOCKED';
          budgetState.feedbackTimer = 1;
        }
        return {
          allowed: false,
          consumed: 0,
          refunded: 0,
          remaining: 0,
          isExhausted: true
        };
      }

      budgetState.remaining -= 1;
      budgetState.movesUsed += 1;

      const earnedRefund = Boolean(isExactMatchAfterMove && !wasAlignedBeforeMove);
      let refunded = 0;

      if (earnedRefund) {
        refunded = 1;
        budgetState.remaining = Math.min(budgetState.totalBudget, budgetState.remaining + refunded);
        budgetState.refundsEarned += refunded;
        budgetState.lastEvent = 'REFUNDED';
      } else {
        budgetState.lastEvent = 'CONSUMED';
      }

      budgetState.isExhausted = budgetState.remaining <= 0;
      budgetState.feedbackTimer = 1;

      return {
        allowed: true,
        consumed: 1,
        refunded,
        remaining: budgetState.remaining,
        isExhausted: budgetState.isExhausted
      };
    }

    /**
     * Decays transient move-budget feedback timer.
     * @param {object} budgetState
     * @param {number} deltaSeconds
     */
    static updateVisuals(budgetState, deltaSeconds) {
      if (!budgetState || deltaSeconds <= 0) {
        return;
      }
      if (budgetState.feedbackTimer > 0) {
        budgetState.feedbackTimer = Math.max(
          0,
          budgetState.feedbackTimer - deltaSeconds / 0.45
        );
      }
    }
  }

  namespace.MoveBudgetSystem = MoveBudgetSystem;
})((typeof window !== 'undefined' ? window : globalThis).CobaltAstrolabe);
