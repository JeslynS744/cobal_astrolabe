'use strict';

(function registerAudioSystem(namespace) {
  /**
   * Lightweight Web Audio API manager for ambient subterranean music and SFX.
   * Safe no-op in headless/Node environments without AudioContext.
   */
  class AudioSystem {
    constructor() {
      this.ctx = null;
      this.musicGain = null;
      this.musicOscillators = [];
      this.settings = {
        audioEnabled: true,
        musicVolume: 55,
        sfxVolume: 80
      };
    }

    /**
     * Applies updated audio settings and adjusts ambient music gain live.
     * @param {object} settings
     */
    applySettings(settings) {
      if (!settings) {
        return;
      }
      this.settings = {
        audioEnabled: settings.audioEnabled !== false,
        musicVolume: Number.isFinite(settings.musicVolume) ? settings.musicVolume : 55,
        sfxVolume: Number.isFinite(settings.sfxVolume) ? settings.sfxVolume : 80
      };

      if (this.musicGain && this.ctx) {
        const gainVal = this.settings.audioEnabled
          ? (this.settings.musicVolume / 100) * 0.055
          : 0;
        this.musicGain.gain.setTargetAtTime(gainVal, this.ctx.currentTime, 0.08);
      }
    }

    /**
     * Unlocks AudioContext on first user interaction and starts subtle cavern drone.
     */
    unlock() {
      if (typeof window === 'undefined') {
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        return;
      }

      if (!this.ctx) {
        try {
          this.ctx = new AudioCtx();
          this._startAmbientMusic();
        } catch (_err) {
          this.ctx = null;
          return;
        }
      }

      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    _startAmbientMusic() {
      if (!this.ctx || this.musicOscillators.length > 0) {
        return;
      }

      this.musicGain = this.ctx.createGain();
      const gainVal = this.settings.audioEnabled
        ? (this.settings.musicVolume / 100) * 0.055
        : 0;
      this.musicGain.gain.value = gainVal;
      this.musicGain.connect(this.ctx.destination);

      // Subtle cobalt-cavern harmonic fifth chord (D2 + A2)
      [73.42, 110.0].forEach((freq) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        osc.connect(this.musicGain);
        osc.start();
        this.musicOscillators.push(osc);
      });
    }

    playRotate() {
      this._playTone(330, 0.06, 'triangle', 0.14);
    }

    playMatch() {
      this._playTone(587.33, 0.16, 'sine', 0.22);
    }

    playVictory() {
      this._playTone(523.25, 0.14, 'sine', 0.22, 0);
      this._playTone(659.25, 0.16, 'sine', 0.22, 0.09);
      this._playTone(783.99, 0.26, 'sine', 0.24, 0.18);
    }

    playError() {
      this._playTone(170, 0.16, 'sawtooth', 0.12);
    }

    _playTone(freq, duration, type, baseGain, delaySeconds = 0) {
      if (!this.settings.audioEnabled || this.settings.sfxVolume <= 0) {
        return;
      }
      this.unlock();
      if (!this.ctx) {
        return;
      }

      try {
        const now = this.ctx.currentTime + delaySeconds;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const vol = (this.settings.sfxVolume / 100) * baseGain;

        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
      } catch (_err) {
        // Ignore audio errors safely
      }
    }
  }

  namespace.AudioSystem = AudioSystem;
})((typeof window !== 'undefined' ? window : globalThis).CobaltAstrolabe);
