'use strict';

(function registerCanvasRenderer(namespace) {
  const { GAME_CONFIG, MenuBackdrop, StageRenderer } = namespace;

  /**
   * Handles high-DPI HTML5 Canvas sizing and delegates visual rendering
   * between MenuBackdrop (landing/menus) and StageRenderer (active gameplay).
   */
  class CanvasRenderer {
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {HTMLElement} container
     */
    constructor(canvas, container) {
      this.canvas = canvas;
      this.container = container;
      this.ctx = canvas.getContext('2d');
      this.logicalWidth = GAME_CONFIG.LOGICAL_WIDTH;
      this.logicalHeight = GAME_CONFIG.LOGICAL_HEIGHT;
      this.pixelRatio = 1;
      this.menuBackdrop = new MenuBackdrop();
      this.stageRenderer = new StageRenderer();
    }

    /**
     * Resizes the backing store to match the responsive CSS frame and devicePixelRatio.
     */
    resize() {
      const rect = this.container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetWidth = Math.max(1, Math.round(rect.width * dpr));
      const targetHeight = Math.max(1, Math.round(rect.height * dpr));

      if (this.canvas.width !== targetWidth || this.canvas.height !== targetHeight) {
        this.canvas.width = targetWidth;
        this.canvas.height = targetHeight;
      }
      this.pixelRatio = dpr;
    }

    /**
     * Renders a single frame from the current GameState.
     * @param {import('../core/game-state').GameState} gameState
     */
    render(gameState) {
      const ctx = this.ctx;
      if (!ctx) {
        return;
      }

      const scaleX = this.canvas.width / this.logicalWidth;
      const scaleY = this.canvas.height / this.logicalHeight;

      ctx.save();
      ctx.scale(scaleX, scaleY);

      if (gameState.isMenuScreen()) {
        this.menuBackdrop.render(ctx, gameState);
      } else {
        this.stageRenderer.render(ctx, gameState);
      }

      ctx.restore();
    }
  }

  namespace.CanvasRenderer = CanvasRenderer;
})(window.CobaltAstrolabe);
