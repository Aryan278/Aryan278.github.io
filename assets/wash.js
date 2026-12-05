/* Watercolour splashes. Each blot is a soft wash with a pooled rim, granulation and spatter.
   The blots form a mask; the painting is drawn only inside them, multiplied into the paper.
   A splash blooms, holds briefly and fades in about 0.8 s. */
(() => {
  const cv = document.getElementById('wash');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const img = new Image();
  let W = 0, H = 0, DPR = 1, ready = false, raf = 0, seed = 9;
  const splats = [];
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const GROW = 260, HOLD = 120, FADE = 420, SPACING = 190;

  function size() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  }

  function blot() {
    const S = 360, R = S * 0.27, c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    const ph = [rnd() * 6.3, rnd() * 6.3, rnd() * 6.3, rnd() * 6.3];
    const am = [0.12 + rnd() * 0.1, 0.06 + rnd() * 0.06, 0.03 + rnd() * 0.04, 0.02];
    const rad = t => R * (1 + am[0] * Math.sin(3 * t + ph[0]) + am[1] * Math.sin(5 * t + ph[1]) + am[2] * Math.sin(9 * t + ph[2]) + am[3] * Math.sin(17 * t + ph[3]));
    const path = (c2, k, s) => {
      c2.beginPath();
      for (let i = 0; i <= 160; i++) {
        const t = i / 160 * Math.PI * 2, r = rad(t) * s;
        const x = S / 2 * k + Math.cos(t) * r * k, y = S / 2 * k + Math.sin(t) * r * k;
        i ? c2.lineTo(x, y) : c2.moveTo(x, y);
      }
      c2.closePath();
    };
    const lo = document.createElement('canvas'), q = 0.28;
    lo.width = lo.height = Math.round(S * q);
    const lg = lo.getContext('2d');
    lg.fillStyle = 'rgba(255,255,255,0.62)';
    path(lg, q, 1); lg.fill();
    for (let i = 0; i < 4; i++) {
      const a = rnd() * 6.3, d = R * 0.4 * rnd() * q, r = R * (0.3 + rnd() * 0.35) * q;
      const x = S / 2 * q + Math.cos(a) * d, y = S / 2 * q + Math.sin(a) * d;
      const gr = lg.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      lg.fillStyle = gr; lg.beginPath(); lg.arc(x, y, r, 0, 6.3); lg.fill();
    }
    g.drawImage(lo, 0, 0, S, S);
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(255,255,255,0.34)'; g.lineWidth = 2.4; path(g, 1, 0.985); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 1.2; path(g, 1, 0.94); g.stroke();
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 260; i++) {
      const a = rnd() * 6.3, d = Math.sqrt(rnd()) * R * 0.95;
      g.fillStyle = 'rgba(0,0,0,' + (0.06 + rnd() * 0.14) + ')';
      g.beginPath(); g.arc(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, 0.5 + rnd() * 1.6, 0, 6.3); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    const n = 16 + Math.floor(rnd() * 22);
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.3, d = R * (1.08 + Math.pow(rnd(), 1.6) * 0.95), r = 0.6 + Math.pow(rnd(), 2.2) * 5.5;
      g.fillStyle = 'rgba(255,255,255,' + (0.55 + rnd() * 0.4) + ')';
      g.beginPath(); g.ellipse(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, r * (1 + rnd() * 0.8), r, a, 0, 6.3); g.fill();
    }
    for (let k = 0; k < 2; k++) {
      const a = rnd() * 6.3;
      for (let j = 0; j < 5; j++) {
        g.fillStyle = 'rgba(255,255,255,0.8)';
        g.beginPath(); g.arc(S / 2 + Math.cos(a) * R * (1.05 + j * 0.13), S / 2 + Math.sin(a) * R * (1.05 + j * 0.13), Math.max(0.6, 3.2 - j * 0.55), 0, 6.3); g.fill();
      }
    }
    return c;
  }
  const blots = Array.from({ length: 8 }, blot);

  function cover() {
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
  }

  function frame(now) {
    raf = 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!splats.length) return;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    for (let i = splats.length - 1; i >= 0; i--) {
      const p = splats[i], age = now - p.t;
      if (age > GROW + HOLD + FADE) { splats.splice(i, 1); continue; }
      const k = reduce ? 1 : Math.min(1, age / GROW), e = 1 - Math.pow(1 - k, 3);
      ctx.globalAlpha = age < GROW + HOLD ? Math.min(1, 0.35 + e) : Math.max(0, 1 - (age - GROW - HOLD) / FADE);
      const d = p.r * (0.55 + 0.45 * e) / 0.27;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.drawImage(p.b, -d / 2, -d / 2, d, d);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-in';
    cover();
    if (splats.length) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

  function splash(x, y, big) {
    if (!ready) return;
    splats.push({ x, y, r: (big ? 1.6 : 1) * (70 + rnd() * 110), rot: rnd() * 6.3, b: blots[Math.floor(rnd() * blots.length)], t: performance.now() });
    if (splats.length > 40) splats.shift();
    kick();
  }

  let lx = null, ly = null, travel = 0;
  addEventListener('pointermove', e => {
    if (lx === null) { lx = e.clientX; ly = e.clientY; return; }
    travel += Math.hypot(e.clientX - lx, e.clientY - ly);
    lx = e.clientX; ly = e.clientY;
    if (travel > SPACING) { travel = 0; splash(e.clientX + (rnd() - 0.5) * 40, e.clientY + (rnd() - 0.5) * 40); }
  }, { passive: true });
  addEventListener('pointerdown', e => splash(e.clientX, e.clientY, true), { passive: true });
  addEventListener('resize', () => { size(); kick(); });

  size();
  img.onload = () => { ready = true; };
  img.src = cv.dataset.src;
})();
