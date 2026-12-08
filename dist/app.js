const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const header = $('.header');
const progress = $('.reading-progress');
const hero = $('.hero');
const heroPortrait = $('.hero-portrait');
const seal = $('.hero-seal svg');
const parallaxImages = $$('[data-parallax]');

// Phrases qui s’éclairent mot à mot
const wordBlocks = $$('[data-word-reveal]').map(block => {
  const words = block.textContent.trim().split(/\s+/);
  block.textContent = '';
  words.forEach(word => { const span = document.createElement('span'); span.textContent = word + ' '; block.append(span); });
  return { block, spans: [...block.children] };
});

let ticking = false;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
function animateScroll() {
  const y = window.scrollY;
  const height = window.innerHeight;
  header?.classList.toggle('scrolled', y > 30);
  const maxScroll = document.documentElement.scrollHeight - height;
  if (progress) progress.style.transform = `scaleX(${maxScroll > 0 ? y / maxScroll : 0})`;
  if (!reducedMotion.matches) {
    if (hero && heroPortrait && y < hero.offsetHeight + height) {
      heroPortrait.style.transform = `translateY(${Math.min(y * .16, 130)}px) scale(${1.04 + Math.min(y / height, 1) * .06})`;
      if (seal) seal.style.transform = `rotate(${y * .07}deg)`;
    }
    parallaxImages.forEach(img => { const rect = img.parentElement.getBoundingClientRect(); if (rect.bottom > 0 && rect.top < height) img.style.transform = `translateY(${(height / 2 - rect.top - rect.height / 2) * Number(img.dataset.parallax)}px) scale(1.12)`; });
    wordBlocks.forEach(({ block, spans }) => {
      const rect = block.getBoundingClientRect();
      const completion = clamp((height * .83 - rect.top) / (height * .52), 0, 1);
      spans.forEach((span, i) => span.classList.toggle('lit', i / spans.length <= completion));
    });
  } else wordBlocks.forEach(({ spans }) => spans.forEach(span => span.classList.add('lit')));
  ticking = false;
}
function scheduleScroll() { if (!ticking) { requestAnimationFrame(animateScroll); ticking = true; } }
window.addEventListener('scroll', scheduleScroll, { passive: true });
window.addEventListener('resize', scheduleScroll);
reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) { if (heroPortrait) heroPortrait.style.transform = ''; parallaxImages.forEach(img => img.style.transform = ''); if (seal) seal.style.transform = ''; } scheduleScroll(); });
const revealObserver = new IntersectionObserver(entries => { entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('visible'); revealObserver.unobserve(entry.target); } }); }, { threshold: .12 });
$$('.reveal').forEach(el => revealObserver.observe(el));
document.documentElement.classList.add('motion-ready');
requestAnimationFrame(() => document.body.classList.add('loaded'));
animateScroll();

// Menu mobile
const menuButton = $('.menu-toggle');
const mobileNav = $('.mobile-nav');
const main = $('main'), footer = $('footer');
function setInert(open) { if (main) main.inert = open; if (footer) footer.inert = open; }
function closeMenu(returnFocus = false) { if (!menuButton) return; menuButton.setAttribute('aria-expanded', 'false'); menuButton.setAttribute('aria-label', 'Ouvrir le menu'); mobileNav.inert = true; setInert(false); document.body.classList.remove('menu-open'); if (returnFocus) menuButton.focus(); }
if (menuButton && mobileNav) {
  menuButton.addEventListener('click', () => { const open = menuButton.getAttribute('aria-expanded') !== 'true'; menuButton.setAttribute('aria-expanded', String(open)); menuButton.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu'); mobileNav.inert = !open; setInert(open); document.body.classList.toggle('menu-open', open); if (open) mobileNav.querySelector('a').focus(); });
  mobileNav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => closeMenu()));
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) closeMenu(true); if (e.key === 'Tab' && document.body.classList.contains('menu-open')) { const focusables = [menuButton, ...mobileNav.querySelectorAll('a')]; if (e.shiftKey && document.activeElement === menuButton) { e.preventDefault(); focusables.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === focusables.at(-1)) { e.preventDefault(); menuButton.focus(); } } });
  window.matchMedia('(min-width: 801px)').addEventListener('change', e => { if (e.matches) closeMenu(); });
}

// Accordéon des univers (accueil) avec galerie
const treatments = $$('.treatment');
const photos = $$('[data-treatment-image]');
const labels = ['LE VISAGE', 'LA PEAU', 'LE CORPS'];
treatments.forEach((treatment, index) => treatment.querySelector('button').addEventListener('click', () => {
  const wasActive = treatment.classList.contains('active');
  treatments.forEach(item => { const active = item === treatment && !wasActive; item.classList.toggle('active', active); item.querySelector('button').setAttribute('aria-expanded', String(active)); item.querySelector('.treatment-detail').inert = !active; });
  if (!wasActive && photos.length) { photos.forEach((photo, i) => { photo.classList.toggle('active', i === index); photo.setAttribute('aria-hidden', String(i !== index)); }); $('#gallery-caption').textContent = labels[index]; $('#gallery-count').textContent = `0${index + 1} / 03`; }
}));

// Questions fréquentes
$$('.faq-item').forEach(item => item.querySelector('button').addEventListener('click', () => {
  const open = !item.classList.contains('active');
  item.classList.toggle('active', open);
  item.querySelector('button').setAttribute('aria-expanded', String(open));
  item.querySelector('.treatment-detail').inert = !open;
}));

// Choix de la formule : le prix et la durée suivent la liste déroulante
$$('[data-price-picker]').forEach(picker => {
  const select = picker.querySelector('[data-price-select]');
  const scope = picker.closest('.soin-booking, .soin-card') || picker;
  const update = () => {
    if (!select) return;
    const opt = select.selectedOptions[0];
    const price = picker.querySelector('span[data-price]');
    price.textContent = `${opt.dataset.price}.–`;
    price.parentElement.animate?.([{ opacity: .3, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'ease-out' });
    picker.querySelector('span[data-duration]').textContent = opt.dataset.duration;
    scope.querySelectorAll('[data-book]').forEach(a => { const u = new URL(a.href, location.href); u.searchParams.set('f', select.value); a.href = u.href; });
  };
  select?.addEventListener('change', update);
  if (select && select.value !== '0') update(); // retour arrière du navigateur
});

// Informations légales
const legalDialog = $('#legal-dialog');
if (legalDialog) {
  $('#legal-open')?.addEventListener('click', () => legalDialog.showModal());
  legalDialog.querySelector('.dialog-close').addEventListener('click', () => legalDialog.close());
  legalDialog.addEventListener('click', e => { const r = legalDialog.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) legalDialog.close(); });
}
const year = $('#year');
if (year) year.textContent = new Date().getFullYear();
