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
  const HIT = 170, BLOOM = 1150, HOLD = 1250, EAT = 1400, LIFE = BLOOM + HOLD + EAT;
  const easeOut = k => 1 - Math.pow(1 - k, 3);
  const clamp = k => Math.max(0, Math.min(1, k));
  const TEXT = '.cover, .vol, .down, .seal, .record .sec';
  const S = 420, R = S * 0.19;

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
      const sr = 95 / 255, sg = 86 / 255, sb = 72 / 255, k = 1.95;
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

  // one splat type, baked twice: crisp (impact) and soft (bloom)
  function splat() {
    const n = 720, base = [], ph = [rnd() * 6.3, rnd() * 6.3, rnd() * 6.3];
    const spikes = [];
    for (let i = 0, m = 38 + Math.floor(rnd() * 22); i < m; i++) spikes.push([rnd() * 6.283, 0.06 + rnd() * 0.07, R * (0.05 + rnd() * 0.13)]);   // scalloped frill
    for (let i = 0, m = 5 + Math.floor(rnd() * 5); i < m; i++) spikes.push([rnd() * 6.283, 0.03 + rnd() * 0.02, R * (0.22 + rnd() * 0.22)]);    // a few short spikes
    const long = [];
    for (let i = 0, m = rnd() < 0.6 ? 1 : 2; i < m; i++) long.push([rnd() * 6.283, 0.02, R * (0.55 + rnd() * 0.45)]);                          // a rare tendril
    for (let i = 0; i < n; i++) {
      const t = i / n * 6.283;
      let r = R * (1 + 0.1 * Math.sin(2 * t + ph[0]) + 0.07 * Math.sin(3 * t + ph[1]) + 0.04 * Math.sin(7 * t + ph[2]));
      for (const [a, w, l] of spikes.concat(long)) { let d = Math.abs(t - a); d = Math.min(d, 6.283 - d); r += l * Math.exp(-(d / w) * (d / w)); }
      base.push(r);
    }
    const path = (g, k, s) => {
      g.beginPath();
      for (let i = 0; i <= n; i++) { const t = i / n * 6.283, r = base[i % n] * s * k; const x = S / 2 * k + Math.cos(t) * r, y = S / 2 * k + Math.sin(t) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.closePath();
    };
    // crisp: the splat, tendril droplets, and spray
    const crisp = document.createElement('canvas'); crisp.width = crisp.height = S;
    const g = crisp.getContext('2d');
    g.fillStyle = 'rgba(255,255,255,0.82)'; path(g, 1, 1); g.fill();
    const core = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, R);
    core.addColorStop(0, 'rgba(0,0,0,0.18)'); core.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = core; g.beginPath(); g.arc(S / 2, S / 2, R, 0, 6.3); g.fill();
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(255,255,255,0.9)';
    for (const [a, , l] of long) { const d = R + l + 3 + rnd() * 8, rr = 2.5 + rnd() * 3.5; g.beginPath(); g.ellipse(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, rr * 1.4, rr, a, 0, 6.3); g.fill(); }
    for (let i = 0, m = 40 + Math.floor(rnd() * 50); i < m; i++) {
      const a = rnd() * 6.283, d = R * (1.15 + Math.pow(rnd(), 1.4) * 1.0), rr = 0.5 + Math.pow(rnd(), 2.6) * 4;
      g.fillStyle = 'rgba(255,255,255,' + (0.5 + rnd() * 0.45) + ')';
      g.beginPath(); g.arc(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, rr, 0, 6.3); g.fill();
    }
    // soft: the same splat melted into a round bloom with a pooled rim
    const soft = document.createElement('canvas'); soft.width = soft.height = S;
    const sg = soft.getContext('2d');
    const lo = document.createElement('canvas'), q = 0.1; lo.width = lo.height = Math.round(S * q);
    const lg = lo.getContext('2d');
    lg.fillStyle = 'rgba(255,255,255,0.5)'; path(lg, q, 1.05); lg.fill();
    lg.fillStyle = 'rgba(255,255,255,0.32)'; lg.beginPath(); lg.arc(S / 2 * q, S / 2 * q, R * 1.45 * q, 0, 6.3); lg.fill();
    lg.strokeStyle = 'rgba(255,255,255,0.28)'; lg.lineWidth = 2.2 * q * 4; lg.beginPath(); lg.arc(S / 2 * q, S / 2 * q, R * 1.42 * q, 0, 6.3); lg.stroke();
    sg.drawImage(lo, 0, 0, S, S);
    const mid = document.createElement('canvas'), q2 = 0.35; mid.width = mid.height = Math.round(S * q2);
    const mg = mid.getContext('2d');
    mg.fillStyle = 'rgba(255,255,255,0.22)'; path(mg, q2, 0.92); mg.fill();
    sg.drawImage(mid, 0, 0, S, S);
    // speckles that eat the colour away at the end
    const eat = document.createElement('canvas'); eat.width = eat.height = S;
    const eg = eat.getContext('2d'); eg.fillStyle = '#000';
    for (let i = 0; i < 900; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * R * 2.1, rr = 0.6 + Math.pow(rnd(), 2) * 4.5; eg.globalAlpha = 0.4 + rnd() * 0.6; eg.beginPath(); eg.arc(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, rr, 0, 6.3); eg.fill(); }
    return { crisp, soft, eat };
  }
  const kinds = Array.from({ length: 6 }, splat);

  function drawBlot(p, age) {
    const k = clamp(age / HIT), kb = clamp(age / BLOOM), eb = easeOut(kb);
    const dying = clamp((age - BLOOM - HOLD) / EAT);
    const d = p.r / 0.19, px = Math.ceil(d * DPR * 1.0);
    if (tmp.width !== px) { tmp.width = tmp.height = px; }
    tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.globalCompositeOperation = 'source-over'; tctx.globalAlpha = 1;
    tctx.clearRect(0, 0, px, px);
    tctx.translate(px / 2, px / 2); tctx.rotate(p.rot);
    // bloom spreads and settles
    const bs = reduce ? 1.2 : 0.75 + 0.55 * eb, ba = reduce ? 1 : clamp((age - 60) / 500);
    tctx.globalAlpha = ba * 0.95; tctx.drawImage(p.k.soft, -px * bs / 2, -px * bs / 2, px * bs, px * bs);
    // the crisp splat lands fast, then melts into the bloom
    const cs = reduce ? 1 : 0.86 + 0.14 * easeOut(k) + 0.05 * eb, ca = reduce ? 0.35 : (k < 1 ? k : 1 - 0.62 * eb);
    tctx.globalAlpha = ca; tctx.drawImage(p.k.crisp, -px * cs / 2, -px * cs / 2, px * cs, px * cs);
    // white specks eat it away
    if (dying > 0) {
      tctx.globalCompositeOperation = 'destination-out';
      tctx.globalAlpha = Math.min(1, dying * 1.6); tctx.drawImage(p.k.eat, -px * 1.2 / 2, -px * 1.2 / 2, px * 1.2, px * 1.2);
      tctx.globalAlpha = Math.pow(dying, 1.6); tctx.fillRect(-px, -px, px * 2, px * 2);
    }
    ctx.drawImage(tmp, (p.x - d / 2) * DPR, (p.y - d / 2) * DPR, d * DPR, d * DPR);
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
    for (const p of blots) drawBlot(p, now - p.t);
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
    const boxes = textBoxes(), near = blots.length && rnd() < 0.55 ? blots[blots.length - 1] : null;
    for (let i = 0; i < 50; i++) {
      const r = sz * (42 + rnd() * 52), reach = r * 2.05;
      let x, y;
      if (near && i < 25) { const a = rnd() * 6.283, dd = (near.r + r) * (0.9 + rnd() * 0.6); x = near.x + Math.cos(a) * dd; y = near.y + Math.sin(a) * dd; }
      else { x = -r * 0.4 + rnd() * (W + r * 0.8); y = r * 0.3 + rnd() * (H - r * 0.6); }
      if (boxes.some(b => overlap(x, y, reach, b))) continue;
      if (blots.some(p => Math.hypot(p.x - x, p.y - y) < (p.r + r) * 0.8)) continue;
      return { x, y, r };
    }
    return null;
  }
  function loop() {
    if (!document.hidden && ready && blots.length < 4) {
      const at = place();
      if (at) { blots.push({ ...at, rot: rnd() * 6.3, k: kinds[Math.floor(rnd() * kinds.length)], t: performance.now() }); kick(); }
    }
    setTimeout(loop, reduce ? 4200 : 900 + rnd() * 1100);
  }

  addEventListener('resize', () => { size(); kick(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  size();
  img.onload = () => { ready = true; paintArt(); setTimeout(loop, 700); };
  img.src = cv.dataset.src;
})();
