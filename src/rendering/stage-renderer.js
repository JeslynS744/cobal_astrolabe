'use strict';

(function registerStageRenderer(namespace) {
  const { GAME_CONFIG } = namespace;

  /**
   * Renders the 2D underground cobalt mine gameplay environment and the
   * central cobalt-alloy astrolabe with two initial altitude rings.
   */
  class StageRenderer {
    constructor() {
      this.width = GAME_CONFIG.LOGICAL_WIDTH;
      this.height = GAME_CONFIG.LOGICAL_HEIGHT;
      this.centerX = GAME_CONFIG.ASTROLABE.CENTER_X;
      this.centerY = GAME_CONFIG.ASTROLABE.CENTER_Y;
      this.stars = this._createShaftStars(32);
      this.mineralClusters = this._createMineralClusters();
      this.dustMotes = this._createDustMotes(18);
      this._materCache = null;
      this._materCacheSize = 540;
    }

    /**
     * Renders the gameplay stage frame from GameState.
     * @param {CanvasRenderingContext2D} ctx
     * @param {import('../core/game-state').GameState} gameState
     */
    render(ctx, gameState) {
      const time = gameState.ambientSeconds;
      const tremor = gameState.tremor;
      const isActiveShake = tremor && tremor.enabled && tremor.shockwaveTimer > 0;
      const shakeAmp = isActiveShake ? tremor.shockwaveTimer * 4.5 : 0;
      const shakeX = isActiveShake ? Math.sin(time * 65) * shakeAmp : 0;
      const shakeY = isActiveShake ? Math.cos(time * 55) * shakeAmp * 0.7 : 0;

      ctx.save();
      ctx.translate(shakeX, shakeY);

      this._drawMineBackdrop(ctx, time, tremor, gameState);
      this._drawRockStrata(ctx, time, tremor);
      this._drawCobaltMinerals(ctx, time, tremor);
      this._drawMovingTremorWave(ctx, tremor, time);
      if (gameState.settings && gameState.settings.particlesEnabled) {
        this._drawDustMotes(ctx, time);
      }
      this._drawObservatoryAperture(ctx, time, gameState.dawnProgress || 0);
      this._drawCentralAstrolabe(ctx, gameState, time);
      this._drawEndStateAtmosphere(ctx, gameState);
      this._drawPointerReticle(ctx, gameState);

      ctx.restore();
    }

    _drawMineBackdrop(ctx, time, tremor, gameState) {
      const { THEME } = GAME_CONFIG;
      const isMagnetic = Boolean(tremor && tremor.enabled);
      const isWarning = Boolean(tremor && tremor.phase === 'WARNING');
      const dawn = gameState ? gameState.dawnProgress || 0 : 0;
      const bg = ctx.createRadialGradient(
        this.centerX,
        this.centerY,
        60,
        this.centerX,
        this.centerY,
        this.width * 0.65
      );
      bg.addColorStop(0, isMagnetic ? '#0f1e47' : '#0b1b3b');
      bg.addColorStop(0.52, THEME.NAVY_DEEP);
      bg.addColorStop(1, THEME.NAVY_ABYSS);

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, this.width, this.height);

      // Subtle approaching-dawn glow along top shaft horizon
      if (dawn > 0.05) {
        const dawnGlow = ctx.createLinearGradient(0, 0, 0, this.height * 0.45);
        dawnGlow.addColorStop(0, `rgba(212, 166, 86, ${(dawn * 0.16).toFixed(3)})`);
        dawnGlow.addColorStop(1, 'rgba(4, 8, 20, 0)');
        ctx.fillStyle = dawnGlow;
        ctx.fillRect(0, 0, this.width, this.height * 0.45);
      }

      // Subtle cavern floor luminescence (intensifies for magnetic mine / warning)
      const pulse = 0.85 + 0.15 * Math.sin(time * (isWarning ? 5 : 0.9));
      const floorGlow = ctx.createRadialGradient(
        this.centerX,
        this.height * 0.95,
        30,
        this.centerX,
        this.height * 0.92,
        460 * pulse
      );
      floorGlow.addColorStop(
        0,
        isWarning
          ? 'rgba(245, 158, 11, 0.24)'
          : isMagnetic
            ? 'rgba(56, 189, 248, 0.26)'
            : 'rgba(37, 99, 235, 0.2)'
      );
      floorGlow.addColorStop(1, 'rgba(4, 8, 20, 0)');
      ctx.fillStyle = floorGlow;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    _drawRockStrata(ctx, time, tremor) {
      const isMagnetic = Boolean(tremor && tremor.enabled);
      const isWarning = Boolean(tremor && tremor.phase === 'WARNING');
      // Dark layered rock silhouettes framing the cavern without intruding on HUD rails
      ctx.fillStyle = '#060d1c';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(this.width, 0);
      ctx.lineTo(this.width, 130);
      ctx.lineTo(1180, 72);
      ctx.lineTo(1030, 38);
      ctx.lineTo(880, 24);
      ctx.lineTo(740, 48);
      ctx.lineTo(640, 18);
      ctx.lineTo(540, 48);
      ctx.lineTo(400, 24);
      ctx.lineTo(250, 38);
      ctx.lineTo(100, 72);
      ctx.lineTo(0, 130);
      ctx.closePath();
      ctx.fill();

      // Lower basalt mine floor & rock shelves
      ctx.fillStyle = '#040915';
      ctx.beginPath();
      ctx.moveTo(0, this.height);
      ctx.lineTo(0, 560);
      ctx.lineTo(145, 610);
      ctx.lineTo(310, 645);
      ctx.lineTo(480, 675);
      ctx.lineTo(800, 675);
      ctx.lineTo(970, 645);
      ctx.lineTo(1135, 610);
      ctx.lineTo(this.width, 560);
      ctx.lineTo(this.width, this.height);
      ctx.closePath();
      ctx.fill();

      // Subtle faceted stone edge highlights
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 560);
      ctx.lineTo(145, 610);
      ctx.lineTo(310, 645);
      ctx.lineTo(480, 675);
      ctx.moveTo(800, 675);
      ctx.lineTo(970, 645);
      ctx.lineTo(1135, 610);
      ctx.lineTo(this.width, 560);
      ctx.stroke();

      // Faint glowing cobalt mineral veins in the lower rock walls
      const veinAlpha = (isMagnetic ? 0.34 : 0.22) + 0.12 * Math.sin(time * (isWarning ? 6 : 1.2));
      ctx.strokeStyle = isWarning
        ? `rgba(245, 158, 11, ${veinAlpha.toFixed(3)})`
        : `rgba(56, 189, 248, ${veinAlpha.toFixed(3)})`;
      ctx.lineWidth = isMagnetic ? 2 : 1.5;
      ctx.beginPath();
      ctx.moveTo(68, 615);
      ctx.lineTo(138, 642);
      ctx.lineTo(222, 636);
      ctx.moveTo(1058, 636);
      ctx.lineTo(1142, 642);
      ctx.lineTo(1212, 615);
      ctx.stroke();
    }

    _drawCobaltMinerals(ctx, time, tremor) {
      const isWarning = Boolean(tremor && tremor.phase === 'WARNING');
      for (let i = 0; i < this.mineralClusters.length; i += 1) {
        const cluster = this.mineralClusters[i];
        const pulse = 0.75 + 0.25 * Math.sin(time * (isWarning ? 5 : 1.4) + cluster.phase);

        const glow = ctx.createRadialGradient(
          cluster.x,
          cluster.y - 14,
          4,
          cluster.x,
          cluster.y - 14,
          cluster.glowRadius * pulse
        );
        glow.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
        glow.addColorStop(1, 'rgba(4, 8, 20, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cluster.x, cluster.y - 14, cluster.glowRadius, 0, Math.PI * 2);
        ctx.fill();

        for (let s = 0; s < cluster.shards.length; s += 1) {
          const shard = cluster.shards[s];
          ctx.save();
          ctx.translate(cluster.x + shard.dx, cluster.y + shard.dy);
          ctx.rotate(shard.angle);

          const grad = ctx.createLinearGradient(0, -shard.height, 0, 0);
          grad.addColorStop(0, '#7dd3fc');
          grad.addColorStop(0.45, '#2563eb');
          grad.addColorStop(1, '#0f2454');

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(0, -shard.height);
          ctx.lineTo(shard.width * 0.52, -shard.height * 0.62);
          ctx.lineTo(shard.width * 0.4, 0);
          ctx.lineTo(-shard.width * 0.4, 0);
          ctx.lineTo(-shard.width * 0.52, -shard.height * 0.62);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = `rgba(186, 230, 253, ${(0.4 * pulse).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, -shard.height);
          ctx.lineTo(0, 0);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    _drawMovingTremorWave(ctx, tremor, time) {
      if (!tremor || !tremor.enabled) {
        return;
      }

      const waveX = tremor.waveProgress * (this.width + 240) - 120;
      const isWarning = tremor.phase === 'WARNING';
      const isActive = tremor.phase === 'ACTIVE';

      // Traveling magnetic ore energy band sweeping across the deep-vein chamber
      const beam = ctx.createLinearGradient(waveX - 90, 0, waveX + 90, 0);
      const beamColor = isWarning
        ? 'rgba(245, 158, 11, 0.14)'
        : isActive
          ? 'rgba(56, 189, 248, 0.24)'
          : 'rgba(59, 130, 246, 0.09)';
      beam.addColorStop(0, 'rgba(4, 8, 20, 0)');
      beam.addColorStop(0.5, beamColor);
      beam.addColorStop(1, 'rgba(4, 8, 20, 0)');

      ctx.fillStyle = beam;
      ctx.fillRect(waveX - 90, 0, 180, this.height);

      // Expanding shockwave pulse around the astrolabe when a tremor strikes
      if (tremor.shockwaveTimer > 0) {
        const radius = 140 + (1 - tremor.shockwaveTimer) * 230;
        ctx.save();
        ctx.strokeStyle = `rgba(56, 189, 248, ${(tremor.shockwaveTimer * 0.75).toFixed(3)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(this.centerX, this.centerY, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (isWarning) {
        // Converging amber warning ring around the chassis before strike
        const warnRadius = 248 + Math.sin(time * 8) * 5;
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(this.centerX, this.centerY, warnRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawObservatoryAperture(ctx, time, dawnProgress = 0) {
      ctx.save();
      ctx.translate(this.centerX, this.centerY);

      // Circular recessed star-shaft behind the central astrolabe
      const aperture = ctx.createRadialGradient(0, 0, 40, 0, 0, 265);
      aperture.addColorStop(0, dawnProgress > 0.6 ? '#132245' : '#07142e');
      aperture.addColorStop(0.82, '#040a1a');
      aperture.addColorStop(1, 'rgba(4, 8, 20, 0)');

      ctx.fillStyle = aperture;
      ctx.beginPath();
      ctx.arc(0, 0, 265, 0, Math.PI * 2);
      ctx.fill();

      // Subtle starfield visible inside the shaft aperture
      for (let i = 0; i < this.stars.length; i += 1) {
        const star = this.stars[i];
        const twinkle = 0.5 + 0.5 * Math.sin(time * star.speed + star.phase);
        ctx.fillStyle = star.isGold
          ? `rgba(240, 201, 125, ${(star.alpha * twinkle).toFixed(3)})`
          : `rgba(203, 213, 225, ${(star.alpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _drawCentralAstrolabe(ctx, gameState, time) {
      const { THEME } = GAME_CONFIG;
      const rings = gameState.rings || [];

      ctx.save();
      ctx.translate(this.centerX, this.centerY);

      // 1. Stationary Cobalt-Alloy Mater Chassis
      this._drawMaterChassis(ctx, THEME, gameState);

      // 2. Identifiable Star Reference Points & Triangulation Triangle
      this._drawTriangulationOverlay(ctx, gameState, time);

      // 3. Subtle reference sky glints + illuminated lock beacons upon exact alignment
      rings.forEach((ring, index) => {
        this._drawBearingBeacon(ctx, ring, 232, index, time);
      });

      // 3. Two Altitude Rings initially (Outer & Inner), driven purely by GameState
      const ringSpecs = GAME_CONFIG.ASTROLABE.RING_SPECS;
      const tremor = gameState.tremor;

      ringSpecs.forEach((spec, index) => {
        const ringData = rings[index] || {
          visualAngle: index === 0 ? 30 : 255,
          isAligned: false,
          feedbackTimer: 0,
          alignFlashTimer: 0,
          lastDirection: 0
        };
        const isSelected = gameState.selectedRingIndex === index;
        const isHovered = gameState.hoveredRingIndex === index;
        const isTremorTarget = Boolean(
          tremor &&
            tremor.enabled &&
            tremor.phase === 'WARNING' &&
            tremor.pendingRingIndex === index
        );
        const accent = index === 0 ? THEME.GOLD_WARM : THEME.COBALT_CYAN;

        this._drawAltitudeRing(ctx, {
          radius: ringData.radius || spec.radius,
          bandWidth: ringData.bandWidth || spec.bandWidth,
          angleDeg: typeof ringData.visualAngle === 'number' ? ringData.visualAngle : ringData.currentAngle,
          isSelected,
          isHovered,
          isTremorTarget,
          isAligned: Boolean(ringData.isAligned),
          feedbackTimer: ringData.feedbackTimer || 0,
          alignFlashTimer: ringData.alignFlashTimer || 0,
          lastDirection: ringData.lastDirection || 0,
          accent,
          time
        });
      });

      // 4. Central Brass & Cobalt-Alloy Pivot Hub
      this._drawPivotHub(ctx, THEME);

      // 5. Crisp Selected Ring State Badge below chassis
      this._drawSelectedRingBadge(ctx, gameState, THEME);

      ctx.restore();
    }

    _drawSelectedRingBadge(ctx, gameState, THEME) {
      const rings = gameState.rings || [];
      const selected = rings[gameState.selectedRingIndex];
      if (!selected) {
        return;
      }

      const angleStr = String(selected.currentAngle).padStart(3, '0');
      const statusText = selected.isAligned ? 'ALIGNED' : 'SELECT';
      const label = `${selected.label.toUpperCase()} • ${angleStr}° • ${statusText}`;
      const badgeColor = gameState.selectedRingIndex === 0 ? THEME.GOLD_BRIGHT : THEME.COBALT_CYAN;

      ctx.save();
      ctx.font = '600 11px "Cascadia Code", "Consolas", monospace';
      const textWidth = ctx.measureText(label).width;
      const boxW = textWidth + 24;
      const boxH = 22;
      // Place cleanly in upper observatory arch above 0 deg star labels
      const boxY = -330;

      ctx.fillStyle = 'rgba(7, 17, 38, 0.86)';
      ctx.strokeStyle = badgeColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-boxW * 0.5, boxY, boxW, boxH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = badgeColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, boxY + boxH * 0.5 + 0.5);
      ctx.restore();
    }

    _ensureMaterCache(THEME) {
      if (this._materCache || typeof document === 'undefined') {
        return this._materCache;
      }

      const scale = 2;
      const size = this._materCacheSize;
      const half = size * 0.5;
      const canvas = document.createElement('canvas');
      canvas.width = size * scale;
      canvas.height = size * scale;
      const mctx = canvas.getContext('2d');
      if (!mctx) {
        return null;
      }

      mctx.scale(scale, scale);
      mctx.translate(half, half);

      const outerRadius = 232;
      const innerRadius = 208;

      // Drop shadow beneath astrolabe frame
      mctx.save();
      mctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
      mctx.shadowBlur = 28;
      mctx.strokeStyle = '#0c1c3d';
      mctx.lineWidth = outerRadius - innerRadius;
      mctx.beginPath();
      mctx.arc(0, 0, (outerRadius + innerRadius) * 0.5, 0, Math.PI * 2);
      mctx.stroke();
      mctx.restore();

      // Metallic cobalt-steel bezel gradient
      const bezel = mctx.createLinearGradient(
        -outerRadius,
        -outerRadius,
        outerRadius,
        outerRadius
      );
      bezel.addColorStop(0, '#3b527d');
      bezel.addColorStop(0.5, '#192b4f');
      bezel.addColorStop(1, '#2b4069');

      mctx.strokeStyle = bezel;
      mctx.lineWidth = outerRadius - innerRadius;
      mctx.beginPath();
      mctx.arc(0, 0, (outerRadius + innerRadius) * 0.5, 0, Math.PI * 2);
      mctx.stroke();

      // Crisp inner & outer metallic rims
      mctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
      mctx.lineWidth = 1.4;
      mctx.beginPath();
      mctx.arc(0, 0, outerRadius, 0, Math.PI * 2);
      mctx.stroke();

      mctx.strokeStyle = 'rgba(212, 166, 86, 0.45)';
      mctx.lineWidth = 1.2;
      mctx.beginPath();
      mctx.arc(0, 0, innerRadius, 0, Math.PI * 2);
      mctx.stroke();

      // Degree graduations around the mater ring
      for (let deg = 0; deg < 360; deg += 5) {
        const rad = ((deg - 90) * Math.PI) / 180;
        const isMajor = deg % 30 === 0;
        const isMid = deg % 15 === 0;
        const rInner = isMajor ? innerRadius + 2 : isMid ? innerRadius + 6 : innerRadius + 11;
        const rOuter = outerRadius - 3;

        mctx.strokeStyle = isMajor
          ? 'rgba(240, 201, 125, 0.75)'
          : 'rgba(148, 163, 184, 0.35)';
        mctx.lineWidth = isMajor ? 1.5 : 1;
        mctx.beginPath();
        mctx.moveTo(Math.cos(rad) * rInner, Math.sin(rad) * rInner);
        mctx.lineTo(Math.cos(rad) * rOuter, Math.sin(rad) * rOuter);
        mctx.stroke();
      }

      // Cardinal degree markings & gold anchor pins
      const cardinals = [
        { deg: 0, label: '0°' },
        { deg: 90, label: '90°' },
        { deg: 180, label: '180°' },
        { deg: 270, label: '270°' }
      ];
      mctx.font = '600 11px "Cascadia Code", "Consolas", monospace';
      mctx.textAlign = 'center';
      mctx.textBaseline = 'middle';

      cardinals.forEach(({ deg, label }) => {
        const rad = ((deg - 90) * Math.PI) / 180;
        const px = Math.cos(rad) * (outerRadius + 18);
        const py = Math.sin(rad) * (outerRadius + 18);
        mctx.fillStyle = THEME.SILVER_MUTED;
        mctx.fillText(label, px, py);

        const rx = Math.cos(rad) * (outerRadius - 2);
        const ry = Math.sin(rad) * (outerRadius - 2);
        mctx.fillStyle = THEME.GOLD_WARM;
        mctx.beginPath();
        mctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
        mctx.fill();
      });

      this._materCache = canvas;
      return canvas;
    }

    _drawMaterChassis(ctx, THEME, gameState) {
      const outerRadius = 232;
      const budget = gameState && gameState.budget;
      const budgetAlert = budget && budget.isExhausted && budget.feedbackTimer > 0;
      const cache = this._ensureMaterCache(THEME);

      if (cache) {
        const half = this._materCacheSize * 0.5;
        ctx.drawImage(cache, -half, -half, this._materCacheSize, this._materCacheSize);
      }

      if (budgetAlert) {
        ctx.strokeStyle = `rgba(248, 113, 113, ${(0.45 + budget.feedbackTimer * 0.5).toFixed(3)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, outerRadius, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    _drawTriangulationOverlay(ctx, gameState, time) {
      const triangulation = gameState && gameState.triangulation;
      const stars = triangulation && triangulation.referenceStars;
      if (!Array.isArray(stars) || stars.length < 3) {
        return;
      }

      const { THEME } = GAME_CONFIG;
      const starRadius = 258;
      const isValid = triangulation.status === 'VALID';
      const isInvalid = triangulation.status === 'INVALID' && triangulation.feedbackTimer > 0;

      const points = stars.map((star) => {
        const rad = ((star.bearing - 90) * Math.PI) / 180;
        return {
          star,
          rad,
          x: Math.cos(rad) * starRadius,
          y: Math.sin(rad) * starRadius
        };
      });

      ctx.save();

      // Celestial triangle connecting the 3+ identifiable star reference points
      ctx.beginPath();
      points.forEach((pt, idx) => {
        if (idx === 0) {
          ctx.moveTo(pt.x, pt.y);
        } else {
          ctx.lineTo(pt.x, pt.y);
        }
      });
      ctx.closePath();

      if (isValid) {
        const progress = typeof triangulation.lockAnimProgress === 'number'
          ? triangulation.lockAnimProgress
          : 1;
        ctx.fillStyle = `rgba(212, 166, 86, ${(0.08 * progress).toFixed(3)})`;
        ctx.fill();

        // Sequential luminous sweep around the star triangle edges
        ctx.strokeStyle = THEME.GOLD_BRIGHT;
        ctx.lineWidth = 2.2;
        ctx.shadowColor = THEME.GOLD_BRIGHT;
        ctx.shadowBlur = 16;

        const edgeCount = points.length;
        const scaled = progress * edgeCount;
        ctx.beginPath();
        for (let i = 0; i < edgeCount; i += 1) {
          const edgeFraction = Math.max(0, Math.min(1, scaled - i));
          if (edgeFraction <= 0) {
            break;
          }
          const a = points[i];
          const b = points[(i + 1) % edgeCount];
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(
            a.x + (b.x - a.x) * edgeFraction,
            a.y + (b.y - a.y) * edgeFraction
          );
        }
        ctx.stroke();
      } else if (isInvalid) {
        const alpha = 0.35 + 0.55 * triangulation.feedbackTimer;
        const jitterX = Math.sin(triangulation.feedbackTimer * Math.PI * 6) * 2.5;
        ctx.save();
        ctx.translate(jitterX, 0);
        ctx.strokeStyle = `rgba(248, 113, 113, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.shadowBlur = 0;

      // Star points and subtle astronomical labels around the sky aperture
      ctx.font = '600 11px "Cascadia Code", "Consolas", monospace';
      ctx.textBaseline = 'middle';

      points.forEach(({ star, rad, x, y }) => {
        const matched = Boolean(star.isMatched);
        const starColor = isInvalid
          ? '#f87171'
          : star.role === 'anchor'
            ? matched
              ? THEME.GOLD_BRIGHT
              : THEME.SILVER_LIGHT
            : star.linkedRingId === 'outer'
              ? THEME.GOLD_BRIGHT
              : THEME.COBALT_CYAN;

        ctx.fillStyle = starColor;
        ctx.beginPath();
        ctx.arc(x, y, matched || isValid ? 4.2 : 3.2, 0, Math.PI * 2);
        ctx.fill();

        if (matched || isValid) {
          const pulse = 7 + Math.sin(time * 3) * 1.2;
          ctx.strokeStyle = starColor;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(x, y, pulse, 0, Math.PI * 2);
          ctx.stroke();
        }

        const labelX = Math.cos(rad) * (starRadius + 16);
        const labelY = Math.sin(rad) * (starRadius + 16);
        ctx.textAlign = Math.cos(rad) > 0.2 ? 'left' : Math.cos(rad) < -0.2 ? 'right' : 'center';
        ctx.fillStyle = matched || isValid ? THEME.TEXT_PRIMARY : 'rgba(148, 163, 184, 0.78)';
        ctx.fillText(star.name, labelX, labelY);
      });

      ctx.restore();
    }

    _drawBearingBeacon(ctx, ring, chassisRadius, index, time) {
      const { THEME } = GAME_CONFIG;
      const rad = ((ring.targetBearing - 90) * Math.PI) / 180;
      const color = index === 0 ? THEME.GOLD_BRIGHT : THEME.COBALT_CYAN;

      if (!ring.isAligned) {
        // Faint sky reference glint outside the chassis (non-spoiling astronomical cue)
        const gx = Math.cos(rad) * (chassisRadius + 22);
        const gy = Math.sin(rad) * (chassisRadius + 22);
        const shimmer = 0.28 + 0.14 * Math.sin(time * 2 + index);

        ctx.save();
        ctx.fillStyle = index === 0
          ? `rgba(240, 201, 125, ${shimmer.toFixed(3)})`
          : `rgba(56, 189, 248, ${shimmer.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(gx, gy, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }

      // Exact-match lock beacon illuminated on the chassis rim
      const mx = Math.cos(rad) * (chassisRadius - 4);
      const my = Math.sin(rad) * (chassisRadius - 4);

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(rad + Math.PI * 0.5);

      ctx.shadowColor = color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(6.5, 0);
      ctx.lineTo(0, 10);
      ctx.lineTo(-6.5, 0);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    _drawAltitudeRing(
      ctx,
      {
        radius,
        bandWidth,
        angleDeg,
        isSelected,
        isHovered,
        isTremorTarget,
        isAligned,
        feedbackTimer,
        alignFlashTimer,
        lastDirection,
        accent,
        time
      }
    ) {
      const angleRad = ((angleDeg - 90) * Math.PI) / 180;

      ctx.save();

      // Tremor warning pulse around targeted altitude ring
      if (isTremorTarget) {
        const warnAlpha = 0.28 + 0.25 * Math.abs(Math.sin(time * 7));
        ctx.strokeStyle = `rgba(245, 158, 11, ${warnAlpha.toFixed(3)})`;
        ctx.lineWidth = bandWidth + 14;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Exact-alignment lock aura
      if (isAligned) {
        const alignAlpha = 0.34 + 0.08 * Math.sin(time * 3);
        ctx.strokeStyle =
          accent === GAME_CONFIG.THEME.GOLD_WARM
            ? `rgba(240, 201, 125, ${alignAlpha.toFixed(3)})`
            : `rgba(56, 189, 248, ${alignAlpha.toFixed(3)})`;
        ctx.lineWidth = bandWidth + 12;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (isSelected) {
        const glowAlpha = 0.25 + 0.1 * Math.sin(time * 2.2) + feedbackTimer * 0.22;
        ctx.strokeStyle = `rgba(96, 165, 250, ${Math.min(0.65, glowAlpha).toFixed(3)})`;
        ctx.lineWidth = bandWidth + 10;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (isHovered) {
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.18)';
        ctx.lineWidth = bandWidth + 8;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Expanding pulse ring when exact match is newly achieved
      if (alignFlashTimer > 0) {
        const expand = (1 - alignFlashTimer) * 20;
        ctx.strokeStyle = `rgba(240, 201, 125, ${(alignFlashTimer * 0.8).toFixed(3)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, radius + bandWidth * 0.5 + expand, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Sighting hairline / illuminated lock beam from center through the ring's bearing
      if (isAligned) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.shadowColor = accent;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(angleRad) * 228, Math.sin(angleRad) * 228);
        ctx.stroke();
        ctx.shadowBlur = 0;
      } else {
        ctx.strokeStyle =
          feedbackTimer > 0
            ? `rgba(240, 201, 125, ${(0.25 + feedbackTimer * 0.45).toFixed(3)})`
            : 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = feedbackTimer > 0 ? 1.5 : 1;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(angleRad) * (radius + 24), Math.sin(angleRad) * (radius + 24));
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.rotate(angleRad);

      // Metallic cobalt-alloy ring body
      const metalGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
      metalGrad.addColorStop(0, isAligned ? '#6f92cf' : '#5a77ab');
      metalGrad.addColorStop(0.45, isAligned ? '#234482' : '#1e3563');
      metalGrad.addColorStop(1, isAligned ? '#587bb8' : '#445f91');

      ctx.strokeStyle = metalGrad;
      ctx.lineWidth = bandWidth;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Rotational motion sweep arc feedback
      if (feedbackTimer > 0 && lastDirection !== 0) {
        const sweepSpan = (28 * Math.PI) / 180;
        const start = lastDirection > 0 ? -sweepSpan : 0;
        const end = lastDirection > 0 ? 0 : sweepSpan;
        ctx.strokeStyle = `rgba(56, 189, 248, ${(feedbackTimer * 0.65).toFixed(3)})`;
        ctx.lineWidth = bandWidth - 6;
        ctx.beginPath();
        ctx.arc(0, 0, radius, start, end);
        ctx.stroke();
      }

      // Outer and inner bevel strokes
      ctx.strokeStyle = isAligned
        ? accent
        : isSelected
          ? 'rgba(240, 201, 125, 0.78)'
          : isHovered
            ? 'rgba(148, 163, 184, 0.65)'
            : 'rgba(203, 213, 225, 0.42)';
      ctx.lineWidth = isAligned ? 1.8 : 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, radius + bandWidth * 0.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(4, 8, 20, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, radius - bandWidth * 0.5, 0, Math.PI * 2);
      ctx.stroke();

      // Ring graduation notches (every 15 deg matching step increments)
      for (let d = 0; d < 360; d += 15) {
        const isMajor = d % 30 === 0;
        const r = (d * Math.PI) / 180;
        ctx.strokeStyle = isMajor
          ? 'rgba(203, 213, 225, 0.48)'
          : 'rgba(148, 163, 184, 0.24)';
        ctx.lineWidth = isMajor ? 1.2 : 0.9;
        ctx.beginPath();
        ctx.moveTo(Math.cos(r) * (radius - (isMajor ? 6 : 4)), Math.sin(r) * (radius - (isMajor ? 6 : 4)));
        ctx.lineTo(Math.cos(r) * (radius + (isMajor ? 6 : 4)), Math.sin(r) * (radius + (isMajor ? 6 : 4)));
        ctx.stroke();
      }

      // Sightline Alignment Marker at local +X (0 deg in rotated frame)
      if (isAligned || feedbackTimer > 0) {
        ctx.shadowColor = accent;
        ctx.shadowBlur = isAligned ? 16 : 14 * feedbackTimer;
      }
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(radius + bandWidth * 0.5 + 9, 0);
      ctx.lineTo(radius + 2, -6.5);
      ctx.lineTo(radius - bandWidth * 0.5 - 5, 0);
      ctx.lineTo(radius + 2, 6.5);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.strokeStyle = '#040814';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.restore();
    }

    _drawPivotHub(ctx, THEME) {
      // Brass & cobalt central core
      const hubGrad = ctx.createRadialGradient(-8, -8, 4, 0, 0, 46);
      hubGrad.addColorStop(0, '#33528a');
      hubGrad.addColorStop(0.65, '#12244a');
      hubGrad.addColorStop(1, '#071024');

      ctx.fillStyle = hubGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 46, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = THEME.GOLD_WARM;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 46, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle inner brass ring
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.stroke();

      // Crosshairs inside core
      ctx.strokeStyle = 'rgba(212, 166, 86, 0.38)';
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.lineTo(24, 0);
      ctx.moveTo(0, -24);
      ctx.lineTo(0, 24);
      ctx.stroke();

      // Luminous cobalt jewel center
      const coreGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 14);
      coreGlow.addColorStop(0, '#bae6fd');
      coreGlow.addColorStop(0.45, '#3b82f6');
      coreGlow.addColorStop(1, '#0f2454');
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawPointerReticle(ctx, gameState) {
      const { pointer } = gameState;
      if (!pointer.isInside || pointer.x === null || pointer.y === null) {
        return;
      }

      const { THEME } = GAME_CONFIG;
      ctx.save();
      ctx.strokeStyle = pointer.isDown ? THEME.GOLD_WARM : THEME.COBALT_BRIGHT;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, pointer.isDown ? 10 : 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    _drawDustMotes(ctx, time) {
      for (let i = 0; i < this.dustMotes.length; i += 1) {
        const m = this.dustMotes[i];
        const yRange = this.height + 40;
        const rawY = m.y - time * m.speedY;
        const y = ((rawY % yRange) + yRange) % yRange - 20;
        const x = m.x + Math.sin(time * 0.7 + m.phase) * m.drift;
        const alpha = m.alpha * (0.55 + 0.45 * Math.sin(time * 1.3 + m.phase));

        ctx.fillStyle = m.isGold
          ? `rgba(240, 201, 125, ${alpha.toFixed(3)})`
          : `rgba(96, 165, 250, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawEndStateAtmosphere(ctx, gameState) {
      const { GAME_STATES } = namespace;
      if (gameState.status === GAME_STATES.VICTORY) {
        const bloom = ctx.createRadialGradient(
          this.centerX,
          this.centerY,
          40,
          this.centerX,
          this.centerY,
          360
        );
        bloom.addColorStop(0, 'rgba(240, 201, 125, 0.16)');
        bloom.addColorStop(0.6, 'rgba(56, 189, 248, 0.06)');
        bloom.addColorStop(1, 'rgba(4, 8, 20, 0)');
        ctx.fillStyle = bloom;
        ctx.fillRect(0, 0, this.width, this.height);
      } else if (gameState.status === GAME_STATES.GAME_OVER) {
        const vignette = ctx.createRadialGradient(
          this.centerX,
          this.centerY,
          180,
          this.centerX,
          this.centerY,
          this.width * 0.65
        );
        vignette.addColorStop(0, 'rgba(4, 8, 20, 0)');
        vignette.addColorStop(1, 'rgba(185, 28, 28, 0.22)');
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, this.width, this.height);
      }
    }

    _createDustMotes(count) {
      const motes = [];
      for (let i = 0; i < count; i += 1) {
        const seed = i + 211;
        // Keep motes near left/right cavern edges so center astrolabe stays crisp
        const onLeft = i % 2 === 0;
        const xBase = onLeft
          ? this._seeded(seed * 17.3) * 340
          : 940 + this._seeded(seed * 17.3) * 340;
        motes.push({
          x: xBase,
          y: this._seeded(seed * 31.7) * this.height,
          r: 0.9 + this._seeded(seed * 43.1) * 1.3,
          speedY: 7 + this._seeded(seed * 59.9) * 10,
          drift: 6 + this._seeded(seed * 71.3) * 10,
          alpha: 0.2 + this._seeded(seed * 83.7) * 0.28,
          phase: this._seeded(seed * 97.1) * Math.PI * 2,
          isGold: i % 5 === 0
        });
      }
      return motes;
    }

    _createShaftStars(count) {
      const stars = [];
      for (let i = 0; i < count; i += 1) {
        const seed = i + 41;
        const angle = this._seeded(seed * 11.7) * Math.PI * 2;
        const dist = 56 + this._seeded(seed * 23.3) * 185;
        stars.push({
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist,
          r: 0.7 + this._seeded(seed * 31.9) * 1.1,
          alpha: 0.3 + this._seeded(seed * 47.1) * 0.55,
          speed: 0.8 + this._seeded(seed * 61.3) * 1.6,
          phase: this._seeded(seed * 73.7) * Math.PI * 2,
          isGold: i % 5 === 0
        });
      }
      return stars;
    }

    _createMineralClusters() {
      return [
        {
          x: 118,
          y: 626,
          glowRadius: 72,
          phase: 0.4,
          shards: [
            { dx: -14, dy: 4, width: 12, height: 42, angle: -0.25 },
            { dx: 0, dy: 0, width: 16, height: 58, angle: 0.05 },
            { dx: 15, dy: 6, width: 11, height: 36, angle: 0.3 }
          ]
        },
        {
          x: 274,
          y: 654,
          glowRadius: 56,
          phase: 1.8,
          shards: [
            { dx: -8, dy: 2, width: 10, height: 34, angle: -0.2 },
            { dx: 7, dy: 0, width: 13, height: 44, angle: 0.16 }
          ]
        },
        {
          x: 1010,
          y: 652,
          glowRadius: 58,
          phase: 2.3,
          shards: [
            { dx: -8, dy: 1, width: 12, height: 42, angle: -0.18 },
            { dx: 9, dy: 3, width: 10, height: 32, angle: 0.24 }
          ]
        },
        {
          x: 1164,
          y: 624,
          glowRadius: 74,
          phase: 1.1,
          shards: [
            { dx: -14, dy: 5, width: 12, height: 38, angle: -0.28 },
            { dx: 0, dy: 0, width: 16, height: 60, angle: -0.04 },
            { dx: 14, dy: 4, width: 12, height: 42, angle: 0.25 }
          ]
        }
      ];
    }

    _seeded(value) {
      const x = Math.sin(value) * 43758.5453123;
      return x - Math.floor(x);
    }
  }

  namespace.StageRenderer = StageRenderer;
})(window.CobaltAstrolabe);
