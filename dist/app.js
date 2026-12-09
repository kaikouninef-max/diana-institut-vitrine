// Diana — comportements du site (volontairement réduits au nécessaire)
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// En-tête : fine bordure une fois la page défilée
const header = $('.header');
const onScroll = () => header?.classList.toggle('scrolled', window.scrollY > 20);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Apparition douce des blocs
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const io = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); } }), { threshold: .1, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(el => io.observe(el));
  document.documentElement.classList.add('motion-ready');
}

// Menu mobile
const menuButton = $('.menu-toggle');
const mobileNav = $('.mobile-nav');
const main = $('main'), footer = $('footer');
function setMenu(open, returnFocus = false) {
  if (!menuButton) return;
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  mobileNav.inert = !open;
  if (main) main.inert = open;
  if (footer) footer.inert = open;
  document.body.classList.toggle('menu-open', open);
  if (open) mobileNav.querySelector('a').focus(); else if (returnFocus) menuButton.focus();
}
if (menuButton && mobileNav) {
  menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  $$('a', mobileNav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  window.addEventListener('keydown', e => {
    if (!document.body.classList.contains('menu-open')) return;
    if (e.key === 'Escape') setMenu(false, true);
    if (e.key === 'Tab') {
      const f = [menuButton, ...$$('a', mobileNav)];
      if (e.shiftKey && document.activeElement === menuButton) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); menuButton.focus(); }
    }
  });
  window.matchMedia('(min-width: 901px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
}

// Fiche soin : le prix et la durée suivent la formule choisie
$$('[data-price-picker]').forEach(picker => {
  const select = $('[data-price-select]', picker);
  if (!select) return;
  const scope = picker.closest('.booking-box') || picker;
  const update = () => {
    const opt = select.selectedOptions[0];
    $('span[data-price]', picker).textContent = `${opt.dataset.price}.–`;
    $('span[data-duration]', picker).textContent = opt.dataset.duration;
    $$('[data-book]', scope).forEach(a => { const u = new URL(a.href, location.href); u.searchParams.set('f', select.value); a.href = u.href; });
  };
  select.addEventListener('change', update);
  if (select.value !== '0') update(); // retour arrière du navigateur
});

// Informations légales
const legal = $('#legal-dialog');
if (legal) {
  $('#legal-open')?.addEventListener('click', () => legal.showModal());
  $('.dialog-close', legal).addEventListener('click', () => legal.close());
  legal.addEventListener('click', e => { const r = legal.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) legal.close(); });
}
const year = $('#year');
if (year) year.textContent = new Date().getFullYear();

// Mobile : bouton « Prendre rendez-vous » fixé en bas, après le premier écran
(() => {
  if (!footer || $('.page-booking')) return;
  const script = document.currentScript || $('script[src*="app.js"]');
  const base = new URL('.', script.src).href;
  const bar = document.createElement('div');
  bar.className = 'mobile-cta';
  const a = document.createElement('a');
  a.className = 'btn btn-block'; a.href = base + 'reserver.html'; a.textContent = 'Prendre rendez-vous';
  bar.append(a);
  document.body.append(bar);
  const update = () => {
    const nearEnd = window.scrollY + window.innerHeight > document.documentElement.scrollHeight - 260;
    document.body.classList.toggle('cta-visible', window.scrollY > window.innerHeight * .6 && !nearEnd);
  };
  window.addEventListener('scroll', update, { passive: true });
  update();
})();
