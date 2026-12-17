'use strict';

(function registerLevelRegistry(namespace) {
  /**
   * Placeholder sector/level metadata catalog.
   * Puzzle board layouts and win conditions will be added in later phases.
   */
  const LEVEL_REGISTRY = Object.freeze([
    Object.freeze({
      id: 'sector-01',
      code: '01',
      title: 'Meridian Calibration',
      subtitle: 'Scaffold Sector — Mechanics Pending',
      gridColumns: 6,
      gridRows: 6
    }),
    Object.freeze({
      id: 'sector-02',
      code: '02',
      title: 'Vernal Declination',
      subtitle: 'Scaffold Sector — Mechanics Pending',
      gridColumns: 7,
      gridRows: 7
    }),
    Object.freeze({
      id: 'sector-03',
      code: '03',
      title: 'Cobalt Eclipse',
      subtitle: 'Scaffold Sector — Mechanics Pending',
      gridColumns: 8,
      gridRows: 8
    })
  ]);

  namespace.LEVEL_REGISTRY = LEVEL_REGISTRY;
})(window.CobaltAstrolabe);
