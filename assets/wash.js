/* Watercolour splats, after the wet-in-wet reference: a crisp, frilly splat lands with a fine
   spray, then melts outward into a soft round bloom with a darker rim; blooms overlap and layer;
   finally white specks eat the colour away. The splats are a mask over the painting.
   Each lasts about 4 s and lands only in empty margins, never under text. */
(() => {
  const cv = document.getElementById('wash');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const img = new Image();
  const art = document.createElement('canvas'), actx = art.getContext('2d');
  const tmp = document.createElement('canvas'), tctx = tmp.getContext('2d');
  let W = 0, H = 0, DPR = 1, ready = false, raf = 0, seed = (Date.now() % 100000) + 7;
  const blots = [];
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const HIT = 420, SPREAD = 2600, HOLD = 2600, EAT = 2800, LIFE = SPREAD + HOLD + EAT;
  const easeOut = k => 1 - Math.pow(1 - k, 3);
  const clamp = k => Math.max(0, Math.min(1, k));
  const TEXT = '.cover, .vol, .down, .seal, .record .sec';
  const S = 520, R = S * 0.14;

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
    // luminous watercolour: lift the shadows (screen) and enrich the colour
    try {
      const d = actx.getImageData(0, 0, art.width, art.height), a = d.data;
      const sr = 88 / 255, sg = 88 / 255, sb = 88 / 255, k = 1.8;
      for (let i = 0; i < a.length; i += 4) {
        let r = a[i] / 255, g = a[i + 1] / 255, b = a[i + 2] / 255;
        r = 1 - (1 - r) * (1 - sr); g = 1 - (1 - g) * (1 - sg); b = 1 - (1 - b) * (1 - sb);
        const l = (r + g + b) / 3;
        a[i] = Math.min(255, Math.max(0, (l + (r - l) * k) * 255));
        a[i + 1] = Math.min(255, Math.max(0, (l + (g - l) * k) * 255));
        a[i + 2] = Math.min(255, Math.max(0, (l + (b - l) * k) * 255));
      }
      actx.putImageData(d, 0, 0);
    } catch (e) {}
  }

  // one splat, thrown at an angle: an irregular elongated body with lobes and drag streaks off one
  // side, spray flung mostly the same way. Baked crisp (impact) and softened (as it soaks in).
  function splat() {
    const dir = rnd() * 6.283, el = 1.05 + rnd() * 0.25;
    const shapes = [];
    const blob = (cx, cy, r, frill, stretch, ang) => {
      const n = 360, ph = [rnd() * 6.3, rnd() * 6.3, rnd() * 6.3], pts = [], sp = [];
      for (let i = 0, m = Math.floor(14 + frill * 30); i < m; i++) sp.push([rnd() * 6.283, 0.06 + rnd() * 0.08, r * (0.04 + rnd() * 0.14) * frill]);
      for (let i = 0; i < n; i++) {
        const t = i / n * 6.283;
        const ell = 1 / Math.sqrt(Math.pow(Math.cos(t - ang) / stretch, 2) + Math.pow(Math.sin(t - ang), 2));
        let rr = r * ell * (1 + 0.12 * Math.sin(2 * t + ph[0]) + 0.08 * Math.sin(3 * t + ph[1]) + 0.05 * Math.sin(5 * t + ph[2]));
        for (const [a, w, l] of sp) { let d = Math.abs(t - a); d = Math.min(d, 6.283 - d); rr += l * Math.exp(-(d / w) * (d / w)); }
        pts.push([cx + Math.cos(t) * rr, cy + Math.sin(t) * rr]);
      }
      shapes.push(pts);
    };
    // main body pushed back from the direction of travel, then lobes thrown forward
    blob(0, 0, R, 1, el, dir);
    for (let i = 0, m = 2 + Math.floor(rnd() * 3); i < m; i++) {
      const a = dir + (rnd() - 0.5) * 4.2, d = R * (0.5 + rnd() * 0.6), r = R * (0.2 + rnd() * 0.32);
      blob(Math.cos(a) * d, Math.sin(a) * d, r, 0.7, 1 + rnd() * 0.6, a);
    }
    // drag streaks: thin tapering lines thrown forward, ending in a droplet
    const streaks = [];
    for (let i = 0, m = Math.floor(rnd() * 3); i < m; i++) {
      const a = rnd() * 6.283, l = R * (0.5 + rnd() * 0.8), w = 1.2 + rnd() * 2.6;
      streaks.push([a, l, w]);
    }
    // spray: most of it flung the same way, some all around
    const spray = [];
    for (let i = 0, m = 70 + Math.floor(rnd() * 70); i < m; i++) {
      const fwd = rnd() < 0.4, a = fwd ? dir + (rnd() - 0.5) * 2.4 : rnd() * 6.283;
      const d = R * (fwd ? 1.1 + Math.pow(rnd(), 1.4) * 1.2 : 1.05 + Math.pow(rnd(), 1.6) * 0.95);
      spray.push([a, d, 0.5 + Math.pow(rnd(), 2.6) * (fwd ? 4.5 : 3), 0.45 + rnd() * 0.5, 0.6 + rnd() * 0.7]);
    }
    const ink = (g, k) => {
      g.fillStyle = '#fff';
      for (const pts of shapes) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(S / 2 * k + x * k, S / 2 * k + y * k) : g.moveTo(S / 2 * k + x * k, S / 2 * k + y * k)); g.closePath(); g.fill(); }
      g.strokeStyle = '#fff'; g.lineCap = 'round';
      for (const [a, l, w] of streaks) {
        for (let j = 0; j < 6; j++) {
          const d0 = R * 0.7 + l * j / 6, d1 = R * 0.7 + l * (j + 1) / 6;
          g.lineWidth = Math.max(0.6, w * (1 - j / 6)) * k;
          g.beginPath(); g.moveTo(S / 2 * k + Math.cos(a) * d0 * k, S / 2 * k + Math.sin(a) * d0 * k); g.lineTo(S / 2 * k + Math.cos(a) * d1 * k, S / 2 * k + Math.sin(a) * d1 * k); g.stroke();
        }
        g.beginPath(); g.ellipse(S / 2 * k + Math.cos(a) * (R * 0.75 + l) * k, S / 2 * k + Math.sin(a) * (R * 0.75 + l) * k, w * 1.6 * k, w * 1.1 * k, a, 0, 6.3); g.fill();
      }
    };
    const crisp = document.createElement('canvas'); crisp.width = crisp.height = S;
    const g = crisp.getContext('2d');
    ink(g, 1);
    for (const [a, d, r, al] of spray) { g.globalAlpha = al; g.beginPath(); g.ellipse(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, r * 1.3, r, a, 0, 6.3); g.fill(); }
    g.globalAlpha = 1;
    // uneven pigment inside, lighter in patches
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 26; i++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * R, r = R * (0.15 + rnd() * 0.35), x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d;
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,0.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill();
    }
    // softened: the same irregular shape, soaked a little further into the paper (never a circle)
    const soft = document.createElement('canvas'); soft.width = soft.height = S;
    const sg = soft.getContext('2d');
    const lo = document.createElement('canvas'), q = 0.14; lo.width = lo.height = Math.round(S * q);
    ink(lo.getContext('2d'), q);
    sg.globalAlpha = 0.7; sg.drawImage(lo, 0, 0, S, S); sg.globalAlpha = 1;
    // specks that eat it away at the end
    const eat = document.createElement('canvas'); eat.width = eat.height = S;
    const eg = eat.getContext('2d'); eg.fillStyle = '#000';
    for (let i = 0; i < 1100; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * R * 3, rr = 0.6 + Math.pow(rnd(), 2) * 4.5; eg.globalAlpha = 0.4 + rnd() * 0.6; eg.beginPath(); eg.arc(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, rr, 0, 6.3); eg.fill(); }
    return { crisp, soft, eat, spray };
  }
  const kinds = Array.from({ length: 8 }, splat);

  function drawBlot(p, age) {
    const k = clamp(age / HIT), ks = clamp(age / SPREAD), es = easeOut(ks);
    const dying = clamp((age - SPREAD - HOLD) / EAT);
    const d = p.r / 0.15, px = Math.ceil(d * DPR);
    if (tmp.width !== px) { tmp.width = tmp.height = px; }
    tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.globalCompositeOperation = 'source-over'; tctx.globalAlpha = 1;
    tctx.clearRect(0, 0, px, px);
    tctx.translate(px / 2, px / 2); tctx.rotate(p.rot);
    // it soaks in: a softened copy spreads a touch beyond the crisp edge
    const ss = reduce ? 1.06 : 1 + 0.08 * es, sa = reduce ? 0.6 : clamp((age - 150) / 900) * 0.6;
    tctx.globalAlpha = sa; tctx.drawImage(p.k.soft, -px * ss / 2, -px * ss / 2, px * ss, px * ss);
    // the crisp splat lands, then loses some of its edge as it dries
    const cs = reduce ? 1 : 0.9 + 0.1 * easeOut(k), ca = reduce ? 0.75 : (k < 1 ? easeOut(k) : 1 - 0.3 * es) * 0.9;
    tctx.globalAlpha = ca; tctx.drawImage(p.k.crisp, -px * cs / 2, -px * cs / 2, px * cs, px * cs);
    if (dying > 0) {
      tctx.globalCompositeOperation = 'destination-out';
      tctx.globalAlpha = Math.min(1, dying * 1.5); tctx.drawImage(p.k.eat, -px / 2, -px / 2, px, px);
      tctx.globalAlpha = Math.pow(dying, 1.7); tctx.fillRect(-px, -px, px * 2, px * 2);
    }
    ctx.drawImage(tmp, (p.x - d / 2) * DPR, (p.y - scrollY - d / 2) * DPR, d * DPR, d * DPR);
  }

  function frame(now) {
    raf = 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!blots.length) return;
    for (let i = blots.length - 1; i >= 0; i--) {
      const age = now - blots[i].t;
      if (age > LIFE) { blots.splice(i, 1); continue; }
    }
    for (const p of blots) { const vy = p.y - scrollY; if (vy > -p.r * 4 && vy < H + p.r * 4) drawBlot(p, now - p.t); }
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(art, 0, 0);
    if (blots.length) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

  function textBoxes() {
    const out = [];
    document.querySelectorAll(TEXT).forEach(el => {
      const b = el.getBoundingClientRect();
      if (b.bottom < -40 || b.top > H + 40 || !b.width) return;
      out.push([b.left - 16, b.top - 16, b.right + 16, b.bottom + 16]);
    });
    return out;
  }
  const overlap = (x, y, r, bx) => { const cx = Math.max(bx[0], Math.min(x, bx[2])), cy = Math.max(bx[1], Math.min(y, bx[3])); return Math.hypot(x - cx, y - cy) < r; };
  function place() {
    const sz = Math.max(0.5, Math.min(1, Math.min(W, H) / 820));
    const boxes = textBoxes(), near = blots.length && rnd() < 0.4 ? blots[blots.length - 1] : null;
    for (let i = 0; i < 50; i++) {
      const r = sz * (26 + rnd() * 50), reach = r * 2.7;
      let x, y;
      if (near && i < 25) { const a = rnd() * 6.283, dd = (near.r + r) * (1.0 + rnd() * 0.6); x = near.x + Math.cos(a) * dd; y = near.y - scrollY + Math.sin(a) * dd; }
      else { x = -r * 0.4 + rnd() * (W + r * 0.8); y = r * 0.3 + rnd() * (H - r * 0.6); }
      if (boxes.some(b => overlap(x, y, reach, b))) continue;
      if (blots.some(p => Math.hypot(p.x - x, p.y - scrollY - y) < (p.r + r) * 1.1)) continue;
      return { x, y: y + scrollY, r };
    }
    return null;
  }
  function loop() {
    if (!document.hidden && ready && blots.length < 9) {
      const at = place();
      if (at) { blots.push({ ...at, rot: rnd() * 6.3, k: kinds[Math.floor(rnd() * kinds.length)], t: performance.now() }); kick(); }
    }
    setTimeout(loop, reduce ? 5000 : 420 + rnd() * 700);
  }

  addEventListener('resize', () => { size(); kick(); });
  addEventListener('scroll', kick, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  size();
  img.onload = () => { ready = true; paintArt(); setTimeout(loop, 700); };
  img.src = cv.dataset.src;
})();
