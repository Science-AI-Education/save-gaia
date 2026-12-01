/**
 * Terra Guard: Island Rescue — 60fps Live Animated 3D Diorama Cover VFX
 * Renders volumetric sunbeams, drifting clouds, waterfall mist, lantern glows,
 * Light Spirit prismatic aura & motes, rising campfire embers, fluttering butterflies,
 * drifting petals, fireflies, water ripples, diamond ocean glints, and swimming koi
 * cleanly over `assets/cover_diorama_v3.jpg` (`720x1280`).
 */

export function initCoverAnimation({ canvas, artLayer, container }) {
  if (!canvas || typeof window === 'undefined') {
    return { stop() {} };
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return { stop() {} };

  const W = 720;
  const H = 1280;
  let running = true;
  let rafId = 0;
  let targetPx = 0;
  let targetPy = 0;
  let curPx = 0;
  let curPy = 0;

  const rand = (min, max) => min + Math.random() * (max - min);

  // Drifting translucent clouds in upper sky
  const clouds = Array.from({ length: 5 }, (_, i) => ({
    x: i * 190 - 60,
    y: 72 + (i % 3) * 48,
    w: rand(170, 260),
    h: rand(34, 52),
    speed: rand(8, 16),
    alpha: rand(0.14, 0.24)
  }));

  // Rising campfire embers (right terrace campfires)
  const fireSources = [
    { x: 552, y: 522 },
    { x: 556, y: 422 },
    { x: 616, y: 458 }
  ];
  const embers = Array.from({ length: 28 }, (_, i) => {
    const src = fireSources[i % fireSources.length];
    return {
      src,
      x: src.x + rand(-18, 18),
      y: src.y + rand(-65, 6),
      vx: rand(-10, 12),
      vy: rand(-48, -22),
      r: rand(1.6, 3.8),
      life: rand(0, 1),
      speed: rand(0.45, 0.85)
    };
  });

  // Waterfall sparkles & rising mist
  const waterMist = Array.from({ length: 20 }, () => ({
    x: rand(305, 362),
    y: rand(425, 466),
    r: rand(8, 22),
    vx: rand(-12, 12),
    vy: rand(-18, -7),
    life: rand(0, 1),
    speed: rand(0.45, 0.9)
  }));

  const cascadeSparks = Array.from({ length: 18 }, () => ({
    x: rand(316, 354),
    y: rand(310, 448),
    vy: rand(120, 210),
    len: rand(12, 26),
    alpha: rand(0.28, 0.65)
  }));

  // Orbiting prismatic stardust around central Light Spirit (358, 560)
  const spiritMotes = Array.from({ length: 16 }, (_, i) => ({
    angle: (i / 16) * Math.PI * 2,
    radiusX: rand(54, 96),
    radiusY: rand(38, 72),
    speed: rand(0.55, 1.15) * (i % 2 === 0 ? 1 : -0.85),
    size: rand(2.2, 4.4),
    hue: (i * 28) % 360
  }));

  // Drifting pink frangipani / sakura petals
  const petals = Array.from({ length: 18 }, () => ({
    x: rand(80, 560),
    y: rand(210, 820),
    vx: rand(12, 28),
    vy: rand(14, 28),
    rot: rand(0, Math.PI * 2),
    rotV: rand(-1.6, 1.6),
    size: rand(4.5, 7.5),
    hue: rand(332, 355)
  }));

  // Fluttering glowing pastel butterflies
  const butterflies = Array.from({ length: 4 }, (_, i) => ({
    cx: [220, 465, 290, 515][i],
    cy: [430, 620, 710, 565][i],
    rx: rand(26, 48),
    ry: rand(16, 30),
    phase: rand(0, Math.PI * 2),
    speed: rand(0.8, 1.3),
    color: ['#ffd1f2', '#fff1a8', '#b8f7ff', '#ffc4a8'][i]
  }));

  // Bioluminescent floating fireflies
  const fireflies = Array.from({ length: 24 }, (_, i) => ({
    bx: rand(40, 680),
    by: rand(240, 1020),
    ax: rand(14, 34),
    ay: rand(10, 26),
    fx: rand(0.35, 0.85),
    fy: rand(0.45, 0.95),
    phase: rand(0, Math.PI * 2),
    r: rand(2.2, 4.6),
    cyan: i % 3 === 0
  }));

  // Expanding turquoise water ripples
  const ripples = Array.from({ length: 8 }, () => ({
    x: rand(95, 625),
    y: rand(730, 1140),
    r: rand(4, 32),
    maxR: rand(34, 62),
    speed: rand(14, 22)
  }));

  // Sparkling diamond glints on water & waterfall
  const glints = Array.from({ length: 22 }, () => ({
    x: rand(55, 665),
    y: rand(680, 1185),
    phase: rand(0, Math.PI * 2),
    speed: rand(2.2, 4.4),
    size: rand(4, 8.5)
  }));

  // Animated swimming coral & koi fish in foreground reef (y: 950..1210)
  const koiFish = [
    { baseX: 160, baseY: 1025, ampX: 52, ampY: 12, speed: 0.36, phase: 0.2, body: '#ff8a3d', fin: '#ffd06b', scale: 0.95 },
    { baseX: 525, baseY: 1095, ampX: 60, ampY: 14, speed: 0.30, phase: 2.1, body: '#ff6e54', fin: '#fff4df', scale: 0.88 },
    { baseX: 350, baseY: 1175, ampX: 74, ampY: 10, speed: 0.42, phase: 4.0, body: '#ffb347', fin: '#ffffff', scale: 0.82 }
  ];

  // Subtle pointer parallax
  const onPointerMove = (e) => {
    if (!running || !container) return;
    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    targetPx = Math.max(-1, Math.min(1, nx)) * 9;
    targetPy = Math.max(-1, Math.min(1, ny)) * 7;
  };
  if (container) {
    container.addEventListener('pointermove', onPointerMove, { passive: true });
  }

  let lastT = performance.now();

  const drawSparkleStar = (x, y, size, alpha, color = '#ffffff') => {
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(size * 0.18, -size * 0.18, size, 0);
    ctx.quadraticCurveTo(size * 0.18, size * 0.18, 0, size);
    ctx.quadraticCurveTo(-size * 0.18, size * 0.18, -size, 0);
    ctx.quadraticCurveTo(-size * 0.18, -size * 0.18, 0, -size);
    ctx.fill();
    ctx.restore();
  };

  const render = (now) => {
    if (!running) return;
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const t = now * 0.001;

    // Smooth parallax update
    curPx += (targetPx - curPx) * Math.min(1, dt * 6);
    curPy += (targetPy - curPy) * Math.min(1, dt * 6);
    if (artLayer) {
      const breathe = 1.045 + Math.sin(t * 0.45) * 0.015;
      artLayer.style.transform = `translate3d(${(-curPx).toFixed(2)}px, ${(-curPy).toFixed(2)}px, 0) scale(${breathe.toFixed(4)})`;
    }

    ctx.clearRect(0, 0, W, H);

    // 1. Volumetric golden-hour sunbeams sweeping gently from upper-left
    ctx.save();
    const rays = [
      { ang: 0.62 + Math.sin(t * 0.35) * 0.04, w: 120, a: 0.12 },
      { ang: 0.84 + Math.cos(t * 0.28) * 0.05, w: 160, a: 0.10 },
      { ang: 1.06 + Math.sin(t * 0.41) * 0.03, w: 95, a: 0.08 }
    ];
    for (const r of rays) {
      ctx.save();
      ctx.translate(65 - curPx * 0.4, -30 - curPy * 0.4);
      ctx.rotate(r.ang);
      const grad = ctx.createLinearGradient(0, 0, 0, 920);
      grad.addColorStop(0, `rgba(255, 248, 214, ${r.a})`);
      grad.addColorStop(0.65, `rgba(255, 232, 178, ${r.a * 0.45})`);
      grad.addColorStop(1, 'rgba(255, 232, 178, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-r.w * 0.22, 0);
      ctx.lineTo(r.w * 0.22, 0);
      ctx.lineTo(r.w * 1.15, 920);
      ctx.lineTo(-r.w * 1.15, 920);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // 2. Drifting sky clouds
    for (const c of clouds) {
      c.x += c.speed * dt;
      if (c.x > W + 160) c.x = -c.w - 60;
      const g = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, c.w * 0.55);
      g.addColorStop(0, `rgba(255, 250, 238, ${c.alpha})`);
      g.addColorStop(1, 'rgba(255, 250, 238, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.w * 0.52, c.h * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Waterfall animated cascade streaks & glowing splash mist
    ctx.save();
    for (const sp of cascadeSparks) {
      sp.y += sp.vy * dt;
      if (sp.y > 448) {
        sp.y = 310;
        sp.x = rand(316, 354);
      }
      ctx.strokeStyle = `rgba(225, 255, 255, ${sp.alpha})`;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y);
      ctx.lineTo(sp.x + 1.5, Math.min(452, sp.y + sp.len));
      ctx.stroke();
    }
    // Distant right volcano waterfall subtle shimmer
    drawSparkleStar(641, 268 + Math.sin(t * 3.1) * 4, 6, 0.35 + 0.25 * Math.sin(t * 4.2), '#d4ffff');

    for (const m of waterMist) {
      m.life += m.speed * dt;
      if (m.life >= 1) {
        m.life = 0;
        m.x = rand(305, 362);
        m.y = rand(434, 462);
      } else {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
      }
      const alpha = Math.sin(m.life * Math.PI) * 0.32;
      const g = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, m.r);
      g.addColorStop(0, `rgba(235, 255, 255, ${alpha})`);
      g.addColorStop(1, 'rgba(200, 252, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 4. Warm pulsing lantern halos
    const lanternPulse = 0.78 + Math.sin(t * 3.4) * 0.22;
    for (const l of [{ x: 238, y: 486, r: 34 }, { x: 132, y: 540, r: 28 }]) {
      const lg = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, l.r);
      lg.addColorStop(0, `rgba(255, 232, 138, ${0.42 * lanternPulse})`);
      lg.addColorStop(1, 'rgba(255, 198, 92, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Central Light Spirit prismatic aura + tile glow + orbiting stardust
    const spiritPulse = 0.84 + Math.sin(t * 2.4) * 0.16;
    const tileGlow = ctx.createRadialGradient(358, 662, 6, 358, 662, 76);
    tileGlow.addColorStop(0, `rgba(182, 255, 178, ${0.38 * spiritPulse})`);
    tileGlow.addColorStop(1, 'rgba(182, 255, 178, 0)');
    ctx.fillStyle = tileGlow;
    ctx.beginPath();
    ctx.ellipse(358, 662, 74, 42, 0, 0, Math.PI * 2);
    ctx.fill();

    const orbGlow = ctx.createRadialGradient(358, 560, 14, 358, 560, 118);
    orbGlow.addColorStop(0, `rgba(255, 255, 255, ${0.28 * spiritPulse})`);
    orbGlow.addColorStop(0.55, `rgba(148, 246, 255, ${0.20 * spiritPulse})`);
    orbGlow.addColorStop(1, 'rgba(148, 246, 255, 0)');
    ctx.fillStyle = orbGlow;
    ctx.beginPath();
    ctx.arc(358, 560, 118, 0, Math.PI * 2);
    ctx.fill();

    for (const m of spiritMotes) {
      m.angle += m.speed * dt;
      const mx = 358 + Math.cos(m.angle) * m.radiusX;
      const my = 556 + Math.sin(m.angle) * m.radiusY;
      const a = 0.55 + 0.40 * Math.sin(t * 3.5 + m.angle);
      drawSparkleStar(mx, my, m.size * 1.9, a, `hsla(${m.hue}, 95%, 82%, 1)`);
    }

    // 6. Campfire flickering glow + rising sparks
    for (const fs of fireSources) {
      const flk = 0.8 + Math.sin(t * 9.5 + fs.x) * 0.2;
      const fg = ctx.createRadialGradient(fs.x, fs.y - 16, 4, fs.x, fs.y - 16, 58);
      fg.addColorStop(0, `rgba(255, 185, 72, ${0.30 * flk})`);
      fg.addColorStop(1, 'rgba(255, 108, 34, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(fs.x, fs.y - 16, 58, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const e of embers) {
      e.life += e.speed * dt;
      if (e.life >= 1) {
        e.life = 0;
        e.x = e.src.x + rand(-16, 16);
        e.y = e.src.y;
      } else {
        e.x += (e.vx + Math.sin(t * 4 + e.y * 0.05) * 14) * dt;
        e.y += e.vy * dt;
      }
      const a = Math.sin(e.life * Math.PI) * 0.92;
      ctx.fillStyle = `rgba(255, 214, 92, ${a})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r * (1 - e.life * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Water ripples, swimming koi fish & ocean glints
    for (const rp of ripples) {
      rp.r += rp.speed * dt;
      if (rp.r >= rp.maxR) {
        rp.r = 4;
        rp.x = rand(85, 635);
        rp.y = rand(720, 1140);
      }
      const a = (1 - rp.r / rp.maxR) * 0.34;
      ctx.strokeStyle = `rgba(224, 255, 255, ${a})`;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const k of koiFish) {
      const ang = t * k.speed + k.phase;
      const kx = k.baseX + Math.sin(ang) * k.ampX;
      const ky = k.baseY + Math.sin(ang * 2) * k.ampY;
      const dx = Math.cos(ang) * k.ampX * k.speed;
      const dy = Math.cos(ang * 2) * k.ampY * k.speed * 2;
      const heading = Math.atan2(dy, dx);
      const wag = Math.sin(t * 7.5 + k.phase) * 0.28;

      ctx.save();
      ctx.translate(kx, ky);
      ctx.rotate(heading);
      ctx.scale(k.scale, k.scale);
      ctx.globalAlpha = 0.72;
      // Tail
      ctx.fillStyle = k.fin;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(-20, -6 + wag * 10);
      ctx.lineTo(-20, 6 + wag * 10);
      ctx.closePath();
      ctx.fill();
      // Body
      ctx.fillStyle = k.body;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(3, -1.5, 5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const gl of glints) {
      const a = Math.max(0, Math.sin(t * gl.speed + gl.phase));
      drawSparkleStar(gl.x, gl.y, gl.size, Math.pow(a, 2.2) * 0.85, '#ffffff');
    }

    // 8. Drifting pink blossom petals & fluttering pastel butterflies
    for (const p of petals) {
      p.x += (p.vx + Math.sin(t * 1.8 + p.rot) * 10) * dt;
      p.y += p.vy * dt;
      p.rot += p.rotV * dt;
      if (p.y > 880 || p.x > 680) {
        p.x = rand(95, 290);
        p.y = rand(210, 320);
      }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = `hsla(${p.hue}, 92%, 80%, 0.85)`;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const b of butterflies) {
      const bx = b.cx + Math.sin(t * b.speed + b.phase) * b.rx;
      const by = b.cy + Math.cos(t * b.speed * 1.4 + b.phase) * b.ry;
      const flap = 0.25 + 0.75 * Math.abs(Math.sin(t * 9.5 + b.phase));
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(Math.sin(t * b.speed + b.phase) * 0.3);
      ctx.fillStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.ellipse(-4 * flap, -2, 5.5 * flap, 3.6, -0.4, 0, Math.PI * 2);
      ctx.ellipse(4 * flap, -2, 5.5 * flap, 3.6, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 9. Soft bioluminescent fireflies
    for (const f of fireflies) {
      const fx = f.bx + Math.sin(t * f.fx + f.phase) * f.ax;
      const fy = f.by + Math.cos(t * f.fy + f.phase) * f.ay;
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.1 + f.phase));
      const g = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, f.r * 4.2);
      g.addColorStop(0, f.cyan ? `rgba(176, 255, 255, ${0.9 * glow})` : `rgba(255, 246, 168, ${0.9 * glow})`);
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(fx, fy, f.r * 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    rafId = requestAnimationFrame(render);
  };

  rafId = requestAnimationFrame(render);

  return {
    stop() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      if (container) {
        container.removeEventListener('pointermove', onPointerMove);
      }
    }
  };
}
