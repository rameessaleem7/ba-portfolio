(() => {
  const panels = [...document.querySelectorAll('.panel')];
  const links = [...document.querySelectorAll('nav a')];
  const wide = matchMedia('(min-width: 1024px)');

  // reveal each screen once
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12%' });
  panels.forEach(p => seen.observe(p));

  // on phones the one sticky menu follows the scroll; on wide screens each screen shows its own
  const here = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && !wide.matches) mark(e.target.id);
  }), { rootMargin: '-45% 0px -50%' });
  const mark = id => links.forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  document.querySelectorAll('.stop').forEach(s => here.observe(s));
  wide.addEventListener('change', () => wide.matches && document.getElementById('home') && mark('home'));

  // full screen buttons
  document.querySelectorAll('.full').forEach(b => {
    if (!document.fullscreenEnabled) { b.hidden = true; return; }
    b.addEventListener('click', () => document.fullscreenElement ? document.exitFullscreen() : b.parentElement.requestFullscreen());
  });

  // depth: layers drift against each other with the pointer (mouse only, never with reduced motion)
  if (!matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
  panels.forEach(p => {
    const layers = [...p.querySelectorAll('[data-depth]')];
    if (!layers.length) return;
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const step = () => {
      x += (tx - x) * .08; y += (ty - y) * .08;
      layers.forEach(l => { l.style.transform = `translate3d(${(-x * l.dataset.depth).toFixed(2)}px,${(-y * l.dataset.depth * .6).toFixed(2)}px,0)`; });
      raf = Math.abs(tx - x) + Math.abs(ty - y) > .002 ? requestAnimationFrame(step) : 0;
    };
    const go = () => { raf = raf || requestAnimationFrame(step); };
    p.addEventListener('pointermove', e => {
      const r = p.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - .5; ty = (e.clientY - r.top) / r.height - .5; go();
    });
    p.addEventListener('pointerleave', () => { tx = ty = 0; go(); });
  });
})();
