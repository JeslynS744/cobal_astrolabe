'use strict';

(function registerTriangulationSystem(namespace) {
  const { AstrolabeSystem } = namespace;

  /**
   * Pure star-bearing reference and celestial triangulation validation system.
   * Requires >= 3 identifiable reference stars and exact alignment of all rings
   * before triangulation can succeed.
   */
  class TriangulationSystem {
    /**
     * Shortest unsigned angular separation between two bearings in [0, 180].
     * @param {number} bearingA
     * @param {number} bearingB
     * @returns {number}
     */
    static calculateAngularSeparation(bearingA, bearingB) {
      return Math.abs(
        AstrolabeSystem.shortestSignedDelta(
          AstrolabeSystem.normalizeAngle(bearingA),
          AstrolabeSystem.normalizeAngle(bearingB)
        )
      );
    }

    /**
     * Computes unit-circle polygon area from >= 3 star bearings to verify
     * a non-degenerate celestial triangle.
     * @param {Array<{bearing: number}>} referenceStars
     * @returns {number}
     */
    static calculateTriangleArea(referenceStars) {
      if (!Array.isArray(referenceStars) || referenceStars.length < 3) {
        return 0;
      }

      const vertices = referenceStars.map((star) => {
        const rad = ((AstrolabeSystem.normalizeAngle(star.bearing) - 90) * Math.PI) / 180;
        return { x: Math.cos(rad), y: Math.sin(rad) };
      });

      let sum = 0;
      for (let i = 0; i < vertices.length; i += 1) {
        const current = vertices[i];
        const next = vertices[(i + 1) % vertices.length];
        sum += current.x * next.y - next.x * current.y;
      }
      return Math.abs(sum) * 0.5;
    }

    /**
     * Computes bearing separations, triangle area, and per-ring angular errors.
     * @param {object[]} referenceStars
     * @param {object[]} rings
     * @returns {{
     *   triangleArea: number,
     *   pairwiseSeparations: number[],
     *   ringErrors: Array<{ringId: string, starId: string|null, angularError: number}>
     * }}
     */
    static calculateGeometry(referenceStars, rings) {
      const stars = Array.isArray(referenceStars) ? referenceStars : [];
      const ringList = Array.isArray(rings) ? rings : [];

      const pairwiseSeparations = [];
      for (let i = 0; i < stars.length; i += 1) {
        for (let j = i + 1; j < stars.length; j += 1) {
          pairwiseSeparations.push(
            TriangulationSystem.calculateAngularSeparation(stars[i].bearing, stars[j].bearing)
          );
        }
      }

      const ringErrors = ringList.map((ring) => {
        const linkedStar = stars.find(
          (star) => star.id === ring.targetStarId || star.linkedRingId === ring.id
        );
        const targetBearing = linkedStar ? linkedStar.bearing : ring.targetBearing;
        const angularError = TriangulationSystem.calculateAngularSeparation(
          ring.currentAngle,
          targetBearing
        );
        return {
          ringId: ring.id,
          starId: linkedStar ? linkedStar.id : null,
          angularError
        };
      });

      return {
        triangleArea: TriangulationSystem.calculateTriangleArea(stars),
        pairwiseSeparations,
        ringErrors
      };
    }

    /**
     * Builds initial triangulation state for a level.
     * @param {object|null} levelData
     * @param {object[]} rings
     * @returns {object}
     */
    static createStateFromLevel(levelData, rings = []) {
      const stars =
        levelData && Array.isArray(levelData.referenceStars)
          ? levelData.referenceStars.map((star) => ({
              ...star,
              bearing: AstrolabeSystem.normalizeAngle(star.bearing),
              isMatched: false
            }))
          : [];

      const state = {
        status: 'IDLE',
        isSolved: false,
        feedbackTimer: 0,
        lockAnimProgress: 0,
        attemptCount: 0,
        message: 'Align both rings to star bearings, then confirm triangulation.',
        referenceStars: stars,
        geometry: TriangulationSystem.calculateGeometry(stars, rings)
      };

      TriangulationSystem.syncStarMatches(state, rings);
      return state;
    }

    /**
     * Synchronizes individual star match indicators and bearing geometry with ring states.
     * @param {object} triangulationState
     * @param {object[]} rings
     */
    static syncStarMatches(triangulationState, rings) {
      if (!triangulationState) {
        return;
      }

      const ringList = Array.isArray(rings) ? rings : [];
      const allTargetsMatched =
        ringList.length > 0 &&
        ringList.every((ring) => AstrolabeSystem.isExactRingMatch(ring.currentAngle, ring.targetBearing));

      triangulationState.referenceStars.forEach((star) => {
        if (star.role === 'anchor') {
          star.isMatched = allTargetsMatched;
          return;
        }
        const linkedRing = ringList.find(
          (ring) => ring.targetStarId === star.id || ring.id === star.linkedRingId
        );
        star.isMatched = Boolean(
          linkedRing && AstrolabeSystem.isExactRingMatch(linkedRing.currentAngle, star.bearing)
        );
      });

      triangulationState.geometry = TriangulationSystem.calculateGeometry(
        triangulationState.referenceStars,
        ringList
      );

      if (triangulationState.status === 'INVALID' && allTargetsMatched) {
        triangulationState.status = 'IDLE';
        triangulationState.message = 'Bearings aligned — ready to triangulate.';
      }
    }

    /**
     * Validates whether the current astrolabe ring alignment forms a valid
     * celestial triangulation against the level's >= 3 reference stars.
     * @param {object} triangulationState
     * @param {object[]} rings
     * @returns {{valid: boolean, status: string, message: string, alignedCount: number, totalRings: number}}
     */
    static validateTriangulation(triangulationState, rings) {
      if (!triangulationState) {
        return {
          valid: false,
          status: 'INVALID',
          message: 'Triangulation system unavailable.',
          alignedCount: 0,
          totalRings: 0
        };
      }

      triangulationState.attemptCount += 1;
      TriangulationSystem.syncStarMatches(triangulationState, rings);

      const alignment = AstrolabeSystem.evaluateLevelAlignment(rings);
      const hasEnoughStars = triangulationState.referenceStars.length >= 3;
      const hasValidTriangle = triangulationState.geometry.triangleArea > 0.05;
      const allBearingsMatch =
        alignment.allAligned &&
        triangulationState.geometry.ringErrors.every((entry) => entry.angularError === 0);

      const valid = hasEnoughStars && hasValidTriangle && allBearingsMatch;

      if (valid) {
        triangulationState.status = 'VALID';
        triangulationState.isSolved = true;
        triangulationState.feedbackTimer = 1;
        triangulationState.lockAnimProgress = 0;
        triangulationState.message = 'Triangulation Locked — Sector Bearings Confirmed!';
      } else {
        triangulationState.status = 'INVALID';
        triangulationState.isSolved = false;
        triangulationState.feedbackTimer = 1;
        const missing = alignment.totalRings - alignment.alignedCount;
        triangulationState.message =
          missing > 0
            ? `Triangulation Failed — ${missing} ring${missing === 1 ? '' : 's'} off star bearing.`
            : 'Triangulation Failed — Invalid star reference geometry.';
      }

      return {
        valid,
        status: triangulationState.status,
        message: triangulationState.message,
        alignedCount: alignment.alignedCount,
        totalRings: alignment.totalRings
      };
    }

    /**
     * Decays transient triangulation feedback pulse.
     * @param {object} triangulationState
     * @param {number} deltaSeconds
     */
    static updateVisuals(triangulationState, deltaSeconds) {
      if (!triangulationState || deltaSeconds <= 0) {
        return;
      }
      if (triangulationState.feedbackTimer > 0) {
        triangulationState.feedbackTimer = Math.max(
          0,
          triangulationState.feedbackTimer - deltaSeconds / 0.85
        );
      }
      if (triangulationState.status === 'VALID' && triangulationState.lockAnimProgress < 1) {
        triangulationState.lockAnimProgress = Math.min(
          1,
          triangulationState.lockAnimProgress + deltaSeconds / 0.55
        );
      }
    }
  }

  namespace.TriangulationSystem = TriangulationSystem;
})((typeof window !== 'undefined' ? window : globalThis).CobaltAstrolabe);
