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
        'Calm deep-crust cavern. Align the two altitude rings to α-Vega and β-Altair and triangulate before dawn.',
      objective:
        'Align both altitude rings to α-Vega and β-Altair, then triangulate with γ-Deneb before dawn.',
      onboardingHints: Object.freeze({
        step1: '1. Rotate the Outer Ring (A/D or drag) to align its gold marker with α-Vega.',
        step2: '2. Switch to the remaining ring (W/S or click it) and align it with its star.',
        step3: '3. Both rings aligned! Press Enter or click Triangulate Bearings to lock.'
      }),
      tremorsEnabled: false,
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
          initialAngle: 90,
          targetBearing: 135,
          targetStarId: 'star-vega'
        }),
        Object.freeze({
          id: 'inner',
          label: 'Inner Ring',
          initialAngle: 345,
          targetBearing: 45,
          targetStarId: 'star-altair'
        })
      ])
    }),
    Object.freeze({
      id: 'level-02',
      code: '02',
      title: 'Magnetic Mine Challenge',
      subtitle: 'Deep Magnetic Cobalt Vein',
      difficulty: 'Challenging',
      description:
        'Unstable magnetic ore veins trigger periodic tremors under a strict move budget and fast dawn.',
      objective:
        'Align both rings to β-Rigel and α-Sirius amidst magnetic ore tremors, then triangulate before dawn.',
      tremorsEnabled: true,
      tremorConfig: Object.freeze({
        initialCooldown: 8,
        cooldownSeconds: 11,
        warningSeconds: 3,
        activeSeconds: 0.9
      }),
      unlockedByDefault: false,
      requiredLevelId: 'level-01',
      moveBudget: 10,
      dawnDurationSeconds: 90,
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
        }),
        Object.freeze({
          id: 'star-mintaka',
          name: 'δ-Mintaka',
          bearing: 165,
          role: 'anchor',
          linkedRingId: null
        })
      ]),
      rings: Object.freeze([
        Object.freeze({
          id: 'outer',
          label: 'Outer Ring',
          initialAngle: 15,
          targetBearing: 90,
          targetStarId: 'star-rigel'
        }),
        Object.freeze({
          id: 'inner',
          label: 'Inner Ring',
          initialAngle: 165,
          targetBearing: 225,
          targetStarId: 'star-sirius'
        })
      ])
    })
  ]);

  namespace.LEVEL_REGISTRY = LEVEL_REGISTRY;
})((typeof window !== 'undefined' ? window : globalThis).CobaltAstrolabe);
