'use strict';

(function registerGameApp(namespace) {
  const {
    GAME_CONFIG,
    GAME_STATES,
    INPUT_ACTIONS,
    LEVEL_REGISTRY,
    GameState,
    LevelManager,
    InputController,
    CanvasRenderer,
    UiManager
  } = namespace;

  /**
   * Central game initialization system and runtime coordinator.
   * Connects state, navigation screens, levels, input, canvas rendering, and DOM UI.
   */
  class GameApp {
    constructor() {
      this.state = new GameState();
      this.levelManager = new LevelManager(LEVEL_REGISTRY);
      this.renderer = null;
      this.inputController = null;
      this.uiManager = null;

      this._rafId = null;
      this._lastTimestamp = 0;
      this._resizeObserver = null;
      this._boundTick = this._tick.bind(this);
      this._boundResize = this._handleResize.bind(this);
    }

    /**
     * Initializes all subsystems, loads the default sector metadata, and opens Main Menu.
     */
    init() {
      const canvas = document.getElementById('game-canvas');
      const frame = document.getElementById('canvas-frame');

      if (!canvas || !frame) {
        throw new Error('Required canvas DOM elements (#game-canvas, #canvas-frame) not found.');
      }

      this.renderer = new CanvasRenderer(canvas, frame);

      this.uiManager = new UiManager({
        onOpenLevelSelect: () => this.openLevelSelect(),
        onOpenManual: () => this.openPlayManual(),
        onOpenSettings: () => this.openSettings(),
        onOpenMainMenu: () => this.openMainMenu(),
        onEnterSector: (levelId) => this.enterSector(levelId),
        onSelectLevel: (levelId) => this.selectLevel(levelId),
        onTogglePause: () => this.togglePause(),
        onReset: () => this.resetLevel(),
        onUpdateSettings: (partial) => this.updateSettings(partial)
      });

      this.inputController = new InputController(canvas, {
        onAction: (action) => this._handleAction(action),
        onPointerChange: (coords) => {
          this.state.setPointer(coords.x, coords.y, coords.isInside, coords.isDown);
        }
      });

      const initialLevel = this.levelManager.getCurrentLevel();
      this.state.loadLevel(initialLevel);
      this.state.setStatus(GAME_STATES.MAIN_MENU);

      this.uiManager.populateLevels(
        this.levelManager.getAllLevels(),
        initialLevel ? initialLevel.id : ''
      );
      this.uiManager.sync(this.state);

      this.inputController.attach();
      this._setupResponsiveResize(frame);
      this._handleResize();

      this._startLoop();
    }

    /**
     * Navigates to the Main Menu screen.
     */
    openMainMenu() {
      this.state.setStatus(GAME_STATES.MAIN_MENU);
      this.uiManager.sync(this.state);
    }

    /**
     * Navigates to the Level Selection screen.
     */
    openLevelSelect() {
      this.state.setStatus(GAME_STATES.LEVEL_SELECT);
      this.uiManager.sync(this.state);
    }

    /**
     * Navigates to the Play Manual screen.
     */
    openPlayManual() {
      this.state.setStatus(GAME_STATES.PLAY_MANUAL);
      this.uiManager.sync(this.state);
    }

    /**
     * Navigates to the Settings screen.
     */
    openSettings() {
      this.state.setStatus(GAME_STATES.SETTINGS);
      this.uiManager.sync(this.state);
    }

    /**
     * Loads a sector by ID and transitions to the active stage scaffold.
     * @param {string} levelId
     */
    enterSector(levelId) {
      const level = this.levelManager.selectLevelById(levelId);
      if (!level) {
        return;
      }
      this.state.loadLevel(level);
      this.state.setStatus(GAME_STATES.PLAYING);
      this.uiManager.sync(this.state);
    }

    /**
     * Updates user preferences in state and syncs UI.
     * @param {object} partialSettings
     */
    updateSettings(partialSettings) {
      this.state.updateSettings(partialSettings);
      this.uiManager.sync(this.state);
    }

    /**
     * Toggles between PLAYING and PAUSED states.
     */
    togglePause() {
      if (this.state.status === GAME_STATES.PLAYING) {
        this.state.setStatus(GAME_STATES.PAUSED);
      } else if (this.state.status === GAME_STATES.PAUSED) {
        this.state.setStatus(GAME_STATES.PLAYING);
      }
      this.uiManager.sync(this.state);
    }

    /**
     * Resets the current level state without changing the selected sector.
     */
    resetLevel() {
      this.state.resetCurrentLevel();
      this.uiManager.sync(this.state);
    }

    /**
     * Switches sector from the gameplay HUD selector.
     * @param {string} levelId
     */
    selectLevel(levelId) {
      const level = this.levelManager.selectLevelById(levelId);
      if (!level) {
        return;
      }
      this.state.loadLevel(level);
      this.uiManager.sync(this.state);
    }

    /**
     * Cleanly tears down listeners and animation loop.
     */
    destroy() {
      if (this._rafId !== null) {
        cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
      if (this.inputController) {
        this.inputController.destroy();
      }
      if (this._resizeObserver) {
        this._resizeObserver.disconnect();
      }
      window.removeEventListener('resize', this._boundResize);
    }

    _handleAction(action) {
      if (action === INPUT_ACTIONS.BACK) {
        if (
          this.state.status === GAME_STATES.LEVEL_SELECT ||
          this.state.status === GAME_STATES.PLAY_MANUAL ||
          this.state.status === GAME_STATES.SETTINGS
        ) {
          this.openMainMenu();
        } else if (
          this.state.status === GAME_STATES.PLAYING ||
          this.state.status === GAME_STATES.PAUSED
        ) {
          this.togglePause();
        }
        return;
      }

      if (action === INPUT_ACTIONS.TOGGLE_PAUSE) {
        if (this.state.status === GAME_STATES.PLAYING || this.state.status === GAME_STATES.PAUSED) {
          this.togglePause();
        }
        return;
      }

      if (action === INPUT_ACTIONS.CONFIRM_ALIGNMENT) {
        if (this.state.status === GAME_STATES.MAIN_MENU) {
          this.openLevelSelect();
        } else if (this.state.status === GAME_STATES.PAUSED) {
          this.togglePause();
        } else if (this.state.status === GAME_STATES.PLAYING) {
          this.state.recordInputAction(action);
        }
        return;
      }

      if (action === INPUT_ACTIONS.RESET_LEVEL && this.state.status === GAME_STATES.PLAYING) {
        this.resetLevel();
        return;
      }

      if (this.state.status === GAME_STATES.PLAYING) {
        this.state.recordInputAction(action);
      }
    }

    _setupResponsiveResize(frame) {
      window.addEventListener('resize', this._boundResize);
      if (typeof ResizeObserver !== 'undefined') {
        this._resizeObserver = new ResizeObserver(this._boundResize);
        this._resizeObserver.observe(frame);
      }
    }

    _handleResize() {
      if (this.renderer) {
        this.renderer.resize();
      }
    }

    _startLoop() {
      this._lastTimestamp = performance.now();
      this._rafId = requestAnimationFrame(this._boundTick);
    }

    _tick(timestamp) {
      const rawDelta = (timestamp - this._lastTimestamp) / 1000;
      this._lastTimestamp = timestamp;

      const deltaSeconds = Math.min(Math.max(rawDelta, 0), GAME_CONFIG.MAX_DELTA_SECONDS);

      this.state.update(deltaSeconds);
      this.renderer.render(this.state);

      if (!this.state.isMenuScreen()) {
        this.uiManager.sync(this.state);
      }

      this._rafId = requestAnimationFrame(this._boundTick);
    }
  }

  namespace.GameApp = GameApp;
})(window.CobaltAstrolabe);
