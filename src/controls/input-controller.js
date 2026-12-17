'use strict';

(function registerInputController(namespace) {
  const { GAME_CONFIG, INPUT_ACTIONS } = namespace;

  /**
   * Normalizes keyboard and pointer inputs into logical game actions and coordinates,
   * while preventing accidental key-repeat, rapid bounce, and wheel-burst inputs.
   */
  class InputController {
    /**
     * @param {HTMLCanvasElement|object} canvas
     * @param {object} handlers
     * @param {(action: string, event: Event, source: string) => void} [handlers.onAction]
     * @param {(coords: object) => void} [handlers.onPointerChange]
     * @param {() => number} [handlers.nowProvider]
     */
    constructor(canvas, handlers = {}) {
      this.canvas = canvas;
      this.handlers = handlers;
      this._now =
        typeof handlers.nowProvider === 'function' ? handlers.nowProvider : () => Date.now();
      this._lastActionTimes = new Map();
      this._wheelAccumulator = 0;
      this._lastWheelTime = -Infinity;

      this._boundKeyDown = this._handleKeyDown.bind(this);
      this._boundPointerMove = this._handlePointerMove.bind(this);
      this._boundPointerDown = this._handlePointerDown.bind(this);
      this._boundPointerUp = this._handlePointerUp.bind(this);
      this._boundPointerLeave = this._handlePointerLeave.bind(this);
      this._boundWheel = this._handleWheel.bind(this);
      this._boundContextMenu = (event) => event.preventDefault();
    }

    /**
     * Attaches DOM event listeners.
     */
    attach() {
      window.addEventListener('keydown', this._boundKeyDown);
      this.canvas.addEventListener('pointermove', this._boundPointerMove);
      this.canvas.addEventListener('pointerdown', this._boundPointerDown);
      window.addEventListener('pointerup', this._boundPointerUp);
      this.canvas.addEventListener('pointerleave', this._boundPointerLeave);
      this.canvas.addEventListener('wheel', this._boundWheel, { passive: false });
      this.canvas.addEventListener('contextmenu', this._boundContextMenu);
    }

    /**
     * Detaches DOM event listeners for clean teardown.
     */
    destroy() {
      window.removeEventListener('keydown', this._boundKeyDown);
      this.canvas.removeEventListener('pointermove', this._boundPointerMove);
      this.canvas.removeEventListener('pointerdown', this._boundPointerDown);
      window.removeEventListener('pointerup', this._boundPointerUp);
      this.canvas.removeEventListener('pointerleave', this._boundPointerLeave);
      this.canvas.removeEventListener('wheel', this._boundWheel);
      this.canvas.removeEventListener('contextmenu', this._boundContextMenu);
    }

    /**
     * Maps client pointer coordinates into logical canvas coordinates (1280x720).
     * @param {PointerEvent} event
     * @returns {{x: number, y: number}}
     */
    _toLogicalCoordinates(event) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        return { x: 0, y: 0 };
      }
      const scaleX = GAME_CONFIG.LOGICAL_WIDTH / rect.width;
      const scaleY = GAME_CONFIG.LOGICAL_HEIGHT / rect.height;
      return {
        x: Math.round((event.clientX - rect.left) * scaleX),
        y: Math.round((event.clientY - rect.top) * scaleY)
      };
    }

    _isWithinCooldown(action) {
      const timing = GAME_CONFIG.INPUT_TIMING || {};
      const cooldown =
        action === INPUT_ACTIONS.CONFIRM_ALIGNMENT
          ? timing.CONFIRM_COOLDOWN_MS || 220
          : timing.KEY_COOLDOWN_MS || 85;
      const now = this._now();
      const last = this._lastActionTimes.get(action);

      if (last !== undefined && now - last < cooldown) {
        return true;
      }

      this._lastActionTimes.set(action, now);
      return false;
    }

    _handleKeyDown(event) {
      if (event.repeat) {
        if (event.code === 'Space' || (event.code && event.code.startsWith('Arrow'))) {
          event.preventDefault();
        }
        return;
      }

      const targetTag = event.target && event.target.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT') {
        return;
      }

      if (targetTag === 'BUTTON' && (event.code === 'Enter' || event.code === 'Space')) {
        return;
      }

      const action = GAME_CONFIG.KEY_BINDINGS[event.code];
      if (!action) {
        return;
      }

      if (event.code === 'Space' || event.code.startsWith('Arrow')) {
        event.preventDefault();
      }

      if (this._isWithinCooldown(action)) {
        return;
      }

      if (typeof this.handlers.onAction === 'function') {
        this.handlers.onAction(action, event, 'keyboard');
      }
    }

    _handlePointerMove(event) {
      if (typeof this.handlers.onPointerChange !== 'function') {
        return;
      }
      const { x, y } = this._toLogicalCoordinates(event);
      this.handlers.onPointerChange({ type: 'move', x, y, isInside: true });
    }

    _handlePointerDown(event) {
      if (typeof this.handlers.onPointerChange !== 'function') {
        return;
      }
      const { x, y } = this._toLogicalCoordinates(event);
      this.handlers.onPointerChange({
        type: 'down',
        x,
        y,
        isInside: true,
        isDown: true,
        button: event.button
      });
    }

    _handlePointerUp(event) {
      if (typeof this.handlers.onPointerChange !== 'function') {
        return;
      }
      const rect = this.canvas.getBoundingClientRect();
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      const { x, y } = this._toLogicalCoordinates(event);
      this.handlers.onPointerChange({
        type: 'up',
        x: inside ? x : null,
        y: inside ? y : null,
        isInside: inside,
        isDown: false,
        button: event.button
      });
    }

    _handlePointerLeave() {
      if (typeof this.handlers.onPointerChange !== 'function') {
        return;
      }
      this.handlers.onPointerChange({ type: 'leave', x: null, y: null, isInside: false });
    }

    _handleWheel(event) {
      if (!event || event.deltaY === 0) {
        return;
      }
      if (typeof event.preventDefault === 'function') {
        event.preventDefault();
      }

      const timing = GAME_CONFIG.INPUT_TIMING || {};
      const threshold = timing.WHEEL_STEP_THRESHOLD || 40;
      const cooldown = timing.WHEEL_COOLDOWN_MS || 120;
      const now = this._now();

      if (now - this._lastWheelTime < cooldown) {
        return;
      }

      // Reset accumulator if scroll direction reversed
      if (
        this._wheelAccumulator !== 0 &&
        Math.sign(this._wheelAccumulator) !== Math.sign(event.deltaY)
      ) {
        this._wheelAccumulator = 0;
      }

      this._wheelAccumulator += event.deltaY;
      if (Math.abs(this._wheelAccumulator) < threshold) {
        return;
      }

      const action =
        this._wheelAccumulator > 0 ? INPUT_ACTIONS.ROTATE_CW : INPUT_ACTIONS.ROTATE_CCW;
      this._wheelAccumulator = 0;
      this._lastWheelTime = now;

      if (typeof this.handlers.onAction === 'function') {
        this.handlers.onAction(action, event, 'wheel');
      }
    }
  }

  namespace.InputController = InputController;
})((typeof window !== 'undefined' ? window : globalThis).CobaltAstrolabe);
