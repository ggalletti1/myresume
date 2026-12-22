// MyResume behaviour (the page is fully server-rendered; this only adds interaction):
// Print / Save as PDF, expandable experience cards (+ Expand all / Collapse all), domain filter pills that highlight matching
// experience bullets, expertise cards and publications (aria-pressed, opening the roles that hold a match), and scroll reveals
// (IntersectionObserver, only for blocks below the fold, never with prefers-reduced-motion).
(() => {
  'use strict';
  const d = document, main = d.getElementById('main'), reduce = matchMedia('(prefers-reduced-motion: reduce)');
  d.getElementById('print').addEventListener('click', () => window.print());

  const roles = [...d.querySelectorAll('.role')], all = d.getElementById('all');
  const isOpen = r => r.classList.contains('open');
  const set = (r, open) => { r.classList.toggle('open', open); r.querySelector('.rh').setAttribute('aria-expanded', String(open)); };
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
  };
  pills.forEach(p => p.addEventListener('click', () => apply(cur === p.dataset.k ? '' : p.dataset.k)));
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && cur) apply(''); });

  if (!reduce.matches && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.remove('rv'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -6% 0px' });
    d.querySelectorAll('.reveal').forEach(el => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('rv'); io.observe(el); } });
    const show = () => d.querySelectorAll('.rv').forEach(el => { el.classList.remove('rv'); io.unobserve(el); });
    reduce.addEventListener('change', () => { if (reduce.matches) show(); });
    addEventListener('beforeprint', show);
  }
})();
