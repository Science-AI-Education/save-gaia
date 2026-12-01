/**
 * Terra Guard: Island Rescue - Procedural Web Audio SFX Engine
 * 100% native Web Audio API procedural synthesis with ZERO external audio assets.
 * 
 * Features:
 *  - Master volume control & DynamicsCompressor node pipeline to prevent clipping
 *  - Autoplay policy gesture unlock & graceful headless fallback
 *  - Bouncy chibi footsteps (playFootstep / playStep) with alternating cadence
 *  - Heavy rock scraping friction (playPushStone) with dual-layer rumble & noise
 *  - Obstacle / boundary collision thud (playBump)
 *  - Ambient dynamic wildfire crackle loop (startFireCrackle, updateFireCrackle, stopFireCrackle)
 *  - Rock-on-fire smothering thud-hiss (playSmother / playExtinguish)
 *  - Tactile UI click for HUD buttons (playUIClick)
 *  - Playful reverse sweep (playUndo)
 *  - Triumphant major-chord fanfare (playWin / playWinFanfare)
 *  - Educational typewriter text blip (playTextChirp)
 *  - Memory discipline: automatic disconnect on sound completion
 */

export class SoundFX {
  constructor() {
    this.ctx = null;
    this._muted = false;
    this.masterGain = null;
    this.compressor = null;
    this.masterVolume = 0.85;
    this.stepCadence = 0;

    // Ambient crackle state
    this.crackleSource = null;
    this.crackleGain = null;
    this.crackleFilter = null;
    this.crackleActive = false;
    this.crackleCount = 0;
    this._crackleBuffer = null;
    this._unlocked = false;
    this._listenersBound = false;
  }

  /**
   * Safe getter for platform AudioContext constructor
   */
  _getAudioContextClass() {
    if (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
      return window.AudioContext || window.webkitAudioContext;
    }
    if (typeof globalThis !== 'undefined' && (globalThis.AudioContext || globalThis.webkitAudioContext)) {
      return globalThis.AudioContext || globalThis.webkitAudioContext;
    }
    return null;
  }

