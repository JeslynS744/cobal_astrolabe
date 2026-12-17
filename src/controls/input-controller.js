'use strict';

(function registerInputController(namespace) {
  const { GAME_CONFIG, INPUT_ACTIONS } = namespace;

  /**
   * Normalizes keyboard and pointer inputs into logical game actions and coordinates.
   */
  class InputController {
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {object} handlers
     * @param {(action: string, event: Event) => void} [handlers.onAction]
     * @param {(coords: {x: number|null, y: number|null, isInside: boolean, isDown?: boolean}) => void} [handlers.onPointerChange]
     */
    constructor(canvas, handlers = {}) {
      this.canvas = canvas;
      this.handlers = handlers;
      this._boundKeyDown = this._handleKeyDown.bind(this);
      this._boundPointerMove = this._handlePointerMove.bind(this);
      this._boundPointerDown = this._handlePointerDown.bind(this);
      this._boundPointerUp = this._handlePointerUp.bind(this);
      this._boundPointerLeave = this._handlePointerLeave.bind(this);
      this._boundWheel = this._handleWheel.bind(this);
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

    _handleKeyDown(event) {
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
      if (event.deltaY === 0) {
        return;
      }
      event.preventDefault();
      if (typeof this.handlers.onAction === 'function') {
        const action = event.deltaY > 0 ? INPUT_ACTIONS.ROTATE_CW : INPUT_ACTIONS.ROTATE_CCW;
        this.handlers.onAction(action, event, 'wheel');
      }
    }
  }

  namespace.InputController = InputController;
})(window.CobaltAstrolabe);
