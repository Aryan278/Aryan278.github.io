/* Ink bleeding through the paper. Now and then, in an empty margin, a stain wicks out from the
   back of the sheet: soft, feathered, fibrous at the edge, a few fine satellite spots, colours
   muted as if seen through paper. It blooms quickly, keeps spreading a little, then dries away.
   Blots only land where there is no text. About 4 s each. */
(() => {
  const cv = document.getElementById('wash');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const img = new Image();
  const art = document.createElement('canvas'), actx = art.getContext('2d');
  let W = 0, H = 0, DPR = 1, ready = false, raf = 0, seed = (Date.now() % 100000) + 7;
  const blots = [];
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const BLOOM = 320, HOLD = 2100, FADE = 1500, LIFE = BLOOM + HOLD + FADE;
  const easeOut = k => 1 - Math.pow(1 - k, 3);
  const TEXT = '.cover, .vol, .down, .seal, .record .sec';

  function size() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    paintArt();
  }
  // the painting as seen through paper: less saturated, a little washed out
  function paintArt() {
    if (!ready) return;
    art.width = cv.width; art.height = cv.height;
    const s = Math.max(art.width / img.naturalWidth, art.height / img.naturalHeight);
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    actx.globalCompositeOperation = 'source-over';
    actx.drawImage(img, (art.width - w) / 2, (art.height - h) / 2, w, h);
    actx.globalCompositeOperation = 'saturation';
    actx.fillStyle = 'rgba(128,128,128,0.42)'; actx.fillRect(0, 0, art.width, art.height);
    actx.globalCompositeOperation = 'source-over';
    actx.fillStyle = 'rgba(242,238,228,0.16)'; actx.fillRect(0, 0, art.width, art.height);
  }

  // a stain: soft wet body, darker pooled rim, fibres wicking out at the edge, mottled inside
  function stain() {
    const S = 360, R = S * 0.27, c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    const ph = [rnd() * 6.3, rnd() * 6.3, rnd() * 6.3, rnd() * 6.3];
    const am = [0.1 + rnd() * 0.1, 0.06 + rnd() * 0.05, 0.03 + rnd() * 0.03, 0.02];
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
    // very soft body: drawn tiny, scaled up
    const lo = document.createElement('canvas'), q = 0.16;
    lo.width = lo.height = Math.round(S * q);
    const lg = lo.getContext('2d');
    lg.fillStyle = 'rgba(255,255,255,0.5)'; path(lg, q, 1.0); lg.fill();
    lg.fillStyle = 'rgba(255,255,255,0.18)'; path(lg, q, 0.78); lg.fill();
    g.drawImage(lo, 0, 0, S, S);
    // pooled rim, slightly soft
    const mid = document.createElement('canvas'), q2 = 0.5;
    mid.width = mid.height = Math.round(S * q2);
    const mg = mid.getContext('2d');
    mg.lineJoin = 'round'; mg.strokeStyle = 'rgba(255,255,255,0.22)'; mg.lineWidth = 2; path(mg, q2, 0.97); mg.stroke();
    g.drawImage(mid, 0, 0, S, S);
    // fibres wicking outward through the paper
    g.lineCap = 'round';
    for (let i = 0; i < 260; i++) {
      const t = rnd() * 6.3, r0 = rad(t) * (0.92 + rnd() * 0.06), len = 2.5 + Math.pow(rnd(), 2) * 14;
      const bend = (rnd() - 0.5) * 0.25, x0 = S / 2 + Math.cos(t) * r0, y0 = S / 2 + Math.sin(t) * r0;
      g.strokeStyle = 'rgba(255,255,255,' + (0.05 + rnd() * 0.13) + ')'; g.lineWidth = 0.5 + rnd() * 0.9;
      g.beginPath(); g.moveTo(x0, y0);
      g.quadraticCurveTo(x0 + Math.cos(t + bend) * len * 0.5, y0 + Math.sin(t + bend) * len * 0.5, x0 + Math.cos(t + bend * 2) * len, y0 + Math.sin(t + bend * 2) * len);
      g.stroke();
    }
    // mottling where the pigment took unevenly
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 120; i++) {
      const a = rnd() * 6.3, d = Math.sqrt(rnd()) * R * 0.85, r = 2 + rnd() * 9;
      const gr = g.createRadialGradient(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, 0, S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, r);
      gr.addColorStop(0, 'rgba(0,0,0,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, r, 0, 6.3); g.fill();
    }
    return c;
  }
  const stains = Array.from({ length: 8 }, stain);

  function spots() {                     // a few fine satellite spots that bled through nearby
    const out = [], n = 6 + Math.floor(rnd() * 9);
    for (let i = 0; i < n; i++) out.push({ a: rnd() * 6.3, d: 1.1 + Math.pow(rnd(), 1.3) * 0.75, r: 1 + Math.pow(rnd(), 2) * 5, al: 0.35 + rnd() * 0.4, delay: rnd() * 220 });
    return out;
  }

  function frame(now) {
    raf = 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!blots.length) return;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    for (let i = blots.length - 1; i >= 0; i--) {
      const p = blots[i], age = now - p.t;
      if (age > LIFE) { blots.splice(i, 1); continue; }
      const k = reduce ? 1 : Math.min(1, age / BLOOM), e = easeOut(k);
      const spread = reduce ? 1 : 1 + 0.06 * Math.min(1, Math.max(0, age - BLOOM) / (HOLD + FADE));
      const fade = age < BLOOM + HOLD ? Math.min(1, reduce ? age / 700 : e) : Math.max(0, 1 - (age - BLOOM - HOLD) / FADE);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.globalAlpha = fade * p.al;
      const d = p.r * (0.72 + 0.28 * e) * spread / 0.27;
      ctx.drawImage(p.s, -d / 2, -d / 2, d, d);
      for (const s of p.sp) {
        const pk = reduce ? 1 : Math.max(0, Math.min(1, (age - s.delay) / BLOOM));
        if (pk <= 0) continue;
        const x = Math.cos(s.a) * p.r * s.d, y = Math.sin(s.a) * p.r * s.d, r = s.r * (0.5 + 0.5 * easeOut(pk)) * spread * 1.6;
        const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(255,255,255,' + s.al + ')'); gr.addColorStop(0.55, 'rgba(255,255,255,' + s.al * 0.6 + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(art, 0, 0);
    if (blots.length) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

  // where the words are, padded a little; blots keep out of these
  function textBoxes() {
    const out = [];
    document.querySelectorAll(TEXT).forEach(el => {
      const b = el.getBoundingClientRect();
      if (b.bottom < -40 || b.top > H + 40 || !b.width) return;
      out.push([b.left - 18, b.top - 18, b.right + 18, b.bottom + 18]);
    });
    return out;
  }
  const overlap = (x, y, r, bx) => { const cx = Math.max(bx[0], Math.min(x, bx[2])), cy = Math.max(bx[1], Math.min(y, bx[3])); return Math.hypot(x - cx, y - cy) < r; };
  function place() {
    const sz = Math.max(0.5, Math.min(1, Math.min(W, H) / 820));
    const boxes = textBoxes();
    for (let i = 0; i < 40; i++) {
      const r = sz * (60 + rnd() * 80), reach = r * 1.55;
      const x = -r * 0.35 + rnd() * (W + r * 0.7), y = r * 0.2 + rnd() * (H - r * 0.4);
      if (boxes.some(b => overlap(x, y, reach, b))) continue;
      if (blots.some(p => Math.hypot(p.x - x, p.y - y) < (p.r + r) * 1.4)) continue;
      return { x, y, r };
    }
    return null;                         // no empty margin right now: skip rather than cover text
  }
  function loop() {
    if (!document.hidden && ready && blots.length < 3) {
      const at = place();
      if (at) { blots.push({ ...at, rot: rnd() * 6.3, al: 0.78 + rnd() * 0.22, s: stains[Math.floor(rnd() * stains.length)], sp: spots(), t: performance.now() }); kick(); }
    }
    setTimeout(loop, reduce ? 4200 : 1700 + rnd() * 1300);
  }

  addEventListener('resize', () => { size(); kick(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  size();
  img.onload = () => { ready = true; paintArt(); setTimeout(loop, 900); };
  img.src = cv.dataset.src;
})();
