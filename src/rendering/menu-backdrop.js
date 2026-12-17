'use strict';

(function registerMenuBackdrop(namespace) {
  const { GAME_CONFIG } = namespace;

  /**
   * Renders the animated underground cobalt mine and astronomical instrument
   * backdrop behind the Main Menu and menu sub-screens.
   */
  class MenuBackdrop {
    constructor() {
      this.width = GAME_CONFIG.LOGICAL_WIDTH;
      this.height = GAME_CONFIG.LOGICAL_HEIGHT;
      this.stars = this._createStarfield(95);
      this.particles = this._createParticles(42);
      this.crystalClusters = this._createCrystalClusters();
    }

    /**
     * Draws the full layered landing backdrop.
     * @param {CanvasRenderingContext2D} ctx
     * @param {import('../core/game-state').GameState} gameState
     */
    render(ctx, gameState) {
      const time = gameState.ambientSeconds;
      const pointer = gameState.pointer;
      const parallax = this._getParallaxOffset(pointer);

      this._drawCavernSky(ctx, time);
      this._drawStarfield(ctx, time, parallax);
      this._drawAstrolabeInstrument(ctx, time, parallax);
      this._drawCavernWalls(ctx, time);
      this._drawCobaltCrystals(ctx, time);
      this._drawCavernMist(ctx, time);

      if (gameState.settings.particlesEnabled) {
        this._drawParticles(ctx, time);
      }

      this._drawVignette(ctx);
    }

    _getParallaxOffset(pointer) {
      if (!pointer || !pointer.isInside || pointer.x === null || pointer.y === null) {
        return { x: 0, y: 0 };
      }
      const nx = (pointer.x / this.width - 0.5) * 2;
      const ny = (pointer.y / this.height - 0.5) * 2;
      return {
        x: nx * 8,
        y: ny * 5
      };
    }

    _drawCavernSky(ctx, time) {
      const { THEME } = GAME_CONFIG;
      const sky = ctx.createLinearGradient(0, 0, 0, this.height);
      sky.addColorStop(0, THEME.NAVY_ABYSS);
      sky.addColorStop(0.5, THEME.NAVY_DEEP);
      sky.addColorStop(0.84, THEME.NAVY_MID);
      sky.addColorStop(1, '#06132b');

      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, this.width, this.height);

      // Subtle subterranean cobalt luminescence rising from the mine depths
      const pulse = 0.88 + Math.sin(time * 0.8) * 0.12;
      const depthGlow = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.88,
        30,
        this.width * 0.5,
        this.height * 0.78,
        this.width * 0.56 * pulse
      );
      depthGlow.addColorStop(0, 'rgba(37, 99, 235, 0.28)');
      depthGlow.addColorStop(0.45, 'rgba(22, 53, 112, 0.18)');
      depthGlow.addColorStop(1, 'rgba(4, 8, 20, 0)');

      ctx.fillStyle = depthGlow;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    _drawStarfield(ctx, time, parallax) {
      const { THEME } = GAME_CONFIG;

      ctx.save();
      ctx.translate(parallax.x * 0.45, parallax.y * 0.45);

      for (let i = 0; i < this.stars.length; i += 1) {
        const star = this.stars[i];
        const twinkle = 0.45 + 0.55 * Math.sin(time * star.speed + star.phase);
        const alpha = star.baseAlpha * twinkle;

        ctx.fillStyle = star.isGold
          ? `rgba(240, 201, 125, ${alpha.toFixed(3)})`
          : star.isCobalt
            ? `rgba(96, 165, 250, ${alpha.toFixed(3)})`
            : `rgba(203, 213, 225, ${alpha.toFixed(3)})`;

        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fill();

        if (star.radius > 1.55) {
          ctx.strokeStyle = `rgba(203, 213, 225, ${(alpha * 0.35).toFixed(3)})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(star.x - 5, star.y);
          ctx.lineTo(star.x + 5, star.y);
          ctx.moveTo(star.x, star.y - 5);
          ctx.lineTo(star.x, star.y + 5);
          ctx.stroke();
        }
      }

      // Faint celestial constellation lines in the upper vault
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(270, 120);
      ctx.lineTo(355, 168);
      ctx.lineTo(445, 132);
      ctx.moveTo(855, 118);
      ctx.lineTo(942, 162);
      ctx.lineTo(1018, 128);
      ctx.stroke();

      // Constellation anchor nodes
      ctx.fillStyle = THEME.GOLD_WARM;
      [
        [270, 120],
        [355, 168],
        [445, 132],
        [855, 118],
        [942, 162],
        [1018, 128]
      ].forEach(([nx, ny]) => {
        ctx.beginPath();
        ctx.arc(nx, ny, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
    }

    _drawAstrolabeInstrument(ctx, time, parallax) {
      const { THEME } = GAME_CONFIG;
      const cx = this.width * 0.5 + parallax.x;
      const cy = this.height * 0.5 + parallax.y;

      ctx.save();
      ctx.translate(cx, cy);

      // Soft cobalt aura behind the central astrolabe
      const halo = ctx.createRadialGradient(0, 0, 80, 0, 0, 340);
      halo.addColorStop(0, 'rgba(37, 99, 235, 0.14)');
      halo.addColorStop(0.6, 'rgba(56, 189, 248, 0.05)');
      halo.addColorStop(1, 'rgba(4, 8, 20, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 340, 0, Math.PI * 2);
      ctx.fill();

      // Outer graduated warm-gold meridian ring
      ctx.save();
      ctx.rotate(time * 0.045);
      ctx.strokeStyle = 'rgba(212, 166, 86, 0.32)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 295, 0, Math.PI * 2);
      ctx.stroke();

      for (let deg = 0; deg < 360; deg += 5) {
        const rad = (deg * Math.PI) / 180;
        const isMajor = deg % 30 === 0;
        const isMid = deg % 15 === 0;
        const inner = isMajor ? 279 : isMid ? 285 : 290;
        ctx.strokeStyle = isMajor
          ? 'rgba(240, 201, 125, 0.45)'
          : 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = isMajor ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
        ctx.lineTo(Math.cos(rad) * 295, Math.sin(rad) * 295);
        ctx.stroke();
      }
      ctx.restore();

      // Counter-rotating muted silver ecliptic ring & orbital nodes
      ctx.save();
      ctx.rotate(-time * 0.075);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 242, 0, Math.PI * 2);
      ctx.stroke();

      // Offset astronomical rete circle
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.24)';
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(24, -14, 186, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Warm gold planetary markers on the ecliptic ring
      [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((angle) => {
        const px = Math.cos(angle) * 242;
        const py = Math.sin(angle) * 242;
        ctx.fillStyle = THEME.GOLD_WARM;
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(240, 201, 125, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px, py, 8, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.restore();

      // Inner cobalt arc ring
      ctx.save();
      ctx.rotate(time * 0.11);
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.34)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i += 1) {
        const start = i * (Math.PI / 2) + 0.18;
        const end = start + Math.PI / 2 - 0.36;
        ctx.beginPath();
        ctx.arc(0, 0, 198, start, end);
        ctx.stroke();
      }
      ctx.restore();

      // Subtle axis crosshairs
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-340, 0);
      ctx.lineTo(340, 0);
      ctx.moveTo(0, -330);
      ctx.lineTo(0, 330);
      ctx.stroke();

      ctx.restore();
    }

    _drawCavernWalls(ctx, time) {
      // Distant mid-ground mine ridges
      ctx.fillStyle = '#050d1e';
      ctx.beginPath();
      ctx.moveTo(0, this.height);
      ctx.lineTo(0, 520);
      ctx.lineTo(130, 560);
      ctx.lineTo(270, 505);
      ctx.lineTo(420, 585);
      ctx.lineTo(620, 610);
      ctx.lineTo(830, 580);
      ctx.lineTo(990, 515);
      ctx.lineTo(1140, 555);
      ctx.lineTo(this.width, 500);
      ctx.lineTo(this.width, this.height);
      ctx.closePath();
      ctx.fill();

      // Foreground jagged cavern floor
      ctx.fillStyle = '#030712';
      ctx.beginPath();
      ctx.moveTo(0, this.height);
      ctx.lineTo(0, 575);
      ctx.lineTo(95, 615);
      ctx.lineTo(215, 570);
      ctx.lineTo(345, 648);
      ctx.lineTo(525, 672);
      ctx.lineTo(755, 672);
      ctx.lineTo(935, 644);
      ctx.lineTo(1065, 578);
      ctx.lineTo(1185, 618);
      ctx.lineTo(this.width, 565);
      ctx.lineTo(this.width, this.height);
      ctx.closePath();
      ctx.fill();

      // Upper cavern arch & stalactites framing the celestial rift
      ctx.fillStyle = '#030712';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(this.width, 0);
      ctx.lineTo(this.width, 195);
      ctx.lineTo(1195, 132);
      ctx.lineTo(1135, 178);
      ctx.lineTo(1055, 86);
      ctx.lineTo(955, 108);
      ctx.lineTo(845, 42);
      ctx.lineTo(715, 54);
      ctx.lineTo(640, 22);
      ctx.lineTo(545, 52);
      ctx.lineTo(420, 38);
      ctx.lineTo(315, 105);
      ctx.lineTo(220, 82);
      ctx.lineTo(145, 172);
      ctx.lineTo(75, 128);
      ctx.lineTo(0, 205);
      ctx.closePath();
      ctx.fill();

      // Subtle glowing cobalt mineral veins etched along the lower mine rock
      const veinAlpha = 0.24 + 0.1 * Math.sin(time * 1.4);
      ctx.strokeStyle = `rgba(56, 189, 248, ${veinAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(78, 635);
      ctx.lineTo(145, 658);
      ctx.lineTo(220, 646);
      ctx.moveTo(1060, 642);
      ctx.lineTo(1138, 658);
      ctx.lineTo(1210, 632);
      ctx.stroke();
    }

    _drawCobaltCrystals(ctx, time) {
      for (let i = 0; i < this.crystalClusters.length; i += 1) {
        const cluster = this.crystalClusters[i];
        const pulse = 0.72 + 0.28 * Math.sin(time * 1.6 + cluster.phase);

        // Ambient glow behind crystal cluster
        const glow = ctx.createRadialGradient(
          cluster.x,
          cluster.y - 18,
          4,
          cluster.x,
          cluster.y - 18,
          cluster.glowRadius * pulse
        );
        glow.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
        glow.addColorStop(0.5, 'rgba(37, 99, 235, 0.15)');
        glow.addColorStop(1, 'rgba(4, 8, 20, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cluster.x, cluster.y - 18, cluster.glowRadius, 0, Math.PI * 2);
        ctx.fill();

        for (let s = 0; s < cluster.shards.length; s += 1) {
          const shard = cluster.shards[s];
          ctx.save();
          ctx.translate(cluster.x + shard.dx, cluster.y + shard.dy);
          ctx.rotate(shard.angle);

          // Crystal body
          const grad = ctx.createLinearGradient(0, -shard.height, 0, 0);
          grad.addColorStop(0, '#7dd3fc');
          grad.addColorStop(0.35, '#3b82f6');
          grad.addColorStop(1, '#102a63');

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(0, -shard.height);
          ctx.lineTo(shard.width * 0.55, -shard.height * 0.65);
          ctx.lineTo(shard.width * 0.45, 0);
          ctx.lineTo(-shard.width * 0.45, 0);
          ctx.lineTo(-shard.width * 0.55, -shard.height * 0.65);
          ctx.closePath();
          ctx.fill();

          // Highlight facet edge
          ctx.strokeStyle = `rgba(224, 242, 254, ${(0.45 * pulse).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, -shard.height);
          ctx.lineTo(0, 0);
          ctx.stroke();

          ctx.restore();
        }
      }
    }

    _drawCavernMist(ctx, time) {
      const drift = Math.sin(time * 0.35) * 45;
      const mist = ctx.createLinearGradient(0, this.height * 0.62, 0, this.height);
      mist.addColorStop(0, 'rgba(12, 28, 61, 0)');
      mist.addColorStop(0.65, 'rgba(22, 53, 112, 0.14)');
      mist.addColorStop(1, 'rgba(4, 8, 20, 0.5)');

      ctx.save();
      ctx.translate(drift, 0);
      ctx.fillStyle = mist;
      ctx.fillRect(-60, this.height * 0.62, this.width + 120, this.height * 0.38);
      ctx.restore();
    }

    _drawParticles(ctx, time) {
      for (let i = 0; i < this.particles.length; i += 1) {
        const p = this.particles[i];
        const yRange = this.height + 60;
        const rawY = p.y - time * p.speedY;
        const y = ((rawY % yRange) + yRange) % yRange - 30;
        const x = p.x + Math.sin(time * p.driftSpeed + p.phase) * p.driftAmp;
        const flicker = 0.5 + 0.5 * Math.sin(time * p.pulseSpeed + p.phase);
        const alpha = p.alpha * flicker;

        const glow = ctx.createRadialGradient(x, y, 0, x, y, p.radius * 4.2);
        glow.addColorStop(
          0,
          p.isGold
            ? `rgba(240, 201, 125, ${alpha.toFixed(3)})`
            : `rgba(56, 189, 248, ${alpha.toFixed(3)})`
        );
        glow.addColorStop(1, 'rgba(4, 8, 20, 0)');

        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, p.radius * 4.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = p.isGold
          ? `rgba(254, 243, 199, ${Math.min(1, alpha * 1.4).toFixed(3)})`
          : `rgba(186, 230, 253, ${Math.min(1, alpha * 1.4).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawVignette(ctx) {
      const vignette = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.5,
        this.width * 0.25,
        this.width * 0.5,
        this.height * 0.5,
        this.width * 0.72
      );
      vignette.addColorStop(0, 'rgba(4, 8, 20, 0)');
      vignette.addColorStop(1, 'rgba(2, 5, 14, 0.65)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    _createStarfield(count) {
      const stars = [];
      for (let i = 0; i < count; i += 1) {
        const seed = i + 1;
        stars.push({
          x: this._seeded(seed * 13.37) * this.width,
          y: this._seeded(seed * 29.71) * (this.height * 0.68),
          radius: 0.7 + this._seeded(seed * 41.13) * 1.25,
          baseAlpha: 0.35 + this._seeded(seed * 53.91) * 0.55,
          speed: 0.8 + this._seeded(seed * 67.43) * 2.1,
          phase: this._seeded(seed * 83.17) * Math.PI * 2,
          isGold: i % 9 === 0,
          isCobalt: i % 4 === 0
        });
      }
      return stars;
    }

    _createParticles(count) {
      const particles = [];
      for (let i = 0; i < count; i += 1) {
        const seed = i + 101;
        particles.push({
          x: this._seeded(seed * 19.31) * this.width,
          y: this._seeded(seed * 37.97) * this.height,
          radius: 1.1 + this._seeded(seed * 47.59) * 1.8,
          speedY: 12 + this._seeded(seed * 61.11) * 20,
          driftAmp: 10 + this._seeded(seed * 73.23) * 18,
          driftSpeed: 0.5 + this._seeded(seed * 89.41) * 0.9,
          pulseSpeed: 1.2 + this._seeded(seed * 97.13) * 2.0,
          alpha: 0.35 + this._seeded(seed * 107.7) * 0.5,
          phase: this._seeded(seed * 127.3) * Math.PI * 2,
          isGold: i % 6 === 0
        });
      }
      return particles;
    }

    _createCrystalClusters() {
      return [
        {
          x: 112,
          y: 620,
          glowRadius: 85,
          phase: 0.3,
          shards: [
            { dx: -16, dy: 4, width: 14, height: 52, angle: -0.26 },
            { dx: 0, dy: 0, width: 18, height: 74, angle: 0.04 },
            { dx: 18, dy: 6, width: 13, height: 46, angle: 0.32 }
          ]
        },
        {
          x: 245,
          y: 604,
          glowRadius: 68,
          phase: 1.7,
          shards: [
            { dx: -10, dy: 4, width: 11, height: 42, angle: -0.18 },
            { dx: 6, dy: 0, width: 15, height: 58, angle: 0.16 }
          ]
        },
        {
          x: 1052,
          y: 606,
          glowRadius: 72,
          phase: 2.5,
          shards: [
            { dx: -12, dy: 3, width: 14, height: 54, angle: -0.2 },
            { dx: 8, dy: 1, width: 12, height: 40, angle: 0.25 }
          ]
        },
        {
          x: 1172,
          y: 624,
          glowRadius: 90,
          phase: 0.9,
          shards: [
            { dx: -18, dy: 6, width: 14, height: 48, angle: -0.3 },
            { dx: 0, dy: 0, width: 19, height: 76, angle: -0.04 },
            { dx: 18, dy: 4, width: 14, height: 54, angle: 0.26 }
          ]
        }
      ];
    }

    _seeded(value) {
      const x = Math.sin(value) * 43758.5453123;
      return x - Math.floor(x);
    }
  }

  namespace.MenuBackdrop = MenuBackdrop;
})(window.CobaltAstrolabe);
