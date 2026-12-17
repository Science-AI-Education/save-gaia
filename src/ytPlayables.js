/**
 * Terra Guard: Island Rescue — YouTube Playables SDK (`ytgame`) & Cloud Save Wrapper
 *
 * Strictly satisfies YouTube Playables technical & lifecycle requirements:
 *  - Safe no-op fallback when running standalone / on GitHub Pages / in Node tests
 *  - Ordered lifecycle signals: firstFrameReady() before gameReady()
 *  - Audio sync: isAudioEnabled() + onAudioEnabledChange()
 *  - Full pause/resume: onPause() + onResume()
 *  - Ordered cloud saves: awaits loadData() before saveData() is allowed
 *  - Integer score dispatch via engagement.sendScore()
 */

const LOCAL_STORAGE_KEY = 'terra_guard_progress_v2';

class YTPlayablesBridge {
  constructor() {
    this._firstFrameSent = false;
    this._gameReadySent = false;
    this._cloudLoaded = false;
    this._lifecycleBound = false;
    this._cachedProgress = this.createEmptyProgress();
  }

  get yt() {
    return typeof window !== 'undefined' && window.ytgame ? window.ytgame : null;
  }

  isPlayablesEnv() {
    return Boolean(this.yt && this.yt.IN_PLAYABLES_ENV);
  }

  createEmptyProgress() {
    return { v: 1, stages: {}, totalStars: 0, totalScore: 0 };
  }

  normalizeProgress(raw) {
    const empty = this.createEmptyProgress();
    if (!raw || typeof raw !== 'object') return empty;
    const stages = {};
    if (raw.stages && typeof raw.stages === 'object') {
      for (const [k, entry] of Object.entries(raw.stages)) {
        if (!entry || typeof entry !== 'object') continue;
        const stars = Math.max(0, Math.min(3, Math.floor(Number(entry.stars) || 0)));
        const bestMoves = Math.max(1, Math.floor(Number(entry.bestMoves) || 999));
        if (stars > 0) {
          stages[String(k)] = { stars, bestMoves };
        }
      }
    }
    return this.recomputeTotals({ v: 1, stages, totalStars: 0, totalScore: 0 });
  }

  recomputeTotals(prog) {
    let totalStars = 0;
    let clearedCount = 0;
    for (const entry of Object.values(prog.stages || {})) {
      const s = Math.max(0, Math.min(3, Math.floor(Number(entry?.stars) || 0)));
      if (s > 0) {
        totalStars += s;
        clearedCount++;
      }
    }
    prog.totalStars = totalStars;
    prog.totalScore = totalStars * 100 + clearedCount * 50;
    return prog;
  }

  mergeProgress(a, b) {
    const pa = this.normalizeProgress(a);
    const pb = this.normalizeProgress(b);
    const merged = this.createEmptyProgress();
    const keys = new Set([...Object.keys(pa.stages), ...Object.keys(pb.stages)]);
    for (const k of keys) {
      const ea = pa.stages[k];
      const eb = pb.stages[k];
      if (ea && eb) {
        merged.stages[k] = {
          stars: Math.max(ea.stars, eb.stars),
          bestMoves: Math.min(ea.bestMoves, eb.bestMoves)
        };
      } else {
        merged.stages[k] = ea || eb;
      }
    }
    return this.recomputeTotals(merged);
  }

  notifyFirstFrameReady() {
    if (this._firstFrameSent) return;
    this._firstFrameSent = true;
    try {
      if (this.yt?.game?.firstFrameReady) {
        this.yt.game.firstFrameReady();
      }
    } catch (e) {}
  }

  notifyGameReady() {
    if (!this._firstFrameSent) {
      this.notifyFirstFrameReady();
    }
    if (this._gameReadySent) return;
    this._gameReadySent = true;
    try {
      if (this.yt?.game?.gameReady) {
        this.yt.game.gameReady();
      }
    } catch (e) {}
  }

