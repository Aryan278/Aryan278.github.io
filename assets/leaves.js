/* The shadow of a tree, moving in a light wind, falling across the paper.
   Three depths of foliage are drawn as plain silhouettes into the red, green and blue channels
   of a small buffer. Each depth is then blurred by its own sun disc (leaves further from the page
   cast softer shadows) and the three are laid over each other. Every leaf really hangs from a twig:
   gusts cross the page and push the boughs, the twigs follow late, and each leaf twists on its stem. */
(() => {
  const canvas = document.createElement('canvas');
  canvas.className = 'leaves';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // ---- the tree -----------------------------------------------------------------------------
  let seed = 7;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd();
  const STATIONS = 7;                       // cross-sections along a leaf
  // Leaf outline: narrow stalk, widest a third of the way up, drawn out to a tip.
  const WIDTH = Array.from({ length: STATIONS }, (_, i) => {
    const u = i / (STATIONS - 1);
    return u === 0 ? .03 : u === 1 ? 0 : Math.pow(Math.sin(Math.PI * Math.pow(u, .72)), .85) * (1 - .22 * u);
  });

  let W = 0, H = 0, twigs = [], leaves = [], verts, count = [0, 0, 0];

  const grow = () => Math.max(.62, Math.min(1.25, Math.sqrt(W * H) / 1050));   // size of the tree on this screen

  // One bough: a curved spine with twigs off it, and leaves off the twigs.
  // Positions are kept relative to the parent so that wind can bend the whole chain.
  function bough(layer, x, y, angle, length, leaf, twigsN, droop) {
    const spine = twigs.length;
    twigs.push({ layer, parent: -1, at: 0, x, y, a: angle, len: length, bend: droop, thick: leaf * .085, sway: rr(.012, .02), lag: 0, ph: rr(0, 6.28), f: rr(.32, .45) });
    for (let i = 0; i < twigsN; i++) {
      const at = .12 + .88 * (i + rr(-.3, .3)) / (twigsN - 1 || 1);
      const side = i % 2 ? 1 : -1;
      const tl = length * rr(.2, .34) * (1.12 - .55 * at);
      const t = twigs.length;
      twigs.push({ layer, parent: spine, at: Math.min(1, Math.max(.05, at)), a: side * rr(.45, 1.05) * (1 - .45 * at), len: tl, bend: rr(-.3, .3) + droop * .5, thick: leaf * .04, sway: rr(.035, .07), lag: rr(.1, .35), ph: rr(0, 6.28), f: rr(.6, 1) });
      const n = Math.max(3, Math.round(tl / (leaf * .36)));
      for (let k = 0; k <= n; k++) {
        const tip = k === n;
        leaves.push({ layer, twig: t, at: tip ? 1 : (k + .6) / (n + .4), a: tip ? rr(-.2, .2) : (k % 2 ? 1 : -1) * rr(.55, 1.15), size: leaf * rr(.72, 1.18) * (tip ? 1.05 : 1), w: rr(.19, .27),
          roll: rr(-.9, .9), curl: rr(-.5, .5), ph: rr(0, 6.28), f: rr(1.5, 2.9), loose: rr(.5, 1.25) });
      }
    }
  }

  function plant() {
    seed = 20; twigs = []; leaves = [];
    const u = grow();
    const L = 78 * u, wide = W > 760, D = Math.PI / 180;
    // far canopy: big, soft, mostly up and to the right
    bough(0, W + 90 * u, -60 * u, 152 * D, 760 * u, L * 1.5, 9, .25);
    bough(0, W + 120 * u, H * .42, 196 * D, 520 * u, L * 1.5, 7, -.3);
    bough(0, -120 * u, H * .98, -28 * D, 560 * u, L * 1.5, 7, -.25);
    // middle
    bough(1, W + 40 * u, H * .02, 143 * D, 640 * u, L * 1.08, 10, .35);
    bough(1, W + 60 * u, H * .66, 205 * D, 430 * u, L * 1.05, 8, -.35);
    if (wide) bough(1, -70 * u, H * .9, -38 * D, 420 * u, L * 1.05, 8, .3);
    // near: a few leaves with a legible edge
    bough(2, W + 30 * u, H * .2, 160 * D, 400 * u, L * .86, 8, .3);
    if (wide) bough(2, -40 * u, H * .72, 14 * D, 250 * u, L * .84, 6, .35);

    twigs.forEach((t, i) => { t.i = i; });
    leaves.sort((a, b) => a.layer - b.layer);
    const per = [0, 0, 0];
    leaves.forEach(l => { per[l.layer] += (STATIONS - 1) * 6; });
    twigs.forEach(t => { per[t.layer] += 6 * 6; });
    count = per;
    verts = new Float32Array((per[0] + per[1] + per[2]) * 2);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, verts.byteLength, gl.DYNAMIC_DRAW);
  }

  // ---- wind ---------------------------------------------------------------------------------
  // A slow swell, plus gusts that come and go and travel across the page from the right.
  function wind(t, x) {
    const s = t - x * .0011;
    const swell = .5 + .5 * Math.sin(s * .37 + Math.sin(s * .13) * 1.7);
    const g = Math.max(0, Math.sin(s * .21 + 1.3) * Math.sin(s * .083 + .4) + .25);
    return .28 + .42 * swell + .95 * g * g;
  }

  let vi = 0;
  const put = (x, y) => { verts[vi++] = x; verts[vi++] = y; };
  function pose(t) {
    // where every twig is, root to tip: base point, and direction at any point along it
    for (const s of twigs) {
      let bx = s.x, by = s.y, a = s.a;
      if (s.parent >= 0) { const p = twigs[s.parent]; const q = along(p, s.at); bx = q[0]; by = q[1]; a += q[2]; }
      const w = wind(t - s.lag, bx);
      s.bx = bx; s.by = by; s.w = w;
      s.ang = a + s.sway * (w * 1.5 + w * Math.sin(t * s.f * 2.1 + s.ph) + .35 * Math.sin(t * s.f * 3.7 + s.ph * 2));
      s.cur = s.bend + s.sway * 1.6 * w * Math.sin(t * s.f * 1.7 + s.ph + 1);
    }
    vi = 0;
    for (let layer = 0; layer < 3; layer++) {
      for (const s of twigs) if (s.layer === layer) {
        let p = along(s, 0);
        for (let i = 1; i <= 6; i++) {
          const q = along(s, i / 6), h0 = s.thick * (1.15 - (i - 1) / 6) , h1 = s.thick * (1.15 - i / 6);
          const nx = -Math.sin(p[2]), ny = Math.cos(p[2]), mx = -Math.sin(q[2]), my = Math.cos(q[2]);
          put(p[0] + nx * h0, p[1] + ny * h0); put(p[0] - nx * h0, p[1] - ny * h0); put(q[0] + mx * h1, q[1] + my * h1);
          put(q[0] + mx * h1, q[1] + my * h1); put(p[0] - nx * h0, p[1] - ny * h0); put(q[0] - mx * h1, q[1] - my * h1);
          p = q;
        }
      }
      for (const l of leaves) if (l.layer === layer) {
        const s = twigs[l.twig], p = along(s, l.at), w = s.w;
        // the stem swings a little; the blade rolls about its midrib a lot, which is what rustling looks like in shadow
        const shake = w * l.loose;
        const a = p[2] + l.a + .1 * shake * Math.sin(t * l.f + l.ph) + .05 * shake * Math.sin(t * l.f * 2.3 + l.ph * 1.7);
        const roll = l.roll + .55 * shake * Math.sin(t * l.f * 1.31 + l.ph * 2.1) + .22 * shake * Math.sin(t * l.f * 2.9 + l.ph);
        const curl = l.curl + .2 * shake * Math.sin(t * l.f * .8 + l.ph);
        const step = l.size * (.86 + .14 * Math.cos(roll)) / (STATIONS - 1);
        let x = p[0], y = p[1], pl, pr;
        for (let i = 0; i < STATIONS; i++) {
          const u = i / (STATIONS - 1), d = a + curl * (u - .3);
          const h = l.size * l.w * WIDTH[i] * Math.max(.16, Math.abs(Math.cos(roll + .5 * (u - .4))));
          const nx = -Math.sin(d) * h, ny = Math.cos(d) * h;
          const L0 = x + nx, L1 = y + ny, R0 = x - nx, R1 = y - ny;
          if (i) { put(pl[0], pl[1]); put(pr[0], pr[1]); put(L0, L1); put(L0, L1); put(pr[0], pr[1]); put(R0, R1); }
          pl = [L0, L1]; pr = [R0, R1];
          x += Math.cos(d) * step; y += Math.sin(d) * step;
        }
      }
    }
  }
  // point and heading a fraction u along a twig that bends evenly from base to tip
  function along(s, u) {
    const c = s.cur, a = s.ang;
    if (Math.abs(c) < 1e-3) return [s.bx + Math.cos(a) * s.len * u, s.by + Math.sin(a) * s.len * u, a];
    const r = s.len / c, b = a + c * u;
    return [s.bx + r * (Math.sin(b) - Math.sin(a)), s.by - r * (Math.cos(b) - Math.cos(a)), b];
  }

  // ---- drawing ------------------------------------------------------------------------------
  const prog = (vs, fs) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([k, src]) => { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return p;
  };
  const solid = prog('attribute vec2 p;uniform vec2 r;void main(){vec2 q=p/r*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);}', 'precision mediump float;void main(){gl_FragColor=vec4(1.);}');
  // The sun is a disc, not a point, so every edge is smeared by a disc. Two passes keep it smooth:
  // a small one to fill the gaps between samples, then the full one, which also lays the depths together.
  const disc = (taps, tail) => prog('attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}', `
precision highp float;
varying vec2 v; uniform sampler2D t; uniform vec2 r; uniform vec3 disc; uniform float strength;
void main(){
  vec3 s=vec3(0.);
  for(int i=0;i<${taps};i++){
    float f=(float(i)+.5)/${taps}.; float a=float(i)*2.39996323; vec2 d=sqrt(f)*vec2(cos(a),sin(a))/r;
    s+=vec3(texture2D(t,v+d*disc.r).r,texture2D(t,v+d*disc.g).g,texture2D(t,v+d*disc.b).b);
  }
  s/=${taps}.;
  ${tail}
}`);
  const soften = disc(14, 'gl_FragColor=vec4(s,1.);');
  const sun = disc(30, `
  float shade=1.-(1.-.62*s.r)*(1.-.72*s.g)*(1.-.7*s.b);
  // half-shade is still warm; full shade is lit only by the sky, so it goes cool
  vec3 c=mix(vec3(.33,.28,.23),vec3(.19,.205,.265),smoothstep(.1,.75,shade));
  float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
  float al=clamp(shade*strength+n/255.,0.,1.);
  gl_FragColor=vec4(c*al,al);`);
  const vbo = gl.createBuffer(), quad = gl.createBuffer(), buf = [0, 1].map(() => ({ t: gl.createTexture(), f: gl.createFramebuffer() }));
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  const U = (p, n) => gl.getUniformLocation(p, n);
  const uR = U(solid, 'r'), mR = U(soften, 'r'), mD = U(soften, 'disc'), sR = U(sun, 'r'), sD = U(sun, 'disc'), sS = U(sun, 'strength');
  let bw = 0, bh = 0, quality = 1;

  function size(force) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || (!force && w === W && Math.abs(h - H) < 2)) return;
    W = w; H = h;
    const scale = Math.min(W > 760 ? .4 : .5, Math.sqrt(24e4 / (W * H))) * quality;   // it is all blur, so a small picture stretched is enough
    bw = canvas.width = Math.round(W * scale); bh = canvas.height = Math.round(H * scale);
    for (const b of buf) {
      gl.bindTexture(gl.TEXTURE_2D, b.t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, bw, bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, b.f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, b.t, 0);
    }
    plant();
  }

  function draw(t) {
    pose(t);
    gl.viewport(0, 0, bw, bh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buf[0].f);
    gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(solid); gl.uniform2f(uR, W, H);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, verts); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    let first = 0;
    for (let i = 0; i < 3; i++) { gl.colorMask(i === 0, i === 1, i === 2, false); gl.drawArrays(gl.TRIANGLES, first, count[i]); first += count[i]; }
    gl.colorMask(true, true, true, true);
    const u = grow(), far = 40 * u, mid = 19 * u, near = 9 * u;
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buf[1].f); gl.bindTexture(gl.TEXTURE_2D, buf[0].t);
    gl.useProgram(soften); gl.uniform2f(mR, W, H); gl.uniform3f(mD, far * .32, mid * .32, near * .3);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, buf[1].t);
    gl.useProgram(sun); gl.uniform2f(sR, W, H); gl.uniform3f(sD, far, mid, near * .92); gl.uniform1f(sS, STRENGTH * (1 - .3 * (cover && !still.matches ? Math.min(1, scrollY / H) : 1)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const cover = document.querySelector('.paper');
  const STRENGTH = .44;                     // full on the cover, a third lighter once there is a lot to read

  // ---- running ------------------------------------------------------------------------------
  // The clock is the wall clock, so the wind carries on from one page to the next.
  const now = () => (Date.now() % 864e5) / 1000;
  let last = 0, raf = 0, slow = 0, drawn = 0, held = false;
  const frame = ms => {
    raf = requestAnimationFrame(frame);
    const gap = ms - last;
    if (gap < 31) return;                     // about 30 a second is plenty for something this soft
    last = ms; size(); draw(now());
    // On a machine that can't keep up: a smaller picture first, then hold still.
    if (gap < 500) { drawn++; slow += gap > 62 ? 1 : 0; }
    if (drawn >= 45) {
      if (slow > 30) { if (quality < .6) { cancelAnimationFrame(raf); held = true; } else { quality *= .7; size(true); } }
      drawn = slow = 0;
    }
  };
  const run = () => {
    cancelAnimationFrame(raf); size();
    if (still.matches || held) draw(still.matches ? 40 : now()); else raf = requestAnimationFrame(frame);
  };
  document.body.appendChild(canvas);
  run();
  // fade in once a visit; after that it is simply there, so it doesn't blink between pages
  let been = false;
  try { been = sessionStorage.getItem('leaves') === '1'; sessionStorage.setItem('leaves', '1'); } catch (e) {}
  if (been) canvas.classList.add('on', 'been'); else requestAnimationFrame(() => canvas.classList.add('on'));
  still.addEventListener && still.addEventListener('change', run);
  addEventListener('resize', () => { if (still.matches || held) run(); });
  canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(raf); canvas.remove(); });
})();
