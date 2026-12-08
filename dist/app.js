const STAR_NS = 'http://www.w3.org/2000/svg';
function starIcon() { const svg = document.createElementNS(STAR_NS, 'svg'); svg.setAttribute('class', 'star'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false'); const p = document.createElementNS(STAR_NS, 'path'); p.setAttribute('d', 'M12 1.5v21M1.5 12h21M4.6 4.6l14.8 14.8M19.4 4.6 4.6 19.4'); svg.append(p); return svg; }
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const header = $('.header');
const progress = $('.reading-progress');
const hero = $('.hero');
const heroPortrait = $('.hero-portrait');
const seal = $('.hero-seal>svg');
const parallaxImages = $$('[data-parallax]');

// Phrases qui s’éclairent mot à mot (ordinateur uniquement).
// Sur téléphone / tablette (iPhone notamment), la citation s’affiche entière avec un simple fondu.
const touchDevice = window.matchMedia('(max-width: 800px), (pointer: coarse)').matches;
if (touchDevice) $$('[data-word-reveal]').forEach(b => b.classList.add('reveal', 'manifesto-static'));
const wordBlocks = (touchDevice ? [] : $$('[data-word-reveal]')).map(block => {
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
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) closeMenu(true); if (e.key === 'Tab' && document.body.classList.contains('menu-open')) { const focusables = [menuButton, ...mobileNav.querySelectorAll('a, button')]; if (e.shiftKey && document.activeElement === menuButton) { e.preventDefault(); focusables.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === focusables.at(-1)) { e.preventDefault(); menuButton.focus(); } } });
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

// Offre exceptionnelle : pop-up affiché une fois par visite, puis accessible par un bouton
(() => {
  if (!document.querySelector('.footer')) return;
  const script = document.currentScript || document.querySelector('script[src$="app.js"]');
  const base = new URL('.', script.src).href;
  const KEY = 'diana-offre-vue';
  const onBooking = /reserver\.html$/.test(location.pathname);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };

  const dialog = el('dialog', 'offer-dialog');
  dialog.setAttribute('aria-labelledby', 'offer-title');
  const close = el('button', 'dialog-close', '×');
  close.type = 'button'; close.setAttribute('aria-label', 'Fermer l’offre');
  const visual = el('div', 'offer-visual');
  const img = el('img'); img.src = base + 'assets/beauty.jpg'; img.alt = ''; img.width = 1800; img.height = 2697;
  visual.append(img);
  const seal = el('span', 'offer-seal'); seal.append(starIcon()); seal.setAttribute('aria-hidden', 'true');
  const body = el('div', 'offer-body');
  const title = el('h2'); title.id = 'offer-title'; title.append('Offre ', el('em', '', 'exceptionnelle.'));
  const deal = el('p', 'offer-deal');
  deal.append('À l’achat de ', el('strong', '', '6 soins à CHF 150.–'), el('span', 'offer-total', 'soit CHF 900.–'));
  const gift = el('div', 'offer-gift');
  const price = el('p', 'offer-price'); price.append(el('small', '', 'CHF'), ' 150.–');
  gift.append(el('p', 'eyebrow', 'NOUS VOUS OFFRONS'), price, el('p', 'offer-gift-text', 'en produits personnalisés PAYOT'));
  const perks = el('ul', 'offer-perks');
  ['Diagnostic offert', 'Routine sur mesure', 'Visage & corps'].forEach(t => { const li = el('li'); const sp = el('span'); sp.append(starIcon()); li.append(sp, t); perks.append(li); });
  const cta = el('a', 'book-button'); cta.href = base + 'reserver.html'; cta.append('Profiter de l’offre ', el('span', '', '↗'));
  cta.lastChild.setAttribute('aria-hidden', 'true');
  const tel = el('a', 'text-link'); tel.href = 'tel:+41213239443'; tel.append('Ou par téléphone · 021 323 94 43 ', el('span', '', '↗'));
  body.append(el('p', 'eyebrow', 'INSTITUT DIANA · AMBASSADRICE PAYOT PARIS'), title, deal, gift, perks, cta, tel, el('p', 'offer-note', 'Sur rendez-vous uniquement.'));
  dialog.append(close, visual, body, seal);

  const pill = el('button', 'offer-pill');
  pill.type = 'button';
  // Icône cadeau dessinée, taille fixée en attributs (rendu identique sur Safari / iPhone)
  const giftIcon = document.createElementNS(STAR_NS, 'svg');
  [['class', 'gift-icon'], ['viewBox', '0 0 24 24'], ['width', '20'], ['height', '20'], ['aria-hidden', 'true'], ['focusable', 'false'], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '1.6'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round']].forEach(([k, v]) => giftIcon.setAttribute(k, v));
  ['M3.5 8.5h17v4h-17z', 'M5 12.5v8h14v-8', 'M12 8.5v12', 'M12 8.5C10.5 5 7 4.2 6.6 6.2 6.3 7.8 9 8.5 12 8.5', 'M12 8.5c1.5-3.5 5-4.3 5.4-2.3.3 1.6-2.4 2.3-5.4 2.3'].forEach(d => { const p = document.createElementNS(STAR_NS, 'path'); p.setAttribute('d', d); giftIcon.append(p); });
  const label = el('span', 'offer-pill-text');
  label.append('Offre exceptionnelle', el('small', '', 'CHF 150.– de produits offerts'));
  pill.append(giftIcon, label);
  pill.firstChild.setAttribute('aria-hidden', 'true');
  document.body.append(dialog, pill);

  const open = () => { if (!dialog.open) { dialog.showModal(); pill.classList.remove('is-visible'); } };
  const shut = () => dialog.close();
  dialog.addEventListener('close', () => { try { sessionStorage.setItem(KEY, '1'); } catch {} pill.classList.add('is-visible'); });
  close.addEventListener('click', shut);
  cta.addEventListener('click', () => { try { sessionStorage.setItem(KEY, '1'); } catch {} });
  dialog.addEventListener('click', e => { const r = dialog.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) shut(); });
  pill.addEventListener('click', open);
  document.querySelectorAll('[data-open-offer]').forEach(b => b.addEventListener('click', open));

  // Barre fixe en bas de l’écran sur mobile : offre · réserver · appeler
  if (!onBooking) {
    const bar = el('nav', 'mobile-cta');
    bar.setAttribute('aria-label', 'Réserver');
    const offerBtn = el('button', 'mobile-cta-offer');
    offerBtn.type = 'button'; offerBtn.setAttribute('aria-label', 'Voir l’offre exceptionnelle');
    offerBtn.append(giftIcon.cloneNode(true), el('span', '', 'Offre'));
    offerBtn.addEventListener('click', open);
    const book = el('a', 'mobile-cta-book'); book.href = base + 'reserver.html';
    book.append('Réserver un soin ', el('span', '', '↗'));
    const call = el('a', 'mobile-cta-call'); call.href = 'tel:+41213239443'; call.setAttribute('aria-label', 'Appeler l’institut au 021 323 94 43');
    const phone = document.createElementNS(STAR_NS, 'svg');
    [['viewBox', '0 0 24 24'], ['width', '20'], ['height', '20'], ['aria-hidden', 'true'], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '1.6'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round']].forEach(([k, v]) => phone.setAttribute(k, v));
    const pp = document.createElementNS(STAR_NS, 'path');
    pp.setAttribute('d', 'M21 16.4v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 1.1 3.7 2 2 0 0 1 3.1 1.5h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L7.1 9.4a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z');
    phone.append(pp); call.append(phone);
    bar.append(offerBtn, book, call);
    document.body.append(bar);
    document.body.classList.add('has-mobile-cta');
    // Sur l’accueil, la barre apparaît dès qu’on quitte le haut de page ; ailleurs, tout de suite
    const isHome = !!document.querySelector('.hero');
    const showBar = () => document.body.classList.toggle('cta-visible', !isHome || window.scrollY > 250);
    window.addEventListener('scroll', showBar, { passive: true });
    showBar();
  }

  let seen = false;
  try { seen = sessionStorage.getItem(KEY) === '1'; } catch {}
  if (seen || onBooking) pill.classList.add('is-visible');
  else setTimeout(() => { if (!document.querySelector('dialog[open]') && !document.body.classList.contains('menu-open')) open(); else pill.classList.add('is-visible'); }, 2500);
})();

// Sélecteur de design (comme un choix de langue) : 4 thèmes, mémorisés sur l’appareil
(() => {
  const header = document.querySelector('.header');
  if (!header) return;
  const THEMES = [
    { id: 'original', name: 'Bordeaux', desc: 'L’original · crème & bordeaux', a: '#f5f1e9', b: '#53212e' },
    { id: 'moderne', name: 'Moderne', desc: 'Noir & blanc', a: '#ffffff', b: '#0b0b0b' },
    { id: 'sauge', name: 'Sauge', desc: 'Vert sauge & lin', a: '#f2f0e8', b: '#3e5141' },
    { id: 'nuit', name: 'Nuit dorée', desc: 'Noir & or', a: '#15130f', b: '#c9a45c' },
  ];
  const root = document.documentElement;
  const current = () => root.getAttribute('data-theme') || 'original';
  const mk = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const swatch = t => { const s = mk('span', 'swatch'); s.style.setProperty('--a', t.a); s.style.setProperty('--b', t.b); s.setAttribute('aria-hidden', 'true'); return s; };
  const options = [];

  function apply(id) {
    if (id === 'original') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', id);
    try { localStorage.setItem('diana-theme', id); } catch {}
    const t = THEMES.find(x => x.id === id);
    btnSwatch.style.setProperty('--a', t.a); btnSwatch.style.setProperty('--b', t.b);
    options.forEach(o => o.setAttribute('aria-checked', String(o.dataset.theme === id)));
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--paper').trim());
  }

  // Bouton + menu dans l’en-tête
  const wrap = mk('div', 'theme-switch');
  const btn = mk('button', 'theme-btn');
  btn.type = 'button'; btn.setAttribute('aria-haspopup', 'true'); btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-label', 'Changer le design du site');
  const btnSwatch = swatch(THEMES.find(t => t.id === current()));
  btn.append(btnSwatch, mk('span', 'label', 'Design'), mk('span', 'chev', '▾'));
  btn.lastChild.setAttribute('aria-hidden', 'true');
  const menu = mk('div', 'theme-menu');
  menu.setAttribute('role', 'menu');
  menu.append(mk('p', '', 'CHOISIR LE DESIGN'));
  THEMES.forEach(t => {
    const o = mk('button', 'theme-option');
    o.type = 'button'; o.dataset.theme = t.id; o.setAttribute('role', 'menuitemradio');
    const txt = mk('span'); txt.append(t.name, mk('small', '', t.desc));
    const check = mk('span', 'check', '✓'); check.setAttribute('aria-hidden', 'true');
    o.append(swatch(t), txt, check);
    o.addEventListener('click', () => { apply(t.id); toggle(false); btn.focus(); });
    menu.append(o); options.push(o);
  });
  wrap.append(btn, menu);
  header.insertBefore(wrap, header.querySelector('.header-cta'));

  function toggle(open) { wrap.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); if (open) (menu.querySelector('[aria-checked=true]') || options[0]).focus(); }
  btn.addEventListener('click', () => toggle(!wrap.classList.contains('open')));
  document.addEventListener('click', e => { if (!wrap.contains(e.target)) toggle(false); });
  menu.addEventListener('keydown', e => {
    const i = options.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); options[(i + 1) % options.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); options[(i - 1 + options.length) % options.length].focus(); }
    if (e.key === 'Escape') { toggle(false); btn.focus(); }
  });

  // Version du menu mobile
  const mobileNav = document.querySelector('.mobile-nav');
  if (mobileNav) {
    const box = mk('div', 'mobile-themes');
    box.append(mk('p', '', 'DESIGN DU SITE'));
    const row = mk('div');
    row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-label', 'Design du site');
    THEMES.forEach(t => {
      const o = mk('button');
      o.type = 'button'; o.dataset.theme = t.id; o.setAttribute('role', 'radio');
      o.append(swatch(t), t.name);
      o.addEventListener('click', () => apply(t.id));
      row.append(o); options.push(o);
    });
    box.append(row); mobileNav.append(box);
  }
  apply(current());
})();
