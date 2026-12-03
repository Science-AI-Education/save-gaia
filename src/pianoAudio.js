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

const BGM_PART_URLS = [
  './assets/audio/bgm_island_p1.mp3',
  './assets/audio/bgm_island_p2.mp3',
  './assets/audio/bgm_island_p3.mp3',
  './assets/audio/bgm_island_p4.mp3'
];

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
    this._loadBgmBuffer();
    for (const [k, url] of Object.entries(SFX_FILES)) {
      this._loadBuffer(k, url);
    }
  }

  async _fetchMergedBgmBytes() {
    if (this._mergedBgmBytes) return this._mergedBgmBytes;
    if (this._mergedBgmPromise) return this._mergedBgmPromise;

    this._mergedBgmPromise = Promise.all(
      BGM_PART_URLS.map((url) =>
        fetch(url).then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
          return res.arrayBuffer();
        })
      )
    )
      .then((chunks) => {
        const total = chunks.reduce((sum, buf) => sum + buf.byteLength, 0);
        const merged = new Uint8Array(total);
        let offset = 0;
        for (const buf of chunks) {
          merged.set(new Uint8Array(buf), offset);
          offset += buf.byteLength;
        }
        this._mergedBgmBytes = merged;
        return merged;
      })
      .catch(() => null);

    return this._mergedBgmPromise;
  }

  async _loadBgmBuffer() {
    if (this.buffers.has('bgm')) return this.buffers.get('bgm');
    if (this.loading.has('bgm')) return this.loading.get('bgm');
    const ctx = this._ensureCtx();
    if (!ctx) return null;

    const p = this._fetchMergedBgmBytes()
      .then((merged) => {
        if (!merged) return null;
        return ctx.decodeAudioData(merged.buffer.slice(0));
      })
      .then((decoded) => {
        if (!decoded) return null;
        this.buffers.set('bgm', decoded);
        if (this.bgmWanted && !this.bgmPlaying) {
          this._startBgmBuffer(decoded);
        }
        return decoded;
      })
      .catch(() => null);

    this.loading.set('bgm', p);
    return p;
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
    this.preloadAll();
    const tryStartAfterResume = () => {
      if (
        ctx.state === 'running' &&
        this.bgmWanted &&
        !this.bgmPlaying &&
        !this.muted &&
        !this.paused &&
        this.ytAudioEnabled &&
        this.buffers.has('bgm')
      ) {
        this._launchWebAudioBgm(this.buffers.get('bgm'));
      }
    };
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      const p = ctx.resume?.();
      if (p && typeof p.then === 'function') {
        p.then(tryStartAfterResume).catch(() => {});
      }
    } else {
      tryStartAfterResume();
    }
  }

  _launchWebAudioBgm(buffer) {
    if (!buffer || !this.ctx || !this.bgmGain || this.bgmPlaying || this.muted || this.paused || !this.ytAudioEnabled) return;
    try {
      if (this._fallbackBgm) {
        try {
          this._fallbackBgm.pause();
        } catch (e) {}
        this._fallbackBgm = null;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.loopStart = 0;
      src.loopEnd = buffer.duration;
      src.connect(this.bgmGain);
      const now = this.ctx.currentTime;
      this.bgmGain.gain.setValueAtTime(0.001, now);
      this.bgmGain.gain.linearRampToValueAtTime(0.58, now + 0.40);
      src.start(0);
      this.bgmSource = src;
      this.bgmPlaying = true;
    } catch (e) {}
  }

  _tryHtmlAudioAutoplay() {
    if (
      typeof Audio === 'undefined' ||
      this.bgmPlaying ||
      !this.bgmWanted ||
      this.muted ||
      this.paused ||
      !this.ytAudioEnabled ||
      this._fallbackLoading
    ) {
      return;
    }
    this._fallbackLoading = true;
    this._fetchMergedBgmBytes()
      .then((merged) => {
        this._fallbackLoading = false;
        if (!merged || !this.bgmWanted || this.bgmPlaying || this.muted || this.paused || !this.ytAudioEnabled) return;
        if (this.ctx && this.ctx.state === 'running' && this.buffers.has('bgm')) {
          this._launchWebAudioBgm(this.buffers.get('bgm'));
          return;
        }
        const blobUrl = this._fallbackBgmUrl || URL.createObjectURL(new Blob([merged], { type: 'audio/mpeg' }));
        this._fallbackBgmUrl = blobUrl;
        const a = new Audio(blobUrl);
        a.loop = true;
        a.autoplay = true;
        a.volume = 0.54;
        a.muted = this.muted || this.paused || !this.ytAudioEnabled;
        const playPromise = a.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              if (!this.bgmWanted || this.bgmPlaying || this.muted || this.paused || !this.ytAudioEnabled) {
                try {
                  a.pause();
                } catch (e) {}
                return;
              }
              this._fallbackBgm = a;
              this.bgmPlaying = true;
            })
            .catch(() => {
              try {
                a.pause();
              } catch (e) {}
            });
        }
      })
      .catch(() => {
        this._fallbackLoading = false;
      });
  }

  _startBgmBuffer(buffer) {
    if (!buffer || !this.ctx || !this.bgmGain || this.bgmPlaying || this.muted || this.paused || !this.ytAudioEnabled) return;
    if (this.ctx.state === 'running') {
      this._launchWebAudioBgm(buffer);
      return;
    }
    const afterResumeAttempt = () => {
      if (!this.bgmWanted || this.bgmPlaying || this.muted || this.paused || !this.ytAudioEnabled) return;
      if (this.ctx.state === 'running') {
        this._launchWebAudioBgm(buffer);
      } else {
        this._tryHtmlAudioAutoplay();
      }
    };
    const p = this.ctx.resume?.();
    if (p && typeof p.then === 'function') {
      p.then(afterResumeAttempt).catch(() => this._tryHtmlAudioAutoplay());
    } else {
      this._tryHtmlAudioAutoplay();
    }
  }

  startBGM() {
    if (!this._hasBrowserAudio()) return;
    this.bgmWanted = true;
    this.unlock();
    const ctx = this._ensureCtx();
    if (ctx && this.buffers.has('bgm') && !this.bgmPlaying && !this.muted && !this.paused && this.ytAudioEnabled) {
      this._startBgmBuffer(this.buffers.get('bgm'));
    } else if (!ctx) {
      this._tryHtmlAudioAutoplay();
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

  playStep() { this._playSfx('step', 0.56, 0.025); }
  playPush() { this._playSfx('push', 0.80, 0.02); }
  playSmother() { this._playSfx('smother', 0.88, 0.0); }
  playAquaBlast() { this._playSfx('aquablast', 0.92, 0.0); }
  playVictory() { this._playSfx('victory', 0.78, 0.0); }
  playClick() { this._playSfx('click', 0.46, 0.015); }
  playUndo() { this._playSfx('undo', 0.72, 0.02); }
  playBump() { this._playSfx('bump', 0.60, 0.04); }
  playHint() { this._playSfx('hint', 0.78, 0.01); }
}

export const pianoAudio = new PianoAudioEngine();
if (typeof window !== 'undefined') {
  window.__pianoAudio = pianoAudio;
  pianoAudio.preloadAll();
  const retryAutoplay = () => {
    if (pianoAudio.bgmWanted && !pianoAudio.bgmPlaying && !pianoAudio.muted && !pianoAudio.paused && pianoAudio.ytAudioEnabled) {
      pianoAudio.startBGM();
    }
  };
  window.addEventListener?.('focus', retryAutoplay);
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) retryAutoplay();
    });
  }
}
