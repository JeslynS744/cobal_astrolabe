'use strict';

(function registerTremorSystem(namespace) {
  const { AstrolabeSystem } = namespace;

  const DEFAULT_TREMOR_CONFIG = Object.freeze({
    initialCooldown: 8,
    cooldownSeconds: 11,
    warningSeconds: 3,
    activeSeconds: 0.9
  });

  /**
   * Pure moving magnetic ore tremor system with warning, cooldown,
   * controlled ring interference, and strict solvability preservation.
   */
  class TremorSystem {
    /**
     * Exact minimum remaining moves needed to align all rings given step refunds.
     * @param {object[]} rings
     * @returns {number}
     */
    static calculateMinMovesRequired(rings) {
      if (!Array.isArray(rings) || rings.length === 0) {
        return 0;
      }

      let nonZeroCount = 0;
      let netMoves = 0;

      for (let i = 0; i < rings.length; i += 1) {
        const ring = rings[i];
        const diff = Math.abs(
          AstrolabeSystem.shortestSignedDelta(ring.currentAngle, ring.targetBearing)
        );
        const steps = Math.round(diff / (ring.stepDegrees || 15));
        if (steps > 0) {
          nonZeroCount += 1;
          netMoves += steps - 1;
        }
      }

      return nonZeroCount === 0 ? 0 : netMoves + 1;
    }

    /**
     * Checks whether shifting `ringIndex` by `direction * stepDegrees` keeps
     * the puzzle 100% solvable within `remainingMoves`.
     * @param {object[]} rings
     * @param {number} ringIndex
     * @param {number} direction
     * @param {number} remainingMoves
     * @returns {boolean}
     */
    static canApplyShiftSafely(rings, ringIndex, direction, remainingMoves) {
      if (
        !Array.isArray(rings) ||
        ringIndex < 0 ||
        ringIndex >= rings.length ||
        !Number.isFinite(remainingMoves) ||
        remainingMoves <= 1
      ) {
        return false;
      }

      const currentMin = TremorSystem.calculateMinMovesRequired(rings);
      const simulated = rings.map((ring, idx) => {
        if (idx !== ringIndex) {
          return ring;
        }
        const delta = Math.sign(direction) * (ring.stepDegrees || 15);
        return {
          ...ring,
          currentAngle: AstrolabeSystem.normalizeAngle(ring.currentAngle + delta)
        };
      });

      const nextMin = TremorSystem.calculateMinMovesRequired(simulated);
      if (nextMin > currentMin) {
        return nextMin + 1 <= remainingMoves;
      }
      return nextMin <= remainingMoves;
    }

    /**
     * Selects a deterministic, safe `(ringIndex, direction)` interference target.
     * @param {object[]} rings
     * @param {number} remainingMoves
     * @param {number} tremorCount
     * @returns {{canShift: boolean, ringIndex: number, direction: number}}
     */
    static chooseSafeInterference(rings, remainingMoves, tremorCount) {
      if (!Array.isArray(rings) || rings.length === 0) {
        return { canShift: false, ringIndex: -1, direction: 0 };
      }

      const primaryRing = tremorCount % rings.length;
      const primaryDir = tremorCount % 2 === 0 ? 1 : -1;
      const candidates = [
        { ringIndex: primaryRing, direction: primaryDir },
        { ringIndex: primaryRing, direction: -primaryDir },
        { ringIndex: (primaryRing + 1) % rings.length, direction: primaryDir },
        { ringIndex: (primaryRing + 1) % rings.length, direction: -primaryDir }
      ];

      for (let i = 0; i < candidates.length; i += 1) {
        const { ringIndex, direction } = candidates[i];
        if (TremorSystem.canApplyShiftSafely(rings, ringIndex, direction, remainingMoves)) {
          return { canShift: true, ringIndex, direction };
        }
      }

      return { canShift: false, ringIndex: -1, direction: 0 };
    }

    /**
     * Creates initial tremor state from a level definition.
     * @param {object|null} levelData
     * @returns {object}
     */
    static createStateFromLevel(levelData) {
      const enabled = Boolean(levelData && levelData.tremorsEnabled);
      const cfg = {
        ...DEFAULT_TREMOR_CONFIG,
        ...(levelData && levelData.tremorConfig ? levelData.tremorConfig : {})
      };

      return {
        enabled,
        phase: enabled ? 'COOLDOWN' : 'DISABLED',
        timer: enabled ? cfg.initialCooldown : 0,
        config: cfg,
        waveProgress: 0,
        shockwaveTimer: 0,
        tremorCount: 0,
        pendingRingIndex: -1,
        pendingDirection: 0,
        lastShift: null,
        message: enabled
          ? `Magnetic Charge Building (${cfg.initialCooldown.toFixed(0)}s)`
          : 'Calm (No Tremors)'
      };
    }

    /**
     * Advances tremor timing, warning countdown, controlled ring interference,
     * and cooldown recovery.
     * @param {object} tremorState
     * @param {object[]} rings
     * @param {object} budgetState
     * @param {number} deltaSeconds
     * @returns {{shifted: boolean, ringIndex: number, direction: number}}
     */
    static update(tremorState, rings, budgetState, deltaSeconds) {
      if (!tremorState || !tremorState.enabled || deltaSeconds <= 0) {
        return { shifted: false, ringIndex: -1, direction: 0 };
      }

      const waveSpeed = tremorState.phase === 'WARNING' ? 0.9 : 0.36;
      tremorState.waveProgress = (tremorState.waveProgress + deltaSeconds * waveSpeed) % 1;

      if (tremorState.shockwaveTimer > 0) {
        tremorState.shockwaveTimer = Math.max(
          0,
          tremorState.shockwaveTimer - deltaSeconds / tremorState.config.activeSeconds
        );
      }

      tremorState.timer -= deltaSeconds;
      let shiftResult = { shifted: false, ringIndex: -1, direction: 0 };

      if (tremorState.phase === 'COOLDOWN') {
        if (tremorState.timer <= 0) {
          const remaining = budgetState ? budgetState.remaining : 0;
          const plan = TremorSystem.chooseSafeInterference(
            rings,
            remaining,
            tremorState.tremorCount
          );
          tremorState.phase = 'WARNING';
          tremorState.timer = tremorState.config.warningSeconds;
          tremorState.pendingRingIndex = plan.ringIndex;
          tremorState.pendingDirection = plan.direction;
          tremorState.lastShift = null;
        }
      } else if (tremorState.phase === 'WARNING') {
        if (tremorState.timer <= 0) {
          const remaining = budgetState ? budgetState.remaining : 0;
          const targetIdx = tremorState.pendingRingIndex;
          const targetDir = tremorState.pendingDirection;

          if (
            targetIdx !== -1 &&
            TremorSystem.canApplyShiftSafely(rings, targetIdx, targetDir, remaining)
          ) {
            const ring = rings[targetIdx];
            ring.currentAngle = AstrolabeSystem.normalizeAngle(
              ring.currentAngle + targetDir * (ring.stepDegrees || 15)
            );
            ring.lastDirection = targetDir;
            ring.feedbackTimer = 1;
            tremorState.lastShift = {
              ringIndex: targetIdx,
              direction: targetDir,
              newAngle: ring.currentAngle
            };
            shiftResult = {
              shifted: true,
              ringIndex: targetIdx,
              direction: targetDir
            };
          } else {
            tremorState.lastShift = null;
          }

          tremorState.tremorCount += 1;
          tremorState.phase = 'ACTIVE';
          tremorState.timer = tremorState.config.activeSeconds;
          tremorState.shockwaveTimer = 1;
        }
      } else if (tremorState.phase === 'ACTIVE') {
        if (tremorState.timer <= 0) {
          tremorState.phase = 'COOLDOWN';
          tremorState.timer = tremorState.config.cooldownSeconds;
          tremorState.pendingRingIndex = -1;
          tremorState.pendingDirection = 0;
        }
      }

      TremorSystem._updateMessage(tremorState, rings);
      return shiftResult;
    }

    static _updateMessage(tremorState, rings) {
      if (!tremorState.enabled) {
        tremorState.message = 'Calm (No Tremors)';
        return;
      }

      const secs = Math.max(0, tremorState.timer);
      if (tremorState.phase === 'WARNING') {
        const ringLabel =
          tremorState.pendingRingIndex >= 0 && rings[tremorState.pendingRingIndex]
            ? rings[tremorState.pendingRingIndex].label
            : 'Astrolabe';
        tremorState.message = `WARNING: Tremor in ${secs.toFixed(1)}s (${ringLabel})`;
      } else if (tremorState.phase === 'ACTIVE') {
        if (tremorState.lastShift && rings[tremorState.lastShift.ringIndex]) {
          const shiftedRing = rings[tremorState.lastShift.ringIndex];
          const dirLabel = tremorState.lastShift.direction > 0 ? '+15°' : '-15°';
          tremorState.message = `TREMOR: ${shiftedRing.label} shifted ${dirLabel}!`;
        } else {
          tremorState.message = 'TREMOR: Magnetic surge damped!';
        }
      } else {
        tremorState.message = `Magnetic Charge Building (${Math.ceil(secs)}s)`;
      }
    }
  }

  namespace.TremorSystem = TremorSystem;
})((typeof window !== 'undefined' ? window : globalThis).CobaltAstrolabe);
