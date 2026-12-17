'use strict';

(function registerAstrolabeSystem(namespace) {
  const { GAME_CONFIG } = namespace;

  /**
   * Pure modular system managing the cobalt-alloy astrolabe's altitude rings,
   * fixed-increment rotation, visual feedback timers, and logical hit-testing.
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

      return levelData.rings.map((ring, index) => {
        const spec = specs[index] || specs[specs.length - 1];
        const initialAngle = AstrolabeSystem.normalizeAngle(ring.initialAngle || 0);
        const targetBearing = AstrolabeSystem.normalizeAngle(ring.targetBearing || 0);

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
          feedbackTimer: 0,
          lastDirection: 0
        };
      });
    }

    /**
     * Rotates a single ring by one fixed increment without altering any other ring.
     * @param {object[]} rings
     * @param {number} ringIndex
     * @param {number} direction - Positive for clockwise, negative for counter-clockwise
     * @returns {{rotated: boolean, ringIndex: number, newAngle: number|null, direction: number}}
     */
    static rotateRing(rings, ringIndex, direction) {
      if (!Array.isArray(rings) || ringIndex < 0 || ringIndex >= rings.length) {
        return { rotated: false, ringIndex, newAngle: null, direction: 0 };
      }

      const dir = Math.sign(direction);
      if (dir === 0) {
        return { rotated: false, ringIndex, newAngle: rings[ringIndex].currentAngle, direction: 0 };
      }

      const ring = rings[ringIndex];
      const delta = dir * ring.stepDegrees;
      ring.currentAngle = AstrolabeSystem.normalizeAngle(ring.currentAngle + delta);
      ring.lastDirection = dir;
      ring.feedbackTimer = 1;

      return {
        rotated: true,
        ringIndex,
        newAngle: ring.currentAngle,
        direction: dir
      };
    }

    /**
     * Advances smooth visual angle interpolation and rotation feedback decay.
     * @param {object[]} rings
     * @param {number} deltaSeconds
     */
    static updateVisuals(rings, deltaSeconds) {
      if (!Array.isArray(rings) || deltaSeconds <= 0) {
        return;
      }

      const lerpFactor = 1 - Math.exp(-18 * deltaSeconds);
      const decayStep = deltaSeconds / 0.28;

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