  bindSystemLifecycle({ onAudioChange, onPause, onResume } = {}) {
    if (typeof window === 'undefined' || this._lifecycleBound) return;
    this._lifecycleBound = true;

    let initialAudio = true;
    try {
      if (this.isPlayablesEnv() && this.yt?.system?.isAudioEnabled) {
        initialAudio = Boolean(this.yt.system.isAudioEnabled());
      }
    } catch (e) {}

    if (typeof onAudioChange === 'function') {
      onAudioChange(initialAudio);
    }

    try {
      if (this.yt?.system?.onAudioEnabledChange && typeof onAudioChange === 'function') {
        this.yt.system.onAudioEnabledChange((enabled) => {
          if (!this.isPlayablesEnv()) return;
          onAudioChange(Boolean(enabled));
        });
      }
    } catch (e) {}

    try {
      if (this.yt?.system?.onPause && typeof onPause === 'function') {
        this.yt.system.onPause(() => {
          if (!this.isPlayablesEnv()) return;
          onPause();
        });
      }
    } catch (e) {}

    try {
      if (this.yt?.system?.onResume && typeof onResume === 'function') {
        this.yt.system.onResume(() => {
          if (!this.isPlayablesEnv()) return;
          onResume();
        });
      }
    } catch (e) {}

    // Fallback visibility hook when running standalone (e.g. GitHub Pages)
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          if (!this.isPlayablesEnv() && typeof onPause === 'function') onPause();
        } else {
          if (!this.isPlayablesEnv() && typeof onResume === 'function') onResume();
        }
      });
    }
  }

  async loadProgress() {
    const host = (typeof window !== 'undefined' && window.location && window.location.hostname) || '';
    const isLocalTestHost = (host === 'localhost' || host === '127.0.0.1') && !this.isPlayablesEnv();
    const params =
      typeof window !== 'undefined' && window.location && window.location.search
        ? new URLSearchParams(window.location.search)
        : null;
    const forceReset = Boolean(params && params.get('reset') === '1');
    const forceLocked = Boolean(params && params.get('locked') === '1');

    let localData = null;
    try {
      if (typeof localStorage !== 'undefined') {
        if (forceReset) {
          localStorage.removeItem(LOCAL_STORAGE_KEY);
        } else {
          const rawLocal = localStorage.getItem(LOCAL_STORAGE_KEY);
          if (rawLocal) localData = JSON.parse(rawLocal);
        }
      }
    } catch (e) {}

    if (forceReset) {
      this._cloudLoaded = true;
      this._cachedProgress = this.createEmptyProgress();
      return this._cachedProgress;
    }

    let cloudData = null;
    try {
      if (this.yt?.game?.loadData) {
        const rawCloud = await this.yt.game.loadData();
        if (rawCloud && typeof rawCloud === 'string' && rawCloud.trim()) {
          cloudData = JSON.parse(rawCloud);
        }
      }
    } catch (e) {}

    // Crucially mark cloud data loaded ONLY AFTER loadData() finishes resolving
    this._cloudLoaded = true;
    this._cachedProgress = this.mergeProgress(localData, cloudData);

    // Localhost-only QA unlock (keeps GitHub Pages & YouTube Playables 100% locked!)
    if (isLocalTestHost && !forceLocked) {
      const devUnlocked = this.createEmptyProgress();
      for (let s = 1; s <= 30; s++) {
        devUnlocked.stages[String(s)] = { stars: 3, bestMoves: 1 };
      }
      this.recomputeTotals(devUnlocked);
      this._cachedProgress = this.mergeProgress(devUnlocked, this._cachedProgress);
    }

    return this._cachedProgress;
  }

  async saveProgress(progressObj) {
    this._cachedProgress = this.normalizeProgress(progressObj);
    const serialized = JSON.stringify(this._cachedProgress);

    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(LOCAL_STORAGE_KEY, serialized);
      }
    } catch (e) {}

    // Strictly enforce YouTube requirement: never call saveData() before loadData() resolves
    if (!this._cloudLoaded) return;
    try {
      if (this.yt?.game?.saveData) {
        await this.yt.game.saveData(serialized);
      }
    } catch (e) {}
  }

  async submitScore(intScore) {
    const value = Math.max(0, Math.floor(Number(intScore) || 0));
    try {
      if (this.yt?.engagement?.sendScore) {
        await this.yt.engagement.sendScore({ value });
      }
    } catch (e) {}
  }
}

export const ytPlayables = new YTPlayablesBridge();
export default ytPlayables;
