'use strict';

(function registerGameApp(namespace) {
  const {
    GAME_CONFIG,
    GAME_STATES,
    INPUT_ACTIONS,
    LEVEL_REGISTRY,
    AstrolabeSystem,
    GameState,
    LevelManager,
    InputController,
    CanvasRenderer,
    UiManager
  } = namespace;

  /**
   * Central game initialization system and runtime coordinator.
   * Connects state, navigation screens, level progression, input, rendering, and DOM UI.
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
      this._dragRingIndex = -1;
      this._dragAnchorBearing = 0;
      this._boundTick = this._tick.bind(this);
      this._boundResize = this._handleResize.bind(this);
    }

    /**
     * Initializes all subsystems, loads the default unlocked level, and opens Main Menu.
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
        onNextSector: () => this.nextSector(),
        onTriangulate: () => this.confirmTriangulation(),
        onTogglePause: () => this.togglePause(),
        onReset: () => this.resetLevel(),
        onUpdateSettings: (partial) => this.updateSettings(partial)
      });

      this.inputController = new InputController(canvas, {
        onAction: (action, _event, source) => this._handleAction(action, source),
        onPointerChange: (eventData) => this._handlePointerChange(eventData)
      });

      const initialLevel = this.levelManager.getCurrentLevel();
      this.state.loadLevel(initialLevel);
      this.state.setStatus(GAME_STATES.MAIN_MENU);

      this._refreshLevelUi();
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
      this._clearDrag();
      this.state.setStatus(GAME_STATES.MAIN_MENU);
      this.uiManager.sync(this.state);
    }

    /**
     * Navigates to the Level Selection screen and refreshes lock/unlock cards.
     */
    openLevelSelect() {
      this._clearDrag();
      this.state.setStatus(GAME_STATES.LEVEL_SELECT);
      this._refreshLevelUi();
      this.uiManager.sync(this.state);
    }

    /**
     * Navigates to the Play Manual screen.
     */
    openPlayManual() {
      this._clearDrag();
      this.state.setStatus(GAME_STATES.PLAY_MANUAL);
      this.uiManager.sync(this.state);
    }

    /**
     * Navigates to the Settings screen.
     */
    openSettings() {
      this._clearDrag();
      this.state.setStatus(GAME_STATES.SETTINGS);
      this.uiManager.sync(this.state);
    }

    /**
     * Enters an unlocked level by ID. Refuses access to locked levels.
     * @param {string} levelId
     * @returns {boolean}
     */
    enterSector(levelId) {
      if (!this.levelManager.isLevelUnlocked(levelId)) {
        return false;
      }

      const level = this.levelManager.selectLevelById(levelId);
      if (!level) {
        return false;
      }

      this._clearDrag();
      this.state.loadLevel(level);
      this.state.setStatus(GAME_STATES.PLAYING);
      this._refreshLevelUi();
      this.uiManager.sync(this.state);
      return true;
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
     * Toggles between PLAYING and PAUSED states without interfering with end states.
     */
    togglePause() {
      this._clearDrag();
      if (this.state.status === GAME_STATES.PLAYING) {
        this.state.setStatus(GAME_STATES.PAUSED);
      } else if (this.state.status === GAME_STATES.PAUSED) {
        this.state.setStatus(GAME_STATES.PLAYING);
      }
      this.uiManager.sync(this.state);
    }

    /**
     * Restarts the current level cleanly from any gameplay, pause, victory, or game-over state.
     */
    resetLevel() {
      this._clearDrag();
      this.state.resetCurrentLevel();
      if (this.state.status !== GAME_STATES.PLAYING) {
        this.state.setStatus(GAME_STATES.PLAYING);
      }
      this.uiManager.sync(this.state);
    }

    /**
     * Switches level from the gameplay HUD selector if unlocked.
     * @param {string} levelId
     */
    selectLevel(levelId) {
      if (!this.levelManager.isLevelUnlocked(levelId)) {
        this._refreshLevelUi();
        this.uiManager.sync(this.state);
        return;
      }
      this.enterSector(levelId);
    }

    /**
     * Advances to the next unlocked level if available, or returns to Level Selection.
     */
    nextSector() {
      const next = this.levelManager.nextLevel();
      if (!next) {
        this.openLevelSelect();
        return;
      }
      this._clearDrag();
      this.state.loadLevel(next);
      this.state.setStatus(GAME_STATES.PLAYING);
      this._refreshLevelUi();
      this.uiManager.sync(this.state);
    }

    /**
     * Validates star-bearing triangulation, updates level unlock progression on victory,
     * and syncs UI.
     */
    confirmTriangulation() {
      if (this.state.status !== GAME_STATES.PLAYING) {
        return;
      }
      this.state.recordInputAction(INPUT_ACTIONS.CONFIRM_ALIGNMENT);
      const result = this.state.confirmTriangulation();

      if (result && result.valid && this.state.activeLevel) {
        this.levelManager.markLevelCompleted(this.state.activeLevel.id);
        this._refreshLevelUi();
      }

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

    _refreshLevelUi() {
      const current = this.levelManager.getCurrentLevel();
      this.uiManager.populateLevels(
        this.levelManager.getLevelsWithStatus(),
        current ? current.id : ''
      );
    }

    _handleAction(action, source = 'keyboard') {
      if (action === INPUT_ACTIONS.BACK) {
        if (
          this.state.status === GAME_STATES.LEVEL_SELECT ||
          this.state.status === GAME_STATES.PLAY_MANUAL ||
          this.state.status === GAME_STATES.SETTINGS
        ) {
          this.openMainMenu();
        } else if (this.state.isEndState()) {
          this.openLevelSelect();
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
          this.confirmTriangulation();
        }
        return;
      }

      if (
        action === INPUT_ACTIONS.RESET_LEVEL &&
        (this.state.status === GAME_STATES.PLAYING || this.state.isEndState())
      ) {
        this.resetLevel();
        return;
      }

      if (this.state.status !== GAME_STATES.PLAYING) {
        return;
      }

      this._handlePlayingAction(action, source);
    }

    _handlePlayingAction(action, source) {
      this.state.recordInputAction(action);

      switch (action) {
        case INPUT_ACTIONS.SELECT_RING_PREV:
          this.state.cycleSelectedRing(-1);
          break;
        case INPUT_ACTIONS.SELECT_RING_NEXT:
          this.state.cycleSelectedRing(1);
          break;
        case INPUT_ACTIONS.ROTATE_CCW:
          this._rotateTargetRing(-1, source);
          break;
        case INPUT_ACTIONS.ROTATE_CW:
          this._rotateTargetRing(1, source);
          break;
        default:
          break;
      }
    }

    _rotateTargetRing(direction, source) {
      let ringIndex = this.state.selectedRingIndex;
      if (source === 'wheel' && this.state.hoveredRingIndex !== -1) {
        ringIndex = this.state.hoveredRingIndex;
        this.state.selectRing(ringIndex);
      }

      this.state.rotateRing(direction, ringIndex);
    }

    _handlePointerChange(eventData) {
      this.state.setPointer(eventData.x, eventData.y, eventData.isInside, eventData.isDown);

      if (this.state.status !== GAME_STATES.PLAYING) {
        this._clearDrag();
        return;
      }

      if (eventData.type === 'leave' || eventData.type === 'up') {
        this._clearDrag();
        if (eventData.type === 'leave') {
          this.state.setHoveredRing(-1);
        }
        return;
      }

      if (eventData.type === 'down' && eventData.button === 0) {
        const hitIndex = AstrolabeSystem.getRingIndexAtPoint(
          eventData.x,
          eventData.y,
          this.state.rings
        );
        if (hitIndex !== -1) {
          this.state.selectRing(hitIndex);
          this._dragRingIndex = hitIndex;
          this._dragAnchorBearing = AstrolabeSystem.getBearingAtPoint(eventData.x, eventData.y);
          this.state.recordInputAction(`SELECT_${this.state.rings[hitIndex].id.toUpperCase()}`);
        }
        return;
      }

      if (eventData.type === 'move') {
        if (this._dragRingIndex !== -1 && this.state.pointer.isDown) {
          const currentBearing = AstrolabeSystem.getBearingAtPoint(eventData.x, eventData.y);
          const ring = this.state.rings[this._dragRingIndex];
          if (!ring) {
            this._clearDrag();
            return;
          }

          let delta = AstrolabeSystem.shortestSignedDelta(this._dragAnchorBearing, currentBearing);
          const step = ring.stepDegrees;

          while (Math.abs(delta) >= step && this.state.status === GAME_STATES.PLAYING) {
            const dir = Math.sign(delta);
            const result = this.state.rotateRing(dir, this._dragRingIndex);
            if (!result.rotated) {
              this._clearDrag();
              break;
            }
            this.state.recordInputAction(
              dir > 0 ? INPUT_ACTIONS.ROTATE_CW : INPUT_ACTIONS.ROTATE_CCW
            );
            this._dragAnchorBearing = AstrolabeSystem.normalizeAngle(
              this._dragAnchorBearing + dir * step
            );
            delta = AstrolabeSystem.shortestSignedDelta(this._dragAnchorBearing, currentBearing);
          }
        } else {
          const hoveredIndex = AstrolabeSystem.getRingIndexAtPoint(
            eventData.x,
            eventData.y,
            this.state.rings
          );
          this.state.setHoveredRing(hoveredIndex);
        }
      }
    }

    _clearDrag() {
      this._dragRingIndex = -1;
      this._dragAnchorBearing = 0;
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
})((typeof window !== 'undefined' ? window : globalThis).CobaltAstrolabe);
