'use strict';

(function registerUiManager(namespace) {
  const { GAME_STATES } = namespace;

  /**
   * Controls DOM screens (Main Menu, Level Selection, Play Manual, Settings,
   * Pause Overlay) and the active gameplay HUD.
   */
  class UiManager {
    /**
     * @param {object} callbacks
     * @param {() => void} callbacks.onOpenLevelSelect
     * @param {() => void} callbacks.onOpenManual
     * @param {() => void} callbacks.onOpenSettings
     * @param {() => void} callbacks.onOpenMainMenu
     * @param {(levelId: string) => void} callbacks.onEnterSector
     * @param {(levelId: string) => void} callbacks.onSelectLevel
     * @param {() => void} callbacks.onTogglePause
     * @param {() => void} callbacks.onReset
     * @param {(partial: object) => void} callbacks.onUpdateSettings
     */
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.elements = {
        appShell: document.getElementById('app-shell'),
        levelLabel: document.getElementById('ui-level-label'),
        stateLabel: document.getElementById('ui-state-label'),
        timerLabel: document.getElementById('ui-timer-label'),
        levelSelect: document.getElementById('ui-level-select'),
        pauseButton: document.getElementById('ui-pause-btn'),
        resetButton: document.getElementById('ui-reset-btn'),
        hudMenuButton: document.getElementById('ui-hud-menu-btn'),
        telemetryLabel: document.getElementById('ui-telemetry-label'),

        mainMenuScreen: document.getElementById('ui-main-menu'),
        levelSelectScreen: document.getElementById('ui-level-select-screen'),
        manualScreen: document.getElementById('ui-manual-screen'),
        settingsScreen: document.getElementById('ui-settings-screen'),
        pauseOverlay: document.getElementById('ui-pause-overlay'),
        pauseTitle: document.getElementById('ui-pause-title'),

        playBtn: document.getElementById('ui-menu-play-btn'),
        manualBtn: document.getElementById('ui-menu-manual-btn'),
        settingsBtn: document.getElementById('ui-menu-settings-btn'),
        levelsBackBtn: document.getElementById('ui-levels-back-btn'),
        manualBackBtn: document.getElementById('ui-manual-back-btn'),
        settingsBackBtn: document.getElementById('ui-settings-back-btn'),
        resumeBtn: document.getElementById('ui-resume-btn'),
        pauseLevelsBtn: document.getElementById('ui-pause-levels-btn'),
        pauseMenuBtn: document.getElementById('ui-pause-menu-btn'),

        sectorGrid: document.getElementById('ui-sector-grid'),
        settingParticles: document.getElementById('ui-setting-particles'),
        settingMotion: document.getElementById('ui-setting-motion'),
        settingTelemetry: document.getElementById('ui-setting-telemetry'),
        settingVolume: document.getElementById('ui-setting-volume'),
        settingVolumeValue: document.getElementById('ui-setting-volume-value')
      };

      this._bindEvents();
    }

    _bindEvents() {
      this.elements.playBtn.addEventListener('click', () => this.callbacks.onOpenLevelSelect());
      this.elements.manualBtn.addEventListener('click', () => this.callbacks.onOpenManual());
      this.elements.settingsBtn.addEventListener('click', () => this.callbacks.onOpenSettings());

      this.elements.levelsBackBtn.addEventListener('click', () => this.callbacks.onOpenMainMenu());
      this.elements.manualBackBtn.addEventListener('click', () => this.callbacks.onOpenMainMenu());
      this.elements.settingsBackBtn.addEventListener('click', () => this.callbacks.onOpenMainMenu());

      this.elements.pauseButton.addEventListener('click', () => this.callbacks.onTogglePause());
      this.elements.resetButton.addEventListener('click', () => this.callbacks.onReset());
      this.elements.hudMenuButton.addEventListener('click', () => this.callbacks.onOpenMainMenu());

      this.elements.resumeBtn.addEventListener('click', () => this.callbacks.onTogglePause());
      this.elements.pauseLevelsBtn.addEventListener('click', () => this.callbacks.onOpenLevelSelect());
      this.elements.pauseMenuBtn.addEventListener('click', () => this.callbacks.onOpenMainMenu());

      this.elements.levelSelect.addEventListener('change', (event) => {
        this.callbacks.onSelectLevel(event.target.value);
      });

      this.elements.settingParticles.addEventListener('change', (event) => {
        this.callbacks.onUpdateSettings({ particlesEnabled: event.target.checked });
      });

      this.elements.settingMotion.addEventListener('change', (event) => {
        this.callbacks.onUpdateSettings({ ambientMotion: event.target.checked });
      });

      this.elements.settingTelemetry.addEventListener('change', (event) => {
        this.callbacks.onUpdateSettings({ showTelemetry: event.target.checked });
      });

      this.elements.settingVolume.addEventListener('input', (event) => {
        const volume = Number(event.target.value);
        this.elements.settingVolumeValue.textContent = `${volume}%`;
        this.callbacks.onUpdateSettings({ masterVolume: volume });
      });
    }

    /**
     * Populates both the HUD sector dropdown and the Level Selection card grid.
     * @param {readonly object[]} levels
     * @param {string} activeLevelId
     */
    populateLevels(levels, activeLevelId) {
      const select = this.elements.levelSelect;
      const grid = this.elements.sectorGrid;
      select.innerHTML = '';
      grid.innerHTML = '';

      levels.forEach((level) => {
        const option = document.createElement('option');
        option.value = level.id;
        option.textContent = `${level.code} — ${level.title}`;
        option.selected = level.id === activeLevelId;
        select.appendChild(option);

        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'sector-card';
        card.dataset.levelId = level.id;

        const codeSpan = document.createElement('span');
        codeSpan.className = 'sector-card__code';
        codeSpan.textContent = `SECTOR ${level.code}`;

        const titleSpan = document.createElement('span');
        titleSpan.className = 'sector-card__title';
        titleSpan.textContent = level.title;

        const metaSpan = document.createElement('span');
        metaSpan.className = 'sector-card__meta';
        metaSpan.textContent = `Grid Slot: ${level.gridColumns}x${level.gridRows}`;

        const statusSpan = document.createElement('span');
        statusSpan.className = 'sector-card__status';
        statusSpan.textContent = 'OPEN STAGE SCAFFOLD ->';

        card.append(codeSpan, titleSpan, metaSpan, statusSpan);
        card.addEventListener('click', () => {
          this.callbacks.onEnterSector(level.id);
        });
        grid.appendChild(card);
      });
    }

    /**
     * Synchronizes DOM screens, HUD metrics, and settings controls with GameState.
     * @param {import('../core/game-state').GameState} gameState
     */
    sync(gameState) {
      const { activeLevel, status, elapsedSeconds, pointer, lastAction, settings } = gameState;
      const isMenu = gameState.isMenuScreen();

      this.elements.appShell.classList.toggle('is-menu-mode', isMenu);

      this._toggleScreen(this.elements.mainMenuScreen, status === GAME_STATES.MAIN_MENU);
      this._toggleScreen(this.elements.levelSelectScreen, status === GAME_STATES.LEVEL_SELECT);
      this._toggleScreen(this.elements.manualScreen, status === GAME_STATES.PLAY_MANUAL);
      this._toggleScreen(this.elements.settingsScreen, status === GAME_STATES.SETTINGS);
      this._toggleScreen(this.elements.pauseOverlay, status === GAME_STATES.PAUSED);

      this.elements.levelLabel.textContent = activeLevel
        ? `${activeLevel.code}: ${activeLevel.title}`
        : '--';
      this.elements.stateLabel.textContent = status;
      this.elements.timerLabel.textContent = this._formatTime(elapsedSeconds);
      this.elements.pauseTitle.textContent = activeLevel
        ? `Sector ${activeLevel.code}: ${activeLevel.title}`
        : 'Sector Paused';

      if (activeLevel && this.elements.levelSelect.value !== activeLevel.id) {
        this.elements.levelSelect.value = activeLevel.id;
      }

      const canPause = status === GAME_STATES.PLAYING || status === GAME_STATES.PAUSED;
      this.elements.pauseButton.disabled = !canPause;
      this.elements.pauseButton.textContent = status === GAME_STATES.PAUSED ? 'Resume' : 'Pause';

      this.elements.settingParticles.checked = settings.particlesEnabled;
      this.elements.settingMotion.checked = settings.ambientMotion;
      this.elements.settingTelemetry.checked = settings.showTelemetry;
      this.elements.settingVolume.value = String(settings.masterVolume);
      this.elements.settingVolumeValue.textContent = `${settings.masterVolume}%`;

      this.elements.telemetryLabel.style.visibility = settings.showTelemetry ? 'visible' : 'hidden';
      const pointerText =
        pointer.isInside && pointer.x !== null ? `${pointer.x}, ${pointer.y}` : '--';
      const actionText = lastAction ? ` | Last Input: ${lastAction}` : '';
      this.elements.telemetryLabel.textContent =
        `Logical: 1280x720 | Pointer: ${pointerText}${actionText}`;
    }

    _toggleScreen(element, isVisible) {
      element.classList.toggle('is-hidden', !isVisible);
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
