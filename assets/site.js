/* Motion for the page: the name types itself on first visit, the rest of the cover settles in,
   sections ease up as they arrive, and the closing letter types itself, then gets stamped. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const body = document.body;

  // Letters that arrive one at a time can't see their neighbours, so the font can't rotate its strikes by itself.
  // This picks them the way the font would: one version on, or two after these letters.
  const TWO = 'aeoscmTRwh,2';
  function split(el, strikes) {
    let v = 0;
    const strike = (s, c) => { s.style.fontFeatureSettings = v ? `"ss0${v}"` : '"calt" 0'; v = (v + (TWO.includes(c) ? 2 : 1)) % strikes; };
    const text = el.textContent, spans = [], wrap = document.createElement('span');
    wrap.setAttribute('aria-hidden', 'true');
    text.split(/(\s+)/).forEach(part => {
      if (!part) return;
      if (/^\s+$/.test(part)) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ' '; strike(s, ' '); wrap.appendChild(s); spans.push(s); return; }
      const w = document.createElement('span'); w.className = 'w';
      for (const c of part) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; strike(s, c); w.appendChild(s); spans.push(s); }
      wrap.appendChild(w);
    });
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', text.trim());
    el.textContent = ''; el.appendChild(wrap);
    return spans;
  }
  function type(spans, base, done) {
    let i = 0;
    const step = () => {
      if (i >= spans.length) { done && done(); return; }
      const c = spans[i].textContent; spans[i].classList.add('k'); i++;
      setTimeout(step, c === ' ' ? base * 2.4 : c === ',' || c === '.' ? base * 3 : base * (0.55 + Math.random() * 0.95));
    };
    step();
  }

  // cover
  let readied = false;
  const ready = () => { if (!readied) { readied = true; body.classList.add('ready'); } };
  const name = document.getElementById('name');
  if (name) {
    let seen = false;
    try { seen = sessionStorage.getItem('typed') === '1'; } catch (e) {}
    if (reduce || seen) ready();
    else {
      const spans = split(name, 3);
      name.classList.add('typing');
      setTimeout(() => type(spans, 95, () => { ready(); try { sessionStorage.setItem('typed', '1'); } catch (e) {} }), 450);
      setTimeout(ready, 4500);
    }
  } else ready();

  // sections and entries ease up as they arrive
  const rv = [...document.querySelectorAll('.rv')];
  document.querySelectorAll('.items, .rows').forEach(list => {
    [...list.children].forEach((li, i) => li.style.setProperty('--d', Math.min(i, 8) * 70 + 'ms'));
  });
  if (reduce || !('IntersectionObserver' in window)) rv.forEach(e => e.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    rv.forEach(e => io.observe(e));
  }

  // the closing letter types itself once, then the seal lands
  const letter = document.querySelector('.letter');
  if (letter) {
    const paras = [...letter.querySelectorAll('.type')];
    if (reduce || !('IntersectionObserver' in window)) letter.classList.add('typed');
    else {
      const all = paras.map(p => split(p, 4));
      letter.classList.add('typing');
      const io2 = new IntersectionObserver(es => {
        if (!es.some(e => e.isIntersecting)) return;
        io2.disconnect();
        let k = 0;
        const next = () => {
          if (k >= all.length) { letter.classList.remove('typing'); letter.classList.add('typed'); return; }
          type(all[k++], 21, () => setTimeout(next, 220));
        };
        setTimeout(next, 500);
      }, { threshold: 0.4 });
      io2.observe(letter);
    }
  }
})();
