(() => {
  const root = document.documentElement;
  const secs = [...document.querySelectorAll('.hero,.band,section,footer')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;

  const ch = () => root.clientHeight;
  const setVh = () => root.style.setProperty('--vh', ch() + 'px');
  setVh(); addEventListener('resize', setVh);

  /* 1. Isi section masuk bertahap */
  const sel = 'h1,h2,.blk-y,.hero .r>p,.pill,.two p,.two>img,.row,.plan,.promo,.gal>div,.info,.cap,footer .wrap>p';
  secs.forEach(s => s.querySelectorAll(sel).forEach((n, k) => { n.classList.add('rv'); n.style.setProperty('--d', (k * 70) + 'ms'); }));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.intersectionRatio >= 0.35) e.target.classList.add('in');
    else if (!e.isIntersecting) e.target.classList.remove('in');
  }), { threshold: [0, 0.35] });
  secs.forEach(s => io.observe(s));
  root.classList.add('anim');

  /* 2. Menu aktif + titik navigasi */
  const links = [...document.querySelectorAll('nav.top a')];
  const ids = secs.map(s => s.id);
  const dots = document.createElement('div');
  dots.className = 'dots';
  secs.forEach((s, i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', 'Section ' + (i + 1));
    b.onclick = () => goTo(i);
    dots.append(b);
  });
  document.body.append(dots);
  const top = n => n.getBoundingClientRect().top;
  const at = () => { const y = ch() * .4; for (let i = secs.length - 1; i >= 0; i--) if (top(secs[i]) <= y) return i; return 0; };
  let shown = -1;
  function setActive() {
    const i = at(); if (i === shown) return; shown = i;
    let id = ''; for (let k = i; k >= 0; k--) if (ids[k]) { id = ids[k]; break; }
    links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + id));
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i));
  }
  let ticking = false;
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; setActive(); }); } }, { passive: true });
  setActive();

  /* Koreksi: bila berhenti tidak pas di awal section, rapikan */
  let settleT;
  function settle() {
    if (!on || anim || performance.now() - lastWheel < 150) return;
    const h = ch();
    if (secs.some(s => { const r = s.getBoundingClientRect(); return r.height > h + 8 && r.top < -2 && r.bottom > h + 2; })) return;
    let best = 0, bd = 1e9;
    secs.forEach((s, i) => { const d = Math.abs(top(s)); if (d < bd) { bd = d; best = i; } });
    if (bd > 2) goTo(best);
  }
  addEventListener('scroll', () => { clearTimeout(settleT); settleT = setTimeout(settle, 160); }, { passive: true });

  /* 3. Slide antar section (hanya mouse/trackpad di layar besar) */
  const big = matchMedia('(min-width:900px) and (min-height:560px) and (hover:hover) and (pointer:fine)');
  let on = false, anim = false, lastWheel = 0, lastEnd = 0;
  const apply = () => { on = big.matches; root.classList.toggle('js', on); };
  apply(); big.addEventListener('change', apply);

  function goTo(i, fromBelow) {
    i = Math.max(0, Math.min(secs.length - 1, i));
    const r = secs[i].getBoundingClientRect(), t = r.top + scrollY;
    const y = fromBelow ? Math.max(t, r.bottom + scrollY - ch()) : t;
    const from = scrollY, d = y - from;
    if (Math.abs(d) < 2) return;
    anim = true;
    const t0 = performance.now(), dur = Math.min(1200, Math.max(750, Math.abs(d) / ch() * 600 + 450));
    const step = now => {
      const p = Math.min(1, (now - t0) / dur);
      const e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      scrollTo(0, from + d * e);
      if (p < 1) requestAnimationFrame(step); else { anim = false; lastEnd = performance.now(); }
    };
    requestAnimationFrame(step);
  }

  addEventListener('wheel', ev => {
    if (!on || ev.ctrlKey) return;
    const now = performance.now(), gap = now - lastWheel; lastWheel = now;
    const i = at(), r = secs[i].getBoundingClientRect(), down = ev.deltaY > 0;
    const tall = r.height > ch() + 8;                    // section lebih tinggi dari layar
    if (anim) { ev.preventDefault(); return; }
    if (tall && (down ? r.bottom > ch() + 4 : r.top < -4)) return;   // scroll biasa di dalam section tinggi
    ev.preventDefault();
    if (Math.abs(ev.deltaY) < 4 || gap < 60 || now - lastEnd < 200) return;
    if (down) goTo(i + 1);
    else if (r.top < -4) goTo(i);                        // belum rata: rapikan ke awal section ini dulu
    else goTo(i - 1, true);
  }, { passive: false });

  addEventListener('keydown', ev => {
    if (!on || anim || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    const i = at();
    if (['ArrowDown', 'PageDown', ' '].includes(ev.key) && !ev.shiftKey) { ev.preventDefault(); goTo(i + 1); }
    else if (['ArrowUp', 'PageUp'].includes(ev.key) || (ev.key === ' ' && ev.shiftKey)) { ev.preventDefault(); goTo(i - 1, true); }
    else if (ev.key === 'Home') { ev.preventDefault(); goTo(0); }
    else if (ev.key === 'End') { ev.preventDefault(); goTo(secs.length - 1); }
  });

  links.forEach(a => a.addEventListener('click', ev => {
    if (!on) return;
    const i = secs.findIndex(s => '#' + s.id === a.getAttribute('href'));
    if (i >= 0) { ev.preventDefault(); goTo(i); }
  }));
})();
