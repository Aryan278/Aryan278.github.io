/* Watercolour splashes that land on their own at random places.
   Each splash: a wash blooms out with a pooled rim and granulation while droplets and streaks
   fly outward, stretched by their speed, and settle; it holds, then dries back into the paper.
   About 4 s each. The splashes are a mask; the painting shows only inside them. */
(() => {
  const cv = document.getElementById('wash');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const img = new Image();
  const art = document.createElement('canvas'), actx = art.getContext('2d');
  let W = 0, H = 0, DPR = 1, ready = false, raf = 0, timer = 0, seed = (Date.now() % 100000) + 7;
  const splats = [];
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const GROW = 750, HOLD = 1850, FADE = 1400, LIFE = GROW + HOLD + FADE;
  const easeOut = k => 1 - Math.pow(1 - k, 3);
  const easeExpo = k => k >= 1 ? 1 : 1 - Math.pow(2, -10 * k);

  function size() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    paintArt();
  }
  function paintArt() {
    if (!ready) return;
    art.width = cv.width; art.height = cv.height;
    const s = Math.max(art.width / img.naturalWidth, art.height / img.naturalHeight);
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    actx.drawImage(img, (art.width - w) / 2, (art.height - h) / 2, w, h);
  }

  // the wash body: soft fill, pooled rim, granulation (no spatter; that is animated live)
  function body() {
    const S = 360, R = S * 0.27, c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    const ph = [rnd() * 6.3, rnd() * 6.3, rnd() * 6.3, rnd() * 6.3];
    const am = [0.13 + rnd() * 0.12, 0.07 + rnd() * 0.07, 0.04 + rnd() * 0.04, 0.025];
    const rad = t => R * (1 + am[0] * Math.sin(3 * t + ph[0]) + am[1] * Math.sin(5 * t + ph[1]) + am[2] * Math.sin(9 * t + ph[2]) + am[3] * Math.sin(17 * t + ph[3]));
    const path = (c2, k, s) => {
      c2.beginPath();
      for (let i = 0; i <= 180; i++) {
        const t = i / 180 * Math.PI * 2, r = rad(t) * s;
        const x = S / 2 * k + Math.cos(t) * r * k, y = S / 2 * k + Math.sin(t) * r * k;
        i ? c2.lineTo(x, y) : c2.moveTo(x, y);
      }
      c2.closePath();
    };
    const lo = document.createElement('canvas'), q = 0.28;
    lo.width = lo.height = Math.round(S * q);
    const lg = lo.getContext('2d');
    lg.fillStyle = 'rgba(255,255,255,0.64)';
    path(lg, q, 1); lg.fill();
    for (let i = 0; i < 5; i++) {
      const a = rnd() * 6.3, d = R * 0.45 * rnd() * q, r = R * (0.25 + rnd() * 0.4) * q;
      const x = S / 2 * q + Math.cos(a) * d, y = S / 2 * q + Math.sin(a) * d;
      const gr = lg.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.24)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      lg.fillStyle = gr; lg.beginPath(); lg.arc(x, y, r, 0, 6.3); lg.fill();
    }
    g.drawImage(lo, 0, 0, S, S);
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(255,255,255,0.38)'; g.lineWidth = 2.6; path(g, 1, 0.985); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 1.2; path(g, 1, 0.93); g.stroke();
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 280; i++) {
      const a = rnd() * 6.3, d = Math.sqrt(rnd()) * R * 0.95;
      g.fillStyle = 'rgba(0,0,0,' + (0.06 + rnd() * 0.14) + ')';
      g.beginPath(); g.arc(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, 0.5 + rnd() * 1.6, 0, 6.3); g.fill();
    }
    return c;
  }
  const bodies = Array.from({ length: 8 }, body);

  // flung ink: droplets, a few heavy satellites, and streaks that trail away from the centre
  function spatter() {
    const out = [], n = 34 + Math.floor(rnd() * 30);
    for (let i = 0; i < n; i++) {
      out.push({ a: rnd() * 6.3, d: 1.05 + Math.pow(rnd(), 1.5) * 1.5, r: 0.5 + Math.pow(rnd(), 2.4) * 6.5,
        al: 0.55 + rnd() * 0.4, delay: rnd() * 160, sp: 0.75 + rnd() * 0.5 });
    }
    for (let i = 0; i < 3 + Math.floor(rnd() * 3); i++) {
      out.push({ a: rnd() * 6.3, d: 1.15 + rnd() * 0.5, r: 7 + rnd() * 7, al: 0.7, delay: 60 + rnd() * 120, sp: 0.6 });
    }
    for (let k = 0; k < 3 + Math.floor(rnd() * 3); k++) {
      const a = rnd() * 6.3, len = 5 + Math.floor(rnd() * 5);
      for (let j = 0; j < len; j++) {
        out.push({ a: a + (rnd() - 0.5) * 0.05, d: 1.04 + j * (0.11 + rnd() * 0.05), r: Math.max(0.6, 3.6 - j * 0.45), al: 0.85, delay: j * 18, sp: 1.1 });
      }
    }
    return out;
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
      if (age > LIFE) { splats.splice(i, 1); continue; }
      const k = reduce ? 1 : Math.min(1, age / GROW), e = easeOut(k);
      const fade = age < GROW + HOLD ? Math.min(1, reduce ? age / 600 : 0.3 + e) : Math.max(0, 1 - (age - GROW - HOLD) / FADE);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.globalAlpha = fade;
      const sc = 0.45 + 0.55 * e, d = p.r * sc / 0.27;
      ctx.drawImage(p.b, -d / 2, -d / 2, d, d);
      ctx.fillStyle = '#fff';
      for (const s of p.sp) {
        const pk = reduce ? 1 : Math.max(0, Math.min(1, (age - s.delay) / (GROW * 0.9 * s.sp)));
        if (pk <= 0) continue;
        const pe = easeExpo(pk), dist = p.r * (0.55 + (s.d - 0.55) * pe);
        const stretch = 1 + 3.2 * (1 - pe) * Math.min(1, s.d), rr = s.r * (0.45 + 0.55 * pe);
        ctx.globalAlpha = fade * s.al;
        ctx.beginPath();
        ctx.ellipse(Math.cos(s.a) * dist, Math.sin(s.a) * dist, rr * stretch, rr, s.a, 0, 6.3);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(art, 0, 0);
    if (splats.length) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

  function splash(x, y, big) {
    if (!ready) return;
    const sz = Math.max(0.5, Math.min(1, Math.min(W, H) / 820));
    splats.push({ x, y, r: (big ? 1.4 : 1) * sz * (75 + rnd() * 105), rot: rnd() * 6.3,
      b: bodies[Math.floor(rnd() * bodies.length)], sp: spatter(), t: performance.now() });
    if (splats.length > 14) splats.shift();
    kick();
  }
  function spot() {           // a random place, kept away from splashes still on the page
    let best = null, bd = -1;
    for (let i = 0; i < 8; i++) {
      const x = W * (0.06 + rnd() * 0.88), y = H * (0.08 + rnd() * 0.84);
      let m = 1e9;
      for (const p of splats) m = Math.min(m, Math.hypot(p.x - x, p.y - y));
      if (m > bd) { bd = m; best = [x, y]; }
    }
    return best;
  }
  function loop() {
    if (!document.hidden && ready) { const [x, y] = spot(); splash(x, y); }
    timer = setTimeout(loop, reduce ? 3200 : 1050 + rnd() * 750);
  }

  addEventListener('pointerdown', e => splash(e.clientX, e.clientY, true), { passive: true });
  addEventListener('resize', () => { size(); kick(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });

  size();
  img.onload = () => { ready = true; paintArt(); setTimeout(() => { const [x, y] = spot(); splash(x, y); }, 300); timer = setTimeout(loop, 1000); };
  img.src = cv.dataset.src;
})();
