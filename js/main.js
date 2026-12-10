/* Site-wide behaviour: header, image fallbacks, hero slideshow, scroll reveal, mobile "More" sheet. */
(() => {
'use strict';
document.documentElement.classList.remove('no-js');
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* header shadow on scroll */
const nav = $('.nav');
const onScroll = () => nav.classList.toggle('stuck', scrollY > 8);
onScroll(); addEventListener('scroll', onScroll, { passive: true });

/* photos: if one fails, try the backup photo, then fall back to the branded cover art behind it */
function photoFailed(img) {
  if (img.dataset.alt && !img.dataset.tried) { img.dataset.tried = '1'; img.src = img.dataset.alt; return; }
  img.style.display = 'none';
}
document.addEventListener('error', e => { if (e.target.matches && e.target.matches('img[data-photo]')) photoFailed(e.target); }, true);
$$('img[data-photo]').forEach(i => { if (i.complete && i.naturalWidth === 0) photoFailed(i); });

/* hero slideshow */
const hero = $('.hero');
if (hero) {
  const slides = $$('.slide', hero), dots = $$('.dots button', hero), cap = $('.slide-cap', hero), DUR = 6500;
  let i = 0, timer = null;
  hero.style.setProperty('--dur', DUR + 'ms');
  const show = n => {
    i = (n + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle('on', k === i));
    dots.forEach((d, k) => { d.classList.remove('on'); if (k === i) { void d.offsetWidth; d.classList.add('on'); } d.setAttribute('aria-current', k === i); });
    if (cap) cap.textContent = slides[i].dataset.cap || '';
  };
  const play = () => { clearInterval(timer); timer = setInterval(() => show(i + 1), DUR); };
  dots.forEach((d, k) => d.addEventListener('click', () => { show(k); play(); }));
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearInterval(timer); else { show(i); play(); } });
  show(0); play();
}

/* scroll reveal */
const reveal = $$('.rv:not(.in)');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  reveal.forEach(el => io.observe(el));
} else reveal.forEach(el => el.classList.add('in'));

/* mobile bottom bar: "More" sheet */
const sheet = $('#sheet'), more = $('#moreBtn');
if (sheet && more) {
  const set = open => { sheet.hidden = !open; more.setAttribute('aria-expanded', open); document.body.style.overflow = open ? 'hidden' : ''; if (open) $('.sheet-g a', sheet).focus(); else more.focus(); };
  more.addEventListener('click', () => set(sheet.hidden));
  sheet.addEventListener('click', e => { if (e.target.closest('[data-sheet-close]') || e.target.closest('.sheet-g a')) set(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) set(false); });
  addEventListener('resize', () => { if (innerWidth > 900 && !sheet.hidden) set(false); });
}

$$('[data-print]').forEach(b => b.addEventListener('click', () => window.print()));
$$('[data-year]').forEach(e => { e.textContent = new Date().getFullYear(); });
})();
