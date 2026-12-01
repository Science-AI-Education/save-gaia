/**
 * Acoustic Felt-Piano BGM & Organic Foley Audio Engine (`src/pianoAudio.js`)
 * Plays pre-rendered studio MP3 buffers seamlessly via WebAudio (zero 8-bit tones)
 * with safe no-op behavior in headless Node test environments.
 */

const SFX_FILES = {
  step: './assets/audio/sfx_step.mp3',
  push: './assets/audio/sfx_push.mp3',
  smother: './assets/audio/sfx_smother.mp3',
  aquablast: './assets/audio/sfx_aquablast.mp3',
  victory: './assets/audio/sfx_victory.mp3',
  click: './assets/audio/sfx_click.mp3',
  undo: './assets/audio/sfx_undo.mp3',
  bump: './assets/audio/sfx_bump.mp3',
  hint: './assets/audio/sfx_hint.mp3'
};

const BGM_URL = './assets/audio/bgm_piano_relax.mp3';

class PianoAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.buffers = new Map();
    this.loading = new Map();
    this.bgmSource = null;
    this.bgmPlaying = false;
    this.bgmWanted = false;
    this.muted = false;
    this.paused = false;
    this.ytAudioEnabled = true;
    this.preloaded = false;
    this._fallbackBgm = null;
  }

  _hasBrowserAudio() {
    return typeof window !== 'undefined' && typeof document !== 'undefined' && typeof fetch === 'function';
  }

  _ensureCtx() {
    if (!this._hasBrowserAudio()) return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      if (this.bgmGain?.gain) this.bgmGain.gain.value = 0.62;
      if (this.sfxGain?.gain) this.sfxGain.gain.value = 0.88;
      this.bgmGain?.connect?.(this.masterGain);
      this.sfxGain?.connect?.(this.masterGain);
      this.masterGain?.connect?.(this.ctx.destination);
      this._syncMasterGain();
    }
    return this.ctx;
  }

  _syncMasterGain() {
    if (!this.masterGain?.gain || !this.ctx) return;
    const val = !this.muted && !this.paused && this.ytAudioEnabled ? 1.0 : 0.0;
    if (typeof this.masterGain.gain.setTargetAtTime === 'function') {
      this.masterGain.gain.setTargetAtTime(val, this.ctx.currentTime || 0, 0.03);
    } else if (typeof this.masterGain.gain.setValueAtTime === 'function') {
      this.masterGain.gain.setValueAtTime(val, this.ctx.currentTime || 0);
    } else {
      this.masterGain.gain.value = val;
    }
    if (this._fallbackBgm) {
      this._fallbackBgm.muted = val === 0.0;
    }
  }

  preloadAll() {
    if (!this._hasBrowserAudio() || this.preloaded) return;
    this.preloaded = true;
    this._loadBuffer('bgm', BGM_URL);
    for (const [k, url] of Object.entries(SFX_FILES)) {
      this._loadBuffer(k, url);
    }
  }

  async _loadBuffer(key, url) {
    if (this.buffers.has(key)) return this.buffers.get(key);
    if (this.loading.has(key)) return this.loading.get(key);
    const ctx = this._ensureCtx();
    if (!ctx) return null;

    const p = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
        return res.arrayBuffer();
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        this.buffers.set(key, decoded);
        if (key === 'bgm' && this.bgmWanted && !this.bgmPlaying) {
          this._startBgmBuffer(decoded);
        }
        return decoded;
      })
      .catch(() => null);

    this.loading.set(key, p);
    return p;
  }

  unlock() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      ctx.resume?.().catch?.(() => {});
    }
    this.preloadAll();
    if (this.bgmWanted && !this.bgmPlaying && this.buffers.has('bgm')) {
      this._startBgmBuffer(this.buffers.get('bgm'));
    }
  }

  _startBgmBuffer(buffer) {
    if (!buffer || !this.ctx || !this.bgmGain || this.bgmPlaying) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(this.bgmGain);
      const now = this.ctx.currentTime;
      this.bgmGain.gain.setValueAtTime(0.001, now);
      this.bgmGain.gain.linearRampToValueAtTime(0.62, now + 0.35);
      src.start(0);
      this.bgmSource = src;
      this.bgmPlaying = true;
    } catch (e) {}
  }

  startBGM() {
    if (!this._hasBrowserAudio()) return;
    this.bgmWanted = true;
    this.unlock();
    const ctx = this._ensureCtx();
    if (ctx && this.buffers.has('bgm') && !this.bgmPlaying && !this.muted && !this.paused && this.ytAudioEnabled) {
      this._startBgmBuffer(this.buffers.get('bgm'));
    } else if (!ctx && typeof Audio !== 'undefined' && !this._fallbackBgm) {
      try {
        const a = new Audio(BGM_URL);
        a.loop = true;
        a.volume = 0.55;
        a.muted = this.muted || this.paused || !this.ytAudioEnabled;
        a.play().catch(() => {});
        this._fallbackBgm = a;
        this.bgmPlaying = true;
      } catch (e) {}
    }
  }

  stopBGM() {
    this.bgmWanted = false;
    if (this.bgmSource) {
      try {
        this.bgmSource.stop();
        this.bgmSource.disconnect();
      } catch (e) {}
      this.bgmSource = null;
    }
    if (this._fallbackBgm) {
      try {
        this._fallbackBgm.pause();
      } catch (e) {}
    }
    this.bgmPlaying = false;
  }

  setMuted(muted) {
    this.muted = !!muted;
    this._syncMasterGain();
    if (!this.muted && this.bgmWanted && !this.bgmPlaying) {
      this.startBGM();
    }
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setYtAudioEnabled(enabled) {
    this.ytAudioEnabled = !!enabled;
    this._syncMasterGain();
  }

  setPaused(paused) {
    this.paused = !!paused;
    this._syncMasterGain();
    if (this.ctx) {
      if (this.paused) {
        this.ctx.suspend?.().catch?.(() => {});
      } else if (!this.muted && this.ytAudioEnabled) {
        this.ctx.resume?.().catch?.(() => {});
      }
    }
  }

  _playSfx(key, volume = 0.85, rateJitter = 0.04) {
    if (!this._hasBrowserAudio() || this.muted || this.paused || !this.ytAudioEnabled) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      ctx.resume?.().catch?.(() => {});
    }
    const buf = this.buffers.get(key);
    if (!buf) {
      this._loadBuffer(key, SFX_FILES[key]).then((decoded) => {
        if (decoded) this._triggerBuffer(decoded, volume, rateJitter);
      });
      return;
    }
    this._triggerBuffer(buf, volume, rateJitter);
  }

  _triggerBuffer(buf, volume, rateJitter) {
    if (!this.ctx || !this.sfxGain || this.muted || this.paused || !this.ytAudioEnabled) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      if (rateJitter > 0) {
        src.playbackRate.value = 1 + (Math.random() * 2 - 1) * rateJitter;
      }
      const g = this.ctx.createGain();
      g.gain.value = volume;
      src.connect(g);
      g.connect(this.sfxGain);
      src.onended = () => {
        try {
          src.disconnect();
          g.disconnect();
        } catch (e) {}
      };
      src.start(0);
    } catch (e) {}
  }

  playStep() { this._playSfx('step', 0.65, 0.06); }
  playPush() { this._playSfx('push', 0.82, 0.05); }
  playSmother() { this._playSfx('smother', 0.90, 0.03); }
  playAquaBlast() { this._playSfx('aquablast', 0.96, 0.02); }
  playVictory() { this._playSfx('victory', 0.78, 0.0); }
  playClick() { this._playSfx('click', 0.46, 0.015); }
  playUndo() { this._playSfx('undo', 0.72, 0.02); }
  playBump() { this._playSfx('bump', 0.60, 0.04); }
  playHint() { this._playSfx('hint', 0.78, 0.01); }
}

export const pianoAudio = new PianoAudioEngine();
if (typeof window !== 'undefined') {
  window.__pianoAudio = pianoAudio;
}