  /**
   * Initialize AudioContext and master audio pipeline
   */
  init() {
    if (!this.ctx) {
      const AudioCtx = this._getAudioContextClass();
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
        } catch (e) {
          return;
        }
      }
    }

    if (this.ctx && !this.masterGain) {
      try {
        const now = this.ctx.currentTime || 0;
        // Dynamics compressor to tame sudden transients and prevent clipping
        if (typeof this.ctx.createDynamicsCompressor === 'function') {
          this.compressor = this.ctx.createDynamicsCompressor();
          this.compressor.threshold.setValueAtTime(-18, now);
          this.compressor.knee.setValueAtTime(12, now);
          this.compressor.ratio.setValueAtTime(4, now);
          this.compressor.attack.setValueAtTime(0.003, now);
          this.compressor.release.setValueAtTime(0.25, now);
          this.compressor.connect(this.ctx.destination);
        }

        // Master gain node
        if (typeof this.ctx.createGain === 'function') {
          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.setValueAtTime(this._muted ? 0 : this.masterVolume, now);
          if (this.compressor) {
            this.masterGain.connect(this.compressor);
          } else {
            this.masterGain.connect(this.ctx.destination);
          }
        }
      } catch (e) {
        // Fallback for minimal mock environments
        if (typeof this.ctx.createGain === 'function' && !this.masterGain) {
          try {
            this.masterGain = this.ctx.createGain();
            this.masterGain.connect(this.ctx.destination);
          } catch (err) {}
        }
      }
    }

    if (this.ctx && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
      try {
        const resumePromise = this.ctx.resume();
        if (resumePromise && typeof resumePromise.catch === 'function') {
          resumePromise.catch(() => {});
        }
      } catch (e) {}
    }

    this._bindUnlockEvents();
  }

  /**
   * Bind first-user-gesture unlock listeners for mobile / browser autoplay policies
   */
  _bindUnlockEvents() {
    if (this._listenersBound || typeof window === 'undefined' || typeof document === 'undefined') return;
    this._listenersBound = true;

    const unlockHandler = () => {
      this.unlockAudio();
      if (this.ctx && this.ctx.state === 'running') {
        this._unlocked = true;
        const events = ['pointerdown', 'keydown', 'touchstart', 'mousedown'];
        events.forEach(evt => {
          try {
            window.removeEventListener(evt, unlockHandler, true);
            document.removeEventListener(evt, unlockHandler, true);
          } catch (e) {}
        });
      }
    };

    const events = ['pointerdown', 'keydown', 'touchstart', 'mousedown'];
    events.forEach(evt => {
      try {
        window.addEventListener(evt, unlockHandler, { once: false, passive: true, capture: true });
        document.addEventListener(evt, unlockHandler, { once: false, passive: true, capture: true });
      } catch (e) {}
    });
  }

  /**
   * Explicitly resume AudioContext upon user gesture
   */
  unlockAudio() {
    this.init();
    if (this.ctx && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
      try {
        const resumePromise = this.ctx.resume();
        if (resumePromise && typeof resumePromise.catch === 'function') {
          resumePromise.catch(() => {});
        }
      } catch (e) {}
    }
  }

  /**
   * Safely disconnect audio nodes to prevent memory leaks
   */
  _safeCleanup(nodes) {
    if (!Array.isArray(nodes)) return;
    for (const node of nodes) {
      if (!node) continue;
      try {
        node.disconnect();
      } catch (e) {}
    }
  }

  // --- Mute & Volume Management ---

  get muted() {
    return this._muted;
  }

  set muted(val) {
    this.setMuted(val);
  }

  setMuted(val) {
    this._muted = Boolean(val);
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime || 0;
      try {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this._muted ? 0 : this.masterVolume, now);
      } catch (e) {}
    }
    return this._muted;
  }

  toggleMute() {
    return this.setMuted(!this._muted);
  }

  get volume() {
    return this.masterVolume;
  }

  set volume(v) {
    this.masterVolume = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.ctx && this.masterGain && !this._muted) {
      const now = this.ctx.currentTime || 0;
      try {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterVolume, now);
      } catch (e) {}
    }
  }

  // --- Procedural Sound Generators ---

  /**
   * Bouncy Chibi Footstep
   * Cute, snappy sine sweep with alternating left/right cadence offset
   */
  playFootstep(cadence = null) {
    if (this._muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const stepIdx = cadence !== null ? cadence : (this.stepCadence++ % 2);
    const offset = stepIdx === 0 ? 12 : -12;
    const startFreq = 320 + offset;
    const endFreq = 188 + offset;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.065);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.082);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.onended = () => this._safeCleanup([osc, gain]);
    osc.start(now);
    osc.stop(now + 0.088);
  }

  /**
   * Step sound supporting both chibi footstep and backward-compatible water step
   */
  playStep(isWater = false) {
    if (isWater) {
      if (this._muted) return;
      this.init();
      if (!this.ctx || !this.masterGain) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(820, now + 0.08);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

      osc.connect(gain);
      gain.connect(this.masterGain);

      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(640, now + 0.035);
      osc2.frequency.exponentialRampToValueAtTime(1180, now + 0.11);

      gain2.gain.setValueAtTime(0.0001, now + 0.035);
      gain2.gain.linearRampToValueAtTime(0.18, now + 0.04);
      gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.125);

      osc2.connect(gain2);
      gain2.connect(this.masterGain);

      const cleanup = () => this._safeCleanup([osc, gain, osc2, gain2]);
      osc.onended = cleanup;
      osc2.onended = cleanup;

      osc.start(now);
      osc.stop(now + 0.10);
      osc2.start(now + 0.035);
      osc2.stop(now + 0.13);
    } else {
      this.playFootstep();
    }
  }

  /**
   * Heavy Stone Scraping Friction
   * Dual layer: low-frequency triangle rumble + bandpass white noise friction
   */
  playPushStone() {
    if (this._muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;

    // Layer 1: Low frequency rumble
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.17);

    oscGain.gain.setValueAtTime(0.0001, now);
    oscGain.gain.linearRampToValueAtTime(0.28, now + 0.004);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);

    // Layer 2: White noise friction scrape texture
    const sampleRate = this.ctx.sampleRate || 44100;
    const bufferSize = Math.floor(sampleRate * 0.15);
    const buffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.06));
    }

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.Q.setValueAtTime(2.4, now);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.22, now + 0.004);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.145);

    noiseSource.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.masterGain);

    const cleanup = () => {
      this._safeCleanup([osc, oscGain, noiseSource, filter, noiseGain]);
    };
    osc.onended = cleanup;
    noiseSource.onended = cleanup;

    osc.start(now);
    osc.stop(now + 0.175);
    noiseSource.start(now);
    noiseSource.stop(now + 0.15);
  }

  /**
   * Blocked Obstacle Bump Thud
   * Soft muffled percussive drop on boundary or obstacle collision
   */
  playBump() {
    if (this._muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.09);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.092);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.onended = () => this._safeCleanup([osc, gain]);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  /**
   * Internal generator for procedural looping crackle buffer
   */
  _createCrackleBuffer() {
    if (this._crackleBuffer) return this._crackleBuffer;
    if (!this.ctx) return null;

    const sampleRate = this.ctx.sampleRate || 44100;
    const duration = 2.5;
    const length = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Warm low-frequency roar/rumble bed
    let lastNoise = 0;
    for (let i = 0; i < length; i++) {
      const white = (Math.random() * 2 - 1) * 0.045;
      lastNoise = lastNoise * 0.95 + white * 0.05;
      data[i] = lastNoise;
    }

    // Highpass impulsive crackles with Poisson micro-burst distribution
    let i = 0;
    while (i < length) {
      const interval = Math.floor(sampleRate * (0.022 + Math.random() * 0.052));
      i += interval;
      if (i >= length - 250) break;

      const burstLen = Math.floor(sampleRate * (0.0015 + Math.random() * 0.004));
      const amp = (0.28 + Math.random() * 0.65) * (Math.random() > 0.5 ? 1 : -1);
      const freq = 1700 + Math.random() * 1900;

      for (let j = 0; j < burstLen && (i + j) < length; j++) {
        const decay = Math.exp(-j / (sampleRate * 0.0011));
        const snap = Math.sin((2 * Math.PI * freq * j) / sampleRate) * amp * decay;
        data[i + j] += snap;
      }
    }

    this._crackleBuffer = buffer;
    return buffer;
  }

  /**
   * Start Ambient Wildfire Crackle Loop
   */
  startFireCrackle() {
    if (this._muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    if (this.crackleActive && this.crackleSource) {
      return;
    }

    const buffer = this._createCrackleBuffer();
    if (!buffer) return;

    const now = this.ctx.currentTime;
    this.crackleSource = this.ctx.createBufferSource();
    this.crackleSource.buffer = buffer;
    this.crackleSource.loop = true;

    this.crackleFilter = this.ctx.createBiquadFilter();
    this.crackleFilter.type = 'bandpass';
    this.crackleFilter.frequency.setValueAtTime(1600, now);
    this.crackleFilter.Q.setValueAtTime(1.2, now);

    this.crackleGain = this.ctx.createGain();
    const initialGain = this.crackleCount > 0
      ? Math.min(0.32, 0.06 + Math.min(this.crackleCount, 8) * 0.035)
      : 0.12;
    this.crackleGain.gain.setValueAtTime(0.0001, now);
    this.crackleGain.gain.linearRampToValueAtTime(initialGain, now + 0.15);

    this.crackleSource.connect(this.crackleFilter);
    this.crackleFilter.connect(this.crackleGain);
    this.crackleGain.connect(this.masterGain);

    this.crackleSource.start(now);
    this.crackleActive = true;
  }

  /**
   * Update Crackle Intensity based on remaining wildfire count
   * Cleanly fades to 0 if count <= 0
   */
  updateFireCrackle(count) {
    this.crackleCount = Math.max(0, count || 0);

    if (this.crackleCount <= 0) {
      if (this.crackleGain && this.ctx) {
        const now = this.ctx.currentTime;
        try {
          this.crackleGain.gain.cancelScheduledValues(now);
          this.crackleGain.gain.linearRampToValueAtTime(0.0001, now + 0.3);
        } catch (e) {}
      }
      return;
    }

    if (!this.crackleActive || !this.crackleSource) {
      this.startFireCrackle();
    }

    if (this.crackleGain && this.ctx) {
      const now = this.ctx.currentTime;
      const targetGain = Math.min(0.34, 0.06 + Math.min(this.crackleCount, 8) * 0.035);
      try {
        this.crackleGain.gain.cancelScheduledValues(now);
        this.crackleGain.gain.linearRampToValueAtTime(targetGain, now + 0.15);

        if (this.crackleFilter) {
          const targetFreq = 1200 + Math.min(this.crackleCount, 8) * 140;
          this.crackleFilter.frequency.cancelScheduledValues(now);
          this.crackleFilter.frequency.linearRampToValueAtTime(targetFreq, now + 0.15);
        }
      } catch (e) {}
    }
  }

  /**
   * Stop Ambient Wildfire Crackle Loop cleanly without leaks
   */
  stopFireCrackle() {
    if (!this.crackleSource) {
      this.crackleActive = false;
      return;
    }

    if (this.ctx && this.crackleGain) {
      const now = this.ctx.currentTime;
      try {
        this.crackleGain.gain.cancelScheduledValues(now);
        this.crackleGain.gain.linearRampToValueAtTime(0.0001, now + 0.1);
      } catch (e) {}
    }

    const source = this.crackleSource;
    const filter = this.crackleFilter;
    const gain = this.crackleGain;

    this.crackleSource = null;
    this.crackleFilter = null;
    this.crackleGain = null;
    this.crackleActive = false;

    setTimeout(() => {
      try {
        source.stop();
      } catch (e) {}
      this._safeCleanup([source, filter, gain]);
    }, 120);
  }

  /**
   * Rock-on-Fire Smothering Impact & Hiss
   * 1. Heavy thud impact (180Hz -> 40Hz sine sweep + lowpass punch)
   * 2. Steam & ash sizzle (resonant white noise sweep 3800Hz -> 800Hz)
   * 3. Celebratory eco chime spark (C6 -> E6 sine chirp)
   */
  playSmother() {
    if (this._muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const nodesToClean = [];

    // Layer 1: Heavy thud impact
    const thudOsc = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(180, now);
    thudOsc.frequency.exponentialRampToValueAtTime(40, now + 0.13);

    thudGain.gain.setValueAtTime(0.0001, now);
    thudGain.gain.linearRampToValueAtTime(0.42, now + 0.003);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.135);

    thudOsc.connect(thudGain);
    thudGain.connect(this.masterGain);
    thudOsc.start(now);
    thudOsc.stop(now + 0.14);
    nodesToClean.push(thudOsc, thudGain);

    // Punchy lowpass burst on impact
    const sampleRate = this.ctx.sampleRate || 44100;
    const punchLen = Math.floor(sampleRate * 0.045);
    const punchBuf = this.ctx.createBuffer(1, punchLen, sampleRate);
    const pData = punchBuf.getChannelData(0);
    for (let i = 0; i < punchLen; i++) {
      pData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.015));
    }
    const punchSource = this.ctx.createBufferSource();
    punchSource.buffer = punchBuf;
    const punchFilter = this.ctx.createBiquadFilter();
    punchFilter.type = 'lowpass';
    punchFilter.frequency.setValueAtTime(320, now);
    const punchGain = this.ctx.createGain();
    punchGain.gain.setValueAtTime(0.0001, now);
    punchGain.gain.linearRampToValueAtTime(0.26, now + 0.003);
    punchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    punchSource.connect(punchFilter);
    punchFilter.connect(punchGain);
    punchGain.connect(this.masterGain);
    punchSource.start(now);
    punchSource.stop(now + 0.05);
    nodesToClean.push(punchSource, punchFilter, punchGain);

    // Layer 2: Steam & ash sizzle hiss
    const hissLen = Math.floor(sampleRate * 0.52);
    const hissBuf = this.ctx.createBuffer(1, hissLen, sampleRate);
    const hData = hissBuf.getChannelData(0);
    for (let i = 0; i < hissLen; i++) {
      hData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.19));
    }
    const hissSource = this.ctx.createBufferSource();
    hissSource.buffer = hissBuf;

    const hissFilter = this.ctx.createBiquadFilter();
    hissFilter.type = 'bandpass';
    hissFilter.frequency.setValueAtTime(3800, now);
    hissFilter.frequency.exponentialRampToValueAtTime(800, now + 0.48);
    hissFilter.Q.setValueAtTime(3.2, now);

    const hissGain = this.ctx.createGain();
    hissGain.gain.setValueAtTime(0.0001, now);
    hissGain.gain.linearRampToValueAtTime(0.35, now + 0.005);
    hissGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.50);

    hissSource.connect(hissFilter);
    hissFilter.connect(hissGain);
    hissGain.connect(this.masterGain);
    hissSource.start(now);
    hissSource.stop(now + 0.52);
    nodesToClean.push(hissSource, hissFilter, hissGain);

    // Layer 3: Eco chime spark (C6 -> E6 celebratory pentatonic chirp)
    const chimes = [
      { freq: 1046.5, time: now + 0.06, dur: 0.22, gain: 0.16 },
      { freq: 1318.5, time: now + 0.11, dur: 0.25, gain: 0.18 }
    ];
    chimes.forEach(ch => {
      const cOsc = this.ctx.createOscillator();
      const cGain = this.ctx.createGain();
      cOsc.type = 'sine';
      cOsc.frequency.setValueAtTime(ch.freq, ch.time);

      cGain.gain.setValueAtTime(0.0001, ch.time);
      cGain.gain.linearRampToValueAtTime(ch.gain, ch.time + 0.006);
      cGain.gain.exponentialRampToValueAtTime(0.0001, ch.time + ch.dur);

      cOsc.connect(cGain);
      cGain.connect(this.masterGain);
      cOsc.start(ch.time);
      cOsc.stop(ch.time + ch.dur + 0.01);
      nodesToClean.push(cOsc, cGain);
    });

    setTimeout(() => this._safeCleanup(nodesToClean), 580);
  }

  /**
   * Alias for backward compatibility
   */
  playExtinguish() {
    this.playSmother();
  }

  /**
   * Tactile Clean UI Click
   * Crisp snappy tap for HUD buttons (Undo, Reset, Level)
   */
  playUIClick() {
    if (this._muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.028);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.20, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.030);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.onended = () => this._safeCleanup([osc, gain]);
    osc.start(now);
    osc.stop(now + 0.033);
  }

  /**
   * Smooth Playful Reverse Sweep for Undo Action
   */
  playUndo() {
    if (this._muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(784, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.11);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.115);

    osc.connect(gain);
    gain.connect(this.masterGain);

    // Subtle whoosh noise texture
    const sampleRate = this.ctx.sampleRate || 44100;
    const noiseLen = Math.floor(sampleRate * 0.11);
    const noiseBuf = this.ctx.createBuffer(1, noiseLen, sampleRate);
    const nData = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      nData[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / noiseLen);
    }
    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(500, now + 0.11);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.12, now + 0.02);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    noiseSource.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);

    const cleanup = () => {
      this._safeCleanup([osc, gain, noiseSource, filter, nGain]);
    };
    osc.onended = cleanup;
    osc.start(now);
    osc.stop(now + 0.12);
    noiseSource.start(now);
    noiseSource.stop(now + 0.115);
  }

  /**
   * Triumphant Major-Chord Celebration Fanfare
   * Ascending 7-note arpeggio + sustained rich major chord with shimmer
   */
  playWin() {
    if (this._muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const nodesToClean = [];

    // Ascending 7-note celebratory arpeggio
    const arpeggio = [
      { freq: 523.25, time: 0.00 }, // C5
      { freq: 659.25, time: 0.065 }, // E5
      { freq: 783.99, time: 0.13 }, // G5
      { freq: 987.77, time: 0.195 }, // B5
      { freq: 1046.5, time: 0.26 }, // C6
      { freq: 1318.5, time: 0.325 }, // E6
      { freq: 1567.98, time: 0.39 } // G6
    ];

    arpeggio.forEach(note => {
      const t = now + note.time;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.20, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.40);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + 0.42);
      nodesToClean.push(osc, gain);
    });

    // Sustained rich major chord climax at ~0.44s
    const chordTime = now + 0.44;
    const chordNotes = [523.25, 783.99, 1046.5, 1318.5]; // C5, G5, C6, E6
    chordNotes.forEach(freq => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, chordTime);

      gain.gain.setValueAtTime(0.0001, chordTime);
      gain.gain.linearRampToValueAtTime(0.14, chordTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, chordTime + 1.1);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(chordTime);
      osc.stop(chordTime + 1.15);
      nodesToClean.push(osc, gain);
    });

    // Gentle shimmer sparkle trail
    const sampleRate = this.ctx.sampleRate || 44100;
    const shimmerLen = Math.floor(sampleRate * 0.8);
    const sBuf = this.ctx.createBuffer(1, shimmerLen, sampleRate);
    const sData = sBuf.getChannelData(0);
    for (let i = 0; i < shimmerLen; i++) {
      sData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.28));
    }
    const sSource = this.ctx.createBufferSource();
    sSource.buffer = sBuf;
    const sFilter = this.ctx.createBiquadFilter();
    sFilter.type = 'highpass';
    sFilter.frequency.setValueAtTime(4000, chordTime);
    const sGain = this.ctx.createGain();
    sGain.gain.setValueAtTime(0.0001, chordTime);
    sGain.gain.linearRampToValueAtTime(0.08, chordTime + 0.03);
    sGain.gain.exponentialRampToValueAtTime(0.0001, chordTime + 0.78);
    sSource.connect(sFilter);
    sFilter.connect(sGain);
    sGain.connect(this.masterGain);
    sSource.start(chordTime);
    sSource.stop(chordTime + 0.8);
    nodesToClean.push(sSource, sFilter, sGain);

    setTimeout(() => this._safeCleanup(nodesToClean), 1650);
  }

  /**
   * Alias for level win fanfare
   */
  playWinFanfare() {
    this.playWin();
  }

  /**
   * Soft Procedural Text Chirp for Educational Fact Typewriter Effect
   */
  playTextChirp() {
    if (this._muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1320, now);
    osc.frequency.exponentialRampToValueAtTime(1600, now + 0.015);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.onended = () => this._safeCleanup([osc, gain]);
    osc.start(now);
    osc.stop(now + 0.02);
  }

  /**
   * Dispose all active nodes and close AudioContext cleanly
   */
  dispose() {
    this.stopFireCrackle();
    if (this.ctx && typeof this.ctx.close === 'function') {
      try {
        this.ctx.close();
      } catch (e) {}
    }
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this._crackleBuffer = null;
    this._listenersBound = false;
  }
}

export const soundFX = new SoundFX();
export default soundFX;
