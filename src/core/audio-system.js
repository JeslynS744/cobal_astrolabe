'use strict';

(function registerAudioSystem(namespace) {
  const MUSIC_CHORD_TONES = [
    { freq: 146.83, type: 'triangle', gain: 0.14, detune: -3 },
    { freq: 220.0, type: 'sine', gain: 0.12, detune: 3 },
    { freq: 293.66, type: 'sine', gain: 0.08, detune: -2 },
    { freq: 349.23, type: 'sine', gain: 0.055, detune: 4 }
  ];

  const MUSIC_ARPEGGIO_NOTES = [
    293.66, // D4
    440.0,  // A4
    349.23, // F4
    523.25, // C5
    329.63, // E4
    440.0,  // A4
    392.0,  // G4
    293.66  // D4
  ];

  class AudioSystem {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.musicFilter = null;
      this.musicOscillators = [];
      this.musicIntervalId = null;
      this.musicStepIndex = 0;
      this.pendingCallbacks = [];
      this.resumePromise = null;
      this.settings = {
        audioEnabled: true,
        musicVolume: 55,
        sfxVolume: 80
      };
    }

    isMuted() {
      return this.settings.audioEnabled === false;
    }

    _clampVolume(value, fallback) {
      const num = Number(value);
      if (!Number.isFinite(num)) {
        return fallback;
      }
      return Math.max(0, Math.min(100, num));
    }

    _ensureContext() {
      if (this.ctx) {
        return this.ctx;
      }

      if (typeof window === 'undefined') {
        return null;
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }

      try {
        const ctx = new AudioCtx();
        const masterGain = ctx.createGain();
        const musicGain = ctx.createGain();
        const sfxGain = ctx.createGain();
        const musicFilter = ctx.createBiquadFilter();

        musicFilter.type = 'lowpass';
        musicFilter.frequency.setValueAtTime(1050, ctx.currentTime);
        musicFilter.Q.setValueAtTime(0.7, ctx.currentTime);

        musicFilter.connect(musicGain);
        musicGain.connect(masterGain);
        sfxGain.connect(masterGain);
        masterGain.connect(ctx.destination);

        this.ctx = ctx;
        this.masterGain = masterGain;
        this.musicGain = musicGain;
        this.sfxGain = sfxGain;
        this.musicFilter = musicFilter;

        this._syncGainNodes();
        return this.ctx;
      } catch (_err) {
        return null;
      }
    }

    _syncGainNodes() {
      if (!this.ctx) {
        return;
      }
      const now = this.ctx.currentTime;
      const masterLevel = this.isMuted() ? 0.0 : 1.0;
      const musicLevel = (this.settings.musicVolume / 100) * 0.42;
      const sfxLevel = this.settings.sfxVolume / 100;

      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(masterLevel, now, 0.03);
      }
      if (this.musicGain) {
        this.musicGain.gain.setTargetAtTime(musicLevel, now, 0.08);
      }
      if (this.sfxGain) {
        this.sfxGain.gain.setTargetAtTime(sfxLevel, now, 0.02);
      }
    }

    _flushPending() {
      if (!this.ctx || this.ctx.state !== 'running' || this.pendingCallbacks.length === 0) {
        return;
      }
      const queued = this.pendingCallbacks.splice(0, this.pendingCallbacks.length);
      for (const fn of queued) {
        try {
          fn(this.ctx);
        } catch (_err) {
          // Ignore audio callback errors so gameplay is never disrupted.
        }
      }
    }

    _withRunningContext(fn) {
      const ctx = this._ensureContext();
      if (!ctx) {
        return;
      }

      if (ctx.state === 'running') {
        fn(ctx);
        return;
      }

      if (typeof ctx.resume === 'function') {
        if (this.pendingCallbacks.length < 16) {
          this.pendingCallbacks.push(fn);
        }
        if (!this.resumePromise) {
          this.resumePromise = ctx.resume()
            .then(() => {
              this.resumePromise = null;
              this._syncGainNodes();
              this._startAmbientMusic();
              this._flushPending();
            })
            .catch(() => {
              this.resumePromise = null;
              this.pendingCallbacks = [];
            });
        }
      }
    }

    applySettings(settings) {
      if (!settings) {
        return;
      }
      this.settings = {
        audioEnabled: settings.audioEnabled !== false,
        musicVolume: this._clampVolume(settings.musicVolume, 55),
        sfxVolume: this._clampVolume(settings.sfxVolume, 80)
      };

      this._syncGainNodes();

      if (this.ctx && this.ctx.state === 'running') {
        this._startAmbientMusic();
      }
    }

    unlock() {
      const ctx = this._ensureContext();
      if (!ctx) {
        return;
      }

      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        if (!this.resumePromise) {
          this.resumePromise = ctx.resume()
            .then(() => {
              this.resumePromise = null;
              this._syncGainNodes();
              this._startAmbientMusic();
              this._flushPending();
            })
            .catch(() => {
              this.resumePromise = null;
            });
        }
        return;
      }

      this._syncGainNodes();
      this._startAmbientMusic();
      this._flushPending();
    }

    _startAmbientMusic() {
      if (!this.ctx || !this.musicFilter || !this.musicGain) {
        return;
      }
      if (this.ctx.state !== 'running') {
        return;
      }

      if (this.musicOscillators.length === 0) {
        const now = this.ctx.currentTime;
        for (const tone of MUSIC_CHORD_TONES) {
          const osc = this.ctx.createOscillator();
          const voiceGain = this.ctx.createGain();
          osc.type = tone.type;
          osc.frequency.setValueAtTime(tone.freq, now);
          if (osc.detune) {
            osc.detune.setValueAtTime(tone.detune, now);
          }
          voiceGain.gain.setValueAtTime(0.0001, now);
          voiceGain.gain.linearRampToValueAtTime(tone.gain, now + 0.8);

          osc.connect(voiceGain);
          voiceGain.connect(this.musicFilter);
          osc.start(now);

          this.musicOscillators.push(osc);
        }
      }

      if (!this.musicIntervalId && typeof window !== 'undefined' && typeof window.setInterval === 'function') {
        this._playMusicArpeggioNote();
        this.musicIntervalId = window.setInterval(() => {
          this._playMusicArpeggioNote();
        }, 1050);
      }
    }

    _playMusicArpeggioNote() {
      if (!this.ctx || this.ctx.state !== 'running' || !this.musicFilter) {
        return;
      }
      if (this.isMuted() || this.settings.musicVolume <= 0) {
        return;
      }

      const freq = MUSIC_ARPEGGIO_NOTES[this.musicStepIndex % MUSIC_ARPEGGIO_NOTES.length];
      this.musicStepIndex += 1;

      const now = this.ctx.currentTime + 0.01;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.11, now + 0.08);
      env.gain.exponentialRampToValueAtTime(0.0005, now + 0.92);

      osc.connect(env);
      env.connect(this.musicFilter);
      osc.start(now);
      osc.stop(now + 0.95);
    }

    playUiClick() {
      this._playTone(620, 0.045, 'triangle', 0.16, 0, 740);
    }

    playSfxPreview() {
      this._playTone(587.33, 0.09, 'triangle', 0.24, 0, 659.25);
      this._playTone(880.0, 0.14, 'sine', 0.2, 0.06);
    }

    playRotate() {
      this._playTone(340, 0.065, 'triangle', 0.26, 0, 420);
    }

    playMatch() {
      this._playTone(587.33, 0.14, 'triangle', 0.3, 0);
      this._playTone(880.0, 0.2, 'sine', 0.28, 0.075);
    }

    playIncorrectAlignment() {
      this._playTone(210, 0.14, 'sawtooth', 0.18, 0, 175);
      this._playTone(165, 0.18, 'triangle', 0.2, 0.09, 140);
    }

    playError() {
      this.playIncorrectAlignment();
    }

    playTremorWarning() {
      this._playTone(260, 0.12, 'sawtooth', 0.18, 0);
      this._playTone(220, 0.14, 'sawtooth', 0.18, 0.14);
    }

    playTremorImpact() {
      this._playTone(115, 0.26, 'sawtooth', 0.28, 0, 72);
      this._playTone(155, 0.22, 'triangle', 0.22, 0.04, 96);
    }

    playVictory() {
      this._playTone(440.0, 0.16, 'triangle', 0.3, 0);
      this._playTone(554.37, 0.16, 'triangle', 0.3, 0.1);
      this._playTone(659.25, 0.22, 'sine', 0.32, 0.2);
      this._playTone(880.0, 0.32, 'sine', 0.34, 0.3);
    }

    playGameOver() {
      this._playTone(293.66, 0.18, 'triangle', 0.28, 0);
      this._playTone(233.08, 0.2, 'triangle', 0.26, 0.14);
      this._playTone(164.81, 0.34, 'sawtooth', 0.2, 0.28, 130.81);
    }

    _playTone(freq, duration, type, baseGain, delaySeconds = 0, endFreq = null) {
      if (this.isMuted() || this.settings.sfxVolume <= 0) {
        return;
      }

      this._withRunningContext((ctx) => {
        if (this.isMuted() || this.settings.sfxVolume <= 0 || !this.sfxGain) {
          return;
        }

        const startAt = ctx.currentTime + 0.008 + delaySeconds;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();

        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, startAt);
        if (endFreq !== null && Number.isFinite(endFreq)) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startAt + duration);
        }

        env.gain.setValueAtTime(0.0001, startAt);
        env.gain.linearRampToValueAtTime(baseGain, startAt + Math.min(0.015, duration * 0.25));
        env.gain.exponentialRampToValueAtTime(0.0005, startAt + duration);

        osc.connect(env);
        env.connect(this.sfxGain);
        osc.start(startAt);
        osc.stop(startAt + duration + 0.02);
      });
    }

    destroy() {
      if (this.musicIntervalId && typeof window !== 'undefined' && typeof window.clearInterval === 'function') {
        window.clearInterval(this.musicIntervalId);
      }
      this.musicIntervalId = null;

      for (const osc of this.musicOscillators) {
        try {
          osc.stop();
          osc.disconnect();
        } catch (_err) {
          // Ignore stop errors on already stopped oscillators.
        }
      }
      this.musicOscillators = [];
      this.pendingCallbacks = [];
      this.resumePromise = null;

      if (this.ctx && typeof this.ctx.close === 'function') {
        this.ctx.close().catch(() => {});
      }
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.musicFilter = null;
    }
  }

  namespace.AudioSystem = AudioSystem;
})((typeof window !== 'undefined' ? window : globalThis).CobaltAstrolabe);
