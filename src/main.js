'use strict';

(function bootstrapGame(namespace) {
  document.addEventListener('DOMContentLoaded', () => {
    const app = new namespace.GameApp();
    app.init();
    namespace.app = app;
  });
})(window.CobaltAstrolabe);
