'use strict';

(function registerProgressionStore(namespace) {
  const STORAGE_KEY = 'cobalt-astrolabe:save-v1';
  const SCHEMA_VERSION = 1;

  /**
   * Handles safe serialization and hydration of level progression,
   * completion summaries, and user settings using browser localStorage.
   * Kept completely separate from puzzle mechanics.
   */
  class ProgressionStore {
    /**
     * @param {Storage|null} [storageAdapter]
     * @param {string} [storageKey]
     */
    constructor(storageAdapter, storageKey = STORAGE_KEY) {
      if (storageAdapter !== undefined) {
        this.storage = storageAdapter;
      } else if (typeof window !== 'undefined' && window.localStorage) {
        this.storage = window.localStorage;
      } else if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
        this.storage = globalThis.localStorage;
      } else {
        this.storage = null;
      }
      this.storageKey = storageKey;
    }

    /**
     * Returns a clean default save payload.
     * @returns {{
     *   version: number,
     *   unlockedLevelIds: string[],
     *   completedLevelIds: string[],
     *   levelSummaries: Record<string, object>,
     *   settings: object|null
     * }}
     */
    static createDefaultData() {
      return {
        version: SCHEMA_VERSION,
        unlockedLevelIds: [],
        completedLevelIds: [],
        levelSummaries: {},
        settings: null
      };
    }

    /**
     * Loads and sanitizes saved data from localStorage.
     * Falls back cleanly if storage is unavailable or corrupted.
     * @returns {object}
     */
    load() {
      const defaults = ProgressionStore.createDefaultData();
      if (!this.storage) {
        return defaults;
      }

      try {
        const raw = this.storage.getItem(this.storageKey);
        if (!raw) {
          return defaults;
        }
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') {
          return defaults;
        }

        const unlockedLevelIds = Array.isArray(parsed.unlockedLevelIds)
          ? parsed.unlockedLevelIds.filter((id) => typeof id === 'string')
          : [];
        const completedLevelIds = Array.isArray(parsed.completedLevelIds)
          ? parsed.completedLevelIds.filter((id) => typeof id === 'string')
          : [];
        const levelSummaries =
          parsed.levelSummaries && typeof parsed.levelSummaries === 'object'
            ? { ...parsed.levelSummaries }
            : {};
        const settings =
          parsed.settings && typeof parsed.settings === 'object' ? { ...parsed.settings } : null;

        return {
          version: SCHEMA_VERSION,
          unlockedLevelIds,
          completedLevelIds,
          levelSummaries,
          settings
        };
      } catch (_err) {
        return defaults;
      }
    }

    /**
     * Saves level progression and completion summaries while preserving settings.
     * @param {{unlockedLevelIds: string[], completedLevelIds: string[], levelSummaries: object}} progression
     * @returns {boolean}
     */
    saveProgression(progression) {
      const current = this.load();
      const nextPayload = {
        ...current,
        version: SCHEMA_VERSION,
        unlockedLevelIds: Array.isArray(progression.unlockedLevelIds)
          ? [...progression.unlockedLevelIds]
          : current.unlockedLevelIds,
        completedLevelIds: Array.isArray(progression.completedLevelIds)
          ? [...progression.completedLevelIds]
          : current.completedLevelIds,
        levelSummaries:
          progression.levelSummaries && typeof progression.levelSummaries === 'object'
            ? { ...progression.levelSummaries }
            : current.levelSummaries
      };
      return this._write(nextPayload);
    }

    /**
     * Saves user settings while preserving level progression.
     * @param {object} settings
     * @returns {boolean}
     */
    saveSettings(settings) {
      if (!settings || typeof settings !== 'object') {
        return false;
      }
      const current = this.load();
      const nextPayload = {
        ...current,
        version: SCHEMA_VERSION,
        settings: { ...settings }
      };
      return this._write(nextPayload);
    }

    /**
     * Clears persisted progression while optionally preserving settings.
     * @param {{preserveSettings?: boolean}} [options]
     * @returns {boolean}
     */
    clearProgression({ preserveSettings = true } = {}) {
      if (!this.storage) {
        return false;
      }
      if (!preserveSettings) {
        try {
          this.storage.removeItem(this.storageKey);
          return true;
        } catch (_err) {
          return false;
        }
      }
      const current = this.load();
      const nextPayload = {
        ...ProgressionStore.createDefaultData(),
        settings: current.settings
      };
      return this._write(nextPayload);
    }

    _write(payload) {
      if (!this.storage) {
        return false;
      }
      try {
        this.storage.setItem(this.storageKey, JSON.stringify(payload));
        return true;
      } catch (_err) {
        return false;
      }
    }
  }

  ProgressionStore.STORAGE_KEY = STORAGE_KEY;
  namespace.ProgressionStore = ProgressionStore;
})((typeof window !== 'undefined' ? window : globalThis).CobaltAstrolabe);
