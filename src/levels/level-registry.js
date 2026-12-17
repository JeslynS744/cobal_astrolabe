'use strict';

(function registerLevelRegistry(namespace) {
  /**
   * Sector definitions with configurable move budgets, initial ring positions,
   * and three identifiable celestial reference stars per sector.
   */
  const LEVEL_REGISTRY = Object.freeze([
    Object.freeze({
      id: 'sector-01',
      code: '01',
      title: 'Meridian Calibration',
      subtitle: 'Upper Cobalt Shaft',
      objective:
        'Align both altitude rings to α-Vega and β-Altair, then triangulate with γ-Deneb before dawn.',
      moveBudget: 12,
      dawnDurationSeconds: 120,
      referenceStars: Object.freeze([
        Object.freeze({
          id: 'star-vega',
          name: 'α-Vega',
          bearing: 135,
          role: 'target',
          linkedRingId: 'outer'
        }),
        Object.freeze({
          id: 'star-altair',
          name: 'β-Altair',
          bearing: 45,
          role: 'target',
          linkedRingId: 'inner'
        }),
        Object.freeze({
          id: 'star-deneb',
          name: 'γ-Deneb',
          bearing: 270,
          role: 'anchor',
          linkedRingId: null
        })
      ]),
      rings: Object.freeze([
        Object.freeze({
          id: 'outer',
          label: 'Outer Ring',
          initialAngle: 60,
          targetBearing: 135,
          targetStarId: 'star-vega'
        }),
        Object.freeze({
          id: 'inner',
          label: 'Inner Ring',
          initialAngle: 330,
          targetBearing: 45,
          targetStarId: 'star-altair'
        })
      ])
    }),
    Object.freeze({
      id: 'sector-02',
      code: '02',
      title: 'Vernal Declination',
      subtitle: 'Deep Vein Gallery',
      objective:
        'Align both altitude rings to β-Rigel and α-Sirius within the move budget, then triangulate.',
      moveBudget: 14,
      dawnDurationSeconds: 110,
      referenceStars: Object.freeze([
        Object.freeze({
          id: 'star-rigel',
          name: 'β-Rigel',
          bearing: 90,
          role: 'target',
          linkedRingId: 'outer'
        }),
        Object.freeze({
          id: 'star-sirius',
          name: 'α-Sirius',
          bearing: 225,
          role: 'target',
          linkedRingId: 'inner'
        }),
        Object.freeze({
          id: 'star-capella',
          name: 'α-Capella',
          bearing: 330,
          role: 'anchor',
          linkedRingId: null
        })
      ]),
      rings: Object.freeze([
        Object.freeze({
          id: 'outer',
          label: 'Outer Ring',
          initialAngle: 0,
          targetBearing: 90,
          targetStarId: 'star-rigel'
        }),
        Object.freeze({
          id: 'inner',
          label: 'Inner Ring',
          initialAngle: 135,
          targetBearing: 225,
          targetStarId: 'star-sirius'
        })
      ])
    }),
    Object.freeze({
      id: 'sector-03',
      code: '03',
      title: 'Cobalt Eclipse',
      subtitle: 'Abyssal Observatory',
      objective:
        'Triangulate α-Polaris, α-Aldebaran, and α-Procyon with exact ring matches before dawn.',
      moveBudget: 15,
      dawnDurationSeconds: 100,
      referenceStars: Object.freeze([
        Object.freeze({
          id: 'star-polaris',
          name: 'α-Polaris',
          bearing: 315,
          role: 'target',
          linkedRingId: 'outer'
        }),
        Object.freeze({
          id: 'star-aldebaran',
          name: 'α-Aldebaran',
          bearing: 180,
          role: 'target',
          linkedRingId: 'inner'
        }),
        Object.freeze({
          id: 'star-procyon',
          name: 'α-Procyon',
          bearing: 60,
          role: 'anchor',
          linkedRingId: null
        })
      ]),
      rings: Object.freeze([
        Object.freeze({
          id: 'outer',
          label: 'Outer Ring',
          initialAngle: 210,
          targetBearing: 315,
          targetStarId: 'star-polaris'
        }),
        Object.freeze({
          id: 'inner',
          label: 'Inner Ring',
          initialAngle: 90,
          targetBearing: 180,
          targetStarId: 'star-aldebaran'
        })
      ])
    })
  ]);

  namespace.LEVEL_REGISTRY = LEVEL_REGISTRY;
})((typeof window !== 'undefined' ? window : globalThis).CobaltAstrolabe);
