// MyResume behaviour (the page is fully server-rendered; this only adds interaction):
// Print / Save as PDF, expandable experience cards (+ Expand all / Collapse all), domain filter pills that highlight matching
// experience bullets, expertise cards and publications (aria-pressed, opening the roles that hold a match), and scroll reveals
// (scroll-linked, continuous with the scroll position, only for blocks below the fold, never with prefers-reduced-motion).
(() => {
  'use strict';
  const d = document, main = d.getElementById('main'), reduce = matchMedia('(prefers-reduced-motion: reduce)');
  d.getElementById('print').addEventListener('click', () => window.print());

  let onLayout = () => {};
  const roles = [...d.querySelectorAll('.role')], all = d.getElementById('all');
  const isOpen = r => r.classList.contains('open');
  const set = (r, open) => { r.classList.toggle('open', open); r.querySelector('.rh').setAttribute('aria-expanded', String(open)); onLayout(); };
  const sync = () => { const every = roles.every(isOpen); all.textContent = every ? 'Collapse all' : 'Expand all'; all.setAttribute('aria-expanded', String(every)); };
  roles.forEach(r => r.querySelector('.rh').addEventListener('click', () => { set(r, !isOpen(r)); sync(); }));
  all.addEventListener('click', () => { const every = roles.every(isOpen); roles.forEach(r => set(r, !every)); sync(); });
  sync();

  const pills = [...d.querySelectorAll('.fp')], items = [...d.querySelectorAll('.f')], status = d.getElementById('fstatus');
  let cur = '';
  const apply = k => {
    cur = k; main.dataset.k = k; main.classList.toggle('filtering', !!k);
    pills.forEach(p => p.setAttribute('aria-pressed', String(p.dataset.k === k)));
    let n = 0;
    items.forEach(el => { const hit = !!k && el.dataset.d.split(' ').includes(k); el.classList.toggle('hit', hit); if (hit) n++; });
    if (k) { roles.forEach(r => { if (r.querySelector('.hit')) set(r, true); }); sync(); }
    const label = k ? pills.find(p => p.dataset.k === k).textContent : '';
    status.textContent = k ? label + ': ' + n + ' highlights' : '';
    onLayout();
  };
  pills.forEach(p => p.addEventListener('click', () => apply(cur === p.dataset.k ? '' : p.dataset.k)));
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && cur) apply(''); });

  // Scroll-linked reveals. Blocks below the fold start hidden; as a block's top rises from the bottom edge of the viewport to 26% of
  // the viewport height above it, its progress goes from 0 to 1, so it fades in and glides up exactly as fast as the page scrolls.
  // Progress only grows (scrolling back up never hides content again) and reaches 1 for everything once the page bottom is reached.
  // Progress is written as --p rules in a constructed stylesheet (the CSP allows no inline styles). Above-the-fold blocks, reduced
  // motion, printing and browsers without constructed stylesheets keep everything fully visible.
  if (!reduce.matches && 'CSSStyleSheet' in window && 'adoptedStyleSheets' in d && 'replaceSync' in CSSStyleSheet.prototype) {
    const blocks = [...d.querySelectorAll('.reveal')].map((el, i) => ({ el, i, p: el.getBoundingClientRect().top < innerHeight ? 1 : 0 })).filter(b => b.p < 1);
    if (blocks.length) {
      const sheet = new CSSStyleSheet();
      d.adoptedStyleSheets = [...d.adoptedStyleSheets, sheet];
      let pending = [...blocks], ticking = false, written = '';
      const write = () => { const css = pending.map(b => b.p < 1 ? '[data-rv="' + b.i + '"]{--p:' + b.p.toFixed(3) + '}' : '').join(''); if (css !== written) { sheet.replaceSync(css); written = css; } };
      const update = () => {
        ticking = false;
        const vh = innerHeight, end = scrollY + vh >= d.documentElement.scrollHeight - 2;
        for (const b of pending) {
          const top = b.el.getBoundingClientRect().top;
          const p = end ? 1 : Math.min(1, Math.max(0, (vh - top) / (vh * 0.26)));
          if (p > b.p) b.p = p;
        }
        pending = pending.filter(b => b.p < 1);
        write();
        if (!pending.length) teardown();
      };
      const schedule = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
      const ro = 'ResizeObserver' in window ? new ResizeObserver(schedule) : null;
      const teardown = () => {
        removeEventListener('scroll', schedule);
        removeEventListener('resize', schedule);
        d.removeEventListener('click', schedule);
        d.removeEventListener('toggle', schedule, true);
        main.removeEventListener('transitionend', schedule);
        main.removeEventListener('transitioncancel', schedule);
        ro && ro.disconnect();
        onLayout = () => {};
      };
      onLayout = schedule;
      blocks.forEach(b => b.el.setAttribute('data-rv', String(b.i)));
      update();
      if (pending.length) {
        addEventListener('scroll', schedule, { passive: true });
        addEventListener('resize', schedule, { passive: true });
        d.addEventListener('click', schedule);
        d.addEventListener('toggle', schedule, true);   // <details> toggle does not bubble
        main.addEventListener('transitionend', schedule);
        main.addEventListener('transitioncancel', schedule);
        ro && ro.observe(main);   // tracks height changes continuously during 420ms role collapse/expand transitions
      }
      const showAll = () => { pending = []; sheet.replaceSync(''); written = ''; teardown(); };
      reduce.addEventListener('change', () => { if (reduce.matches) showAll(); });
      addEventListener('beforeprint', showAll);
    }
  }
})();
