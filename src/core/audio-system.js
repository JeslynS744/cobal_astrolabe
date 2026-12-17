'use strict';

(function registerAudioSystem(namespace) {
  /**
   * Lightweight Web Audio API manager for ambient subterranean music and SFX.
   * Supports mute toggling, music volume, and SFX volume safely across environments.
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
     * Returns true when audio is currently muted.
     * @returns {boolean}
     */
    isMuted() {
      return this.settings.audioEnabled === false;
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

    /** Crisp mechanical astrolabe ring click. */
    playRotate() {
      this._playTone(320, 0.05, 'triangle', 0.13, 0);
      this._playTone(480, 0.035, 'sine', 0.07, 0.015);
    }

    /** Resonant harmonic chime on exact ring alignment. */
    playMatch() {
      this._playTone(587.33, 0.14, 'sine', 0.18, 0);
      this._playTone(880.0, 0.22, 'sine', 0.18, 0.07);
    }

    /** Muted low double-thud when triangulation fails or alignment misses. */
    playIncorrectAlignment() {
      this._playTone(196, 0.11, 'triangle', 0.16, 0);
      this._playTone(146.83, 0.18, 'triangle', 0.15, 0.09);
    }

    /** Alias for backwards compatibility. */
    playError() {
      this.playIncorrectAlignment();
    }

    /** Subterranean warning pulse before magnetic tremor impact. */
    playTremorWarning() {
      this._playTone(233.08, 0.12, 'sine', 0.16, 0);
      this._playTone(293.66, 0.16, 'sine', 0.16, 0.14);
    }

    /** Deep seismic resonance on tremor impact. */
    playTremorImpact() {
      this._playTone(98.0, 0.28, 'triangle', 0.22, 0);
      this._playTone(65.41, 0.36, 'sine', 0.22, 0.04);
    }

    /** Celestial triumph arpeggio on puzzle completion. */
    playVictory() {
      this._playTone(523.25, 0.14, 'sine', 0.2, 0);
      this._playTone(659.25, 0.15, 'sine', 0.2, 0.09);
      this._playTone(783.99, 0.18, 'sine', 0.2, 0.18);
      this._playTone(1046.5, 0.32, 'sine', 0.22, 0.27);
    }

    /** Descending minor cadence on failure (budget exhausted or dawn reached). */
    playGameOver() {
      this._playTone(329.63, 0.16, 'triangle', 0.18, 0);
      this._playTone(261.63, 0.18, 'triangle', 0.18, 0.14);
      this._playTone(196.0, 0.32, 'sine', 0.2, 0.28);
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
