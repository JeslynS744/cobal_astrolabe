'use strict';

(function registerLevelRegistry(namespace) {
  /**
   * Static sector metadata and initial visual layout stubs.
   * Each sector starts with two altitude rings; full puzzle logic will be added next.
   */
  const LEVEL_REGISTRY = Object.freeze([
    Object.freeze({
      id: 'sector-01',
      code: '01',
      title: 'Meridian Calibration',
      subtitle: 'Upper Cobalt Shaft — Visual Layout',
      objective: 'Align the two cobalt-alloy altitude rings to match the target star bearings before dawn.',
      moveBudget: 12,
      dawnDurationSeconds: 120,
      rings: Object.freeze([
        Object.freeze({
          id: 'outer',
          label: 'Outer Ring',
          initialAngle: 30,
          targetBearing: 135
        }),
        Object.freeze({
          id: 'inner',
          label: 'Inner Ring',
          initialAngle: 255,
          targetBearing: 45
        })
      ])
    }),
    Object.freeze({
      id: 'sector-02',
      code: '02',
      title: 'Vernal Declination',
      subtitle: 'Deep Vein Gallery — Visual Layout',
      objective: 'Align both altitude rings within the move budget while guarding against magnetic tremors.',
      moveBudget: 14,
      dawnDurationSeconds: 110,
      rings: Object.freeze([
        Object.freeze({
          id: 'outer',
          label: 'Outer Ring',
          initialAngle: 315,
          targetBearing: 90
        }),
        Object.freeze({
          id: 'inner',
          label: 'Inner Ring',
          initialAngle: 120,
          targetBearing: 225
        })
      ])
    }),
    Object.freeze({
      id: 'sector-03',
      code: '03',
      title: 'Cobalt Eclipse',
      subtitle: 'Abyssal Observatory — Visual Layout',
      objective: 'Triangulate both celestial bearings with exact matches to preserve steps before dawn.',
      moveBudget: 16,
      dawnDurationSeconds: 100,
      rings: Object.freeze([
        Object.freeze({
          id: 'outer',
          label: 'Outer Ring',
          initialAngle: 195,
          targetBearing: 315
        }),
        Object.freeze({
          id: 'inner',
          label: 'Inner Ring',
          initialAngle: 60,
          targetBearing: 180
        })
      ])
    })
  ]);

  namespace.LEVEL_REGISTRY = LEVEL_REGISTRY;
})((typeof window !== 'undefined' ? window : globalThis).CobaltAstrolabe);
