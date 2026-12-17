'use strict';

(function registerLevelRegistry(namespace) {
  /**
   * Level catalog for Cobalt Astrolabe.
   * Level 1 is unlocked by default; Level 2 unlocks upon completing Level 1.
   */
  const LEVEL_REGISTRY = Object.freeze([
    Object.freeze({
      id: 'level-01',
      code: '01',
      title: 'Introductory Astrolabe',
      subtitle: 'Upper Cobalt Shaft',
      difficulty: 'Standard',
      description:
        'Calibrate the cobalt-alloy altitude rings to α-Vega and β-Altair and triangulate before dawn.',
      objective:
        'Align both altitude rings to α-Vega and β-Altair, then triangulate with γ-Deneb before dawn.',
      unlockedByDefault: true,
      requiredLevelId: null,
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
      id: 'level-02',
      code: '02',
      title: 'Magnetic Mine Challenge',
      subtitle: 'Deep Cobalt Vein',
      difficulty: 'Challenging',
      description:
        'Triangulate wider star offsets under a tighter dawn window deep inside the magnetic cobalt mine.',
      objective:
        'Align both altitude rings to β-Rigel and α-Sirius within the move budget before dawn.',
      unlockedByDefault: false,
      requiredLevelId: 'level-01',
      moveBudget: 14,
      dawnDurationSeconds: 95,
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
    })
  ]);

  namespace.LEVEL_REGISTRY = LEVEL_REGISTRY;
})((typeof window !== 'undefined' ? window : globalThis).CobaltAstrolabe);
