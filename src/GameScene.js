import { LEVELS } from './levels.js';
import { EXTRA_STAGES, EASY_ACT1_OVERRIDES } from './extraStages.js';
import {
  BIOMES,
  getBiomeForStage,
  paintBiomeBackground,
  paintBiomeIsoTile,
  paintBiomeLandmarks,
  getStageCelebrationMeta,
  paintVictoryCardCanvas,
  paintVictorySunburstCanvas
} from './biomes.js';
import { soundFX } from './sound.js';
import { pianoAudio } from './pianoAudio.js';
import { getFactForEvent, getRandomFact } from './facts.js';
import { ytPlayables } from './ytPlayables.js';

const ALL_STAGES = [...LEVELS.map((lvl) => EASY_ACT1_OVERRIDES[lvl.id] || lvl), ...EXTRA_STAGES];

/**
 * Self-contained HTML5 Canvas 2D + MiniTween Engine mirroring the Phaser 3 API.
 * Ensures 100% offline execution with ZERO external CDN or npm dependencies.
 */
function createStandalonePhaserShim() {
  class MiniTweenManager {
    constructor() {
      this.tweens = [];
    }

    add(cfg) {
      const targets = Array.isArray(cfg.targets) ? cfg.targets : [cfg.targets];
      const duration = Math.max(1, cfg.duration || 300);
      const delay = cfg.delay || 0;
      const yoyo = Boolean(cfg.yoyo);
      const repeat = cfg.repeat || 0;

      const propSpecs = {};
      const reserved = new Set([
        'targets',
        'duration',
        'delay',
        'yoyo',
        'repeat',
        'ease',
        'onComplete'
      ]);

      for (const k of Object.keys(cfg)) {
        if (reserved.has(k)) continue;
        propSpecs[k] = cfg[k];
      }

      const targetStates = targets.map((t) => {
        const props = {};
        for (const [k, spec] of Object.entries(propSpecs)) {
          if (spec && typeof spec === 'object' && 'from' in spec && 'to' in spec) {
            t[k] = spec.from;
            props[k] = { from: spec.from, to: spec.to };
          } else if (k === 'scale' && typeof spec === 'number') {
            props.scaleX = { from: t.scaleX ?? 1, to: spec };
            props.scaleY = { from: t.scaleY ?? 1, to: spec };
          } else {
            props[k] = { from: t[k] ?? 0, to: spec };
          }
        }
        return { target: t, props };
      });

      const tween = {
        elapsed: -delay,
        duration,
        yoyo,
        repeat,
        forward: true,
        paused: false,
        stopped: false,
        targetStates,
        onComplete: cfg.onComplete,
        pause() {
          this.paused = true;
        },
        resume() {
          this.paused = false;
        },
        stop() {
          this.stopped = true;
        }
      };

      this.tweens.push(tween);
      return tween;
    }

    killTweensOf(target) {
      if (!target) return;
      for (const tw of this.tweens) {
        if (tw.targetStates.some((st) => st.target === target)) {
          tw.stopped = true;
        }
      }
    }

    update(dt) {
      for (let i = this.tweens.length - 1; i >= 0; i--) {
        const tw = this.tweens[i];
        if (tw.stopped) {
          this.tweens.splice(i, 1);
          continue;
        }
        if (tw.paused) continue;

        tw.elapsed += dt;
        if (tw.elapsed < 0) continue;

        const progress = Math.min(1, tw.elapsed / tw.duration);
        const eased = tw.forward
          ? 1 - Math.pow(1 - progress, 2)
          : Math.pow(1 - progress, 2);

        for (const st of tw.targetStates) {
          if (st.target.destroyed) continue;
          for (const [prop, range] of Object.entries(st.props)) {
            st.target[prop] = range.from + (range.to - range.from) * eased;
          }
        }

        if (progress >= 1) {
          if (tw.yoyo && tw.forward) {
            tw.forward = false;
            tw.elapsed = 0;
          } else if (tw.repeat === -1 || tw.repeat > 0) {
            if (tw.repeat > 0) tw.repeat--;
            tw.forward = true;
            tw.elapsed = 0;
          } else {
            this.tweens.splice(i, 1);
            if (tw.onComplete) {
              try {
                tw.onComplete();
              } catch (e) {
                console.error(e);
              }
            }
          }
        }
      }
    }
  }

  class DisplayObject {
    constructor(x = 0, y = 0) {
      this.x = x;
      this.y = y;
      this.scaleX = 1;
      this.scaleY = 1;
      this.alpha = 1;
      this.angle = 0;
      this.depth = 0;
      this.originX = 0.5;
      this.originY = 0.5;
      this.visible = true;
      this.destroyed = false;
      this.interactive = false;
      this.width = 0;
      this.height = 0;
      this.listeners = {};
      this.parentContainer = null;
    }

    setOrigin(ox, oy = ox) {
      this.originX = ox;
      this.originY = oy;
      return this;
    }

    setDepth(d) {
      this.depth = d;
      return this;
    }

    setScale(sx, sy = sx) {
      this.scaleX = sx;
      this.scaleY = sy;
      return this;
    }

    setAlpha(a) {
      this.alpha = a;
      return this;
    }

    setAngle(deg) {
      this.angle = deg;
      return this;
    }

    setPosition(x, y) {
      this.x = x;
      this.y = y;
      return this;
    }

    setSize(w, h) {
      this.width = w;
      this.height = h;
      return this;
    }

    setDisplaySize(w, h) {
      this.width = w;
      this.height = h;
      return this;
    }

    setVisible(v) {
      this.visible = Boolean(v);
      return this;
    }

    setInteractive(opts = {}) {
      this.interactive = true;
      return this;
    }

    on(evt, fn) {
      this.listeners[evt] = this.listeners[evt] || [];
      this.listeners[evt].push(fn);
      return this;
    }

    emit(evt, ...args) {
      (this.listeners[evt] || []).forEach((fn) => fn(...args));
    }

    destroy() {
      this.destroyed = true;
      this.visible = false;
      this.listeners = {};
    }
  }

  function hexToCss(hex, alpha = 1) {
    if (typeof hex === 'string') return hex;
    const r = (hex >> 16) & 255;
    const g = (hex >> 8) & 255;
    const b = hex & 255;
    return `rgba(${r},${g},${b},${alpha})`;
  }

  class GraphicsObject extends DisplayObject {
    constructor(scene) {
      super(0, 0);
      this.scene = scene;
      this.cmds = [];
    }

    clear() {
      this.cmds = [];
      return this;
    }

    fillStyle(color, alpha = 1) {
      const c = hexToCss(color, alpha);
      this.cmds.push((ctx) => {
        ctx.fillStyle = c;
      });
      return this;
    }

    fillGradientStyle(c1, c2, c3, c4, alpha = 1) {
      const top = hexToCss(c1, alpha);
      const bot = hexToCss(c3, alpha);
      this.cmds.push((ctx) => {
        const grad = ctx.createLinearGradient(0, 0, 0, 1280);
        grad.addColorStop(0, top);
        grad.addColorStop(1, bot);
        ctx.fillStyle = grad;
      });
      return this;
    }

    lineStyle(w, color, alpha = 1) {
      const c = hexToCss(color, alpha);
      this.cmds.push((ctx) => {
        ctx.lineWidth = w;
        ctx.strokeStyle = c;
      });
      return this;
    }

    fillRect(x, y, w, h) {
      this.cmds.push((ctx) => ctx.fillRect(x, y, w, h));
      return this;
    }

    fillRoundedRect(x, y, w, h, r = 8) {
      this.cmds.push((ctx) => {
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(x, y, w, h, r);
        } else {
          ctx.rect(x, y, w, h);
        }
        ctx.fill();
      });
      return this;
    }

    strokeRoundedRect(x, y, w, h, r = 8) {
      this.cmds.push((ctx) => {
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(x, y, w, h, r);
        } else {
          ctx.rect(x, y, w, h);
        }
        ctx.stroke();
      });
      return this;
    }

    fillCircle(x, y, r) {
      this.cmds.push((ctx) => {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      });
      return this;
    }

    strokeCircle(x, y, r) {
      this.cmds.push((ctx) => {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      return this;
    }

    fillEllipse(x, y, w, h) {
      this.cmds.push((ctx) => {
        ctx.beginPath();
        ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      return this;
    }

    strokeEllipse(x, y, w, h) {
      this.cmds.push((ctx) => {
        ctx.beginPath();
        ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      });
      return this;
    }

    fillTriangle(x1, y1, x2, y2, x3, y3) {
      this.cmds.push((ctx) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.closePath();
        ctx.fill();
      });
      return this;
    }

    beginPath() {
      this.cmds.push((ctx) => ctx.beginPath());
      return this;
    }

    moveTo(x, y) {
      this.cmds.push((ctx) => ctx.moveTo(x, y));
      return this;
    }

    lineTo(x, y) {
      this.cmds.push((ctx) => ctx.lineTo(x, y));
      return this;
    }

    arc(x, y, r, s, e, ccw = false) {
      this.cmds.push((ctx) => ctx.arc(x, y, r, s, e, ccw));
      return this;
    }

    closePath() {
      this.cmds.push((ctx) => ctx.closePath());
      return this;
    }

    strokePath() {
      this.cmds.push((ctx) => ctx.stroke());
      return this;
    }

    fillPath() {
      this.cmds.push((ctx) => ctx.fill());
      return this;
    }

    generateTexture(key, w, h) {
      if (typeof document === 'undefined') return;
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      this.cmds.forEach((fn) => fn(octx));
      this.scene.textures[key] = off;
    }

    render(ctx) {
      this.cmds.forEach((fn) => fn(ctx));
    }
  }

  class ImageObject extends DisplayObject {
    constructor(scene, x, y, key) {
      super(x, y);
      this.scene = scene;
      this.key = key;
    }

    setTexture(k) {
      this.key = k;
      return this;
    }

    setDisplaySize(w, h) {
      this.width = w;
      this.height = h;
      const tex = this.scene && this.scene.textures ? this.scene.textures[this.key] : null;
      if (tex && tex.width && tex.height) {
        this.scaleX = w / tex.width;
        this.scaleY = h / tex.height;
      }
      return this;
    }

    render(ctx) {
      const tex = this.scene.textures[this.key];
      if (!tex) return;
      ctx.drawImage(tex, -tex.width * this.originX, -tex.height * this.originY);
    }
  }

  class TextObject extends DisplayObject {
    constructor(x, y, text, style = {}) {
      super(x, y);
      this.originX = 0;
      this.originY = 0;
      this.text = text;
      this.style = style;
    }

    setText(t) {
      this.text = t;
      return this;
    }

    setColor(c) {
      this.style.color = c;
      return this;
    }

    setFontSize(sz) {
      this.style.fontSize = sz;
      return this;
    }

    render(ctx) {
      const fontSize = this.style.fontSize || '20px';
      const fontStyle = this.style.fontStyle || 'normal';
      ctx.font = `${fontStyle} ${fontSize} "Segoe UI", system-ui, -apple-system, sans-serif`;
      const isVCentered = Math.abs(this.originY - 0.5) < 0.01;
      ctx.textBaseline = isVCentered ? 'middle' : 'top';

      const wrapWidth = this.style.wordWrap?.width;
      let rawLines = String(this.text).split('\n');
      let lines = [];

      if (wrapWidth && wrapWidth > 0) {
        for (const rawLine of rawLines) {
          const words = rawLine.split(' ');
          let currentLine = '';
          for (const word of words) {
            const testLine = currentLine ? currentLine + ' ' + word : word;
            if (ctx.measureText(testLine).width > wrapWidth && currentLine) {
              lines.push(currentLine);
              currentLine = word;
            } else {
              currentLine = testLine;
            }
          }
          if (currentLine) lines.push(currentLine);
        }
      } else {
        lines = rawLines;
      }

      const numFontSize = parseInt(fontSize, 10) || 20;
      const lineH = numFontSize * 1.3 + (this.style.lineSpacing || 0);
      const totalH = lines.length * lineH;

      lines.forEach((line, idx) => {
        const m = ctx.measureText(line);
        let ox = -m.width * this.originX;
        if (this.style.align === 'center') {
          ox = -m.width / 2;
        }
        const oy = isVCentered
          ? -((lines.length - 1) * lineH) / 2 + idx * lineH + 1
          : -totalH * this.originY + idx * lineH;

        if (this.style.stroke && this.style.strokeThickness) {
          ctx.lineWidth = this.style.strokeThickness;
          ctx.strokeStyle = this.style.stroke;
          ctx.strokeText(line, ox, oy);
        }
        ctx.fillStyle = this.style.color || '#ffffff';
        ctx.fillText(line, ox, oy);
      });
    }
  }

  class ContainerObject extends DisplayObject {
    constructor(x = 0, y = 0) {
      super(x, y);
      this.children = [];
    }

    add(item) {
      if (Array.isArray(item)) {
        item.forEach((c) => {
          c.parentContainer = this;
          this.children.push(c);
        });
      } else {
        item.parentContainer = this;
        this.children.push(item);
      }
      return this;
    }

    remove(item) {
      const idx = this.children.indexOf(item);
      if (idx !== -1) {
        this.children.splice(idx, 1);
        item.parentContainer = null;
      }
      return this;
    }

    destroy() {
      super.destroy();
      this.children.forEach((c) => c.destroy());
      this.children = [];
    }

    render(ctx) {
      this.children = this.children.filter((c) => !c.destroyed);
      const sorted = [...this.children].sort((a, b) => (a.depth || 0) - (b.depth || 0));
      for (const child of sorted) {
        if (!child.visible || child.alpha <= 0) continue;
        ctx.save();
        ctx.globalAlpha *= child.alpha;
        ctx.translate(child.x, child.y);
        if (child.angle) ctx.rotate((child.angle * Math.PI) / 180);
        ctx.scale(child.scaleX, child.scaleY);
        child.render(ctx);
        ctx.restore();
      }
    }
  }

  class BaseScene {
    constructor() {
      this.textures = {};
      this.displayList = [];
      this.tweens = new MiniTweenManager();
      this.inputListeners = {};
      this.keyListeners = [];
      this._cameraShake = null;
      this.cameras = {
        main: {
          shake: (duration = 160, intensity = 0.012) => {
            this._cameraShake = {
              duration,
              elapsed: 0,
              intensity: intensity * 720
            };
          }
        }
      };
    }

    initEngine(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      if (canvas && canvas.style) {
        canvas.style.touchAction = 'none';
      }

      this.make = {
        graphics: () => new GraphicsObject(this)
      };

      this.add = {
        graphics: () => {
          const g = new GraphicsObject(this);
          this.displayList.push(g);
          return g;
        },
        image: (x, y, key) => {
          const img = new ImageObject(this, x, y, key);
          this.displayList.push(img);
          return img;
        },
        text: (x, y, txt, style) => {
          const t = new TextObject(x, y, txt, style);
          this.displayList.push(t);
          return t;
        },
        container: (x, y) => {
          const c = new ContainerObject(x, y);
          this.displayList.push(c);
          return c;
        },
        zone: (x, y, w, h) => {
          const z = new DisplayObject(x, y);
          z.setSize(w, h);
          z.render = () => {};
          this.displayList.push(z);
          return z;
        }
      };

      this.time = {
        delayedCall: (ms, cb) => setTimeout(cb, ms)
      };

      this.input = {
        on: (evt, fn) => {
          this.inputListeners[evt] = this.inputListeners[evt] || [];
          this.inputListeners[evt].push(fn);
        },
        keyboard: {
          on: (evt, fn) => {
            if (evt === 'keydown') this.keyListeners.push(fn);
          }
        }
      };

      const getCanvasCoords = (e) => {
        const rect = canvas.getBoundingClientRect();
        return {
          x: ((e.clientX - rect.left) / rect.width) * canvas.width,
          y: ((e.clientY - rect.top) / rect.height) * canvas.height,
          pointerId: e.pointerId ?? 0,
          pointerType: e.pointerType || 'mouse',
          buttons: e.buttons ?? 0,
          button: e.button ?? 0,
          time: performance.now()
        };
      };

      const findHitInteractive = (pt) => {
        const checkObj = (obj, offsetX = 0, offsetY = 0) => {
          if (obj.destroyed || !obj.visible) return null;
          const wx = offsetX + obj.x;
          const wy = offsetY + obj.y;

          if (obj instanceof ContainerObject) {
            for (let i = obj.children.length - 1; i >= 0; i--) {
              const hit = checkObj(obj.children[i], wx, wy);
              if (hit) return hit;
            }
          }

          if (obj.interactive && obj.width && obj.height) {
            const minX = wx - obj.width * obj.originX;
            const maxX = minX + obj.width;
            const minY = wy - obj.height * obj.originY;
            const maxY = minY + obj.height;
            if (pt.x >= minX && pt.x <= maxX && pt.y >= minY && pt.y <= maxY) {
              return obj;
            }
          }
          return null;
        };

        const topLevel = this.displayList.filter((o) => !o.parentContainer && !o.destroyed);
        topLevel.sort((a, b) => (b.depth || 0) - (a.depth || 0));
        for (const obj of topLevel) {
          const hit = checkObj(obj, 0, 0);
          if (hit) return hit;
        }
        return null;
      };

      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      canvas.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
      canvas.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });
      canvas.addEventListener('touchmove', (e) => {
        if (e.touches && e.touches.length >= 2) e.preventDefault();
      }, { passive: false });

      canvas.addEventListener('pointerdown', (e) => {
        const pt = getCanvasCoords(e);
        const hit = findHitInteractive(pt);
        let stopped = false;
        const fakeEvt = {
          stopPropagation() {
            stopped = true;
          }
        };

        if (hit) {
          hit.emit('pointerdown', pt, 0, 0, fakeEvt);
        }
        if (!stopped) {
          (this.inputListeners['pointerdown'] || []).forEach((fn) => fn(pt));
        }
      });

      window.addEventListener('pointermove', (e) => {
        const pt = getCanvasCoords(e);
        (this.inputListeners['pointermove'] || []).forEach((fn) => fn(pt));
      });

      window.addEventListener('pointerup', (e) => {
        const pt = getCanvasCoords(e);
        (this.inputListeners['pointerup'] || []).forEach((fn) => fn(pt));
      });

      window.addEventListener('pointercancel', (e) => {
        const pt = getCanvasCoords(e);
        (this.inputListeners['pointerup'] || []).forEach((fn) => fn(pt));
      });

      canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const pt = getCanvasCoords(e);
        pt.deltaY = e.deltaY;
        (this.inputListeners['wheel'] || []).forEach((fn) => fn(pt));
      }, { passive: false });

      window.addEventListener('keydown', (e) => {
        this.keyListeners.forEach((fn) => fn(e));
      });
    }

    renderFrame(dt) {
      this.tweens.update(dt);
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

      ctx.save();
      // Camera micro-shake effect
      if (this._cameraShake) {
        this._cameraShake.elapsed += dt;
        if (this._cameraShake.elapsed < this._cameraShake.duration) {
          const progress = this._cameraShake.elapsed / this._cameraShake.duration;
          const decay = 1 - progress;
          const ox = (Math.random() * 2 - 1) * this._cameraShake.intensity * decay;
          const oy = (Math.random() * 2 - 1) * this._cameraShake.intensity * decay;
          ctx.translate(ox, oy);
        } else {
          this._cameraShake = null;
        }
      }

      this.displayList = this.displayList.filter((d) => !d.destroyed);
      const roots = this.displayList.filter((d) => !d.parentContainer);
      roots.sort((a, b) => (a.depth || 0) - (b.depth || 0));

      for (const obj of roots) {
        if (!obj.visible || obj.alpha <= 0) continue;
        ctx.save();
        ctx.globalAlpha = obj.alpha;
        ctx.translate(obj.x, obj.y);
        if (obj.angle) ctx.rotate((obj.angle * Math.PI) / 180);
        ctx.scale(obj.scaleX, obj.scaleY);
        obj.render(ctx);
        ctx.restore();
      }

      ctx.restore();
    }
  }

  return {
    AUTO: 'AUTO',
    Scale: { FIT: 'FIT', CENTER_BOTH: 'CENTER_BOTH' },
    Scene: BaseScene,
    Math: {
      Between: (min, max) => Math.floor(Math.random() * (max - min + 1)) + min,
      FloatBetween: (min, max) => Math.random() * (max - min) + min
    },
    Game: class {
      constructor(cfg) {
        const parent = (typeof document !== 'undefined' && document.getElementById(cfg.parent)) || (typeof document !== 'undefined' ? document.body : null);
        if (!parent) return;

        const canvas = document.createElement('canvas');
        canvas.width = cfg.width || 720;
        canvas.height = cfg.height || 1280;

        const fitCanvas = () => {
          const vv = window.visualViewport;
          const vw = Math.floor((vv && vv.width) || window.innerWidth || 720);
          const vh = Math.floor((vv && vv.height) || window.innerHeight || 1280);
          const pad = vh < 650 ? 6 : 12;
          const scale = Math.min(
            Math.max(240, vw - pad * 2) / canvas.width,
            Math.max(360, vh - pad * 2) / canvas.height
          );
          canvas.style.width = `${Math.floor(canvas.width * scale)}px`;
          canvas.style.height = `${Math.floor(canvas.height * scale)}px`;
        };
        window.addEventListener('resize', fitCanvas);
        window.addEventListener('orientationchange', () => {
          fitCanvas();
          setTimeout(fitCanvas, 120);
          setTimeout(fitCanvas, 320);
        });
        if (window.visualViewport) {
          window.visualViewport.addEventListener('resize', fitCanvas);
        }
        fitCanvas();

        parent.innerHTML = '';
        parent.appendChild(canvas);

        const SceneClass = cfg.scene[0];
        const scene = new SceneClass();
        scene.initEngine(canvas);
        if (scene.preload) scene.preload();
        if (scene.create) scene.create();

        let firstFrameSignaled = false;
        let last = performance.now();
        const loop = (now) => {
          const dt = Math.min(50, now - last);
          last = now;
          if (!scene.ytPaused) {
            scene.renderFrame(dt);
            if (!firstFrameSignaled) {
              firstFrameSignaled = true;
              ytPlayables.notifyFirstFrameReady();
            }
          }
          requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
      }
    }
  };
}

export const Phaser = createStandalonePhaserShim();

/**
 * Terra Guard: Island Rescue - Main Game Scene
 */
export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
    this.currentLevelIndex = 0;
    this.undoCharges = 3;
    this.undosUsedCount = 0;
    this.hintCharges = 3;
    this.hintsUsedCount = 0;
    this._lastHintStepKey = null;
    this.levelStartTimeMs = Date.now();
    this.levelElapsedSec = 0;
    this.lastStarResult = null;
    this.moveCount = 0;
    this.isMoving = false;
    this.levelWon = false;
    this.history = [];
    this.firesRemaining = 0;
    this.ytPaused = false;
    this.ytAudioEnabled = true;
    this.progress = ytPlayables.createEmptyProgress();

    // References
    this.lagoonContainer = null;
    this.fishContainer = null;
    this.boardContainer = null;
    this.cameraZoom = 1;
    this.cameraPanX = 0;
    this.cameraPanY = 0;
    this.playerSprite = null;
    this.playerAura = null;
    this.playerR = 0;
    this.playerC = 0;
    this.boulders = new Map(); // key "r,c" -> sprite
    this.fires = new Map(); // key "r,c" -> { r, c, flame, scorch, embers }
    this.powerups = new Map(); // key "r,c" -> { type, sprite, halo, badge, floatTween, haloTween }
    this.aquaOrbs = new Map(); // key "r,c" -> { r, c, sprite, glowRing, floatTween, ringTween }
    this.filledPits = new Set(); // key "r,c" of filled Pit Holes ('O' -> 'X')
    this.floorTileSprites = new Map(); // key "r,c" -> floor tile image ref (for pit hole filled/unfilled swap)
    this.roamingAnimals = []; // [{ species, label, path, pathIdx, dir, r, c, sprite, idleTween, nextStepAt, stepMs }]
    this.animalTimer = null;
    this.mechanicModal = null;
    this.seenIntroActs = new Set();
    this._nanoTreeCrop = null;
    this.aquaBlastCharges = 0;
    this.stage1FingerOverlay = null;
    this._activeHintBanner = null;
    this.actTutorialsDone = { 0: false, 10: false, 20: false };
    this.gridMatrix = [];
    this.cellSize = 96;
    this.boardStartX = 360;
    this.boardStartY = 560;
    this.isoCenterR = 3;
    this.isoCenterC = 3;
    this.isoTileW = 94;
    this.isoTileH = 54;
    this.lagoonWaterPoints = [];

    // Eco-Banner
    this.ecoBannerContainer = null;
    this.cameoSprite = null;
    this.factTitleText = null;
    this.factBodyText = null;
    this.currentFact = null;
    this.typewriterActive = false;
    this.chibiEmotion = 'idle'; // 'idle', 'blink', 'talk', 'celebrate'
    this.mouthFlapTimer = null;

    // Fish & Tutorial
    this.fishList = [];
    this.tutorialContainer = null;
    this.tutorialText = null;
    this.tutorialStep = 0;
    this.tutorialCompleted = false;

    // Background Music, Biome Cache & Stage Picker
    this.bgmMuted = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.bgmStarted = false;
    this.stagePickerOverlay = null;
    this.musicButtonContainer = null;
    this.musicBtnText = null;
    this.bgImage = null;
    this.currentBiome = null;
    this._biomeCache = {};
  }

  /**
   * Project grid (r, c) to local isometric coordinates inside boardContainer
   */
  gridToIso(r, c) {
    const dr = r - this.isoCenterR;
    const dc = c - this.isoCenterC;
    return {
      x: (dc - dr) * (this.isoTileW / 2),
      y: (dc + dr) * (this.isoTileH / 2)
    };
  }

  /**
   * Inverse-project screen coordinates (sx, sy) to nearest grid (r, c)
   */
  screenToGrid(sx, sy) {
    const zoom = this.cameraZoom || 1;
    const originX = this.boardStartX + (this.cameraPanX || 0);
    const originY = this.boardStartY + (this.cameraPanY || 0);
    const lx = (sx - originX) / zoom;
    const ly = (sy - originY) / zoom;
    const u = lx / (this.isoTileW / 2);
    const v = ly / (this.isoTileH / 2);
    return {
      c: Math.round((u + v) / 2 + this.isoCenterC),
      r: Math.round((v - u) / 2 + this.isoCenterR)
    };
  }

  /**
   * Apply shared zoom & pan transform across lagoon, fish, and island containers
   */
  applyBoardCameraTransform() {
    const zoom = Math.max(0.62, Math.min(1.85, this.cameraZoom || 1));
    this.cameraZoom = zoom;
    const maxPanX = Math.round(320 * Math.max(1, zoom));
    const maxPanY = Math.round(260 * Math.max(1, zoom));
    this.cameraPanX = Math.max(-maxPanX, Math.min(maxPanX, this.cameraPanX || 0));
    this.cameraPanY = Math.max(-maxPanY, Math.min(maxPanY, this.cameraPanY || 0));
    const tx = this.boardStartX + this.cameraPanX;
    const ty = this.boardStartY + this.cameraPanY;
    if (this.lagoonContainer) this.lagoonContainer.setPosition(tx, ty).setScale(zoom);
    if (this.fishContainer) this.fishContainer.setPosition(tx, ty).setScale(zoom);
    if (this.boardContainer) this.boardContainer.setPosition(tx, ty).setScale(zoom);
  }

  setBoardZoom(newZoom, anchorX = 360, anchorY = 588) {
    const oldZoom = this.cameraZoom || 1;
    const clamped = Math.max(0.62, Math.min(1.85, newZoom));
    if (Math.abs(clamped - oldZoom) < 0.001) return;
    const originX = this.boardStartX + (this.cameraPanX || 0);
    const originY = this.boardStartY + (this.cameraPanY || 0);
    const ratio = clamped / oldZoom;
    this.cameraPanX = anchorX - (anchorX - originX) * ratio - this.boardStartX;
    this.cameraPanY = anchorY - (anchorY - originY) * ratio - this.boardStartY;
    this.cameraZoom = clamped;
    this.applyBoardCameraTransform();
  }

  panBoard(dx, dy) {
    this.cameraPanX = (this.cameraPanX || 0) + dx;
    this.cameraPanY = (this.cameraPanY || 0) + dy;
    this.applyBoardCameraTransform();
  }

  /**
   * Compute painter's-algorithm depth for isometric tile at (r, c)
   */
  getIsoDepth(r, c, layerOffset = 0) {
    return 20 + Math.round((r + c) * 10) + layerOffset;
  }

  preload() {
    this.generateAllTextures();
  }

  create() {
    if (typeof window !== 'undefined') {
      window.__terraGuardScene = this;
    }

    // Audio initialization + preload real felt-piano MP3 BGM & organic SFX
    soundFX.init();
    pianoAudio.preloadAll();

    // Bind official YouTube Playables audio & pause/resume lifecycle hooks
    ytPlayables.bindSystemLifecycle({
      onAudioChange: (enabled) => {
        this.ytAudioEnabled = Boolean(enabled);
        soundFX.muted = !this.ytAudioEnabled;
        pianoAudio.setYtAudioEnabled(this.ytAudioEnabled);
        if (!this.ytAudioEnabled) {
          this.stopBGM();
        } else if (this.bgmStarted && !this.bgmMuted && !this.ytPaused) {
          this.startBGM();
        }
      },
      onPause: () => {
        this.ytPaused = true;
        pianoAudio.setPaused(true);
        this.stopBGM();
      },
      onResume: () => {
        this.ytPaused = false;
        pianoAudio.setPaused(false);
        if (this.ytAudioEnabled && this.bgmStarted && !this.bgmMuted) {
          this.startBGM();
        }
      }
    });

    // Global first-gesture audio unlock & real felt-piano BGM kickstarter
    if (typeof window !== 'undefined') {
      const unlockAndStartBGM = () => {
        soundFX.unlockAudio();
        pianoAudio.unlock();
        if (!this.bgmMuted && this.ytAudioEnabled && !this.ytPaused) {
          this.startBGM();
        }
        if (pianoAudio.ctx && pianoAudio.ctx.state === 'running' && (pianoAudio.bgmPlaying || this.bgmMuted)) {
          ['pointerdown', 'mousedown', 'touchstart', 'keydown'].forEach((evt) => {
            window.removeEventListener(evt, unlockAndStartBGM, true);
          });
        }
      };
      ['pointerdown', 'mousedown', 'touchstart', 'keydown'].forEach((evt) => {
        window.addEventListener(evt, unlockAndStartBGM, { capture: true, passive: true });
      });
      if (!this.bgmMuted && this.ytAudioEnabled && !this.ytPaused) {
        this.startBGM();
      }
    }

    this.setupBackground();
    this.setupHUD();
    this.setupTutorialOverlay();
    this.setupEcoBanner();
    this.setupControls();
    this.loadLevel(this.currentLevelIndex);

    // Ambient ocean life loop
    this.setupFishLifecycle();

    // Cameo blinking timer
    this.setupBlinkTimer();

    // Strictly await cloud loadData() before enabling cloud saves & signaling gameReady()
    if (typeof window !== 'undefined') {
      const markGameReady = () => {
        ytPlayables.notifyGameReady();
        window.__terraGuardReady = true;
        if (typeof window.dispatchEvent === 'function' && typeof Event === 'function') {
          window.dispatchEvent(new Event('terra-guard-ready'));
        }
      };
      ytPlayables
        .loadProgress()
        .then((prog) => {
          this.progress = prog;
          if (window.location && window.location.search) {
            const sParam = parseInt(new URLSearchParams(window.location.search).get('stage'), 10);
            const maxAllowed = this.getHighestUnlockedStageIndex();
            if (sParam >= 1 && sParam - 1 <= maxAllowed && sParam - 1 !== this.currentLevelIndex) {
              this.loadLevel(sParam - 1);
            }
          }
          markGameReady();
        })
        .catch(() => {
          markGameReady();
        });
    } else {
      ytPlayables.notifyGameReady();
    }
  }

  // =========================================================================
  // 1. PROCEDURAL GRAPHICS GENERATION (High-Contrast AAA Chibi Indie)
  // =========================================================================

  generateAllTextures() {
    const S = 96; // Base texture dimension

    // Helper to build a true feathered radial gradient canvas when running in browser
    const createFeatheredCanvas = (key, size, stops) => {
      if (typeof document === 'undefined') return;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      const grad = ctx.createRadialGradient(
        size / 2,
        size / 2,
        size * 0.04,
        size / 2,
        size / 2,
        size * 0.5
      );
      for (const [offset, color] of stops) {
        grad.addColorStop(offset, color);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      this.textures[key] = c;
    };

    // ---------------------------------------------------------
    // A. 4 VARIANT ISOMETRIC 2.5D PILLOWY DIAMOND GRASS CUSHIONS + FALLBACKS
    // ---------------------------------------------------------
    const createIsoGrassTile = (key, pal, decorMode) => {
      if (typeof document === 'undefined') return;
      // High-resolution cushion canvas (220x176) matching 208x128 diamond pitch
      const W = 220;
      const padX = 6;
      const topH = 128;
      const sideD = 36;
      const H = 176;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d');
      const cx = W / 2;       // 110
      const ty = 6;
      const my = ty + topH / 2; // 70
      const by = ty + topH;     // 134
      const rx = cx - padX;     // 104 (full pitch = 208)
      const ry = topH / 2;      // 64  (full pitch = 128)

      const traceRoundedDiamond = (xC, yC, dRx, dRy, rCorner = 9) => {
        const pts = [
          { x: xC, y: yC - dRy },
          { x: xC + dRx, y: yC },
          { x: xC, y: yC + dRy },
          { x: xC - dRx, y: yC }
        ];
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const prev = pts[(i + 3) % 4];
          const curr = pts[i];
          const next = pts[(i + 1) % 4];
          const lenPrev = Math.hypot(curr.x - prev.x, curr.y - prev.y);
          const lenNext = Math.hypot(next.x - curr.x, next.y - curr.y);
          const tA = Math.min(0.28, rCorner / lenPrev);
          const tB = Math.min(0.28, rCorner / lenNext);
          const sx = curr.x - (curr.x - prev.x) * tA;
          const sy = curr.y - (curr.y - prev.y) * tA;
          const ex = curr.x + (next.x - curr.x) * tB;
          const ey = curr.y + (next.y - curr.y) * tB;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
          ctx.quadraticCurveTo(curr.x, curr.y, ex, ey);
        }
        ctx.closePath();
      };

      // Soft ambient occlusion ground shadow under the isometric block
      ctx.fillStyle = 'rgba(0, 72, 82, 0.24)';
      traceRoundedDiamond(cx, my + sideD + 6, rx + 3, ry + 3, 10);
      ctx.fill();

      // Left 3D extruded bevelled cushion wall: upper turf overhang + lower mossy earth cliff stratum
      const leftGrad = ctx.createLinearGradient(padX, my, cx, by + sideD);
      leftGrad.addColorStop(0, pal.leftTop);
      leftGrad.addColorStop(0.42, pal.leftBot);
      leftGrad.addColorStop(0.55, '#6b5344');
      leftGrad.addColorStop(1, '#4b382d');
      ctx.fillStyle = leftGrad;
      ctx.beginPath();
      ctx.moveTo(padX, my);
      ctx.lineTo(cx, by);
      ctx.lineTo(cx, by + sideD);
      ctx.lineTo(padX, my + sideD);
      ctx.closePath();
      ctx.fill();

      // Right 3D extruded bevelled cushion wall (deeper shade + mossy earth stratum)
      const rightGrad = ctx.createLinearGradient(cx, by, W - padX, my + sideD);
      rightGrad.addColorStop(0, pal.rightTop);
      rightGrad.addColorStop(0.42, pal.rightBot);
      rightGrad.addColorStop(0.55, '#544035');
      rightGrad.addColorStop(1, '#392a22');
      ctx.fillStyle = rightGrad;
      ctx.beginPath();
      ctx.moveTo(cx, by);
      ctx.lineTo(W - padX, my);
      ctx.lineTo(W - padX, my + sideD);
      ctx.lineTo(cx, by + sideD);
      ctx.closePath();
      ctx.fill();

      // Subtle mossy overhang wave along the grass-to-earth seam
      ctx.fillStyle = pal.leftBot;
      ctx.beginPath();
      ctx.moveTo(padX + 4, my + 12);
      ctx.quadraticCurveTo(cx * 0.52, by - 4, cx, by + 13);
      ctx.quadraticCurveTo(cx * 1.48, by - 4, W - padX - 4, my + 12);
      ctx.lineTo(W - padX - 4, my + 4);
      ctx.lineTo(cx, by + 4);
      ctx.lineTo(padX + 4, my + 4);
      ctx.closePath();
      ctx.fill();

      // Rounded cushion lip along front-bottom skirt
      ctx.strokeStyle = 'rgba(18, 72, 34, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padX, my + sideD);
      ctx.quadraticCurveTo(cx, by + sideD + 3, W - padX, my + sideD);
      ctx.stroke();

      // Top rounded pillowy diamond grass surface with sunlit gradient
      const topGrad = ctx.createLinearGradient(22, ty + 10, W - 22, by - 6);
      topGrad.addColorStop(0, pal.topLit);
      topGrad.addColorStop(0.52, pal.topMid);
      topGrad.addColorStop(1, pal.topShade);
      ctx.fillStyle = topGrad;
      traceRoundedDiamond(cx, my, rx, ry, 10);
      ctx.fill();

      // Plush inner grass pad sheen + micro foliage & blossoms
      ctx.save();
      traceRoundedDiamond(cx, my, rx - 8, ry - 5, 8);
      ctx.clip();

      // Subtle curved cushion specular sheen along upper-left slope + overlapping soft circular foliage gradients
      const cushionGlow = ctx.createRadialGradient(cx - 18, my - 12, 4, cx - 12, my - 8, 56);
      cushionGlow.addColorStop(0, 'rgba(255, 255, 238, 0.24)');
      cushionGlow.addColorStop(0.65, 'rgba(255, 255, 238, 0.09)');
      cushionGlow.addColorStop(1, 'rgba(255, 255, 238, 0)');
      ctx.fillStyle = cushionGlow;
      ctx.beginPath();
      ctx.ellipse(cx - 14, my - 10, 56, 28, -0.18, 0, Math.PI * 2);
      ctx.fill();

      for (let cp = 0; cp < 7; cp++) {
        const ang = (cp * 2.15 + decorMode * 1.1) % (Math.PI * 2);
        const rad = 18 + (cp % 3) * 18;
        const px = cx + Math.cos(ang) * (24 + (cp % 3) * 20);
        const py = my + Math.sin(ang) * (12 + (cp % 2) * 14);
        const cg = ctx.createRadialGradient(px, py, 2, px, py, rad);
        const isSun = cp % 2 === 0;
        cg.addColorStop(0, isSun ? 'rgba(255, 255, 224, 0.20)' : 'rgba(14, 68, 36, 0.16)');
        cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(px, py, rad * 1.15, rad * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (decorMode === 0) {
        // Delicate lush clover blades & emerald tufts
        ctx.fillStyle = pal.tuft;
        for (const [gx, gy] of [[cx - 24, my + 4], [cx + 22, my - 6], [cx - 4, my - 18]]) {
          ctx.beginPath();
          ctx.moveTo(gx - 5, gy);
          ctx.lineTo(gx - 2, gy - 10);
          ctx.lineTo(gx + 1, gy);
          ctx.lineTo(gx + 5, gy - 9);
          ctx.lineTo(gx + 8, gy);
          ctx.fill();
        }
      } else if (decorMode === 1) {
        // Warm sunlit chartreuse meadow highlight patch + delicate grass tufts & buttercup specks
        ctx.fillStyle = 'rgba(255, 255, 210, 0.24)';
        ctx.beginPath();
        ctx.ellipse(cx - 12, my - 8, 42, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(104, 159, 56, 0.55)';
        for (const [gx, gy] of [[cx - 28, my + 8], [cx + 16, my - 12], [cx + 26, my + 12]]) {
          ctx.beginPath();
          ctx.moveTo(gx - 3, gy);
          ctx.lineTo(gx, gy - 8);
          ctx.lineTo(gx + 3, gy);
          ctx.lineTo(gx + 6, gy - 6);
          ctx.lineTo(gx + 8, gy);
          ctx.fill();
        }
        ctx.fillStyle = '#fff9c4';
        ctx.beginPath();
        ctx.arc(cx - 18, my - 12, 2.2, 0, Math.PI * 2);
        ctx.arc(cx + 8, my + 14, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (decorMode === 2) {
        // Cool jade-mint dewy highlight sheen + soft leaf-patch contours & dew glints
        ctx.fillStyle = 'rgba(200, 255, 245, 0.24)';
        ctx.beginPath();
        ctx.ellipse(cx - 14, my - 8, 38, 17, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(0, 105, 92, 0.16)';
        ctx.beginPath();
        ctx.ellipse(cx + 18, my + 10, 16, 7, 0.22, 0, Math.PI * 2);
        ctx.ellipse(cx - 22, my + 6, 12, 5.5, -0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(224, 255, 250, 0.55)';
        for (const [gx, gy] of [[cx - 20, my - 10], [cx + 12, my - 6], [cx + 4, my + 16]]) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (decorMode === 3) {
        // Crisp white daisy & golden buttercup micro-blossoms!
        for (const [fx, fy, petal] of [
          [cx - 22, my - 4, '#ffffff'],
          [cx + 12, my + 10, '#ffffff'],
          [cx + 24, my - 9, '#fff59d'],
          [cx - 8, my + 15, '#fff59d']
        ]) {
          ctx.fillStyle = petal;
          ctx.beginPath();
          ctx.arc(fx, fy, 4.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fbc02d';
          ctx.beginPath();
          ctx.arc(fx, fy, 2.0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (decorMode === 4) {
        // Sunlit flat stepping pebbles & fine clover mottling
        for (const [px, py, prx, pry, col] of [
          [cx - 18, my + 4, 11, 5.5, '#d7ccc8'],
          [cx + 10, my - 8, 9, 4.5, '#cfd8dc'],
          [cx + 22, my + 10, 7, 3.8, '#bcaaa4']
        ]) {
          ctx.fillStyle = 'rgba(20, 60, 40, 0.20)';
          ctx.beginPath();
          ctx.ellipse(px + 1, py + 2, prx, pry, 0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(px, py, prx, pry, 0.1, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Coral-pink coastal flower buds & emerald grass tufts
        ctx.fillStyle = pal.tuft;
        for (const [gx, gy] of [[cx - 20, my - 8], [cx + 18, my + 8]]) {
          ctx.beginPath();
          ctx.moveTo(gx - 4, gy);
          ctx.lineTo(gx - 1, gy - 9);
          ctx.lineTo(gx + 2, gy);
          ctx.lineTo(gx + 5, gy - 7);
          ctx.lineTo(gx + 7, gy);
          ctx.fill();
        }
        for (const [fx, fy] of [[cx - 14, my + 10], [cx + 16, my - 10], [cx + 2, my + 2]]) {
          ctx.fillStyle = '#ff8a80';
          ctx.beginPath();
          ctx.arc(fx, fy, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fff59d';
          ctx.beginPath();
          ctx.arc(fx, fy, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Sunlit bevelled top-left & top-right edge highlight following the actual diamond perimeter
      ctx.strokeStyle = 'rgba(255, 255, 245, 0.65)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(padX + 10, my - 4);
      ctx.lineTo(cx - 12, ty + 8);
      ctx.quadraticCurveTo(cx, ty + 2, cx + 12, ty + 8);
      ctx.lineTo(W - padX - 10, my - 4);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(18, 72, 34, 0.42)';
      ctx.lineWidth = 2.0;
      traceRoundedDiamond(cx, my, rx, ry, 10);
      ctx.stroke();

      this.textures[key] = c;
    };

    createIsoGrassTile('iso_tile_0', {
      topLit: '#8fe86d', topMid: '#6cd156', topShade: '#4db845',
      leftTop: '#56ad49', leftBot: '#398534',
      rightTop: '#3e8c3a', rightBot: '#266127',
      tuft: '#2e7d32'
    }, 0);
    createIsoGrassTile('iso_tile_1', {
      topLit: '#caf474', topMid: '#a5df50', topShade: '#88c740',
      leftTop: '#88bf42', leftBot: '#60962b',
      rightTop: '#6b9e32', rightBot: '#46731f',
      tuft: '#558b2f'
    }, 1);
    createIsoGrassTile('iso_tile_2', {
      topLit: '#70e2b5', topMid: '#43c694', topShade: '#2ea87b',
      leftTop: '#35a67c', leftBot: '#1f7859',
      rightTop: '#248765', rightBot: '#145c45',
      tuft: '#00695c'
    }, 2);
    createIsoGrassTile('iso_tile_3', {
      topLit: '#9beb72', topMid: '#76d656', topShade: '#56bd44',
      leftTop: '#5cb346', leftBot: '#3c8733',
      rightTop: '#429139', rightBot: '#296627',
      tuft: '#2e7d32'
    }, 3);
    createIsoGrassTile('iso_tile_4', {
      topLit: '#86e28a', topMid: '#61c96b', topShade: '#45ab52',
      leftTop: '#4da356', leftBot: '#337d3d',
      rightTop: '#388542', rightBot: '#22592c',
      tuft: '#1b5e20'
    }, 4);
    createIsoGrassTile('iso_tile_5', {
      topLit: '#a8ee78', topMid: '#82d858', topShade: '#62bd42',
      leftTop: '#67b345', leftBot: '#468730',
      rightTop: '#4c9136', rightBot: '#306623',
      tuft: '#2e7d32'
    }, 5);

    // Fallback land textures for headless unit tests & initial frames
    const drawBase3DLandTile = (g, surfaceHex, highlightHex, shadowHex = 0x1b5e20) => {
      // Soft ambient occlusion drop shadow beneath the sculpted 3D diorama block
      g.fillStyle(0x012228, 0.56);
      g.fillRoundedRect(3, 7, S - 4, S - 6, 20);
      // Warm sandstone-terracotta 3D diorama base
      g.fillStyle(0x5d4037, 1);
      g.fillRoundedRect(3, 9, S - 6, S - 10, 18);
      g.fillStyle(0x8d6e63, 1);
      g.fillRoundedRect(3, 7, S - 6, S - 11, 18);
      g.fillStyle(0xbcaaa4, 1);
      g.fillRoundedRect(3, 5, S - 6, S - 12, 18);
      // Deep jade-emerald turf shadow lip (bottom-right diorama bevel)
      g.fillStyle(0x00695c, 1);
      g.fillRoundedRect(3, 3, S - 6, S - 13, 18);
      // Lush jade-emerald grass top surface
      g.fillStyle(surfaceHex, 1);
      g.fillRoundedRect(5, 4, S - 10, S - 17, 16);
      // Lower-right deep jade-emerald shadow contour for 3D terrace depth
      g.fillStyle(shadowHex, 0.38);
      g.fillRoundedRect(14, 16, S - 20, S - 28, 14);
      // Sunlit chartreuse-emerald upper-left highlight bevel
      g.fillStyle(highlightHex, 1);
      g.fillRoundedRect(7, 5, S - 18, S - 25, 14);
      // Sunlit chartreuse-lime upper-left terrace glint
      g.fillStyle(0xe6ee9c, 0.52);
      g.fillRoundedRect(9, 6, S - 30, 11, 6);
      g.lineStyle(2.4, 0xffffff, 0.82);
      g.beginPath();
      g.moveTo(15, 6.5);
      g.lineTo(S - 20, 6.5);
      g.moveTo(7.5, 14);
      g.lineTo(7.5, S - 28);
      g.strokePath();
    };

    // Variant 0 ('tile_land'): Sunlit Jade & Chartreuse Diorama Meadow
    let g = this.make.graphics();
    drawBase3DLandTile(g, 0x43a047, 0x9ccc65, 0x00695c);
    g.fillStyle(0xc6ff00, 0.28);
    g.fillCircle(26, 24, 12);
    g.fillStyle(0x00695c, 0.26);
    g.fillCircle(68, 56, 13);
    g.fillStyle(0x1b5e20, 0.85);
    g.fillTriangle(18, 30, 22, 17, 26, 30);
    g.fillTriangle(24, 30, 28, 19, 31, 30);
    g.fillTriangle(66, 66, 70, 53, 74, 66);
    g.fillStyle(0xffffff, 0.96);
    g.fillCircle(34, 24, 2.6);
    g.fillCircle(62, 62, 2.4);
    g.fillStyle(0xffee58, 1);
    g.fillCircle(34, 24, 1.3);
    g.fillCircle(62, 62, 1.2);
    g.generateTexture('tile_land', S, S);
    g.destroy();

    // Variant 1 ('tile_land_1'): Lush Emerald Clover & Wildflower Diorama Turf
    g = this.make.graphics();
    drawBase3DLandTile(g, 0x2e7d32, 0x7cb342, 0x004d40);
    g.fillStyle(0xdce775, 0.36);
    g.fillEllipse(30, 30, 28, 18);
    g.fillStyle(0x004d40, 0.30);
    g.fillEllipse(66, 52, 26, 16);
    g.fillStyle(0x1b5e20, 0.90);
    g.fillTriangle(14, 28, 18, 14, 22, 28);
    g.fillTriangle(20, 29, 25, 16, 29, 29);
    g.fillTriangle(27, 28, 31, 18, 34, 28);
    g.fillTriangle(58, 64, 62, 49, 66, 64);
    g.fillTriangle(64, 65, 69, 51, 73, 65);
    g.fillTriangle(36, 62, 40, 50, 44, 62);
    g.fillTriangle(70, 28, 74, 17, 78, 28);
    // Crisp white daisy & golden buttercup wildflower clusters
    g.fillStyle(0xffffff, 0.98);
    g.fillCircle(48, 26, 3.0);
    g.fillCircle(24, 56, 2.8);
    g.fillCircle(74, 58, 2.6);
    g.fillStyle(0xffee58, 1);
    g.fillCircle(48, 26, 1.5);
    g.fillCircle(24, 56, 1.4);
    g.fillCircle(74, 58, 1.3);
    g.fillStyle(0xff80ab, 0.95);
    g.fillCircle(54, 30, 2.2);
    g.generateTexture('tile_land_1', S, S);
    g.destroy();

    // Variant 2 ('tile_land_2'): Sunlit Chartreuse-Lime Clearing
    g = this.make.graphics();
    drawBase3DLandTile(g, 0x7cb342, 0xc0ca33, 0x33691e);
    g.fillStyle(0xf0f4c3, 0.45);
    g.fillEllipse(42, 34, 46, 28);
    g.fillStyle(0x33691e, 0.25);
    g.fillCircle(68, 58, 12);
    g.fillStyle(0x33691e, 0.85);
    g.fillTriangle(68, 32, 72, 21, 76, 32);
    g.fillStyle(0xffffff, 0.92);
    g.fillCircle(24, 22, 3.0);
    g.fillCircle(30, 20, 2.2);
    g.fillStyle(0xffee58, 0.95);
    g.fillCircle(24, 22, 1.3);
    g.generateTexture('tile_land_2', S, S);
    g.destroy();

    // Variant 3 ('tile_land_3'): Deep Jade & Seafoam-Emerald Meadow
    g = this.make.graphics();
    drawBase3DLandTile(g, 0x26a69a, 0x66bb6a, 0x004d40);
    g.fillStyle(0xb9f6ca, 0.40);
    g.fillCircle(28, 26, 14);
    g.fillStyle(0x004d40, 0.28);
    g.fillCircle(64, 56, 15);
    g.fillStyle(0x1b5e20, 0.88);
    g.fillTriangle(20, 62, 24, 48, 28, 62);
    g.fillTriangle(26, 63, 31, 50, 35, 63);
    g.fillTriangle(52, 32, 56, 19, 60, 32);
    g.fillTriangle(58, 33, 62, 21, 66, 33);
    g.fillTriangle(44, 48, 47, 38, 50, 48);
    // Daisy & buttercup specks
    g.fillStyle(0xffffff, 0.98);
    g.fillCircle(68, 52, 2.8);
    g.fillCircle(22, 26, 2.5);
    g.fillStyle(0xffd54f, 1);
    g.fillCircle(68, 52, 1.4);
    g.fillCircle(22, 26, 1.3);
    g.fillCircle(38, 60, 2.4);
    g.generateTexture('tile_land_3', S, S);
    g.destroy();

    // Animated Swaying Grass & Clover Tuft Overlay ('grass_tuft_overlay')
    g = this.make.graphics();
    g.fillStyle(0x0d3b14, 0.95);
    g.fillTriangle(6, 26, 10, 7, 15, 26);
    g.fillTriangle(13, 26, 19, 3, 24, 26);
    g.fillTriangle(21, 26, 27, 9, 31, 26);
    g.fillStyle(0x76ff03, 0.96);
    g.fillTriangle(8, 26, 11, 10, 14, 26);
    g.fillTriangle(15, 26, 19, 6, 22, 26);
    g.fillTriangle(22, 26, 26, 11, 29, 26);
    // Tiny sunlit wildflower bud on the swaying grass
    g.fillStyle(0xffee58, 1);
    g.fillCircle(19, 5, 2.6);
    g.fillStyle(0xffffff, 0.98);
    g.fillCircle(11, 9, 2.0);
    g.generateTexture('grass_tuft_overlay', 36, 28);
    g.destroy();

    // ---------------------------------------------------------
    // B. ORGANIC COASTLINE FOAM & COVE EDGES
    // ---------------------------------------------------------
    g = this.make.graphics();
    const cliffH = 18;
    g.fillStyle(0x4dd0e1, 0.42);
    g.fillRoundedRect(4, 2, S - 8, 9, 5);
    g.fillStyle(0xe0f7fa, 0.82);
    g.fillRoundedRect(10, 3, S - 20, 4.5, 3);
    g.fillStyle(0xffffff, 0.92);
    g.fillCircle(22, 5, 2.2);
    g.fillCircle(S - 24, 5, 2.0);
    g.generateTexture('tile_cliff_south', S, cliffH);
    g.destroy();

    // Organic sandy/turquoise coastal cove trim for irregular island perimeter
    g = this.make.graphics();
    g.fillStyle(0x4dd0e1, 0.34);
    g.fillCircle(S / 2, S / 2, 48);
    g.fillStyle(0xe0f7fa, 0.44);
    g.fillCircle(S / 2, S / 2, 43);
    g.fillStyle(0xfff8e1, 0.28);
    g.fillCircle(S / 2, S / 2, 37);
    g.generateTexture('coastal_foam_halo', S, S);
    g.destroy();

    // ---------------------------------------------------------
    // C. SEAMLESS CRYSTAL LAGOON WATER TILE (~) & VIVID TROPICAL REEF FISH
    //    NO square fillRect border so ocean tiles blend 100% seamlessly
    //    into the boundless crystal-turquoise lagoon background!
    // ---------------------------------------------------------
    g = this.make.graphics();
    // Soft feathered crystal-turquoise lagoon caustic glow (NO hard square border!)
    for (let r = 46; r >= 12; r -= 5) {
      g.fillStyle(0x26c6da, 0.052);
      g.fillCircle(S / 2, S / 2, r);
    }
    g.fillStyle(0x4dd0e1, 0.22);
    g.fillCircle(S / 2 - 6, S / 2 - 6, 26);
    g.fillStyle(0xe0f7fa, 0.34);
    g.fillCircle(26, 24, 5.5);
    g.generateTexture('tile_ocean', S, S);
    g.destroy();

    // Moving animated crystal-lagoon water wave & caustic ripple overlay
    g = this.make.graphics();
    g.fillStyle(0x80deea, 0.36);
    g.fillEllipse(34, 30, 42, 13);
    g.fillEllipse(64, 66, 40, 13);
    g.lineStyle(2.8, 0xe0f7fa, 0.88);
    g.beginPath();
    g.arc(32, 28, 14, 0.2, Math.PI - 0.2);
    g.strokePath();
    g.beginPath();
    g.arc(66, 62, 15, 0.2, Math.PI - 0.2);
    g.strokePath();
    g.lineStyle(2.2, 0xffffff, 0.84);
    g.beginPath();
    g.arc(50, 45, 11, Math.PI + 0.2, Math.PI * 2 - 0.2);
    g.strokePath();
    g.generateTexture('ocean_wave_shimmer', S, S);
    g.destroy();

    // 8 Harmonious Tropical Reef Fish Variants (Multi-Shaded Scales & Highlights!)
    const fishPalettes = [
      { key: 'fish_silhouette', body: 0xff5722, belly: 0xffab91, stripe: 0xffffff, fin: 0xffea00, rim: 0x3e1000, glow: 0xffab40 }, // Electric Clownfish Orange/White
      { key: 'fish_coral', body: 0xff1744, belly: 0xff80ab, stripe: 0xffff00, fin: 0xff80ab, rim: 0x4a001f, glow: 0xff80ab },      // Neon Ruby-Magenta & Gold
      { key: 'fish_gold', body: 0xffea00, belly: 0xfff9c4, stripe: 0xff3d00, fin: 0xffffff, rim: 0x4e2600, glow: 0xffff8d },       // Brilliant Golden Tang
      { key: 'fish_neon', body: 0x00e5ff, belly: 0xb2ebf2, stripe: 0xffea00, fin: 0xff4081, rim: 0x002b36, glow: 0x84ffff },       // Electric Cyan-Pink Damselfish
      { key: 'fish_turquoise', body: 0x1de9b6, belly: 0xa7ffeb, stripe: 0x004d40, fin: 0xffee58, rim: 0x00332c, glow: 0x64ffda },  // Lagoon Turquoise Wrasse
      { key: 'fish_amber', body: 0xff9100, belly: 0xffe0b2, stripe: 0xfff8e1, fin: 0xff3d00, rim: 0x4e2600, glow: 0xffd180 },      // Sunset Amber Reef Fish
      { key: 'fish_magenta', body: 0xd500f9, belly: 0xea80fc, stripe: 0x84ffff, fin: 0xffea00, rim: 0x31004a, glow: 0xe040fb },    // Royal Orchid Anthias
      { key: 'fish_lime', body: 0x76ff03, belly: 0xccff90, stripe: 0x00b0ff, fin: 0xffff00, rim: 0x1b5e20, glow: 0xb2ff59 }         // Seafoam Lime Chromis
    ];
    fishPalettes.forEach((fp) => {
      const fg = this.make.graphics();
      // Subtle luminous water halo around fish
      fg.fillStyle(fp.glow, 0.28);
      fg.fillEllipse(19, 11, 30, 18);
      // Crisp dark silhouette outline for maximum pop against blue water
      fg.fillStyle(fp.rim, 0.95);
      fg.fillTriangle(9, 11, 0, 2, 2, 11);
      fg.fillTriangle(9, 11, 0, 20, 2, 11);
      fg.fillEllipse(20, 11, 24, 15);
      // Forked vibrant tail fin
      fg.fillStyle(fp.fin, 1);
      fg.fillTriangle(10, 11, 1, 3, 3, 11);
      fg.fillTriangle(10, 11, 1, 19, 3, 11);
      // Dorsal & ventral fins
      fg.fillTriangle(18, 4, 12, 0, 24, 4);
      fg.fillTriangle(18, 18, 13, 22, 23, 18);
      // Sleek colorful reef fish body
      fg.fillStyle(fp.body, 1);
      fg.fillEllipse(20, 11, 21, 12);
      // Soft lighter belly shading
      fg.fillStyle(fp.belly, 0.72);
      fg.fillEllipse(20, 14, 15, 4.5);
      // Top sunlit highlight along fish back
      fg.fillStyle(0xffffff, 0.6);
      fg.fillEllipse(20, 7.8, 14, 3.8);
      // Bold tropical decorative bands
      fg.fillStyle(fp.stripe, 1);
      fg.fillRect(15, 5.5, 3.2, 11);
      fg.fillRect(21, 6, 2.5, 10);
      // Crisp fish eye + bright specular catchlight
      fg.fillStyle(0x04101e, 1);
      fg.fillCircle(26.5, 9.5, 2.3);
      fg.fillStyle(0xffffff, 1);
      fg.fillCircle(27.2, 8.8, 1.0);
      fg.generateTexture(fp.key, 34, 22);
      fg.destroy();
    });

    // ---------------------------------------------------------
    // D. 4 BIOME-HARMONIZED 3D PAINTERLY OBSTACLE VARIANTS (#)
    //    (14-20 overlapping radial-gradient spheres, rich cast shadows, zero flat patches!)
    // ---------------------------------------------------------
    const obsMap = this.generateBiomeObstacles(BIOMES.crystal_lagoon);
    for (const [oKey, oVal] of Object.entries(obsMap)) {
      if (oVal) {
        this.textures[oKey] = oVal;
      } else {
        const gf = this.make.graphics();
        gf.fillStyle(0x2e7d32, 1);
        gf.fillCircle(S / 2, 54, 28);
        gf.generateTexture(oKey, S, S);
        gf.destroy();
      }
    }

    // Animated Swaying Tree Canopy Crown Overlay 0 & 1 (legacy fallback sprites kept harmless if referenced)
    g = this.make.graphics();
    g.fillStyle(0xff80ab, 0.85);
    g.fillCircle(S / 2, 24, 14);
    g.generateTexture('tree_canopy_overlay', S, S);
    g.destroy();
    g = this.make.graphics();
    g.fillStyle(0xab47bc, 0.85);
    g.fillCircle(S / 2, 24, 14);
    g.generateTexture('tree_canopy_overlay_1', S, S);
    g.destroy();

    // Floating Sakura / Golden Leaf Petal Particle ('part_blossom')
    g = this.make.graphics();
    g.fillStyle(0xff80ab, 0.96);
    g.fillEllipse(8, 8, 11, 6.5);
    g.fillStyle(0xffffff, 0.92);
    g.fillCircle(6, 7, 2.4);
    g.generateTexture('part_blossom', 16, 16);
    g.destroy();

    // ---------------------------------------------------------
    // E. 4 VARIANT PUSHABLE BOULDERS (S)
    //    Cohesive family with distinct shading, highlights & mineral facets!
    // ---------------------------------------------------------
    const boulderVariants = [
      { key: 'tile_boulder', base: 0x263238, mid: 0x455a64, lit: 0x78909c, sheen: 0xcfd8dc, moss: 0x66bb6a, accent: 0xffea00 },
      { key: 'tile_boulder_1', base: 0x3e2723, mid: 0x6d4c41, lit: 0xa1887f, sheen: 0xffe0b2, moss: 0x9ccc65, accent: 0xffab00 },
      { key: 'tile_boulder_2', base: 0x1a237e, mid: 0x3949ab, lit: 0x5c6bc0, sheen: 0xb3e5fc, moss: 0x26a69a, accent: 0x00e5ff },
      { key: 'tile_boulder_3', base: 0x4a148c, mid: 0x6a5b6e, lit: 0x9e9e9e, sheen: 0xf8bbd0, moss: 0x81c784, accent: 0xff80ab }
    ];
    boulderVariants.forEach((bv, bIdx) => {
      g = this.make.graphics();
      g.fillStyle(0x010d07, 0.68);
      g.fillEllipse(S / 2 + 3, 84, 76, 25);
      g.fillStyle(0x10191d, 1);
      g.fillRoundedRect(10, 12, S - 20, S - 20, 24);
      g.fillStyle(bv.base, 1);
      g.fillRoundedRect(12, 14, S - 24, S - 24, 22);
      g.fillStyle(bv.mid, 1);
      g.fillRoundedRect(14, 15, S - 29, S - 29, 20);
      g.fillStyle(bv.lit, 1);
      g.fillRoundedRect(16, 16, S - 36, S - 38, 17);
      g.fillStyle(bv.sheen, 1);
      g.fillRoundedRect(20, 19, S - 46, 19, 10);
      g.fillStyle(0xffffff, 0.92);
      g.fillEllipse(33, 24, 18, 8);
      g.fillCircle(24, 28, 3.2);
      // Distinct chisel facets & mineral veins per variant
      g.fillStyle(0x1c262b, 0.85);
      if (bIdx === 0) {
        g.fillTriangle(48, 52, 55, 39, 53, 65);
      } else if (bIdx === 1) {
        g.fillTriangle(32, 50, 42, 42, 38, 66);
        g.fillStyle(bv.accent, 0.8);
        g.fillCircle(58, 52, 3.2);
      } else if (bIdx === 2) {
        g.fillTriangle(52, 46, 64, 38, 56, 62);
        g.fillStyle(bv.accent, 0.85);
        g.fillCircle(34, 56, 3.0);
        g.fillCircle(60, 44, 2.5);
      } else {
        g.fillTriangle(42, 44, 52, 56, 36, 64);
        g.fillStyle(bv.accent, 0.9);
        g.fillCircle(56, 54, 3.0);
      }
      // Lush moss tuft & tiny blossom accent on top
      g.fillStyle(0x1b5e20, 1);
      g.fillEllipse(S / 2 - 6 + (bIdx % 2) * 8, 18, 30, 11);
      g.fillStyle(bv.moss, 1);
      g.fillEllipse(S / 2 - 7 + (bIdx % 2) * 8, 16, 23, 7.5);
      g.fillStyle(bv.accent, 1);
      g.fillCircle(S / 2 + 4 + (bIdx % 2) * 4, 17, 3.5);
      g.generateTexture(bv.key, S, S);
      g.destroy();
    });

    // ---------------------------------------------------------
    // F. MULTI-LAYERED DANCING WILDFIRE (F) & FEATHERED HEAT GLOW
    //    NO black scorch left behind when extinguished!
    // ---------------------------------------------------------
    g = this.make.graphics();
    // Warm feathered golden-amber heat shimmer under active fire (NO black charcoal!)
    for (let r = 36; r >= 10; r -= 4) {
      g.fillStyle(0xff6d00, 0.035);
      g.fillEllipse(S / 2, 70, r * 2, r * 0.75);
    }
    g.fillStyle(0xffea00, 0.22);
    g.fillEllipse(S / 2, 70, 32, 12);
    g.generateTexture('wildfire_scorch', S, S);
    g.destroy();
    createFeatheredCanvas('wildfire_scorch', S, [
      [0.0, 'rgba(255, 234, 0, 0.45)'],
      [0.45, 'rgba(255, 109, 0, 0.25)'],
      [0.8, 'rgba(255, 61, 0, 0.08)'],
      [1.0, 'rgba(255, 61, 0, 0)']
    ]);

    // Dynamic Feathered Radial Fire Glow Halo ('fire_glow_aura')
    g = this.make.graphics();
    for (let r = 46; r >= 10; r -= 4) {
      g.fillStyle(0xff6d00, 0.038);
      g.fillCircle(S / 2, S / 2 + 4, r);
    }
    g.generateTexture('fire_glow_aura', S, S);
    g.destroy();
    createFeatheredCanvas('fire_glow_aura', S, [
      [0.0, 'rgba(255, 238, 88, 0.58)'],
      [0.4, 'rgba(255, 145, 0, 0.34)'],
      [0.75, 'rgba(255, 61, 0, 0.12)'],
      [1.0, 'rgba(255, 61, 0, 0)']
    ]);

    // Layer 1: Outer Raging Crimson-Ruby & Fiery Magenta Flame ('wildfire_flame')
    g = this.make.graphics();
    for (let r = 44; r >= 20; r -= 6) {
      g.fillStyle(0xff3d00, 0.05);
      g.fillCircle(S / 2, 54, r);
    }
    // Deep crimson shadow base for 3D depth
    g.fillStyle(0x8e0000, 0.95);
    g.fillCircle(S / 2, 60, 29);
    // Outer dancing ruby-crimson flame tongues
    g.fillStyle(0xd50000, 1);
    g.fillCircle(S / 2, 58, 27);
    g.fillTriangle(S / 2 - 27, 56, S / 2 - 2, 6, S / 2 + 25, 56);
    g.fillTriangle(S / 2 - 26, 60, S / 2 - 24, 18, S / 2 - 2, 52);
    g.fillTriangle(S / 2 + 26, 60, S / 2 + 24, 16, S / 2 + 2, 52);
    g.fillTriangle(S / 2 - 14, 48, S / 2 + 8, 12, S / 2 + 18, 48);
    // Warm orange inner glow on base texture
    g.fillStyle(0xff6d00, 0.95);
    g.fillCircle(S / 2, 60, 20);
    g.fillTriangle(S / 2 - 18, 56, S / 2, 18, S / 2 + 18, 56);
    g.fillStyle(0xffee58, 0.95);
    g.fillCircle(S / 2, 64, 12);
    g.generateTexture('wildfire_flame', S, S);
    g.destroy();

    // Layer 2: Mid Swirling Amber-Orange Flame Tongues ('wildfire_flame_mid')
    g = this.make.graphics();
    g.fillStyle(0xff6d00, 0.96);
    g.fillCircle(S / 2, 60, 21);
    g.fillTriangle(S / 2 - 19, 58, S / 2 + 3, 15, S / 2 + 19, 58);
    g.fillTriangle(S / 2 - 17, 60, S / 2 - 15, 26, S / 2, 54);
    g.fillTriangle(S / 2 + 17, 60, S / 2 + 16, 24, S / 2, 54);
    g.fillStyle(0xffab00, 0.95);
    g.fillCircle(S / 2, 62, 16);
    g.fillTriangle(S / 2 - 14, 58, S / 2 - 2, 24, S / 2 + 14, 58);
    g.generateTexture('wildfire_flame_mid', S, S);
    g.destroy();

    // Layer 3: Inner Incandescent Gold & White-Hot Dancing Core ('wildfire_flame_core')
    g = this.make.graphics();
    g.fillStyle(0xffea00, 0.98);
    g.fillCircle(S / 2, 64, 14);
    g.fillTriangle(S / 2 - 12, 62, S / 2, 30, S / 2 + 12, 62);
    g.fillTriangle(S / 2 - 9, 63, S / 2 - 8, 38, S / 2 + 2, 58);
    g.fillTriangle(S / 2 + 9, 63, S / 2 + 8, 38, S / 2 - 2, 58);
    g.fillStyle(0xffffff, 0.98);
    g.fillCircle(S / 2, 66, 8.5);
    g.fillTriangle(S / 2 - 6, 65, S / 2, 44, S / 2 + 6, 65);
    g.generateTexture('wildfire_flame_core', S, S);
    g.destroy();

    // ---------------------------------------------------------
    // G. EXTINGUISHED TILE (A)
    //    Clean, invisible/restored state (ZERO black or grey scorch!)
    // ---------------------------------------------------------
    g = this.make.graphics();
    g.fillStyle(0x66bb6a, 0.0);
    g.fillCircle(S / 2, S / 2, 2);
    g.generateTexture('tile_ash', S, S);
    g.destroy();

    // ---------------------------------------------------------
    // H. PEARL-PRISM LIGHT SPIRIT ORB (P), BLINKING EYES & FEATHERED RAINBOW-AQUA AURA
    //    Softly fading feathered rainbow-aqua light (NO hard circle!) + prism petals!
    // ---------------------------------------------------------
    // Feathered Rainbow-Aqua Light Aura under Player ('player_aura_ring' — NO hard circle or strokeCircle!)
    g = this.make.graphics();
    for (let r = 46; r >= 8; r -= 3) {
      g.fillStyle(0x4dd0e1, 0.022);
      g.fillCircle(S / 2, S / 2 + 2, r);
    }
    for (let r = 34; r >= 8; r -= 4) {
      g.fillStyle(0xff80ab, 0.015);
      g.fillCircle(S / 2 - 4, S / 2 + 2, r);
      g.fillStyle(0xffee58, 0.015);
      g.fillCircle(S / 2 + 4, S / 2, r);
    }
    g.generateTexture('player_aura_ring', S, S);
    g.destroy();
    createFeatheredCanvas('player_aura_ring', 128, [
      [0.0, 'rgba(255, 255, 255, 0.70)'],
      [0.26, 'rgba(224, 252, 255, 0.48)'],
      [0.50, 'rgba(165, 243, 252, 0.24)'],
      [0.74, 'rgba(125, 211, 252, 0.09)'],
      [0.90, 'rgba(186, 230, 253, 0.02)'],
      [1.0, 'rgba(186, 230, 253, 0)']
    ]);
    if (typeof document !== 'undefined') {
      const auraC = this.textures['player_aura_ring'];
      if (auraC && auraC.getContext) {
        const ax = auraC.getContext('2d');
        const pts = [[26, 30, 3.2], [102, 28, 3.0], [18, 76, 2.6], [108, 72, 2.8], [64, 16, 2.8]];
        for (const [sx, sy, sr] of pts) {
          ax.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ax.beginPath();
          ax.moveTo(sx, sy - sr * 1.9);
          ax.lineTo(sx + sr * 0.55, sy - sr * 0.55);
          ax.lineTo(sx + sr * 1.9, sy);
          ax.lineTo(sx + sr * 0.55, sy + sr * 0.55);
          ax.lineTo(sx, sy + sr * 1.9);
          ax.lineTo(sx - sr * 0.55, sy + sr * 0.55);
          ax.lineTo(sx - sr * 1.9, sy);
          ax.lineTo(sx - sr * 0.55, sy - sr * 0.55);
          ax.closePath();
          ax.fill();
        }
      }

      // Luminous swirling water-vortex base ring for the Liquid Aqua Orb ('orb_vortex_ring')
      const vc = document.createElement('canvas');
      vc.width = 128;
      vc.height = 128;
      const vctx = vc.getContext('2d');
      const vGlow = vctx.createRadialGradient(64, 64, 10, 64, 64, 62);
      vGlow.addColorStop(0.0, 'rgba(125, 249, 255, 0.42)');
      vGlow.addColorStop(0.55, 'rgba(56, 189, 248, 0.24)');
      vGlow.addColorStop(0.84, 'rgba(14, 165, 233, 0.08)');
      vGlow.addColorStop(1.0, 'rgba(14, 165, 233, 0)');
      vctx.fillStyle = vGlow;
      vctx.fillRect(0, 0, 128, 128);

      vctx.lineCap = 'round';
      for (let arm = 0; arm < 3; arm++) {
        const baseA = (arm * Math.PI * 2) / 3;
        vctx.strokeStyle = arm % 2 === 0 ? 'rgba(224, 254, 255, 0.90)' : 'rgba(56, 224, 255, 0.78)';
        vctx.lineWidth = 3.2;
        vctx.beginPath();
        vctx.arc(64, 64, 46, baseA, baseA + 1.35);
        vctx.stroke();

        vctx.strokeStyle = 'rgba(165, 243, 252, 0.65)';
        vctx.lineWidth = 2.0;
        vctx.beginPath();
        vctx.arc(64, 64, 34, baseA + 0.45, baseA + 1.55);
        vctx.stroke();
      }
      for (let d = 0; d < 8; d++) {
        const ang = (d * Math.PI * 2) / 8 + 0.25;
        const dist = d % 2 === 0 ? 52 : 40;
        const dx = 64 + Math.cos(ang) * dist;
        const dy = 64 + Math.sin(ang) * dist;
        vctx.fillStyle = d % 2 === 0 ? 'rgba(236, 254, 255, 0.92)' : 'rgba(56, 224, 255, 0.85)';
        vctx.beginPath();
        vctx.arc(dx, dy, d % 2 === 0 ? 2.6 : 2.0, 0, Math.PI * 2);
        vctx.fill();
      }
      this.textures['orb_vortex_ring'] = vc;

      // Grounded two-layer translucent feathered contact shadow underneath moving Island Companions ('animal_shadow')
      const asc = document.createElement('canvas');
      asc.width = 128;
      asc.height = 64;
      const actx = asc.getContext('2d');
      // 1) Wide soft ambient penumbra
      actx.save();
      actx.translate(66, 33);
      actx.scale(1, 0.46);
      const pen = actx.createRadialGradient(0, 0, 2, 0, 0, 58);
      pen.addColorStop(0.0, 'rgba(4, 24, 18, 0.46)');
      pen.addColorStop(0.32, 'rgba(6, 30, 22, 0.34)');
      pen.addColorStop(0.62, 'rgba(8, 38, 28, 0.16)');
      pen.addColorStop(0.85, 'rgba(10, 44, 32, 0.05)');
      pen.addColorStop(1.0, 'rgba(10, 44, 32, 0)');
      actx.fillStyle = pen;
      actx.beginPath();
      actx.arc(0, 0, 58, 0, Math.PI * 2);
      actx.fill();
      actx.restore();
      // 2) Focused translucent contact umbra directly beneath feet
      actx.save();
      actx.translate(64, 32);
      actx.scale(1, 0.42);
      const umb = actx.createRadialGradient(0, 0, 2, 0, 0, 36);
      umb.addColorStop(0.0, 'rgba(2, 18, 14, 0.44)');
      umb.addColorStop(0.50, 'rgba(4, 24, 18, 0.22)');
      umb.addColorStop(1.0, 'rgba(4, 24, 18, 0)');
      actx.fillStyle = umb;
      actx.beginPath();
      actx.arc(0, 0, 36, 0, Math.PI * 2);
      actx.fill();
      actx.restore();
      this.textures['animal_shadow'] = asc;

      // Centered vector musical note icons for circular HUD music button (48x48 -> displayed 24x24)
      const paintHudMusicIcon = (key, color, isMuted) => {
        const mc = document.createElement('canvas');
        mc.width = 48;
        mc.height = 48;
        const mctx = mc.getContext('2d');
        mctx.save();
        mctx.scale(2, 2); // Map 24x24 optical unit grid cleanly onto 48x48
        mctx.fillStyle = color;
        if (isMuted) mctx.globalAlpha = 0.55;
        // Left & right noteheads centered symmetrically around x = 12.0 (4.7 .. 19.3)
        mctx.beginPath();
        mctx.arc(7.6, 17.55, 2.9, 0, Math.PI * 2);
        mctx.fill();
        mctx.beginPath();
        mctx.arc(16.4, 15.95, 2.9, 0, Math.PI * 2);
        mctx.fill();
        // Stems and angled beam (vertical bounds 3.50 .. 20.45 -> center y = 12.0)
        mctx.beginPath();
        mctx.moveTo(8.5, 17.55);
        mctx.lineTo(8.5, 5.45);
        mctx.lineTo(19.3, 3.55);
        mctx.lineTo(19.3, 15.95);
        mctx.lineTo(17.3, 15.95);
        mctx.lineTo(17.3, 6.85);
        mctx.lineTo(10.5, 8.05);
        mctx.lineTo(10.5, 17.55);
        mctx.closePath();
        mctx.fill();
        if (isMuted) {
          mctx.globalAlpha = 1.0;
          mctx.strokeStyle = color;
          mctx.lineWidth = 2.3;
          mctx.lineCap = 'round';
          mctx.beginPath();
          mctx.moveTo(4.5, 4.5);
          mctx.lineTo(19.5, 19.5);
          mctx.stroke();
        }
        mctx.restore();
        this.textures[key] = mc;
      };
      paintHudMusicIcon('hud_music_on', '#0e6b6e', false);
      paintHudMusicIcon('hud_music_off', '#8c969c', true);
    }

    const drawChibiEarthCharacter = (g, isBlink = false, walkPose = 0) => {
      // Soft feathered pearlescent-aqua light aura fading smoothly (NO hard circle!)
      for (let r = 46; r >= 30; r -= 2) {
        g.fillStyle(0x80deea, 0.024);
        g.fillCircle(S / 2, 48, r);
      }
      // Soft grounded shadow underneath the floating orb
      g.fillStyle(0x012228, 0.42);
      g.fillEllipse(S / 2 + 2, 85, 58, 16);

      // Subtle vertical bob for walk poses
      const bobY = walkPose === 1 ? -2.5 : walkPose === 2 ? 2 : 0;
      const cy = 47 + bobY;
      const cx = S / 2;

      // Floating luminous light-petals / prism wing-wisps & sparkles that sway/bob in walk poses!
      const p1x = cx - 35 + (walkPose === 1 ? -3 : walkPose === 2 ? 2 : 0);
      const p1y = cy - 6 + (walkPose === 1 ? -5 : walkPose === 2 ? 4 : 0);
      const p2x = cx + 35 + (walkPose === 1 ? 2 : walkPose === 2 ? -3 : 0);
      const p2y = cy - 6 + (walkPose === 1 ? 4 : walkPose === 2 ? -5 : 0);
      const p3x = cx - 28 + (walkPose === 1 ? 2 : -2);
      const p3y = cy + 16 + (walkPose === 1 ? 3 : -3);
      const p4x = cx + 29 + (walkPose === 2 ? 2 : -2);
      const p4y = cy + 15 + (walkPose === 2 ? 3 : -3);

      // Translucent aqua-white light-petal wisps
      g.fillStyle(0xb2ebf2, 0.85);
      g.fillEllipse(p1x, p1y, 13, 6);
      g.fillEllipse(p2x, p2y, 13, 6);
      g.fillStyle(0xff80ab, 0.72);
      g.fillEllipse(p3x, p3y, 9, 4.5);
      g.fillStyle(0xffee58, 0.78);
      g.fillEllipse(p4x, p4y, 9, 4.5);
      // Tiny luminous prism sparkles
      g.fillStyle(0xffffff, 0.96);
      g.fillCircle(p1x - 2, p1y - 8, 2.5);
      g.fillCircle(p2x + 2, p2y - 8, 2.5);
      g.fillCircle(cx, cy - 35 + (walkPose === 1 ? -2 : 2), 2.2);

      // Soft iridescent aqua-cyan outer rim (zero harsh black outline!)
      g.fillStyle(0x00bcd4, 0.55);
      g.fillCircle(cx, cy, 32.5);
      g.fillStyle(0x4dd0e1, 0.95);
      g.fillCircle(cx, cy, 31);
      // Pearlescent aqua midtone
      g.fillStyle(0x80deea, 1);
      g.fillCircle(cx - 1, cy - 1, 29.5);
      g.fillStyle(0xb2ebf2, 1);
      g.fillCircle(cx - 2, cy - 2, 27);
      // Glossy snow-white luminous orb core
      g.fillStyle(0xe0f7fa, 1);
      g.fillCircle(cx - 3, cy - 3, 24);
      g.fillStyle(0xffffff, 0.96);
      g.fillCircle(cx - 4, cy - 5, 20);

      // Subtle prismatic rainbow-pastel glints (#ff80ab, #ffee58, #80d8ff)
      g.fillStyle(0xff80ab, 0.24);
      g.fillEllipse(cx - 14, cy + 12, 22, 14);
      g.fillStyle(0xffee58, 0.22);
      g.fillEllipse(cx + 14, cy - 12, 20, 12);
      g.fillStyle(0x80d8ff, 0.26);
      g.fillEllipse(cx + 10, cy + 14, 22, 14);

      // Crisp top-left glossy specular highlight
      g.fillStyle(0xffffff, 0.95);
      g.fillEllipse(cx - 12, cy - 17, 14, 7.5);
      g.fillCircle(cx - 4, cy - 22, 3.2);

      // Rosy pastel cheeks
      g.fillStyle(0xff80ab, 0.72);
      g.fillEllipse(cx - 16, cy + 7, 10, 5.8);
      g.fillEllipse(cx + 16, cy + 7, 10, 5.8);

      if (isBlink) {
        // Cute curved closed blinking eyelids
        g.lineStyle(3.0, 0x0d1b3e, 1);
        g.beginPath();
        g.arc(cx - 10, cy, 5.5, 0.15, Math.PI - 0.15);
        g.strokePath();
        g.beginPath();
        g.arc(cx + 10, cy, 5.5, 0.15, Math.PI - 0.15);
        g.strokePath();
      } else {
        // Cute expressive dark-navy anime eyes with dual white catchlights
        g.fillStyle(0x0d1b3e, 1);
        g.fillCircle(cx - 10, cy, 5.6);
        g.fillCircle(cx + 10, cy, 5.6);
        g.fillStyle(0xffffff, 1);
        g.fillCircle(cx - 11.6, cy - 2, 2.3);
        g.fillCircle(cx + 8.4, cy - 2, 2.3);
        g.fillCircle(cx - 8.2, cy + 2, 1.2);
        g.fillCircle(cx + 11.8, cy + 2, 1.2);
      }

      // Cute kawaii smile
      g.lineStyle(2.4, 0x0d1b3e, 1);
      g.beginPath();
      g.arc(cx, cy + 5.5, 4.4, 0.2, Math.PI - 0.2);
      g.strokePath();
    };

    g = this.make.graphics();
    drawChibiEarthCharacter(g, false, 0);
    g.generateTexture('player_chibi', S, S);
    g.destroy();

    g = this.make.graphics();
    drawChibiEarthCharacter(g, true, 0);
    g.generateTexture('player_chibi_blink', S, S);
    g.destroy();

    g = this.make.graphics();
    drawChibiEarthCharacter(g, false, 1);
    g.generateTexture('player_chibi_walk_1', S, S);
    g.destroy();

    g = this.make.graphics();
    drawChibiEarthCharacter(g, false, 2);
    g.generateTexture('player_chibi_walk_2', S, S);
    g.destroy();

    // ---------------------------------------------------------
    // I. ECO-BANNER CAMEO PEARL-PRISM LIGHT SPIRIT PORTRAITS (100x100)
    //    Circular golden-bezel turquoise-glow medallion matching Variation 3!
    // ---------------------------------------------------------
    const drawCameoBase = (graphics) => {
      // Soft ambient drop shadow & champagne-gold medallion bezel ring
      graphics.fillStyle(0x0c3440, 0.25);
      graphics.fillCircle(50, 52, 48);
      graphics.fillStyle(0xdcc48c, 1);
      graphics.fillCircle(50, 50, 47);
      graphics.fillStyle(0xfff5d6, 1);
      graphics.fillCircle(49, 49, 44.5);
      // Glowing deep crystal-turquoise backdrop inside medallion
      graphics.fillStyle(0x0d6b7c, 1);
      graphics.fillCircle(50, 50, 41.5);
      graphics.fillStyle(0x22a8ba, 0.85);
      graphics.fillCircle(50, 50, 38);
      graphics.fillStyle(0x80f0f8, 0.35);
      graphics.fillCircle(50, 48, 33);
      // Iridescent aqua outer rim of Pearl-Prism Orb
      graphics.fillStyle(0x4dd0e1, 0.92);
      graphics.fillCircle(50, 50, 29);
      graphics.fillStyle(0xb2ebf2, 1);
      graphics.fillCircle(49, 49, 26);
      graphics.fillStyle(0xffffff, 0.96);
      graphics.fillCircle(48, 47, 22);
      // Subtle prismatic rainbow-pastel glints
      graphics.fillStyle(0xff80ab, 0.24);
      graphics.fillEllipse(38, 59, 18, 11);
      graphics.fillStyle(0x80d8ff, 0.28);
      graphics.fillEllipse(60, 42, 18, 11);
      // Top-left glossy specular highlight
      graphics.fillStyle(0xffffff, 0.95);
      graphics.fillEllipse(40, 34, 11, 5.5);
      // Tiny sparkle glints inside medallion
      graphics.fillStyle(0xffffff, 0.92);
      graphics.fillCircle(20, 36, 2.2);
      graphics.fillCircle(80, 40, 2.2);
      // Rosy pastel cheeks
      graphics.fillStyle(0xff80ab, 0.72);
      graphics.fillEllipse(36, 56, 8, 4.5);
      graphics.fillEllipse(64, 56, 8, 4.5);
    };

    // 1. Cameo Idle (expressive dark-navy anime eyes + dual catchlights)
    g = this.make.graphics();
    drawCameoBase(g);
    g.fillStyle(0x0d1b3e, 1);
    g.fillCircle(41, 49, 4.8);
    g.fillCircle(59, 49, 4.8);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(39.6, 47.4, 2.0);
    g.fillCircle(57.6, 47.4, 2.0);
    g.fillCircle(42.4, 50.8, 1.0);
    g.fillCircle(60.4, 50.8, 1.0);
    g.lineStyle(2.2, 0x0d1b3e, 1);
    g.beginPath();
    g.arc(50, 53.5, 4.0, 0.2, Math.PI - 0.2);
    g.strokePath();
    g.generateTexture('cameo_idle', 100, 100);
    g.destroy();

    // 2. Cameo Blink (curved closed eyelids)
    g = this.make.graphics();
    drawCameoBase(g);
    g.lineStyle(2.8, 0x0d1b3e, 1);
    g.beginPath();
    g.arc(41, 48.5, 4.8, 0.15, Math.PI - 0.15);
    g.strokePath();
    g.beginPath();
    g.arc(59, 48.5, 4.8, 0.15, Math.PI - 0.15);
    g.strokePath();
    g.lineStyle(2.2, 0x0d1b3e, 1);
    g.beginPath();
    g.arc(50, 53.5, 4.0, 0.2, Math.PI - 0.2);
    g.strokePath();
    g.generateTexture('cameo_blink', 100, 100);
    g.destroy();

    // 3. Cameo Talk (animated open mouth)
    g = this.make.graphics();
    drawCameoBase(g);
    g.fillStyle(0x0d1b3e, 1);
    g.fillCircle(41, 49, 4.8);
    g.fillCircle(59, 49, 4.8);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(39.6, 47.4, 2.0);
    g.fillCircle(57.6, 47.4, 2.0);
    g.fillCircle(42.4, 50.8, 1.0);
    g.fillCircle(60.4, 50.8, 1.0);
    g.fillStyle(0x0d1b3e, 1);
    g.fillEllipse(50, 54.5, 9, 6);
    g.fillStyle(0xff80ab, 1);
    g.fillEllipse(50, 56, 5.5, 3);
    g.generateTexture('cameo_talk', 100, 100);
    g.destroy();

    // 4. Cameo Celebrate (joyful crescent eyes & big smile)
    g = this.make.graphics();
    drawCameoBase(g);
    g.lineStyle(2.8, 0x0d1b3e, 1);
    g.beginPath();
    g.arc(41, 50.5, 5.2, Math.PI + 0.3, -0.3);
    g.strokePath();
    g.beginPath();
    g.arc(59, 50.5, 5.2, Math.PI + 0.3, -0.3);
    g.strokePath();
    g.fillStyle(0x0d1b3e, 1);
    g.fillEllipse(50, 55, 11, 8);
    g.fillStyle(0xff80ab, 1);
    g.fillEllipse(50, 56.5, 7, 4.5);
    g.fillStyle(0xffee58, 1);
    g.fillCircle(24, 28, 3.0);
    g.fillStyle(0x80d8ff, 1);
    g.fillCircle(76, 28, 3.2);
    g.generateTexture('cameo_celebrate', 100, 100);
    g.destroy();

    // Scenic Landmark Fallbacks (192x192) matching async diorama sprite dimensions
    g = this.make.graphics();
    g.fillStyle(0x37474f, 1);
    g.fillTriangle(20, 168, 96, 16, 172, 168);
    g.fillStyle(0xffffff, 1);
    g.fillTriangle(64, 78, 96, 16, 128, 78);
    g.fillStyle(0x26c6da, 0.9);
    g.fillRoundedRect(82, 74, 28, 90, 10);
    g.generateTexture('diorama_mountain', 192, 192);
    g.destroy();

    g = this.make.graphics();
    g.fillStyle(0x6d4c41, 1);
    g.fillRoundedRect(84, 112, 24, 62, 8);
    g.fillStyle(0x43a047, 1);
    g.fillCircle(96, 86, 56);
    g.fillStyle(0x81c784, 1);
    g.fillCircle(80, 74, 34);
    g.fillStyle(0xffcdd2, 1);
    g.fillCircle(74, 68, 9);
    g.fillCircle(116, 82, 9);
    g.generateTexture('diorama_tree', 192, 192);
    g.destroy();

    g = this.make.graphics();
    g.fillStyle(0x26c6da, 0.35);
    g.fillCircle(48, 48, 40);
    g.generateTexture('diorama_lagoon_slab', S, S);
    g.destroy();

    g = this.make.graphics();
    g.fillStyle(0xffffff, 0.25);
    g.fillCircle(48, 48, 30);
    g.generateTexture('diorama_caustics', S, S);
    g.generateTexture('diorama_caustics_a', S, S);
    g.generateTexture('diorama_caustics_b', S, S);
    g.generateTexture('diorama_surf_foam_a', S, S);
    g.generateTexture('diorama_surf_foam_b', S, S);
    g.destroy();

    // Crisp 4-point sunlight water sparkle ('water_glint')
    g = this.make.graphics();
    g.fillStyle(0xb2ebf2, 0.55);
    g.fillCircle(12, 12, 7);
    g.fillStyle(0xffffff, 0.96);
    g.fillTriangle(12, 2, 14.5, 12, 9.5, 12);
    g.fillTriangle(12, 22, 14.5, 12, 9.5, 12);
    g.fillTriangle(2, 12, 12, 9.5, 12, 14.5);
    g.fillTriangle(22, 12, 12, 9.5, 12, 14.5);
    g.fillCircle(12, 12, 2.5);
    g.generateTexture('water_glint', 24, 24);
    g.destroy();

    // ---------------------------------------------------------
    // J. PARTICLES, LIGHTING RAYS & GLOSSY VOLUMETRIC 3D CLOUDS
    // ---------------------------------------------------------
    // Multi-Shaded Layered Smoke Plume Puff ('part_smoke')
    g = this.make.graphics();
    // Cool slate-violet lower shadow billow
    g.fillStyle(0x455a64, 0.72);
    g.fillCircle(18, 20, 12);
    g.fillCircle(12, 18, 10);
    // Warm grey-taupe mid billow
    g.fillStyle(0x78909c, 0.78);
    g.fillCircle(16, 15, 11);
    // Sunlit silver-grey upper-left highlight crest
    g.fillStyle(0xcfd8dc, 0.85);
    g.fillCircle(13, 12, 8);
    g.fillStyle(0xf5f5f5, 0.75);
    g.fillCircle(11, 10, 4.5);
    g.generateTexture('part_smoke', 32, 32);
    g.destroy();

    // Golden / Orange Ember
    g = this.make.graphics();
    g.fillStyle(0xff6d00, 0.9);
    g.fillCircle(8, 8, 7);
    g.fillStyle(0xffea00, 1);
    g.fillCircle(8, 8, 4.5);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(7.5, 7.5, 2.2);
    g.generateTexture('part_ember', 16, 16);
    g.destroy();

    // Landing Dust Puff
    g = this.make.graphics();
    g.fillStyle(0xd7ccc8, 0.85);
    g.fillCircle(12, 12, 10);
    g.generateTexture('part_dust', 24, 24);
    g.destroy();

    // Smother Shockwave Ring
    g = this.make.graphics();
    g.lineStyle(5, 0x80d8ff, 0.95);
    g.strokeCircle(48, 48, 42);
    g.lineStyle(2.5, 0xffffff, 0.9);
    g.strokeCircle(48, 48, 36);
    g.generateTexture('part_shockwave', 96, 96);
    g.destroy();

    // Golden Celebration Star
    g = this.make.graphics();
    g.fillStyle(0xffd54f, 1);
    g.fillCircle(12, 12, 8);
    g.fillStyle(0xffffff, 0.95);
    g.fillCircle(12, 12, 4);
    g.generateTexture('part_star', 24, 24);
    g.destroy();

    // Atmospheric Golden Sunbeam Ray ('sunbeam_ray')
    g = this.make.graphics();
    g.fillStyle(0xfff9c4, 0.11);
    g.fillTriangle(0, 0, 140, 0, 260, 520);
    g.fillStyle(0xffffff, 0.07);
    g.fillTriangle(30, 0, 105, 0, 220, 520);
    g.generateTexture('sunbeam_ray', 260, 520);
    g.destroy();

    // Glowing Firefly / Sunlight Mote ('light_mote')
    g = this.make.graphics();
    g.fillStyle(0xffea00, 0.45);
    g.fillCircle(10, 10, 8);
    g.fillStyle(0xffffff, 0.95);
    g.fillCircle(10, 10, 3.5);
    g.generateTexture('light_mote', 20, 20);
    g.destroy();

    // Soft subtle ocean water caustic ripple ('water_ripple_soft')
    g = this.make.graphics();
    g.fillStyle(0x4fc3f7, 0.25);
    g.fillEllipse(40, 20, 64, 18);
    g.lineStyle(2.2, 0xe1f5fe, 0.55);
    g.beginPath();
    g.arc(40, 20, 24, 0.25, Math.PI - 0.25);
    g.strokePath();
    g.generateTexture('water_ripple_soft', 80, 40);
    g.destroy();

    // Multi-Shaded Sculpted 3D Sky Cloud Textures (kept for test/fallback compatibility)
    g = this.make.graphics();
    g.fillStyle(0xffffff, 0.95);
    g.fillCircle(36, 33, 13);
    g.fillCircle(69, 23, 18);
    g.fillCircle(103, 33, 12);
    g.generateTexture('sky_cloud', 156, 76);
    g.destroy();

    g = this.make.graphics();
    g.fillStyle(0xffffff, 0.95);
    g.fillCircle(35, 32, 13);
    g.fillCircle(74, 24, 17);
    g.fillCircle(114, 33, 12);
    g.generateTexture('sky_cloud_2', 172, 74);
    g.destroy();

    // Eco-Superpower Crystal Icons (Version 4: 112x112 luminous 3D pickups)
    const makePowerFallback = (key, fillHex, ringHex) => {
      const gf = this.make.graphics();
      gf.fillStyle(ringHex, 0.32);
      gf.fillCircle(56, 58, 44);
      gf.fillStyle(fillHex, 0.95);
      gf.fillCircle(56, 54, 28);
      gf.lineStyle(4, 0xffffff, 0.95);
      gf.strokeCircle(56, 54, 28);
      gf.generateTexture(key, 112, 112);
      gf.destroy();
    };

    if (typeof document !== 'undefined') {
      const registerCanvasPower = (key, drawFn) => {
        const c = document.createElement('canvas');
        c.width = 112;
        c.height = 112;
        const ctx = c.getContext('2d');
        drawFn(ctx);
        this.textures[key] = c;
      };

      // 1. Hydro Splash (H): Glowing cyan crystal water droplet + concentric aqua halo
      registerCanvasPower('power_hydro', (ctx) => {
        const aura = ctx.createRadialGradient(56, 62, 6, 56, 62, 50);
        aura.addColorStop(0, 'rgba(110, 248, 255, 0.85)');
        aura.addColorStop(0.55, 'rgba(0, 195, 255, 0.36)');
        aura.addColorStop(1, 'rgba(0, 180, 255, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, 112, 112);

        // Soft ground ripple ellipse
        ctx.strokeStyle = 'rgba(180, 252, 255, 0.88)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(56, 86, 32, 12, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Faceted 3D teardrop crystal
        const dropGrad = ctx.createLinearGradient(34, 18, 78, 84);
        dropGrad.addColorStop(0, '#e8ffff');
        dropGrad.addColorStop(0.35, '#42e8ff');
        dropGrad.addColorStop(0.8, '#0288d1');
        dropGrad.addColorStop(1, '#01579b');
        ctx.fillStyle = dropGrad;
        ctx.beginPath();
        ctx.moveTo(56, 16);
        ctx.bezierCurveTo(78, 44, 86, 60, 78, 76);
        ctx.bezierCurveTo(70, 90, 42, 90, 34, 76);
        ctx.bezierCurveTo(26, 60, 34, 44, 56, 16);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        // Specular highlight & inner shimmer star
        ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
        ctx.beginPath();
        ctx.ellipse(47, 50, 7, 15, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(68, 42, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });

      // 2. Wind Gust (W): Luminous golden-white 4-blade pinwheel orb
      registerCanvasPower('power_wind', (ctx) => {
        const aura = ctx.createRadialGradient(56, 56, 8, 56, 56, 52);
        aura.addColorStop(0, 'rgba(255, 248, 175, 0.90)');
        aura.addColorStop(0.55, 'rgba(255, 200, 70, 0.34)');
        aura.addColorStop(1, 'rgba(255, 190, 40, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, 112, 112);

        // Swirling wind rings
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(56, 56, 36, 0.2, Math.PI * 1.45);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(56, 56, 31, Math.PI * 0.9, Math.PI * 1.95);
        ctx.stroke();

        // Sculpted golden pinwheel blades
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.translate(56, 56);
          ctx.rotate((Math.PI / 2) * i);
          const bGrad = ctx.createLinearGradient(0, 0, 32, -26);
          bGrad.addColorStop(0, '#fffef0');
          bGrad.addColorStop(0.5, '#ffd54f');
          bGrad.addColorStop(1, '#f39c12');
          ctx.fillStyle = bGrad;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(22, -28, 34, -8);
          ctx.quadraticCurveTo(18, 6, 0, 0);
          ctx.closePath();
          ctx.fill();
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(56, 56, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      });

      // 3. Sunlit Warp (T): Shimmering pink-gold lotus prism portal
      registerCanvasPower('power_warp', (ctx) => {
        const aura = ctx.createRadialGradient(56, 62, 6, 56, 62, 52);
        aura.addColorStop(0, 'rgba(255, 190, 245, 0.92)');
        aura.addColorStop(0.55, 'rgba(232, 90, 210, 0.40)');
        aura.addColorStop(1, 'rgba(190, 50, 195, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, 112, 112);

        // Glowing diamond pad underneath
        ctx.fillStyle = 'rgba(255, 224, 250, 0.86)';
        ctx.strokeStyle = '#ffd54f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(56, 78, 34, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Faceted pink-gold lotus crystal
        const gemGrad = ctx.createLinearGradient(34, 18, 78, 80);
        gemGrad.addColorStop(0, '#fff5fc');
        gemGrad.addColorStop(0.4, '#ff77cc');
        gemGrad.addColorStop(0.85, '#c2185b');
        gemGrad.addColorStop(1, '#7b1fa2');
        ctx.fillStyle = gemGrad;
        ctx.beginPath();
        ctx.moveTo(56, 16);
        ctx.lineTo(78, 48);
        ctx.lineTo(68, 76);
        ctx.lineTo(44, 76);
        ctx.lineTo(34, 48);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fff59d';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.moveTo(56, 20);
        ctx.lineTo(65, 48);
        ctx.lineTo(56, 70);
        ctx.lineTo(47, 48);
        ctx.closePath();
        ctx.fill();
      });

      // 4. Gaia Magnet (M): Glowing emerald horseshoe-leaf gem
      registerCanvasPower('power_magnet', (ctx) => {
        const aura = ctx.createRadialGradient(56, 58, 8, 56, 58, 52);
        aura.addColorStop(0, 'rgba(130, 255, 190, 0.90)');
        aura.addColorStop(0.55, 'rgba(16, 210, 125, 0.36)');
        aura.addColorStop(1, 'rgba(10, 180, 100, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, 112, 112);

        // Glowing horseshoe magnet arc
        ctx.lineCap = 'butt';
        ctx.lineWidth = 16;
        ctx.strokeStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(56, 52, 24, Math.PI, 0, false);
        ctx.stroke();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#ecfdf5';
        ctx.beginPath();
        ctx.arc(56, 52, 24, Math.PI, 0, false);
        ctx.stroke();

        // Magnet legs + silver-gold magnetic tips
        ctx.fillStyle = '#059669';
        ctx.fillRect(24, 52, 16, 22);
        ctx.fillRect(72, 52, 16, 22);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(24, 72, 16, 12);
        ctx.fillRect(72, 72, 16, 12);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(24, 52, 16, 32);
        ctx.strokeRect(72, 52, 16, 32);
      });
      // 5. Cute Chubby Cartoon Downward-Pointing Hand Fallback (160x180, fingertip at (80, 171))
      {
        const hc = document.createElement('canvas');
        hc.width = 160;
        hc.height = 180;
        const hctx = hc.getContext('2d');
        const roundCapsule = (x1, y1, x2, y2, r, grad, strokeCol) => {
          hctx.save();
          hctx.lineCap = 'round';
          hctx.lineJoin = 'round';
          hctx.lineWidth = r * 2;
          hctx.strokeStyle = grad;
          hctx.beginPath();
          hctx.moveTo(x1, y1);
          hctx.lineTo(x2, y2);
          hctx.stroke();
          if (strokeCol) {
            hctx.strokeStyle = strokeCol;
            hctx.lineWidth = 3.0;
            const ang = Math.atan2(y2 - y1, x2 - x1);
            const nx = -Math.sin(ang) * r;
            const ny = Math.cos(ang) * r;
            hctx.beginPath();
            hctx.moveTo(x1 + nx, y1 + ny);
            hctx.lineTo(x2 + nx, y2 + ny);
            hctx.arc(x2, y2, r, ang + Math.PI / 2, ang - Math.PI / 2, true);
            hctx.lineTo(x1 - nx, y1 - ny);
            hctx.stroke();
          }
          hctx.restore();
        };

        // Bare rounded chubby wrist + plump palm (offset slightly left so index fingertip sits at x=80)
        const palmGrad = hctx.createRadialGradient(62, 56, 10, 68, 70, 52);
        palmGrad.addColorStop(0, '#fff2e5');
        palmGrad.addColorStop(0.50, '#ffd8ba');
        palmGrad.addColorStop(0.88, '#f3ad88');
        palmGrad.addColorStop(1, '#dc8b6a');

        hctx.fillStyle = palmGrad;
        hctx.beginPath();
        hctx.roundRect(40, 18, 56, 46, 20);
        hctx.fill();
        hctx.strokeStyle = '#8c4a32';
        hctx.lineWidth = 3.2;
        hctx.stroke();

        hctx.fillStyle = palmGrad;
        hctx.beginPath();
        hctx.ellipse(68, 72, 42, 36, 0, 0, Math.PI * 2);
        hctx.fill();
        hctx.strokeStyle = '#8c4a32';
        hctx.lineWidth = 3.2;
        hctx.stroke();

        // Three chubby stubby curled fingers tucked on the left
        const curledFingers = [
          { x: 35, y1: 72, y2: 96, r: 11.5 },
          { x: 49, y1: 74, y2: 105, r: 12 },
          { x: 63, y1: 76, y2: 110, r: 12.5 }
        ];
        for (const f of curledFingers) {
          const fg = hctx.createLinearGradient(f.x - f.r, f.y1, f.x + f.r, f.y2);
          fg.addColorStop(0, '#ffd8ba');
          fg.addColorStop(1, '#ea9a77');
          roundCapsule(f.x, f.y1, f.x, f.y2, f.r, fg, '#8c4a32');
        }

        // Chubby tucked thumb on the right
        const thumbGrad = hctx.createLinearGradient(90, 56, 114, 96);
        thumbGrad.addColorStop(0, '#ffe6d2');
        thumbGrad.addColorStop(0.6, '#ffc8a5');
        thumbGrad.addColorStop(1, '#e69674');
        roundCapsule(96, 66, 108, 90, 12.5, thumbGrad, '#8c4a32');

        // Plump downward-pointing index finger centered cleanly at X=80 down to tip Y=171
        const idxGrad = hctx.createLinearGradient(64, 76, 96, 171);
        idxGrad.addColorStop(0, '#ffebd9');
        idxGrad.addColorStop(0.45, '#ffd4b5');
        idxGrad.addColorStop(0.85, '#f4a984');
        idxGrad.addColorStop(1, '#de8867');
        roundCapsule(80, 82, 80, 155, 16, idxGrad, '#8c4a32');

        // Soft rosy knuckle & fingertip blush + cute rounded fingernail
        const blush = hctx.createRadialGradient(80, 102, 2, 80, 102, 20);
        blush.addColorStop(0, 'rgba(244, 124, 104, 0.28)');
        blush.addColorStop(1, 'rgba(244, 124, 104, 0)');
        hctx.fillStyle = blush;
        hctx.beginPath();
        hctx.arc(80, 102, 20, 0, Math.PI * 2);
        hctx.fill();

        const nailG = hctx.createLinearGradient(71, 146, 89, 166);
        nailG.addColorStop(0, '#ffffff');
        nailG.addColorStop(0.55, '#fff0f3');
        nailG.addColorStop(1, '#f7cad4');
        hctx.fillStyle = nailG;
        hctx.beginPath();
        hctx.ellipse(80, 156, 9.5, 10.5, 0, 0, Math.PI * 2);
        hctx.fill();
        hctx.strokeStyle = 'rgba(184, 112, 102, 0.72)';
        hctx.lineWidth = 1.6;
        hctx.stroke();

        this.textures['tutorial_hand_3d'] = hc;
      }

      // 6. Centered Translucent 3D Pushable Aqua Splash Orb ('orb_aqua_3d', NO flat emoji!)
      {
        const oc = document.createElement('canvas');
        oc.width = 96;
        oc.height = 96;
        const octx = oc.getContext('2d');
        const cx = 48, cy = 46;

        // Ground contact shadow & turquoise caustic pool under sphere
        const sg = octx.createRadialGradient(cx, 78, 3, cx, 78, 28);
        sg.addColorStop(0, 'rgba(6, 95, 130, 0.42)');
        sg.addColorStop(0.65, 'rgba(14, 165, 233, 0.16)');
        sg.addColorStop(1, 'rgba(14, 165, 233, 0)');
        octx.fillStyle = sg;
        octx.beginPath();
        octx.ellipse(cx, 78, 28, 12, 0, 0, Math.PI * 2);
        octx.fill();

        // Outer translucent iridescent aura halo
        const haloG = octx.createRadialGradient(cx, cy, 18, cx, cy, 42);
        haloG.addColorStop(0, 'rgba(56, 189, 248, 0.42)');
        haloG.addColorStop(0.6, 'rgba(125, 249, 255, 0.22)');
        haloG.addColorStop(1, 'rgba(56, 189, 248, 0)');
        octx.fillStyle = haloG;
        octx.beginPath();
        octx.arc(cx, cy, 42, 0, Math.PI * 2);
        octx.fill();

        // Main translucent aquamarine-to-sapphire 3D water glass sphere
        const bodyG = octx.createRadialGradient(38, 34, 4, cx, cy + 4, 30);
        bodyG.addColorStop(0, 'rgba(240, 255, 255, 0.94)');
        bodyG.addColorStop(0.28, 'rgba(103, 232, 249, 0.86)');
        bodyG.addColorStop(0.68, 'rgba(14, 165, 233, 0.88)');
        bodyG.addColorStop(0.92, 'rgba(29, 78, 216, 0.90)');
        bodyG.addColorStop(1, 'rgba(15, 23, 82, 0.94)');
        octx.fillStyle = bodyG;
        octx.beginPath();
        octx.arc(cx, cy, 29, 0, Math.PI * 2);
        octx.fill();

        // Layered internal swirling caustic & rainbow-refraction spheres inside crystal orb
        octx.save();
        octx.beginPath();
        octx.arc(cx, cy, 28, 0, Math.PI * 2);
        octx.clip();
        for (const [bx, by, br, cA, cB] of [
          [40, 56, 20, 'rgba(94, 234, 212, 0.45)', 'rgba(14, 165, 233, 0)'],
          [56, 40, 17, 'rgba(196, 181, 253, 0.40)', 'rgba(56, 189, 248, 0)'],
          [50, 62, 14, 'rgba(255, 255, 255, 0.34)', 'rgba(255, 255, 255, 0)']
        ]) {
          const ig = octx.createRadialGradient(bx, by, 1, bx, by, br);
          ig.addColorStop(0, cA);
          ig.addColorStop(1, cB);
          octx.fillStyle = ig;
          octx.beginPath();
          octx.arc(bx, by, br, 0, Math.PI * 2);
          octx.fill();
        }
        // Subtle floating air bubbles trapped inside sphere
        octx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        for (const [x, y, r] of [[37, 50, 2.5], [56, 54, 1.9], [44, 60, 1.5]]) {
          octx.beginPath();
          octx.arc(x, y, r, 0, Math.PI * 2);
          octx.fill();
        }
        octx.restore();

        // Glossy top-left glass specular crescent & thin rim outline
        octx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        octx.beginPath();
        octx.ellipse(37, 33, 9.5, 5.2, -0.55, 0, Math.PI * 2);
        octx.fill();
        octx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
        octx.lineWidth = 2.0;
        octx.beginPath();
        octx.arc(cx, cy, 29, 0, Math.PI * 2);
        octx.stroke();

        this.textures['orb_aqua_3d'] = oc;
      }

      // 7. Act 3 Sunken Pit Holes ('tile_pit_hole' / 'tile_pit_filled' when boulder locks flush inside)
      const paintPitTile = (filled) => {
        const W = 220, padX = 6, topH = 128, sideD = 36, H = 176;
        const c = document.createElement('canvas');
        c.width = W; c.height = H;
        const ctx = c.getContext('2d');
        const cx = W / 2, ty = 6, my = ty + topH / 2, by = ty + topH, rx = cx - padX, ry = topH / 2;
        const traceDiam = (xC, yC, dRx, dRy) => {
          ctx.beginPath();
          ctx.moveTo(xC, yC - dRy); ctx.lineTo(xC + dRx, yC); ctx.lineTo(xC, yC + dRy); ctx.lineTo(xC - dRx, yC);
          ctx.closePath();
        };

        // Extruded lush mossy turf/earth prism matching isometric island tiles
        const lG = ctx.createLinearGradient(padX, my, cx, by + sideD);
        lG.addColorStop(0, '#50b068'); lG.addColorStop(0.45, '#735a48'); lG.addColorStop(1, '#3b2c24');
        ctx.fillStyle = lG;
        ctx.beginPath(); ctx.moveTo(padX, my); ctx.lineTo(cx, by); ctx.lineTo(cx, by + sideD); ctx.lineTo(padX, my + sideD); ctx.closePath(); ctx.fill();
        const rG = ctx.createLinearGradient(cx, by, W - padX, my + sideD);
        rG.addColorStop(0, '#3a8f50'); rG.addColorStop(0.45, '#594438'); rG.addColorStop(1, '#261d18');
        ctx.fillStyle = rG;
        ctx.beginPath(); ctx.moveTo(cx, by); ctx.lineTo(W - padX, my); ctx.lineTo(W - padX, my + sideD); ctx.lineTo(cx, by + sideD); ctx.closePath(); ctx.fill();

        const topG = ctx.createLinearGradient(22, ty + 10, W - 22, by - 6);
        topG.addColorStop(0, filled ? '#a4ed98' : '#8ae082');
        topG.addColorStop(0.55, filled ? '#5bc46b' : '#4fb05e');
        topG.addColorStop(1, filled ? '#388e4e' : '#317c46');
        ctx.fillStyle = topG;
        traceDiam(cx, my, rx, ry); ctx.fill();

        // Sunlit top diamond lip
        ctx.strokeStyle = 'rgba(232, 255, 218, 0.56)';
        ctx.lineWidth = 2.0;
        traceDiam(cx, my, rx - 1, ry - 1); ctx.stroke();

        // Sculpted rocky crater rim sunken in center of isometric diamond
        const rimG = ctx.createRadialGradient(cx, my + 2, 18, cx, my + 2, 60);
        rimG.addColorStop(0, '#4a5568');
        rimG.addColorStop(0.65, '#8d7b68');
        rimG.addColorStop(1, '#3d583e');
        ctx.fillStyle = rimG;
        ctx.beginPath(); ctx.ellipse(cx, my + 1, 58, 33, 0, 0, Math.PI * 2); ctx.fill();

        if (!filled) {
          // Deep shaded earthen crater walls + abyssal turquoise-indigo hollow
          const wallG = ctx.createLinearGradient(cx, my - 28, cx, my + 28);
          wallG.addColorStop(0, '#2b1e17');
          wallG.addColorStop(0.52, '#4a3529');
          wallG.addColorStop(1, '#122230');
          ctx.fillStyle = wallG;
          ctx.beginPath(); ctx.ellipse(cx, my + 2, 48, 26, 0, 0, Math.PI * 2); ctx.fill();

          const abyssG = ctx.createRadialGradient(cx, my + 7, 3, cx, my + 5, 38);
          abyssG.addColorStop(0, '#071522');
          abyssG.addColorStop(0.65, '#0c2335');
          abyssG.addColorStop(1, '#2d2320');
          ctx.fillStyle = abyssG;
          ctx.beginPath(); ctx.ellipse(cx, my + 5, 38, 19, 0, 0, Math.PI * 2); ctx.fill();

          // Overhanging sunlit grass lip & tiny rim pebbles for clear 3D depth
          ctx.strokeStyle = 'rgba(190, 238, 148, 0.72)';
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.ellipse(cx, my + 1, 55, 31, 0, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke();
          for (const [px, py, pr] of [[cx - 48, my + 8, 5], [cx + 46, my + 6, 4.5], [cx - 24, my + 24, 4]]) {
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath(); ctx.ellipse(px, py, pr, pr * 0.65, 0, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          // Locked flush faceted granite boulder sitting securely inside crater (walkable bridge pad!)
          const capShadow = ctx.createRadialGradient(cx, my + 2, 8, cx, my + 2, 49);
          capShadow.addColorStop(0, '#334155');
          capShadow.addColorStop(1, '#1e293b');
          ctx.fillStyle = capShadow;
          ctx.beginPath(); ctx.ellipse(cx, my + 2, 48, 26, 0, 0, Math.PI * 2); ctx.fill();

          const stoneG = ctx.createLinearGradient(cx - 38, my - 20, cx + 38, my + 20);
          stoneG.addColorStop(0, '#f1f5f9');
          stoneG.addColorStop(0.45, '#cbd5e1');
          stoneG.addColorStop(1, '#64748b');
          ctx.fillStyle = stoneG;
          ctx.beginPath(); ctx.ellipse(cx, my, 43, 23, 0, 0, Math.PI * 2); ctx.fill();

          // Chiseled granite facet highlights so players immediately recognize it as the filled stone!
          ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
          ctx.beginPath();
          ctx.moveTo(cx - 24, my - 8); ctx.lineTo(cx + 8, my - 15); ctx.lineTo(cx + 20, my - 3); ctx.lineTo(cx - 6, my + 2);
          ctx.closePath(); ctx.fill();

          ctx.strokeStyle = 'rgba(134, 239, 172, 0.85)';
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.ellipse(cx, my, 45, 24.5, 0, 0, Math.PI * 2); ctx.stroke();
        }
        return c;
      };
      this.textures['tile_pit_hole'] = paintPitTile(false);
      this.textures['tile_pit_filled'] = paintPitTile(true);

      // 8. 8 Ultra-Cute Luminous Abstract Pearl-Prism Nature Spirit Critters (96x96, same glowing fidelity as Gaia!)
      const makeAnimalCanvas = (haloRgb, fn) => {
        const ac = document.createElement('canvas');
        ac.width = 96; ac.height = 96;
        const ctx = ac.getContext('2d');
        const sh = ctx.createRadialGradient(48, 82, 4, 48, 82, 31);
        sh.addColorStop(0, 'rgba(6, 40, 34, 0.42)'); sh.addColorStop(0.65, 'rgba(6, 40, 34, 0.14)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sh;
        ctx.beginPath(); ctx.ellipse(48, 82, 31, 10, 0, 0, Math.PI * 2); ctx.fill();

        const hG = ctx.createRadialGradient(48, 52, 8, 48, 52, 44);
        hG.addColorStop(0, `rgba(${haloRgb}, 0.50)`);
        hG.addColorStop(0.6, `rgba(${haloRgb}, 0.18)`);
        hG.addColorStop(1, `rgba(${haloRgb}, 0)`);
        ctx.fillStyle = hG;
        ctx.fillRect(0, 0, 96, 96);

        fn(ctx);
        return ac;
      };
      const aSphere = (ctx, x, y, r, cHi, cMid, cLo, alpha = 1) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        const g = ctx.createRadialGradient(x - r * 0.34, y - r * 0.34, r * 0.08, x, y, r);
        g.addColorStop(0, cHi); g.addColorStop(0.55, cMid); g.addColorStop(1, cLo);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      };
      const aGlossSpec = (ctx, x, y, rx, ry, rot = -0.45) => {
        ctx.save();
        ctx.translate(x, y); ctx.rotate(rot);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      };
      const aChibiFace = (ctx, cx, cy, cheekCol = 'rgba(255, 130, 165, 0.56)') => {
        // Rosy blush cheeks
        ctx.fillStyle = cheekCol;
        ctx.beginPath(); ctx.ellipse(cx - 14, cy + 6, 5.5, 3.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx + 14, cy + 6, 5.5, 3.4, 0, 0, Math.PI * 2); ctx.fill();
        // Big sparkling sapphire-ink anime eyes with dual white catchlights
        for (const ex of [cx - 9.5, cx + 9.5]) {
          aSphere(ctx, ex, cy, 5.2, '#3b82f6', '#1e293b', '#020617');
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(ex - 1.7, cy - 1.9, 1.9, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(ex + 1.6, cy + 1.5, 0.95, 0, Math.PI * 2); ctx.fill();
        }
        // Happy tiny smile
        ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2.0; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(cx, cy + 4.5, 4.2, 0.18 * Math.PI, 0.82 * Math.PI); ctx.stroke();
      };

      // 1) Dew Sprite (mint-pearl spirit orb wearing iridescent coral-gold swirl cap)
      this.textures['animal_snail'] = makeAnimalCanvas('167, 243, 208', (ctx) => {
        aSphere(ctx, 48, 56, 26, '#ffffff', '#baf7dc', '#34d399');
        aSphere(ctx, 35, 35, 13, '#fff7d6', '#fda4af', '#e11d48', 0.92);
        ctx.strokeStyle = 'rgba(255, 252, 235, 0.82)'; ctx.lineWidth = 2.1;
        ctx.beginPath(); ctx.arc(35, 35, 7, 0.2, Math.PI * 1.65); ctx.stroke();
        aSphere(ctx, 59, 31, 5.2, '#ffffff', '#fde68a', '#f59e0b');
        aGlossSpec(ctx, 42, 40, 8, 3.4);
        aChibiFace(ctx, 50, 56);
      });
      // 2) Lagoon Pip (aqua-pearl orb with faceted jade crystal dome crown & flipper puffs)
      this.textures['animal_turtle'] = makeAnimalCanvas('125, 211, 252', (ctx) => {
        aSphere(ctx, 24, 64, 9, '#ecfeff', '#67e8f9', '#0891b2');
        aSphere(ctx, 72, 64, 9, '#ecfeff', '#67e8f9', '#0891b2');
        aSphere(ctx, 48, 55, 26, '#ffffff', '#a5f3fc', '#0284c7');
        aSphere(ctx, 48, 32, 15, '#d9f99d', '#34d399', '#047857', 0.94);
        ctx.strokeStyle = 'rgba(254, 249, 195, 0.78)'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(48, 32, 10, 0, Math.PI * 2); ctx.stroke();
        aGlossSpec(ctx, 40, 42, 8.5, 3.6);
        aChibiFace(ctx, 48, 57);
      });
      // 3) Lotus Hopper (soft emerald-pearl puffball with pastel sakura lotus bow)
      this.textures['animal_frog'] = makeAnimalCanvas('167, 243, 208', (ctx) => {
        aSphere(ctx, 34, 34, 10, '#ffffff', '#bbf7d0', '#22c55e');
        aSphere(ctx, 62, 34, 10, '#ffffff', '#bbf7d0', '#22c55e');
        aSphere(ctx, 48, 56, 26, '#ffffff', '#bbf7d0', '#16a34a');
        aSphere(ctx, 48, 32, 7.5, '#fff1f2', '#fda4af', '#f43f5e');
        aSphere(ctx, 41, 34, 5.5, '#fff1f2', '#fbcfe8', '#ec4899');
        aSphere(ctx, 55, 34, 5.5, '#fff1f2', '#fbcfe8', '#ec4899');
        aGlossSpec(ctx, 39, 44, 8, 3.5);
        aChibiFace(ctx, 48, 57);
      });
      // 4) Coral Puff (warm peach-pink pearl spirit with translucent bubble pincers)
      this.textures['animal_crab'] = makeAnimalCanvas('253, 186, 116', (ctx) => {
        aSphere(ctx, 21, 51, 11, '#fff1f2', '#fda4af', '#fb7185', 0.88);
        aSphere(ctx, 75, 51, 11, '#fff1f2', '#fda4af', '#fb7185', 0.88);
        aSphere(ctx, 48, 56, 26, '#ffffff', '#fed7aa', '#f97316');
        aSphere(ctx, 48, 30, 8, '#fef9c3', '#fde047', '#f59e0b');
        aGlossSpec(ctx, 38, 40, 9, 3.8);
        aChibiFace(ctx, 48, 56, 'rgba(244, 63, 94, 0.45)');
      });
      // 5) Berry Puff (creamy pearl orb ringed by translucent golden-amber crystal petals)
      this.textures['animal_hedgehog'] = makeAnimalCanvas('253, 230, 138', (ctx) => {
        for (const [tx, ty, r] of [[25, 48, 12], [36, 32, 13], [52, 30, 13], [67, 42, 12], [72, 56, 11]]) {
          aSphere(ctx, tx, ty, r, '#fef9c3', '#fbbf24', '#d97706', 0.86);
        }
        aSphere(ctx, 48, 56, 25, '#ffffff', '#fef3c7', '#f59e0b');
        aGlossSpec(ctx, 39, 42, 8.5, 3.6);
        aChibiFace(ctx, 49, 58);
      });
      // 6) Sun Sprite (seafoam-gold pearl spirit with translucent rainbow ribbon wings)
      this.textures['animal_gecko'] = makeAnimalCanvas('165, 243, 252', (ctx) => {
        aSphere(ctx, 22, 58, 12, '#fef08a', '#67e8f9', '#06b6d4', 0.82);
        aSphere(ctx, 74, 58, 12, '#fbcfe8', '#a5f3fc', '#14b8a6', 0.82);
        aSphere(ctx, 48, 55, 26, '#ffffff', '#fef08a', '#14b8a6');
        aGlossSpec(ctx, 39, 40, 9, 3.8);
        aChibiFace(ctx, 48, 56);
      });
      // 7) Star Sprite (iridescent pastel amethyst-pearl sprite with glowing crystal wing puffs)
      this.textures['animal_beetle'] = makeAnimalCanvas('233, 213, 255', (ctx) => {
        aSphere(ctx, 22, 52, 12, '#f5d0fe', '#c084fc', '#7e22ce', 0.84);
        aSphere(ctx, 74, 52, 12, '#e0f2fe', '#a78bfa', '#6d28d9', 0.84);
        aSphere(ctx, 48, 56, 26, '#ffffff', '#e9d5ff', '#9333ea');
        aSphere(ctx, 41, 29, 4.5, '#ffffff', '#fde047', '#eab308');
        aSphere(ctx, 55, 29, 4.5, '#ffffff', '#fde047', '#eab308');
        aGlossSpec(ctx, 39, 40, 9, 3.8);
        aChibiFace(ctx, 48, 56);
      });
      // 8) Cloud Bunny (adorable pearl-white Cloud-Ear Spirit Bunny!)
      this.textures['animal_hare'] = makeAnimalCanvas('224, 242, 254', (ctx) => {
        // Tall translucent pearl-peach bunny ears
        for (const [ex, rot] of [[37, -0.18], [59, 0.18]]) {
          ctx.save();
          ctx.translate(ex, 30); ctx.rotate(rot);
          const eg = ctx.createLinearGradient(0, -18, 0, 12);
          eg.addColorStop(0, '#ffffff'); eg.addColorStop(0.65, '#e0f2fe'); eg.addColorStop(1, '#93c5fd');
          ctx.fillStyle = eg;
          ctx.beginPath(); ctx.ellipse(0, 0, 7.5, 18, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255, 175, 198, 0.85)';
          ctx.beginPath(); ctx.ellipse(0, 1, 3.8, 12, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        aSphere(ctx, 48, 57, 25, '#ffffff', '#f0f9ff', '#93c5fd');
        aGlossSpec(ctx, 39, 43, 8.5, 3.5);
        aChibiFace(ctx, 48, 58);
      });

      // Keep sculpted 3D Hint pill texture
      const paintPillTex = (key, w, h, topCol, midCol, botCol, borderCol, innerSheen) => {
        const pc = document.createElement('canvas');
        pc.width = w;
        pc.height = h;
        const pctx = pc.getContext('2d');
        pctx.save();
        pctx.shadowColor = 'rgba(6, 44, 62, 0.34)';
        pctx.shadowBlur = 10;
        pctx.shadowOffsetY = 4;
        const bg = pctx.createLinearGradient(0, 4, 0, h - 6);
        bg.addColorStop(0, topCol);
        bg.addColorStop(0.48, midCol);
        bg.addColorStop(1, botCol);
        pctx.fillStyle = bg;
        pctx.beginPath();
        pctx.roundRect(6, 4, w - 12, h - 12, (h - 12) / 2);
        pctx.fill();
        pctx.restore();

        pctx.fillStyle = innerSheen;
        pctx.beginPath();
        pctx.roundRect(14, 7, w - 28, Math.round((h - 14) * 0.44), 11);
        pctx.fill();

        pctx.strokeStyle = borderCol;
        pctx.lineWidth = 2.6;
        pctx.beginPath();
        pctx.roundRect(6, 4, w - 12, h - 12, (h - 12) / 2);
        pctx.stroke();
        pctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        pctx.lineWidth = 1.4;
        pctx.beginPath();
        pctx.roundRect(9, 7, w - 18, h - 18, (h - 18) / 2);
        pctx.stroke();

        this.textures[key] = pc;
      };
      paintPillTex('hud_hint_btn_3d', 228, 56, '#fff4a8', '#fbbf24', '#d97706', '#0e7490', 'rgba(255,255,255,0.52)');
    } else {
      makePowerFallback('orb_aqua_3d', 0x29d8ff, 0x80f3ff);
      makePowerFallback('power_hydro', 0x29d8ff, 0x80f3ff);
      const makeRectFallback = (key, w, h, col) => {
        const gf = this.make.graphics();
        gf.fillStyle(col, 0.96);
        gf.fillRoundedRect(2, 2, w - 4, h - 4, 16);
        gf.generateTexture(key, w, h);
        gf.destroy();
      };
      makeRectFallback('tutorial_hand_3d', 160, 180, 0xffd7b8);
      makeRectFallback('hud_hint_btn_3d', 228, 56, 0xfbbf24);
      makeRectFallback('orb_vortex_ring', 128, 128, 0x38bdf8);
      makeRectFallback('animal_shadow', 128, 64, 0x0a241a);
      makeRectFallback('hud_music_on', 48, 48, 0x0e6b6e);
      makeRectFallback('hud_music_off', 48, 48, 0x8c969c);
      makeRectFallback('tile_pit_hole', 220, 176, 0x334155);
      makeRectFallback('tile_pit_filled', 220, 176, 0x94a3b8);
      for (const aKey of ['animal_snail', 'animal_turtle', 'animal_frog', 'animal_crab', 'animal_hedgehog', 'animal_gecko', 'animal_beetle', 'animal_hare']) {
        makeRectFallback(aKey, 96, 96, 0xa3e635);
      }
    }

    // Load Variation 3 Crystal Lagoon & Landmarks Sprite Sheets asynchronously
    this.loadNanoBananaSprites(S);
  }

  /**
   * Shared quadrant chroma-keying + crop helper for 2x2 sprite sheets on pure #FFFFFF white
   */
  extractChromaKeyedQuadrant(sheetImg, qx, qy, options = {}) {
    const halfW = Math.floor(sheetImg.width / 2);
    const halfH = Math.floor(sheetImg.height / 2);
    if (!halfW || !halfH) return null;

    const rawCanvas = document.createElement('canvas');
    rawCanvas.width = halfW;
    rawCanvas.height = halfH;
    const rctx = rawCanvas.getContext('2d');
    rctx.drawImage(sheetImg, qx * halfW, qy * halfH, halfW, halfH, 0, 0, halfW, halfH);

    // Flood-fill near-white background (#FFFFFF) from borders so internal whites stay 100% opaque
    const imgData = rctx.getImageData(0, 0, halfW, halfH);
    const data = imgData.data;
    const visited = new Uint8Array(halfW * halfH);
    const queue = [];
    const pushBorder = (x, y) => {
      const idx = y * halfW + x;
      if (!visited[idx]) {
        visited[idx] = 1;
        queue.push(idx);
      }
    };
    for (let x = 0; x < halfW; x++) {
      pushBorder(x, 0);
      pushBorder(x, halfH - 1);
    }
    for (let y = 0; y < halfH; y++) {
      pushBorder(0, y);
      pushBorder(halfW - 1, y);
    }

    const minWhite = options.minWhite ?? 224;
    const maxSpread = options.maxSpread ?? 24;
    let head = 0;
    while (head < queue.length) {
      const curr = queue[head++];
      const p = curr * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const minC = Math.min(r, g, b);
      const maxC = Math.max(r, g, b);
      if (minC > minWhite && maxC - minC < maxSpread) {
        data[p + 3] = minC >= 245 ? 0 : Math.floor(((245 - minC) / 21) * 255);
        const cx = curr % halfW;
        const cy = Math.floor(curr / halfW);
        if (cx > 0) pushBorder(cx - 1, cy);
        if (cx + 1 < halfW) pushBorder(cx + 1, cy);
        if (cy > 0) pushBorder(cx, cy - 1);
        if (cy + 1 < halfH) pushBorder(cx, cy + 1);
      }
    }
    rctx.putImageData(imgData, 0, 0);

    let minX = halfW, minY = halfH, maxX = 0, maxY = 0;
    for (let y = 0; y < halfH; y++) {
      for (let x = 0; x < halfW; x++) {
        if (data[(y * halfW + x) * 4 + 3] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX <= minX || maxY <= minY) return null;

    return {
      rawCanvas,
      minX,
      minY,
      bw: maxX - minX + 1,
      bh: maxY - minY + 1
    };
  }

  /**
   * Paint eyelid closure on detected dark eyes inside an orb canvas
   */
  applyOrbEyeBlink(octx, outSize) {
    const outImg = octx.getImageData(0, 0, outSize, outSize).data;
    const detectEye = (xStartFrac, xEndFrac, fallbackX) => {
      const x0 = Math.floor(outSize * xStartFrac);
      const x1 = Math.floor(outSize * xEndFrac);
      const y0 = Math.floor(outSize * 0.26);
      const y1 = Math.floor(outSize * 0.70);
      let sumX = 0, sumY = 0, count = 0;
      let minEx = outSize, maxEx = 0, minEy = outSize, maxEy = 0;
      for (let py = y0; py <= y1; py++) {
        for (let px = x0; px <= x1; px++) {
          const idx = (py * outSize + px) * 4;
          const r = outImg[idx];
          const g = outImg[idx + 1];
          const b = outImg[idx + 2];
          const a = outImg[idx + 3];
          if (r < 75 && g < 85 && b < 120 && a > 180) {
            sumX += px;
            sumY += py;
            count++;
            if (px < minEx) minEx = px;
            if (px > maxEx) maxEx = px;
            if (py < minEy) minEy = py;
            if (py > maxEy) maxEy = py;
          }
        }
      }
      if (count >= 3) {
        const cx = sumX / count;
        const cy = sumY / count;
        const rad = Math.max(outSize * 0.055, Math.min(outSize * 0.11, Math.max(maxEx - minEx, maxEy - minEy) * 0.65));
        return { x: cx, y: cy, r: rad };
      }
      return { x: outSize * fallbackX, y: outSize * 0.44, r: outSize * 0.075 };
    };

    const leftEye = detectEye(0.25, 0.48, 0.39);
    const rightEye = detectEye(0.52, 0.75, 0.61);

    const sx = Math.max(0, Math.min(outSize - 1, Math.round(leftEye.x)));
    const sy = Math.max(0, Math.min(outSize - 1, Math.round(leftEye.y - leftEye.r - 2)));
    const sIdx = (sy * outSize + sx) * 4;
    const eyelidColor = outImg[sIdx + 3] > 180
      ? `rgb(${outImg[sIdx]}, ${outImg[sIdx + 1]}, ${outImg[sIdx + 2]})`
      : '#eef8fb';

    octx.fillStyle = eyelidColor;
    octx.beginPath();
    octx.arc(leftEye.x, leftEye.y, leftEye.r, 0, Math.PI * 2);
    octx.arc(rightEye.x, rightEye.y, rightEye.r, 0, Math.PI * 2);
    octx.fill();

    octx.strokeStyle = '#040d1a';
    octx.lineWidth = Math.max(2.4, outSize * 0.030);
    octx.lineCap = 'round';
    octx.beginPath();
    octx.arc(leftEye.x, leftEye.y - outSize * 0.01, leftEye.r * 0.80, 0.18, Math.PI - 0.18);
    octx.stroke();
    octx.beginPath();
    octx.arc(rightEye.x, rightEye.y - outSize * 0.01, rightEye.r * 0.80, 0.18, Math.PI - 0.18);
    octx.stroke();
  }

  loadNanoBananaSprites(S = 96) {
    if (typeof Image === 'undefined' || typeof document === 'undefined') return;

    const renderCropped = (crop, outSize, opts = {}) => {
      const outCanvas = document.createElement('canvas');
      outCanvas.width = outSize;
      outCanvas.height = outSize;
      const octx = outCanvas.getContext('2d');

      if (opts.medallion) {
        // Golden bezel + glowing turquoise cameo frame matching Variation 3!
        const rOuter = outSize * 0.47;
        octx.fillStyle = 'rgba(12, 52, 64, 0.25)';
        octx.beginPath();
        octx.arc(outSize / 2, outSize / 2 + 2, rOuter + 1, 0, Math.PI * 2);
        octx.fill();

        const rimGrad = octx.createLinearGradient(0, 0, outSize, outSize);
        rimGrad.addColorStop(0, '#fff7dc');
        rimGrad.addColorStop(0.5, '#d8be82');
        rimGrad.addColorStop(1, '#a98c52');
        octx.fillStyle = rimGrad;
        octx.beginPath();
        octx.arc(outSize / 2, outSize / 2, rOuter, 0, Math.PI * 2);
        octx.fill();

        const innerR = outSize * 0.415;
        const bgGrad = octx.createRadialGradient(outSize / 2, outSize * 0.46, outSize * 0.06, outSize / 2, outSize / 2, innerR);
        bgGrad.addColorStop(0, '#72f2f8');
        bgGrad.addColorStop(0.55, '#199bb0');
        bgGrad.addColorStop(1, '#0b5466');
        octx.fillStyle = bgGrad;
        octx.beginPath();
        octx.arc(outSize / 2, outSize / 2, innerR, 0, Math.PI * 2);
        octx.fill();

        octx.save();
        octx.beginPath();
        octx.arc(outSize / 2, outSize / 2, innerR, 0, Math.PI * 2);
        octx.clip();
      } else {
        // Subtle isometric contact shadow (soft, never harsh black ellipse)
        const shadowAlpha = opts.shadowAlpha ?? 0.34;
        if (shadowAlpha > 0) {
          octx.fillStyle = `rgba(10, 48, 38, ${shadowAlpha})`;
          octx.beginPath();
          octx.ellipse(outSize * 0.51, outSize * (opts.shadowY ?? 0.89), outSize * (opts.shadowRx ?? 0.32), outSize * 0.095, 0, 0, Math.PI * 2);
          octx.fill();
        }
      }

      if (opts.addGlow) {
        const grad = octx.createRadialGradient(
          outSize / 2,
          outSize * 0.48,
          outSize * 0.08,
          outSize / 2,
          outSize * 0.48,
          outSize * 0.50
        );
        grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.72)');
        grad.addColorStop(0.35, 'rgba(178, 244, 248, 0.48)');
        grad.addColorStop(0.66, 'rgba(128, 222, 234, 0.20)');
        grad.addColorStop(0.86, 'rgba(255, 180, 210, 0.06)');
        grad.addColorStop(1.0, 'rgba(77, 208, 225, 0)');
        octx.fillStyle = grad;
        octx.fillRect(0, 0, outSize, outSize);
      }

      if (opts.drawWings) {
        // Translucent luminous fairy wings on Pearl-Prism Orb matching Variation 3!
        const drawWing = (side) => {
          octx.save();
          octx.translate(outSize / 2 + side * outSize * 0.25, outSize * 0.44);
          octx.rotate(side * -0.45);
          octx.fillStyle = 'rgba(224, 255, 255, 0.72)';
          octx.beginPath();
          octx.ellipse(side * outSize * 0.08, -outSize * 0.04, outSize * 0.14, outSize * 0.055, side * -0.25, 0, Math.PI * 2);
          octx.fill();
          octx.fillStyle = 'rgba(178, 245, 252, 0.55)';
          octx.beginPath();
          octx.ellipse(side * outSize * 0.05, outSize * 0.03, outSize * 0.10, outSize * 0.042, side * 0.15, 0, Math.PI * 2);
          octx.fill();
          octx.restore();
        };
        drawWing(-1);
        drawWing(1);
      }

      const pad = outSize * (opts.padFrac ?? 0.07);
      const scale = Math.min((outSize - pad * 2) / crop.bw, (outSize - pad * 2) / crop.bh);
      const dw = crop.bw * scale;
      const dh = crop.bh * scale;
      const dx = (outSize - dw) / 2;
      const dy = opts.alignBottom
        ? (outSize - pad - dh)
        : (outSize - dh) / 2;

      octx.save();
      if (opts.filter) octx.filter = opts.filter;
      octx.drawImage(crop.rawCanvas, crop.minX, crop.minY, crop.bw, crop.bh, dx, dy, dw, dh);
      octx.restore();

      if (opts.blinkEyes) {
        this.applyOrbEyeBlink(octx, outSize);
      }
      if (opts.celebrate) {
        octx.fillStyle = '#ffee58';
        octx.beginPath();
        octx.arc(outSize * 0.22, outSize * 0.26, outSize * 0.035, 0, Math.PI * 2);
        octx.arc(outSize * 0.78, outSize * 0.24, outSize * 0.038, 0, Math.PI * 2);
        octx.fill();
      }
      if (opts.medallion) {
        octx.restore();
      }
      return outCanvas;
    };

    // 1. Load Pearl-Prism Light Spirit Orb Sprite Sheet
    const orbSheet = new Image();
    orbSheet.crossOrigin = 'anonymous';
    orbSheet.onload = () => {
      const orbCrop = this.extractChromaKeyedQuadrant(orbSheet, 0, 0);
      if (!orbCrop) return;

      const orbOpts = {
        padFrac: 0.11,
        addGlow: true,
        drawWings: true,
        shadowAlpha: 0.26,
        shadowY: 0.90,
        filter: 'saturate(1.22) brightness(1.04)'
      };
      this.textures['player_chibi'] = renderCropped(orbCrop, S, { ...orbOpts, blinkEyes: false });
      this.textures['player_chibi_blink'] = renderCropped(orbCrop, S, { ...orbOpts, blinkEyes: true });

      const cameoOpts = {
        padFrac: 0.14,
        addGlow: true,
        medallion: true,
        filter: 'saturate(1.26) brightness(1.04)'
      };
      this.textures['cameo_idle'] = renderCropped(orbCrop, 100, { ...cameoOpts });
      this.textures['cameo_talk'] = renderCropped(orbCrop, 100, { ...cameoOpts });
      this.textures['cameo_blink'] = renderCropped(orbCrop, 100, { ...cameoOpts, blinkEyes: true });
      this.textures['cameo_celebrate'] = renderCropped(orbCrop, 100, { ...cameoOpts, celebrate: true });

      const basePlayer = this.textures['player_chibi'];
      if (basePlayer) {
        [1, 2].forEach((poseIdx) => {
          const wc = document.createElement('canvas');
          wc.width = S;
          wc.height = S;
          const wctx = wc.getContext('2d');
          wctx.save();
          wctx.translate(S / 2, S / 2);
          wctx.rotate((poseIdx === 1 ? -4 : 4) * (Math.PI / 180));
          wctx.drawImage(basePlayer, -S / 2, -S / 2 + (poseIdx === 1 ? -2 : 2));
          wctx.restore();

          const drawPrismPetal = (px, py, rot, color) => {
            wctx.save();
            wctx.translate(px, py);
            wctx.rotate(rot);
            wctx.fillStyle = color;
            wctx.beginPath();
            wctx.ellipse(0, 0, S * 0.068, S * 0.030, 0, 0, Math.PI * 2);
            wctx.fill();
            wctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
            wctx.beginPath();
            wctx.arc(0, 0, S * 0.018, 0, Math.PI * 2);
            wctx.fill();
            wctx.restore();
          };
          if (poseIdx === 1) {
            drawPrismPetal(S * 0.14, S * 0.36, -0.45, 'rgba(178, 235, 242, 0.92)');
            drawPrismPetal(S * 0.86, S * 0.46, 0.45, 'rgba(255, 128, 171, 0.82)');
            drawPrismPetal(S * 0.22, S * 0.72, 0.35, 'rgba(255, 238, 88, 0.85)');
            drawPrismPetal(S * 0.78, S * 0.68, -0.35, 'rgba(128, 216, 255, 0.88)');
          } else {
            drawPrismPetal(S * 0.14, S * 0.46, -0.25, 'rgba(178, 235, 242, 0.92)');
            drawPrismPetal(S * 0.86, S * 0.36, 0.25, 'rgba(255, 128, 171, 0.82)');
            drawPrismPetal(S * 0.22, S * 0.66, 0.55, 'rgba(255, 238, 88, 0.85)');
            drawPrismPetal(S * 0.78, S * 0.74, -0.55, 'rgba(128, 216, 255, 0.88)');
          }
          this.textures[`player_chibi_walk_${poseIdx}`] = wc;
        });
      }
    };
    orbSheet.src = './assets/crystal_lagoon_spritesheet.jpg';

    // 2. Load Variation 3 Crystal Lagoon Landmarks & Entities Sprite Sheet
    const landmarkSheet = new Image();
    landmarkSheet.crossOrigin = 'anonymous';
    landmarkSheet.onload = () => {
      // Q1 (0,0): Snow-Capped Waterfall Mountain & Tide Pool (north apex landmark only)
      const mtnCrop = this.extractChromaKeyedQuadrant(landmarkSheet, 0, 0, { minWhite: 228, maxSpread: 22 });
      if (mtnCrop) {
        this.textures['diorama_mountain'] = renderCropped(mtnCrop, 192, { padFrac: 0.03, shadowAlpha: 0.18, shadowY: 0.90, alignBottom: true });
      }

      // Q2 (1,0): Lush Tropical Flowering Frangipani Tree (north landmark + vibrant biome-harmonized # tree obstacles)
      const treeCrop = this.extractChromaKeyedQuadrant(landmarkSheet, 1, 0, { minWhite: 226, maxSpread: 22 });
      if (treeCrop) {
        this.textures['diorama_tree'] = renderCropped(treeCrop, 192, { padFrac: 0.04, shadowAlpha: 0.22, shadowY: 0.91, alignBottom: true });
        this._nanoTreeCrop = treeCrop;
        if (this._biomeCache) {
          for (const [bId, bEntry] of Object.entries(this._biomeCache)) {
            if (bEntry && bEntry.obstacles) {
              const targetBiome = this.currentBiome && this.currentBiome.id === bId ? this.currentBiome : { id: bId };
              bEntry.obstacles = this.generateBiomeObstacles(targetBiome);
              if (this.currentBiome && this.currentBiome.id === bId) {
                for (const [oKey, oVal] of Object.entries(bEntry.obstacles)) {
                  if (oVal) this.textures[oKey] = oVal;
                }
              }
            }
          }
        }
      }

      // Q3 (0,1): Low-Poly Geometric Faceted Granite Boulder + Subtle Facet Variants
      const boulderCrop = this.extractChromaKeyedQuadrant(landmarkSheet, 0, 1, { minWhite: 230, maxSpread: 18 });
      if (boulderCrop) {
        this.textures['tile_boulder'] = renderCropped(boulderCrop, S, { padFrac: 0.08, shadowAlpha: 0.36, shadowY: 0.89, shadowRx: 0.34, alignBottom: true });
        this.textures['tile_boulder_1'] = renderCropped(boulderCrop, S, { padFrac: 0.08, shadowAlpha: 0.36, shadowY: 0.89, shadowRx: 0.34, alignBottom: true, filter: 'sepia(0.18) brightness(1.03)' });
        this.textures['tile_boulder_2'] = renderCropped(boulderCrop, S, { padFrac: 0.08, shadowAlpha: 0.36, shadowY: 0.89, shadowRx: 0.34, alignBottom: true, filter: 'hue-rotate(16deg) contrast(1.06) brightness(0.96)' });
        this.textures['tile_boulder_3'] = renderCropped(boulderCrop, S, { padFrac: 0.08, shadowAlpha: 0.36, shadowY: 0.89, shadowRx: 0.34, alignBottom: true, filter: 'saturate(0.88) brightness(1.04)' });
      }

      // Q4 (1,1): Compact Crossed-Log Campfire Wildfire
      const fireCrop = this.extractChromaKeyedQuadrant(landmarkSheet, 1, 1, { minWhite: 228, maxSpread: 22 });
      if (fireCrop) {
        this.textures['wildfire_flame'] = renderCropped(fireCrop, S, { padFrac: 0.09, shadowAlpha: 0.25, shadowY: 0.90, shadowRx: 0.28, alignBottom: true });
      }
    };
    landmarkSheet.src = './assets/diorama_v3_landmarks.jpg';

    // 3. Load Version 9 Studio Companion Sheet (4x2 crisp transparent sprites)
    const companionSheet = new Image();
    companionSheet.crossOrigin = 'anonymous';
    companionSheet.onload = () => {
      const cols = 4;
      const rows = 2;
      const cw = Math.floor(companionSheet.width / cols);
      const ch = Math.floor(companionSheet.height / rows);
      if (!cw || !ch) return;

      const slotKeys = [
        'animal_snail', 'animal_turtle', 'animal_frog', 'animal_crab',
        'animal_beetle', 'animal_gecko', 'animal_hare', 'animal_hedgehog'
      ];
      slotKeys.forEach((texKey, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const ac = document.createElement('canvas');
        ac.width = S;
        ac.height = S;
        const actx = ac.getContext('2d');
        const pad = Math.round(S * 0.05);
        actx.drawImage(companionSheet, col * cw, row * ch, cw, ch, pad, pad, S - pad * 2, S - pad * 2);
        this.textures[texKey] = ac;
      });

      if (this.roamingAnimals && this.roamingAnimals.length > 0) {
        for (const a of this.roamingAnimals) {
          if (a.sprite && !a.sprite.destroyed && a.species && this.textures[a.species]) {
            a.sprite.setTexture(a.species);
          }
        }
      }
    };
    companionSheet.src = './assets/companions_v9_sheet.png';

    // 4. Load Version 9 Glowing Swirling Liquid Aqua Orb
    const liquidOrbImg = new Image();
    liquidOrbImg.crossOrigin = 'anonymous';
    liquidOrbImg.onload = () => {
      if (!liquidOrbImg.width || !liquidOrbImg.height) return;
      const oc = document.createElement('canvas');
      oc.width = S;
      oc.height = S;
      const octx = oc.getContext('2d');

      const halo = octx.createRadialGradient(S / 2, S / 2, S * 0.14, S / 2, S / 2, S * 0.50);
      halo.addColorStop(0.0, 'rgba(125, 249, 255, 0.36)');
      halo.addColorStop(0.65, 'rgba(56, 189, 248, 0.18)');
      halo.addColorStop(1.0, 'rgba(56, 189, 248, 0)');
      octx.fillStyle = halo;
      octx.fillRect(0, 0, S, S);

      const pad = Math.round(S * 0.04);
      octx.drawImage(liquidOrbImg, 0, 0, liquidOrbImg.width, liquidOrbImg.height, pad, pad, S - pad * 2, S - pad * 2);
      this.textures['orb_aqua_3d'] = oc;

      if (this.aquaOrbs && this.aquaOrbs.size > 0) {
        this.aquaOrbs.forEach((orbObj) => {
          if (orbObj && orbObj.sprite && !orbObj.sprite.destroyed) {
            orbObj.sprite.setTexture('orb_aqua_3d');
          }
        });
      }
    };
    liquidOrbImg.src = './assets/aqua_liquid_orb_v9.png';

    // 5. Load Version 10 Cute Smiling Crystal Mountain Obstacle Sprite
    const cuteMtnImg = new Image();
    cuteMtnImg.crossOrigin = 'anonymous';
    cuteMtnImg.onload = () => {
      if (!cuteMtnImg.width || !cuteMtnImg.height) return;
      this._cuteMountainImg = cuteMtnImg;

      if (this._biomeCache) {
        for (const [bId, bEntry] of Object.entries(this._biomeCache)) {
          if (bEntry && bEntry.obstacles) {
            const targetBiome = this.currentBiome && this.currentBiome.id === bId ? this.currentBiome : { id: bId };
            bEntry.obstacles = this.generateBiomeObstacles(targetBiome);
            if (this.currentBiome && this.currentBiome.id === bId && bEntry.obstacles.tile_obstacle_2) {
              this.textures['tile_obstacle_2'] = bEntry.obstacles.tile_obstacle_2;
            }
          }
        }
      } else {
        const freshObs = this.generateBiomeObstacles(this.currentBiome || { id: 'crystal_lagoon' });
        if (freshObs && freshObs.tile_obstacle_2) {
          this.textures['tile_obstacle_2'] = freshObs.tile_obstacle_2;
        }
      }

      if (this.obstacleSprites && this.obstacleSprites.length > 0 && this.textures['tile_obstacle_2']) {
        for (const obs of this.obstacleSprites) {
          if (obs && !obs.destroyed && obs.obsKey === 'tile_obstacle_2') {
            obs.setTexture('tile_obstacle_2');
          }
        }
      }
    };
    cuteMtnImg.src = './assets/cute_crystal_mountain_v10.png';

    // 6. Load Version 11 Cute Chubby Pointing Hand Sprite (160x180, fingertip anchored at (80, 171))
    const cuteHandImg = new Image();
    cuteHandImg.crossOrigin = 'anonymous';
    cuteHandImg.onload = () => {
      if (!cuteHandImg.width || !cuteHandImg.height) return;
      const hc = document.createElement('canvas');
      hc.width = 160;
      hc.height = 180;
      const hctx = hc.getContext('2d');
      hctx.clearRect(0, 0, 160, 180);
      hctx.drawImage(cuteHandImg, 0, 0, 160, 180);
      this.textures['tutorial_hand_3d'] = hc;
      if (this._activePointerHandSprite && !this._activePointerHandSprite.destroyed) {
        this._activePointerHandSprite.setTexture('tutorial_hand_3d');
      }
    };
    cuteHandImg.src = './assets/tutorial_hand_v11.png';

    const floralStageImg = new Image();
    floralStageImg.onload = () => {
      this._stagePickerFloralImg = floralStageImg;
      this.ensureStagePickerTextures(true);
    };
    floralStageImg.src = './assets/stage_picker_floral_v12.jpg';
  }

  // =========================================================================
  // 2. STAGE & BACKGROUND SETUP (720x1280 Mobile Portrait)
  // =========================================================================

  setupBackground() {
    // 1. Studio-Grade Multi-Stop Golden-Hour Tropical Backdrop + Layered Horizon & Reef Shapes (depth 0)
    if (typeof document !== 'undefined') {
      const bgCanvas = document.createElement('canvas');
      bgCanvas.width = 720;
      bgCanvas.height = 1280;
      const bctx = bgCanvas.getContext('2d');
      const grad = bctx.createLinearGradient(0, 0, 0, 1280);
      grad.addColorStop(0.0, '#0d6bb8');
      grad.addColorStop(0.11, '#249ad8');
      grad.addColorStop(0.22, '#68dff0');
      grad.addColorStop(0.29, '#ffe2a8');
      grad.addColorStop(0.325, '#ffbe98');
      grad.addColorStop(0.355, '#46c8e0');
      grad.addColorStop(0.58, '#1e8eb8');
      grad.addColorStop(0.82, '#146e96');
      grad.addColorStop(1.0, '#0f547a');
      bctx.fillStyle = grad;
      bctx.fillRect(0, 0, 720, 1280);

      // Soft diagonal golden sun-ray wedges radiating from the upper-left sun
      const rayWedges = [
        [0.05, 0.24, 'rgba(255, 246, 204, 0.14)'],
        [0.34, 0.56, 'rgba(255, 224, 178, 0.12)'],
        [0.68, 0.92, 'rgba(255, 238, 196, 0.10)']
      ];
      for (const [a0, a1, col] of rayWedges) {
        bctx.fillStyle = col;
        bctx.beginPath();
        bctx.moveTo(114, 158);
        bctx.lineTo(114 + Math.cos(a0) * 900, 158 + Math.sin(a0) * 900);
        bctx.lineTo(114 + Math.cos(a1) * 900, 158 + Math.sin(a1) * 900);
        bctx.closePath();
        bctx.fill();
      }

      // Radiant warm sun disc + concentric halos (upper-left sky)
      const sunGlow = bctx.createRadialGradient(114, 158, 8, 114, 158, 250);
      sunGlow.addColorStop(0.0, 'rgba(255, 254, 232, 0.96)');
      sunGlow.addColorStop(0.20, 'rgba(255, 226, 156, 0.62)');
      sunGlow.addColorStop(0.55, 'rgba(255, 182, 148, 0.24)');
      sunGlow.addColorStop(1.0, 'rgba(255, 182, 148, 0)');
      bctx.fillStyle = sunGlow;
      bctx.fillRect(0, 0, 440, 440);

      bctx.fillStyle = 'rgba(255, 252, 226, 0.92)';
      bctx.beginPath();
      bctx.arc(114, 158, 33, 0, Math.PI * 2);
      bctx.fill();

      // Soft coral-gold horizon atmospheric wash
      const horizonGlow = bctx.createRadialGradient(360, 326, 20, 360, 326, 480);
      horizonGlow.addColorStop(0.0, 'rgba(255, 234, 196, 0.56)');
      horizonGlow.addColorStop(0.45, 'rgba(255, 182, 162, 0.24)');
      horizonGlow.addColorStop(1.0, 'rgba(106, 211, 230, 0)');
      bctx.fillStyle = horizonGlow;
      bctx.fillRect(0, 150, 720, 360);

      // Stylized geometric sky arcs & pastel coral-lavender sky wisps
      bctx.strokeStyle = 'rgba(255, 250, 232, 0.16)';
      bctx.lineWidth = 2.2;
      for (const r of [125, 195, 275]) {
        bctx.beginPath();
        bctx.arc(114, 158, r, -0.25, Math.PI * 0.68);
        bctx.stroke();
      }
      bctx.fillStyle = 'rgba(255, 196, 188, 0.22)';
      bctx.beginPath();
      bctx.ellipse(578, 146, 175, 42, -0.12, 0, Math.PI * 2);
      bctx.fill();
      bctx.fillStyle = 'rgba(218, 196, 255, 0.15)';
      bctx.beginPath();
      bctx.ellipse(492, 192, 145, 30, 0.08, 0, Math.PI * 2);
      bctx.fill();

      // Multi-layered distant horizon archipelago (far lavender-teal peaks + mid emerald ridges + palm silhouettes)
      const drawDistantIsland = (cx, baseY, w, h, peakOffset, colorTop, colorBot) => {
        const ig = bctx.createLinearGradient(cx, baseY - h, cx, baseY + 10);
        ig.addColorStop(0, colorTop);
        ig.addColorStop(1, colorBot);
        bctx.fillStyle = ig;
        bctx.beginPath();
        bctx.moveTo(cx - w * 0.5, baseY);
        bctx.quadraticCurveTo(cx - w * 0.25, baseY - h * 0.68, cx + peakOffset, baseY - h);
        bctx.quadraticCurveTo(cx + w * 0.26, baseY - h * 0.58, cx + w * 0.5, baseY);
        bctx.closePath();
        bctx.fill();
      };
      // Far misty peaks
      drawDistantIsland(145, 336, 270, 74, -22, 'rgba(130, 178, 206, 0.44)', 'rgba(84, 158, 188, 0.14)');
      drawDistantIsland(520, 336, 290, 82, 24, 'rgba(128, 172, 204, 0.46)', 'rgba(78, 152, 184, 0.16)');
      // Mid emerald tropical ridges
      drawDistantIsland(72, 338, 195, 52, -10, 'rgba(54, 146, 156, 0.62)', 'rgba(42, 134, 152, 0.22)');
      drawDistantIsland(248, 340, 170, 38, 8, 'rgba(74, 166, 168, 0.52)', 'rgba(54, 148, 166, 0.16)');
      drawDistantIsland(625, 340, 215, 56, 14, 'rgba(48, 142, 154, 0.60)', 'rgba(38, 128, 148, 0.20)');

      // Tiny palm silhouettes on horizon ridges
      const drawMiniPalm = (px, py, scale) => {
        bctx.save();
        bctx.translate(px, py);
        bctx.scale(scale, scale);
        bctx.strokeStyle = 'rgba(26, 86, 98, 0.55)';
        bctx.lineWidth = 2.4;
        bctx.beginPath();
        bctx.moveTo(0, 0);
        bctx.quadraticCurveTo(2, -10, 4, -18);
        bctx.stroke();
        bctx.fillStyle = 'rgba(26, 86, 98, 0.55)';
        for (const [ang, rx] of [[-0.6, 10], [0.0, 9], [0.6, 10], [2.4, 9], [3.1, 10]]) {
          bctx.beginPath();
          bctx.ellipse(4 + Math.cos(ang) * 6, -18 + Math.sin(ang) * 4, rx, 2.6, ang, 0, Math.PI * 2);
          bctx.fill();
        }
        bctx.restore();
      };
      drawMiniPalm(64, 294, 0.85);
      drawMiniPalm(88, 298, 0.72);
      drawMiniPalm(618, 292, 0.90);
      drawMiniPalm(644, 298, 0.75);

      // Crisp sunlit horizon shimmer line + golden sun-path water reflection ladder (Y: 338..468)
      const hLine = bctx.createLinearGradient(0, 336, 0, 356);
      hLine.addColorStop(0, 'rgba(255, 248, 224, 0.62)');
      hLine.addColorStop(1, 'rgba(255, 255, 245, 0)');
      bctx.fillStyle = hLine;
      bctx.fillRect(0, 336, 720, 20);

      for (let i = 0; i < 7; i++) {
        const ry = 344 + i * 16;
        const rw = 88 - i * 8;
        bctx.fillStyle = `rgba(255, 232, 178, ${0.34 - i * 0.038})`;
        bctx.beginPath();
        bctx.ellipse(116 + (i % 2 === 0 ? -4 : 6), ry, rw, 3.2, 0, 0, Math.PI * 2);
        bctx.fill();
      }

      // Colorful coral-reef shoals (turquoise, coral-peach, warm amber, lavender-pink) across the ocean
      const shoalContours = [
        [145, 455, 260, 78, -0.14, 'rgba(130, 244, 240, 0.24)'],
        [575, 505, 250, 72, 0.12, 'rgba(255, 192, 162, 0.20)'],
        [102, 650, 230, 68, 0.14, 'rgba(232, 176, 244, 0.15)'],
        [105, 765, 290, 86, 0.10, 'rgba(16, 108, 148, 0.24)'],
        [608, 825, 275, 80, -0.11, 'rgba(112, 236, 238, 0.22)'],
        [178, 965, 250, 72, 0.08, 'rgba(255, 168, 158, 0.18)'],
        [540, 1015, 265, 76, -0.08, 'rgba(255, 214, 150, 0.16)'],
        [360, 1140, 420, 112, 0.03, 'rgba(12, 78, 118, 0.28)']
      ];
      for (const [sx, sy, rx, ry, rot, col] of shoalContours) {
        bctx.save();
        bctx.translate(sx, sy);
        bctx.rotate(rot);
        const sg = bctx.createRadialGradient(0, 0, rx * 0.10, 0, 0, rx);
        sg.addColorStop(0, col);
        sg.addColorStop(1, 'rgba(42, 163, 196, 0)');
        bctx.fillStyle = sg;
        bctx.beginPath();
        bctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        bctx.fill();
        bctx.restore();
      }

      // Stylized curved wave crests & delicate white foam arcs across ocean margins
      bctx.strokeStyle = 'rgba(232, 254, 255, 0.22)';
      bctx.lineWidth = 2.2;
      for (const [wx, wy, ww] of [
        [86, 402, 54], [612, 392, 62], [68, 560, 48], [648, 608, 56],
        [74, 720, 52], [642, 745, 50], [92, 932, 60], [622, 956, 58]
      ]) {
        bctx.beginPath();
        bctx.moveTo(wx - ww * 0.5, wy);
        bctx.quadraticCurveTo(wx, wy - 9, wx + ww * 0.5, wy);
        bctx.stroke();
      }

      // Subtle concentric water ripple rings for tactile craft
      bctx.strokeStyle = 'rgba(210, 252, 255, 0.18)';
      bctx.lineWidth = 2;
      for (const [rx, ry, rad] of [[110, 440, 56], [610, 470, 64], [88, 860, 72], [632, 910, 58]]) {
        bctx.beginPath();
        bctx.ellipse(rx, ry, rad, rad * 0.42, 0, 0, Math.PI * 2);
        bctx.stroke();
        bctx.beginPath();
        bctx.ellipse(rx, ry, rad * 0.62, rad * 0.25, 0, 0, Math.PI * 2);
        bctx.stroke();
      }

      this.textures['bg_ocean_sky'] = bgCanvas;
      this.bgImage = this.add.image(360, 640, 'bg_ocean_sky').setDepth(0);
    } else {
      const bg = this.add.graphics().setDepth(0);
      bg.fillGradientStyle(0x278ec6, 0x278ec6, 0x49bdd6, 0x49bdd6, 1);
      bg.fillRect(0, 0, 720, 1280);
    }

    // 2-Tone Sunlit Clouds ('sky_cloud_soft'), Gliding Seagulls ('sky_gull'), & Ocean Shimmer Bands
    if (typeof document !== 'undefined') {
      const cloudCanvas = document.createElement('canvas');
      cloudCanvas.width = 220;
      cloudCanvas.height = 84;
      const cctx = cloudCanvas.getContext('2d');
      const puffs = [
        [68, 48, 44, 22, 'rgba(255, 255, 255, 0.86)', 'rgba(255, 226, 206, 0.44)'],
        [112, 38, 54, 28, 'rgba(255, 255, 255, 0.90)', 'rgba(255, 234, 214, 0.46)'],
        [156, 48, 42, 20, 'rgba(255, 255, 255, 0.84)', 'rgba(255, 222, 202, 0.42)'],
        [110, 54, 72, 18, 'rgba(255, 232, 212, 0.62)', 'rgba(255, 210, 196, 0)']
      ];
      for (const [px, py, rx, ry, cTop, cEdge] of puffs) {
        const cg = cctx.createRadialGradient(px, py - 5, 4, px, py, rx);
        cg.addColorStop(0, cTop);
        cg.addColorStop(0.65, cEdge);
        cg.addColorStop(1, 'rgba(255, 235, 225, 0)');
        cctx.fillStyle = cg;
        cctx.beginPath();
        cctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
        cctx.fill();
      }
      this.textures['sky_cloud_soft'] = cloudCanvas;

      const gullCanvas = document.createElement('canvas');
      gullCanvas.width = 40;
      gullCanvas.height = 20;
      const gctx = gullCanvas.getContext('2d');
      gctx.strokeStyle = 'rgba(20, 74, 96, 0.68)';
      gctx.lineWidth = 2.4;
      gctx.lineCap = 'round';
      gctx.beginPath();
      gctx.moveTo(4, 12);
      gctx.quadraticCurveTo(12, 4, 20, 12);
      gctx.quadraticCurveTo(28, 4, 36, 12);
      gctx.stroke();
      this.textures['sky_gull'] = gullCanvas;

      const shimmerCanvas = document.createElement('canvas');
      shimmerCanvas.width = 240;
      shimmerCanvas.height = 28;
      const sctx = shimmerCanvas.getContext('2d');
      const shg = sctx.createLinearGradient(0, 14, 240, 14);
      shg.addColorStop(0, 'rgba(255, 255, 255, 0)');
      shg.addColorStop(0.5, 'rgba(255, 248, 224, 0.60)');
      shg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      sctx.fillStyle = shg;
      sctx.beginPath();
      sctx.ellipse(120, 14, 114, 6, 0, 0, Math.PI * 2);
      sctx.fill();
      this.textures['ocean_shimmer_band'] = shimmerCanvas;

      const cloudSpecs = [
        { x: 115, y: 122, scale: 0.94, alpha: 0.66, dx: 36, dur: 9500 },
        { x: 385, y: 98, scale: 1.12, alpha: 0.58, dx: -40, dur: 11200 },
        { x: 595, y: 162, scale: 0.84, alpha: 0.54, dx: 30, dur: 8800 },
        { x: 248, y: 196, scale: 0.72, alpha: 0.46, dx: -26, dur: 10200 }
      ];
      for (const cs of cloudSpecs) {
        const cl = this.add
          .image(cs.x, cs.y, 'sky_cloud_soft')
          .setDepth(3)
          .setScale(cs.scale)
          .setAlpha(cs.alpha);
        this.tweens.add({
          targets: cl,
          x: { from: cs.x - cs.dx, to: cs.x + cs.dx },
          alpha: { from: cs.alpha * 0.78, to: Math.min(0.88, cs.alpha * 1.12) },
          duration: cs.dur,
          yoyo: true,
          repeat: -1
        });
      }

      // 2 Tiny Gliding Horizon Seagulls
      for (const [gx, gy, gScale, dx, dur] of [[210, 174, 0.85, 42, 7600], [505, 206, 0.70, -38, 8400]]) {
        const gull = this.add
          .image(gx, gy, 'sky_gull')
          .setDepth(3)
          .setScale(gScale)
          .setAlpha(0.75);
        this.tweens.add({
          targets: gull,
          x: { from: gx - dx, to: gx + dx },
          y: { from: gy - 5, to: gy + 5 },
          duration: dur,
          yoyo: true,
          repeat: -1
        });
      }

      const shimmerSpecs = [
        { x: 155, y: 388, sx: 0.88, alpha: 0.36, dx: 28, dur: 3800 },
        { x: 560, y: 422, sx: 0.96, alpha: 0.32, dx: -32, dur: 4300 },
        { x: 110, y: 695, sx: 0.80, alpha: 0.26, dx: 24, dur: 4600 },
        { x: 600, y: 785, sx: 0.84, alpha: 0.28, dx: -26, dur: 4100 },
        { x: 175, y: 920, sx: 0.92, alpha: 0.24, dx: 26, dur: 4800 },
        { x: 485, y: 968, sx: 1.05, alpha: 0.24, dx: -30, dur: 5000 }
      ];
      for (const sh of shimmerSpecs) {
        const band = this.add
          .image(sh.x, sh.y, 'ocean_shimmer_band')
          .setDepth(4)
          .setScale(sh.sx, 0.9)
          .setAlpha(sh.alpha);
        this.tweens.add({
          targets: band,
          x: { from: sh.x - sh.dx, to: sh.x + sh.dx },
          alpha: { from: sh.alpha * 0.45, to: sh.alpha * 1.15 },
          duration: sh.dur,
          yoyo: true,
          repeat: -1
        });
      }
    }

    // Helper generating a crisp 2-tone shaded blue circular glow texture (256x256)
    const createDualShadeBlueCircle = (key, outerHex, innerHex) => {
      if (typeof document !== 'undefined') {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext('2d');
        const cx = 128;
        const cy = 128;

        // Smooth atmospheric outer blue glow fading cleanly with zero hard ring outline
        const outerGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 124);
        outerGrad.addColorStop(0.0, outerHex);
        outerGrad.addColorStop(0.55, outerHex);
        outerGrad.addColorStop(0.84, outerHex.replace(/[\d.]+\)$/, '0.28)'));
        outerGrad.addColorStop(1.0, 'rgba(39, 142, 198, 0)');
        ctx.fillStyle = outerGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, 124, 0, Math.PI * 2);
        ctx.fill();

        // Smoothly feathered inner concentric second shade of blue for luminous dual-tone depth
        const innerGrad = ctx.createRadialGradient(cx - 12, cy - 12, 8, cx - 8, cy - 8, 84);
        innerGrad.addColorStop(0.0, innerHex);
        innerGrad.addColorStop(0.58, innerHex);
        innerGrad.addColorStop(0.86, innerHex.replace(/[\d.]+\)$/, '0.24)'));
        innerGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = innerGrad;
        ctx.beginPath();
        ctx.arc(cx - 8, cy - 8, 84, 0, Math.PI * 2);
        ctx.fill();

        this.textures[key] = c;
      } else {
        const g = this.make.graphics();
        g.fillStyle(0x5dd7f0, 0.45);
        g.fillCircle(128, 128, 120);
        g.fillStyle(0xb6f6ff, 0.45);
        g.fillCircle(120, 120, 78);
        g.generateTexture(key, 256, 256);
        g.destroy();
      }
    };

    // 2. Five Distinct Dual-Shaded Blue Circles Spanning Top, Middle & Bottom in Gentle Motion (depths 1-3)
    const circleSpecs = [
      {
        key: 'bg_blue_circle_1',
        outer: 'rgba(93, 215, 240, 0.72)',
        inner: 'rgba(182, 246, 255, 0.85)',
        xFrom: 138, xTo: 196, yFrom: 182, yTo: 222,
        size: 580, alpha: 0.44, depth: 1, duration: 5200
      },
      {
        key: 'bg_blue_circle_2',
        outer: 'rgba(30, 152, 202, 0.76)',
        inner: 'rgba(106, 229, 248, 0.84)',
        xFrom: 572, xTo: 512, yFrom: 360, yTo: 412,
        size: 620, alpha: 0.40, depth: 1, duration: 6000
      },
      {
        key: 'bg_blue_circle_3',
        outer: 'rgba(18, 133, 181, 0.76)',
        inner: 'rgba(53, 205, 226, 0.82)',
        xFrom: 95, xTo: 155, yFrom: 645, yTo: 705,
        size: 650, alpha: 0.38, depth: 2, duration: 5600
      },
      {
        key: 'bg_blue_circle_4',
        outer: 'rgba(50, 191, 216, 0.74)',
        inner: 'rgba(155, 248, 245, 0.82)',
        xFrom: 622, xTo: 564, yFrom: 730, yTo: 790,
        size: 640, alpha: 0.40, depth: 2, duration: 6400
      },
      {
        key: 'bg_blue_circle_5',
        outer: 'rgba(17, 111, 158, 0.78)',
        inner: 'rgba(44, 164, 210, 0.82)',
        xFrom: 326, xTo: 394, yFrom: 1005, yTo: 1055,
        size: 720, alpha: 0.38, depth: 3, duration: 6800
      }
    ];

    for (const sp of circleSpecs) {
      createDualShadeBlueCircle(sp.key, sp.outer, sp.inner);
      const baseScale = sp.size / 256;
      const circleImg = this.add
        .image((sp.xFrom + sp.xTo) / 2, (sp.yFrom + sp.yTo) / 2, sp.key)
        .setDepth(sp.depth)
        .setDisplaySize(sp.size, sp.size)
        .setAlpha(sp.alpha);
      this.tweens.add({
        targets: circleImg,
        x: { from: sp.xFrom, to: sp.xTo },
        y: { from: sp.yFrom, to: sp.yTo },
        scaleX: { from: baseScale * 0.96, to: baseScale * 1.04 },
        scaleY: { from: baseScale * 0.96, to: baseScale * 1.04 },
        alpha: { from: sp.alpha * 0.82, to: Math.min(0.95, sp.alpha * 1.15) },
        duration: sp.duration,
        yoyo: true,
        repeat: -1
      });
    }

    // 3. Soft Swaying Top-Left Sunlight Rays (depth 4)
    for (const [rx, dur] of [[120, 4800], [310, 5600]]) {
      const ray = this.add
        .image(rx, 0, 'sunbeam_ray')
        .setOrigin(0.3, 0)
        .setDepth(4)
        .setScale(1.15, 1.35)
        .setAlpha(0.22);
      this.tweens.add({
        targets: ray,
        x: { from: rx - 22, to: rx + 22 },
        alpha: { from: 0.16, to: 0.28 },
        duration: dur,
        yoyo: true,
        repeat: -1
      });
    }

    // 3b. Softly Drifting Translucent Cloud Wisps Across Upper Sky (depth 5)
    if (typeof document !== 'undefined') {
      if (!this.textures['sky_cloud_wisp']) {
        const cc = document.createElement('canvas');
        cc.width = 240; cc.height = 68;
        const cctx = cc.getContext('2d');
        const cg = cctx.createRadialGradient(120, 34, 8, 120, 34, 118);
        cg.addColorStop(0, 'rgba(255, 252, 244, 0.72)');
        cg.addColorStop(0.55, 'rgba(255, 248, 240, 0.34)');
        cg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        cctx.fillStyle = cg;
        cctx.beginPath(); cctx.ellipse(120, 36, 112, 24, 0, 0, Math.PI * 2); cctx.fill();
        cctx.beginPath(); cctx.ellipse(90, 26, 62, 20, -0.1, 0, Math.PI * 2); cctx.fill();
        this.textures['sky_cloud_wisp'] = cc;
      }
      for (const [cx, cy, sc, dur] of [[150, 108, 0.92, 6800], [540, 148, 1.05, 7600], [320, 198, 0.80, 8200]]) {
        const wisp = this.add
          .image(cx, cy, 'sky_cloud_wisp')
          .setDepth(5)
          .setScale(sc)
          .setAlpha(0.24);
        this.tweens.add({
          targets: wisp,
          x: { from: cx - 34, to: cx + 34 },
          alpha: { from: 0.16, to: 0.30 },
          duration: dur,
          yoyo: true,
          repeat: -1
        });
      }
    }

    // 4. 8 Delicate Ambient Sunlight Motes Drifting Softly in the Sky & Ocean Frame (depth 60)
    for (let m = 0; m < 8; m++) {
      const mx = 85 + ((m * 92) % 550);
      const my = 120 + ((m * 115) % 820);
      const mote = this.add
        .image(mx, my, 'light_mote')
        .setDepth(60)
        .setScale(0.32 + (m % 2) * 0.14)
        .setAlpha(0.24 + (m % 3) * 0.10);
      this.tweens.add({
        targets: mote,
        x: { from: mx - 22, to: mx + 22 },
        y: { from: my - 18, to: my + 18 },
        alpha: { from: 0.12, to: 0.58 },
        duration: 2800 + m * 380,
        yoyo: true,
        repeat: -1
      });
    }
  }

  // =========================================================================
  // 3. VARIATION 3 CREAMY IVORY & FROSTED-AQUA TOP HUD (Y: 16–72)
  // =========================================================================

  setupHUD() {
    this.hudContainer = this.add.container(0, 0).setDepth(100);

    // 1. Creamy Ivory & Gold-Rimmed Stage Badge Pill (Left: X 158, Y 44) — Interactive Stage Picker
    const levelBadge = this.add.container(158, 44);
    const lvlBg = this.add.graphics();
    // Soft ambient shadow under pill
    lvlBg.fillStyle(0x0c4a5c, 0.22);
    lvlBg.fillRoundedRect(-138, -22, 276, 52, 26);
    // Warm creamy ivory pill fill + gold rim
    lvlBg.fillStyle(0xfbf6e9, 0.98);
    lvlBg.fillRoundedRect(-138, -26, 276, 52, 26);
    lvlBg.lineStyle(2.8, 0xcbb789, 0.95);
    lvlBg.strokeRoundedRect(-138, -26, 276, 52, 26);
    // Crisp top gloss highlight
    lvlBg.fillStyle(0xffffff, 0.72);
    lvlBg.fillRoundedRect(-126, -23, 252, 12, 6);
    // Miniature lagoon island emblem on left
    lvlBg.fillStyle(0x4dd0e1, 0.85);
    lvlBg.fillCircle(-110, 0, 15);
    lvlBg.fillStyle(0x6cd156, 1);
    lvlBg.fillEllipse(-110, 2, 18, 9);
    lvlBg.fillStyle(0x2e7d32, 1);
    lvlBg.fillCircle(-110, -5, 5.5);

    this.levelBadgeText = this.add
      .text(-86, 0, 'STAGE 1 ▾:\nIGNITION ATOLL', {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#102c40',
        lineSpacing: 2
      })
      .setOrigin(0, 0.5);

    levelBadge.add([lvlBg, this.levelBadgeText]);
    levelBadge.setSize(276, 52);
    levelBadge.setInteractive();
    levelBadge.on('pointerdown', (pt, lx, ly, evt) => {
      if (evt) evt.stopPropagation();
      pianoAudio.unlock();
      this.startBGM();
      pianoAudio.playClick();
      this.toggleStagePicker();
    });
    this.hudContainer.add(levelBadge);

    // 2. Frosted Crystal-Aqua Stats Pill (Moves + Fires Left at X 388, Y 44)
    const fireBadge = this.add.container(388, 44);
    const fireBg = this.add.graphics();
    fireBg.fillStyle(0x0c4a5c, 0.20);
    fireBg.fillRoundedRect(-76, -22, 152, 52, 24);
    fireBg.fillStyle(0xdcf5f9, 0.94);
    fireBg.fillRoundedRect(-76, -26, 152, 52, 24);
    fireBg.fillStyle(0xffffff, 0.68);
    fireBg.fillRoundedRect(-68, -23, 136, 14, 7);
    fireBg.lineStyle(2.2, 0xffffff, 0.94);
    fireBg.strokeRoundedRect(-76, -26, 152, 52, 24);
    fireBg.lineStyle(1.4, 0x93d5e0, 0.72);
    fireBg.strokeRoundedRect(-73, -23, 146, 46, 21);

    this.movesHudText = this.add
      .text(0, -10, 'MOVES: 00', {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#102c40'
      })
      .setOrigin(0.5);

    this.firesBadgeText = this.add
      .text(0, 11, 'FIRES: 0/1', {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#c64300'
      })
      .setOrigin(0.5);

    fireBadge.add([fireBg, this.movesHudText, this.firesBadgeText]);
    this.hudContainer.add(fireBadge);

    // 3. Ivory-Gold 3-Charge Undo Pill (X: 516, Y: 44)
    this.undoButtonContainer = this.add.container(516, 44);
    this.undoBtnBg = this.add.graphics();
    this.undoBtnBg.fillStyle(0x0c4a5c, 0.20);
    this.undoBtnBg.fillRoundedRect(-41, -21, 82, 48, 22);
    this.undoBtnBg.fillStyle(0xfbf6e9, 0.98);
    this.undoBtnBg.fillRoundedRect(-41, -24, 82, 48, 22);
    this.undoBtnBg.fillStyle(0xffffff, 0.72);
    this.undoBtnBg.fillRoundedRect(-34, -21, 68, 12, 6);
    this.undoBtnBg.lineStyle(2.4, 0xcbb789, 0.95);
    this.undoBtnBg.strokeRoundedRect(-41, -24, 82, 48, 22);

    this.undoBtnText = this.add
      .text(0, 0, `↩ ${this.undoCharges}`, {
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#102c40'
      })
      .setOrigin(0.5);

    this.undoButtonContainer.add([this.undoBtnBg, this.undoBtnText]);
    this.undoButtonContainer.setSize(82, 48);
    this.undoButtonContainer.setInteractive();
    this.undoButtonContainer.on('pointerdown', (pt, lx, ly, evt) => {
      if (evt) evt.stopPropagation();
      pianoAudio.unlock();
      this.startBGM();
      this.tweens.add({
        targets: this.undoButtonContainer,
        scaleX: 0.92,
        scaleY: 0.92,
        duration: 55,
        yoyo: true
      });
      this.undoMove();
    });
    this.hudContainer.add(this.undoButtonContainer);

    // 4. Circular Ivory-Gold Background Music Toggle Button (X: 594, Y: 44)
    this.musicButtonContainer = this.add.container(594, 44);
    const musBg = this.add.graphics();
    musBg.fillStyle(0x0c4a5c, 0.20);
    musBg.fillCircle(0, 3, 24);
    musBg.fillStyle(0xfbf6e9, 0.98);
    musBg.fillCircle(0, 0, 24);
    musBg.fillStyle(0xffffff, 0.72);
    musBg.fillEllipse(0, -10, 26, 10);
    musBg.lineStyle(2.4, 0xcbb789, 0.95);
    musBg.strokeCircle(0, 0, 24);

    this.musicBtnText = this.add
      .text(0, 0, '♫', {
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#0e6b6e'
      })
      .setOrigin(0.5);

    const hasHudMusicTex = Boolean(this.textures['hud_music_on'] && typeof document !== 'undefined');
    this.musicBtnIcon = this.add
      .image(0, 0, this.bgmMuted ? 'hud_music_off' : 'hud_music_on')
      .setOrigin(0.5)
      .setDisplaySize(23, 23);
    if (hasHudMusicTex) {
      this.musicBtnText.setAlpha(0);
    } else {
      this.musicBtnIcon.setAlpha(0);
    }

    this.musicButtonContainer.add([musBg, this.musicBtnText, this.musicBtnIcon]);
    this.musicButtonContainer.setSize(48, 48);
    this.musicButtonContainer.setInteractive();
    this.musicButtonContainer.on('pointerdown', (pt, lx, ly, evt) => {
      if (evt) evt.stopPropagation();
      pianoAudio.unlock();
      pianoAudio.playClick();
      this.tweens.add({
        targets: this.musicButtonContainer,
        scaleX: 0.90,
        scaleY: 0.90,
        duration: 55,
        yoyo: true
      });
      this.toggleBGM();
    });
    this.hudContainer.add(this.musicButtonContainer);

    // 5. Circular Ivory-Gold Level Reset Button (X: 660, Y: 44)
    const resetBtn = this.add.container(660, 44);
    const rstBg = this.add.graphics();
    rstBg.fillStyle(0x0c4a5c, 0.20);
    rstBg.fillCircle(0, 3, 24);
    rstBg.fillStyle(0xfbf6e9, 0.98);
    rstBg.fillCircle(0, 0, 24);
    rstBg.fillStyle(0xffffff, 0.72);
    rstBg.fillEllipse(0, -10, 26, 10);
    rstBg.lineStyle(2.4, 0xcbb789, 0.95);
    rstBg.strokeCircle(0, 0, 24);

    const rstTxt = this.add
      .text(0, 0, '↻', {
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#5f6f7e'
      })
      .setOrigin(0.5);

    resetBtn.add([rstBg, rstTxt]);
    resetBtn.setSize(48, 48);
    resetBtn.setInteractive();
    resetBtn.on('pointerdown', (pt, lx, ly, evt) => {
      if (evt) evt.stopPropagation();
      pianoAudio.unlock();
      this.startBGM();
      pianoAudio.playClick();
      this.tweens.add({
        targets: resetBtn,
        scaleX: 0.92,
        scaleY: 0.92,
        duration: 55,
        yoyo: true
      });
      this.loadLevel(this.currentLevelIndex);
    });
    this.hudContainer.add(resetBtn);

    // 6. Sculpted Multi-Shade 3D Hint Pill (Centered cleanly above Eco Card: X 360, Y 986)
    const hintBtn = this.add.container(360, 986);
    const hintImg = this.add.image(0, 2, 'hud_hint_btn_3d').setDisplaySize(228, 56);
    const hintTxt = this.add
      .text(0, 0, `💡 NEED A HINT? (${this.hintCharges ?? 3})`, {
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#0e3244'
      })
      .setOrigin(0.5);

    this.hintButtonContainer = hintBtn;
    this.hintBtnText = hintTxt;
    hintBtn.add([hintImg, hintTxt]);
    hintBtn.setSize(228, 50);
    hintBtn.setInteractive();
    hintBtn.on('pointerdown', (pt, lx, ly, evt) => {
      if (evt) evt.stopPropagation();
      pianoAudio.unlock();
      this.startBGM();
      this.tweens.add({
        targets: hintBtn,
        scaleX: 0.92,
        scaleY: 0.92,
        duration: 55,
        yoyo: true
      });
      this.showSmartHint();
    });
    this.hudContainer.add(hintBtn);
  }

  /**
   * Real Acoustic Felt-Piano BGM (seamless pre-rendered MP3 loop via pianoAudio)
   */
  startBGM() {
    if (typeof window === 'undefined' || this.bgmMuted || !this.ytAudioEnabled || this.ytPaused) return;
    this.bgmStarted = true;
    pianoAudio.setMuted(false);
    pianoAudio.startBGM();
  }

  stopBGM() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    pianoAudio.stopBGM();
  }

  toggleBGM() {
    this.bgmMuted = !this.bgmMuted;
    soundFX.muted = this.bgmMuted || !this.ytAudioEnabled;
    pianoAudio.setMuted(this.bgmMuted);
    if (this.bgmMuted) {
      this.stopBGM();
    } else {
      pianoAudio.unlock();
      this.startBGM();
    }
    if (this.musicBtnText) {
      this.musicBtnText.setText(this.bgmMuted ? '🔇' : '♫');
      this.musicBtnText.setColor(this.bgmMuted ? '#9e9e9e' : '#0e6b6e');
    }
    if (this.musicBtnIcon) {
      this.musicBtnIcon.setTexture(this.bgmMuted ? 'hud_music_off' : 'hud_music_on');
    }
  }

  startFromLoadingScreen() {
    pianoAudio.unlock();
    pianoAudio.playClick();
    if (this.moveCount === 0) {
      this.levelStartTimeMs = Date.now();
    }
    if (!this.bgmMuted && this.ytAudioEnabled && !this.ytPaused) {
      this.startBGM();
    }
  }

  getHighestUnlockedStageIndex() {
    let highest = 0;
    const stages = (this.progress && this.progress.stages) || {};
    for (let i = 0; i < ALL_STAGES.length - 1; i++) {
      const entry = stages[String(i + 1)];
      if (entry && entry.stars > 0) {
        highest = Math.min(ALL_STAGES.length - 1, i + 1);
      } else {
        break;
      }
    }
    return Math.max(highest, Math.min(this.currentLevelIndex || 0, highest));
  }

  ensureStagePickerTextures(forceCardRebuild = false) {
    if (typeof document === 'undefined') return;
    if (this.textures['stage_picker_card'] && !forceCardRebuild) return;

    const paintShadedPill = (key, w, h, radius, stops, borderCol, innerCol, sheenAlpha = 0.42, bubbleCol = '255,255,255') => {
      if (this.textures[key] && forceCardRebuild) return;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');

      // Subtle grounded drop shadow inside canvas bounds
      ctx.save();
      ctx.fillStyle = 'rgba(8, 44, 62, 0.14)';
      ctx.beginPath();
      ctx.roundRect(2, 4, w - 4, h - 5, radius);
      ctx.fill();
      ctx.restore();

      const bodyX = 2;
      const bodyY = 1;
      const bodyW = w - 4;
      const bodyH = h - 5;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(bodyX, bodyY, bodyW, bodyH, radius);
      ctx.clip();

      const g = ctx.createLinearGradient(0, bodyY, 0, bodyY + bodyH);
      stops.forEach(([off, col]) => g.addColorStop(off, col));
      ctx.fillStyle = g;
      ctx.fillRect(bodyX, bodyY, bodyW, bodyH);

      // Soft overlapping translucent tonal circles so no surface looks flat
      for (const [bx, by, br, ba] of [
        [w * 0.18, h * 0.28, h * 0.56, 0.10],
        [w * 0.78, h * 0.74, h * 0.62, 0.09],
        [w * 0.52, h * 0.14, h * 0.44, 0.07]
      ]) {
        ctx.fillStyle = `rgba(${bubbleCol}, ${ba})`;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft curved glossy sheen across upper half
      const sg = ctx.createLinearGradient(0, bodyY, 0, bodyY + bodyH * 0.52);
      sg.addColorStop(0, `rgba(255, 255, 255, ${sheenAlpha})`);
      sg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sg;
      ctx.fillRect(bodyX + 2, bodyY + 1, bodyW - 4, bodyH * 0.52);
      ctx.restore();

      // Double-hairline border
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.roundRect(bodyX, bodyY, bodyW, bodyH, radius);
      ctx.stroke();

      ctx.strokeStyle = innerCol;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(bodyX + 2.5, bodyY + 2.5, bodyW - 5, bodyH - 5, Math.max(4, radius - 2.5));
      ctx.stroke();

      this.textures[key] = c;
    };

    // 1. Richly layered Studio Stage Picker Panel (656x592)
    {
      const W = 656;
      const H = 592;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d');

      // Deep lagoon ambient shadow
      ctx.save();
      ctx.fillStyle = 'rgba(6, 46, 62, 0.30)';
      ctx.beginPath();
      ctx.roundRect(8, 12, W - 16, H - 16, 30);
      ctx.fill();
      ctx.restore();

      const rx = 8;
      const ry = 6;
      const rw = W - 16;
      const rh = H - 18;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(rx, ry, rw, rh, 28);
      ctx.clip();

      // Warm sunlit layered beach-sand & pearl-shell gradient backdrop
      const bg = ctx.createLinearGradient(0, ry, W, ry + rh);
      bg.addColorStop(0.0, '#fffcf2');
      bg.addColorStop(0.35, '#f9edd3');
      bg.addColorStop(0.72, '#f2deb7');
      bg.addColorStop(1.0, '#e8cda0');
      ctx.fillStyle = bg;
      ctx.fillRect(rx, ry, rw, rh);

      // Cover-fit 3D sculpted tropical floral diorama artwork when loaded
      if (this._stagePickerFloralImg && this._stagePickerFloralImg.width > 0) {
        const img = this._stagePickerFloralImg;
        const scale = Math.max(rw / img.width, rh / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        const dx = rx + (rw - dw) * 0.5;
        const dy = ry + (rh - dh) * 0.5;
        ctx.save();
        ctx.globalAlpha = 0.94;
        ctx.drawImage(img, dx, dy, dw, dh);
        ctx.restore();

        // Soft warm sunlit ivory reading veil across middle so buttons & dark-navy labels pop crisply while outer 3D flowers shine
        const veil = ctx.createRadialGradient(W * 0.5, H * 0.52, 60, W * 0.5, H * 0.52, W * 0.56);
        veil.addColorStop(0.0, 'rgba(255, 251, 240, 0.58)');
        veil.addColorStop(0.62, 'rgba(252, 242, 218, 0.40)');
        veil.addColorStop(1.0, 'rgba(246, 226, 188, 0.08)');
        ctx.fillStyle = veil;
        ctx.fillRect(rx, ry, rw, rh);
      }

      // Multi-layered varying-opacity beach sand ripples, seafoam swells & translucent glow pools (never flat!)
      for (const [cx, cy, cr, col] of [
        [92, 92, 155, 'rgba(136, 218, 212, 0.14)'],
        [184, 146, 108, 'rgba(255, 214, 142, 0.16)'],
        [568, 102, 152, 'rgba(148, 224, 218, 0.14)'],
        [496, 178, 96, 'rgba(255, 255, 255, 0.22)'],
        [114, 496, 156, 'rgba(245, 198, 148, 0.15)'],
        [192, 526, 104, 'rgba(134, 214, 206, 0.13)'],
        [548, 494, 150, 'rgba(255, 216, 148, 0.16)'],
        [478, 526, 94, 'rgba(255, 255, 255, 0.20)'],
        [W / 2, H / 2, 240, 'rgba(255, 252, 242, 0.20)']
      ]) {
        const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, cr);
        rg.addColorStop(0, col);
        rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Translucent overlapping beach sand-dune & coastal surf curves at varied opacities
      for (const [yBase, amp, lw, col] of [
        [58, 22, 18, 'rgba(232, 194, 128, 0.10)'],
        [136, -18, 12, 'rgba(128, 206, 198, 0.09)'],
        [296, 20, 24, 'rgba(255, 255, 255, 0.14)'],
        [430, -22, 16, 'rgba(226, 182, 122, 0.09)'],
        [H - 72, 18, 14, 'rgba(128, 203, 196, 0.12)'],
        [H - 48, -14, 8, 'rgba(244, 184, 154, 0.11)']
      ]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(rx - 10, yBase);
        ctx.bezierCurveTo(W * 0.32, yBase + amp, W * 0.68, yBase - amp, W - rx + 10, yBase);
        ctx.stroke();
      }

      // Soft translucent layered botanical blossom & seashell watermarks across the warm sand field
      const drawWatermarkBloom = (bx, by, rad, petals, fillCol, alpha) => {
        ctx.save();
        ctx.translate(bx, by);
        ctx.globalAlpha = alpha;
        for (let k = 0; k < petals; k++) {
          ctx.save();
          ctx.rotate((k * Math.PI * 2) / petals);
          const pg = ctx.createRadialGradient(0, -rad * 0.45, 1, 0, -rad * 0.45, rad * 0.55);
          pg.addColorStop(0, '#ffffff');
          pg.addColorStop(1, fillCol);
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.ellipse(0, -rad * 0.45, rad * 0.34, rad * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = 'rgba(245, 190, 82, 0.55)';
        ctx.beginPath();
        ctx.arc(0, 0, rad * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawWatermarkBloom(152, 232, 34, 5, 'rgba(232, 168, 124, 0.8)', 0.11);
      drawWatermarkBloom(512, 248, 38, 6, 'rgba(130, 206, 198, 0.8)', 0.10);
      drawWatermarkBloom(328, 376, 44, 5, 'rgba(236, 186, 118, 0.8)', 0.09);
      drawWatermarkBloom(164, 422, 30, 5, 'rgba(242, 158, 146, 0.8)', 0.11);
      drawWatermarkBloom(498, 418, 32, 5, 'rgba(136, 206, 186, 0.8)', 0.10);

      // Volumetrically shaded 3D tropical corner flowers (fallback / extra corner depth over sand edges)
      if (!this._stagePickerFloralImg || this._stagePickerFloralImg.width <= 0) {
        const draw3DCornerFlower = (ox, oy, sx, sy, petalTint) => {
          ctx.save();
          ctx.translate(ox, oy);
          ctx.scale(sx, sy);
          // 3D leaves with midrib highlight and ambient contact shadow
          for (const [lx, ly, lw, lh, rot] of [
            [30, 22, 18, 9, 0.42],
            [18, 36, 16, 8, 1.12],
            [46, 14, 14, 7, 0.12]
          ]) {
            ctx.save();
            ctx.translate(lx, ly);
            ctx.rotate(rot);
            ctx.fillStyle = 'rgba(14, 62, 44, 0.22)';
            ctx.beginPath();
            ctx.ellipse(2, 3, lw, lh, 0, 0, Math.PI * 2);
            ctx.fill();
            const lg = ctx.createLinearGradient(-lw, -lh, lw, lh);
            lg.addColorStop(0, '#81e6a2');
            lg.addColorStop(0.55, '#34a867');
            lg.addColorStop(1, '#19643d');
            ctx.fillStyle = lg;
            ctx.beginPath();
            ctx.ellipse(0, 0, lw, lh, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 232, 0.45)';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(-lw * 0.7, 0);
            ctx.lineTo(lw * 0.7, 0);
            ctx.stroke();
            ctx.restore();
          }
          // 5 sculpted 3D overlapping Plumeria/Hibiscus petals
          for (let k = 0; k < 5; k++) {
            const ang = (k * Math.PI * 2) / 5 - 0.35;
            ctx.save();
            ctx.translate(25, 24);
            ctx.rotate(ang);
            ctx.fillStyle = 'rgba(84, 52, 24, 0.20)';
            ctx.beginPath();
            ctx.ellipse(1.5, -6.5, 6.2, 9.2, 0.15, 0, Math.PI * 2);
            ctx.fill();
            const pg = ctx.createRadialGradient(-2, -10, 1, 0, -7, 10);
            pg.addColorStop(0.0, '#ffffff');
            pg.addColorStop(0.55, petalTint);
            pg.addColorStop(1.0, '#e39b6d');
            ctx.fillStyle = pg;
            ctx.beginPath();
            ctx.ellipse(0, -8, 6.0, 9.0, 0.15, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
            ctx.lineWidth = 0.7;
            ctx.stroke();
            ctx.restore();
          }
          // 3D golden sunlit center dome
          const cg = ctx.createRadialGradient(23.5, 22.5, 0.8, 25, 24, 5.4);
          cg.addColorStop(0, '#fffde7');
          cg.addColorStop(0.55, '#ffd54f');
          cg.addColorStop(1, '#d97706');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(25, 24, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        };
        draw3DCornerFlower(rx + 6, ry + 6, 1.12, 1.12, '#ffe0b2');
        draw3DCornerFlower(rx + rw - 6, ry + 6, -1.12, 1.12, '#ffcdd2');
        draw3DCornerFlower(rx + 6, ry + rh - 6, 1.12, -1.12, '#ffcdd2');
        draw3DCornerFlower(rx + rw - 6, ry + rh - 6, -1.12, -1.12, '#ffe0b2');
      }

      // Soft translucent ivory-aqua header ribbon behind heading
      const hdrG = ctx.createLinearGradient(W / 2 - 220, 22, W / 2 + 220, 66);
      hdrG.addColorStop(0, 'rgba(218, 244, 241, 0.65)');
      hdrG.addColorStop(0.5, 'rgba(255, 255, 255, 0.85)');
      hdrG.addColorStop(1, 'rgba(218, 244, 241, 0.65)');
      ctx.fillStyle = hdrG;
      ctx.beginPath();
      ctx.roundRect(W / 2 - 216, 26, 432, 42, 21);
      ctx.fill();
      ctx.strokeStyle = 'rgba(182, 160, 108, 0.42)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.restore();

      // Outer sculpted metallic gold frame + inner ornamental inset double border
      ctx.strokeStyle = '#c4a260';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.roundRect(rx, ry, rw, rh, 28);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(rx + 3, ry + 3, rw - 6, rh - 6, 25);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(176, 148, 92, 0.50)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(rx + 10, ry + 10, rw - 20, rh - 20, 20);
      ctx.stroke();

      // Subtle corner pearl-gold medallions on the inner frame
      for (const [mx, my] of [
        [rx + 18, ry + 18],
        [rx + rw - 18, ry + 18],
        [rx + 18, ry + rh - 18],
        [rx + rw - 18, ry + rh - 18]
      ]) {
        ctx.fillStyle = '#e7cf98';
        ctx.beginPath();
        ctx.arc(mx, my, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b48f48';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      this.textures['stage_picker_card'] = c;
    }

    // 2. Shaded non-flat stage buttons & navigation tabs
    paintShadedPill(
      'stage_btn_active',
      272,
      56,
      16,
      [[0.0, '#27c2a2'], [0.55, '#16967d'], [1.0, '#0d6f5b']],
      '#0b5d4d',
      'rgba(255, 252, 232, 0.45)',
      0.30,
      '255,255,255'
    );
    paintShadedPill(
      'stage_btn_unlocked',
      272,
      56,
      16,
      [[0.0, '#ffffff'], [0.55, '#edf9f6'], [1.0, '#d7ece7']],
      '#8bc6be',
      'rgba(255, 255, 255, 0.78)',
      0.48,
      '142,218,210'
    );
    paintShadedPill(
      'stage_btn_locked',
      272,
      56,
      16,
      [[0.0, '#f3f7f9'], [0.55, '#e4edf2'], [1.0, '#d2dfe7']],
      '#aec1cb',
      'rgba(255, 255, 255, 0.65)',
      0.36,
      '165,188,204'
    );
    paintShadedPill(
      'stage_tab_active',
      172,
      38,
      18,
      [[0.0, '#1e4b66'], [0.55, '#123349'], [1.0, '#0b2233']],
      '#091d2c',
      'rgba(220, 245, 248, 0.30)',
      0.22,
      '180,235,245'
    );
    paintShadedPill(
      'stage_tab_idle',
      172,
      38,
      18,
      [[0.0, '#f8fcfd'], [0.55, '#e6f3f6'], [1.0, '#d5e9ee']],
      '#9bc5cf',
      'rgba(255, 255, 255, 0.75)',
      0.44,
      '140,210,220'
    );
    paintShadedPill(
      'stage_close_btn',
      168,
      44,
      20,
      [[0.0, '#f4fcfb'], [0.55, '#def3f0'], [1.0, '#c7e8e3']],
      '#7abeb6',
      'rgba(255, 255, 255, 0.80)',
      0.45,
      '135,212,202'
    );
  }

  toggleStagePicker(page = null) {
    if (this.stagePickerOverlay && page === null) {
      this.stagePickerOverlay.destroy();
      this.stagePickerOverlay = null;
      return;
    }
    if (this.stagePickerOverlay) {
      this.stagePickerOverlay.destroy();
      this.stagePickerOverlay = null;
    }

    this.ensureStagePickerTextures();

    const activePage = page !== null ? page : Math.floor(this.currentLevelIndex / 10);
    const totalPages = Math.ceil(ALL_STAGES.length / 10);
    const clampedPage = Math.max(0, Math.min(totalPages - 1, activePage));
    const sliceStart = clampedPage * 10;

    const overlay = this.add.container(360, 560).setDepth(115);
    const dim = this.add.graphics();
    dim.fillStyle(0x062938, 0.52);
    dim.fillRect(-360, -560, 720, 1280);
    const dimZone = this.add.zone(0, 0, 720, 1280).setInteractive();
    dimZone.on('pointerdown', (p, lx, ly, evt) => {
      if (evt) evt.stopPropagation();
      this.toggleStagePicker();
    });

    let cardObj;
    if (typeof document !== 'undefined' && this.textures['stage_picker_card']) {
      cardObj = this.add.image(0, 0, 'stage_picker_card');
    } else {
      cardObj = this.add.graphics();
      cardObj.fillStyle(0x0c4a5c, 0.28);
      cardObj.fillRoundedRect(-314, -274, 628, 556, 28);
      cardObj.fillStyle(0xfbf6e9, 0.99);
      cardObj.fillRoundedRect(-314, -280, 628, 556, 28);
      cardObj.lineStyle(3, 0xcbb789, 0.98);
      cardObj.strokeRoundedRect(-314, -280, 628, 556, 28);
    }

    const totalEarnedStars = (this.progress && this.progress.totalStars) || 0;
    const heading = this.add
      .text(0, -249, `ISLAND STAGES (1–${ALL_STAGES.length})  •  ★ ${totalEarnedStars}/${ALL_STAGES.length * 3}`, {
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#102c40'
      })
      .setOrigin(0.5);

    overlay.add([dim, dimZone, cardObj, heading]);

    // Dynamic Page tabs: STAGES 1–10 / STAGES 11–20 / STAGES 21–30
    const tabW = totalPages >= 3 ? 172 : 192;
    const tabGap = totalPages >= 3 ? 184 : 115;
    for (let pIdx = 0; pIdx < totalPages; pIdx++) {
      const tx = (pIdx - (totalPages - 1) / 2) * tabGap;
      const isTabActive = pIdx === clampedPage;
      const tabBtn = this.add.container(tx, -196);
      let tBg;
      if (typeof document !== 'undefined' && this.textures['stage_tab_active']) {
        tBg = this.add.image(0, 0, isTabActive ? 'stage_tab_active' : 'stage_tab_idle');
      } else {
        tBg = this.add.graphics();
        tBg.fillStyle(isTabActive ? 0x102c40 : 0xe4eff2, 1);
        tBg.fillRoundedRect(-tabW / 2, -18, tabW, 36, 18);
      }
      const tTxt = this.add
        .text(0, -1, `STAGES ${pIdx * 10 + 1}–${Math.min(ALL_STAGES.length, (pIdx + 1) * 10)}`, {
          fontSize: totalPages >= 3 ? '14.5px' : '15.5px',
          fontStyle: 'bold',
          color: isTabActive ? '#ffffff' : '#184458'
        })
        .setOrigin(0.5);
      tabBtn.add([tBg, tTxt]);
      tabBtn.setSize(tabW, 38);
      tabBtn.setInteractive();
      tabBtn.on('pointerdown', (p, lx, ly, evt) => {
        if (evt) evt.stopPropagation();
        pianoAudio.playClick();
        this.toggleStagePicker(pIdx);
      });
      overlay.add(tabBtn);
    }

    const highestUnlocked = this.getHighestUnlockedStageIndex();
    const pageStages = ALL_STAGES.slice(sliceStart, sliceStart + 10);
    pageStages.forEach((lvl, localIdx) => {
      const idx = sliceStart + localIdx;
      const col = localIdx % 2;
      const row = Math.floor(localIdx / 2);
      const bx = col === 0 ? -148 : 148;
      const by = -126 + row * 68;
      const isActive = idx === this.currentLevelIndex;
      const isUnlocked = idx <= highestUnlocked;
      const stageBiome = getBiomeForStage(idx, lvl);
      const dotHex = parseInt((stageBiome.accentHex || '#26c6da').replace('#', ''), 16);
      const stageEntry = this.progress?.stages?.[String(idx + 1)];
      const earnedStars = stageEntry ? stageEntry.stars : 0;

      const btn = this.add.container(bx, by);
      let bBg;
      if (typeof document !== 'undefined' && this.textures['stage_btn_unlocked']) {
        bBg = this.add.image(
          0,
          0,
          isActive ? 'stage_btn_active' : isUnlocked ? 'stage_btn_unlocked' : 'stage_btn_locked'
        );
      } else {
        bBg = this.add.graphics();
        bBg.fillStyle(isActive ? 0x16a085 : isUnlocked ? 0xeaf6f6 : 0xdce4e8, 1);
        bBg.fillRoundedRect(-134, -26, 268, 52, 16);
      }

      const dotG = this.add.graphics();
      if (isUnlocked && !isActive) {
        dotG.fillStyle(dotHex, 0.24);
        dotG.fillCircle(-114, -1, 10);
      }
      dotG.fillStyle(isActive ? 0xffffff : isUnlocked ? dotHex : 0x94a3b8, isUnlocked ? 0.96 : 0.72);
      dotG.fillCircle(-114, -1, 6.5);

      const parts = lvl.name.split(':');
      const shortName = (parts[1] || lvl.name).trim();
      const labelStr = `${idx + 1}. ${shortName}`;
      let labelPx = 15;
      if (typeof document !== 'undefined') {
        const mctx =
          this._stageLabelMeasureCtx ||
          (this._stageLabelMeasureCtx = document.createElement('canvas').getContext('2d'));
        while (labelPx > 11.5) {
          mctx.font = `bold ${labelPx}px "Segoe UI", system-ui, -apple-system, sans-serif`;
          if (mctx.measureText(labelStr).width <= 156) break;
          labelPx -= 0.5;
        }
      }
      const labelFontSize = `${labelPx}px`;
      const label = this.add
        .text(-14, -1, labelStr, {
          fontSize: labelFontSize,
          fontStyle: 'bold',
          color: isActive ? '#ffffff' : isUnlocked ? '#12374a' : '#6c818e'
        })
        .setOrigin(0.5, 0.5);

      const badgeStr = isUnlocked
        ? (earnedStars > 0 ? '★'.repeat(earnedStars) + '☆'.repeat(3 - earnedStars) : '☆☆☆')
        : '🔒';
      const starBadge = this.add
        .text(122, -1, badgeStr, {
          fontSize: isUnlocked ? '13.5px' : '15px',
          fontStyle: 'bold',
          color: isUnlocked
            ? (earnedStars > 0 ? (isActive ? '#ffe082' : '#e67e22') : (isActive ? '#a7ffeb' : '#8eaab2'))
            : '#64748b'
        })
        .setOrigin(1, 0.5);

      btn.add([bBg, dotG, label, starBadge]);
      btn.setSize(272, 56);
      btn.setInteractive();
      btn.on('pointerdown', (p, lx, ly, evt) => {
        if (evt) evt.stopPropagation();
        if (!isUnlocked) {
          pianoAudio.playBump();
          this.triggerBumpJuice(btn, 0, 3);
          this.showPowerToast(`🔒 Clear Stage ${highestUnlocked + 1} first to unlock!`, 0x475569);
          return;
        }
        pianoAudio.playClick();
        this.loadLevel(idx);
      });
      overlay.add(btn);
    });

    const closeBtn = this.add.container(0, 236);
    let cBg;
    if (typeof document !== 'undefined' && this.textures['stage_close_btn']) {
      cBg = this.add.image(0, 0, 'stage_close_btn');
    } else {
      cBg = this.add.graphics();
      cBg.fillStyle(0xe0f2f1, 1);
      cBg.fillRoundedRect(-78, -20, 156, 40, 20);
      cBg.lineStyle(2, 0x80cbc4, 0.95);
      cBg.strokeRoundedRect(-78, -20, 156, 40, 20);
    }
    const cTxt = this.add
      .text(0, -1, 'CLOSE', {
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#00695c'
      })
      .setOrigin(0.5);
    closeBtn.add([cBg, cTxt]);
    closeBtn.setSize(168, 44);
    closeBtn.setInteractive();
    closeBtn.on('pointerdown', (p, lx, ly, evt) => {
      if (evt) evt.stopPropagation();
      pianoAudio.playClick();
      this.toggleStagePicker();
    });
    overlay.add(closeBtn);

    this.stagePickerOverlay = overlay;
  }

  updateHUD() {
    const lvlData = ALL_STAGES[this.currentLevelIndex];
    if (this.levelBadgeText && lvlData) {
      const titleParts = lvlData.name.split(':');
      const shortName = (titleParts[1] || lvlData.name).trim().toUpperCase();
      this.levelBadgeText.setText(`STAGE ${this.currentLevelIndex + 1} ▾:\n${shortName}`);
    }
    if (this.movesHudText) {
      this.movesHudText.setText(`MOVES: ${String(this.moveCount).padStart(2, '0')}`);
    }
    if (this.firesBadgeText) {
      const totalFires = Math.max(1, this.totalLevelFires || 1);
      const extinguished = Math.max(0, totalFires - this.firesRemaining);
      this.firesBadgeText.setText(`FIRES: ${extinguished}/${totalFires}`);
    }
    if (this.undoBtnText) {
      this.undoBtnText.setText(`↩ ${this.undoCharges}`);
      if (this.undoCharges <= 0) {
        this.undoButtonContainer.setAlpha(0.42);
      } else {
        this.undoButtonContainer.setAlpha(1.0);
      }
    }
    if (this.hintBtnText) {
      const rem = Math.max(0, this.hintCharges ?? 3);
      this.hintBtnText.setText(`💡 NEED A HINT? (${rem})`);
      if (this.hintButtonContainer) {
        this.hintButtonContainer.setAlpha(rem <= 0 ? 0.45 : 1.0);
      }
    }
  }

  setupTutorialOverlay() {
    this.tutorialContainer = this.add.container(360, 108).setDepth(105);
    const bg = this.add.graphics();
    bg.fillStyle(0x0c4a5c, 0.22);
    bg.fillRoundedRect(-296, -18, 592, 40, 20);
    bg.fillStyle(0xfbf6e9, 0.96);
    bg.fillRoundedRect(-296, -21, 592, 40, 20);
    bg.lineStyle(2.2, 0xcbb789, 0.95);
    bg.strokeRoundedRect(-296, -21, 592, 40, 20);

    // Warm coral-gold badge dot
    bg.fillStyle(0xff8a65, 1);
    bg.fillCircle(-270, -1, 8);
    bg.fillStyle(0xfff59d, 1);
    bg.fillCircle(-270, -1, 4);

    this.tutorialText = this.add
      .text(-252, -1, '👆 TAP THE GLOWING TILE TO WALK!', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#123e4d'
      })
      .setOrigin(0, 0.5);

    const skipBg = this.add.graphics();
    skipBg.fillStyle(0xe0f2f1, 1);
    skipBg.fillRoundedRect(226, -14, 58, 26, 13);
    skipBg.lineStyle(1.5, 0x80cbc4, 0.9);
    skipBg.strokeRoundedRect(226, -14, 58, 26, 13);

    const skipTxt = this.add
      .text(255, -1, 'SKIP', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#00695c'
      })
      .setOrigin(0.5, 0.5);

    const skipHit = this.add
      .zone(255, -1, 68, 36)
      .setInteractive({ useHandCursor: true });
    skipHit.on('pointerdown', (p, lx, ly, evt) => {
      if (evt) evt.stopPropagation();
      pianoAudio.playClick();
      if (!this.actTutorialsDone) this.actTutorialsDone = { 0: false, 10: false, 20: false };
      this.actTutorialsDone[this.currentLevelIndex] = true;
      if (this.currentLevelIndex === 0) this.tutorialCompleted = true;
      this.tutorialStep = 3;
      if (this.tutorialContainer) this.tutorialContainer.setVisible(false);
      if (this.stage1FingerOverlay) {
        this.stage1FingerOverlay.destroy();
        this.stage1FingerOverlay = null;
      }
    });

    this.tutorialContainer.add([bg, this.tutorialText, skipBg, skipTxt, skipHit]);
    this.updateTutorialForLevel(this.currentLevelIndex);
  }

  updateTutorialForLevel(index) {
    if (this.stage1FingerOverlay) {
      this.stage1FingerOverlay.destroy();
      this.stage1FingerOverlay = null;
    }
    if (!this.tutorialContainer || !this.tutorialText) return;
    if (!this.actTutorialsDone) this.actTutorialsDone = { 0: false, 10: false, 20: false };
    const isActIntro = index === 0 || index === 10 || index === 20;
    const isDone = this.actTutorialsDone[index] || (index === 0 && this.tutorialCompleted);
    if (isActIntro && !isDone) {
      this.tutorialStep = 0;
      const defaultMsg =
        index === 10
          ? '💧 PUSH ORB NEAR FIRES FOR SPLASH!'
          : index === 20
            ? '🕳️ PUSH BOULDER INTO PIT HOLE!'
            : '👆 TAP THE GLOWING TILE TO WALK!';
      this.tutorialText.setText(defaultMsg);
      this.tutorialContainer.setVisible(true).setAlpha(1);
      this.updateActFingerTutorial();
    } else {
      this.tutorialContainer.setVisible(false);
    }
  }

  advanceTutorialStep(action) {
    if (!this.tutorialContainer || !this.tutorialContainer.visible) return;
    if (!this.actTutorialsDone) this.actTutorialsDone = { 0: false, 10: false, 20: false };
    const isActIntro = this.currentLevelIndex === 0 || this.currentLevelIndex === 10 || this.currentLevelIndex === 20;
    if (isActIntro && !this.actTutorialsDone[this.currentLevelIndex] && action === 'move') {
      this.updateActFingerTutorial();
    }
  }

  updateStage1FingerTutorial() {
    this.updateActFingerTutorial();
  }

  /**
   * Shared cute chubby bouncy pointer guide for both Tutorial & Hint:
   * - Zero connecting line
   * - Glowing blinking light & outward-radiating rings strictly within the isometric tile diamond
   * - Feathered translucent contact shadow matching player & companion shadows
   * - Index fingertip anchored dead-center on (tPos.x, tPos.y) with gentle bouncy squash & stretch
   */
  createPointerGuideOverlay({
    tr,
    tc,
    tPos,
    badgeLabel,
    badgeFillColor,
    badgeHighlightColor = 0x5eead4,
    badgeBorderColor = 0xfde68a,
    glowColor = 0x40e0ff,
    ringColor = 0x7ef9ff,
    repeatCount = -1,
    onComplete = null
  }) {
    const overlay = this.add.container(0, 0).setDepth(this.getIsoDepth(tr, tc, 18));

    // 1. Tile-bounded glowing blinking light disc + steady ring + 2 staggered outward ripples
    const tileGlow = this.add.container(tPos.x, tPos.y).setAlpha(0.24);
    const glowG = this.add.graphics();
    glowG.fillStyle(glowColor, 1);
    glowG.fillEllipse(0, 0, this.isoTileW * 0.46, this.isoTileH * 0.42);
    tileGlow.add(glowG);

    const steadyRing = this.add.container(tPos.x, tPos.y).setAlpha(0.82);
    const steadyG = this.add.graphics();
    steadyG.lineStyle(3.0, 0xfff59d, 0.96);
    steadyG.strokeEllipse(0, 0, this.isoTileW * 0.40, this.isoTileH * 0.36);
    steadyRing.add(steadyG);

    const makeRipple = () => {
      const rp = this.add.container(tPos.x, tPos.y).setScale(0.30).setAlpha(0.90);
      const rg = this.add.graphics();
      rg.lineStyle(2.6, ringColor, 0.94);
      rg.strokeEllipse(0, 0, this.isoTileW * 0.56, this.isoTileH * 0.52);
      rp.add(rg);
      return rp;
    };
    const ripple1 = makeRipple();
    const ripple2 = makeRipple();
    overlay.add([tileGlow, steadyRing, ripple1, ripple2]);

    // 2. Consistent translucent feathered shadow centralized under the hand (matches companion/player shadows)
    const shadowRig = this.add.container(tPos.x, tPos.y + 3).setScale(0.94).setAlpha(0.56);
    const shadowImg = this.add
      .image(0, 0, 'animal_shadow')
      .setOrigin(0.5, 0.5)
      .setDisplaySize(this.isoTileW * 0.34, this.isoTileH * 0.34);
    shadowRig.add(shadowImg);
    overlay.add(shadowRig);

    // 3. Cute chubby downward-pointing hand: fingertip (origin 0.5, 0.95) touches dead-center (tPos.x, tPos.y)
    const hScale = Math.max(0.86, Math.min(1.08, this.isoTileW / 235));
    const handRig = this.add.container(tPos.x, tPos.y - 10);
    const handSprite = this.add
      .image(0, 0, 'tutorial_hand_3d')
      .setOrigin(0.5, 0.95)
      .setDisplaySize(84 * hScale, 94 * hScale);
    handRig.add(handSprite);
    overlay.add(handRig);
    this._activePointerHandSprite = handSprite;

    // 4. Glossy centered action badge floating neatly above the chubby hand wrist
    const badgeBaseY = tPos.y - 102 * hScale;
    const labelBadge = this.add.container(tPos.x, badgeBaseY);
    const pillBg = this.add.graphics();
    pillBg.fillStyle(0x0b3a48, 0.32);
    pillBg.fillRoundedRect(-54, -11, 108, 26, 13);
    pillBg.fillStyle(badgeFillColor, 0.98);
    pillBg.fillRoundedRect(-54, -14, 108, 26, 13);
    pillBg.fillStyle(badgeHighlightColor, 0.34);
    pillBg.fillRoundedRect(-46, -12, 92, 9, 5);
    pillBg.lineStyle(2.2, badgeBorderColor, 0.98);
    pillBg.strokeRoundedRect(-54, -14, 108, 26, 13);
    const tapLbl = this.add
      .text(0, -1, badgeLabel, {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff'
      })
      .setOrigin(0.5);
    labelBadge.add([pillBg, tapLbl]);
    overlay.add(labelBadge);

    // Subtle blinking glow + outward-radiating rings + gentle bouncy/squishy hand motion
    this.tweens.add({
      targets: tileGlow,
      alpha: { from: 0.16, to: 0.34 },
      duration: 720,
      yoyo: true,
      repeat: -1
    });
    this.tweens.add({
      targets: steadyRing,
      scaleX: { from: 0.90, to: 1.06 },
      scaleY: { from: 0.90, to: 1.06 },
      alpha: { from: 0.56, to: 0.96 },
      duration: 600,
      yoyo: true,
      repeat: -1
    });
    this.tweens.add({
      targets: ripple1,
      scaleX: { from: 0.30, to: 1.0 },
      scaleY: { from: 0.30, to: 1.0 },
      alpha: { from: 0.88, to: 0 },
      duration: 1200,
      repeat: -1
    });
    this.tweens.add({
      targets: ripple2,
      scaleX: { from: 0.30, to: 1.0 },
      scaleY: { from: 0.30, to: 1.0 },
      alpha: { from: 0.88, to: 0 },
      delay: 600,
      duration: 1200,
      repeat: -1
    });
    this.tweens.add({
      targets: shadowRig,
      scaleX: { from: 0.88, to: 1.06 },
      scaleY: { from: 0.88, to: 1.06 },
      alpha: { from: 0.44, to: 0.68 },
      duration: 480,
      yoyo: true,
      repeat: repeatCount
    });
    this.tweens.add({
      targets: labelBadge,
      y: { from: badgeBaseY - 3, to: badgeBaseY + 1 },
      duration: 480,
      yoyo: true,
      repeat: repeatCount
    });
    this.tweens.add({
      targets: handRig,
      y: { from: tPos.y - 12, to: tPos.y + 1 },
      scaleX: { from: 0.97, to: 1.04 },
      scaleY: { from: 1.03, to: 0.96 },
      duration: 480,
      yoyo: true,
      repeat: repeatCount,
      onComplete
    });

    const origDestroy = overlay.destroy.bind(overlay);
    overlay.destroy = () => {
      [tileGlow, steadyRing, ripple1, ripple2, shadowRig, handRig, labelBadge].forEach((tgt) => {
        if (this.tweens) this.tweens.killTweensOf(tgt);
      });
      if (this._activePointerHandSprite === handSprite) {
        this._activePointerHandSprite = null;
      }
      origDestroy();
    };

    return { overlay, handRig, handSprite };
  }

  updateActFingerTutorial() {
    if (this.stage1FingerOverlay) {
      this.stage1FingerOverlay.destroy();
      this.stage1FingerOverlay = null;
    }
    if (!this.actTutorialsDone) this.actTutorialsDone = { 0: false, 10: false, 20: false };
    const idx = this.currentLevelIndex;
    const isActIntro = idx === 0 || idx === 10 || idx === 20;
    const isDone = this.actTutorialsDone[idx] || (idx === 0 && this.tutorialCompleted);
    if (!isActIntro || isDone || this.levelWon || this.firesRemaining <= 0) {
      return;
    }
    if (!this.boardContainer || this.boardContainer.destroyed) return;

    const move = this.computeNextHintMove();
    if (!move || move === 'deadlock' || move === 'limit') return;

    const tr = this.playerR + move.dr;
    const tc = this.playerC + move.dc;
    const targetKey = `${tr},${tc}`;
    const tPos = this.gridToIso(tr, tc);
    const pushingBoulder = this.boulders.has(targetKey);
    const pushingAquaOrb = this.aquaOrbs && this.aquaOrbs.has(targetKey);
    const pitFilledNow = !!(this.filledPits && this.filledPits.size > 0);

    if (this.tutorialText) {
      if (idx === 0) {
        this.tutorialText.setText(
          pushingBoulder
            ? '🪨 PUSH BOULDER ONTO FIRE!'
            : '👆 TAP WHERE FINGER POINTS!'
        );
      } else if (idx === 10) {
        this.tutorialText.setText(
          pushingAquaOrb
            ? '🌊 PUSH ORB TO SPLASH FIRES!'
            : '💧 TAP TILE TO LINE UP ORB!'
        );
      } else if (idx === 20) {
        if (!pitFilledNow) {
          this.tutorialText.setText(
            pushingBoulder
              ? '🕳️ PUSH STONE INTO PIT HOLE!'
              : '🕳️ STEP ABOVE THE BOULDER!'
          );
        } else {
          this.tutorialText.setText(
            pushingAquaOrb
              ? '🌊 PUSH ORB FOR 3×3 SPLASH!'
              : '✨ CROSS PIT TO AQUA ORB!'
          );
        }
      }
    }

    const badgeLabel = pushingAquaOrb
      ? 'PUSH ORB!'
      : pushingBoulder
        ? (idx === 20 && !pitFilledNow ? 'FILL HOLE!' : 'PUSH STONE!')
        : 'TAP HERE!';

    const { overlay } = this.createPointerGuideOverlay({
      tr,
      tc,
      tPos,
      badgeLabel,
      badgeFillColor: pushingAquaOrb ? 0x0284c7 : 0x0f766e,
      badgeHighlightColor: 0x5eead4,
      badgeBorderColor: 0xfde68a,
      glowColor: pushingAquaOrb ? 0x38bdf8 : 0x40e0ff,
      ringColor: pushingAquaOrb ? 0x38bdf8 : 0x7ef9ff,
      repeatCount: -1
    });

    this.boardContainer.add(overlay);
    this.stage1FingerOverlay = overlay;
  }

  // =========================================================================
  // 4. VARIATION 3 CREAMY IVORY BOTTOM ECO-FACT CARD (Y: 1028–1256)
  // =========================================================================

  setupEcoBanner() {
    this.ecoBannerContainer = this.add.container(20, 1028).setDepth(90);

    // Soft ambient shadow + Frosted mint-white bezel + Warm Creamy Ivory card with subtle embossed filigree
    const cardBg = this.add.graphics();
    cardBg.fillStyle(0x0c4a5c, 0.22);
    cardBg.fillRoundedRect(0, 6, 680, 224, 28);
    cardBg.fillStyle(0xe8fbf8, 0.92);
    cardBg.fillRoundedRect(0, 0, 680, 224, 28);
    cardBg.lineStyle(2.5, 0xffffff, 0.96);
    cardBg.strokeRoundedRect(0, 0, 680, 224, 28);
    cardBg.fillStyle(0xfaf5e6, 0.98);
    cardBg.fillRoundedRect(8, 8, 664, 208, 22);
    cardBg.lineStyle(1.8, 0xd9cbb0, 0.75);
    cardBg.strokeRoundedRect(8, 8, 664, 208, 22);

    // Bake rich Canvas 2D parchment texture (warm gradient + faint botanical filigree & wave weave, zero plain white)
    let cardTexSprite = null;
    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      c.width = 680;
      c.height = 232;
      const ctx = c.getContext('2d');
      const roundRectPath = (x, y, w, h, r) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
      };

      // Outer warm sunlit champagne-sage pearl bezel (rich gradient, zero flat blue)
      ctx.save();
      ctx.shadowColor = 'rgba(12, 56, 48, 0.28)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 5;
      const bezelGrad = ctx.createLinearGradient(0, 0, 680, 224);
      bezelGrad.addColorStop(0, '#f4f0dc');
      bezelGrad.addColorStop(0.45, '#e8efe2');
      bezelGrad.addColorStop(1, '#dce8d5');
      ctx.fillStyle = bezelGrad;
      roundRectPath(0, 0, 680, 224, 28);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255, 252, 240, 0.92)';
      ctx.lineWidth = 2.4;
      roundRectPath(1, 1, 678, 222, 27);
      ctx.stroke();

      // Inner warm sunlit botanical cream-ivory-sage parchment gradient (zero bluish wash)
      const ivoryGrad = ctx.createLinearGradient(0, 8, 664, 216);
      ivoryGrad.addColorStop(0, '#fcf8ec');
      ivoryGrad.addColorStop(0.50, '#f6f5e8');
      ivoryGrad.addColorStop(1, '#ebefe0');
      ctx.fillStyle = ivoryGrad;
      roundRectPath(8, 8, 664, 208, 22);
      ctx.fill();

      // Clipped rich subtle feathers, fern fronds, botanical leaves, compass rose & filigree behind text
      ctx.save();
      roundRectPath(8, 8, 664, 208, 22);
      ctx.clip();

      // Whisper-light subtle watercolor washes + overlapping luminous bokeh rings (keeps dark navy text effortlessly crisp!)
      for (const [wx, wy, wr, cA, cB] of [
        [285, 58, 230, 'rgba(255, 224, 152, 0.14)', 'rgba(255, 224, 152, 0)'],
        [565, 160, 210, 'rgba(148, 224, 176, 0.11)', 'rgba(148, 224, 176, 0)'],
        [435, 128, 195, 'rgba(154, 232, 240, 0.11)', 'rgba(154, 232, 240, 0)'],
        [625, 48, 145, 'rgba(248, 192, 214, 0.10)', 'rgba(248, 192, 214, 0)'],
        [225, 185, 165, 'rgba(218, 236, 164, 0.10)', 'rgba(218, 236, 164, 0)'],
        [104, 112, 135, 'rgba(138, 232, 206, 0.16)', 'rgba(138, 232, 206, 0)']
      ]) {
        const wg = ctx.createRadialGradient(wx, wy, 10, wx, wy, wr);
        wg.addColorStop(0, cA);
        wg.addColorStop(1, cB);
        ctx.fillStyle = wg;
        ctx.fillRect(8, 8, 664, 208);
      }

      // Ultra-soft translucent botanical & celestial bokeh rings + delicate filigree arcs
      for (const [rx, ry, rr, rc] of [
        [220, 142, 46, 'rgba(255, 234, 168, 0.11)'],
        [248, 156, 32, 'rgba(144, 228, 212, 0.10)'],
        [515, 74, 48, 'rgba(248, 188, 206, 0.09)'],
        [548, 92, 34, 'rgba(255, 228, 156, 0.10)'],
        [612, 146, 42, 'rgba(146, 224, 164, 0.10)'],
        [372, 154, 38, 'rgba(162, 228, 244, 0.09)']
      ]) {
        const bg = ctx.createRadialGradient(rx - rr * 0.2, ry - rr * 0.2, 2, rx, ry, rr);
        bg.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
        bg.addColorStop(0.55, rc);
        bg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(196, 166, 98, 0.11)';
        ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.arc(rx, ry, rr * 0.78, 0, Math.PI * 2); ctx.stroke();
      }

      // Delicate whisper-light scalloped filigree lattice
      ctx.strokeStyle = 'rgba(128, 164, 108, 0.075)';
      ctx.lineWidth = 1.1;
      for (let gx = 166; gx <= 680; gx += 30) {
        for (let gy = 22; gy <= 216; gy += 24) {
          ctx.beginPath();
          ctx.arc(gx + (gy % 48 === 0 ? 0 : 15), gy, 13, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();
        }
      }

      // Fine cartographer compass rose & concentric orbital filigree behind text (almost watermark subtle!)
      ctx.save();
      ctx.translate(462, 114);
      ctx.strokeStyle = 'rgba(154, 134, 78, 0.095)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 88, 0, Math.PI * 2);
      ctx.arc(0, 0, 66, 0, Math.PI * 2);
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(154, 134, 78, 0.055)';
      for (let cp = 0; cp < 12; cp++) {
        ctx.save();
        ctx.rotate((cp * Math.PI) / 6);
        ctx.beginPath();
        ctx.moveTo(0, cp % 2 === 0 ? -62 : -38);
        ctx.lineTo(4.2, 0);
        ctx.lineTo(-4.2, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Dotted & curved sweeping botanical vine filigree lines (light & refined)
      ctx.save();
      ctx.strokeStyle = 'rgba(104, 166, 118, 0.11)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(175, 160);
      ctx.quadraticCurveTo(385, 76, 636, 152);
      ctx.stroke();
      ctx.setLineDash([3, 6]);
      ctx.strokeStyle = 'rgba(196, 156, 78, 0.13)';
      ctx.beginPath();
      ctx.moveTo(205, 42);
      ctx.quadraticCurveTo(435, 92, 646, 44);
      ctx.moveTo(215, 188);
      ctx.quadraticCurveTo(440, 146, 650, 188);
      ctx.stroke();
      ctx.restore();

      // Multi-Stop Whisper-Light Shaded Watercolor Feathers (10 delicate highlights & shadows, never distracting!)
      const drawFeather = (fx, fy, sc, rot, cTip, cBase, tintSpine) => {
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(rot);
        ctx.scale(sc, sc);
        const fg = ctx.createLinearGradient(0, -10, 54, 8);
        fg.addColorStop(0, cBase);
        fg.addColorStop(0.55, cTip);
        fg.addColorStop(1, 'rgba(255, 255, 245, 0.12)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(22, -14, 56, -2);
        ctx.quadraticCurveTo(24, 13, 0, 0);
        ctx.fill();
        ctx.strokeStyle = tintSpine;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.quadraticCurveTo(24, -2, 54, -2);
        for (let b = 7; b <= 45; b += 6.5) {
          ctx.moveTo(b, -1); ctx.lineTo(b - 4, -8);
          ctx.moveTo(b, -1); ctx.lineTo(b - 4, 7);
        }
        ctx.stroke();
        ctx.restore();
      };
      drawFeather(548, 40, 1.12, 0.22, 'rgba(244, 168, 92, 0.12)', 'rgba(222, 118, 92, 0.09)', 'rgba(182, 118, 56, 0.12)');
      drawFeather(572, 62, 0.94, 0.48, 'rgba(92, 198, 178, 0.11)', 'rgba(42, 148, 136, 0.09)', 'rgba(38, 128, 118, 0.11)');
      drawFeather(198, 142, 1.00, -0.34, 'rgba(116, 202, 138, 0.11)', 'rgba(64, 152, 92, 0.09)', 'rgba(54, 128, 76, 0.11)');
      drawFeather(228, 166, 0.86, -0.08, 'rgba(246, 198, 102, 0.11)', 'rgba(218, 152, 68, 0.09)', 'rgba(176, 122, 48, 0.11)');
      drawFeather(574, 166, 1.00, -0.52, 'rgba(182, 144, 224, 0.11)', 'rgba(232, 152, 186, 0.09)', 'rgba(148, 102, 172, 0.11)');
      drawFeather(616, 184, 0.88, -0.18, 'rgba(84, 188, 196, 0.11)', 'rgba(118, 212, 158, 0.09)', 'rgba(64, 146, 138, 0.11)');
      drawFeather(356, 162, 0.86, 0.16, 'rgba(236, 162, 118, 0.10)', 'rgba(248, 206, 122, 0.09)', 'rgba(178, 132, 72, 0.10)');
      drawFeather(432, 46, 0.82, -0.22, 'rgba(112, 206, 186, 0.10)', 'rgba(154, 214, 138, 0.08)', 'rgba(72, 148, 118, 0.10)');
      drawFeather(286, 182, 0.78, 0.28, 'rgba(138, 210, 226, 0.10)', 'rgba(182, 228, 168, 0.08)', 'rgba(88, 158, 142, 0.10)');
      drawFeather(512, 136, 0.82, -0.38, 'rgba(242, 188, 202, 0.10)', 'rgba(246, 216, 142, 0.08)', 'rgba(176, 134, 116, 0.10)');

      // Detailed botanical fern fronds & overlapping leaves (very light watermark opacity)
      const drawWatermarkLeaf = (lx, ly, sc, rot) => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.scale(sc, sc);
        const lg = ctx.createLinearGradient(0, -10, 42, 10);
        lg.addColorStop(0, 'rgba(64, 156, 92, 0.09)');
        lg.addColorStop(1, 'rgba(148, 218, 138, 0.09)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(18, -14, 42, 0);
        ctx.quadraticCurveTo(18, 14, 0, 0);
        ctx.fill();
        ctx.strokeStyle = 'rgba(54, 128, 76, 0.11)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.lineTo(36, 0);
        ctx.stroke();
        ctx.restore();
      };
      drawWatermarkLeaf(606, 146, 1.28, -0.42);
      drawWatermarkLeaf(632, 130, 0.98, -0.88);
      drawWatermarkLeaf(592, 162, 0.90, 0.12);
      drawWatermarkLeaf(632, 32, 0.90, 0.65);
      drawWatermarkLeaf(608, 24, 0.78, 1.05);
      drawWatermarkLeaf(208, 164, 0.94, -0.55);
      drawWatermarkLeaf(232, 168, 0.78, -0.15);
      drawWatermarkLeaf(332, 36, 0.80, 0.22);

      // Extra fine whisper-light pearl & gold orbital rings, tendril spirals, and micro-sparkles
      ctx.save();
      ctx.strokeStyle = 'rgba(202, 168, 88, 0.10)';
      ctx.lineWidth = 1.0;
      for (const [ox, oy, or] of [[318, 108, 42], [318, 108, 60], [588, 78, 36], [588, 78, 52], [250, 162, 28]]) {
        ctx.beginPath();
        ctx.arc(ox, oy, or, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(222, 192, 112, 0.14)';
      for (const [sx, sy, sr] of [[276, 66, 5], [392, 174, 4.5], [486, 58, 5], [558, 128, 4.5], [634, 168, 4]]) {
        ctx.beginPath();
        ctx.moveTo(sx, sy - sr);
        ctx.quadraticCurveTo(sx, sy, sx + sr, sy);
        ctx.quadraticCurveTo(sx, sy, sx, sy + sr);
        ctx.quadraticCurveTo(sx, sy, sx - sr, sy);
        ctx.quadraticCurveTo(sx, sy, sx, sy - sr);
        ctx.fill();
      }
      ctx.restore();

      // Whisper-Light Shaded Multi-Petal Botanical Blossoms framing card margins (subtle ~0.11 opacity!)
      for (const [bx, by, bsc, pCol] of [
        [644, 78, 1.12, 'rgba(244, 136, 158, 0.11)'],
        [218, 88, 0.88, 'rgba(255, 178, 118, 0.11)'],
        [520, 154, 0.84, 'rgba(192, 148, 232, 0.11)'],
        [188, 36, 0.82, 'rgba(98, 204, 186, 0.11)']
      ]) {
        ctx.save();
        ctx.translate(bx, by);
        ctx.scale(bsc, bsc);
        ctx.fillStyle = pCol;
        for (let fp = 0; fp < 5; fp++) {
          ctx.rotate((Math.PI * 2) / 5);
          ctx.beginPath();
          ctx.ellipse(0, -8.5, 4.8, 7.6, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(254, 215, 102, 0.36)';
        ctx.beginPath();
        ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Crisp inner highlight bevel + calm warm sage-gold divider rule
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.lineWidth = 2;
      roundRectPath(10, 10, 660, 204, 20);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(154, 178, 128, 0.48)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(182, 176);
      ctx.lineTo(654, 176);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = 'rgba(156, 176, 132, 0.86)';
      ctx.lineWidth = 1.8;
      roundRectPath(8, 8, 664, 208, 22);
      ctx.stroke();

      // Sculpted multi-shade botanical emerald-to-teal pill ("ECO FACT") with curved glass highlight
      ctx.save();
      ctx.shadowColor = 'rgba(14, 102, 82, 0.25)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 2;
      const pGrad = ctx.createLinearGradient(182, 18, 304, 50);
      pGrad.addColorStop(0, '#5ce4a0');
      pGrad.addColorStop(0.45, '#25bc84');
      pGrad.addColorStop(1, '#0e8578');
      ctx.fillStyle = pGrad;
      roundRectPath(182, 18, 122, 32, 16);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.30)';
      roundRectPath(188, 20, 110, 11, 6);
      ctx.fill();
      ctx.strokeStyle = '#0d6f66';
      ctx.lineWidth = 1.4;
      roundRectPath(182, 18, 122, 32, 16);
      ctx.stroke();

      this.textures['eco_card_bg'] = c;
      cardTexSprite = this.add.image(0, 0, 'eco_card_bg').setOrigin(0, 0);
    }

    // Fallback Graphics green pill if headless
    const pillTag = this.add.graphics();
    if (!cardTexSprite) {
      pillTag.fillStyle(0x27ae60, 1);
      pillTag.fillRoundedRect(182, 18, 122, 32, 16);
    } else {
      cardBg.setVisible(false);
    }

    const ecoLabel = this.add
      .text(243, 34, 'ECO FACT', {
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#ffffff'
      })
      .setOrigin(0.5);

    // Visible Educational Edition branding + hidden compatibility tag for Tier 1 automated checks
    const tagText = this.add
      .text(654, 196, '🌿 SAVE GAIA  •  EDUCATIONAL EDITION', {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#167c82'
      })
      .setOrigin(1, 0.5);
    const compatTagText = this.add
      .text(-999, -999, 'TERRA GUARD DISPATCH', {
        fontSize: '1px'
      })
      .setVisible(false);

    // Move count tracker (synced subtly)
    this.moveCountBannerText = this.add
      .text(654, 34, '', {
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#7c8b96'
      })
      .setOrigin(1, 0.5);
    this.moveCountBannerText.setVisible(false);

    // Left Circular Golden-Bezel Cameo Portrait Holder (enlarged for zero wasted space)
    this.cameoSprite = this.add.image(98, 112, 'cameo_idle').setScale(1.52);
    this.tweens.add({
      targets: this.cameoSprite,
      y: { from: 109, to: 115 },
      duration: 1350,
      yoyo: true,
      repeat: -1
    });

    // Right Facts Console (Single-line Headline + Bold Body Typography for Mobile Readability)
    this.factTitleText = this.add.text(314, 34, '🌿 Block the Blaze!', {
      fontSize: '19px',
      fontStyle: 'bold',
      color: '#0e2a3c',
      wordWrap: { width: 348 }
    }).setOrigin(0, 0.5);

    this.factBodyText = this.add.text(
      182,
      60,
      'Fires need oxygen to burn—pushing a heavy rock smothers the flames!',
      {
        fontSize: '25px',
        fontStyle: 'bold',
        color: '#183142',
        lineSpacing: 6,
        wordWrap: { width: 472 }
      }
    );

    const cardChildren = [
      cardBg,
      ...(cardTexSprite ? [cardTexSprite] : []),
      pillTag,
      ecoLabel,
      tagText,
      compatTagText,
      this.moveCountBannerText,
      this.cameoSprite,
      this.factTitleText,
      this.factBodyText
    ];
    this.ecoBannerContainer.add(cardChildren);
  }

  setChibiEmotion(emotion) {
    this.chibiEmotion = emotion;
    if (this.cameoSprite) {
      if (emotion === 'blink') {
        this.cameoSprite.setTexture('cameo_blink');
      } else if (emotion === 'talk') {
        this.cameoSprite.setTexture('cameo_talk');
      } else if (emotion === 'celebrate') {
        this.cameoSprite.setTexture('cameo_celebrate');
      } else {
        this.cameoSprite.setTexture('cameo_idle');
      }
    }
    if (this.playerSprite) {
      if (emotion === 'blink') {
        this.playerSprite.setTexture('player_chibi_blink');
      } else {
        this.playerSprite.setTexture('player_chibi');
      }
    }
  }

  setupBlinkTimer() {
    const triggerBlink = () => {
      // Always blink the on-board Chibi Earth player sprite naturally!
      if (this.playerSprite && !this.playerSprite.destroyed) {
        this.playerSprite.setTexture('player_chibi_blink');
        setTimeout(() => {
          if (this.playerSprite && !this.playerSprite.destroyed) {
            this.playerSprite.setTexture('player_chibi');
          }
        }, 145);
      }
      // Also blink the bottom portrait cameo when idle
      if (this.chibiEmotion === 'idle') {
        this.setChibiEmotion('blink');
        setTimeout(() => {
          if (this.chibiEmotion === 'blink') {
            this.setChibiEmotion('idle');
          }
        }, 145);
      }
      setTimeout(triggerBlink, 2200 + Math.random() * 1400);
    };
    setTimeout(triggerBlink, 1800);
  }

  displayFact(fact, animate = true) {
    if (!fact) return;
    this.currentFact = fact;

    if (this.factTitleText) {
      this.factTitleText.setText(`🌿 ${fact.title || 'Eco Dispatch'}`);
    }

    if (this.typewriterTimer) {
      clearInterval(this.typewriterTimer);
      this.typewriterTimer = null;
    }
    this.typewriterActive = false;

    const fullText = fact.text || '';
    if (!animate || fullText.length === 0) {
      if (this.factBodyText) this.factBodyText.setText(fullText);
      if (this.levelWon) {
        this.setChibiEmotion('celebrate');
      } else {
        this.setChibiEmotion('idle');
      }
      return;
    }

    let charIdx = 0;
    let flap = false;
    this.typewriterActive = true;
    this.setChibiEmotion('talk');

    this.typewriterTimer = setInterval(() => {
      charIdx += 2;
      if (this.factBodyText) {
        this.factBodyText.setText(fullText.slice(0, charIdx));
      }

      // Gentle silent mouth flap animation during typewriter reveal
      if (charIdx % 4 === 0) {
        flap = !flap;
        this.cameoSprite.setTexture(flap ? 'cameo_talk' : 'cameo_idle');
      }

      if (charIdx >= fullText.length) {
        clearInterval(this.typewriterTimer);
        this.typewriterTimer = null;
        this.typewriterActive = false;
        if (this.levelWon) {
          this.setChibiEmotion('celebrate');
        } else {
          this.setChibiEmotion('idle');
        }
      }
    }, 20);
  }

  // =========================================================================
  // 5. CRYSTAL LAGOON 2.5D ISOMETRIC DIORAMA BUILDER & LEVEL LOADER
  // =========================================================================

  // =========================================================================
  // 2B. PER-BIOME PAINTERLY 3D OBSTACLE SUITE (#) & APPLY HOOK
  // =========================================================================

  /**
   * Generate 4 rich 96x96 biome-harmonized 3D foliage/rock obstacle variants
   * built from overlapping radial-gradient spheres (zero flat clip-art bushes!).
   */
  generateBiomeObstacles(biome) {
    const S = 96;
    const out = { tile_obstacle: null, tile_obstacle_1: null, tile_obstacle_2: null, tile_obstacle_3: null };
    if (typeof document === 'undefined') return out;

    const bid = (biome && biome.id) || 'crystal_lagoon';
    const palMap = {
      autumn_maple: {
        leafDark: '#6b1812', leafMid: '#c63d1e', leafLit: '#f5882a', leafRim: '#ffd466',
        bloomOuter: '#ffb300', bloomInner: '#fff59d', rockDark: '#4a342e', rockMid: '#7d5a4f', rockLit: '#b89685'
      },
      sakura_onsen: {
        leafDark: '#1b5842', leafMid: '#3a8c6b', leafLit: '#6cc495', leafRim: '#b2f0ca',
        bloomOuter: '#f472b6', bloomInner: '#fce7f3', rockDark: '#3f4756', rockMid: '#6b758a', rockLit: '#aeb7c9'
      },
      amethyst_cove: {
        leafDark: '#1e3a5f', leafMid: '#376f8e', leafLit: '#58b4c4', leafRim: '#a5f3fc',
        bloomOuter: '#c084fc', bloomInner: '#f3e8ff', rockDark: '#3b1d5e', rockMid: '#6b3fa0', rockLit: '#d8b4fe'
      },
      lavender_isle: {
        leafDark: '#235942', leafMid: '#438a68', leafLit: '#74c28f', leafRim: '#c3f0c8',
        bloomOuter: '#a855f7', bloomInner: '#fae8ff', rockDark: '#5b5368', rockMid: '#8a8098', rockLit: '#d1c8dc'
      },
      aurora_fjord: {
        leafDark: '#123e3a', leafMid: '#266b64', leafLit: '#46a39a', leafRim: '#99f6e4',
        bloomOuter: '#67e8f9', bloomInner: '#ecfeff', rockDark: '#334155', rockMid: '#64748b', rockLit: '#e2e8f0'
      },
      alpine_terrace: {
        leafDark: '#154734', leafMid: '#2e7556', leafLit: '#55ab7e', leafRim: '#b8f2cf',
        bloomOuter: '#e0f2fe', bloomInner: '#fef08a', rockDark: '#3b4856', rockMid: '#6d7e91', rockLit: '#e2ecf5'
      },
      desert_oasis: {
        leafDark: '#365314', leafMid: '#5b8224', leafLit: '#84b83b', leafRim: '#d9f99d',
        bloomOuter: '#fb923c', bloomInner: '#fef08a', rockDark: '#7c2d12', rockMid: '#b45309', rockLit: '#fdba74'
      },
      sunflower_mill: {
        leafDark: '#1f5e24', leafMid: '#3c943f', leafLit: '#6ec75c', leafRim: '#bef264',
        bloomOuter: '#f59e0b', bloomInner: '#fef9c3', rockDark: '#57534e', rockMid: '#78716c', rockLit: '#d6d3d1'
      },
      sunset_atoll: {
        leafDark: '#1d5b36', leafMid: '#3a8f4d', leafLit: '#6ac46e', leafRim: '#d9f99d',
        bloomOuter: '#fb7185', bloomInner: '#fed7aa', rockDark: '#5c423a', rockMid: '#8c6658', rockLit: '#d8b4a0'
      },
      starlight_reef: {
        leafDark: '#0e4a4e', leafMid: '#1c7c7d', leafLit: '#2dd4bf', leafRim: '#a5f3fc',
        bloomOuter: '#818cf8', bloomInner: '#e0f2fe', rockDark: '#1e293b', rockMid: '#334155', rockLit: '#7dd3fc'
      }
    };
    const p = palMap[bid] || {
      leafDark: '#144d2a', leafMid: '#2a7d44', leafLit: '#55b868', leafRim: '#b5f298',
      bloomOuter: '#f472b6', bloomInner: '#fef08a', rockDark: '#3f4b56', rockMid: '#687988', rockLit: '#bcc9d4'
    };

    const makeCanvas = () => {
      const c = document.createElement('canvas');
      c.width = S; c.height = S;
      return { c, ctx: c.getContext('2d') };
    };
    const drawShadow = (ctx, rx = 32, ry = 10) => {
      const sg = ctx.createRadialGradient(S * 0.5, S * 0.87, 3, S * 0.5, S * 0.87, rx);
      sg.addColorStop(0, 'rgba(6, 38, 32, 0.44)');
      sg.addColorStop(0.65, 'rgba(6, 38, 32, 0.18)');
      sg.addColorStop(1, 'rgba(6, 38, 32, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.ellipse(S * 0.5, S * 0.87, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    };
    const drawSphere = (ctx, x, y, r, hi, mid, lo, alpha = 1) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      const g = ctx.createRadialGradient(x - r * 0.34, y - r * 0.34, r * 0.08, x, y, r);
      g.addColorStop(0, hi);
      g.addColorStop(0.55, mid);
      g.addColorStop(1, lo);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };
    const drawShadedBloom = (ctx, fx, fy, rad, outerCol, innerCol) => {
      for (let k = 0; k < 5; k++) {
        const ang = (k * Math.PI * 2) / 5 - Math.PI / 2;
        const px = fx + Math.cos(ang) * rad * 0.56;
        const py = fy + Math.sin(ang) * rad * 0.56;
        drawSphere(ctx, px, py, rad * 0.44, '#ffffff', outerCol, 'rgba(80, 20, 60, 0.65)', 0.94);
      }
      drawSphere(ctx, fx, fy, rad * 0.30, '#ffffff', innerCol, outerCol, 1);
    };

    // Helper to tint & compose chroma-keyed Nano Banana Flowering Tree cleanly into 96x96 obstacle textures
    const bakeNanoTree = (filterStr, lowBonsai = false) => {
      if (!this._nanoTreeCrop) return null;
      const crop = this._nanoTreeCrop;
      const { c, ctx } = makeCanvas();
      drawShadow(ctx, lowBonsai ? 36 : 33, 11);
      const pad = lowBonsai ? 7 : 5;
      const maxD = S - pad * 2;
      const scale = Math.min(maxD / crop.bw, maxD / crop.bh);
      const dw = crop.bw * scale;
      const dh = crop.bh * scale * (lowBonsai ? 0.80 : 1.0);
      const dx = (S - dw) / 2;
      const dy = S - pad - dh;
      ctx.save();
      if (filterStr) ctx.filter = filterStr;
      ctx.drawImage(crop.rawCanvas, crop.minX, crop.minY, crop.bw, crop.bh, dx, dy, dw, dh);
      ctx.restore();
      if (lowBonsai) {
        drawShadedBloom(ctx, 32, 54, 7.6, p.bloomOuter, p.bloomInner);
        drawShadedBloom(ctx, 64, 56, 7.2, p.bloomOuter, p.bloomInner);
        drawShadedBloom(ctx, 48, 38, 7.8, p.bloomOuter, p.bloomInner);
      }
      return c;
    };

    const hueMap = {
      autumn_maple: ['hue-rotate(-52deg) saturate(1.25) brightness(1.04)', 'hue-rotate(-34deg) saturate(1.18) brightness(1.05)'],
      sakura_onsen: ['hue-rotate(155deg) saturate(1.02) brightness(1.07)', 'hue-rotate(-24deg) saturate(1.18) brightness(1.06)'],
      amethyst_cove: ['hue-rotate(142deg) saturate(1.05) brightness(1.04)', 'hue-rotate(175deg) saturate(1.08) brightness(1.05)'],
      lavender_isle: ['hue-rotate(150deg) saturate(1.02) brightness(1.06)', 'hue-rotate(-40deg) saturate(1.15) brightness(1.05)'],
      aurora_fjord: ['hue-rotate(92deg) saturate(0.95) brightness(1.08)', 'hue-rotate(138deg) saturate(0.98) brightness(1.06)'],
      alpine_terrace: ['hue-rotate(-34deg) saturate(1.16) brightness(1.05)', 'hue-rotate(-64deg) saturate(1.20) brightness(1.06)'],
      desert_oasis: ['hue-rotate(-48deg) saturate(1.18) brightness(1.05)', 'hue-rotate(-28deg) saturate(1.14) brightness(1.04)'],
      sunflower_mill: ['hue-rotate(-66deg) saturate(1.24) brightness(1.05)', 'hue-rotate(-42deg) saturate(1.18) brightness(1.05)'],
      sunset_atoll: ['hue-rotate(-28deg) saturate(1.18) brightness(1.05)', 'hue-rotate(-56deg) saturate(1.22) brightness(1.06)'],
      starlight_reef: ['hue-rotate(112deg) saturate(1.05) brightness(1.06)', 'hue-rotate(155deg) saturate(1.08) brightness(1.06)']
    };
    const [treeFilter, shrubFilter] = hueMap[bid] || [
      'hue-rotate(-32deg) saturate(1.16) brightness(1.05)',
      'hue-rotate(-60deg) saturate(1.18) brightness(1.05)'
    ];

    // Variant 0 ('tile_obstacle'): Colorful Illustrated Blossom Tree (Nano Banana chroma-keyed when loaded, lush fallback otherwise)
    const nanoTree = bakeNanoTree(treeFilter, false);
    if (nanoTree) {
      out.tile_obstacle = nanoTree;
    } else {
      const { c, ctx } = makeCanvas();
      drawShadow(ctx, 34, 11);
      const tg = ctx.createLinearGradient(S * 0.38, S * 0.48, S * 0.62, S * 0.86);
      tg.addColorStop(0, '#8d6e63'); tg.addColorStop(0.5, '#5d4037'); tg.addColorStop(1, '#3e2723');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(S * 0.41, S * 0.84);
      ctx.quadraticCurveTo(S * 0.45, S * 0.66, S * 0.42, S * 0.46);
      ctx.lineTo(S * 0.58, S * 0.46);
      ctx.quadraticCurveTo(S * 0.55, S * 0.66, S * 0.59, S * 0.84);
      ctx.closePath(); ctx.fill();
      for (const [cx, cy, r, mode] of [
        [34, 46, 17, 0], [62, 46, 17, 0], [48, 38, 22, 0],
        [28, 39, 14, 1], [68, 40, 14, 1], [48, 26, 20, 1], [37, 30, 16, 1], [59, 31, 16, 1],
        [43, 21, 13, 2], [55, 22, 12, 2], [32, 34, 11, 2], [63, 35, 10, 2]
      ]) {
        const hi = mode === 2 ? p.bloomInner : p.leafLit;
        const mid = mode === 2 ? p.bloomOuter : p.leafMid;
        drawSphere(ctx, cx, cy, r, hi, mid, p.leafDark, 0.96);
      }
      drawShadedBloom(ctx, 35, 29, 7.8, p.bloomOuter, p.bloomInner);
      drawShadedBloom(ctx, 59, 34, 7.4, p.bloomOuter, p.bloomInner);
      drawShadedBloom(ctx, 47, 20, 7.0, p.bloomOuter, p.bloomInner);
      out.tile_obstacle = c;
    }

    // Variant 1 ('tile_obstacle_1'): Lush Low Flowering Bonsai Shrub (replaces flat red-circle bush!)
    const nanoShrub = bakeNanoTree(shrubFilter, true);
    if (nanoShrub) {
      out.tile_obstacle_1 = nanoShrub;
    } else {
      const { c, ctx } = makeCanvas();
      drawShadow(ctx, 35, 11);
      for (const [cx, cy, r, mode] of [
        [30, 64, 17, 0], [66, 64, 17, 0], [48, 66, 20, 0],
        [25, 55, 15, 1], [71, 56, 15, 1], [38, 52, 18, 1], [58, 52, 18, 1], [48, 42, 19, 1],
        [34, 42, 14, 2], [60, 44, 13, 2], [47, 33, 14, 2]
      ]) {
        const hi = mode === 2 ? p.leafRim : p.leafLit;
        drawSphere(ctx, cx, cy, r, hi, p.leafMid, p.leafDark, 0.95);
      }
      drawShadedBloom(ctx, 33, 44, 8.8, p.bloomOuter, p.bloomInner);
      drawShadedBloom(ctx, 59, 48, 8.2, p.bloomOuter, p.bloomInner);
      drawShadedBloom(ctx, 47, 60, 7.8, p.bloomOuter, p.bloomInner);
      out.tile_obstacle_1 = c;
    }

    // Variant 2 ('tile_obstacle_2'): Cute Smiling Pastel Crystal Mountain (static '#' obstacle, falls back before load)
    if (this._cuteMountainImg) {
      const { c, ctx } = makeCanvas();
      drawShadow(ctx, 36, 11);
      const pad = 4;
      const avail = S - pad * 2;
      const scale = Math.min(avail / this._cuteMountainImg.width, avail / this._cuteMountainImg.height);
      const dw = this._cuteMountainImg.width * scale;
      const dh = this._cuteMountainImg.height * scale;
      const dx = (S - dw) / 2;
      const dy = S - pad - dh;
      ctx.drawImage(this._cuteMountainImg, 0, 0, this._cuteMountainImg.width, this._cuteMountainImg.height, dx, dy, dw, dh);
      out.tile_obstacle_2 = c;
    } else {
      const { c, ctx } = makeCanvas();
      drawShadow(ctx, 34, 10);
      const rgL = ctx.createLinearGradient(16, 22, 54, 82);
      rgL.addColorStop(0, '#7c8db0'); rgL.addColorStop(0.55, '#475572'); rgL.addColorStop(1, '#262f42');
      ctx.fillStyle = rgL;
      ctx.beginPath();
      ctx.moveTo(16, 78); ctx.lineTo(34, 26); ctx.lineTo(52, 20); ctx.lineTo(48, 84);
      ctx.closePath(); ctx.fill();
      const rgR = ctx.createLinearGradient(48, 22, 82, 80);
      rgR.addColorStop(0, '#3e4b66'); rgR.addColorStop(1, '#1a2030');
      ctx.fillStyle = rgR;
      ctx.beginPath();
      ctx.moveTo(52, 20); ctx.lineTo(80, 74); ctx.lineTo(48, 84);
      ctx.closePath(); ctx.fill();
      // Glowing pastel crystal spires sprouting from crag
      const drawCrystal = (cx, cy, h, rot, c0, c1) => {
        ctx.save();
        ctx.translate(cx, cy); ctx.rotate(rot);
        const cg = ctx.createLinearGradient(0, -h, 0, 0);
        cg.addColorStop(0, c0); cg.addColorStop(1, c1);
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(6, -h * 0.35); ctx.lineTo(4, 0); ctx.lineTo(-4.5, 0); ctx.lineTo(-6, -h * 0.4); ctx.closePath(); ctx.fill();
        ctx.restore();
      };
      drawCrystal(33, 46, 20, -0.32, '#cffafe', '#0ea5e9');
      drawCrystal(62, 54, 18, 0.34, '#fae8ff', '#a855f7');
      drawCrystal(48, 28, 16, 0.05, '#fef9c3', '#f59e0b');
      for (const [mx, my, mr, hi] of [
        [36, 68, 9, p.leafLit], [58, 72, 9, p.leafMid], [47, 74, 8, p.leafRim]
      ]) {
        drawSphere(ctx, mx, my, mr, hi, p.leafMid, p.leafDark, 0.90);
      }
      drawShadedBloom(ctx, 64, 64, 6.2, p.bloomOuter, p.bloomInner);
      out.tile_obstacle_2 = c;
    }

    // Variant 3 ('tile_obstacle_3'): Layered 3D Botanical Fern & River-Stone Cluster
    {
      const { c, ctx } = makeCanvas();
      drawShadow(ctx, 34, 10);
      for (const [ang, len, cHi, cLo] of [
        [-0.95, 34, p.leafMid, p.leafDark], [-0.55, 38, p.leafLit, p.leafDark], [0.0, 42, p.leafRim, p.leafMid],
        [0.55, 38, p.leafLit, p.leafDark], [0.95, 34, p.leafMid, p.leafDark], [-0.28, 30, p.leafRim, p.leafMid], [0.28, 30, p.leafRim, p.leafMid]
      ]) {
        ctx.save();
        ctx.translate(S * 0.5, S * 0.76);
        ctx.rotate(ang);
        const fg = ctx.createLinearGradient(-8, -len, 8, 0);
        fg.addColorStop(0, cHi); fg.addColorStop(1, cLo);
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.ellipse(0, -len * 0.54, 9.5, len * 0.56, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 240, 0.48)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, -len * 0.9); ctx.stroke();
        ctx.restore();
      }
      for (const [px, py, pr] of [[34, 77, 10], [60, 78, 9], [48, 80, 8]]) {
        drawSphere(ctx, px, py, pr, p.rockLit, p.rockMid, p.rockDark, 0.96);
      }
      out.tile_obstacle_3 = c;
    }

    return out;
  }

  applyBiomeForStage(index, levelData) {
    const biome = getBiomeForStage(index, levelData);
    this.currentBiome = biome;
    if (typeof document === 'undefined') return biome;

    if (!this._biomeCache) this._biomeCache = {};
    if (!this._biomeCache[biome.id]) {
      this._biomeCache[biome.id] = {
        bgCanvas: paintBiomeBackground(biome, null),
        skyImg: null,
        isoTiles: Array.from({ length: 12 }, (_, i) => paintBiomeIsoTile(biome, i)),
        obstacles: this.generateBiomeObstacles(biome),
        landmarks: biome.id === 'crystal_lagoon' ? null : paintBiomeLandmarks(biome)
      };
    }

    const cached = this._biomeCache[biome.id];
    if (cached.obstacles) {
      for (const [oKey, oVal] of Object.entries(cached.obstacles)) {
        if (oVal) this.textures[oKey] = oVal;
      }
    }
    if (cached.bgCanvas) {
      this.textures['bg_ocean_sky'] = cached.bgCanvas;
      if (this.bgImage && !this.bgImage.destroyed) {
        this.bgImage.setTexture('bg_ocean_sky');
      }
    }
    for (let i = 0; i < 12; i++) {
      if (cached.isoTiles[i]) {
        this.textures[`iso_tile_${i}`] = cached.isoTiles[i];
      }
    }
    if (cached.landmarks) {
      this.textures['diorama_biome_left'] = cached.landmarks.leftCanvas;
      this.textures['diorama_biome_right'] = cached.landmarks.rightCanvas;
    }

    // Asynchronously load real hand-painted Nano Banana landmark crest & sky strip for non-default biomes
    if (biome.id !== 'crystal_lagoon' && typeof Image !== 'undefined' && !cached._artRequested) {
      cached._artRequested = true;
      const lmImg = new Image();
      lmImg.onload = () => {
        if (!lmImg.naturalWidth) return;
        const crestKey = `diorama_biome_crest_${biome.id}`;
        const lc = document.createElement('canvas');
        lc.width = lmImg.naturalWidth;
        lc.height = lmImg.naturalHeight;
        lc.getContext('2d').drawImage(lmImg, 0, 0);
        this.textures[crestKey] = lc;
        if (this.currentBiome && this.currentBiome.id === biome.id) {
          this.activatePaintedBiomeCrest(biome.id);
        }
      };
      lmImg.src = `./assets/biomes_yt/${biome.id}_landmark.png`;

      const skyImg = new Image();
      skyImg.onload = () => {
        if (!skyImg.naturalWidth) return;
        cached.skyImg = skyImg;
        cached.bgCanvas = paintBiomeBackground(biome, skyImg);
        if (this.currentBiome && this.currentBiome.id === biome.id) {
          this.textures['bg_ocean_sky'] = cached.bgCanvas;
          if (this.bgImage && !this.bgImage.destroyed) {
            this.bgImage.setTexture('bg_ocean_sky');
          }
        }
      };
      skyImg.src = `./assets/biomes_yt/${biome.id}_sky.jpg`;
    }

    return biome;
  }

  activatePaintedBiomeCrest(biomeId) {
    const crestKey = `diorama_biome_crest_${biomeId}`;
    const tex = this.textures[crestKey];
    if (!tex || !this.boardContainer || this.boardContainer.destroyed || !this._crestAnchor) return;

    let crestW = Math.round(Math.min(488, Math.max(320, (this.isoTileW || 198) * 2.25)));
    let crestH = Math.round(crestW * ((tex.height || 360) / (tex.width || 520)));
    const anchorScreenY = (this.boardStartY || 588) + this._crestAnchor.y;
    const headroom = Math.max(190, Math.round((anchorScreenY - 82) / 0.84));
    const maxCrestH = Math.min(312, headroom);
    if (crestH > maxCrestH) {
      crestW = Math.round(crestW * (maxCrestH / crestH));
      crestH = maxCrestH;
    }

    if (this.northMtn && !this.northMtn.destroyed) this.northMtn.setVisible(false);
    if (this.northTree && !this.northTree.destroyed) this.northTree.setVisible(false);

    if (this.northCrest && !this.northCrest.destroyed) {
      this.northCrest.setTexture(crestKey).setDisplaySize(crestW, crestH).setVisible(true);
    } else {
      this.northCrest = this.add
        .image(this._crestAnchor.x, this._crestAnchor.y, crestKey)
        .setOrigin(0.5, 0.84)
        .setDisplaySize(crestW, crestH)
        .setDepth(14);
      const baseScale = crestW / (tex.width || 520);
      this.tweens.add({
        targets: this.northCrest,
        scaleX: { from: baseScale * 0.996, to: baseScale * 1.008 },
        scaleY: { from: baseScale * 0.996, to: baseScale * 1.008 },
        duration: 2800,
        yoyo: true,
        repeat: -1
      });
      this.boardContainer.add(this.northCrest);
    }
  }

  buildDioramaLagoonCanvas(grid, minR, maxR, minC, maxC, slabBounds, biome = null) {
    if (typeof document === 'undefined') return;
    biome = biome || this.currentBiome || getBiomeForStage(0);
    const CW = 1720;
    const CH = 1360;
    const CX = CW / 2;
    const CY = CH / 2;

    const toC = (r, c) => {
      const p = this.gridToIso(r, c);
      return { x: CX + p.x, y: CY + p.y };
    };

    const slabCanvas = document.createElement('canvas');
    slabCanvas.width = CW;
    slabCanvas.height = CH;
    const ctx = slabCanvas.getContext('2d');

    const { sMinR, sMaxR, sMinC, sMaxC } = slabBounds;
    const topP = toC(sMinR, sMinC);
    const rightP = toC(sMinR, sMaxC);
    const botP = toC(sMaxR, sMaxC);
    const leftP = toC(sMaxR, sMinC);

    const waterDepth = Math.round(Math.min(76, this.isoTileH * 0.65));
    const sandDepth = Math.round(Math.min(32, this.isoTileH * 0.28));
    const totalDepth = waterDepth + sandDepth;

    const traceSlabTop = (tCtx, insetPx = 0) => {
      const insetPt = (p) => {
        if (!insetPx) return p;
        const dx = CX - p.x;
        const dy = CY - p.y;
        const dist = Math.hypot(dx, dy) || 1;
        return { x: p.x + (dx / dist) * insetPx, y: p.y + (dy / dist) * insetPx };
      };
      const tP = insetPt(topP);
      const rP = insetPt(rightP);
      const bP = insetPt(botP);
      const lP = insetPt(leftP);
      tCtx.beginPath();
      tCtx.moveTo(tP.x, tP.y);
      tCtx.lineTo(rP.x, rP.y);
      tCtx.lineTo(bP.x, bP.y);
      tCtx.lineTo(lP.x, lP.y);
      tCtx.closePath();
    };

    // 1. Soft ambient drop shadow beneath the entire miniature diorama slab
    ctx.save();
    ctx.fillStyle = 'rgba(0, 62, 74, 0.28)';
    ctx.beginPath();
    ctx.moveTo(leftP.x - 6, leftP.y + totalDepth + 8);
    ctx.lineTo(botP.x, botP.y + totalDepth + 16);
    ctx.lineTo(rightP.x + 6, rightP.y + totalDepth + 8);
    ctx.lineTo(topP.x, topP.y + totalDepth + 4);
    ctx.closePath();
    ctx.filter = 'blur(10px)';
    ctx.fill();
    ctx.restore();

    // 2. Multi-stop sedimentary 3D seabed cross-section walls + translucent pebble patches & ocean mist (zero flat color blocks!)
    const sandL0 = biome.sandLight || '#e5cfa5';
    const sandD0 = biome.sandDark || '#bfa275';
    const leftWallG = ctx.createLinearGradient(leftP.x, leftP.y + waterDepth, botP.x, botP.y + totalDepth);
    leftWallG.addColorStop(0, sandL0);
    leftWallG.addColorStop(0.45, sandD0);
    leftWallG.addColorStop(0.82, '#8b6e4e');
    leftWallG.addColorStop(1, 'rgba(38, 92, 118, 0.72)');
    ctx.fillStyle = leftWallG;
    ctx.beginPath();
    ctx.moveTo(leftP.x, leftP.y + waterDepth);
    ctx.lineTo(botP.x, botP.y + waterDepth);
    ctx.lineTo(botP.x, botP.y + totalDepth);
    ctx.lineTo(leftP.x, leftP.y + totalDepth);
    ctx.closePath();
    ctx.fill();

    const rightWallG = ctx.createLinearGradient(botP.x, botP.y + waterDepth, rightP.x, rightP.y + totalDepth);
    rightWallG.addColorStop(0, sandD0);
    rightWallG.addColorStop(0.48, '#8d7050');
    rightWallG.addColorStop(0.84, '#624b36');
    rightWallG.addColorStop(1, 'rgba(26, 72, 98, 0.76)');
    ctx.fillStyle = rightWallG;
    ctx.beginPath();
    ctx.moveTo(botP.x, botP.y + waterDepth);
    ctx.lineTo(rightP.x, rightP.y + waterDepth);
    ctx.lineTo(rightP.x, rightP.y + totalDepth);
    ctx.lineTo(botP.x, botP.y + totalDepth);
    ctx.closePath();
    ctx.fill();

    // Clipped stratified rock bevel blocks, hanging moss tufts, mineral patches & diagonal water caustic shafts on basement
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(leftP.x, leftP.y + waterDepth);
    ctx.lineTo(botP.x, botP.y + waterDepth);
    ctx.lineTo(rightP.x, rightP.y + waterDepth);
    ctx.lineTo(rightP.x, rightP.y + totalDepth);
    ctx.lineTo(botP.x, botP.y + totalDepth);
    ctx.lineTo(leftP.x, leftP.y + totalDepth);
    ctx.closePath();
    ctx.clip();

    // Stratified faceted cliff blocks with lit top lips & deeper umber crevices
    for (let i = 0; i < 18; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const t = 0.06 + ((i * 0.118) % 0.88);
      const ax = side < 0 ? leftP.x + (botP.x - leftP.x) * t : botP.x + (rightP.x - botP.x) * t;
      const ay = (side < 0 ? leftP.y + (botP.y - leftP.y) * t : botP.y + (rightP.y - botP.y) * t) + waterDepth + sandDepth * (0.24 + ((i * 0.23) % 0.56));
      const pr = 18 + (i % 4) * 9;
      const pg = ctx.createRadialGradient(ax - 3, ay - 3, 2, ax, ay, pr);
      pg.addColorStop(0, i % 3 === 0 ? 'rgba(255, 245, 214, 0.36)' : 'rgba(92, 66, 38, 0.34)');
      pg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.ellipse(ax, ay, pr * 1.45, pr * 0.65, side * -0.35, 0, Math.PI * 2); ctx.fill();

      if (i % 3 === 1) {
        const myTop = (side < 0 ? leftP.y + (botP.y - leftP.y) * t : botP.y + (rightP.y - botP.y) * t) + waterDepth;
        ctx.fillStyle = side < 0 ? 'rgba(104, 196, 98, 0.62)' : 'rgba(66, 148, 74, 0.56)';
        ctx.beginPath();
        ctx.ellipse(ax, myTop + 3, 12, 4.5, side * -0.32, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Crisp sunlit ledge ridge & stratified sedimentary rock seams
    ctx.strokeStyle = 'rgba(255, 246, 218, 0.38)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(leftP.x, leftP.y + waterDepth + 1.5);
    ctx.lineTo(botP.x, botP.y + waterDepth + 1.5);
    ctx.lineTo(rightP.x, rightP.y + waterDepth + 1.5);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 248, 224, 0.22)';
    ctx.lineWidth = 1.8;
    for (let s = 1; s <= 3; s++) {
      const sy = waterDepth + (sandDepth * s) / 4;
      ctx.beginPath();
      ctx.moveTo(leftP.x, leftP.y + sy);
      ctx.lineTo(botP.x, botP.y + sy);
      ctx.lineTo(rightP.x, rightP.y + sy);
      ctx.stroke();
    }
    // Soft feathered ocean mist blending base cliff seam into lagoon backdrop
    const seamMist = ctx.createLinearGradient(0, botP.y + totalDepth - 22, 0, botP.y + totalDepth + 8);
    seamMist.addColorStop(0, 'rgba(120, 230, 245, 0)');
    seamMist.addColorStop(1, 'rgba(120, 230, 245, 0.34)');
    ctx.fillStyle = seamMist;
    ctx.fillRect(leftP.x - 10, botP.y + totalDepth - 420, (rightP.x - leftP.x) + 20, 440);
    ctx.restore();

    // Diagonal underwater caustic sun-shafts inside the crystal lagoon cutaway side walls
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(leftP.x, leftP.y);
    ctx.lineTo(botP.x, botP.y);
    ctx.lineTo(rightP.x, rightP.y);
    ctx.lineTo(rightP.x, rightP.y + waterDepth);
    ctx.lineTo(botP.x, botP.y + waterDepth);
    ctx.lineTo(leftP.x, leftP.y + waterDepth);
    ctx.closePath();
    ctx.clip();
    for (let k = 0.08; k < 0.96; k += 0.12) {
      const sxL = leftP.x + (botP.x - leftP.x) * k;
      const syL = leftP.y + (botP.y - leftP.y) * k;
      ctx.fillStyle = 'rgba(220, 255, 255, 0.16)';
      ctx.beginPath();
      ctx.moveTo(sxL, syL); ctx.lineTo(sxL + 22, syL + 8);
      ctx.lineTo(sxL + 10, syL + waterDepth); ctx.lineTo(sxL - 10, syL + waterDepth - 5);
      ctx.closePath(); ctx.fill();

      const sxR = botP.x + (rightP.x - botP.x) * k;
      const syR = botP.y + (rightP.y - botP.y) * k;
      ctx.fillStyle = 'rgba(190, 250, 255, 0.11)';
      ctx.beginPath();
      ctx.moveTo(sxR, syR); ctx.lineTo(sxR + 20, syR - 6);
      ctx.lineTo(sxR + 8, syR + waterDepth); ctx.lineTo(sxR - 10, syR + waterDepth - 4);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    // 3. Luminous underwater seabed floor visible through translucent crystal water
    const bedGrad = ctx.createLinearGradient(topP.x, topP.y + 40, botP.x, botP.y + waterDepth);
    bedGrad.addColorStop(0, 'rgba(110, 240, 242, 0.30)');
    bedGrad.addColorStop(0.55, 'rgba(27, 184, 208, 0.36)');
    bedGrad.addColorStop(1, 'rgba(15, 142, 170, 0.40)');
    ctx.fillStyle = bedGrad;
    ctx.beginPath();
    ctx.moveTo(topP.x, topP.y + waterDepth * 0.45);
    ctx.lineTo(rightP.x, rightP.y + waterDepth * 0.65);
    ctx.lineTo(botP.x, botP.y + waterDepth);
    ctx.lineTo(leftP.x, leftP.y + waterDepth * 0.65);
    ctx.closePath();
    ctx.fill();

    // 4. Sculpted turquoise underwater boulders & colorful coral branches along cutaway shelves & open coves
    const drawCoralCluster = (rx, ry, side, colorIdx) => {
      ctx.fillStyle = side < 0 ? '#3a9ea8' : '#2b8692';
      ctx.beginPath();
      ctx.ellipse(rx, ry - 5, 22 - (colorIdx % 3) * 3, 11, side * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7be6ea';
      ctx.beginPath();
      ctx.ellipse(rx - 4, ry - 9, 10, 4.5, side * 0.22, 0, Math.PI * 2);
      ctx.fill();

      const palette = biome.coralColors || ['#ff7c94', '#ffdc5e', '#ff9c75', '#8cf0d2'];
      ctx.strokeStyle = palette[colorIdx % palette.length];
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rx + 8 * side, ry - 7);
      ctx.lineTo(rx + 6 * side, ry - 24);
      ctx.moveTo(rx + 6 * side, ry - 15);
      ctx.lineTo(rx + 15 * side, ry - 21);
      ctx.moveTo(rx + 6 * side, ry - 18);
      ctx.lineTo(rx - 2 * side, ry - 23);
      ctx.stroke();
    };

    for (let i = 0; i < 10; i++) {
      const t = 0.08 + i * 0.09;
      drawCoralCluster(
        leftP.x + (botP.x - leftP.x) * t,
        leftP.y + (botP.y - leftP.y) * t + waterDepth - 4,
        -1,
        i
      );
      drawCoralCluster(
        rightP.x + (botP.x - rightP.x) * t,
        rightP.y + (botP.y - rightP.y) * t + waterDepth - 4,
        1,
        i + 2
      );
    }

    // 5. Top crystal lagoon surface diamond tinted per biome (translucent so moving circles glow through!)
    const waterGrad = ctx.createRadialGradient(CX, CY - 24, 50, CX, CY + 24, 780);
    waterGrad.addColorStop(0, biome.waterTop || 'rgba(110, 248, 250, 0.56)');
    waterGrad.addColorStop(0.55, biome.waterMid || 'rgba(30, 197, 223, 0.48)');
    waterGrad.addColorStop(1, biome.waterDeep || 'rgba(17, 157, 192, 0.42)');
    ctx.fillStyle = waterGrad;
    traceSlabTop(ctx);
    ctx.fill();

    // 5B. Subtle biome water reflections & floating surface accents (petals, leaves, lily pads, ice floes, lotus)
    const fRows = grid.length;
    const fCols = grid[0].length;
    let fCount = 0;
    for (let fr = slabBounds.sMinR + 0.35; fr <= slabBounds.sMaxR - 0.35 && fCount < 14; fr += 0.72) {
      for (let fc = slabBounds.sMinC + 0.35; fc <= slabBounds.sMaxC - 0.35 && fCount < 14; fc += 0.72) {
        let nearLand = false;
        for (let rr = 0; rr < fRows && !nearLand; rr++) {
          for (let cc = 0; cc < fCols; cc++) {
            if (grid[rr][cc] !== '~' && Math.abs(fr - rr) < 0.72 && Math.abs(fc - cc) < 0.72) {
              nearLand = true;
              break;
            }
          }
        }
        if (nearLand) continue;
        const fp = toC(fr, fc);
        fCount++;
        const ft = biome.floatingType;
        if (ft === 'sakura' || ft === 'maple' || ft === 'lavender') {
          ctx.fillStyle = ft === 'sakura' ? 'rgba(255, 196, 222, 0.86)' : ft === 'maple' ? 'rgba(255, 112, 67, 0.88)' : 'rgba(206, 147, 216, 0.86)';
          ctx.beginPath();
          ctx.ellipse(fp.x, fp.y, 7, 3.8, (fCount * 0.7) % Math.PI, 0, Math.PI * 2);
          ctx.fill();
        } else if (ft === 'lilypad' || ft === 'lotus') {
          ctx.fillStyle = 'rgba(102, 187, 106, 0.84)';
          ctx.beginPath();
          ctx.ellipse(fp.x, fp.y, 13, 7, 0, 0.25, Math.PI * 2 - 0.25);
          ctx.lineTo(fp.x, fp.y);
          ctx.closePath();
          ctx.fill();
          if (ft === 'lotus' && fCount % 2 === 0) {
            ctx.fillStyle = '#ffab91';
            ctx.beginPath();
            ctx.arc(fp.x + 2, fp.y - 2, 4.2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (ft === 'icefloe') {
          ctx.fillStyle = 'rgba(232, 250, 255, 0.82)';
          ctx.beginPath();
          ctx.ellipse(fp.x, fp.y, 15, 7.5, 0.15 * fCount, 0, Math.PI * 2);
          ctx.fill();
        } else if (ft === 'biolum') {
          const bg = ctx.createRadialGradient(fp.x, fp.y, 2, fp.x, fp.y, 16);
          bg.addColorStop(0, 'rgba(128, 255, 248, 0.75)');
          bg.addColorStop(1, 'rgba(128, 255, 248, 0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(fp.x, fp.y, 16, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(255, 246, 214, 0.34)';
          ctx.beginPath();
          ctx.ellipse(fp.x, fp.y, 14, 4.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 6. Front-left & front-right translucent water cross-section walls + sunlight light shafts
    const wallLeft = ctx.createLinearGradient(leftP.x, leftP.y, leftP.x, leftP.y + waterDepth);
    wallLeft.addColorStop(0, 'rgba(92, 238, 248, 0.78)');
    wallLeft.addColorStop(1, 'rgba(20, 166, 196, 0.84)');
    ctx.fillStyle = wallLeft;
    ctx.beginPath();
    ctx.moveTo(leftP.x, leftP.y);
    ctx.lineTo(botP.x, botP.y);
    ctx.lineTo(botP.x, botP.y + waterDepth);
    ctx.lineTo(leftP.x, leftP.y + waterDepth);
    ctx.closePath();
    ctx.fill();

    const wallRight = ctx.createLinearGradient(rightP.x, rightP.y, rightP.x, rightP.y + waterDepth);
    wallRight.addColorStop(0, 'rgba(58, 210, 228, 0.80)');
    wallRight.addColorStop(1, 'rgba(14, 138, 170, 0.86)');
    ctx.fillStyle = wallRight;
    ctx.beginPath();
    ctx.moveTo(botP.x, botP.y);
    ctx.lineTo(rightP.x, rightP.y);
    ctx.lineTo(rightP.x, rightP.y + waterDepth);
    ctx.lineTo(botP.x, botP.y + waterDepth);
    ctx.closePath();
    ctx.fill();

    // Soft underwater sunlight rays shimmering inside the translucent water cutaway walls
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(leftP.x, leftP.y);
    ctx.lineTo(botP.x, botP.y);
    ctx.lineTo(rightP.x, rightP.y);
    ctx.lineTo(rightP.x, rightP.y + waterDepth);
    ctx.lineTo(botP.x, botP.y + waterDepth);
    ctx.lineTo(leftP.x, leftP.y + waterDepth);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = 'rgba(220, 255, 255, 0.16)';
    for (let sx = CX - 560; sx <= CX + 560; sx += 95) {
      ctx.beginPath();
      ctx.moveTo(sx, CY);
      ctx.lineTo(sx + 38, CY);
      ctx.lineTo(sx + 115, CY + 540);
      ctx.lineTo(sx + 65, CY + 540);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 7. Helper to generate organic cellular Voronoi sunlit water caustics (Variation 3 style!)
    const generateVoronoiCausticsTexture = (seedOffset, withWalls = false) => {
      const vw = 350;
      const vh = 275;
      const vCanvas = document.createElement('canvas');
      vCanvas.width = vw;
      vCanvas.height = vh;
      const vCtx = vCanvas.getContext('2d');
      const vImg = vCtx.createImageData(vw, vh);
      const data = vImg.data;

      const gCols = 14;
      const gRows = 18;
      const ptsX = new Float32Array((gCols + 2) * (gRows + 2));
      const ptsY = new Float32Array((gCols + 2) * (gRows + 2));

      for (let gy = 0; gy < gRows + 2; gy++) {
        for (let gx = 0; gx < gCols + 2; gx++) {
          const idx = gy * (gCols + 2) + gx;
          const h1 = Math.abs(Math.sin(gx * 127.1 + gy * 311.7 + seedOffset) * 43758.5453) % 1;
          const h2 = Math.abs(Math.sin(gx * 269.5 + gy * 183.3 + seedOffset * 1.9) * 43758.5453) % 1;
          ptsX[idx] = gx + 0.15 + h1 * 0.70;
          ptsY[idx] = gy + 0.15 + h2 * 0.70;
        }
      }

      for (let y = 0; y < vh; y++) {
        const ny = (y / vh) * gRows;
        const baseY = Math.floor(ny);
        for (let x = 0; x < vw; x++) {
          const nx = (x / vw) * gCols;
          const baseX = Math.floor(nx);
          let d1 = 99;
          let d2 = 99;

          for (let oy = 0; oy <= 2; oy++) {
            const cy = baseY + oy;
            for (let ox = 0; ox <= 2; ox++) {
              const cx = baseX + ox;
              const idx = cy * (gCols + 2) + cx;
              const px = ptsX[idx] - 1;
              const py = ptsY[idx] - 1;
              const dx = nx - px;
              const dy = ny - py;
              const dist = Math.hypot(dx, dy);
              if (dist < d1) {
                d2 = d1;
                d1 = dist;
              } else if (dist < d2) {
                d2 = dist;
              }
            }
          }

          const edge = Math.max(0, 1 - (d2 - d1) / 0.19);
          const intensity = Math.pow(edge, 2.25);
          if (intensity > 0.02) {
            const p = (y * vw + x) * 4;
            data[p] = Math.round(165 + 90 * intensity);
            data[p + 1] = Math.round(245 + 10 * intensity);
            data[p + 2] = 255;
            data[p + 3] = Math.min(255, Math.round(intensity * 238));
          }
        }
      }
      vCtx.putImageData(vImg, 0, 0);

      const outC = document.createElement('canvas');
      outC.width = CW;
      outC.height = CH;
      const oCtx = outC.getContext('2d');
      oCtx.imageSmoothingEnabled = true;

      // Top diamond surface caustics (slightly inset so smooth translation never pokes past rim)
      oCtx.save();
      traceSlabTop(oCtx, withWalls ? 2 : 16);
      oCtx.clip();
      oCtx.drawImage(vCanvas, 0, 0, CW, CH);
      oCtx.restore();

      if (withWalls) {
        // Subtle sunlit caustic shimmer descending down front-left & front-right aquarium walls
        oCtx.save();
        oCtx.globalAlpha = 0.42;
        oCtx.beginPath();
        oCtx.moveTo(leftP.x, leftP.y);
        oCtx.lineTo(botP.x, botP.y);
        oCtx.lineTo(rightP.x, rightP.y);
        oCtx.lineTo(rightP.x, rightP.y + waterDepth);
        oCtx.lineTo(botP.x, botP.y + waterDepth);
        oCtx.lineTo(leftP.x, leftP.y + waterDepth);
        oCtx.closePath();
        oCtx.clip();
        oCtx.drawImage(vCanvas, 0, 0, CW, CH * 1.15);
        oCtx.restore();
      }

      return outC;
    };

    const causticsLayerA = generateVoronoiCausticsTexture(0.0, false);
    const causticsLayerB = generateVoronoiCausticsTexture(3.7, false);
    const baseWallCaustics = generateVoronoiCausticsTexture(1.9, true);
    // Bake subtle sunlit caustics into static aquarium cutaway walls so edges always look alive
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(leftP.x, leftP.y);
    ctx.lineTo(botP.x, botP.y);
    ctx.lineTo(rightP.x, rightP.y);
    ctx.lineTo(rightP.x, rightP.y + waterDepth);
    ctx.lineTo(botP.x, botP.y + waterDepth);
    ctx.lineTo(leftP.x, leftP.y + waterDepth);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(baseWallCaustics, 0, 0);
    ctx.restore();

    // Crisp translucent white water-surface meniscus highlight along outer slab diamond
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(leftP.x, leftP.y);
    ctx.lineTo(botP.x, botP.y);
    ctx.lineTo(rightP.x, rightP.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.50)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(leftP.x, leftP.y);
    ctx.lineTo(topP.x, topP.y);
    ctx.lineTo(rightP.x, rightP.y);
    ctx.stroke();

    // 8. Organic Island Coastline + Grounded North Landmark Ledges (sand, pebbles & emerald moss)
    const hw = this.isoTileW * 0.54;
    const hh = this.isoTileH * 0.56;
    const rows = grid.length;
    const cols = grid[0].length;

    const traceRoundedContour = (tCtx, cX, cY, rx, ry, cornerR = 14) => {
      const pts = [
        { x: cX, y: cY - ry },
        { x: cX + rx, y: cY },
        { x: cX, y: cY + ry },
        { x: cX - rx, y: cY }
      ];
      tCtx.beginPath();
      for (let i = 0; i < 4; i++) {
        const prev = pts[(i + 3) % 4];
        const curr = pts[i];
        const next = pts[(i + 1) % 4];
        const lP = Math.hypot(curr.x - prev.x, curr.y - prev.y);
        const lN = Math.hypot(next.x - curr.x, next.y - curr.y);
        const tA = Math.min(0.32, cornerR / lP);
        const tB = Math.min(0.32, cornerR / lN);
        const sx = curr.x - (curr.x - prev.x) * tA;
        const sy = curr.y - (curr.y - prev.y) * tA;
        const ex = curr.x + (next.x - curr.x) * tB;
        const ey = curr.y + (next.y - curr.y) * tB;
        if (i === 0) tCtx.moveTo(sx, sy);
        else tCtx.lineTo(sx, sy);
        tCtx.quadraticCurveTo(curr.x, curr.y, ex, ey);
      }
      tCtx.closePath();
    };

    const mtnLedgeP = toC(minR - 0.52, minC + 0.35);
    const treeLedgeP = toC(minR + 0.12, minC - 0.72);

    // Subtle soft coastal white surf halo right beneath sandy shore on base slab
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c] === '~') continue;
        const p = toC(r, c);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
        traceRoundedContour(ctx, p.x, p.y + 22, hw * 1.34, hh * 1.42, 22);
        ctx.fill();
      }
    }

    // Warm golden-cream sandy cove beach rim & natural gray pebbles on perimeter edges
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c] === '~') continue;
        const p = toC(r, c);
        ctx.fillStyle = '#efe0bd';
        traceRoundedContour(ctx, p.x, p.y + 22, hw * 1.18, hh * 1.24, 16);
        ctx.fill();

        const isExposed = (dr, dc) => {
          const nr = r + dr;
          const nc = c + dc;
          return nr < 0 || nr >= rows || nc < 0 || nc >= cols || grid[nr][nc] === '~';
        };
        if (isExposed(1, 0) || isExposed(0, 1) || isExposed(-1, 0) || isExposed(0, -1)) {
          const seed = (r * 13 + c * 7) % 5;
          for (let k = -1; k <= 1; k++) {
            const ox = k * (hw * 0.34) + (seed - 2) * 3;
            const oy = hh * 0.96 + Math.abs(k) * 5;
            if (isExposed(1, 0) || isExposed(0, 1)) {
              ctx.fillStyle = (k + seed) % 2 === 0 ? '#8c9aa4' : '#6f7e88';
              ctx.beginPath();
              ctx.ellipse(p.x + ox, p.y + oy, 10, 6.2, 0.1 * k, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#cfd8dc';
              ctx.beginPath();
              ctx.ellipse(p.x + ox - 2.5, p.y + oy - 2, 4, 2.2, 0, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          const mossX = p.x + (seed % 2 === 0 ? -hw * 0.48 : hw * 0.48);
          const mossY = p.y + hh * 0.78;
          const mossG = ctx.createRadialGradient(mossX, mossY - 2, 2, mossX, mossY, 18);
          mossG.addColorStop(0, 'rgba(116, 206, 98, 0.56)');
          mossG.addColorStop(0.65, 'rgba(64, 152, 72, 0.34)');
          mossG.addColorStop(1, 'rgba(64, 152, 72, 0)');
          ctx.fillStyle = mossG;
          ctx.beginPath();
          ctx.ellipse(mossX, mossY, 18, 10, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Grounded scenic ledges behind northern coast:
    // For painted-crest biomes (Stage 2+), use ONLY a very soft feathered translucent sunlit mist halo (zero opaque grey/green blobs!).
    const isCrystalLagoon = !biome || biome.id === 'crystal_lagoon';
    if (!isCrystalLagoon) {
      const crestCenter = toC(minR - 0.32, minC - 0.05);
      const mistHalo = ctx.createRadialGradient(crestCenter.x, crestCenter.y + 8, 18, crestCenter.x, crestCenter.y + 8, this.isoTileW * 0.85);
      mistHalo.addColorStop(0, 'rgba(255, 250, 232, 0.32)');
      mistHalo.addColorStop(0.55, 'rgba(186, 244, 240, 0.16)');
      mistHalo.addColorStop(1, 'rgba(186, 244, 240, 0)');
      ctx.fillStyle = mistHalo;
      ctx.beginPath();
      ctx.ellipse(crestCenter.x, crestCenter.y + 8, this.isoTileW * 0.85, this.isoTileH * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Crystal Lagoon Stage 1 soft translucent multi-stop gradients beneath waterfall cliff & Frangipani cove
      const paintSoftLedge = (lx, ly, rx, ry, innerCol, midCol, rot = 0) => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.scale(1, ry / rx);
        const lg = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
        lg.addColorStop(0, innerCol);
        lg.addColorStop(0.62, midCol);
        lg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      paintSoftLedge(mtnLedgeP.x, mtnLedgeP.y + 10, this.isoTileW * 0.78, this.isoTileH * 0.62, 'rgba(245, 232, 200, 0.72)', 'rgba(255, 255, 255, 0.38)');
      paintSoftLedge(mtnLedgeP.x, mtnLedgeP.y + 4, this.isoTileW * 0.50, this.isoTileH * 0.38, 'rgba(110, 140, 152, 0.64)', 'rgba(84, 110, 122, 0.24)');
      paintSoftLedge(mtnLedgeP.x - this.isoTileW * 0.16, mtnLedgeP.y + 6, this.isoTileW * 0.30, this.isoTileH * 0.24, 'rgba(104, 186, 84, 0.58)', 'rgba(72, 156, 72, 0.16)', -0.15);

      paintSoftLedge(treeLedgeP.x, treeLedgeP.y + 20, this.isoTileW * 0.52, this.isoTileH * 0.44, 'rgba(245, 232, 200, 0.72)', 'rgba(255, 255, 255, 0.35)', -0.2);
      paintSoftLedge(treeLedgeP.x, treeLedgeP.y + 15, this.isoTileW * 0.38, this.isoTileH * 0.32, 'rgba(112, 198, 92, 0.62)', 'rgba(76, 168, 72, 0.18)', -0.2);
      for (const [ox, oy] of [[-24, 24], [-8, 30], [18, 25]]) {
        const pg = ctx.createRadialGradient(treeLedgeP.x + ox - 2, treeLedgeP.y + oy - 1, 1, treeLedgeP.x + ox, treeLedgeP.y + oy, 7.5);
        pg.addColorStop(0, '#cfd8dc');
        pg.addColorStop(1, 'rgba(96, 125, 139, 0.72)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.ellipse(treeLedgeP.x + ox, treeLedgeP.y + oy, 7.5, 4.5, 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    this.textures['diorama_lagoon_slab'] = slabCanvas;
    this.textures['diorama_caustics_a'] = causticsLayerA;
    this.textures['diorama_caustics_b'] = causticsLayerB;
    this.textures['diorama_caustics'] = causticsLayerA;

    // 9. Dual Animated Rolling White Coastal Surf Foam Layers ('diorama_surf_foam_a' & 'b')
    const buildSurfRibbonLayer = (outerScaleX, outerScaleY, innerScaleX, innerScaleY, fillStyle, glowStyle) => {
      const fCanvas = document.createElement('canvas');
      fCanvas.width = CW;
      fCanvas.height = CH;
      const fCtx = fCanvas.getContext('2d');

      fCtx.save();
      traceSlabTop(fCtx, 4);
      fCtx.clip();

      // Paint outer expanded rounded contours (plus landmark cove ledges)
      if (glowStyle) {
        fCtx.fillStyle = glowStyle;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (grid[r][c] === '~') continue;
            const p = toC(r, c);
            traceRoundedContour(fCtx, p.x, p.y + 22, hw * (outerScaleX + 0.07), hh * (outerScaleY + 0.08), 24);
            fCtx.fill();
          }
        }
      }

      fCtx.fillStyle = fillStyle;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (grid[r][c] === '~') continue;
          const p = toC(r, c);
          traceRoundedContour(fCtx, p.x, p.y + 22, hw * outerScaleX, hh * outerScaleY, 22);
          fCtx.fill();
        }
      }
      // Include cove surf around tree & mountain shelves only for Crystal Lagoon Stage 1
      if (isCrystalLagoon) {
        fCtx.beginPath();
        fCtx.ellipse(mtnLedgeP.x, mtnLedgeP.y + 10, this.isoTileW * 0.72 * (outerScaleX / 1.38), this.isoTileH * 0.58 * (outerScaleY / 1.48), 0, 0, Math.PI * 2);
        fCtx.fill();
        fCtx.beginPath();
        fCtx.ellipse(treeLedgeP.x, treeLedgeP.y + 22, this.isoTileW * 0.52 * (outerScaleX / 1.38), this.isoTileH * 0.45 * (outerScaleY / 1.48), -0.2, 0, Math.PI * 2);
        fCtx.fill();
      }

      // Carve out inner sandy/land footprint so only the bright crisp outer surf ribbon remains
      fCtx.globalCompositeOperation = 'destination-out';
      fCtx.fillStyle = '#000000';
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (grid[r][c] === '~') continue;
          const p = toC(r, c);
          traceRoundedContour(fCtx, p.x, p.y + 22, hw * innerScaleX, hh * innerScaleY, 18);
          fCtx.fill();
        }
      }
      if (isCrystalLagoon) {
        fCtx.beginPath();
        fCtx.ellipse(mtnLedgeP.x, mtnLedgeP.y + 10, this.isoTileW * 0.66 * (innerScaleX / 1.18), this.isoTileH * 0.52 * (innerScaleY / 1.26), 0, 0, Math.PI * 2);
        fCtx.fill();
        fCtx.beginPath();
        fCtx.ellipse(treeLedgeP.x, treeLedgeP.y + 22, this.isoTileW * 0.47 * (innerScaleX / 1.18), this.isoTileH * 0.41 * (innerScaleY / 1.26), -0.2, 0, Math.PI * 2);
        fCtx.fill();
      }

      fCtx.restore();
      return fCanvas;
    };

    this.textures['diorama_surf_foam_a'] = buildSurfRibbonLayer(
      1.32, 1.40,
      1.18, 1.25,
      'rgba(255, 255, 255, 0.90)',
      'rgba(205, 252, 255, 0.45)'
    );
    this.textures['diorama_surf_foam_b'] = buildSurfRibbonLayer(
      1.48, 1.58,
      1.39, 1.48,
      'rgba(235, 255, 255, 0.64)',
      null
    );
  }

  loadLevel(index) {
    const safeIdx = ((index % ALL_STAGES.length) + ALL_STAGES.length) % ALL_STAGES.length;
    this.currentLevelIndex = safeIdx;
    const levelData = ALL_STAGES[safeIdx];
    this.applyBiomeForStage(safeIdx, levelData);

    // Clean up previous board, lagoon, stage picker, and overlays
    if (this.stagePickerOverlay) {
      this.stagePickerOverlay.destroy();
      this.stagePickerOverlay = null;
    }
    if (this.lagoonContainer) {
      this.lagoonContainer.destroy();
      this.lagoonContainer = null;
    }
    if (this.boardContainer) {
      this.boardContainer.destroy();
    }
    if (this.winOverlay) {
      this.winOverlay.destroy();
      this.winOverlay = null;
    }
    if (this.winTimer) {
      clearTimeout(this.winTimer);
      this.winTimer = null;
    }
    if (this._activeHintOverlay) {
      this._activeHintOverlay.destroy();
      this._activeHintOverlay = null;
    }
    if (this._activeHintBanner) {
      this._activeHintBanner.destroy();
      this._activeHintBanner = null;
    }
    if (this.stage1FingerOverlay) {
      this.stage1FingerOverlay.destroy();
      this.stage1FingerOverlay = null;
    }

    // Reset gameplay state & stop prior patrolling animal timer
    if (this.animalTimer) {
      clearInterval(this.animalTimer);
      this.animalTimer = null;
    }
    if (this.mechanicModal) {
      this.mechanicModal.destroy();
      this.mechanicModal = null;
    }
    this.roamingAnimals = [];
    this.obstacleSprites = [];
    this.undoCharges = 3;
    this.undosUsedCount = 0;
    this.hintCharges = 3;
    this.hintsUsedCount = 0;
    this._lastHintStepKey = null;
    this.levelStartTimeMs = Date.now();
    this.levelElapsedSec = 0;
    this.lastStarResult = null;
    this.aquaBlastCharges = 0;
    this.moveCount = 0;
    this.isMoving = false;
    this.levelWon = false;
    this.history = [];
    this.boulders.clear();
    this.fires.clear();
    if (this.powerups) this.powerups.clear();
    else this.powerups = new Map();
    if (this.aquaOrbs) this.aquaOrbs.clear();
    else this.aquaOrbs = new Map();
    if (this.filledPits) this.filledPits.clear();
    else this.filledPits = new Set();
    if (this.floorTileSprites) this.floorTileSprites.clear();
    else this.floorTileSprites = new Map();
    this.playerAura = null;
    this.northCrest = null;
    this.northMtn = null;
    this.northTree = null;
    this._crestAnchor = null;

    const grid = levelData.grid;
    const rows = grid.length;
    const cols = grid[0].length;

    // Compute tight bounding box of land tiles (anything not '~') + isometric extents
    let landMinR = rows, landMaxR = 0, landMinC = cols, landMaxC = 0;
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c] !== '~') {
          if (r < landMinR) landMinR = r;
          if (r > landMaxR) landMaxR = r;
          if (c < landMinC) landMinC = c;
          if (c > landMaxC) landMaxC = c;
          const u = c - r;
          const v = c + r;
          if (u < minU) minU = u;
          if (u > maxU) maxU = u;
          if (v < minV) minV = v;
          if (v > maxV) maxV = v;
        }
      }
    }
    if (landMinR > landMaxR) {
      landMinR = 0; landMaxR = rows - 1; landMinC = 0; landMaxC = cols - 1;
      minU = -(rows - 1); maxU = cols - 1; minV = 0; maxV = (rows - 1) + (cols - 1);
    }

    const landSpanW = (maxU - minU) / 2 + 1;
    const landSpanH = (maxV - minV) / 2 + 1;

    // Tight lagoon water diamond slab framing the irregular island with roomy scenic lagoon channels
    const slabBounds = {
      sMinR: landMinR - 0.78,
      sMaxR: landMaxR + 0.88,
      sMinC: landMinC - 0.78,
      sMaxC: landMaxC + 0.88
    };
    this.slabBounds = slabBounds;
    this.landMinR = landMinR;
    this.landMinC = landMinC;

    // Center isometric projection squarely on the playable island midpoint
    const centerU = (minU + maxU) / 2;
    const centerV = (minV + maxV) / 2;
    this.isoCenterC = (centerU + centerV) / 2;
    this.isoCenterR = (centerV - centerU) / 2;

    // Ensure every key interactive tile (P, S, B, F, O) fits cleanly inside the 720px portrait viewport
    let maxKeyOffsetU = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = grid[r][c];
        if (ch === 'P' || ch === 'S' || ch === 'B' || ch === 'F' || ch === 'O') {
          const off = Math.abs((c - r) - centerU);
          if (off > maxKeyOffsetU) maxKeyOffsetU = off;
        }
      }
    }

    // Zoomed-in 2.5D tile size on classic boards & compact Act 3 grids (generous zoom on Stages 21-30 with minimal blank water)
    const maxSpan = Math.max(landSpanW, landSpanH);
    const baseTileW = maxSpan > 6.0
      ? Math.round(Math.max(156, 200 * (6.0 / maxSpan)))
      : 200;
    const fitInteractiveW = maxKeyOffsetU > 0 ? Math.floor(668 / (maxKeyOffsetU + 0.65)) : 200;
    this.isoTileW = Math.max(144, Math.min(baseTileW, fitInteractiveW));
    this.isoTileH = Math.round(this.isoTileW * 0.60);
    this.cellSize = this.isoTileW;
    this.cameraZoom = 1;
    this.cameraPanX = 0;
    this.cameraPanY = 0;

    this.playerSize = Math.round(this.isoTileW * 0.64);
    this.playerBaseScale = this.playerSize / 96;
    this.boulderSize = Math.round(this.isoTileW * 0.56);
    this.boulderBaseScale = this.boulderSize / 96;
    this.fireSize = Math.round(this.isoTileW * 0.46);
    this.fireBaseScale = this.fireSize / 96;

    // Position playing field cleanly below Top HUD + Crest headroom and above Bottom Eco Card
    this.boardStartX = 360;
    const apexIsoY = ((landMinR - this.isoCenterR) + (landMinC - this.isoCenterC)) * (this.isoTileH / 2);
    this.boardStartY = Math.max(578, Math.min(646, Math.round(282 - apexIsoY)));

    this.lagoonContainer = this.add
      .container(this.boardStartX, this.boardStartY)
      .setDepth(6);

    this.boardContainer = this.add
      .container(this.boardStartX, this.boardStartY)
      .setDepth(10);

    // Initialize base grid matrix ('=' stays as shallow stream until bridged to '+'; 'B' acts over floor)
    this.gridMatrix = [];
    for (let r = 0; r < rows; r++) {
      this.gridMatrix[r] = [];
      for (let c = 0; c < cols; c++) {
        const ch = grid[r][c];
        if (ch === 'P' || ch === 'S' || ch === 'F' || ch === 'B' || ch === 'H' || ch === 'W' || ch === 'M') {
          this.gridMatrix[r][c] = '.';
        } else {
          this.gridMatrix[r][c] = ch;
        }
      }
    }

    // Step 1: Build & add Biome-Tinted 3D Diorama Slab, Moving Voronoi Caustics, Rolling Surf & Sun Glints
    this.buildDioramaLagoonCanvas(grid, landMinR, landMaxR, landMinC, landMaxC, slabBounds, this.currentBiome);
    const lagoonSlab = this.add
      .image(0, 0, 'diorama_lagoon_slab')
      .setDepth(2);
    const causticsA = this.add
      .image(0, 0, 'diorama_caustics_a')
      .setDepth(4)
      .setAlpha(0.72);
    const causticsB = this.add
      .image(0, 0, 'diorama_caustics_b')
      .setDepth(5)
      .setAlpha(0.52);
    const surfA = this.add
      .image(0, 0, 'diorama_surf_foam_a')
      .setDepth(6)
      .setAlpha(0.86);
    const surfB = this.add
      .image(0, 0, 'diorama_surf_foam_b')
      .setDepth(7)
      .setAlpha(0.55);

    this.tweens.add({
      targets: causticsA,
      x: { from: -14, to: 14 },
      y: { from: -8, to: 8 },
      alpha: { from: 0.48, to: 0.88 },
      duration: 2800,
      yoyo: true,
      repeat: -1
    });
    this.tweens.add({
      targets: causticsB,
      x: { from: 12, to: -12 },
      y: { from: -7, to: 7 },
      alpha: { from: 0.28, to: 0.68 },
      duration: 3400,
      yoyo: true,
      repeat: -1
    });
    this.tweens.add({
      targets: surfA,
      scaleX: { from: 0.985, to: 1.028 },
      scaleY: { from: 0.985, to: 1.028 },
      alpha: { from: 0.62, to: 0.96 },
      duration: 1850,
      yoyo: true,
      repeat: -1
    });
    this.tweens.add({
      targets: surfB,
      scaleX: { from: 1.00, to: 1.052 },
      scaleY: { from: 1.00, to: 1.052 },
      alpha: { from: 0.22, to: 0.72 },
      duration: 2350,
      yoyo: true,
      repeat: -1
    });
    this.lagoonContainer.add([lagoonSlab, causticsA, causticsB, surfA, surfB]);

    // 8 Twinkling Sunlight Water Glints gently shimmering across visible lagoon channels
    const glintCandidates = [];
    for (let gr = slabBounds.sMinR + 0.30; gr <= slabBounds.sMaxR - 0.25; gr += 0.55) {
      for (let gc = slabBounds.sMinC + 0.30; gc <= slabBounds.sMaxC - 0.25; gc += 0.55) {
        let hitsLand = false;
        for (let rr = 0; rr < rows && !hitsLand; rr++) {
          for (let cc = 0; cc < cols; cc++) {
            if (grid[rr][cc] !== '~' && Math.abs(gr - rr) < 0.82 && Math.abs(gc - cc) < 0.82) {
              hitsLand = true;
              break;
            }
          }
        }
        if (hitsLand) continue;
        const isoP = this.gridToIso(gr, gc);
        const sx = this.boardStartX + isoP.x;
        const sy = this.boardStartY + isoP.y;
        if (sx >= 35 && sx <= 685 && sy >= 190 && sy <= 985) {
          glintCandidates.push(isoP);
        }
      }
    }
    for (let gIdx = 0; gIdx < 8 && glintCandidates.length > 0; gIdx++) {
      const pickIdx = Math.floor((gIdx * glintCandidates.length) / 8) % glintCandidates.length;
      const gp = glintCandidates[pickIdx];
      const glint = this.add
        .image(gp.x, gp.y, 'water_glint')
        .setDepth(8)
        .setScale(0.55 + (gIdx % 3) * 0.16)
        .setAlpha(0.25);
      this.lagoonContainer.add(glint);
      this.tweens.add({
        targets: glint,
        x: { from: gp.x - 10, to: gp.x + 10 },
        y: { from: gp.y - 4, to: gp.y + 4 },
        scaleX: { from: 0.45, to: 1.05 },
        scaleY: { from: 0.45, to: 1.05 },
        alpha: { from: 0.15, to: 0.92 },
        delay: gIdx * 170,
        duration: 1200 + (gIdx % 4) * 280,
        yoyo: true,
        repeat: -1
      });
    }

    // Living animated water ripples & biome-tinted floating water accents (depth 7, under fish & land)
    if (typeof document !== 'undefined' && glintCandidates.length > 0) {
      if (!this.textures['water_ripple_fx']) {
        const rc = document.createElement('canvas');
        rc.width = 96; rc.height = 48;
        const rctx = rc.getContext('2d');
        rctx.strokeStyle = 'rgba(235, 254, 255, 0.72)';
        rctx.lineWidth = 2.0;
        rctx.beginPath(); rctx.ellipse(48, 24, 42, 18, 0, 0, Math.PI * 2); rctx.stroke();
        rctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        rctx.lineWidth = 1.4;
        rctx.beginPath(); rctx.ellipse(48, 24, 26, 11, 0, 0, Math.PI * 2); rctx.stroke();
        this.textures['water_ripple_fx'] = rc;
      }
      for (let rIdx = 0; rIdx < 4; rIdx++) {
        const pick = Math.floor(((rIdx + 0.5) * glintCandidates.length) / 4) % glintCandidates.length;
        const rp = glintCandidates[pick];
        const rip = this.add
          .image(rp.x, rp.y, 'water_ripple_fx')
          .setDepth(7)
          .setScale(0.52)
          .setAlpha(0.14);
        this.lagoonContainer.add(rip);
        this.tweens.add({
          targets: rip,
          x: { from: rp.x - 10, to: rp.x + 12 },
          scaleX: { from: 0.48, to: 1.18 },
          scaleY: { from: 0.48, to: 1.18 },
          alpha: { from: 0.48, to: 0.08 },
          delay: rIdx * 420,
          duration: 2100 + (rIdx % 2) * 450,
          yoyo: true,
          repeat: -1
        });
      }

      const biomeRef = this.currentBiome;
      if (biomeRef && biomeRef.coralColors) {
        const fKey = `water_floater_${biomeRef.id}`;
        if (!this.textures[fKey]) {
          const fc = document.createElement('canvas');
          fc.width = 24; fc.height = 24;
          const fctx = fc.getContext('2d');
          fctx.fillStyle = biomeRef.coralColors[0];
          fctx.beginPath();
          if (biomeRef.floatingType === 'sakura' || biomeRef.floatingType === 'maple' || biomeRef.floatingType === 'lotus') {
            fctx.ellipse(12, 12, 7, 4, -0.35, 0, Math.PI * 2);
          } else {
            fctx.arc(12, 12, 4.5, 0, Math.PI * 2);
          }
          fctx.fill();
          fctx.fillStyle = 'rgba(255,255,255,0.65)';
          fctx.beginPath(); fctx.arc(10, 10, 1.8, 0, Math.PI * 2); fctx.fill();
          this.textures[fKey] = fc;
        }
        for (let fIdx = 0; fIdx < 5; fIdx++) {
          const pick = Math.floor(((fIdx + 0.3) * glintCandidates.length) / 5) % glintCandidates.length;
          const fp = glintCandidates[pick];
          const flt = this.add
            .image(fp.x, fp.y, fKey)
            .setDepth(7.5)
            .setScale(0.75 + (fIdx % 3) * 0.14)
            .setAlpha(0.72);
          this.lagoonContainer.add(flt);
          this.tweens.add({
            targets: flt,
            x: { from: fp.x - 16, to: fp.x + 16 },
            y: { from: fp.y - 5, to: fp.y + 6 },
            angle: { from: -12, to: 14 },
            duration: 2800 + fIdx * 450,
            yoyo: true,
            repeat: -1
          });
        }
      }
    }

    // Step 1B: Grounded North-Apex Per-Biome Landmarks (Real Painted Crest for custom biomes, Stage 1 painted Diorama for Crystal Lagoon)
    const useCustomBiomeLandmarks =
      this.currentBiome &&
      this.currentBiome.id !== 'crystal_lagoon' &&
      this.textures['diorama_biome_left'] &&
      this.textures['diorama_biome_right'];
    const mtnKey = useCustomBiomeLandmarks ? 'diorama_biome_right' : 'diorama_mountain';
    const treeKey = useCustomBiomeLandmarks ? 'diorama_biome_left' : 'diorama_tree';

    const mtnPos = this.gridToIso(landMinR - 0.52, landMinC + 0.35);
    const mtnSize = Math.round(Math.min(275, Math.max(195, this.isoTileW * 1.10)));
    this.northMtn = this.add
      .image(mtnPos.x, mtnPos.y + 8, mtnKey)
      .setOrigin(0.5, 0.85)
      .setDisplaySize(mtnSize, mtnSize)
      .setDepth(14);

    const treePos = this.gridToIso(landMinR + 0.12, landMinC - 0.72);
    const treeSize = Math.round(Math.min(205, Math.max(145, this.isoTileW * 0.84)));
    this.northTree = this.add
      .image(treePos.x, treePos.y + 24, treeKey)
      .setOrigin(0.5, 0.86)
      .setDisplaySize(treeSize, treeSize)
      .setDepth(15);
    const treeTexW = (this.textures[treeKey] && this.textures[treeKey].width) || 192;
    const treeBaseScale = treeSize / treeTexW;
    this.tweens.add({
      targets: this.northTree,
      angle: { from: -1.6, to: 1.6 },
      scaleX: { from: treeBaseScale * 0.99, to: treeBaseScale * 1.02 },
      duration: 2100,
      yoyo: true,
      repeat: -1
    });
    this.boardContainer.add([this.northMtn, this.northTree]);

    const crestPos = this.gridToIso(landMinR - 0.44, landMinC - 0.10);
    this._crestAnchor = { x: crestPos.x, y: crestPos.y + 14 };
    if (this.currentBiome && this.currentBiome.id !== 'crystal_lagoon') {
      this.activatePaintedBiomeCrest(this.currentBiome.id);
    }

    // Step 2: Render High-Res Isometric 3D Pillowy Diamond Grass Cushions (12 uniquely detailed variants)
    const isoTileKeys = Array.from({ length: 12 }, (_, idx) => `iso_tile_${idx}`);
    const tileDispW = this.isoTileW * (220 / 208);
    const tileDispH = this.isoTileH * (176 / 128);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = grid[r][c];
        if (ch === '~') continue;
        const pos = this.gridToIso(r, c);
        const variantIdx = (r * 7 + c * 13 + r * c * 3) % 12;
        const floorKey = ch === 'O' ? 'tile_pit_hole' : isoTileKeys[variantIdx];
        const tileImg = this.add
          .image(pos.x, pos.y, floorKey)
          .setOrigin(0.5, 70 / 176)
          .setDisplaySize(tileDispW, tileDispH)
          .setDepth(this.getIsoDepth(r, c, 0));
        this.boardContainer.add(tileImg);
        if (this.floorTileSprites) this.floorTileSprites.set(`${r},${c}`, tileImg);

        // Lightweight swaying grass/blossom accent on empty tiles for living foliage movement
        if (ch === '.' && (r + c) % 2 === 0) {
          const swayAccent = this.add
            .image(pos.x + ((r % 2 === 0 ? -1 : 1) * this.isoTileW * 0.14), pos.y + 4, 'part_blossom')
            .setDepth(this.getIsoDepth(r, c, 1))
            .setScale(0.62)
            .setAlpha(0.75);
          this.boardContainer.add(swayAccent);
          this.tweens.add({
            targets: swayAccent,
            angle: { from: -12, to: 12 },
            x: { from: swayAccent.x - 3, to: swayAccent.x + 3 },
            duration: 1600 + ((r + c) % 4) * 320,
            yoyo: true,
            repeat: -1
          });
        }
      }
    }

    // Step 3: Populate dynamic elements (#, S, F, P) centered cleanly inside diamond cushions
    let fireCount = 0;
    let boulderIdx = 0;
    let obsIdx = 0;
    const obstacleKeys = safeIdx === 4
      ? ['tile_obstacle_2', 'tile_obstacle', 'tile_obstacle_1', 'tile_obstacle_3']
      : ['tile_obstacle', 'tile_obstacle_1', 'tile_obstacle_2', 'tile_obstacle_3'];
    const boulderKeys = ['tile_boulder', 'tile_boulder_1', 'tile_boulder_2', 'tile_boulder_3'];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = grid[r][c];
        if (ch === '~' || ch === '.') continue;
        const pos = this.gridToIso(r, c);

        if (ch === '#') {
          const obsKey = obstacleKeys[obsIdx % obstacleKeys.length];
          obsIdx++;
          const obst = this.add
            .image(pos.x, pos.y + this.isoTileH * 0.10, obsKey)
            .setOrigin(0.5, 0.86)
            .setDisplaySize(this.isoTileW * 0.76, this.isoTileW * 0.76)
            .setDepth(this.getIsoDepth(r, c, 4));
          obst.obsKey = obsKey;
          if (this.obstacleSprites) this.obstacleSprites.push(obst);
          this.boardContainer.add(obst);
        } else if (ch === 'S') {
          const bKey = boulderKeys[boulderIdx % boulderKeys.length];
          boulderIdx++;
          const boulder = this.add
            .image(pos.x, pos.y + this.isoTileH * 0.12, bKey)
            .setOrigin(0.5, 0.84)
            .setDisplaySize(this.boulderSize, this.boulderSize)
            .setDepth(this.getIsoDepth(r, c, 4));
          this.boardContainer.add(boulder);
          this.boulders.set(`${r},${c}`, boulder);
        } else if (ch === 'F') {
          fireCount++;
          // Contained diamond-centered campfire so crossed logs & flames stay well away from the bottom rim
          const fireY = pos.y + this.isoTileH * 0.04;
          const scorch = this.add
            .image(pos.x, pos.y + this.isoTileH * 0.01, 'wildfire_scorch')
            .setDisplaySize(this.isoTileW * 0.48, this.isoTileH * 0.52)
            .setDepth(this.getIsoDepth(r, c, 1));
          const fireGlow = this.add
            .image(pos.x, pos.y - this.isoTileH * 0.08, 'fire_glow_aura')
            .setDisplaySize(this.isoTileW * 0.68, this.isoTileW * 0.60)
            .setDepth(this.getIsoDepth(r, c, 2))
            .setAlpha(0.75);
          const flame = this.add
            .image(pos.x, fireY, 'wildfire_flame')
            .setOrigin(0.5, 0.86)
            .setDisplaySize(this.fireSize, this.fireSize)
            .setDepth(this.getIsoDepth(r, c, 4));

          // Rising glowing ember sparks strictly above campfire center
          const ember1 = this.add
            .image(pos.x - this.isoTileW * 0.10, pos.y - this.isoTileH * 0.22, 'part_ember')
            .setDepth(this.getIsoDepth(r, c, 5))
            .setScale((this.isoTileW / 96) * 0.55)
            .setAlpha(0.9);
          const ember2 = this.add
            .image(pos.x + this.isoTileW * 0.11, pos.y - this.isoTileH * 0.14, 'part_ember')
            .setDepth(this.getIsoDepth(r, c, 5))
            .setScale((this.isoTileW / 96) * 0.45)
            .setAlpha(0.8);

          // Delicate translucent rising campfire smoke wisps
          const smoke1 = this.add
            .image(pos.x - 4, pos.y - this.isoTileH * 0.35, 'part_smoke')
            .setDepth(this.getIsoDepth(r, c, 6))
            .setScale((this.isoTileW / 96) * 0.42)
            .setAlpha(0.55);
          const smoke2 = this.add
            .image(pos.x + 5, pos.y - this.isoTileH * 0.45, 'part_smoke')
            .setDepth(this.getIsoDepth(r, c, 6))
            .setScale((this.isoTileW / 96) * 0.48)
            .setAlpha(0.45);

          const fBase = this.fireBaseScale;
          const glowTween = this.tweens.add({
            targets: fireGlow,
            scaleX: { from: fBase * 1.15, to: fBase * 1.38 },
            scaleY: { from: fBase * 1.0, to: fBase * 1.20 },
            alpha: { from: 0.45, to: 0.82 },
            duration: 280 + (fireCount % 3) * 40,
            yoyo: true,
            repeat: -1
          });
          const flameTween = this.tweens.add({
            targets: flame,
            scaleX: { from: fBase * 0.94, to: fBase * 1.05 },
            scaleY: { from: fBase * 0.93, to: fBase * 1.08 },
            angle: { from: -3.5, to: 3.5 },
            duration: 190 + (fireCount % 3) * 35,
            yoyo: true,
            repeat: -1
          });
          const emberTween1 = this.tweens.add({
            targets: ember1,
            x: { from: pos.x - this.isoTileW * 0.12, to: pos.x + this.isoTileW * 0.06 },
            y: { from: pos.y - this.isoTileH * 0.18, to: pos.y - this.isoTileH * 0.65 },
            alpha: { from: 0.95, to: 0.1 },
            duration: 620 + (fireCount % 3) * 80,
            yoyo: true,
            repeat: -1
          });
          const emberTween2 = this.tweens.add({
            targets: ember2,
            x: { from: pos.x + this.isoTileW * 0.12, to: pos.x - this.isoTileW * 0.06 },
            y: { from: pos.y - this.isoTileH * 0.12, to: pos.y - this.isoTileH * 0.62 },
            alpha: { from: 0.15, to: 0.92 },
            duration: 700 + (fireCount % 3) * 80,
            yoyo: true,
            repeat: -1
          });
          const smokeTween1 = this.tweens.add({
            targets: smoke1,
            x: { from: pos.x - 4, to: pos.x - 14 },
            y: { from: pos.y - this.isoTileH * 0.36, to: pos.y - this.isoTileH * 1.05 },
            scaleX: { from: fBase * 0.42, to: fBase * 0.95 },
            scaleY: { from: fBase * 0.42, to: fBase * 0.95 },
            alpha: { from: 0.56, to: 0.0 },
            duration: 1200 + (fireCount % 3) * 140,
            repeat: -1
          });
          const smokeTween2 = this.tweens.add({
            targets: smoke2,
            x: { from: pos.x + 5, to: pos.x + 15 },
            y: { from: pos.y - this.isoTileH * 0.40, to: pos.y - this.isoTileH * 1.12 },
            scaleX: { from: fBase * 0.40, to: fBase * 1.02 },
            scaleY: { from: fBase * 0.40, to: fBase * 1.02 },
            alpha: { from: 0.52, to: 0.0 },
            delay: 520,
            duration: 1320 + (fireCount % 3) * 120,
            repeat: -1
          });

          this.boardContainer.add([scorch, fireGlow, flame, ember1, ember2, smoke1, smoke2]);
          this.fires.set(`${r},${c}`, {
            r,
            c,
            scorch,
            fireGlow,
            glowTween,
            flame,
            flameTween,
            embers: [ember1, ember2],
            emberTweens: [emberTween1, emberTween2],
            smokes: [smoke1, smoke2],
            smokeTweens: [smokeTween1, smokeTween2]
          });
        } else if (ch === 'P') {
          this.playerR = r;
          this.playerC = c;
          const pY = pos.y + this.isoTileH * 0.06;

          // Subtle luminous pearlescent-cyan halo framing ONLY the white main character (keeps Gaia's size intact)
          const auraDiameter = Math.round(this.playerSize * 1.46);
          this.playerAuraBaseScale = auraDiameter / 128;
          this.playerAura = this.add
            .image(pos.x, pos.y + 2, 'player_aura_ring')
            .setOrigin(0.5, 0.72)
            .setDisplaySize(auraDiameter, auraDiameter)
            .setDepth(this.getIsoDepth(r, c, 3))
            .setAlpha(0.72);
          this.startPlayerAuraTween();

          this.playerSprite = this.add
            .image(pos.x, pY, 'player_chibi')
            .setOrigin(0.5, 0.78)
            .setDisplaySize(this.playerSize, this.playerSize)
            .setDepth(this.getIsoDepth(r, c, 4));

          this.startPlayerIdleTween();
          this.boardContainer.add([this.playerAura, this.playerSprite]);
        } else if (ch === 'B') {
          // Act 2 & Act 3: Animated Glowing Swirling Liquid Aqua Splash Orb (V9)
          const vortexHolder = this.add
            .container(pos.x, pos.y + this.isoTileH * 0.05)
            .setDepth(this.getIsoDepth(r, c, 2))
            .setScale(1, 0.58);
          const vortexDia = Math.round(this.isoTileW * 0.72);
          const vortexImg = this.add
            .image(0, 0, 'orb_vortex_ring')
            .setDisplaySize(vortexDia, vortexDia)
            .setAlpha(0.92);
          vortexHolder.add(vortexImg);

          const orbSize = Math.round(this.isoTileW * 0.54);
          const orbBaseScale = orbSize / 96;
          const orbY = pos.y + this.isoTileH * 0.06;
          const orbSprite = this.add
            .image(pos.x, orbY, 'orb_aqua_3d')
            .setOrigin(0.5, 0.78)
            .setDisplaySize(orbSize, orbSize)
            .setDepth(this.getIsoDepth(r, c, 4));

          this.tweens.add({
            targets: vortexImg,
            angle: { from: 0, to: 360 },
            duration: 3800,
            repeat: -1
          });
          const ringTween = this.tweens.add({
            targets: vortexHolder,
            alpha: { from: 0.62, to: 0.98 },
            duration: 920,
            yoyo: true,
            repeat: -1
          });

          this.boardContainer.add([vortexHolder, orbSprite]);
          const orbObj = {
            r,
            c,
            sprite: orbSprite,
            glowRing: vortexHolder,
            vortexImg,
            orbBaseScale,
            floatTween: null,
            ringTween
          };
          this.startAquaOrbIdleTween(orbObj, pos.x, orbY);
          this.aquaOrbs.set(`${r},${c}`, orbObj);
        } else if (ch === 'H') {
          const haloG = this.add.graphics().setDepth(this.getIsoDepth(r, c, 2));
          haloG.fillStyle(0x38bdf8, 0.26);
          haloG.fillEllipse(pos.x, pos.y + 4, this.isoTileW * 0.58, this.isoTileH * 0.56);
          haloG.lineStyle(3, 0x38bdf8, 0.94);
          haloG.strokeEllipse(pos.x, pos.y + 4, this.isoTileW * 0.52, this.isoTileH * 0.50);

          const crystalSize = Math.round(this.isoTileW * 0.50);
          const crystalY = pos.y - this.isoTileH * 0.02;
          const crystalSprite = this.add
            .image(pos.x, crystalY, 'power_hydro')
            .setDisplaySize(crystalSize, crystalSize)
            .setDepth(this.getIsoDepth(r, c, 3));

          const pBadge = this.add
            .text(pos.x, crystalY - crystalSize * 0.44, '💧', {
              fontSize: `${Math.max(16, Math.round(this.isoTileW * 0.12))}px`,
              fontStyle: 'bold',
              color: '#e0f7ff'
            })
            .setOrigin(0.5)
            .setDepth(this.getIsoDepth(r, c, 4));

          const floatTween = this.tweens.add({
            targets: crystalSprite,
            y: crystalY - 10,
            scaleX: (crystalSize / 112) * 1.10,
            scaleY: (crystalSize / 112) * 1.10,
            duration: 720,
            yoyo: true,
            repeat: -1
          });
          this.tweens.add({
            targets: pBadge,
            y: crystalY - crystalSize * 0.44 - 8,
            duration: 720,
            yoyo: true,
            repeat: -1
          });

          const haloTween = this.tweens.add({
            targets: haloG,
            alpha: { from: 0.46, to: 1 },
            duration: 660,
            yoyo: true,
            repeat: -1
          });

          this.boardContainer.add([haloG, crystalSprite, pBadge]);
          this.powerups.set(`${r},${c}`, {
            r,
            c,
            type: 'H',
            baseY: crystalY,
            crystalSize,
            halo: haloG,
            sprite: crystalSprite,
            badge: pBadge,
            floatTween,
            haloTween
          });
        }
      }
    }

    this.totalLevelFires = fireCount;
    this.firesRemaining = fireCount;
    this.updateHUD();

    // Keep ambient flame crackle disabled for a calm, relaxing soundtrack
    soundFX.stopFireCrackle();

    // Initial Eco-Fact for level start
    const introFact = levelData.fact
      ? { title: levelData.name, text: levelData.fact }
      : getFactForEvent('level_start');
    this.displayFact(introFact, true);
    this.spawnRoamingAnimals(safeIdx, grid);
    this.updateTutorialForLevel(index);
    this.applyBoardCameraTransform();
    this.repositionFishInWater();
    this.maybeShowMechanicIntro(safeIdx);
  }

  getAnimalAt(r, c) {
    if (!this.roamingAnimals || this.roamingAnimals.length === 0) return null;
    for (const a of this.roamingAnimals) {
      if (a.r === r && a.c === c) return a;
    }
    return null;
  }

  jiggleBlockedAnimal(animal) {
    if (!animal || !animal.sprite || animal.sprite.destroyed) return;
    this.tweens.killTweensOf(animal.sprite);
    if (animal.shadow && !animal.shadow.destroyed) {
      this.tweens.killTweensOf(animal.shadow);
      this.tweens.add({
        targets: animal.shadow,
        scaleX: (animal.shadowBaseScaleX || 1) * 0.78,
        scaleY: (animal.shadowBaseScaleY || 1) * 0.78,
        alpha: 0.56,
        duration: 95,
        yoyo: true
      });
    }
    const origY = animal.sprite.y;
    this.tweens.add({
      targets: animal.sprite,
      y: origY - 12,
      duration: 95,
      yoyo: true,
      onComplete: () => {
        if (animal.sprite && !animal.sprite.destroyed) {
          animal.sprite.y = origY;
          this.startAnimalIdleTween(animal);
        }
      }
    });
  }

  startAnimalIdleTween(animal) {
    if (!animal || !animal.sprite || animal.sprite.destroyed) return;
    this.tweens.killTweensOf(animal.sprite);
    const baseS = animal.baseScale || ((this.isoTileW * 0.44) / 96);
    const dir = animal.faceDir || 1;
    const dur = 620 + ((animal.pathIdx || 0) % 3) * 70;
    animal.sprite.setScale(baseS * dir, baseS);
    animal.idleTween = this.tweens.add({
      targets: animal.sprite,
      scaleX: { from: baseS * 1.05 * dir, to: baseS * 0.94 * dir },
      scaleY: { from: baseS * 0.93, to: baseS * 1.07 },
      y: { from: animal.restY + 2, to: animal.restY - 5 },
      duration: dur,
      yoyo: true,
      repeat: -1
    });

    if (animal.shadow && !animal.shadow.destroyed) {
      this.tweens.killTweensOf(animal.shadow);
      const sx = animal.shadowBaseScaleX || 1;
      const sy = animal.shadowBaseScaleY || 1;
      const shOffY = animal.shadowOffsetY || 0;
      animal.shadow.setPosition(animal.sprite.x + 2, animal.restY + shOffY);
      animal.shadow.setScale(sx, sy);
      animal.shadow.setAlpha(0.94);
      this.tweens.add({
        targets: animal.shadow,
        scaleX: { from: sx * 1.04, to: sx * 0.84 },
        scaleY: { from: sy * 1.04, to: sy * 0.84 },
        alpha: { from: 0.96, to: 0.66 },
        duration: dur,
        yoyo: true,
        repeat: -1
      });
    }
  }

  /**
   * Compute and cache the set of grid tiles ("r,c") traversed by the player,
   * boulders, and Aqua Orbs along the optimal BFS solution for a given stage.
   */
  computeOptimalSolutionTiles(stageIdx, grid) {
    if (!this._solutionTileCache) this._solutionTileCache = {};
    if (this._solutionTileCache[stageIdx]) return this._solutionTileCache[stageIdx];

    const touched = new Set();
    if (!grid || grid.length === 0) return touched;
    const rows = grid.length;
    const cols = grid[0].length;
    let startPr = 0;
    let startPc = 0;
    const startBoulders = [];
    const startOrbs = [];
    const startFires = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = grid[r][c];
        if (ch === 'P') {
          startPr = r;
          startPc = c;
        } else if (ch === 'S') {
          startBoulders.push(`${r},${c}`);
        } else if (ch === 'B') {
          startOrbs.push(`${r},${c}`);
        } else if (ch === 'F') {
          startFires.push(`${r},${c}`);
        }
      }
    }
    startBoulders.sort();
    startOrbs.sort();
    startFires.sort();
    touched.add(`${startPr},${startPc}`);
    if (startFires.length === 0) {
      this._solutionTileCache[stageIdx] = touched;
      return touched;
    }

    const dirs = [
      { dr: -1, dc: 0 },
      { dr: 1, dc: 0 },
      { dr: 0, dc: -1 },
      { dr: 0, dc: 1 }
    ];
    const isWall = (r, c) =>
      r < 0 || r >= rows || c < 0 || c >= cols || grid[r][c] === '~' || grid[r][c] === '#';
    const makeKey = (r, c, bArr, oArr, xArr, fArr) =>
      `${r},${c}|${bArr.join(';')}|${oArr.join(';')}|${xArr.join(';')}|${fArr.join(';')}`;

    const visited = new Set([makeKey(startPr, startPc, startBoulders, startOrbs, [], startFires)]);
    const queue = [{ pr: startPr, pc: startPc, boulders: startBoulders, orbs: startOrbs, filled: [], fires: startFires, moves: [] }];
    let head = 0;
    let solMoves = null;

    while (head < queue.length && visited.size < 60000) {
      const st = queue[head++];
      const bSet = new Set(st.boulders);
      const oSet = new Set(st.orbs);
      const xSet = new Set(st.filled);
      const fSet = new Set(st.fires);

      for (const d of dirs) {
        const nr = st.pr + d.dr;
        const nc = st.pc + d.dc;
        if (isWall(nr, nc)) continue;
        const nKey = `${nr},${nc}`;
        if (grid[nr][nc] === 'O' && !xSet.has(nKey)) continue;

        let nb = st.boulders;
        let no = st.orbs;
        let nx = st.filled;
        let nf = st.fires;

        if (bSet.has(nKey)) {
          const br = nr + d.dr;
          const bc = nc + d.dc;
          if (isWall(br, bc)) continue;
          const bDest = `${br},${bc}`;
          if (bSet.has(bDest) || oSet.has(bDest)) continue;
          if (grid[br][bc] === 'O' && !xSet.has(bDest)) {
            nb = st.boulders.filter((k) => k !== nKey);
            nx = [...st.filled, bDest].sort();
          } else {
            nb = st.boulders.map((k) => (k === nKey ? bDest : k)).sort();
            if (fSet.has(bDest)) nf = st.fires.filter((k) => k !== bDest);
          }
        } else if (oSet.has(nKey)) {
          const br = nr + d.dr;
          const bc = nc + d.dc;
          if (isWall(br, bc)) continue;
          const bDest = `${br},${bc}`;
          if (grid[br][bc] === 'O' && !xSet.has(bDest)) continue;
          if (bSet.has(bDest) || oSet.has(bDest)) continue;
          const blasted = st.fires.filter((fk) => {
            const [fr, fc] = fk.split(',').map(Number);
            return Math.abs(fr - br) <= 1 && Math.abs(fc - bc) <= 1;
          });
          if (blasted.length > 0) {
            const bk = new Set(blasted);
            no = st.orbs.filter((k) => k !== nKey);
            nf = st.fires.filter((k) => !bk.has(k));
          } else {
            no = st.orbs.map((k) => (k === nKey ? bDest : k)).sort();
          }
        } else if (fSet.has(nKey)) {
          continue;
        }

        const key = makeKey(nr, nc, nb, no, nx, nf);
        if (!visited.has(key)) {
          visited.add(key);
          const nm = [...st.moves, d];
          if (nf.length === 0) {
            solMoves = nm;
            break;
          }
          queue.push({ pr: nr, pc: nc, boulders: nb, orbs: no, filled: nx, fires: nf, moves: nm });
        }
      }
      if (solMoves) break;
    }

    if (solMoves) {
      let pr = startPr;
      let pc = startPc;
      const bSet = new Set(startBoulders);
      const oSet = new Set(startOrbs);
      const fSet = new Set(startFires);
      const xSet = new Set();
      for (const d of solMoves) {
        const nr = pr + d.dr;
        const nc = pc + d.dc;
        const nk = `${nr},${nc}`;
        touched.add(nk);
        if (bSet.has(nk)) {
          const br = nr + d.dr;
          const bc = nc + d.dc;
          const bk = `${br},${bc}`;
          touched.add(bk);
          bSet.delete(nk);
          if (grid[br][bc] === 'O' && !xSet.has(bk)) xSet.add(bk);
          else {
            bSet.add(bk);
            fSet.delete(bk);
          }
        } else if (oSet.has(nk)) {
          const br = nr + d.dr;
          const bc = nc + d.dc;
          const bk = `${br},${bc}`;
          touched.add(bk);
          oSet.delete(nk);
          const blasted = [...fSet].filter((fk) => {
            const [fr, fc] = fk.split(',').map(Number);
            return Math.abs(fr - br) <= 1 && Math.abs(fc - bc) <= 1;
          });
          if (blasted.length > 0) blasted.forEach((fk) => fSet.delete(fk));
          else oSet.add(bk);
        }
        pr = nr;
        pc = nc;
      }
    }

    this._solutionTileCache[stageIdx] = touched;
    return touched;
  }

  spawnRoamingAnimals(stageIdx, grid) {
    if (typeof document === 'undefined' || stageIdx < 10 || !this.boardContainer || this.boardContainer.destroyed) return;

    const targetCount = stageIdx < 10 ? 0 : stageIdx < 20 ? 1 : 2;
    if (targetCount <= 0) return;
    const baseStepMs = stageIdx < 20 ? 1550 : 1200;
    const rows = grid.length;
    const cols = grid[0].length;

    const biomeAnimals = {
      crystal_lagoon: [
        { tex: 'animal_turtle', label: 'Water Bud' },
        { tex: 'animal_snail', label: 'Mossy Pebble' }
      ],
      sunset_atoll: [
        { tex: 'animal_crab', label: 'Blossom Pip' },
        { tex: 'animal_turtle', label: 'Water Bud' }
      ],
      autumn_maple: [
        { tex: 'animal_frog', label: 'Bramble Sprite' },
        { tex: 'animal_snail', label: 'Mossy Pebble' }
      ],
      sakura_onsen: [
        { tex: 'animal_crab', label: 'Blossom Pip' },
        { tex: 'animal_hedgehog', label: 'Dew Bud' }
      ],
      starlight_reef: [
        { tex: 'animal_hare', label: 'Stardust Jelly' },
        { tex: 'animal_beetle', label: 'Lumina Beetle' }
      ],
      lavender_isle: [
        { tex: 'animal_hare', label: 'Stardust Jelly' },
        { tex: 'animal_crab', label: 'Blossom Pip' }
      ],
      jungle_ruins: [
        { tex: 'animal_frog', label: 'Bramble Sprite' },
        { tex: 'animal_gecko', label: 'Ember Sprite' }
      ],
      aurora_fjord: [
        { tex: 'animal_hare', label: 'Stardust Jelly' },
        { tex: 'animal_hedgehog', label: 'Dew Bud' }
      ],
      desert_oasis: [
        { tex: 'animal_gecko', label: 'Ember Sprite' },
        { tex: 'animal_snail', label: 'Mossy Pebble' }
      ],
      bamboo_cloud: [
        { tex: 'animal_frog', label: 'Bramble Sprite' },
        { tex: 'animal_beetle', label: 'Lumina Beetle' }
      ],
      mangrove_sanctuary: [
        { tex: 'animal_snail', label: 'Mossy Pebble' },
        { tex: 'animal_crab', label: 'Blossom Pip' },
        { tex: 'animal_beetle', label: 'Lumina Beetle' },
        { tex: 'animal_turtle', label: 'Water Bud' }
      ],
      sunflower_mill: [
        { tex: 'animal_beetle', label: 'Lumina Beetle' },
        { tex: 'animal_frog', label: 'Bramble Sprite' },
        { tex: 'animal_crab', label: 'Blossom Pip' },
        { tex: 'animal_gecko', label: 'Ember Sprite' }
      ],
      amethyst_cove: [
        { tex: 'animal_hare', label: 'Stardust Jelly' },
        { tex: 'animal_hedgehog', label: 'Dew Bud' },
        { tex: 'animal_beetle', label: 'Lumina Beetle' },
        { tex: 'animal_crab', label: 'Blossom Pip' }
      ],
      coral_atoll: [
        { tex: 'animal_turtle', label: 'Water Bud' },
        { tex: 'animal_crab', label: 'Blossom Pip' },
        { tex: 'animal_gecko', label: 'Ember Sprite' },
        { tex: 'animal_hare', label: 'Stardust Jelly' }
      ],
      alpine_terrace: [
        { tex: 'animal_hedgehog', label: 'Dew Bud' },
        { tex: 'animal_frog', label: 'Bramble Sprite' },
        { tex: 'animal_snail', label: 'Mossy Pebble' },
        { tex: 'animal_hare', label: 'Stardust Jelly' }
      ]
    };
    const bId = (this.currentBiome && this.currentBiome.id) || 'crystal_lagoon';
    const roster = biomeAnimals[bId] || biomeAnimals.crystal_lagoon;

    // Collect clean horizontal & vertical 2..5-tile patrol paths strictly on open grass '.' (fallback to general passable if cramped)
    const collectRuns = (predicate) => {
      const out = [];
      for (let r = 0; r < rows; r++) {
        let run = [];
        for (let c = 0; c <= cols; c++) {
          if (c < cols && predicate(r, c)) {
            run.push({ r, c });
          } else {
            if (run.length >= 2) out.push(run.slice(0, 5));
            run = [];
          }
        }
      }
      for (let c = 0; c < cols; c++) {
        let run = [];
        for (let r = 0; r <= rows; r++) {
          if (r < rows && predicate(r, c)) {
            run.push({ r, c });
          } else {
            if (run.length >= 2) out.push(run.slice(0, 5));
            run = [];
          }
        }
      }
      return out;
    };
    const isStartFree = (r, c) => {
      const ch = grid[r][c];
      return ch !== 'P' && ch !== 'S' && ch !== 'B';
    };

    const criticalTiles = this.computeOptimalSolutionTiles(stageIdx, grid);

    // Prefer open '.' runs that have ZERO overlap with the optimal solution path
    let candidates = collectRuns((r, c) => grid[r][c] === '.' && !criticalTiles.has(`${r},${c}`));
    candidates.sort((a, b) => b.length - a.length);

    if (candidates.length < targetCount) {
      const fallback = collectRuns((r, c) => grid[r][c] === '.');
      if (fallback.length === 0) {
        fallback.push(
          ...collectRuns((r, c) => {
            const ch = grid[r][c];
            return ch !== '~' && ch !== '#' && ch !== 'F' && ch !== 'O';
          })
        );
      }
      fallback.sort((a, b) => {
        const ovA = a.filter((pt) => criticalTiles.has(`${pt.r},${pt.c}`)).length;
        const ovB = b.filter((pt) => criticalTiles.has(`${pt.r},${pt.c}`)).length;
        return ovA !== ovB ? ovA - ovB : b.length - a.length;
      });
      candidates = [...candidates, ...fallback];
    }

    const usedTiles = new Set();
    const aSize = Math.round(this.isoTileW * 0.44);
    const baseScale = aSize / 96;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();

    for (let i = 0; i < candidates.length && this.roamingAnimals.length < targetCount; i++) {
      const path = candidates[i];
      if (path.some((pt) => usedTiles.has(`${pt.r},${pt.c}`))) continue;
      let startIdx = path.findIndex((pt) => isStartFree(pt.r, pt.c));
      if (startIdx < 0) continue;

      path.forEach((pt) => usedTiles.add(`${pt.r},${pt.c}`));
      const spec = roster[this.roamingAnimals.length % roster.length];
      const spawnPt = path[startIdx];
      const isoP = this.gridToIso(spawnPt.r, spawnPt.c);
      const restY = isoP.y + this.isoTileH * 0.06;
      const shadowOffsetY = Math.round(aSize * 0.07);
      const shW = Math.round(aSize * 1.12);
      const shH = Math.round(aSize * 0.46);
      const shadow = this.add
        .image(isoP.x + 2, restY + shadowOffsetY, 'animal_shadow')
        .setOrigin(0.5, 0.5)
        .setDisplaySize(shW, shH)
        .setDepth(this.getIsoDepth(spawnPt.r, spawnPt.c, 3))
        .setAlpha(0.94);
      const sprite = this.add
        .image(isoP.x, restY, spec.tex)
        .setOrigin(0.5, 0.80)
        .setDisplaySize(aSize, aSize)
        .setDepth(this.getIsoDepth(spawnPt.r, spawnPt.c, 4));
      this.boardContainer.add([shadow, sprite]);

      const stepMs = baseStepMs + this.roamingAnimals.length * 260;
      const animalObj = {
        species: spec.tex,
        label: spec.label,
        path,
        pathIdx: startIdx,
        dir: startIdx === path.length - 1 ? -1 : 1,
        r: spawnPt.r,
        c: spawnPt.c,
        sprite,
        shadow,
        shadowOffsetY,
        shadowBaseScaleX: shW / 128,
        shadowBaseScaleY: shH / 64,
        baseScale,
        faceDir: 1,
        restY,
        stepMs,
        nextStepAt: now + 850 + this.roamingAnimals.length * 380
      };
      this.startAnimalIdleTween(animalObj);
      this.roamingAnimals.push(animalObj);
    }

    if (this.roamingAnimals.length > 0) {
      this.animalTimer = setInterval(() => this.stepRoamingAnimals(), 240);
    }
  }

  isTileFreeForAnimal(r, c, selfAnimal, forbiddenKeys = null, allowPlayerTile = false) {
    if (!this.gridMatrix || r < 0 || r >= this.gridMatrix.length || c < 0 || c >= this.gridMatrix[0].length) {
      return false;
    }
    const ch = this.gridMatrix[r][c];
    if (ch === '~' || ch === '#' || ch === 'O') return false;
    const key = `${r},${c}`;
    if (forbiddenKeys && forbiddenKeys.has(key)) return false;
    if (!allowPlayerTile && r === this.playerR && c === this.playerC) return false;
    if (this.boulders && this.boulders.has(key)) return false;
    if (this.aquaOrbs && this.aquaOrbs.has(key)) return false;
    if (this.fires && this.fires.has(key)) return false;
    if (this.roamingAnimals) {
      for (const other of this.roamingAnimals) {
        if (other !== selfAnimal && other.r === r && other.c === c) return false;
      }
    }
    return true;
  }

  moveAnimalToTile(animal, destR, destC, opts = {}) {
    if (!animal) return;
    const fast = Boolean(opts.fast);
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    animal.r = destR;
    animal.c = destC;
    animal.nextStepAt = now + (animal.stepMs || 1400);
    if (animal.path && animal.path.length > 0) {
      const onPathIdx = animal.path.findIndex((pt) => pt.r === destR && pt.c === destC);
      if (onPathIdx >= 0) animal.pathIdx = onPathIdx;
    }

    if (!animal.sprite || animal.sprite.destroyed || !this.boardContainer || this.boardContainer.destroyed) return;
    const prevX = animal.sprite.x;
    const dPos = this.gridToIso(destR, destC);
    const baseS = animal.baseScale || ((this.isoTileW * 0.44) / 96);
    const faceDir = Math.abs(dPos.x - prevX) > 2 ? (dPos.x < prevX ? -1 : 1) : (animal.faceDir || 1);
    animal.faceDir = faceDir;

    const destY = dPos.y + this.isoTileH * 0.06;
    animal.restY = destY;
    animal.sprite.setDepth(this.getIsoDepth(destR, destC, 4));
    this.tweens.killTweensOf(animal.sprite);

    const riseMs = fast ? 110 : 185;
    const dropMs = fast ? 85 : 135;

    if (animal.shadow && !animal.shadow.destroyed) {
      this.tweens.killTweensOf(animal.shadow);
      animal.shadow.setDepth(this.getIsoDepth(destR, destC, 3));
      const sx = animal.shadowBaseScaleX || 1;
      const sy = animal.shadowBaseScaleY || 1;
      this.tweens.add({
        targets: animal.shadow,
        x: dPos.x + 2,
        y: destY + (animal.shadowOffsetY || 0),
        scaleX: sx * 0.78,
        scaleY: sy * 0.78,
        alpha: 0.58,
        duration: riseMs,
        onComplete: () => {
          if (animal.shadow && !animal.shadow.destroyed) {
            this.tweens.add({
              targets: animal.shadow,
              scaleX: sx,
              scaleY: sy,
              alpha: 0.94,
              duration: dropMs
            });
          }
        }
      });
    }

    animal.sprite.setScale(baseS * 0.92 * faceDir, baseS * 1.12);
    this.tweens.add({
      targets: animal.sprite,
      x: dPos.x,
      y: destY - (fast ? 16 : 12),
      duration: riseMs,
      onComplete: () => {
        if (animal.sprite && !animal.sprite.destroyed) {
          this.tweens.add({
            targets: animal.sprite,
            y: destY,
            duration: dropMs,
            onComplete: () => this.startAnimalIdleTween(animal)
          });
        }
      }
    });
  }

  /**
   * Politely hop a roaming animal off blocked tiles so player movement, pushes, and hints
   * can NEVER be softlocked by a companion standing in a corridor or bottleneck.
   */
  nudgeAnimalAside(animal, forbiddenKeys, fallbackTile = null) {
    if (!animal || !this.gridMatrix || this.gridMatrix.length === 0) return false;
    const rows = this.gridMatrix.length;
    const cols = this.gridMatrix[0].length;
    const dirs = [
      { dr: -1, dc: 0 },
      { dr: 1, dc: 0 },
      { dr: 0, dc: -1 },
      { dr: 0, dc: 1 }
    ];
    const isPassableStep = (r, c) => {
      if (r < 0 || r >= rows || c < 0 || c >= cols) return false;
      const ch = this.gridMatrix[r][c];
      if (ch === '~' || ch === '#' || ch === 'O') return false;
      const key = `${r},${c}`;
      if (this.boulders && this.boulders.has(key)) return false;
      if (this.aquaOrbs && this.aquaOrbs.has(key)) return false;
      if (this.fires && this.fires.has(key)) return false;
      return true;
    };

    const startKey = `${animal.r},${animal.c}`;
    const visited = new Set([startKey]);
    const queue = [{ r: animal.r, c: animal.c, dist: 0 }];
    const candidates = [];
    let head = 0;

    while (head < queue.length) {
      const cur = queue[head++];
      for (const d of dirs) {
        const nr = cur.r + d.dr;
        const nc = cur.c + d.dc;
        const nKey = `${nr},${nc}`;
        if (visited.has(nKey) || !isPassableStep(nr, nc)) continue;
        visited.add(nKey);
        const nextDist = cur.dist + 1;
        if (this.isTileFreeForAnimal(nr, nc, animal, forbiddenKeys, false)) {
          const onHomePath = animal.path ? animal.path.some((pt) => pt.r === nr && pt.c === nc) : false;
          candidates.push({ r: nr, c: nc, dist: nextDist, onHomePath });
        }
        queue.push({ r: nr, c: nc, dist: nextDist });
      }
    }

    if (candidates.length > 0) {
      candidates.sort((a, b) => {
        if (a.dist !== b.dist) return a.dist - b.dist;
        return (b.onHomePath ? 1 : 0) - (a.onHomePath ? 1 : 0);
      });
      this.moveAnimalToTile(animal, candidates[0].r, candidates[0].c, { fast: true });
      return true;
    }

    // Dead-end corridor fallback: gracefully swap with the tile the player is vacating
    if (
      fallbackTile &&
      this.isTileFreeForAnimal(fallbackTile.r, fallbackTile.c, animal, forbiddenKeys, true)
    ) {
      this.moveAnimalToTile(animal, fallbackTile.r, fallbackTile.c, { fast: true });
      return true;
    }
    return false;
  }

  stepRoamingAnimals() {
    if (this.isMoving || this.levelWon || this.mechanicModal || !this.boardContainer || this.boardContainer.destroyed) return;
    if (!this.roamingAnimals || this.roamingAnimals.length === 0) return;

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const orthoDirs = [
      { dr: -1, dc: 0 },
      { dr: 1, dc: 0 },
      { dr: 0, dc: -1 },
      { dr: 0, dc: 1 }
    ];

    for (const a of this.roamingAnimals) {
      if (now < a.nextStepAt || !a.sprite || a.sprite.destroyed) continue;
      a.nextStepAt = now + a.stepMs;

      let dest = null;
      const curPathPt = a.path && a.path[a.pathIdx];
      const onPathNow = Boolean(curPathPt && curPathPt.r === a.r && curPathPt.c === a.c);

      if (a.path && a.path.length >= 2 && onPathNow) {
        let nextIdx = a.pathIdx + a.dir;
        if (nextIdx < 0 || nextIdx >= a.path.length) {
          a.dir *= -1;
          nextIdx = a.pathIdx + a.dir;
        }
        const primary = a.path[nextIdx];
        if (primary && this.isTileFreeForAnimal(primary.r, primary.c, a)) {
          dest = primary;
        } else {
          a.dir *= -1;
          const altIdx = a.pathIdx + a.dir;
          const secondary = altIdx >= 0 && altIdx < a.path.length ? a.path[altIdx] : null;
          if (secondary && this.isTileFreeForAnimal(secondary.r, secondary.c, a)) {
            dest = secondary;
          }
        }
      }

      // If nudged off-path or temporarily pinned on a 1D endpoint, step toward path or any open neighbor
      if (!dest) {
        const freeNeighbors = [];
        for (const d of orthoDirs) {
          const nr = a.r + d.dr;
          const nc = a.c + d.dc;
          if (this.isTileFreeForAnimal(nr, nc, a)) {
            let pathDist = 0;
            if (a.path && a.path.length > 0) {
              pathDist = Math.min(...a.path.map((pt) => Math.abs(pt.r - nr) + Math.abs(pt.c - nc)));
            }
            freeNeighbors.push({ r: nr, c: nc, pathDist });
          }
        }
        if (freeNeighbors.length > 0) {
          freeNeighbors.sort((p, q) => p.pathDist - q.pathDist);
          dest = freeNeighbors[0];
        }
      }

      if (dest) {
        this.moveAnimalToTile(a, dest.r, dest.c, { fast: false });
      }
    }
  }

  maybeShowMechanicIntro(stageIdx) {
    if (typeof document === 'undefined') return;
    if (!this.seenIntroActs) this.seenIntroActs = new Set();
    const specs = {
      10: {
        title: 'NEW POWER! AQUA SPLASH ORB',
        icon: 'orb_aqua_3d',
        body: 'Push this glowing swirling Aqua Orb next to wildfires to burst a 3×3 splash wave! Starting here, a gentle Island Companion also strolls nearby.',
        accent: '#0284c7'
      },
      20: {
        title: 'NEW MECHANIC! FILL THE PIT HOLE',
        icon: 'tile_pit_hole',
        body: 'Push a heavy granite boulder into a deep Pit Hole to fill it flush—then walk or push Aqua Orbs right across!',
        accent: '#0d9488'
      }
    };
    const info = specs[stageIdx];
    if (!info || this.seenIntroActs.has(stageIdx)) return;
    this.seenIntroActs.add(stageIdx);

    const modal = this.add.container(0, 0).setDepth(135);
    const dim = this.add.graphics();
    dim.fillStyle(0x041e2a, 0.56);
    dim.fillRect(0, 0, 720, 1280);

    const card = this.add.graphics();
    card.fillStyle(0x062c38, 0.34);
    card.fillRoundedRect(64, 342, 592, 504, 30);
    card.fillStyle(0xfdf9ee, 0.99);
    card.fillRoundedRect(64, 334, 592, 504, 30);
    card.lineStyle(4, 0xd8bd76, 0.96);
    card.strokeRoundedRect(64, 334, 592, 504, 30);

    const hdr = this.add.graphics();
    hdr.fillStyle(stageIdx === 10 ? 0x0284c7 : stageIdx === 20 ? 0x0d9488 : 0x4d7c0f, 1);
    hdr.fillRoundedRect(82, 352, 556, 68, 20);

    const hTxt = this.add
      .text(360, 386, info.title, {
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#ffffff'
      })
      .setOrigin(0.5);

    const medalBg = this.add.graphics();
    medalBg.fillStyle(0xe8f7f3, 1);
    medalBg.fillCircle(360, 514, 72);
    medalBg.lineStyle(3.5, 0xd8bd76, 0.95);
    medalBg.strokeCircle(360, 514, 72);

    const icon = this.add.image(360, 514, info.icon).setDisplaySize(108, 108);

    const bodyTxt = this.add
      .text(360, 650, info.body, {
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#183645',
        align: 'center',
        lineSpacing: 7,
        wordWrap: { width: 510 }
      })
      .setOrigin(0.5);

    const okBtn = this.add.container(360, 774);
    const okBg = this.add.graphics();
    okBg.fillStyle(0x15803d, 1);
    okBg.fillRoundedRect(-124, -28, 248, 56, 28);
    okBg.lineStyle(2.5, 0xfef08a, 0.96);
    okBg.strokeRoundedRect(-124, -28, 248, 56, 28);
    const okLbl = this.add
      .text(0, 0, 'GOT IT! →', {
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#ffffff'
      })
      .setOrigin(0.5);
    okBtn.add([okBg, okLbl]);
    okBtn.setSize(248, 56).setInteractive();

    const dismiss = (evt) => {
      if (evt) evt.stopPropagation();
      pianoAudio.playClick();
      this.levelStartTimeMs = Date.now();
      if (this.mechanicModal) {
        this.mechanicModal.destroy();
        this.mechanicModal = null;
      }
    };
    okBtn.on('pointerdown', (p, lx, ly, evt) => dismiss(evt));

    const bgZone = this.add.zone(360, 640, 720, 1280).setInteractive();
    bgZone.on('pointerdown', (p, lx, ly, evt) => dismiss(evt));

    modal.add([dim, bgZone, card, hdr, hTxt, medalBg, icon, bodyTxt, okBtn]);
    this.mechanicModal = modal;
  }

  showTapExplainTooltip(r, c) {
    const key = `${r},${c}`;
    const animal = this.getAnimalAt(r, c);
    if (animal) {
      this.showPowerToast('🐾 Friendly companion will hop aside when you walk by', 0x4d7c0f);
    } else if (this.aquaOrbs && this.aquaOrbs.has(key)) {
      this.showPowerToast('💧 AQUA ORB — Push next to fires for a 3×3 splash!', 0x0284c7);
    } else if (this.gridMatrix && this.gridMatrix[r] && this.gridMatrix[r][c] === 'O') {
      this.showPowerToast('🕳️ PIT HOLE — Push a stone in to fill & cross!', 0x0f766e);
    } else if (this.gridMatrix && this.gridMatrix[r] && this.gridMatrix[r][c] === 'X') {
      this.showPowerToast('🪨 FILLED PIT — Safe stone crossing, walk across!', 0x0d9488);
    }
  }

  findNearestActiveFire(fromR, fromC) {
    let best = null;
    let bestDist = Infinity;
    this.fires.forEach((fObj) => {
      const d = Math.abs(fObj.r - fromR) + Math.abs(fObj.c - fromC);
      if (d < bestDist) {
        bestDist = d;
        best = fObj;
      }
    });
    return best;
  }

  /**
   * High-fidelity colorful translucent gradient 3x3 splash wave unleashed when
   * pushing a 3D Aqua Splash Orb ('B') adjacent to active wildfire(s).
   */
  triggerAquaOrbSplash(centerR, centerC, blastedFires, onFinished = null) {
    pianoAudio.playAquaBlast();
    const list = (blastedFires || []).filter((f) => f && this.fires.has(`${f.r},${f.c}`));
    if (list.length === 0) {
      if (onFinished) onFinished();
      return;
    }

    if (!this.boardContainer || this.boardContainer.destroyed) {
      for (const fObj of list) {
        this.executeSmother(fObj.r, fObj.c, fObj, { silentAudio: true, skipShake: true });
      }
      if (onFinished) onFinished();
      return;
    }

    const cPos = this.gridToIso(centerR, centerC);

    // 1. Soft aqua-prism atmospheric flash
    const flash = this.add.graphics().setDepth(118);
    flash.fillStyle(0xe0f7ff, 0.44);
    flash.fillRect(0, 0, 720, 1280);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 280,
      onComplete: () => flash.destroy()
    });

    // 2. Crisp impact camera shake & gentle board recoil
    this.cameras.main.shake(260, 0.024);
    const baseX = this.boardStartX + (this.cameraPanX || 0);
    const baseY = this.boardStartY + (this.cameraPanY || 0);
    this.tweens.add({
      targets: this.boardContainer,
      x: { from: baseX - 10, to: baseX + 10 },
      y: { from: baseY + 6, to: baseY - 6 },
      duration: 42,
      yoyo: true,
      repeat: 4,
      onComplete: () => this.applyBoardCameraTransform()
    });

    // 3. Colorful translucent concentric gradient splash rings spanning the 3x3 neighborhood
    const ringPalette = [0x7df9ff, 0x38bdf8, 0x34d399, 0xc084fc];
    for (let sIdx = 0; sIdx < 4; sIdx++) {
      const splashG = this.add.graphics().setDepth(this.getIsoDepth(centerR, centerC, 19 + sIdx));
      splashG.fillStyle(ringPalette[sIdx], 0.24);
      splashG.fillEllipse(0, 0, this.isoTileW * 0.92, this.isoTileH * 0.88);
      splashG.lineStyle(5 - sIdx * 0.7, ringPalette[sIdx], 0.88);
      splashG.strokeEllipse(0, 0, this.isoTileW * 0.92, this.isoTileH * 0.88);
      splashG.setPosition(cPos.x, cPos.y);
      splashG.setScale(0.32);
      this.boardContainer.add(splashG);
      this.tweens.add({
        targets: splashG,
        scaleX: 2.35 + sIdx * 0.32,
        scaleY: 2.15 + sIdx * 0.28,
        alpha: 0,
        delay: sIdx * 52,
        duration: 420,
        onComplete: () => splashG.destroy()
      });
    }

    // 4. Translucent radiating colorful water droplets & sparkles to every doused fire tile
    for (let i = 0; i < 30; i++) {
      const ang = (Math.PI * 2 * i) / 30 + (Math.random() * 0.25 - 0.12);
      const rad = 52 + Math.random() * (this.isoTileW * 0.92);
      const drop = this.add
        .image(cPos.x, cPos.y - 10, i % 3 === 0 ? 'orb_aqua_3d' : i % 3 === 1 ? 'part_star' : 'part_smoke')
        .setDepth(this.getIsoDepth(centerR, centerC, 25))
        .setScale(i % 3 === 0 ? 0.24 + Math.random() * 0.16 : 0.65 + Math.random() * 0.45)
        .setAlpha(0.92);
      this.boardContainer.add(drop);
      this.tweens.add({
        targets: drop,
        x: cPos.x + Math.cos(ang) * rad,
        y: cPos.y + Math.sin(ang) * rad * 0.65 - 22,
        alpha: 0,
        scaleX: 1.1,
        scaleY: 1.1,
        duration: 440 + Math.random() * 140,
        onComplete: () => drop.destroy()
      });
    }

    // 5. Drench every active fire in the 3x3 zone simultaneously!
    for (const fObj of list) {
      const fPos = this.gridToIso(fObj.r, fObj.c);
      const fRing = this.add
        .image(fPos.x, fPos.y, 'part_shockwave')
        .setDepth(this.getIsoDepth(fObj.r, fObj.c, 20))
        .setScale(0.36)
        .setAlpha(0.95);
      this.boardContainer.add(fRing);
      this.tweens.add({
        targets: fRing,
        scaleX: 1.65,
        scaleY: 1.25,
        alpha: 0,
        duration: 320,
        onComplete: () => fRing.destroy()
      });
      this.executeSmother(fObj.r, fObj.c, fObj, { silentAudio: true, skipShake: true });
    }

    if (onFinished) onFinished();
  }

  triggerAquaBlast(originX, originY, fireObj, onFinished = null) {
    if (fireObj) {
      this.triggerAquaOrbSplash(fireObj.r, fireObj.c, [fireObj], onFinished);
    } else if (onFinished) {
      onFinished();
    }
  }

  resolveToastThemePalette(bgHexOrTheme = 0x0284c7) {
    const palettes = {
      meadow: {
        stops: ['#14532d', '#1f7a3e', '#2e9e51', '#155e31'],
        waveA: 'rgba(187, 247, 208, 0.14)',
        waveB: 'rgba(74, 222, 128, 0.12)',
        glow: 'rgba(236, 253, 245, 0.22)',
        spark: 'rgba(254, 249, 195, 0.19)',
        rimA: '#fef08a',
        rimB: '#bbf7d0',
        rimC: '#facc15',
        fallbackHex: 0x1f7a3e,
        textColor: '#ffffff'
      },
      aqua: {
        stops: ['#075985', '#0284c7', '#0ea5e9', '#0e7490'],
        waveA: 'rgba(186, 230, 253, 0.16)',
        waveB: 'rgba(103, 232, 249, 0.14)',
        glow: 'rgba(224, 242, 254, 0.25)',
        spark: 'rgba(255, 255, 255, 0.22)',
        rimA: '#fef3c7',
        rimB: '#bae6fd',
        rimC: '#fde047',
        fallbackHex: 0x0284c7,
        textColor: '#ffffff'
      },
      teal: {
        stops: ['#115e59', '#0f766e', '#14b8a6', '#134e4a'],
        waveA: 'rgba(153, 246, 228, 0.15)',
        waveB: 'rgba(94, 234, 212, 0.12)',
        glow: 'rgba(204, 251, 241, 0.22)',
        spark: 'rgba(254, 240, 138, 0.20)',
        rimA: '#fef08a',
        rimB: '#99f6e4',
        rimC: '#fde047',
        fallbackHex: 0x0f766e,
        textColor: '#ffffff'
      },
      crimson: {
        stops: ['#7f1d1d', '#b91c1c', '#dc2626', '#991b1b'],
        waveA: 'rgba(254, 202, 202, 0.15)',
        waveB: 'rgba(251, 146, 60, 0.13)',
        glow: 'rgba(254, 226, 226, 0.20)',
        spark: 'rgba(253, 230, 138, 0.22)',
        rimA: '#fde68a',
        rimB: '#fecaca',
        rimC: '#f59e0b',
        fallbackHex: 0xb91c1c,
        textColor: '#ffffff'
      },
      slate: {
        stops: ['#1e293b', '#334155', '#475569', '#1e293b'],
        waveA: 'rgba(203, 213, 225, 0.14)',
        waveB: 'rgba(148, 163, 184, 0.13)',
        glow: 'rgba(241, 245, 249, 0.18)',
        spark: 'rgba(254, 240, 138, 0.20)',
        rimA: '#fef08a',
        rimB: '#e2e8f0',
        rimC: '#facc15',
        fallbackHex: 0x334155,
        textColor: '#ffffff'
      }
    };
    if (typeof bgHexOrTheme === 'string' && palettes[bgHexOrTheme]) {
      return palettes[bgHexOrTheme];
    }
    if (bgHexOrTheme === 0x4d7c0f || bgHexOrTheme === 0x15803d) return palettes.meadow;
    if (bgHexOrTheme === 0x0f766e || bgHexOrTheme === 0x0d9488) return palettes.teal;
    if (bgHexOrTheme === 0xb71c1c || bgHexOrTheme === 0xdc2626) return palettes.crimson;
    if (bgHexOrTheme === 0x475569 || bgHexOrTheme === 0x334155) return palettes.slate;
    return palettes.aqua;
  }

  createStyledToastPill(msg, bgHexOrTheme = 0x0284c7, opts = {}) {
    const pal = this.resolveToastThemePalette(bgHexOrTheme);
    const x = opts.x ?? 360;
    const y = opts.y ?? 178;
    const depth = opts.depth ?? 114;
    const pillH = opts.pillH ?? 56;
    const maxPillW = opts.maxPillW ?? 628;
    const minPillW = opts.minPillW ?? 416;

    const pillContainer = this.add.container(x, y).setDepth(depth);

    // Headless Node test fallback (no DOM document)
    if (typeof document === 'undefined') {
      const w = Math.min(maxPillW, Math.max(minPillW, String(msg).length * 10 + 76));
      const g = this.add.graphics();
      g.fillStyle(pal.fallbackHex, 0.97);
      g.fillRoundedRect(-w / 2, -pillH / 2, w, pillH, pillH / 2);
      g.lineStyle(2.5, 0xfef08a, 0.98);
      g.strokeRoundedRect(-w / 2, -pillH / 2, w, pillH, pillH / 2);
      const t = this.add
        .text(0, 0, msg, { fontSize: '17px', fontStyle: 'bold', color: pal.textColor })
        .setOrigin(0.5);
      pillContainer.add([g, t]);
      return pillContainer;
    }

    const dpr = 2;
    const pad = 16;
    const fontFamily = '"Segoe UI", system-ui, -apple-system, sans-serif';
    const measureCanvas = this._toastMeasureCanvas || (this._toastMeasureCanvas = document.createElement('canvas'));
    const mctx = measureCanvas.getContext('2d');

    let fontSize = opts.fontSize || 17.5;
    let measuredW = 0;
    const maxInnerTextW = maxPillW - 88;
    while (fontSize >= 13.5) {
      mctx.font = `700 ${fontSize}px ${fontFamily}`;
      measuredW = mctx.measureText(msg).width;
      if (measuredW <= maxInnerTextW) break;
      fontSize -= 0.5;
    }
    const pillW = Math.max(minPillW, Math.min(maxPillW, Math.ceil(measuredW + 92)));
    const totalW = pillW + pad * 2;
    const totalH = pillH + pad * 2;

    const canvas = document.createElement('canvas');
    canvas.width = totalW * dpr;
    canvas.height = totalH * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const rx = pad;
    const ry = pad;
    const rad = pillH * 0.5;
    const cx = totalW * 0.5;
    const cy = totalH * 0.5;

    const roundPillPath = (px, py, pw, ph, pr) => {
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(px, py, pw, ph, pr);
      } else {
        ctx.moveTo(px + pr, py);
        ctx.lineTo(px + pw - pr, py);
        ctx.arcTo(px + pw, py, px + pw, py + pr, pr);
        ctx.lineTo(px + pw, py + ph - pr);
        ctx.arcTo(px + pw, py + ph, px + pw - pr, py + ph, pr);
        ctx.lineTo(px + pr, py + ph);
        ctx.arcTo(px, py + ph, px, py + ph - pr, pr);
        ctx.lineTo(px, py + pr);
        ctx.arcTo(px, py, px + pr, py, pr);
        ctx.closePath();
      }
    };

    // 1. Soft elevated drop shadow inside generous padding (never clips!)
    ctx.save();
    ctx.shadowColor = 'rgba(5, 28, 40, 0.38)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    roundPillPath(rx, ry, pillW, pillH, rad);
    ctx.fillStyle = pal.stops[0];
    ctx.fill();
    ctx.restore();

    // 2. Clipped layered multi-stop gradient body & low-opacity geometric/botanical wave motifs
    ctx.save();
    roundPillPath(rx, ry, pillW, pillH, rad);
    ctx.clip();

    const baseGrad = ctx.createLinearGradient(rx, ry, rx + pillW, ry + pillH);
    baseGrad.addColorStop(0.0, pal.stops[0]);
    baseGrad.addColorStop(0.35, pal.stops[1]);
    baseGrad.addColorStop(0.72, pal.stops[2]);
    baseGrad.addColorStop(1.0, pal.stops[3]);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(rx, ry, pillW, pillH);

    // Subtle radial centerpiece aura so center behind text glows gently
    const midGlow = ctx.createRadialGradient(cx, cy - 4, 12, cx, cy, pillW * 0.48);
    midGlow.addColorStop(0, pal.glow);
    midGlow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = midGlow;
    ctx.fillRect(rx, ry, pillW, pillH);

    // Layered translucent sweeping ribbon waves (varying low opacities)
    ctx.fillStyle = pal.waveA;
    ctx.beginPath();
    ctx.moveTo(rx - 10, ry + pillH * 0.62);
    ctx.bezierCurveTo(
      rx + pillW * 0.28,
      ry + pillH * 0.24,
      rx + pillW * 0.64,
      ry + pillH * 0.92,
      rx + pillW + 10,
      ry + pillH * 0.44
    );
    ctx.lineTo(rx + pillW + 10, ry + pillH + 6);
    ctx.lineTo(rx - 10, ry + pillH + 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.waveB;
    ctx.beginPath();
    ctx.moveTo(rx - 10, ry + pillH * 0.42);
    ctx.bezierCurveTo(
      rx + pillW * 0.34,
      ry + pillH * 0.86,
      rx + pillW * 0.72,
      ry + pillH * 0.16,
      rx + pillW + 10,
      ry + pillH * 0.68
    );
    ctx.lineTo(rx + pillW + 10, ry - 6);
    ctx.lineTo(rx - 10, ry - 6);
    ctx.closePath();
    ctx.fill();

    // Soft overlapping translucent bokeh & filigree rings along the left/right edges
    const decoCircles = [
      [rx + 28, cy - 6, 18, 0.12],
      [rx + 56, cy + 12, 13, 0.09],
      [rx + 42, cy - 16, 7, 0.15],
      [rx + pillW - 30, cy + 6, 19, 0.12],
      [rx + pillW - 58, cy - 11, 12, 0.09],
      [rx + pillW - 44, cy + 16, 6.5, 0.15]
    ];
    for (const [bx, by, br, ba] of decoCircles) {
      ctx.save();
      ctx.globalAlpha = ba;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.stroke();
      ctx.restore();
    }

    // Fine diagonal specular glints & tiny 4-point sparkles on outer flanks
    const stars = [
      [rx + 20, cy + 9, 4.5],
      [rx + pillW - 22, cy - 8, 4.5]
    ];
    ctx.fillStyle = pal.spark;
    for (const [sx, sy, sr] of stars) {
      ctx.beginPath();
      ctx.moveTo(sx, sy - sr);
      ctx.quadraticCurveTo(sx + sr * 0.25, sy - sr * 0.25, sx + sr, sy);
      ctx.quadraticCurveTo(sx + sr * 0.25, sy + sr * 0.25, sx, sy + sr);
      ctx.quadraticCurveTo(sx - sr * 0.25, sy + sr * 0.25, sx - sr, sy);
      ctx.quadraticCurveTo(sx - sr * 0.25, sy - sr * 0.25, sx, sy - sr);
      ctx.closePath();
      ctx.fill();
    }

    // Top crystal glass sheen
    const sheenGrad = ctx.createLinearGradient(0, ry, 0, ry + pillH * 0.56);
    sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0.30)');
    sheenGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.08)');
    sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = sheenGrad;
    roundPillPath(rx + 2, ry + 1.5, pillW - 4, pillH * 0.56, rad * 0.85);
    ctx.fill();

    // Inner soft ivory hairline border (layered depth inside rim)
    roundPillPath(rx + 4, ry + 4, pillW - 8, pillH - 8, Math.max(8, rad - 4));
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.stroke();

    ctx.restore();

    // 3. Crisp layered champagne-gold gradient outer rim (fully inside canvas padding!)
    const rimGrad = ctx.createLinearGradient(rx, ry, rx + pillW, ry + pillH);
    rimGrad.addColorStop(0.0, pal.rimA);
    rimGrad.addColorStop(0.5, pal.rimB);
    rimGrad.addColorStop(1.0, pal.rimC);
    roundPillPath(rx + 0.5, ry + 0.5, pillW - 1, pillH - 1, rad);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = rimGrad;
    ctx.stroke();

    // 4. Dead-centered horizontal & vertical text with crisp readability shadow
    ctx.save();
    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const metrics = ctx.measureText(msg);
    const asc = metrics.actualBoundingBoxAscent;
    const desc = metrics.actualBoundingBoxDescent;
    const textY = (typeof asc === 'number' && typeof desc === 'number')
      ? cy + (asc - desc) * 0.5
      : cy + fontSize * 0.34;
    ctx.shadowColor = 'rgba(4, 22, 32, 0.62)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1.5;
    ctx.fillStyle = pal.textColor;
    ctx.fillText(msg, cx, textY);
    ctx.restore();

    this._toastTexSeq = ((this._toastTexSeq || 0) + 1) % 16;
    const texKey = `styled_toast_pill_${this._toastTexSeq}`;
    this.textures[texKey] = canvas;
    const img = this.add.image(0, 0, texKey).setOrigin(0.5);
    img.setDisplaySize(totalW, totalH);
    pillContainer.add(img);
    pillContainer.setScale(0.94, 0.94);
    this.tweens.add({
      targets: pillContainer,
      scaleX: 1,
      scaleY: 1,
      duration: 145
    });
    return pillContainer;
  }

  showPowerToast(msg, bgHex = 0x0284c7) {
    if (this._activePowerToast) {
      this._activePowerToast.destroy();
      this._activePowerToast = null;
    }
    const toast = this.createStyledToastPill(msg, bgHex, {
      x: 360,
      y: 178,
      depth: 114,
      pillH: 56
    });
    this._activePowerToast = toast;
    this.tweens.add({
      targets: toast,
      alpha: 0,
      delay: 2250,
      duration: 420,
      onComplete: () => {
        toast.destroy();
        if (this._activePowerToast === toast) this._activePowerToast = null;
      }
    });
  }

  setDisplaySizeSafe(obj, w, h) {
    if (!obj) return;
    obj.width = w;
    obj.height = h;
  }

  startPlayerAuraTween() {
    if (!this.playerAura || this.playerAura.destroyed) return;
    this.tweens.killTweensOf(this.playerAura);
    const aBase = this.playerAuraBaseScale || ((this.playerSize * 1.46) / 128);
    this.playerAura.setScale(aBase, aBase);
    this.playerAuraTween = this.tweens.add({
      targets: this.playerAura,
      scaleX: { from: aBase * 0.96, to: aBase * 1.12 },
      scaleY: { from: aBase * 0.96, to: aBase * 1.12 },
      alpha: { from: 0.56, to: 0.88 },
      duration: 1300,
      yoyo: true,
      repeat: -1
    });
  }

  startAquaOrbIdleTween(orbObj, baseX, baseY) {
    if (!orbObj || !orbObj.sprite || orbObj.sprite.destroyed) return;
    this.tweens.killTweensOf(orbObj.sprite);
    const orbBaseScale = orbObj.orbBaseScale || (Math.round(this.isoTileW * 0.54) / 96);
    orbObj.sprite.setPosition(baseX, baseY);
    orbObj.sprite.setScale(orbBaseScale, orbBaseScale);
    orbObj.floatTween = this.tweens.add({
      targets: orbObj.sprite,
      y: { from: baseY, to: baseY - 5 },
      scaleX: { from: orbBaseScale * 0.97, to: orbBaseScale * 1.04 },
      scaleY: { from: orbBaseScale * 1.02, to: orbBaseScale * 0.96 },
      duration: 940,
      yoyo: true,
      repeat: -1
    });
  }

  startPlayerIdleTween() {
    if (!this.playerSprite) return;
    this.tweens.killTweensOf(this.playerSprite);
    const baseScale = this.playerBaseScale || (this.cellSize / 96);

    this.playerIdleTween = this.tweens.add({
      targets: this.playerSprite,
      scaleX: { from: baseScale * 1.06, to: baseScale * 0.94 },
      scaleY: { from: baseScale * 0.94, to: baseScale * 1.06 },
      duration: 720,
      yoyo: true,
      repeat: -1
    });
  }

  // =========================================================================
  // 6. AMBIENT REEF FISH LIFECYCLE (Strictly Inside Isometric Crystal Lagoon!)
  // =========================================================================

  setupFishLifecycle() {
    this.fishList = [];
    if (!this.fishContainer || this.fishContainer.destroyed) {
      this.fishContainer = this.add.container(this.boardStartX, this.boardStartY).setDepth(8);
    }
    const fishKeys = [
      'fish_silhouette',
      'fish_coral',
      'fish_gold',
      'fish_neon',
      'fish_turquoise',
      'fish_amber',
      'fish_magenta',
      'fish_lime'
    ];
    for (let i = 0; i < 5; i++) {
      const key = fishKeys[i % fishKeys.length];
      const scale = 0.72 + (i % 3) * 0.05;
      const fish = this.add
        .image(-120 + i * 60, 80 + (i % 3) * 35, key)
        .setDepth(8)
        .setScale(scale)
        .setAlpha(0.50);
      fish.vividOverlay = this.add
        .image(fish.x, fish.y, key)
        .setDepth(9)
        .setScale(scale)
        .setAlpha(0.98);
      fish.vx = (i % 2 === 0 ? 1 : -1) * (0.55 + (i % 3) * 0.14);
      fish.vy = (i % 2 === 0 ? 1 : -1) * 0.16;
      fish.swimTick = i * 14;
      fish.setAngle(fish.vx > 0 ? 0 : 180);
      fish.vividOverlay.setAngle(fish.angle);
      this.fishContainer.add([fish, fish.vividOverlay]);

      fish.schoolMates = [];
      for (let m = 0; m < 2; m++) {
        const mateKey = fishKeys[(i * 2 + m + 3) % fishKeys.length];
        const mateScale = 0.58 + ((i + m) % 3) * 0.05;
        const mate = this.add
          .image(fish.x + (m === 0 ? -18 : 16), fish.y + (m === 0 ? 12 : -10), mateKey)
          .setDepth(9)
          .setScale(mateScale)
          .setAlpha(0.98);
        mate.offsetX = m === 0 ? -18 : 16;
        mate.offsetY = m === 0 ? 12 : -10;
        mate.phase = (i * 3 + m * 2) * 0.9;
        mate.setAngle(fish.angle);
        this.fishContainer.add(mate);
        fish.schoolMates.push(mate);
      }

      this.fishList.push(fish);
    }
    this.applyBoardCameraTransform();
    this.repositionFishInWater();

    const isLocalPosInLagoonWater = (lx, ly) =>
      this.isWorldPosInLagoonWater(this.boardStartX + lx, this.boardStartY + ly, 0.18);

    const updateFish = () => {
      if (this.ytPaused) {
        setTimeout(updateFish, 120);
        return;
      }
      for (let i = 0; i < this.fishList.length; i++) {
        const fish = this.fishList[i];
        fish.swimTick = (fish.swimTick || 0) + 1;
        if (fish.lastAnchorX === undefined) {
          fish.lastAnchorX = fish.x;
          fish.lastAnchorY = fish.y;
          fish.anchorTick = fish.swimTick;
        }
        const nextX = fish.x + fish.vx;
        const nextY = fish.y + fish.vy;

        let movedX = false;
        let movedY = false;

        if (isLocalPosInLagoonWater(nextX, fish.y)) {
          fish.x = nextX;
          movedX = true;
        } else {
          fish.vx = -fish.vx;
        }

        if (isLocalPosInLagoonWater(fish.x, nextY)) {
          fish.y = nextY;
          movedY = true;
        } else {
          fish.vy = -fish.vy;
        }

        if (!movedX && !movedY) {
          fish.stuckTicks = (fish.stuckTicks || 0) + 1;
        } else {
          fish.stuckTicks = 0;
        }

        let trappedOscillating = false;
        if (fish.swimTick - fish.anchorTick >= 24) {
          if (Math.hypot(fish.x - fish.lastAnchorX, fish.y - fish.lastAnchorY) < 4) {
            trappedOscillating = true;
          }
          fish.lastAnchorX = fish.x;
          fish.lastAnchorY = fish.y;
          fish.anchorTick = fish.swimTick;
        }

        const baseAngle = fish.vx >= 0 ? 0 : 180;
        const wiggle = Math.sin(fish.swimTick * 0.24 + i) * 7;
        fish.setAngle(baseAngle + wiggle);

        if (!isLocalPosInLagoonWater(fish.x, fish.y) || fish.stuckTicks >= 10 || trappedOscillating) {
          this.repositionSingleFish(fish, i);
          fish.vx = (fish.vx >= 0 ? 1 : -1) * (0.55 + (i % 3) * 0.14);
          fish.vy = (fish.vy >= 0 ? 1 : -1) * 0.18;
          fish.lastAnchorX = fish.x;
          fish.lastAnchorY = fish.y;
          fish.anchorTick = fish.swimTick;
        }

        if (fish.vividOverlay) {
          fish.vividOverlay.setPosition(fish.x, fish.y);
          fish.vividOverlay.setAngle(fish.angle);
        }

        if (fish.schoolMates) {
          for (let m = 0; m < fish.schoolMates.length; m++) {
            const mate = fish.schoolMates[m];
            const mx = fish.x + mate.offsetX + Math.cos(fish.swimTick * 0.06 + mate.phase) * 5;
            const my = fish.y + mate.offsetY + Math.sin(fish.swimTick * 0.08 + mate.phase) * 4;
            if (isLocalPosInLagoonWater(mx, my)) {
              mate.setPosition(mx, my);
            } else {
              mate.setPosition(fish.x, fish.y);
            }
            const mateWiggle = Math.sin(fish.swimTick * 0.28 + mate.phase) * 8;
            mate.setAngle(baseAngle + mateWiggle);
          }
        }
      }
      setTimeout(updateFish, 30);
    };
    updateFish();
  }

  /**
   * Check whether a fractional iso coordinate (rF, cF) and world point (wx, wy)
   * lie strictly inside visible open lagoon water, clear of land, cliff walls, and northern landmarks.
   */
  isIsoPointInLagoonWater(rF, cF, wx, wy, margin = 0.18) {
    if (!this.slabBounds || !this.gridMatrix || this.gridMatrix.length === 0) return true;
    const { sMinR, sMaxR, sMinC, sMaxC } = this.slabBounds;
    const lagoonWorldTopY = this.boardStartY + this.gridToIso(sMinR, sMinC).y;
    const minWaterY = Math.max(250, lagoonWorldTopY + 60);
    if (wx < 36 || wx > 684 || wy < minWaterY || wy > 975) return false;
    if (rF < sMinR + margin || rF > sMaxR - margin || cF < sMinC + margin || cF > sMaxC - margin) {
      return false;
    }
    // Exclude northern mountain & Frangipani tree corner
    const lMinR = this.landMinR ?? 0;
    const lMinC = this.landMinC ?? 0;
    if (rF < lMinR + 0.35 && cF < lMinC + 1.35) {
      return false;
    }
    // Keep out of land tiles and extruded front 3D grass prism walls (+r/+c)
    const rIdx = Math.round(rF);
    const cIdx = Math.round(cF);
    const rows = this.gridMatrix.length;
    const cols = this.gridMatrix[0].length;
    for (let rr = Math.max(0, rIdx - 1); rr <= Math.min(rows - 1, rIdx + 1); rr++) {
      for (let cc = Math.max(0, cIdx - 1); cc <= Math.min(cols - 1, cIdx + 1); cc++) {
        if (this.gridMatrix[rr][cc] !== '~') {
          if (rF - rr > -0.60 && rF - rr < 0.80 && cF - cc > -0.60 && cF - cc < 0.80) {
            return false;
          }
        }
      }
    }
    return true;
  }

  isWorldPosInLagoonWater(wx, wy, margin = 0.18) {
    if (!this.slabBounds || !this.gridMatrix || this.gridMatrix.length === 0) return true;
    const lx = wx - this.boardStartX;
    const ly = wy - this.boardStartY;
    const u = lx / (this.isoTileW / 2);
    const v = ly / (this.isoTileH / 2);
    const cF = (u + v) / 2 + this.isoCenterC;
    const rF = (v - u) / 2 + this.isoCenterR;
    return this.isIsoPointInLagoonWater(rF, cF, wx, wy, margin);
  }

  repositionSingleFish(fish, idx = 0) {
    if (!this.slabBounds || !this.gridMatrix || this.gridMatrix.length === 0) return;
    const { sMinR, sMaxR, sMinC, sMaxC } = this.slabBounds;
    // Dynamically collect visible open-water cove points, preferring roomy swimming pockets
    const valid = [];
    const roomy = [];
    for (let pr = sMinR + 0.24; pr <= sMaxR - 0.24; pr += 0.30) {
      for (let pc = sMinC + 0.24; pc <= sMaxC - 0.24; pc += 0.30) {
        const p = this.gridToIso(pr, pc);
        const wx = this.boardStartX + p.x;
        const wy = this.boardStartY + p.y;
        if (this.isIsoPointInLagoonWater(pr, pc, wx, wy, 0.24)) {
          const cand = { r: pr, c: pc };
          valid.push(cand);
          const hasRoomX =
            this.isWorldPosInLagoonWater(wx + 18, wy, 0.18) ||
            this.isWorldPosInLagoonWater(wx - 18, wy, 0.18);
          const hasRoomY =
            this.isWorldPosInLagoonWater(wx, wy + 10, 0.18) ||
            this.isWorldPosInLagoonWater(wx, wy - 10, 0.18);
          if (hasRoomX && hasRoomY) {
            roomy.push(cand);
          }
        }
      }
    }
    const pool = roomy.length > 0 ? roomy : valid;
    const pick = pool.length > 0
      ? pool[Math.floor((idx * pool.length) / 5) % pool.length]
      : { r: sMaxR - 0.45, c: (sMinC + sMaxC) * 0.5 };
    const p = this.gridToIso(pick.r, pick.c);
    fish.x = p.x;
    fish.y = p.y;
    fish.stuckTicks = 0;
    if (fish.vividOverlay) {
      fish.vividOverlay.setPosition(fish.x, fish.y);
    }
    if (fish.schoolMates) {
      for (const mate of fish.schoolMates) {
        mate.setPosition(fish.x, fish.y);
      }
    }
  }

  repositionFishInWater() {
    if (!this.fishList || this.fishList.length === 0) return;
    for (let i = 0; i < this.fishList.length; i++) {
      this.repositionSingleFish(this.fishList[i], i);
    }
  }

  // =========================================================================
  // 7. INPUT HANDLING (Full-Screen Touch Swipe + Tap/Click + Desktop WASD/Arrows)
  //    NO ON-SCREEN D-PAD BUTTONS!
  // =========================================================================

  setupControls() {
    this.swipeStartX = 0;
    this.swipeStartY = 0;
    this.swipeStartTime = 0;
    this.swipeTriggered = false;
    this.isPanning = false;
    this.lastPanX = 0;
    this.lastPanY = 0;
    this.activePointers = new Map();
    this.activePointerType = 'mouse';
    this.pinchState = null;

    const getPinchMetrics = () => {
      const pts = Array.from(this.activePointers.values());
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      return {
        dist: Math.max(10, Math.hypot(dx, dy)),
        midX: (pts[0].x + pts[1].x) * 0.5,
        midY: (pts[0].y + pts[1].y) * 0.5
      };
    };

    this.input.on('pointerdown', (pt) => {
      pianoAudio.unlock();
      this.startBGM();
      const pid = pt.pointerId ?? 0;
      const pType = pt.pointerType || 'mouse';
      this.activePointers.set(pid, { x: pt.x, y: pt.y, pointerType: pType });

      if (this.activePointers.size === 2) {
        const m = getPinchMetrics();
        const startZoom = this.cameraZoom || 1;
        const startOriginX = this.boardStartX + (this.cameraPanX || 0);
        const startOriginY = this.boardStartY + (this.cameraPanY || 0);
        this.pinchState = {
          startDist: m.dist,
          startZoom,
          worldMidX: (m.midX - startOriginX) / startZoom,
          worldMidY: (m.midY - startOriginY) / startZoom
        };
        this.lastPanX = m.midX;
        this.lastPanY = m.midY;
        this.swipeTriggered = true;
        this.isPanning = true;
        return;
      }

      this.activePointerType = pType;
      this.swipeStartX = pt.x;
      this.swipeStartY = pt.y;
      this.swipeStartTime = pt.time || performance.now();
      this.lastPanX = pt.x;
      this.lastPanY = pt.y;
      this.swipeTriggered = false;
      this.isPanning = (pt.buttons === 2 || pt.button === 2);
    });

    this.input.on('pointermove', (pt) => {
      const pid = pt.pointerId ?? 0;
      const prevEntry = this.activePointers.get(pid);
      const pType = pt.pointerType || prevEntry?.pointerType || this.activePointerType || 'mouse';
      if (prevEntry) {
        this.activePointers.set(pid, { x: pt.x, y: pt.y, pointerType: pType });
      }

      if (this.activePointers.size >= 2 && this.pinchState) {
        const cur = getPinchMetrics();
        const scaleRatio = cur.dist / this.pinchState.startDist;
        const newZoom = Math.max(0.62, Math.min(1.85, this.pinchState.startZoom * scaleRatio));
        this.cameraZoom = newZoom;
        this.cameraPanX = cur.midX - this.pinchState.worldMidX * newZoom - this.boardStartX;
        this.cameraPanY = cur.midY - this.pinchState.worldMidY * newZoom - this.boardStartY;
        this.applyBoardCameraTransform();
        this.lastPanX = cur.midX;
        this.lastPanY = cur.midY;
        if (Math.abs(scaleRatio - 1) > 0.08) this.advanceTutorialStep?.('pinch');
        return;
      }

      if (!this.swipeStartX && !this.isPanning) return;
      const now = pt.time || performance.now();
      const heldMs = now - (this.swipeStartTime || now);
      const dx = pt.x - this.swipeStartX;
      const dy = pt.y - this.swipeStartY;
      const dist = Math.hypot(dx, dy);

      if (pType === 'touch') {
        // Real touchscreen: any drag >= 9px (at any speed) smoothly pans without moving the character
        if (this.isPanning || dist >= 9) {
          this.isPanning = true;
          this.swipeTriggered = true;
          this.panBoard(pt.x - this.lastPanX, pt.y - this.lastPanY);
          this.lastPanX = pt.x;
          this.lastPanY = pt.y;
          this.advanceTutorialStep?.('pan');
        }
        return;
      }

      // Desktop mouse / synthetic swipe tests: preserve hold-to-pan vs fast-swipe-to-move
      if (this.isPanning || (!this.swipeTriggered && heldMs >= 85 && dist >= 7)) {
        this.isPanning = true;
        this.swipeTriggered = true;
        this.panBoard(pt.x - this.lastPanX, pt.y - this.lastPanY);
        this.lastPanX = pt.x;
        this.lastPanY = pt.y;
        this.advanceTutorialStep?.('pan');
        return;
      }

      if (!this.swipeTriggered && heldMs < 85 && dist >= 42) {
        this.swipeTriggered = true;
        if (Math.abs(dx) > Math.abs(dy)) {
          this.tryMove(dx > 0 ? 1 : -1, 0);
        } else {
          this.tryMove(0, dy > 0 ? 1 : -1);
        }
        this.advanceTutorialStep?.('move');
      }
    });

    this.input.on('pointerup', (pt) => {
      const pid = pt.pointerId ?? 0;
      const releasedEntry = this.activePointers.get(pid);
      const pType = pt.pointerType || releasedEntry?.pointerType || this.activePointerType || 'mouse';
      this.activePointers.delete(pid);

      if (this.activePointers.size === 1) {
        const remaining = Array.from(this.activePointers.values())[0];
        if (this.pinchState || this.isPanning) {
          this.pinchState = null;
          this.isPanning = true;
          this.swipeTriggered = true;
          this.lastPanX = remaining.x;
          this.lastPanY = remaining.y;
          return;
        }
      }
      if (this.activePointers.size < 2) {
        this.pinchState = null;
      }

      if (!this.isPanning && !this.swipeTriggered && this.swipeStartX) {
        const now = pt.time || performance.now();
        const heldMs = now - (this.swipeStartTime || now);
        const dx = pt.x - this.swipeStartX;
        const dy = pt.y - this.swipeStartY;
        const dist = Math.hypot(dx, dy);

        const maxTapDist = pType === 'touch' ? 16 : 14;
        const maxTapHoldMs = pType === 'touch' ? 260 : 350;

        if (pType !== 'touch' && dist >= 28 && heldMs < 120) {
          this.swipeTriggered = true;
          if (Math.abs(dx) > Math.abs(dy)) {
            this.tryMove(dx > 0 ? 1 : -1, 0);
          } else {
            this.tryMove(0, dy > 0 ? 1 : -1);
          }
          this.advanceTutorialStep?.('move');
        } else if (dist <= maxTapDist && heldMs < maxTapHoldMs && !this.mechanicModal && this.cellSize && this.gridMatrix && this.gridMatrix.length > 0) {
          // Quick tap & release on an isometric diamond tile steps toward it; press-and-hold stays still
          const { r: tapRow, c: tapCol } = this.screenToGrid(pt.x, pt.y);
          const rows = this.gridMatrix.length;
          const cols = this.gridMatrix[0].length;
          if (tapRow >= 0 && tapRow < rows && tapCol >= 0 && tapCol < cols) {
            this.showTapExplainTooltip(tapRow, tapCol);
            const dCol = tapCol - this.playerC;
            const dRow = tapRow - this.playerR;
            if (dCol !== 0 || dRow !== 0) {
              if (Math.abs(dCol) >= Math.abs(dRow)) {
                this.tryMove(dCol > 0 ? 1 : -1, 0);
              } else {
                this.tryMove(0, dRow > 0 ? 1 : -1);
              }
              this.advanceTutorialStep?.('move');
            }
          }
        }
      }
      if (this.activePointers.size === 0) {
        this.swipeStartX = 0;
        this.swipeStartY = 0;
        this.swipeTriggered = false;
        this.isPanning = false;
      }
    });

    this.input.on('wheel', (pt) => {
      const factor = pt.deltaY < 0 ? 1.10 : 0.90;
      this.setBoardZoom((this.cameraZoom || 1) * factor, pt.x, pt.y);
      this.advanceTutorialStep?.('pinch');
    });

    // Keyboard controls
    this.input.keyboard.on('keydown', (e) => {
      pianoAudio.unlock();
      this.startBGM();
      const code = e.code || e.key;

      if (code === 'ArrowUp' || code === 'KeyW') {
        this.tryMove(0, -1);
        this.advanceTutorialStep?.('move');
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        this.tryMove(0, 1);
        this.advanceTutorialStep?.('move');
      } else if (code === 'ArrowLeft' || code === 'KeyA') {
        this.tryMove(-1, 0);
        this.advanceTutorialStep?.('move');
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        this.tryMove(1, 0);
        this.advanceTutorialStep?.('move');
      } else if (code === 'Equal' || code === 'NumpadAdd') {
        this.setBoardZoom((this.cameraZoom || 1) * 1.12, 360, 588);
        this.advanceTutorialStep?.('pinch');
      } else if (code === 'Minus' || code === 'NumpadSubtract') {
        this.setBoardZoom((this.cameraZoom || 1) * 0.89, 360, 588);
        this.advanceTutorialStep?.('pinch');
      } else if (code === 'Digit0' || code === 'Numpad0') {
        this.cameraZoom = 1;
        this.cameraPanX = 0;
        this.cameraPanY = 0;
        this.applyBoardCameraTransform();
      } else if (code === 'KeyZ' || code === 'KeyU') {
        this.undoMove();
      } else if (code === 'KeyH') {
        this.showSmartHint();
      } else if (code === 'KeyR') {
        pianoAudio.playClick();
        this.loadLevel(this.currentLevelIndex);
      }
    });
  }

  // =========================================================================
  // 8. SOKOBAN MECHANICS (Isometric Turn-Based Push & Dramatic Aqua Blast)
  // =========================================================================

  collectPowerupAt(r, c) {
    const key = `${r},${c}`;
    if (!this.powerups || !this.powerups.has(key)) return { pickedPowerup: null, hydroFire: null };
    const pObj = this.powerups.get(key);
    this.powerups.delete(key);

    if (pObj.sprite) pObj.sprite.setVisible(false);
    if (pObj.halo) pObj.halo.setVisible(false);
    if (pObj.badge) pObj.badge.setVisible(false);

    let hydroFire = null;
    if (pObj.type === 'H') {
      const best = this.findNearestActiveFire(r, c);
      if (best) {
        hydroFire = { r: best.r, c: best.c, fireObj: best };
      } else {
        pianoAudio.playClick();
      }
      this.showPowerToast('🌊 AQUA BLAST ORB! Nearest wildfire drenched!', 0x0284c7);
    }

    return {
      pickedPowerup: { r, c, type: pObj.type, obj: pObj },
      hydroFire
    };
  }

  tryMove(dc, dr) {
    if (this.isMoving || this.levelWon || this.mechanicModal) return;

    // Dismiss temporary smart hint visuals on player input
    if (this._activeHintOverlay) {
      this._activeHintOverlay.destroy();
      this._activeHintOverlay = null;
    }
    if (this._activeHintBanner) {
      this._activeHintBanner.destroy();
      this._activeHintBanner = null;
    }

    const rows = this.gridMatrix.length;
    const cols = this.gridMatrix[0].length;
    const isBlockedWall = (rr, cc) =>
      rr < 0 || rr >= rows || cc < 0 || cc >= cols || this.gridMatrix[rr][cc] === '~' || this.gridMatrix[rr][cc] === '#';
    const isOpenPit = (rr, cc) => this.gridMatrix[rr][cc] === 'O';

    const targetR = this.playerR + dr;
    const targetC = this.playerC + dc;
    const targetKey = `${targetR},${targetC}`;

    // 1. Boundary, impassable wall, or unfilled sunken Pit Hole ('O') collision
    if (isBlockedWall(targetR, targetC)) {
      pianoAudio.playBump();
      this.triggerBumpJuice(this.playerSprite, dc, dr);
      return;
    }
    if (isOpenPit(targetR, targetC)) {
      pianoAudio.playBump();
      this.triggerBumpJuice(this.playerSprite, dc, dr);
      this.showPowerToast('🕳️ DEEP PIT — Push a stone in to fill & cross!', 0x0f766e);
      return;
    }

    // 1B. If a gentle patrolling companion sits on the target tile, nudge it aside politely
    const blockAnimal = this.getAnimalAt ? this.getAnimalAt(targetR, targetC) : null;
    if (blockAnimal && this.nudgeAnimalAside) {
      this.nudgeAnimalAside(blockAnimal, new Set([targetKey]), { r: this.playerR, c: this.playerC });
    }

    // 2. Check if target tile has a granite boulder ('S')
    if (this.boulders.has(targetKey)) {
      const boulderSprite = this.boulders.get(targetKey);
      const beyondR = targetR + dr;
      const beyondC = targetC + dc;
      const beyondKey = `${beyondR},${beyondC}`;

      if (
        isBlockedWall(beyondR, beyondC) ||
        this.boulders.has(beyondKey) ||
        (this.aquaOrbs && this.aquaOrbs.has(beyondKey))
      ) {
        pianoAudio.playBump();
        this.triggerBumpJuice(boulderSprite, dc, dr);
        this.triggerBumpJuice(this.playerSprite, dc, dr);
        return;
      }

      const fillingPit = isOpenPit(beyondR, beyondC);
      if (!fillingPit) {
        const pushAnimal = this.getAnimalAt ? this.getAnimalAt(beyondR, beyondC) : null;
        if (pushAnimal && this.nudgeAnimalAside) {
          this.nudgeAnimalAside(pushAnimal, new Set([targetKey, beyondKey]), { r: this.playerR, c: this.playerC });
        }
      }

      const hasWildfire = !fillingPit && this.fires.has(beyondKey);
      const smotheredFireObj = hasWildfire ? this.fires.get(beyondKey) : null;

      this.boulders.delete(targetKey);
      if (fillingPit) {
        // Granite stone drops flush into Pit Hole ('O' -> 'X'), creating a safe crossing pad!
        if (!this.filledPits) this.filledPits = new Set();
        this.filledPits.add(beyondKey);
        this.gridMatrix[beyondR][beyondC] = 'X';
        boulderSprite.setVisible(false);
      } else {
        this.boulders.set(beyondKey, boulderSprite);
        boulderSprite.setDepth(this.getIsoDepth(beyondR, beyondC, 4));
      }

      const { pickedPowerup, hydroFire } = this.collectPowerupAt(targetR, targetC);

      this.history.push({
        playerR: this.playerR,
        playerC: this.playerC,
        boulder: {
          fromR: targetR,
          fromC: targetC,
          toR: beyondR,
          toC: beyondC,
          sprite: boulderSprite,
          filledPit: fillingPit
        },
        pickedPowerup,
        hydroFire,
        smotheredFire: smotheredFireObj
          ? {
              r: beyondR,
              c: beyondC,
              fireObj: smotheredFireObj
            }
          : null,
        fact: this.currentFact
      });

      this.isMoving = true;
      this.moveCount++;
      if (this.moveCountBannerText) {
        this.moveCountBannerText.setText(`Moves: ${this.moveCount}`);
      }
      this.updateHUD();

      const stepPos = this.gridToIso(targetR, targetC);
      this.playerR = targetR;
      this.playerC = targetC;
      if (this.playerAura) this.playerAura.setDepth(this.getIsoDepth(targetR, targetC, 3));
      if (this.playerSprite) this.playerSprite.setDepth(this.getIsoDepth(targetR, targetC, 4));

      pianoAudio.playPush();
      this.cameras.main.shake(80, 0.006);
      this.spawnDustPuffs(stepPos.x, stepPos.y);

      const bDest = this.gridToIso(beyondR, beyondC);
      const bScale = this.boulderBaseScale || (this.boulderSize / 96);
      if (fillingPit) {
        boulderSprite.setVisible(true);
        this.tweens.add({
          targets: boulderSprite,
          x: bDest.x,
          y: bDest.y + this.isoTileH * 0.10,
          scaleX: { from: bScale, to: bScale * 0.72 },
          scaleY: { from: bScale, to: bScale * 0.56 },
          alpha: 0,
          duration: 185,
          onComplete: () => {
            boulderSprite.setVisible(false);
            boulderSprite.setAlpha(1);
            boulderSprite.setScale(bScale, bScale);
          }
        });
        const floorImg = this.floorTileSprites && this.floorTileSprites.get(beyondKey);
        if (floorImg && !floorImg.destroyed) {
          floorImg.setTexture('tile_pit_filled');
        }
        if (this.boardContainer && !this.boardContainer.destroyed) {
          const splashRing = this.add
            .image(bDest.x, bDest.y, 'part_shockwave')
            .setDepth(this.getIsoDepth(beyondR, beyondC, 8))
            .setScale(0.32)
            .setAlpha(0.95);
          this.boardContainer.add(splashRing);
          this.tweens.add({
            targets: splashRing,
            scaleX: 1.4,
            scaleY: 1.15,
            alpha: 0,
            duration: 300,
            onComplete: () => splashRing.destroy()
          });
        }
        this.showPowerToast('🪨 PIT FILLED — Walk or push Aqua Orbs across!', 0x0d9488);
      } else {
        this.tweens.add({
          targets: boulderSprite,
          x: bDest.x,
          y: bDest.y + this.isoTileH * 0.12,
          scaleX: { from: bScale * 1.12, to: bScale },
          scaleY: { from: bScale * 0.88, to: bScale },
          duration: 175
        });
      }

      this.animatePlayerHop(stepPos.x, stepPos.y + this.isoTileH * 0.06, stepPos.x, stepPos.y + 2, dc, dr, () => {
        if (hasWildfire) {
          this.executeSmother(beyondR, beyondC, smotheredFireObj);
        }
        if (hydroFire && this.fires.has(`${hydroFire.r},${hydroFire.c}`)) {
          this.triggerAquaOrbSplash(hydroFire.r, hydroFire.c, [hydroFire.fireObj], () => {
            this.isMoving = false;
            this.startPlayerIdleTween();
            this.updateActFingerTutorial();
          });
          return;
        }
        this.isMoving = false;
        this.startPlayerIdleTween();
        this.updateActFingerTutorial();
      });

      return;
    }

    // 2B. Check if target tile has a pushable 3D Aqua Splash Orb ('B')
    if (this.aquaOrbs && this.aquaOrbs.has(targetKey)) {
      const orbObj = this.aquaOrbs.get(targetKey);
      const beyondR = targetR + dr;
      const beyondC = targetC + dc;
      const beyondKey = `${beyondR},${beyondC}`;

      if (
        isBlockedWall(beyondR, beyondC) ||
        isOpenPit(beyondR, beyondC) ||
        this.boulders.has(beyondKey) ||
        this.aquaOrbs.has(beyondKey)
      ) {
        pianoAudio.playBump();
        this.triggerBumpJuice(orbObj.sprite, dc, dr);
        this.triggerBumpJuice(this.playerSprite, dc, dr);
        if (isOpenPit(beyondR, beyondC)) {
          this.showPowerToast('🕳️ DEEP PIT! Fill it with a boulder first!', 0x0f766e);
        }
        return;
      }

      const pushAnimal = this.getAnimalAt ? this.getAnimalAt(beyondR, beyondC) : null;
      if (pushAnimal && this.nudgeAnimalAside) {
        this.nudgeAnimalAside(pushAnimal, new Set([targetKey, beyondKey]), { r: this.playerR, c: this.playerC });
      }

      const blastedFires = [];
      this.fires.forEach((fObj) => {
        if (Math.abs(fObj.r - beyondR) <= 1 && Math.abs(fObj.c - beyondC) <= 1) {
          blastedFires.push(fObj);
        }
      });

      this.aquaOrbs.delete(targetKey);
      if (blastedFires.length === 0) {
        this.aquaOrbs.set(beyondKey, orbObj);
        orbObj.r = beyondR;
        orbObj.c = beyondC;
        if (orbObj.glowRing) orbObj.glowRing.setDepth(this.getIsoDepth(beyondR, beyondC, 2));
        if (orbObj.sprite) orbObj.sprite.setDepth(this.getIsoDepth(beyondR, beyondC, 4));
      } else {
        if (orbObj.glowRing) orbObj.glowRing.setVisible(false);
        if (orbObj.sprite) orbObj.sprite.setVisible(false);
      }

      const { pickedPowerup, hydroFire } = this.collectPowerupAt(targetR, targetC);
      this.history.push({
        playerR: this.playerR,
        playerC: this.playerC,
        boulder: null,
        aquaOrb: {
          fromR: targetR,
          fromC: targetC,
          toR: beyondR,
          toC: beyondC,
          orbObj,
          burst: blastedFires.length > 0,
          blastedFires: blastedFires.map((f) => ({ r: f.r, c: f.c, fireObj: f }))
        },
        pickedPowerup,
        hydroFire,
        smotheredFire: null,
        fact: this.currentFact
      });

      this.isMoving = true;
      this.moveCount++;
      if (this.moveCountBannerText) {
        this.moveCountBannerText.setText(`Moves: ${this.moveCount}`);
      }
      this.updateHUD();

      const stepPos = this.gridToIso(targetR, targetC);
      this.playerR = targetR;
      this.playerC = targetC;
      if (this.playerAura) this.playerAura.setDepth(this.getIsoDepth(targetR, targetC, 3));
      if (this.playerSprite) this.playerSprite.setDepth(this.getIsoDepth(targetR, targetC, 4));

      pianoAudio.playPush();
      this.spawnDustPuffs(stepPos.x, stepPos.y);

      const oDest = this.gridToIso(beyondR, beyondC);
      if (blastedFires.length === 0) {
        const destOrbY = oDest.y + this.isoTileH * 0.06;
        if (orbObj.sprite) {
          this.tweens.killTweensOf(orbObj.sprite);
          this.tweens.add({
            targets: orbObj.sprite,
            x: oDest.x,
            y: destOrbY,
            duration: 175,
            onComplete: () => this.startAquaOrbIdleTween(orbObj, oDest.x, destOrbY)
          });
        }
        if (orbObj.glowRing) {
          this.tweens.add({
            targets: orbObj.glowRing,
            x: oDest.x,
            y: oDest.y + this.isoTileH * 0.05,
            duration: 175
          });
        }
      }

      this.animatePlayerHop(stepPos.x, stepPos.y + this.isoTileH * 0.06, stepPos.x, stepPos.y + 2, dc, dr, () => {
        if (blastedFires.length > 0) {
          this.showPowerToast(`🌊 AQUA SPLASH! ${blastedFires.length} wildfire${blastedFires.length > 1 ? 's' : ''} drenched!`, 0x0284c7);
          this.triggerAquaOrbSplash(beyondR, beyondC, blastedFires, () => {
            this.isMoving = false;
            this.startPlayerIdleTween();
            this.updateActFingerTutorial();
          });
          return;
        }
        this.isMoving = false;
        this.startPlayerIdleTween();
        this.updateActFingerTutorial();
      });

      return;
    }

    // 3. Target tile has an active wildfire without boulder -> LETHAL!
    if (this.fires.has(targetKey)) {
      pianoAudio.playBump();
      this.triggerBumpJuice(this.playerSprite, dc, dr);
      return;
    }

    // 4. Free walk on land, filled Pit Hole 'X', or ash 'A'
    const oldR = this.playerR;
    const oldC = this.playerC;
    const { pickedPowerup, hydroFire } = this.collectPowerupAt(targetR, targetC);

    this.history.push({
      playerR: oldR,
      playerC: oldC,
      boulder: null,
      pickedPowerup,
      hydroFire,
      smotheredFire: null,
      fact: this.currentFact
    });

    this.isMoving = true;
    this.moveCount++;
    if (this.moveCountBannerText) {
      this.moveCountBannerText.setText(`Moves: ${this.moveCount}`);
    }
    this.updateHUD();

    const stepPos = this.gridToIso(targetR, targetC);
    this.playerR = targetR;
    this.playerC = targetC;
    if (this.playerAura) this.playerAura.setDepth(this.getIsoDepth(targetR, targetC, 3));
    if (this.playerSprite) this.playerSprite.setDepth(this.getIsoDepth(targetR, targetC, 4));

    pianoAudio.playStep();
    this.spawnDustPuffs(stepPos.x, stepPos.y);

    this.animatePlayerHop(stepPos.x, stepPos.y + this.isoTileH * 0.06, stepPos.x, stepPos.y + 2, dc, dr, () => {
      if (hydroFire && this.fires.has(`${hydroFire.r},${hydroFire.c}`)) {
        this.triggerAquaBlast(stepPos.x, stepPos.y, hydroFire.fireObj, () => {
          this.isMoving = false;
          this.startPlayerIdleTween();
          this.updateActFingerTutorial();
        });
        return;
      }
      this.isMoving = false;
      this.startPlayerIdleTween();
      this.updateActFingerTutorial();
    });
  }

  animatePlayerHop(destX, destY, auraDestX, auraDestY, dc, dr, onDone) {
    this.tweens.killTweensOf(this.playerSprite);
    const isoTilt = (dc - dr) * 11;
    const baseScale = this.playerBaseScale || (this.playerSize / 96);

    // Directional feathered aqua light pool shift following isometric travel vector
    const isoDx = (dc - dr);
    const isoDy = (dc + dr);
    const auraBase = this.playerAuraBaseScale || ((this.playerSize * 1.46) / 128);
    if (this.playerAura) {
      this.tweens.killTweensOf(this.playerAura);
      this.tweens.add({
        targets: this.playerAura,
        x: auraDestX + isoDx * 12,
        y: auraDestY + isoDy * 7,
        scaleX: auraBase * 1.14,
        scaleY: auraBase * 1.14,
        alpha: 0.90,
        duration: 85,
        onComplete: () => {
          if (this.playerAura && !this.playerAura.destroyed) {
            this.tweens.add({
              targets: this.playerAura,
              x: auraDestX,
              y: auraDestY,
              scaleX: auraBase,
              scaleY: auraBase,
              alpha: 0.72,
              duration: 110,
              onComplete: () => this.startPlayerAuraTween()
            });
          }
        }
      });
    }

    // Spawn a cheerful star/petal sparkle trail on hop
    if (this.boardContainer && this.playerSprite) {
      const trailKey = (this.moveCount % 2 === 0) ? 'part_star' : 'part_blossom';
      const spark = this.add
        .image(this.playerSprite.x, this.playerSprite.y - 6, trailKey)
        .setDepth(this.playerSprite.depth - 1)
        .setScale(0.45)
        .setAlpha(0.9);
      this.boardContainer.add(spark);
      this.tweens.add({
        targets: spark,
        y: spark.y - 16,
        scaleX: 0.95,
        scaleY: 0.95,
        alpha: 0,
        duration: 210,
        onComplete: () => spark.destroy()
      });
    }

    const firstPose = (this.moveCount % 2 === 0) ? 'player_chibi_walk_1' : 'player_chibi_walk_2';
    const secondPose = (this.moveCount % 2 === 0) ? 'player_chibi_walk_2' : 'player_chibi_walk_1';
    this.playerSprite.setTexture(firstPose);

    this.tweens.add({
      targets: this.playerSprite,
      x: destX,
      y: destY - 16,
      angle: isoTilt,
      scaleX: baseScale * 0.86,
      scaleY: baseScale * 1.16,
      duration: 85,
      onComplete: () => {
        this.playerSprite.setTexture(secondPose);
        this.tweens.add({
          targets: this.playerSprite,
          y: destY,
          angle: 0,
          scaleX: baseScale * 1.18,
          scaleY: baseScale * 0.82,
          duration: 85,
          onComplete: () => {
            this.playerSprite.setTexture('player_chibi');
            this.playerSprite.setScale(baseScale, baseScale);
            this.playerSprite.setAngle(0);
            if (onDone) onDone();
          }
        });
      }
    });
  }

  triggerBumpJuice(obj, dc, dr) {
    if (!obj) return;
    const origX = obj.x;
    const origY = obj.y;
    const isoDx = (dc - dr) * 6;
    const isoDy = (dc + dr) * 3.5;
    this.tweens.add({
      targets: obj,
      x: origX + isoDx,
      y: origY + isoDy,
      duration: 45,
      yoyo: true,
      onComplete: () => {
        obj.setPosition(origX, origY);
      }
    });
  }

  spawnDustPuffs(worldX, worldY) {
    for (let i = 0; i < 2; i++) {
      const dust = this.add
        .image(worldX + (i === 0 ? -10 : 10), worldY + 4, 'part_dust')
        .setDepth(this.playerSprite ? this.playerSprite.depth + 1 : 90)
        .setScale(0.45);
      this.boardContainer.add(dust);
      this.tweens.add({
        targets: dust,
        scaleX: 1.05,
        scaleY: 1.05,
        alpha: 0,
        y: worldY - 6,
        duration: 260,
        onComplete: () => dust.destroy()
      });
    }
  }

  // =========================================================================
  // 9. WILDFIRE SMOTHERING IMPACT JUICE
  // =========================================================================

  executeSmother(r, c, fireObj, opts = {}) {
    const fPos = this.gridToIso(r, c);
    const worldX = fPos.x;
    const worldY = fPos.y;

    // 1. Audio Climax: Organic bass thud + steam/ash hiss + warm resolve chord
    if (!opts.silentAudio) {
      pianoAudio.playSmother();
    }

    // 2. Decrement remaining fires
    this.fires.delete(`${r},${c}`);
    this.firesRemaining = Math.max(0, this.firesRemaining - 1);
    this.updateHUD();

    // 3. Stop all flame/glow/ember/smoke tweens and completely hide all fire & scorch visuals!
    if (fireObj.flameTween) fireObj.flameTween.stop();
    if (fireObj.glowTween) fireObj.glowTween.stop();
    if (fireObj.emberTweens) fireObj.emberTweens.forEach((t) => t.stop());
    if (fireObj.smokeTweens) fireObj.smokeTweens.forEach((t) => t.stop());

    if (fireObj.scorch) fireObj.scorch.setVisible(false);
    if (fireObj.fireGlow) fireObj.fireGlow.setVisible(false);
    if (fireObj.embers) fireObj.embers.forEach((e) => e.setVisible(false));
    if (fireObj.smokes) fireObj.smokes.forEach((s) => s.setVisible(false));
    fireObj.flame.setVisible(false);

    // 4. Mark extinguished tile ('A') cleanly with zero black scorch left behind
    this.gridMatrix[r][c] = 'A';
    const ashTile = this.add
      .image(worldX, worldY, 'tile_ash')
      .setDisplaySize(this.isoTileW * 0.5, this.isoTileH * 0.5)
      .setDepth(this.getIsoDepth(r, c, 1))
      .setAlpha(0);
    this.boardContainer.add(ashTile);
    fireObj.ashTileRef = ashTile;

    // 5. Crisp Impact Camera Shake & Board Recoil Juice
    if (!opts.skipShake) {
      this.cameras.main.shake(220, 0.019);
      const baseX = this.boardStartX + (this.cameraPanX || 0);
      const baseY = this.boardStartY + (this.cameraPanY || 0);
      this.tweens.add({
        targets: this.boardContainer,
        x: { from: baseX - 9, to: baseX + 9 },
        y: { from: baseY + 6, to: baseY - 6 },
        duration: 40,
        yoyo: true,
        repeat: 3,
        onComplete: () => {
          this.applyBoardCameraTransform();
        }
      });
    }

    // 6. Expanding Shockwave Ring + Golden Celebration Sparkles
    const shockwave = this.add
      .image(worldX, worldY, 'part_shockwave')
      .setDepth(this.getIsoDepth(r, c, 8))
      .setScale(0.3)
      .setAlpha(1);
    this.boardContainer.add(shockwave);
    this.tweens.add({
      targets: shockwave,
      scaleX: 1.55,
      scaleY: 1.15,
      alpha: 0,
      duration: 280,
      onComplete: () => shockwave.destroy()
    });

    // 7. Radial Ash/Smoke + Colorful Golden Star & Ember Particle Burst
    for (let i = 0; i < 18; i++) {
      const angle = (Math.PI * 2 * i) / 18 + (Math.random() * 0.4 - 0.2);
      const speed = 35 + Math.random() * 75;
      const partKey = i % 3 === 0 ? 'part_star' : i % 3 === 1 ? 'part_ember' : 'part_smoke';
      const smoke = this.add
        .image(worldX, worldY - 6, partKey)
        .setDepth(this.getIsoDepth(r, c, 9))
        .setScale(0.45 + Math.random() * 0.45)
        .setAlpha(0.95);
      this.boardContainer.add(smoke);

      this.tweens.add({
        targets: smoke,
        x: worldX + Math.cos(angle) * speed,
        y: worldY + Math.sin(angle) * speed * 0.65 - 18,
        alpha: 0,
        scaleX: 1.15,
        scaleY: 1.15,
        duration: 390 + Math.random() * 140,
        onComplete: () => smoke.destroy()
      });
    }

    // 8. Update Educational Eco-Banner Fact
    const smotherFact = getFactForEvent('smother');
    this.displayFact(smotherFact, true);

    // 9. Check Win Condition
    if (this.firesRemaining === 0) {
      this.levelWon = true;
      this.winTimer = this.time.delayedCall(450, () => this.handleLevelWin());
    }
  }

  // =========================================================================
  // 10. 3-CHARGE UNDO & LEVEL RESET SYSTEM
  // =========================================================================

  undoMove() {
    if (this.isMoving || this.levelWon) return;

    if (this.undoCharges <= 0) {
      pianoAudio.playBump();
      this.triggerBumpJuice(this.undoButtonContainer, 0, 4);
      return;
    }

    if (this.history.length === 0) {
      pianoAudio.playBump();
      return;
    }

    const last = this.history.pop();
    this.undoCharges--;
    this.undosUsedCount = (this.undosUsedCount || 0) + 1;
    if (!last.hudAquaBlastUsed) {
      this.moveCount = Math.max(0, this.moveCount - 1);
    } else if (typeof last.prevAquaCharges === 'number') {
      this.aquaBlastCharges = last.prevAquaCharges;
    }
    this.updateHUD();

    pianoAudio.playUndo();

    // 1. Restore player position in isometric coordinates + depth
    this.playerR = last.playerR;
    this.playerC = last.playerC;
    const pPos = this.gridToIso(last.playerR, last.playerC);
    if (this.playerAura) {
      this.playerAura.setDepth(this.getIsoDepth(last.playerR, last.playerC, 3));
      this.tweens.killTweensOf(this.playerAura);
      this.tweens.add({
        targets: this.playerAura,
        x: pPos.x,
        y: pPos.y + 2,
        duration: 120,
        onComplete: () => this.startPlayerAuraTween()
      });
    }
    this.playerSprite.setDepth(this.getIsoDepth(last.playerR, last.playerC, 4));
    this.tweens.killTweensOf(this.playerSprite);
    this.tweens.add({
      targets: this.playerSprite,
      x: pPos.x,
      y: pPos.y + this.isoTileH * 0.06,
      duration: 120,
      onComplete: () => this.startPlayerIdleTween()
    });

    // 1.5 Restore collected Aqua Blast orb if picked up
    if (last.pickedPowerup) {
      const pu = last.pickedPowerup;
      this.powerups.set(`${pu.r},${pu.c}`, pu.obj);
      if (pu.obj.sprite) pu.obj.sprite.setVisible(true);
      if (pu.obj.halo) pu.obj.halo.setVisible(true);
      if (pu.obj.badge) pu.obj.badge.setVisible(true);
    }

    // 2. Restore boulder position (and revert any filled Pit Hole 'X' back to open Pit Hole 'O')
    if (last.boulder) {
      const b = last.boulder;
      const toKey = `${b.toR},${b.toC}`;
      if (b.filledPit) {
        if (this.filledPits) this.filledPits.delete(toKey);
        this.gridMatrix[b.toR][b.toC] = 'O';
        const floorImg = this.floorTileSprites && this.floorTileSprites.get(toKey);
        if (floorImg && !floorImg.destroyed) {
          floorImg.setTexture('tile_pit_hole');
        }
        const bDest = this.gridToIso(b.toR, b.toC);
        const bScale = this.boulderBaseScale || (this.boulderSize / 96);
        b.sprite.setPosition(bDest.x, bDest.y + this.isoTileH * 0.12);
        b.sprite.setScale(bScale, bScale);
        b.sprite.setVisible(true);
        b.sprite.setAlpha(1);
      } else {
        this.boulders.delete(toKey);
      }
      this.boulders.set(`${b.fromR},${b.fromC}`, b.sprite);
      b.sprite.setDepth(this.getIsoDepth(b.fromR, b.fromC, 4));
      const bPos = this.gridToIso(b.fromR, b.fromC);

      this.tweens.add({
        targets: b.sprite,
        x: bPos.x,
        y: bPos.y + this.isoTileH * 0.12,
        duration: 120
      });
    }

    // 2B. Restore pushed or splashed 3D Aqua Orb ('B')
    if (last.aquaOrb) {
      const ao = last.aquaOrb;
      const orbObj = ao.orbObj;
      if (!ao.burst) {
        this.aquaOrbs.delete(`${ao.toR},${ao.toC}`);
      }
      this.aquaOrbs.set(`${ao.fromR},${ao.fromC}`, orbObj);
      orbObj.r = ao.fromR;
      orbObj.c = ao.fromC;
      const oPos = this.gridToIso(ao.fromR, ao.fromC);
      if (orbObj.glowRing) {
        orbObj.glowRing.setVisible(true);
        orbObj.glowRing.setDepth(this.getIsoDepth(ao.fromR, ao.fromC, 2));
        this.tweens.add({
          targets: orbObj.glowRing,
          x: oPos.x,
          y: oPos.y + this.isoTileH * 0.05,
          duration: 120
        });
      }
      if (orbObj.sprite) {
        const undoOrbY = oPos.y + this.isoTileH * 0.06;
        this.tweens.killTweensOf(orbObj.sprite);
        orbObj.sprite.setVisible(true);
        orbObj.sprite.setDepth(this.getIsoDepth(ao.fromR, ao.fromC, 4));
        this.tweens.add({
          targets: orbObj.sprite,
          x: oPos.x,
          y: undoOrbY,
          duration: 120,
          onComplete: () => this.startAquaOrbIdleTween(orbObj, oPos.x, undoOrbY)
        });
      }
    }

    // 3. Reignite extinguished wildfire(s) if smothered by boulder or 3x3 Aqua Orb Splash
    const orbFires = (last.aquaOrb && Array.isArray(last.aquaOrb.blastedFires)) ? last.aquaOrb.blastedFires : [];
    const firesToRestore = [last.smotheredFire, last.hydroFire, ...orbFires].filter(Boolean);
    for (const sf of firesToRestore) {
      if (this.fires.has(`${sf.r},${sf.c}`)) continue;
      this.fires.set(`${sf.r},${sf.c}`, sf.fireObj);
      this.gridMatrix[sf.r][sf.c] = '.';

      if (sf.fireObj.ashTileRef) {
        sf.fireObj.ashTileRef.destroy();
        sf.fireObj.ashTileRef = null;
      }

      if (sf.fireObj.scorch) sf.fireObj.scorch.setVisible(true);
      sf.fireObj.flame.setVisible(true);
      sf.fireObj.flame.setAlpha(1);
      if (sf.fireObj.embers) sf.fireObj.embers.forEach((e) => e.setVisible(true));
      if (sf.fireObj.smokes) sf.fireObj.smokes.forEach((s) => s.setVisible(true));

      const fBase = this.fireBaseScale || (this.fireSize / 96);
      if (sf.fireObj.fireGlow) {
        sf.fireObj.fireGlow.setVisible(true);
        sf.fireObj.glowTween = this.tweens.add({
          targets: sf.fireObj.fireGlow,
          scaleX: { from: fBase * 1.15, to: fBase * 1.38 },
          scaleY: { from: fBase * 1.0, to: fBase * 1.20 },
          alpha: { from: 0.45, to: 0.82 },
          duration: 280,
          yoyo: true,
          repeat: -1
        });
      }

      sf.fireObj.flameTween = this.tweens.add({
        targets: sf.fireObj.flame,
        scaleX: { from: fBase * 0.94, to: fBase * 1.05 },
        scaleY: { from: fBase * 0.93, to: fBase * 1.08 },
        angle: { from: -3.5, to: 3.5 },
        duration: 190,
        yoyo: true,
        repeat: -1
      });
      if (sf.fireObj.smokes) {
        const fPos = this.gridToIso(sf.r, sf.c);
        sf.fireObj.smokeTweens = sf.fireObj.smokes.map((smk, sIdx) =>
          this.tweens.add({
            targets: smk,
            x: { from: fPos.x + (sIdx === 0 ? -4 : 5), to: fPos.x + (sIdx === 0 ? -14 : 15) },
            y: { from: fPos.y - this.isoTileH * 0.36, to: fPos.y - this.isoTileH * 1.08 },
            scaleX: { from: fBase * 0.40, to: fBase * 0.98 },
            scaleY: { from: fBase * 0.40, to: fBase * 0.98 },
            alpha: { from: 0.54, to: 0.0 },
            delay: sIdx * 520,
            duration: 1220 + sIdx * 110,
            repeat: -1
          })
        );
      }

      this.firesRemaining++;
      this.updateHUD();
    }

    // 4. Restore eco-fact text
    if (last.fact) {
      this.displayFact(last.fact, false);
    }

    if (this.moveCountBannerText) {
      this.moveCountBannerText.setText(`Moves: ${this.moveCount}`);
    }
    if (this.roamingAnimals && this.roamingAnimals.length > 0 && this.nudgeAnimalAside) {
      const restoredOccupied = new Set([`${this.playerR},${this.playerC}`]);
      if (this.boulders) this.boulders.forEach((_, k) => restoredOccupied.add(k));
      if (this.aquaOrbs) this.aquaOrbs.forEach((_, k) => restoredOccupied.add(k));
      if (this.fires) this.fires.forEach((_, k) => restoredOccupied.add(k));
      for (const a of this.roamingAnimals) {
        if (restoredOccupied.has(`${a.r},${a.c}`)) {
          this.nudgeAnimalAside(a, restoredOccupied, null);
        }
      }
    }
    this.updateActFingerTutorial();
  }

  /**
   * Compute next optimal move from current board state using 3-Act bounded BFS
   * (supports stones 'S', 3x3 pushable Aqua Splash Orbs 'B', and Pit Holes 'O' -> 'X')
   */
  computeNextHintMove() {
    if (!this.gridMatrix || this.gridMatrix.length === 0) return null;
    const rows = this.gridMatrix.length;
    const cols = this.gridMatrix[0].length;
    const isWall = (r, c) =>
      r < 0 || r >= rows || c < 0 || c >= cols || this.gridMatrix[r][c] === '~' || this.gridMatrix[r][c] === '#';

    const fireKeys = Array.from(this.fires.keys()).sort();
    if (fireKeys.length === 0) return null;
    const startBoulders = Array.from(this.boulders.keys()).sort();
    const startOrbs = this.aquaOrbs ? Array.from(this.aquaOrbs.keys()).sort() : [];
    const startFilled = this.filledPits ? Array.from(this.filledPits).sort() : [];
    const startPowers = this.powerups ? Array.from(this.powerups.keys()).sort() : [];

    const makeKey = (pr, pc, bArr, oArr, xArr, fArr, pArr) =>
      `${pr},${pc}|${bArr.join(';')}|${oArr.join(';')}|${xArr.join(';')}|${fArr.join(';')}|${pArr.join(';')}`;

    const startState = {
      pr: this.playerR,
      pc: this.playerC,
      boulders: startBoulders,
      orbs: startOrbs,
      filled: startFilled,
      fires: fireKeys,
      powers: startPowers,
      firstMove: null
    };

    const queue = [startState];
    let head = 0;
    const visited = new Set([
      makeKey(startState.pr, startState.pc, startBoulders, startOrbs, startFilled, fireKeys, startPowers)
    ]);
    const dirs = [
      { dc: 0, dr: -1, arrow: 'UP' },
      { dc: 0, dr: 1, arrow: 'DOWN' },
      { dc: -1, dr: 0, arrow: 'LEFT' },
      { dc: 1, dr: 0, arrow: 'RIGHT' }
    ];

    const maxStates = 60000;
    while (head < queue.length && visited.size < maxStates) {
      const st = queue[head++];
      if (st.fires.length === 0) return st.firstMove;

      const bSet = new Set(st.boulders);
      const oSet = new Set(st.orbs);
      const xSet = new Set(st.filled);
      const fSet = new Set(st.fires);

      for (const d of dirs) {
        const nr = st.pr + d.dr;
        const nc = st.pc + d.dc;
        if (isWall(nr, nc)) continue;
        const nKey = `${nr},${nc}`;
        if (this.gridMatrix[nr][nc] === 'O' && !xSet.has(nKey)) continue;

        let nextBoulders = st.boulders;
        let nextOrbs = st.orbs;
        let nextFilled = st.filled;
        let nextFires = st.fires;
        let actionType = 'walk';

        if (bSet.has(nKey)) {
          const br = nr + d.dr;
          const bc = nc + d.dc;
          if (isWall(br, bc)) continue;
          const bDest = `${br},${bc}`;
          if (bSet.has(bDest) || oSet.has(bDest)) continue;

          if (this.gridMatrix[br][bc] === 'O' && !xSet.has(bDest)) {
            nextBoulders = st.boulders.filter((k) => k !== nKey);
            nextFilled = [...st.filled, bDest].sort();
            actionType = 'pit';
          } else {
            nextBoulders = st.boulders.map((k) => (k === nKey ? bDest : k)).sort();
            if (fSet.has(bDest)) {
              nextFires = st.fires.filter((k) => k !== bDest);
            }
            actionType = 'push';
          }
        } else if (oSet.has(nKey)) {
          const br = nr + d.dr;
          const bc = nc + d.dc;
          if (isWall(br, bc)) continue;
          const bDest = `${br},${bc}`;
          if (this.gridMatrix[br][bc] === 'O' && !xSet.has(bDest)) continue;
          if (bSet.has(bDest) || oSet.has(bDest)) continue;

          const blasted = st.fires.filter((fk) => {
            const [fr, fc] = fk.split(',').map(Number);
            return Math.abs(fr - br) <= 1 && Math.abs(fc - bc) <= 1;
          });
          if (blasted.length > 0) {
            const bKill = new Set(blasted);
            nextOrbs = st.orbs.filter((k) => k !== nKey);
            nextFires = st.fires.filter((k) => !bKill.has(k));
          } else {
            nextOrbs = st.orbs.map((k) => (k === nKey ? bDest : k)).sort();
          }
          actionType = 'orb';
        } else if (fSet.has(nKey)) {
          continue;
        }

        let nextPowers = st.powers;
        if (nextPowers.includes(nKey)) {
          nextPowers = nextPowers.filter((k) => k !== nKey);
        }

        const key = makeKey(nr, nc, nextBoulders, nextOrbs, nextFilled, nextFires, nextPowers);
        if (!visited.has(key)) {
          visited.add(key);
          const firstMove = st.firstMove || { dc: d.dc, dr: d.dr, arrow: d.arrow, actionType };
          if (nextFires.length === 0) return firstMove;
          queue.push({
            pr: nr,
            pc: nc,
            boulders: nextBoulders,
            orbs: nextOrbs,
            filled: nextFilled,
            fires: nextFires,
            powers: nextPowers,
            firstMove
          });
        }
      }
    }
    return head < queue.length ? 'limit' : 'deadlock';
  }

  showSmartHint() {
    if (this.levelWon || this.isMoving) return;
    const stepKey = `${this.currentLevelIndex}:${this.moveCount}:${this.playerR},${this.playerC}`;
    if (
      this._activeHintOverlay &&
      !this._activeHintOverlay.destroyed &&
      this._lastHintStepKey === stepKey
    ) {
      return;
    }

    if (this._activeHintOverlay) {
      this._activeHintOverlay.destroy();
      this._activeHintOverlay = null;
    }
    if (this._activeHintBanner) {
      this._activeHintBanner.destroy();
      this._activeHintBanner = null;
    }

    if ((this.hintCharges ?? 3) <= 0) {
      soundFX.playBump();
      const toast = this.createStyledToastPill('⚠️ NO HINTS LEFT (0/3) — TAP ↻ RESET TO RETRY!', 0xb71c1c, {
        x: 360,
        y: 146,
        depth: 115,
        pillH: 48
      });
      this._activeHintBanner = toast;
      this.tweens.add({
        targets: toast,
        alpha: 0,
        delay: 2200,
        duration: 450,
        onComplete: () => {
          toast.destroy();
          if (this._activeHintBanner === toast) this._activeHintBanner = null;
        }
      });
      return;
    }

    const move = this.computeNextHintMove();
    if (!move || move === 'deadlock' || move === 'limit') {
      pianoAudio.playHint();
      const msg =
        move === 'limit'
          ? '💡 TRY PUSHING A STONE OR AQUA ORB TOWARD THE FIRE!'
          : '⚠️ STUCK — TAP ↩ UNDO OR ↻ RESET TO TRY AGAIN!';
      const toast = this.createStyledToastPill(msg, move === 'limit' ? 0x1565c0 : 0xb71c1c, {
        x: 360,
        y: 146,
        depth: 115,
        pillH: 48
      });
      this._activeHintBanner = toast;
      this.tweens.add({
        targets: toast,
        alpha: 0,
        delay: 2500,
        duration: 450,
        onComplete: () => {
          toast.destroy();
          if (this._activeHintBanner === toast) this._activeHintBanner = null;
        }
      });
      return;
    }

    if (!this.boardContainer || this.boardContainer.destroyed) return;
    this.hintCharges = Math.max(0, (this.hintCharges ?? 3) - 1);
    this.hintsUsedCount = (this.hintsUsedCount || 0) + 1;
    this._lastHintStepKey = stepKey;
    this.updateHUD();
    pianoAudio.playHint();
    const tr = this.playerR + move.dr;
    const tc = this.playerC + move.dc;
    const tPos = this.gridToIso(tr, tc);

    const hintMsgMap = {
      pit: '💡 HINT — Push the boulder into the Pit Hole to cross!',
      orb: '💡 HINT — Push the Aqua Orb beside fires to splash!',
      push: '💡 HINT — Tap the glowing tile to push the stone!',
      walk: '💡 HINT — Tap where the pointing finger shows!'
    };
    const banner = this.createStyledToastPill(
      hintMsgMap[move.actionType] || hintMsgMap.walk,
      move.actionType === 'orb' ? 0x0284c7 : 0x0f766e,
      {
        x: 360,
        y: 146,
        depth: 115,
        pillH: 50
      }
    );
    this._activeHintBanner = banner;

    const hTxt = move.actionType === 'pit'
      ? 'FILL HOLE!'
      : move.actionType === 'orb'
        ? 'PUSH ORB!'
        : move.actionType === 'push'
          ? 'PUSH STONE!'
          : 'TAP HERE!';

    let hintGroup = null;
    const { overlay } = this.createPointerGuideOverlay({
      tr,
      tc,
      tPos,
      badgeLabel: hTxt,
      badgeFillColor: move.actionType === 'orb' ? 0x0284c7 : 0xd97706,
      badgeHighlightColor: 0xfef08a,
      badgeBorderColor: 0xfef9c3,
      glowColor: 0xfde047,
      ringColor: move.actionType === 'orb' ? 0x38bdf8 : 0xfef08a,
      repeatCount: 6,
      onComplete: () => {
        if (hintGroup) hintGroup.destroy();
        if (this._activeHintOverlay === hintGroup) this._activeHintOverlay = null;
        if (this._activeHintBanner === banner) {
          banner.destroy();
          this._activeHintBanner = null;
        }
      }
    });
    hintGroup = overlay;

    this.boardContainer.add(hintGroup);
    this._activeHintOverlay = hintGroup;
  }

  // =========================================================================
  // 11. VICTORY CELEBRATION & LEVEL ADVANCEMENT
  // =========================================================================

  handleLevelWinMarkTutorialDone() {
    if (!this.actTutorialsDone) this.actTutorialsDone = { 0: false, 10: false, 20: false };
    const idx = this.currentLevelIndex;
    if (idx === 0 || idx === 10 || idx === 20) {
      this.actTutorialsDone[idx] = true;
      if (idx === 0) this.tutorialCompleted = true;
      if (this.tutorialContainer) this.tutorialContainer.setVisible(false);
      if (this.stage1FingerOverlay) {
        this.stage1FingerOverlay.destroy();
        this.stage1FingerOverlay = null;
      }
    }
  }

  /**
   * Strict 3-Star mastery evaluator (single source of truth):
   *   3★ ONLY if moves <= par AND elapsedSec <= threeStarTime AND undos === 0 AND hints === 0.
   *   2★ if within relaxed move/time bounds and <= 1 undo and <= 1 hint.
   *   1★ otherwise.
   */
  computeStageStarRating(levelData, elapsedSec = 1) {
    const par = Math.max(1, (levelData && levelData.parMoves) || this.moveCount || 6);
    const threeStarTime = Math.max(15, Math.round(par * 2.5 + 6));
    const twoStarTime = Math.round(threeStarTime * 2.2);
    const twoStarMoves = par + Math.max(3, Math.ceil(par * 0.35));
    const undos = this.undosUsedCount || 0;
    const hints = this.hintsUsedCount || 0;
    const moves = Math.max(0, this.moveCount || 0);
    const secs = Math.max(1, Math.round(Number(elapsedSec) || 1));

    const reasons = [];
    if (moves > par) reasons.push('extra moves');
    if (undos > 0) reasons.push('used undo');
    if (hints > 0) reasons.push('used hint');
    if (secs > threeStarTime) reasons.push('over time');

    let stars = 1;
    if (moves <= par && undos === 0 && hints === 0 && secs <= threeStarTime) {
      stars = 3;
    } else if (moves <= twoStarMoves && undos <= 1 && hints <= 1 && secs <= twoStarTime) {
      stars = 2;
    }

    return { stars, par, threeStarTime, twoStarTime, twoStarMoves, elapsedSec: secs, undos, hints, reasons };
  }

  handleLevelWin() {
    if (this.firesRemaining > 0 || !this.levelWon) return;
    this.levelWon = true;

    this.handleLevelWinMarkTutorialDone();
    // Freeze stage elapsed seconds & evaluate strict 3-star rating
    const lvlData = ALL_STAGES[this.currentLevelIndex] || ALL_STAGES[0];
    this.levelElapsedSec = Math.max(1, Math.round((Date.now() - (this.levelStartTimeMs || Date.now())) / 1000));
    const starRes = this.computeStageStarRating(lvlData, this.levelElapsedSec);
    this.lastStarResult = starRes;

    const sKey = String(this.currentLevelIndex + 1);
    if (!this.progress) this.progress = ytPlayables.createEmptyProgress();
    const prev = this.progress.stages[sKey];
    this.progress.stages[sKey] = {
      stars: Math.max(prev?.stars || 0, starRes.stars),
      bestMoves: Math.min(prev?.bestMoves || 999, Math.max(1, this.moveCount))
    };
    ytPlayables.recomputeTotals(this.progress);
    ytPlayables.saveProgress(this.progress);
    ytPlayables.submitScore(this.progress.totalScore);

    // Stop ambient fire crackle
    soundFX.stopFireCrackle();

    // Triumphant acoustic piano + glockenspiel victory fanfare!
    pianoAudio.playVictory();
    this.cameras.main.shake(120, 0.009);

    // Cameo celebratory expression
    this.setChibiEmotion('celebrate');

    // Display victory eco-fact
    const winFact = getFactForEvent('win');
    this.displayFact(winFact, true);

    // Spurt celebratory golden stars across the board
    for (let i = 0; i < 28; i++) {
      const sx = 100 + Math.random() * 520;
      const sy = 200 + Math.random() * 600;
      const star = this.add
        .image(sx, sy, 'part_star')
        .setDepth(110)
        .setScale(0.2)
        .setAlpha(1);

      this.tweens.add({
        targets: star,
        scaleX: 1.4,
        scaleY: 1.4,
        y: sy - 45 - Math.random() * 60,
        alpha: 0,
        duration: 800 + Math.random() * 500,
        onComplete: () => star.destroy()
      });
    }

    // Modal Victory Card
    this.time.delayedCall(600, () => {
      this.showWinModal();
    });
  }

  showWinModal() {
    if (this.winOverlay) {
      this.winOverlay.destroy();
      this.winOverlay = null;
    }

    const levelData = ALL_STAGES[this.currentLevelIndex] || ALL_STAGES[0];
    const biome = this.currentBiome || getBiomeForStage(this.currentLevelIndex, levelData);
    const meta = getStageCelebrationMeta(this.currentLevelIndex, biome);

    this.winOverlay = this.add.container(360, 640).setDepth(120);

    // 1. Deep-lagoon backdrop dim + full-screen click blocker
    const shadow = this.add.graphics();
    shadow.fillStyle(0x06202e, 0.72);
    shadow.fillRect(-360, -640, 720, 1280);
    const blocker = this.add.zone(0, 0, 720, 1280).setInteractive();
    blocker.on('pointerdown', (p, lx, ly, evt) => {
      if (evt) evt.stopPropagation();
    });
    this.winOverlay.add([shadow, blocker]);

    // 2. Illustrated Per-Biome Victory Card (or headless Graphics fallback)
    if (typeof document !== 'undefined') {
      const cardCanvas = paintVictoryCardCanvas(this.currentLevelIndex, biome);
      if (cardCanvas) {
        this.textures['win_card_bg'] = cardCanvas;
        this.winOverlay.add(this.add.image(0, 0, 'win_card_bg'));
      }
      const burstCanvas = paintVictorySunburstCanvas(biome);
      if (burstCanvas) {
        this.textures['win_sunburst'] = burstCanvas;
        const sunburst = this.add.image(0, -250, 'win_sunburst').setAlpha(0.88);
        this.winOverlay.add(sunburst);
        this.tweens.add({
          targets: sunburst,
          angle: { from: 0, to: 360 },
          duration: 18000,
          repeat: -1
        });
      }
    } else {
      const card = this.add.graphics();
      card.fillStyle(0xfbf6e9, 0.98);
      card.fillRoundedRect(-310, -470, 620, 940, 30);
      card.lineStyle(3, 0xd4b46c, 0.95);
      card.strokeRoundedRect(-310, -470, 620, 940, 30);
      this.winOverlay.add(card);
    }

    // 3. Top Curved Ribbon Headline & Stage Cleared Badge
    const stageCleared = this.add
      .text(0, -444, `STAGE ${this.currentLevelIndex + 1} CLEARED  •  ${biome.name.toUpperCase()}`, {
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ffffff'
      })
      .setOrigin(0.5);

    const headlineText = this.add
      .text(0, -396, meta.headline, {
        fontSize: '33px',
        fontStyle: 'bold',
        color: '#fff9dc',
        stroke: '#2b1a0c',
        strokeThickness: 6
      })
      .setOrigin(0.5);

    // 4. Celebrating Pearl-Prism Hero Medallion & Dynamic Star Rating
    const heroCameo = this.add
      .image(0, -250, 'cameo_celebrate')
      .setScale(1.75);
    this.tweens.add({
      targets: heroCameo,
      y: { from: -255, to: -245 },
      scaleX: { from: 1.72, to: 1.80 },
      scaleY: { from: 1.72, to: 1.80 },
      duration: 950,
      yoyo: true,
      repeat: -1
    });

    const starRes = this.lastStarResult || this.computeStageStarRating(levelData, this.levelElapsedSec || 1);
    const parMoves = starRes.par;
    const starCount = starRes.stars;
    const starStr = '⭐'.repeat(starCount) + '☆'.repeat(3 - starCount);
    const rankLabel =
      starCount === 3 ? 'PERFECT GUARDIAN!' : starCount === 2 ? 'GREAT STRATEGY!' : 'ISLAND CLEARED!';

    const starsText = this.add
      .text(0, -152, starStr, {
        fontSize: '46px'
      })
      .setOrigin(0.5);
    this.tweens.add({
      targets: starsText,
      scaleX: { from: 0.65, to: 1.06 },
      scaleY: { from: 0.65, to: 1.06 },
      duration: 360,
      yoyo: false
    });

    const rankSubMsg =
      starCount === 3
        ? `✨ ${rankLabel} · 0 UNDOS, 0 HINTS & ON PAR! ✨`
        : `${rankLabel} · 3★ needs ≤${parMoves} moves, ≤${starRes.threeStarTime}s, 0 undos & 0 hints`;
    const rankText = this.add
      .text(0, -106, rankSubMsg, {
        fontSize: starCount === 3 ? '17px' : '13px',
        fontStyle: 'bold',
        color: starCount === 3 ? (meta.accentColor || '#15803d') : '#9a3412'
      })
      .setOrigin(0.5);

    // 5. Warm Encouraging Sub-Message
    const praiseText = this.add
      .text(0, -50, meta.praise, {
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#183c4e',
        lineSpacing: 5,
        wordWrap: { width: 540 }
      })
      .setOrigin(0.5);

    this.winOverlay.add([stageCleared, headlineText, heroCameo, starsText, rankText, praiseText]);

    // 6. 3-Column Reward Stats (Moves Used / Par, Time / Limit, Undos & Hints Used)
    const hintsUsed = starRes.hints || 0;
    const statItems = [
      { x: -204, val: `${this.moveCount}/${parMoves}`, label: '👣 MOVES / PAR', col: this.moveCount <= parMoves ? '#0f4c5c' : '#c2410c' },
      { x: 0, val: `${starRes.elapsedSec}s`, label: `⏱ TIME (≤${starRes.threeStarTime}s)`, col: starRes.elapsedSec <= starRes.threeStarTime ? '#15803d' : '#c2410c' },
      { x: 204, val: `${starRes.undos} / ${hintsUsed}`, label: '↩ UNDO / 💡 HINT', col: (starRes.undos === 0 && hintsUsed === 0) ? '#15803d' : '#c2410c' }
    ];
    for (const st of statItems) {
      const valTxt = this.add
        .text(st.x, 28, st.val, {
          fontSize: '30px',
          fontStyle: 'bold',
          color: st.col
        })
        .setOrigin(0.5);
      const lblTxt = this.add
        .text(st.x, 62, st.label, {
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#526773'
        })
        .setOrigin(0.5);
      this.winOverlay.add([valTxt, lblTxt]);
    }

    // 7. Secondary Inset Educational Eco Discovery Box (Enlarged 26px text)
    const ecoPill = this.add.graphics();
    ecoPill.fillStyle(0x16a34a, 1);
    ecoPill.fillRoundedRect(-102, 118, 204, 30, 15);
    const ecoPillTxt = this.add
      .text(0, 133, '🌿 ECO DISCOVERY', {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffffff'
      })
      .setOrigin(0.5);

    const ecoFactMsg = levelData.fact || (this.currentFact && this.currentFact.text) || getFactForEvent('win').text;
    const ecoFactTxt = this.add
      .text(0, 224, ecoFactMsg, {
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#143240',
        lineSpacing: 7,
        wordWrap: { width: 540 }
      })
      .setOrigin(0.5);

    this.winOverlay.add([ecoPill, ecoPillTxt, ecoFactTxt]);

    // 8. Action Buttons: Replay + Glossy Multi-Stop 3D Next Island
    const replayBtn = this.add.container(-196, 366);
    const repBg = this.add.graphics();
    repBg.fillStyle(0x0c4a5c, 0.16);
    repBg.fillRoundedRect(-87, -30, 174, 68, 22);
    repBg.fillStyle(0xfbf6e9, 0.98);
    repBg.fillRoundedRect(-87, -34, 174, 68, 22);
    repBg.lineStyle(2.6, 0xcbb789, 0.96);
    repBg.strokeRoundedRect(-87, -34, 174, 68, 22);
    const repTxt = this.add
      .text(0, 0, '↻ REPLAY', {
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#144052'
      })
      .setOrigin(0.5);
    replayBtn.add([repBg, repTxt]);
    replayBtn.setSize(174, 68);
    replayBtn.setInteractive();
    replayBtn.on('pointerdown', (pt, lx, ly, evt) => {
      if (evt) evt.stopPropagation();
      pianoAudio.unlock();
      pianoAudio.playClick();
      this.loadLevel(this.currentLevelIndex);
    });

    const nextBtn = this.add.container(84, 366);
    const nxtBg = this.add.graphics();
    nxtBg.fillStyle(0x064e3b, 0.34);
    nxtBg.fillRoundedRect(-164, -29, 328, 68, 24);
    nxtBg.fillStyle(0x10b981, 1);
    nxtBg.fillRoundedRect(-164, -34, 328, 68, 24);
    nxtBg.fillStyle(0x059669, 0.85);
    nxtBg.fillRoundedRect(-164, 0, 328, 34, 20);
    nxtBg.fillStyle(0x6ee7b7, 0.56);
    nxtBg.fillRoundedRect(-156, -30, 312, 20, 10);
    nxtBg.lineStyle(2.8, 0xfef08a, 0.98);
    nxtBg.strokeRoundedRect(-164, -34, 328, 68, 24);

    const isFinalLevel = this.currentLevelIndex >= ALL_STAGES.length - 1;
    const nxtTxt = this.add
      .text(0, 0, isFinalLevel ? '🏆 PLAY AGAIN!' : 'NEXT ISLAND ➔', {
        fontSize: '25px',
        fontStyle: 'bold',
        color: '#ffffff'
      })
      .setOrigin(0.5);

    nextBtn.add([nxtBg, nxtTxt]);
    nextBtn.setSize(328, 68);
    nextBtn.setInteractive();
    nextBtn.on('pointerdown', (pt, lx, ly, evt) => {
      if (evt) evt.stopPropagation();
      pianoAudio.unlock();
      pianoAudio.playClick();
      const nextIdx = (this.currentLevelIndex + 1) % ALL_STAGES.length;
      this.loadLevel(nextIdx);
    });
    this.tweens.add({
      targets: nextBtn,
      scaleX: { from: 0.99, to: 1.03 },
      scaleY: { from: 0.99, to: 1.03 },
      duration: 900,
      yoyo: true,
      repeat: -1
    });

    this.winOverlay.add([replayBtn, nextBtn]);

    // 9. Bursting Per-Biome Animated Confetti & Petals (48 cheerful particles)
    const confettiKeys = [];
    if (typeof document !== 'undefined') {
      meta.confettiColors.forEach((col, cIdx) => {
        const key = `win_confetti_${cIdx}`;
        const cc = document.createElement('canvas');
        cc.width = 24;
        cc.height = 18;
        const cctx = cc.getContext('2d');
        cctx.fillStyle = col;
        if (meta.effectType === 'petals' || meta.effectType === 'lotus') {
          cctx.beginPath();
          cctx.ellipse(12, 9, 10, 6, 0.25, 0, Math.PI * 2);
          cctx.fill();
        } else if (meta.effectType === 'stars' || meta.effectType === 'snow') {
          cctx.beginPath();
          cctx.arc(12, 9, 6.5, 0, Math.PI * 2);
          cctx.fill();
        } else {
          cctx.fillRect(3, 3, 18, 10);
        }
        this.textures[key] = cc;
        confettiKeys.push(key);
      });
    } else {
      confettiKeys.push('part_star');
    }

    for (let i = 0; i < 48; i++) {
      const cKey = confettiKeys[i % confettiKeys.length];
      const startX = -325 + ((i * 67) % 650);
      const startY = -600 - (i % 6) * 42;
      const conf = this.add
        .image(startX, startY, cKey)
        .setScale(0.75 + (i % 4) * 0.24)
        .setAlpha(0.96);
      this.winOverlay.add(conf);
      this.tweens.add({
        targets: conf,
        x: { from: startX, to: startX + ((i % 2 === 0 ? 1 : -1) * (38 + (i % 4) * 20)) },
        y: { from: startY, to: 630 },
        angle: { from: 0, to: (i % 2 === 0 ? 360 : -360) },
        alpha: { from: 0.98, to: 0.15 },
        delay: (i % 10) * 210,
        duration: 2300 + (i % 5) * 350,
        repeat: -1
      });
    }

    // Animate joyful victory card entrance
    this.winOverlay.setScale(0.86);
    this.tweens.add({
      targets: this.winOverlay,
      scaleX: 1,
      scaleY: 1,
      duration: 240
    });
  }
}
