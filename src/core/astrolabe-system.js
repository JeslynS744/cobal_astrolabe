'use strict';

(function registerAstrolabeSystem(namespace) {
  const { GAME_CONFIG } = namespace;

  /**
   * Pure modular system managing the cobalt-alloy astrolabe's altitude rings,
   * fixed-increment rotation, exact alignment checking, and logical hit-testing.
   * Kept strictly independent of DOM and Canvas rendering.
   */
  class AstrolabeSystem {
    /**
     * Normalizes any angle in degrees into [0, 360).
     * @param {number} degrees
     * @returns {number}
     */
    static normalizeAngle(degrees) {
      return ((degrees % 360) + 360) % 360;
    }

    /**
     * Returns the signed shortest angular difference from `fromDeg` to `toDeg` in (-180, 180].
     * @param {number} fromDeg
     * @param {number} toDeg
     * @returns {number}
     */
    static shortestSignedDelta(fromDeg, toDeg) {
      const diff = ((toDeg - fromDeg + 540) % 360) - 180;
      return diff === -180 ? 180 : diff;
    }

    /**
     * Reusable exact-match check comparing a ring's current angle against its target position.
     * Approximate or off-step positions never count as matches.
     * @param {number} currentAngle
     * @param {number} targetBearing
     * @returns {boolean}
     */
    static isExactRingMatch(currentAngle, targetBearing) {
      if (!Number.isFinite(currentAngle) || !Number.isFinite(targetBearing)) {
        return false;
      }
      return (
        AstrolabeSystem.normalizeAngle(currentAngle) ===
        AstrolabeSystem.normalizeAngle(targetBearing)
      );
    }

    /**
     * Evaluates alignment for a single ring object.
     * @param {object} ring
     * @returns {{id: string, isAligned: boolean, currentAngle: number, targetBearing: number}}
     */
    static checkRingAlignment(ring) {
      if (!ring) {
        return { id: '', isAligned: false, currentAngle: 0, targetBearing: 0 };
      }

      const currentAngle = AstrolabeSystem.normalizeAngle(ring.currentAngle);
      const targetBearing = AstrolabeSystem.normalizeAngle(ring.targetBearing);
      const isAligned = AstrolabeSystem.isExactRingMatch(currentAngle, targetBearing);

      return {
        id: ring.id || '',
        isAligned,
        currentAngle,
        targetBearing
      };
    }

    /**
     * Reusable level-wide alignment checker usable across all game levels.
     * Syncs `ring.isAligned` and triggers `alignFlashTimer` when a ring newly achieves
     * an exact match.
     * @param {object[]} rings
     * @returns {{
     *   allAligned: boolean,
     *   alignedCount: number,
     *   totalRings: number,
     *   ringResults: Array<{id: string, isAligned: boolean, currentAngle: number, targetBearing: number}>
     * }}
     */
    static evaluateLevelAlignment(rings) {
      if (!Array.isArray(rings) || rings.length === 0) {
        return {
          allAligned: false,
          alignedCount: 0,
          totalRings: 0,
          ringResults: []
        };
      }

      let alignedCount = 0;
      const ringResults = rings.map((ring) => {
        const result = AstrolabeSystem.checkRingAlignment(ring);
        const wasAligned = Boolean(ring.isAligned);
        ring.isAligned = result.isAligned;

        if (result.isAligned) {
          alignedCount += 1;
          if (!wasAligned) {
            ring.alignFlashTimer = 1;
          }
        } else {
          ring.alignFlashTimer = 0;
        }

        return result;
      });

      return {
        allAligned: alignedCount === rings.length,
        alignedCount,
        totalRings: rings.length,
        ringResults
      };
    }

    /**
     * Builds initial ring state objects from level metadata and config specs.
     * @param {object|null} levelData
     * @returns {object[]}
     */
    static createRingsFromLevel(levelData) {
      if (!levelData || !Array.isArray(levelData.rings)) {
        return [];
      }

      const specs = GAME_CONFIG.ASTROLABE.RING_SPECS;
      const stepDegrees = GAME_CONFIG.ASTROLABE.STEP_DEGREES;

      const rings = levelData.rings.map((ring, index) => {
        const spec = specs[index] || specs[specs.length - 1];
        const initialAngle = AstrolabeSystem.normalizeAngle(ring.initialAngle || 0);
        const targetBearing = AstrolabeSystem.normalizeAngle(ring.targetBearing || 0);
        const isAligned = AstrolabeSystem.isExactRingMatch(initialAngle, targetBearing);

        return {
          id: ring.id || spec.id || `ring-${index}`,
          label: ring.label || `Ring ${index + 1}`,
          radius: spec.radius,
          bandWidth: spec.bandWidth,
          hitPadding: spec.hitPadding,
          stepDegrees,
          initialAngle,
          currentAngle: initialAngle,
          visualAngle: initialAngle,
          targetBearing,
          isAligned,
          feedbackTimer: 0,
          alignFlashTimer: 0,
          lastDirection: 0
        };
      });

      return rings;
    }

    /**
     * Rotates a single ring by one fixed increment without altering any other ring,
     * then re-evaluates exact ring alignment.
     * @param {object[]} rings
     * @param {number} ringIndex
     * @param {number} direction - Positive for clockwise, negative for counter-clockwise
     * @returns {{rotated: boolean, ringIndex: number, newAngle: number|null, direction: number, isAligned: boolean}}
     */
    static rotateRing(rings, ringIndex, direction) {
      if (!Array.isArray(rings) || ringIndex < 0 || ringIndex >= rings.length) {
        return { rotated: false, ringIndex, newAngle: null, direction: 0, isAligned: false };
      }

      const dir = Math.sign(direction);
      if (dir === 0) {
        return {
          rotated: false,
          ringIndex,
          newAngle: rings[ringIndex].currentAngle,
          direction: 0,
          isAligned: Boolean(rings[ringIndex].isAligned)
        };
      }

      const ring = rings[ringIndex];
      const delta = dir * ring.stepDegrees;
      ring.currentAngle = AstrolabeSystem.normalizeAngle(ring.currentAngle + delta);
      ring.lastDirection = dir;
      ring.feedbackTimer = 1;

      const wasAligned = Boolean(ring.isAligned);
      ring.isAligned = AstrolabeSystem.isExactRingMatch(ring.currentAngle, ring.targetBearing);

      if (ring.isAligned && !wasAligned) {
        ring.alignFlashTimer = 1;
      } else if (!ring.isAligned) {
        ring.alignFlashTimer = 0;
      }

      return {
        rotated: true,
        ringIndex,
        newAngle: ring.currentAngle,
        direction: dir,
        isAligned: ring.isAligned
      };
    }

    /**
     * Advances smooth visual angle interpolation and feedback timer decay.
     * @param {object[]} rings
     * @param {number} deltaSeconds
     */
    static updateVisuals(rings, deltaSeconds) {
      if (!Array.isArray(rings) || deltaSeconds <= 0) {
        return;
      }

      const lerpFactor = 1 - Math.exp(-18 * deltaSeconds);
      const decayStep = deltaSeconds / 0.28;
      const alignDecayStep = deltaSeconds / 0.55;

      for (let i = 0; i < rings.length; i += 1) {
        const ring = rings[i];
        const delta = AstrolabeSystem.shortestSignedDelta(ring.visualAngle, ring.currentAngle);

        if (Math.abs(delta) <= 0.08) {
          ring.visualAngle = ring.currentAngle;
        } else {
          ring.visualAngle = AstrolabeSystem.normalizeAngle(
            ring.visualAngle + delta * lerpFactor
          );
        }

        if (ring.feedbackTimer > 0) {
          ring.feedbackTimer = Math.max(0, ring.feedbackTimer - decayStep);
          if (ring.feedbackTimer === 0) {
            ring.lastDirection = 0;
          }
        }

        if (ring.alignFlashTimer > 0) {
          ring.alignFlashTimer = Math.max(0, ring.alignFlashTimer - alignDecayStep);
        }
      }
    }

    /**
     * Returns the index of the ring hit by logical coordinates (x, y), or -1 if none.
     * @param {number} x
     * @param {number} y
     * @param {object[]} rings
     * @param {number} [centerX]
     * @param {number} [centerY]
     * @returns {number}
     */
    static getRingIndexAtPoint(
      x,
      y,
      rings,
      centerX = GAME_CONFIG.ASTROLABE.CENTER_X,
      centerY = GAME_CONFIG.ASTROLABE.CENTER_Y
    ) {
      if (!Array.isArray(rings) || x === null || y === null) {
        return -1;
      }

      const dist = Math.hypot(x - centerX, y - centerY);
      let bestIndex = -1;
      let bestDiff = Infinity;

      for (let i = 0; i < rings.length; i += 1) {
        const ring = rings[i];
        const halfBand = ring.bandWidth * 0.5 + (ring.hitPadding || 0);
        const diff = Math.abs(dist - ring.radius);
        if (diff <= halfBand && diff < bestDiff) {
          bestDiff = diff;
          bestIndex = i;
        }
      }

      return bestIndex;
    }

    /**
     * Computes clockwise bearing in degrees [0, 360) from astrolabe center (0° = top).
     * @param {number} x
     * @param {number} y
     * @param {number} [centerX]
     * @param {number} [centerY]
     * @returns {number}
     */
    static getBearingAtPoint(
      x,
      y,
      centerX = GAME_CONFIG.ASTROLABE.CENTER_X,
      centerY = GAME_CONFIG.ASTROLABE.CENTER_Y
    ) {
      const rad = Math.atan2(y - centerY, x - centerX);
      return AstrolabeSystem.normalizeAngle((rad * 180) / Math.PI + 90);
    }
  }

  namespace.AstrolabeSystem = AstrolabeSystem;
})((typeof window !== 'undefined' ? window : globalThis).CobaltAstrolabe);
