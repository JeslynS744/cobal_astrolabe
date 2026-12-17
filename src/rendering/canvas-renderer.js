'use strict';

(function registerCanvasRenderer(namespace) {
  const { GAME_CONFIG } = namespace;

  /**
   * Handles high-DPI HTML5 Canvas sizing and visual rendering of the game stage.
   * Currently renders the astrolabe calibration scaffold while puzzle mechanics are pending.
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

      this._drawBackground(ctx);
      this._drawAstrolabeScaffold(ctx, gameState);
      this._drawStageHeader(ctx, gameState);
      this._drawPointerReticle(ctx, gameState);

      ctx.restore();
    }

    _drawBackground(ctx) {
      const { THEME } = GAME_CONFIG;
      const gradient = ctx.createRadialGradient(
        this.logicalWidth * 0.5,
        this.logicalHeight * 0.5,
        40,
        this.logicalWidth * 0.5,
        this.logicalHeight * 0.5,
        this.logicalWidth * 0.65
      );
      gradient.addColorStop(0, THEME.BACKGROUND_SECONDARY);
      gradient.addColorStop(1, THEME.BACKGROUND_PRIMARY);

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);

      // Subtle architectural coordinate grid
      ctx.strokeStyle = THEME.GRID_LINE;
      ctx.lineWidth = 1;
      const step = 40;

      ctx.beginPath();
      for (let x = step; x < this.logicalWidth; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, this.logicalHeight);
      }
      for (let y = step; y < this.logicalHeight; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(this.logicalWidth, y);
      }
      ctx.stroke();
    }

    _drawAstrolabeScaffold(ctx, gameState) {
      const { THEME } = GAME_CONFIG;
      const cx = this.logicalWidth / 2;
      const cy = this.logicalHeight / 2 + 12;
      const angle = gameState.elapsedSeconds * 0.2;

      ctx.save();
      ctx.translate(cx, cy);

      // Outer astrolabe rings (decorative stage scaffold, no puzzle logic)
      const radii = [210, 165, 115];
      radii.forEach((radius, index) => {
        ctx.save();
        ctx.rotate(index % 2 === 0 ? angle : -angle * 0.7);
        ctx.strokeStyle = index === 1 ? THEME.ACCENT_BRASS : THEME.ACCENT_COBALT_SOFT;
        ctx.lineWidth = index === 0 ? 2 : 1.5;
        ctx.setLineDash(index === 2 ? [8, 8] : []);
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      // Cardinal axis hairlines
      ctx.strokeStyle = 'rgba(212, 166, 86, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-240, 0);
      ctx.lineTo(240, 0);
      ctx.moveTo(0, -240);
      ctx.lineTo(0, 240);
      ctx.stroke();

      // Center stage readout
      ctx.fillStyle = THEME.TEXT_PRIMARY;
      ctx.font = '600 20px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('STAGE SCAFFOLD READY', 0, -6);

      ctx.fillStyle = THEME.TEXT_MUTED;
      ctx.font = '14px "Cascadia Code", "Consolas", monospace';
      const level = gameState.activeLevel;
      const gridText = level
        ? `Target Grid Slot: ${level.gridColumns}x${level.gridRows}`
        : 'No Sector Loaded';
      ctx.fillText(gridText, 0, 20);

      ctx.restore();
    }

    _drawStageHeader(ctx, gameState) {
      const { THEME } = GAME_CONFIG;
      const level = gameState.activeLevel;
      if (!level) {
        return;
      }

      ctx.save();
      ctx.fillStyle = THEME.ACCENT_BRASS;
      ctx.font = '600 13px "Cascadia Code", "Consolas", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`SECTOR ${level.code} // ${level.title.toUpperCase()}`, 32, 40);

      ctx.fillStyle = THEME.TEXT_MUTED;
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.fillText(level.subtitle, 32, 62);
      ctx.restore();
    }

    _drawPointerReticle(ctx, gameState) {
      const { pointer } = gameState;
      if (!pointer.isInside || pointer.x === null || pointer.y === null) {
        return;
      }

      const { THEME } = GAME_CONFIG;
      ctx.save();
      ctx.strokeStyle = pointer.isDown ? THEME.ACCENT_BRASS : THEME.ACCENT_COBALT;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, pointer.isDown ? 12 : 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  namespace.CanvasRenderer = CanvasRenderer;
})(window.CobaltAstrolabe);
