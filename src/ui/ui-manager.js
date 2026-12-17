'use strict';

(function registerUiManager(namespace) {
  const { GAME_STATES } = namespace;

  /**
   * Controls DOM screens (Main Menu, Level Selection, Play Manual, Settings,
   * Pause Overlay, Victory Overlay, Game Over Overlay), level transition veil,
   * completion summaries, and the gameplay HUD.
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
     * @param {() => void} callbacks.onNextSector
     * @param {() => void} callbacks.onTriangulate
     * @param {() => void} callbacks.onTogglePause
     * @param {() => void} callbacks.onReset
     * @param {(partial: object) => void} callbacks.onUpdateSettings
     * @param {() => void} callbacks.onResetProgress
     */
    constructor(callbacks) {
      this.callbacks = callbacks;
      this._lastStarReferenceKey = '';
      this._hasNextUnlockedLevel = false;
      this._activeLevelSummary = null;
      this._transitionTimeoutId = null;

      this.elements = {
        appShell: document.getElementById('app-shell'),
        levelLabel: document.getElementById('ui-level-label'),
        stateLabel: document.getElementById('ui-state-label'),
        timerLabel: document.getElementById('ui-timer-label'),
        levelSelect: document.getElementById('ui-level-select'),
        muteButton: document.getElementById('ui-mute-btn'),
        pauseButton: document.getElementById('ui-pause-btn'),
        resetButton: document.getElementById('ui-reset-btn'),
        hudMenuButton: document.getElementById('ui-hud-menu-btn'),
        telemetryLabel: document.getElementById('ui-telemetry-label'),

        gameplayHud: document.getElementById('ui-gameplay-hud'),
        moveBudgetCard: document.getElementById('ui-move-budget-card'),
        movesValue: document.getElementById('ui-moves-value'),
        movesBar: document.getElementById('ui-moves-bar'),
        movesNote: document.getElementById('ui-moves-note'),
        alignmentBadge: document.getElementById('ui-alignment-badge'),
        objectiveText: document.getElementById('ui-objective-text'),
        selectedRingLabel: document.getElementById('ui-selected-ring-label'),
        shaftStatus: document.getElementById('ui-shaft-status'),
        starReferenceCard: document.getElementById('ui-star-reference-card'),
        starCountBadge: document.getElementById('ui-star-count-badge'),
        starChartSvg: document.getElementById('ui-star-chart-svg'),
        starTargets: document.getElementById('ui-star-targets'),
        triangulationStatus: document.getElementById('ui-triangulation-status'),
        triangulateBtn: document.getElementById('ui-triangulate-btn'),
        dawnCard: document.getElementById('ui-dawn-card'),
        dawnValue: document.getElementById('ui-dawn-value'),
        dawnBar: document.getElementById('ui-dawn-bar'),

        mainMenuScreen: document.getElementById('ui-main-menu'),
        levelSelectScreen: document.getElementById('ui-level-select-screen'),
        levelSelectNotice: document.getElementById('ui-level-select-notice'),
        manualScreen: document.getElementById('ui-manual-screen'),
        settingsScreen: document.getElementById('ui-settings-screen'),
        pauseOverlay: document.getElementById('ui-pause-overlay'),
        pauseTitle: document.getElementById('ui-pause-title'),

        victoryOverlay: document.getElementById('ui-victory-overlay'),
        victorySummary: document.getElementById('ui-victory-summary'),
        victoryRecord: document.getElementById('ui-victory-record'),
        victoryNextBtn: document.getElementById('ui-victory-next-btn'),
        victoryResetBtn: document.getElementById('ui-victory-reset-btn'),
        victoryLevelsBtn: document.getElementById('ui-victory-levels-btn'),

        gameOverOverlay: document.getElementById('ui-gameover-overlay'),
        gameOverTitle: document.getElementById('ui-gameover-title'),
        gameOverSummary: document.getElementById('ui-gameover-summary'),
        gameOverResetBtn: document.getElementById('ui-gameover-reset-btn'),
        gameOverLevelsBtn: document.getElementById('ui-gameover-levels-btn'),

        stageTransition: document.getElementById('ui-stage-transition'),
        transitionEyebrow: document.getElementById('ui-transition-eyebrow'),
        transitionTitle: document.getElementById('ui-transition-title'),

        playBtn: document.getElementById('ui-menu-play-btn'),
        manualBtn: document.getElementById('ui-menu-manual-btn'),
        settingsBtn: document.getElementById('ui-menu-settings-btn'),
        levelsBackBtn: document.getElementById('ui-levels-back-btn'),
        manualBackBtn: document.getElementById('ui-manual-back-btn'),
        settingsBackBtn: document.getElementById('ui-settings-back-btn'),
        resumeBtn: document.getElementById('ui-resume-btn'),
        pauseResetBtn: document.getElementById('ui-pause-reset-btn'),
        pauseLevelsBtn: document.getElementById('ui-pause-levels-btn'),
        pauseMenuBtn: document.getElementById('ui-pause-menu-btn'),

        sectorGrid: document.getElementById('ui-sector-grid'),
        settingAudio: document.getElementById('ui-setting-audio'),
        settingMusicVolume: document.getElementById('ui-setting-music-volume'),
        settingMusicVolumeValue: document.getElementById('ui-setting-music-volume-value'),
        settingSfxVolume: document.getElementById('ui-setting-sfx-volume'),
        settingSfxVolumeValue: document.getElementById('ui-setting-sfx-volume-value'),
        settingParticles: document.getElementById('ui-setting-particles'),
        settingMotion: document.getElementById('ui-setting-motion'),
        settingTelemetry: document.getElementById('ui-setting-telemetry'),
        progressStatus: document.getElementById('ui-progress-status'),
        resetProgressBtn: document.getElementById('ui-reset-progress-btn')
      };

      this._bindEvents();
    }

    _bindEvents() {
      const emitUiClick = () => {
        if (typeof this.callbacks.onUiClick === 'function') {
          this.callbacks.onUiClick();
        }
      };

      this.elements.playBtn.addEventListener('click', () => {
        emitUiClick();
        this.callbacks.onOpenLevelSelect();
      });
      this.elements.manualBtn.addEventListener('click', () => {
        emitUiClick();
        this.callbacks.onOpenManual();
      });

      this.elements.settingsBtn.addEventListener('click', () => {
        emitUiClick();
        this.callbacks.onOpenSettings();
      });

      this.elements.levelsBackBtn.addEventListener('click', () => {
        emitUiClick();
        this.callbacks.onOpenMainMenu();
      });
      this.elements.manualBackBtn.addEventListener('click', () => {
        emitUiClick();
        this.callbacks.onOpenMainMenu();
      });
      this.elements.settingsBackBtn.addEventListener('click', () => {
        emitUiClick();
        this.callbacks.onOpenMainMenu();
      });

      this.elements.muteButton.addEventListener('click', () => {
        this.elements.muteButton.blur();
        if (typeof this.callbacks.onToggleMute === 'function') {
          this.callbacks.onToggleMute();
        }
      });
      this.elements.pauseButton.addEventListener('click', () => {
        this.elements.pauseButton.blur();
        emitUiClick();
        this.callbacks.onTogglePause();
      });
      this.elements.resetButton.addEventListener('click', () => {
        this.elements.resetButton.blur();
        emitUiClick();
        this.callbacks.onReset();
      });
      this.elements.hudMenuButton.addEventListener('click', () => {
        this.elements.hudMenuButton.blur();
        emitUiClick();
        this.callbacks.onOpenMainMenu();
      });
      this.elements.triangulateBtn.addEventListener('click', () => {
        this.elements.triangulateBtn.blur();
        this.callbacks.onTriangulate();
      });

      this.elements.resumeBtn.addEventListener('click', () => {
        emitUiClick();
        this.callbacks.onTogglePause();
      });
      this.elements.pauseResetBtn.addEventListener('click', () => {
        emitUiClick();
        this.callbacks.onReset();
      });
      this.elements.pauseLevelsBtn.addEventListener('click', () => {
        emitUiClick();
        this.callbacks.onOpenLevelSelect();
      });
      this.elements.pauseMenuBtn.addEventListener('click', () => {
        emitUiClick();
        this.callbacks.onOpenMainMenu();
      });

      this.elements.victoryNextBtn.addEventListener('click', () => {
        emitUiClick();
        this.callbacks.onNextSector();
      });
      this.elements.victoryResetBtn.addEventListener('click', () => {
        emitUiClick();
        this.callbacks.onReset();
      });
      this.elements.victoryLevelsBtn.addEventListener('click', () => {
        emitUiClick();
        this.callbacks.onOpenLevelSelect();
      });

      this.elements.gameOverResetBtn.addEventListener('click', () => {
        emitUiClick();
        this.callbacks.onReset();
      });
      this.elements.gameOverLevelsBtn.addEventListener('click', () => {
        emitUiClick();
        this.callbacks.onOpenLevelSelect();
      });

      this.elements.levelSelect.addEventListener('change', (event) => {
        this.elements.levelSelect.blur();
        this.callbacks.onSelectLevel(event.target.value);
      });

      this.elements.settingAudio.addEventListener('change', (event) => {
        this.callbacks.onUpdateSettings({ audioEnabled: event.target.checked });
        if (event.target.checked) {
          emitUiClick();
        }
      });

      this.elements.settingMusicVolume.addEventListener('input', (event) => {
        const musicVolume = Number(event.target.value);
        this.elements.settingMusicVolumeValue.textContent = `${musicVolume}%`;
        this.callbacks.onUpdateSettings({ musicVolume });
      });

      this.elements.settingSfxVolume.addEventListener('input', (event) => {
        const sfxVolume = Number(event.target.value);
        this.elements.settingSfxVolumeValue.textContent = `${sfxVolume}%`;
        this.callbacks.onUpdateSettings({ sfxVolume });
      });

      this.elements.settingSfxVolume.addEventListener('change', () => {
        if (typeof this.callbacks.onPreviewSfx === 'function') {
          this.callbacks.onPreviewSfx();
        }
      });

      this.elements.settingParticles.addEventListener('change', (event) => {
        emitUiClick();
        this.callbacks.onUpdateSettings({ particlesEnabled: event.target.checked });
      });

      this.elements.settingMotion.addEventListener('change', (event) => {
        emitUiClick();
        this.callbacks.onUpdateSettings({ ambientMotion: event.target.checked });
      });

      this.elements.settingTelemetry.addEventListener('change', (event) => {
        this.callbacks.onUpdateSettings({ showTelemetry: event.target.checked });
      });

      this.elements.resetProgressBtn.addEventListener('click', () => {
        this.callbacks.onResetProgress();
      });
    }

    /**
     * Shows or clears a Level Selection access/status notice.
     * @param {string} message
     */
    setLevelNotice(message) {
      const el = this.elements.levelSelectNotice;
      if (!message) {
        el.textContent = '';
        el.classList.add('is-hidden');
        return;
      }
      el.textContent = message;
      el.classList.remove('is-hidden');
    }

    /**
     * Updates cached level completion summary & settings progress indicator.
     * @param {object|null} summary
     * @param {object[]} levelsWithStatus
     */
    syncActiveLevelSummary(summary, levelsWithStatus = []) {
      this._activeLevelSummary = summary;
      const completedCount = levelsWithStatus.filter((lvl) => lvl.isCompleted).length;
      const totalCount = levelsWithStatus.length;
      this.elements.progressStatus.textContent =
        `${completedCount} / ${totalCount} levels completed (saved in browser localStorage)`;
    }

    /**
     * Plays a smooth transition veil when entering or advancing between levels.
     * @param {object} level
     */
    triggerLevelTransition(level) {
      if (!level || !this.elements.stageTransition) {
        return;
      }

      if (this._transitionTimeoutId !== null) {
        clearTimeout(this._transitionTimeoutId);
      }

      this.elements.transitionEyebrow.textContent = `ENTERING LEVEL ${level.code}`;
      this.elements.transitionTitle.textContent = level.title;
      this.elements.stageTransition.classList.add('is-active');

      this._transitionTimeoutId = setTimeout(() => {
        this.elements.stageTransition.classList.remove('is-active');
        this._transitionTimeoutId = null;
      }, 420);
    }

    /**
     * Populates both the HUD level dropdown and the Level Selection cards
     * with locked/unlocked states, difficulty, description, and completion summaries.
     * @param {readonly object[]} levels
     * @param {string} activeLevelId
     */
    populateLevels(levels, activeLevelId) {
      const select = this.elements.levelSelect;
      const grid = this.elements.sectorGrid;
      select.innerHTML = '';
      grid.innerHTML = '';

      const activeIndex = levels.findIndex((level) => level.id === activeLevelId);
      this._hasNextUnlockedLevel = levels.some(
        (level, idx) => idx > activeIndex && level.isUnlocked !== false
      );

      levels.forEach((level) => {
        const isUnlocked = level.isUnlocked !== false;
        const isCompleted = Boolean(level.isCompleted);
        const summary = level.completionSummary || null;

        const option = document.createElement('option');
        option.value = level.id;
        option.disabled = !isUnlocked;
        option.textContent = isUnlocked
          ? `${level.code} — ${level.title}`
          : `${level.code} — ${level.title} (Locked)`;
        option.selected = level.id === activeLevelId;
        select.appendChild(option);

        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'sector-card';
        card.dataset.levelId = level.id;
        card.disabled = !isUnlocked;
        card.setAttribute('aria-disabled', String(!isUnlocked));
        if (!isUnlocked) {
          card.classList.add('is-locked');
        }

        const topRow = document.createElement('div');
        topRow.className = 'sector-card__top';

        const codeSpan = document.createElement('span');
        codeSpan.className = 'sector-card__code';
        codeSpan.textContent = `LEVEL ${level.code}`;

        const badgeSpan = document.createElement('span');
        badgeSpan.className = `sector-card__badge ${
          !isUnlocked
            ? 'sector-card__badge--locked'
            : isCompleted
              ? 'sector-card__badge--completed'
              : 'sector-card__badge--unlocked'
        }`;
        badgeSpan.textContent = !isUnlocked ? 'LOCKED' : isCompleted ? 'COMPLETED' : 'UNLOCKED';
        topRow.append(codeSpan, badgeSpan);

        const titleSpan = document.createElement('span');
        titleSpan.className = 'sector-card__title';
        titleSpan.textContent = level.title;

        const diffSpan = document.createElement('span');
        diffSpan.className = 'sector-card__difficulty';
        diffSpan.textContent = `Difficulty: ${level.difficulty || 'Standard'}`;

        const descPara = document.createElement('p');
        descPara.className = 'sector-card__desc';
        descPara.textContent = level.description || level.subtitle;

        const ringCount = Array.isArray(level.rings) ? level.rings.length : 2;
        const metaSpan = document.createElement('span');
        metaSpan.className = 'sector-card__meta';
        metaSpan.textContent = `${ringCount} Rings • ${level.moveBudget} Moves • ${level.dawnDurationSeconds}s Dawn`;

        card.append(topRow, titleSpan, diffSpan, descPara, metaSpan);

        if (isCompleted && summary) {
          const summaryDiv = document.createElement('div');
          summaryDiv.className = 'sector-card__summary';
          summaryDiv.textContent =
            `Best: ${this._formatTime(summary.bestTimeSeconds)} • ` +
            `${summary.bestMovesRemaining}/${summary.totalBudget} Moves Left • ` +
            `Cleared ${summary.completions}x`;
          card.appendChild(summaryDiv);
        }

        const statusSpan = document.createElement('span');
        statusSpan.className = 'sector-card__status';
        statusSpan.textContent = isUnlocked
          ? isCompleted
            ? 'REPLAY LEVEL ->'
            : 'PLAY LEVEL ->'
          : 'COMPLETE LEVEL 1 TO UNLOCK';

        card.appendChild(statusSpan);
        if (isUnlocked) {
          card.addEventListener('click', () => {
            this.callbacks.onEnterSector(level.id);
          });
        }
        grid.appendChild(card);
      });
    }

    /**
     * Synchronizes DOM screens, Victory/Game Over overlays, HUD cards, and settings.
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
        dawnProgress,
        rings,
        budget,
        alignment,
        triangulation,
        failureReason,
        failureMessage
      } = gameState;
      const isMenu = gameState.isMenuScreen();

      this.elements.appShell.classList.toggle('is-menu-mode', isMenu);

      this._toggleScreen(this.elements.gameplayHud, !isMenu);
      this._toggleScreen(this.elements.mainMenuScreen, status === GAME_STATES.MAIN_MENU);
      this._toggleScreen(this.elements.levelSelectScreen, status === GAME_STATES.LEVEL_SELECT);
      this._toggleScreen(this.elements.manualScreen, status === GAME_STATES.PLAY_MANUAL);
      this._toggleScreen(this.elements.settingsScreen, status === GAME_STATES.SETTINGS);
      this._toggleScreen(this.elements.pauseOverlay, status === GAME_STATES.PAUSED);
      this._toggleScreen(this.elements.victoryOverlay, status === GAME_STATES.VICTORY);
      this._toggleScreen(this.elements.gameOverOverlay, status === GAME_STATES.GAME_OVER);

      this._setText(
        this.elements.levelLabel,
        activeLevel ? `${activeLevel.code}: ${activeLevel.title}` : '--'
      );
      this._setText(this.elements.stateLabel, status);
      this._setText(this.elements.timerLabel, this._formatTime(elapsedSeconds));
      this._setText(
        this.elements.pauseTitle,
        activeLevel ? `Level ${activeLevel.code}: ${activeLevel.title}` : 'Level Paused'
      );

      if (status === GAME_STATES.VICTORY && budget && activeLevel) {
        this.elements.victorySummary.textContent =
          `${activeLevel.title} completed in ${this._formatTime(elapsedSeconds)} with ` +
          `${budget.remaining}/${budget.totalBudget} moves left ` +
          `(${budget.refundsEarned} exact-match refund${budget.refundsEarned === 1 ? '' : 's'}).`;

        if (this._activeLevelSummary) {
          this.elements.victoryRecord.textContent =
            `Personal Best: ${this._formatTime(this._activeLevelSummary.bestTimeSeconds)} • ` +
            `${this._activeLevelSummary.bestMovesRemaining}/${this._activeLevelSummary.totalBudget} Moves Left • ` +
            `Completions: ${this._activeLevelSummary.completions}`;
          this.elements.victoryRecord.classList.remove('is-hidden');
        } else {
          this.elements.victoryRecord.classList.add('is-hidden');
        }

        this.elements.victoryNextBtn.style.display = this._hasNextUnlockedLevel ? 'flex' : 'none';
      }

      if (status === GAME_STATES.GAME_OVER) {
        this.elements.gameOverTitle.textContent =
          failureReason === 'DAWN_REACHED' ? 'Dawn Limit Reached' : 'Move Budget Exhausted';
        const alignedInfo = alignment
          ? ` (${alignment.alignedCount}/${alignment.totalRings} rings aligned)`
          : '';
        this.elements.gameOverSummary.textContent = `${failureMessage}${alignedInfo}`;
      }

      if (activeLevel && this.elements.levelSelect.value !== activeLevel.id) {
        this.elements.levelSelect.value = activeLevel.id;
      }

      const canPause = status === GAME_STATES.PLAYING || status === GAME_STATES.PAUSED;
      this.elements.pauseButton.disabled = !canPause;
      this.elements.pauseButton.textContent = status === GAME_STATES.PAUSED ? 'Resume' : 'Pause';
      const audioOn = settings.audioEnabled !== false;
      this.elements.muteButton.textContent = audioOn ? 'Audio: On' : 'Muted';
      this.elements.muteButton.setAttribute('aria-pressed', String(!audioOn));

      this._syncGameplayHud(
        activeLevel,
        budget,
        dawnProgress,
        rings,
        gameState.selectedRingIndex,
        alignment,
        triangulation,
        gameState.tremor,
        status
      );

      this.elements.settingAudio.checked = settings.audioEnabled !== false;
      const musicVol = Number.isFinite(settings.musicVolume) ? settings.musicVolume : 55;
      const sfxVol = Number.isFinite(settings.sfxVolume) ? settings.sfxVolume : 80;
      this.elements.settingMusicVolume.value = String(musicVol);
      this.elements.settingMusicVolumeValue.textContent = `${musicVol}%`;
      this.elements.settingSfxVolume.value = String(sfxVol);
      this.elements.settingSfxVolumeValue.textContent = `${sfxVol}%`;
      this.elements.settingMusicVolume.disabled = settings.audioEnabled === false;
      this.elements.settingSfxVolume.disabled = settings.audioEnabled === false;
      this.elements.settingParticles.checked = settings.particlesEnabled;
      this.elements.settingMotion.checked = settings.ambientMotion;
      this.elements.settingTelemetry.checked = settings.showTelemetry;

      this.elements.telemetryLabel.style.visibility = settings.showTelemetry ? 'visible' : 'hidden';
      const pointerText =
        pointer.isInside && pointer.x !== null ? `${pointer.x}, ${pointer.y}` : '--';
      const actionText = lastAction ? ` | Last Input: ${lastAction}` : '';
      this._setText(
        this.elements.telemetryLabel,
        `Logical: 1280x720 | Pointer: ${pointerText}${actionText}`
      );
    }

    _syncGameplayHud(
      activeLevel,
      budget,
      dawnProgress,
      rings,
      selectedRingIndex,
      alignment,
      triangulation,
      tremor,
      status
    ) {
      const total = budget ? budget.totalBudget : 0;
      const remaining = budget ? budget.remaining : 0;
      const safeBudget = Math.max(total, 1);
      const movePercent = Math.max(0, Math.min(100, (remaining / safeBudget) * 100));

      this._setText(this.elements.movesValue, `${remaining} / ${total}`);
      this._setWidth(this.elements.movesBar, `${movePercent}%`);
      this.elements.movesBar.classList.toggle(
        'meter-fill--exhausted',
        Boolean(budget && budget.isExhausted)
      );

      const showRefund =
        Boolean(budget && budget.lastEvent === 'REFUNDED' && budget.feedbackTimer > 0);
      const isExhausted = Boolean(budget && budget.isExhausted);

      this.elements.moveBudgetCard.classList.toggle('is-refunded', showRefund);
      this.elements.moveBudgetCard.classList.toggle('is-exhausted', isExhausted);
      this.elements.movesNote.classList.toggle('is-refund', showRefund);
      this.elements.movesNote.classList.toggle('is-warning', isExhausted);

      if (isExhausted) {
        this._setText(this.elements.movesNote, 'Move budget exhausted!');
      } else if (showRefund) {
        this._setText(this.elements.movesNote, '+1 step refunded for exact bearing match!');
      } else {
        this._setText(this.elements.movesNote, 'Exact bearing match refunds 1 step.');
      }

      const dawnPercent = Math.max(0, Math.min(100, Math.round(dawnProgress * 100)));
      const dawnPhase = dawnPercent < 35 ? 'Pre-Dawn' : dawnPercent < 75 ? 'Twilight' : 'Daybreak';
      this._setText(this.elements.dawnValue, `${dawnPercent}% • ${dawnPhase}`);
      this._setWidth(this.elements.dawnBar, `${dawnPercent}%`);
      this.elements.dawnCard.classList.toggle('is-exhausted', dawnPercent >= 80);

      if (activeLevel) {
        if (activeLevel.onboardingHints && alignment) {
          if (alignment.allAligned) {
            this._setText(this.elements.objectiveText, activeLevel.onboardingHints.step3);
          } else if (alignment.alignedCount > 0) {
            this._setText(this.elements.objectiveText, activeLevel.onboardingHints.step2);
          } else {
            this._setText(this.elements.objectiveText, activeLevel.onboardingHints.step1);
          }
        } else if (activeLevel.objective) {
          this._setText(this.elements.objectiveText, activeLevel.objective);
        }

        if (tremor && tremor.enabled) {
          this._setText(this.elements.shaftStatus, tremor.message);
          const isWarning = tremor.phase === 'WARNING';
          const isActive = tremor.phase === 'ACTIVE';
          this.elements.shaftStatus.classList.toggle('is-warning', isWarning || isActive);
          this.elements.shaftStatus.classList.toggle('is-refund', !isWarning && !isActive);
        } else {
          this._setText(this.elements.shaftStatus, 'Shaft Stability: Calm (No Tremors)');
          this.elements.shaftStatus.classList.remove('is-warning', 'is-refund');
        }
      }

      const activeRing = Array.isArray(rings) ? rings[selectedRingIndex] : null;
      if (activeRing) {
        const deg = String(activeRing.currentAngle).padStart(3, '0');
        const stateTag = activeRing.isAligned ? ' • ALIGNED' : '';
        this._setText(
          this.elements.selectedRingLabel,
          `Active Ring: ${activeRing.label} (${deg}°)${stateTag}`
        );
      } else {
        this._setText(this.elements.selectedRingLabel, 'Active Ring: --');
      }

      if (triangulation && Array.isArray(triangulation.referenceStars)) {
        this._setText(
          this.elements.starCountBadge,
          `${triangulation.referenceStars.length} STARS`
        );
      }

      if (alignment) {
        this._setText(
          this.elements.alignmentBadge,
          alignment.allAligned
            ? 'ALL ALIGNED'
            : `${alignment.alignedCount} / ${alignment.totalRings} ALIGNED`
        );
        this.elements.alignmentBadge.classList.toggle('is-aligned', alignment.allAligned);
      }

      if (triangulation) {
        const isValid = triangulation.status === 'VALID';
        const isInvalid = triangulation.status === 'INVALID';
        this.elements.starReferenceCard.classList.toggle('is-valid', isValid);
        this.elements.starReferenceCard.classList.toggle('is-invalid', isInvalid);
        this.elements.triangulationStatus.classList.toggle('is-valid', isValid);
        this.elements.triangulationStatus.classList.toggle('is-invalid', isInvalid);
        this._setText(this.elements.triangulationStatus, triangulation.message);
        this.elements.triangulateBtn.disabled =
          status !== GAME_STATES.PLAYING || triangulation.isSolved;
      }

      this._syncStarReference(rings, triangulation, selectedRingIndex);
    }

    _syncStarReference(rings, triangulation, selectedRingIndex) {
      const ringList = Array.isArray(rings) ? rings : [];
      const stars =
        triangulation && Array.isArray(triangulation.referenceStars)
          ? triangulation.referenceStars
          : [];
      const triStatus = triangulation ? triangulation.status : 'IDLE';

      const cacheKey =
        ringList.map((r) => `${r.id}:${r.currentAngle}:${r.isAligned}`).join('|') +
        '|' +
        stars.map((s) => `${s.id}:${s.isMatched}`).join('|') +
        `|sel:${selectedRingIndex}|tri:${triStatus}`;

      if (cacheKey === this._lastStarReferenceKey) {
        return;
      }
      this._lastStarReferenceKey = cacheKey;

      const svg = this.elements.starChartSvg;
      const targetsEl = this.elements.starTargets;
      svg.innerHTML = '';
      targetsEl.innerHTML = '';

      const svgNs = 'http://www.w3.org/2000/svg';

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

      const cross = document.createElementNS(svgNs, 'path');
      cross.setAttribute('d', 'M70 10 V130 M10 70 H130');
      cross.setAttribute('stroke', 'rgba(148, 163, 184, 0.18)');
      cross.setAttribute('stroke-width', '1');
      svg.appendChild(cross);

      if (stars.length >= 3) {
        const polyPoints = stars
          .map((star) => {
            const rad = ((star.bearing - 90) * Math.PI) / 180;
            const r = star.role === 'anchor' ? 50 : star.linkedRingId === 'outer' ? 46 : 32;
            const px = 70 + Math.cos(rad) * r;
            const py = 70 + Math.sin(rad) * r;
            return `${px.toFixed(1)},${py.toFixed(1)}`;
          })
          .join(' ');

        const polygon = document.createElementNS(svgNs, 'polygon');
        polygon.setAttribute('points', polyPoints);
        polygon.setAttribute(
          'fill',
          triStatus === 'VALID' ? 'rgba(212, 166, 86, 0.18)' : 'none'
        );
        polygon.setAttribute(
          'stroke',
          triStatus === 'VALID'
            ? '#f0c97d'
            : triStatus === 'INVALID'
              ? '#f87171'
              : 'rgba(148, 163, 184, 0.35)'
        );
        polygon.setAttribute('stroke-width', triStatus === 'VALID' ? '1.5' : '1');
        if (triStatus !== 'VALID') {
          polygon.setAttribute('stroke-dasharray', '3 3');
        }
        svg.appendChild(polygon);
      }

      stars.forEach((star) => {
        const rad = ((star.bearing - 90) * Math.PI) / 180;
        const r = star.role === 'anchor' ? 50 : star.linkedRingId === 'outer' ? 46 : 32;
        const sx = 70 + Math.cos(rad) * r;
        const sy = 70 + Math.sin(rad) * r;
        const color =
          star.role === 'anchor'
            ? '#cbd5e1'
            : star.linkedRingId === 'outer'
              ? '#f0c97d'
              : '#38bdf8';

        if (star.isMatched) {
          const halo = document.createElementNS(svgNs, 'circle');
          halo.setAttribute('cx', sx.toFixed(1));
          halo.setAttribute('cy', sy.toFixed(1));
          halo.setAttribute('r', '7.2');
          halo.setAttribute('fill', 'none');
          halo.setAttribute('stroke', color);
          halo.setAttribute('stroke-width', '1.3');
          svg.appendChild(halo);
        }

        const dotEl = document.createElementNS(svgNs, 'circle');
        dotEl.setAttribute('cx', sx.toFixed(1));
        dotEl.setAttribute('cy', sy.toFixed(1));
        dotEl.setAttribute('r', star.isMatched ? '4.4' : '3.4');
        dotEl.setAttribute('fill', color);
        svg.appendChild(dotEl);
      });

      ringList.forEach((ring, index) => {
        const linkedStar = stars.find(
          (s) => s.id === ring.targetStarId || s.linkedRingId === ring.id
        );
        const item = document.createElement('li');
        item.className = 'bearing-list__item bearing-list__item--ring';
        if (index === selectedRingIndex) {
          item.classList.add('is-active');
        }
        if (ring.isAligned) {
          item.classList.add('is-aligned');
        }
        item.title = `Click to select ${ring.label}`;
        item.addEventListener('click', () => {
          if (typeof this.callbacks.onSelectRing === 'function') {
            this.callbacks.onSelectRing(index);
          }
        });

        const labelWrap = document.createElement('span');
        labelWrap.className = 'bearing-list__label';

        const dot = document.createElement('span');
        dot.className = `bearing-list__dot ${
          index === 0 ? 'bearing-list__dot--outer' : 'bearing-list__dot--inner'
        }`;

        const labelText = document.createElement('span');
        labelText.textContent = linkedStar ? `${ring.label} (${linkedStar.name})` : ring.label;
        labelWrap.append(dot, labelText);

        const angleText = document.createElement('span');
        angleText.className = 'bearing-list__angle';
        const curStr = String(ring.currentAngle).padStart(3, '0');
        angleText.textContent = ring.isAligned ? `${curStr}° • LOCK` : `${curStr}° • ???`;

        item.append(labelWrap, angleText);
        targetsEl.appendChild(item);
      });

      stars
        .filter((s) => s.role === 'anchor')
        .forEach((anchorStar) => {
          const anchorItem = document.createElement('li');
          anchorItem.className = 'bearing-list__item';
          if (anchorStar.isMatched) {
            anchorItem.classList.add('is-aligned');
          }

          const labelWrap = document.createElement('span');
          labelWrap.className = 'bearing-list__label';

          const dot = document.createElement('span');
          dot.className = 'bearing-list__dot bearing-list__dot--anchor';

          const labelText = document.createElement('span');
          labelText.textContent = `Anchor (${anchorStar.name})`;
          labelWrap.append(dot, labelText);

          const statusText = document.createElement('span');
          statusText.className = 'bearing-list__angle';
          statusText.textContent = `${String(anchorStar.bearing).padStart(3, '0')}°`;

          anchorItem.append(labelWrap, statusText);
          targetsEl.appendChild(anchorItem);
        });
    }

    _toggleScreen(element, isVisible) {
      element.classList.toggle('is-hidden', !isVisible);
    }

    _setText(element, text) {
      if (element && element.textContent !== text) {
        element.textContent = text;
      }
    }

    _setWidth(element, width) {
      if (element && element.style.width !== width) {
        element.style.width = width;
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
})((typeof window !== 'undefined' ? window : globalThis).CobaltAstrolabe);
