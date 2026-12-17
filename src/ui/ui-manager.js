'use strict';

(function registerUiManager(namespace) {
  const { GAME_STATES } = namespace;

  /**
   * Controls DOM HUD updates, level selector options, and overlay screens.
   */
  class UiManager {
    /**
     * @param {object} callbacks
     * @param {() => void} callbacks.onPrimaryAction
     * @param {() => void} callbacks.onTogglePause
     * @param {() => void} callbacks.onReset
     * @param {(levelId: string) => void} callbacks.onSelectLevel
     */
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.elements = {
        levelLabel: document.getElementById('ui-level-label'),
        stateLabel: document.getElementById('ui-state-label'),
        timerLabel: document.getElementById('ui-timer-label'),
        levelSelect: document.getElementById('ui-level-select'),
        pauseButton: document.getElementById('ui-pause-btn'),
        resetButton: document.getElementById('ui-reset-btn'),
        overlay: document.getElementById('ui-overlay'),
        overlayEyebrow: document.getElementById('ui-overlay-eyebrow'),
        overlayTitle: document.getElementById('ui-overlay-title'),
        overlaySubtitle: document.getElementById('ui-overlay-subtitle'),
        primaryActionButton: document.getElementById('ui-primary-action-btn'),
        telemetryLabel: document.getElementById('ui-telemetry-label')
      };

      this._bindEvents();
    }

    _bindEvents() {
      this.elements.primaryActionButton.addEventListener('click', () => {
        this.callbacks.onPrimaryAction();
      });

      this.elements.pauseButton.addEventListener('click', () => {
        this.callbacks.onTogglePause();
      });

      this.elements.resetButton.addEventListener('click', () => {
        this.callbacks.onReset();
      });

      this.elements.levelSelect.addEventListener('change', (event) => {
        this.callbacks.onSelectLevel(event.target.value);
      });
    }

    /**
     * Populates the sector dropdown from LevelManager metadata.
     * @param {readonly object[]} levels
     * @param {string} activeLevelId
     */
    populateLevels(levels, activeLevelId) {
      const select = this.elements.levelSelect;
      select.innerHTML = '';

      levels.forEach((level) => {
        const option = document.createElement('option');
        option.value = level.id;
        option.textContent = `${level.code} — ${level.title}`;
        option.selected = level.id === activeLevelId;
        select.appendChild(option);
      });
    }

    /**
     * Synchronizes DOM HUD and overlay presentation with the current GameState.
     * @param {import('../core/game-state').GameState} gameState
     */
    sync(gameState) {
      const { activeLevel, status, elapsedSeconds, pointer, lastAction } = gameState;

      this.elements.levelLabel.textContent = activeLevel
        ? `${activeLevel.code}: ${activeLevel.title}`
        : '--';
      this.elements.stateLabel.textContent = status;
      this.elements.timerLabel.textContent = this._formatTime(elapsedSeconds);

      if (activeLevel && this.elements.levelSelect.value !== activeLevel.id) {
        this.elements.levelSelect.value = activeLevel.id;
      }

      const canPause = status === GAME_STATES.PLAYING || status === GAME_STATES.PAUSED;
      this.elements.pauseButton.disabled = !canPause;
      this.elements.pauseButton.textContent = status === GAME_STATES.PAUSED ? 'Resume' : 'Pause';

      const pointerText =
        pointer.isInside && pointer.x !== null ? `${pointer.x}, ${pointer.y}` : '--';
      const actionText = lastAction ? ` | Last Input: ${lastAction}` : '';
      this.elements.telemetryLabel.textContent =
        `Logical: 1280x720 | Pointer: ${pointerText}${actionText}`;

      this._syncOverlay(status, activeLevel);
    }

    _syncOverlay(status, activeLevel) {
      const { overlay, overlayEyebrow, overlayTitle, overlaySubtitle, primaryActionButton } =
        this.elements;

      if (status === GAME_STATES.PLAYING) {
        overlay.classList.add('is-hidden');
        return;
      }

      overlay.classList.remove('is-hidden');

      if (status === GAME_STATES.PAUSED) {
        overlayEyebrow.textContent = 'SIMULATION PAUSED';
        overlayTitle.textContent = activeLevel ? `Sector ${activeLevel.code}` : 'Paused';
        overlaySubtitle.textContent = 'Press Space, P, or click Resume to continue.';
        primaryActionButton.textContent = 'Resume Stage';
      } else {
        overlayEyebrow.textContent = 'SECTOR ARCHITECTURE READY';
        overlayTitle.textContent = 'G1108: Cobalt Astrolabe';
        overlaySubtitle.textContent =
          'Core engine, renderer, input, levels, and UI are initialized. Puzzle mechanics will be added next.';
        primaryActionButton.textContent = 'Enter Stage';
      }
    }

    _formatTime(totalSeconds) {
      const whole = Math.floor(totalSeconds);
      const minutes = String(Math.floor(whole / 60)).padStart(2, '0');
      const seconds = String(whole % 60).padStart(2, '0');
      return `${minutes}:${seconds}`;
    }
  }

  namespace.UiManager = UiManager;
})(window.CobaltAstrolabe);
