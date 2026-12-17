'use strict';

(function registerUiManager(namespace) {
  const { GAME_STATES } = namespace;

  /**
   * Controls DOM screens (Main Menu, Level Selection, Play Manual, Settings,
   * Pause Overlay) and the active gameplay HUD (Move Budget, Objective,
   * Star-Bearing Reference, Dawn Progress).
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
      this._lastStarReferenceKey = '';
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

        gameplayHud: document.getElementById('ui-gameplay-hud'),
        movesValue: document.getElementById('ui-moves-value'),
        movesBar: document.getElementById('ui-moves-bar'),
        alignmentBadge: document.getElementById('ui-alignment-badge'),
        objectiveText: document.getElementById('ui-objective-text'),
        starChartSvg: document.getElementById('ui-star-chart-svg'),
        starTargets: document.getElementById('ui-star-targets'),
        dawnValue: document.getElementById('ui-dawn-value'),
        dawnBar: document.getElementById('ui-dawn-bar'),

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

        const ringCount = Array.isArray(level.rings) ? level.rings.length : 2;
        const metaSpan = document.createElement('span');
        metaSpan.className = 'sector-card__meta';
        metaSpan.textContent = `${ringCount} Altitude Rings • ${level.moveBudget} Moves`;

        const statusSpan = document.createElement('span');
        statusSpan.className = 'sector-card__status';
        statusSpan.textContent = 'ENTER SECTOR ->';

        card.append(codeSpan, titleSpan, metaSpan, statusSpan);
        card.addEventListener('click', () => {
          this.callbacks.onEnterSector(level.id);
        });
        grid.appendChild(card);
      });
    }

    /**
     * Synchronizes DOM screens, gameplay HUD cards, and settings controls with GameState.
     * @param {import('../core/game-state').GameState} gameState
     */
    sync(gameState) {
      const {
        activeLevel,
        status,
        elapsedSeconds,
        pointer,
        lastAction,
        settings,
        moveBudget,
        movesRemaining,
        dawnProgress,
        rings
      } = gameState;
      const isMenu = gameState.isMenuScreen();

      this.elements.appShell.classList.toggle('is-menu-mode', isMenu);

      this._toggleScreen(this.elements.gameplayHud, !isMenu);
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

      this._syncGameplayHud(
        activeLevel,
        moveBudget,
        movesRemaining,
        dawnProgress,
        rings,
        gameState.selectedRingIndex,
        gameState.alignment
      );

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

    _syncGameplayHud(
      activeLevel,
      moveBudget,
      movesRemaining,
      dawnProgress,
      rings,
      selectedRingIndex,
      alignment
    ) {
      const safeBudget = Math.max(moveBudget || 0, 1);
      const movePercent = Math.max(0, Math.min(100, (movesRemaining / safeBudget) * 100));
      this.elements.movesValue.textContent = `${movesRemaining} / ${moveBudget}`;
      this.elements.movesBar.style.width = `${movePercent}%`;

      const dawnPercent = Math.max(0, Math.min(100, Math.round(dawnProgress * 100)));
      const dawnPhase = dawnPercent < 35 ? 'Pre-Dawn' : dawnPercent < 75 ? 'Twilight' : 'Daybreak';
      this.elements.dawnValue.textContent = `${dawnPercent}% • ${dawnPhase}`;
      this.elements.dawnBar.style.width = `${dawnPercent}%`;

      if (activeLevel && activeLevel.objective) {
        this.elements.objectiveText.textContent = activeLevel.objective;
      }

      if (alignment) {
        this.elements.alignmentBadge.textContent = alignment.allAligned
          ? 'ALL ALIGNED'
          : `${alignment.alignedCount} / ${alignment.totalRings} ALIGNED`;
        this.elements.alignmentBadge.classList.toggle('is-aligned', alignment.allAligned);
      }

      this._syncStarReference(rings, selectedRingIndex);
    }

    _syncStarReference(rings, selectedRingIndex) {
      const list = Array.isArray(rings) ? rings : [];
      const cacheKey =
        list.map((r) => `${r.id}:${r.currentAngle}:${r.targetBearing}:${r.isAligned}`).join('|') +
        `|sel:${selectedRingIndex}`;
      if (cacheKey === this._lastStarReferenceKey) {
        return;
      }
      this._lastStarReferenceKey = cacheKey;

      const svg = this.elements.starChartSvg;
      const targetsEl = this.elements.starTargets;
      svg.innerHTML = '';
      targetsEl.innerHTML = '';

      const svgNs = 'http://www.w3.org/2000/svg';

      // Background reference rings inside SVG
      [56, 42, 26].forEach((radius, idx) => {
        const circle = document.createElementNS(svgNs, 'circle');
        circle.setAttribute('cx', '70');
        circle.setAttribute('cy', '70');
        circle.setAttribute('r', String(radius));
        circle.setAttribute('fill', idx === 0 ? 'rgba(4, 8, 20, 0.7)' : 'none');
        circle.setAttribute(
          'stroke',
          idx === 0 ? 'rgba(148, 163, 184, 0.32)' : 'rgba(96, 165, 250, 0.25)'
        );
        circle.setAttribute('stroke-width', idx === 0 ? '1.4' : '1');
        if (idx === 2) {
          circle.setAttribute('stroke-dasharray', '3 3');
        }
        svg.appendChild(circle);
      });

      // Crosshairs
      const cross = document.createElementNS(svgNs, 'path');
      cross.setAttribute('d', 'M70 10 V130 M10 70 H130');
      cross.setAttribute('stroke', 'rgba(148, 163, 184, 0.18)');
      cross.setAttribute('stroke-width', '1');
      svg.appendChild(cross);

      list.forEach((ring, index) => {
        const rad = ((ring.targetBearing - 90) * Math.PI) / 180;
        const r = index === 0 ? 48 : 30;
        const sx = 70 + Math.cos(rad) * r;
        const sy = 70 + Math.sin(rad) * r;
        const color = index === 0 ? '#f0c97d' : '#38bdf8';

        const ray = document.createElementNS(svgNs, 'line');
        ray.setAttribute('x1', '70');
        ray.setAttribute('y1', '70');
        ray.setAttribute('x2', sx.toFixed(1));
        ray.setAttribute('y2', sy.toFixed(1));
        ray.setAttribute('stroke', color);
        ray.setAttribute('stroke-width', ring.isAligned ? '2' : '1.2');
        if (!ring.isAligned) {
          ray.setAttribute('stroke-dasharray', '3 2');
          ray.setAttribute('opacity', '0.7');
        }
        svg.appendChild(ray);

        if (ring.isAligned) {
          const halo = document.createElementNS(svgNs, 'circle');
          halo.setAttribute('cx', sx.toFixed(1));
          halo.setAttribute('cy', sy.toFixed(1));
          halo.setAttribute('r', '7.5');
          halo.setAttribute('fill', 'none');
          halo.setAttribute('stroke', color);
          halo.setAttribute('stroke-width', '1.4');
          svg.appendChild(halo);
        }

        const star = document.createElementNS(svgNs, 'circle');
        star.setAttribute('cx', sx.toFixed(1));
        star.setAttribute('cy', sy.toFixed(1));
        star.setAttribute('r', ring.isAligned ? '4.8' : '3.8');
        star.setAttribute('fill', color);
        svg.appendChild(star);

        const item = document.createElement('li');
        item.className = 'bearing-list__item';
        if (index === selectedRingIndex) {
          item.classList.add('is-active');
        }
        if (ring.isAligned) {
          item.classList.add('is-aligned');
        }

        const labelWrap = document.createElement('span');
        labelWrap.className = 'bearing-list__label';

        const dot = document.createElement('span');
        dot.className = `bearing-list__dot ${
          index === 0 ? 'bearing-list__dot--outer' : 'bearing-list__dot--inner'
        }`;

        const labelText = document.createElement('span');
        labelText.textContent = ring.label;
        labelWrap.append(dot, labelText);

        const angleText = document.createElement('span');
        angleText.className = 'bearing-list__angle';
        const curStr = String(ring.currentAngle).padStart(3, '0');
        angleText.textContent = ring.isAligned ? `${curStr}° • LOCK` : `${curStr}° • ???`;

        item.append(labelWrap, angleText);
        targetsEl.appendChild(item);
      });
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
