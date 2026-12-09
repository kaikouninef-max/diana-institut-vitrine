// Génère toutes les pages du site (accueil compris) et les illustrations des soins
// à partir de data/soins.mjs.
// Usage : node build.mjs
import { writeFile, mkdir, readFile, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { categories, soins, notes } from './data/soins.mjs';

const DIST = new URL('./dist/', import.meta.url);
// Numéro de version des fichiers (empreinte du contenu) : force le rechargement après chaque mise à jour (Safari garde longtemps en cache)
const V = {};
for (const f of ['style.css', 'app.js', 'booking.js', 'admin/admin.js', 'admin/admin.css']) V[f] = createHash('sha1').update(await readFile(new URL(f, DIST))).digest('hex').slice(0, 8);
const asset = (base, f) => `${base}${f}?v=${V[f]}`;
const PHONE = '021 323 94 43';
const TEL = 'tel:+41213239443';
const MAP_EMBED = 'https://www.google.com/maps?q=Place+Saint-Fran%C3%A7ois+6,+1003+Lausanne,+Suisse&amp;z=17&amp;output=embed';
const MAPS = 'https://www.google.com/maps/search/?api=1&amp;query=Institut+de+beaut%C3%A9+Diana+Place+Saint-Fran%C3%A7ois+6+1003+Lausanne';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const chf = n => `${n}.–`;
// Un seul format de prix sur tout le site : même police, même graisse, chiffres alignés
const price = n => `<span class="price">CHF ${chf(n)}</span>`;
// Prix d’un soin : « CHF 95.– », ou « CHF 35.– à 55.– » s’il a plusieurs formules
const priceOf = s => { const p = s.options.map(o => o.price), lo = Math.min(...p), hi = Math.max(...p); return `<span class="price">CHF ${chf(lo)}${hi > lo ? ` à ${chf(hi)}` : ''}</span>`; };
const bookUrl = (s, base = '') => `${base}reserver.html?soin=${s.slug}`;

// ---------------------------------------------------------------- Gabarit commun
const NAV = [['index.html', 'Accueil'], ['soins-payot.html', 'Soins PAYOT'], ['epilation.html', 'Épilation'], ['contact.html', 'Contact']];

function layout({ base = '', title, fullTitle, description, active, body, bodyClass = '', scripts = [], robots = '', preload = '' }) {
  const links = NAV.map(([href, label]) => `<a href="${base}${href}"${active === href ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  return `<!DOCTYPE html>
<html lang="fr-CH">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#fbfcfa">
  <title>${esc(fullTitle || `${title} · Diana — Institut de beauté Lausanne`)}</title>
  <meta name="description" content="${esc(description)}">${robots ? `
  <meta name="robots" content="${robots}">` : ''}
  <meta property="og:title" content="${esc(fullTitle || `${title} · Diana — Institut de beauté`)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:type" content="website">
  <meta property="og:image" content="https://kaikouninef-max.github.io/diana-institut-vitrine/assets/portrait.jpg">
  <link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
  <link rel="preload" href="${base}assets/italiana.ttf" as="font" type="font/ttf" crossorigin>${preload}
  <link rel="stylesheet" href="${asset(base, 'style.css')}">
  <script src="${asset(base, 'app.js')}" defer></script>${scripts.map(sc => `
  <script src="${asset(base, sc)}" defer></script>`).join('')}
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
  <a class="skip" href="#contenu">Aller au contenu</a>
  <header class="header" id="header">
    <a class="brand" href="${base}index.html" aria-label="Diana, accueil"><span class="brand-name">diana<span class="brand-dot">.</span></span><small>Institut de beauté</small></a>
    <nav class="nav" aria-label="Navigation principale">${links}</nav>
    <a class="btn btn-sm header-cta" href="${base}reserver.html">Rendez-vous</a>
    <button class="menu-toggle" type="button" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="mobile-nav"><span></span><span></span></button>
  </header>
  <nav id="mobile-nav" class="mobile-nav" aria-label="Navigation mobile" inert>${links}<a class="btn" href="${base}reserver.html">Prendre rendez-vous</a><a class="mobile-phone" href="${TEL}">${PHONE}</a></nav>
  <main id="contenu">
${body}
  </main>
${footer(base)}
</body>
</html>
`;
}

function footer(base) {
  return `  <footer class="footer">
    <div class="footer-inner">
      <div class="footer-brand"><a class="brand" href="${base}index.html" aria-label="Diana, accueil"><span class="brand-name">diana<span class="brand-dot">.</span></span><small>Institut de beauté</small></a><p>Ambassadrice PAYOT Paris</p></div>
      <div><p class="footer-title">Adresse</p><address>Place Saint-François 6, 1<sup>er</sup> étage<br>1003 Lausanne</address><a class="footer-link" href="${MAPS}" target="_blank" rel="noopener noreferrer">Itinéraire</a></div>
      <div><p class="footer-title">Contact</p><a class="footer-link" href="${TEL}">${PHONE}</a><p>Sur rendez-vous uniquement</p></div>
      <nav class="footer-nav" aria-label="Pied de page">${NAV.map(([h, l]) => `<a href="${base}${h}">${l}</a>`).join('')}<a href="${base}reserver.html">Rendez-vous</a></nav>
    </div>
    <div class="footer-bottom"><span>© <span id="year">2026</span> Institut de beauté Diana · Lausanne</span><button type="button" id="legal-open">Informations &amp; confidentialité</button></div>
  </footer>
  <dialog id="legal-dialog"><button class="dialog-close" type="button" aria-label="Fermer les informations">×</button><p class="kicker">Institut de beauté Diana</p><h2>Informations</h2><p>Institut de beauté Diana, Place Saint-François 6 (1<sup>er</sup> étage), 1003 Lausanne, Suisse. Téléphone : <a href="${TEL}">${PHONE}</a>.</p><h3>Votre confidentialité</h3><p>Les données saisies lors d’une réservation (nom, téléphone, e-mail, message) servent uniquement à gérer votre rendez-vous et ne sont transmises à aucun tiers. Le site ne contient ni outil d’analyse d’audience, ni cookies publicitaires. Les polices et les images sont hébergées avec le site, à l’exception de la carte Google Maps de la page d’accueil. L’hébergeur peut traiter les données techniques nécessaires à la fourniture et à la sécurité du service. La carte de la page d’accueil et le lien d’itinéraire sont fournis par Google Maps : lorsqu’ils s’affichent ou que vous les ouvrez, la politique de confidentialité de Google s’applique.</p><h3>Visuels</h3><p>Les photographies sont des images d’ambiance et ne représentent pas les locaux, l’équipe ou les résultats de l’institut. Portrait : Oliver Johnson / Unsplash. Photographies de soin : Pexels. Illustrations des soins : créations originales.</p><h3>Prestations et tarifs</h3><p>Les prix sont indiqués en francs suisses. Ils peuvent évoluer : l’institut vous confirme la prestation et le tarif lors de la prise de rendez-vous.</p></dialog>`;
}

const pageHead = (kicker, title, text) => `    <section class="page-head" aria-labelledby="page-title">
      <p class="kicker reveal">${kicker}</p>
      <h1 id="page-title" class="reveal">${title}</h1>
      ${text ? `<p class="lead reveal">${text}</p>` : ''}
    </section>`;

// Bandeau final, le même partout : un seul appel à l’action
const rdvBand = base => `    <section class="rdv" aria-labelledby="rdv-title">
      <p class="kicker reveal">Rendez-vous</p>
      <h2 id="rdv-title" class="reveal">Un moment <em>pour vous.</em></h2>
      <p class="rdv-note reveal">Sur rendez-vous uniquement. Bilan de peau offert.</p>
      <div class="actions reveal"><a class="btn" href="${base}reserver.html">Prendre rendez-vous</a><a class="btn btn-ghost" href="${TEL}">${PHONE}</a></div>
    </section>`;

// ---------------------------------------------------------------- Accueil
// Volontairement court : l’institut, sa fondatrice et le bouton Rendez-vous. Pas de soins ni d’offres ici.
function homePage() {
  const body = `    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-text">
        <p class="kicker">Institut de beauté · Lausanne · Depuis 1998</p>
        <h1 id="hero-title">L’art de prendre soin <em>de vous.</em></h1>
        <p class="lead">Place Saint-François, au cœur de Lausanne.</p>
        <div class="actions"><a class="btn" href="reserver.html">Prendre rendez-vous</a></div>
      </div>
      <div class="hero-media"><img src="assets/portrait.jpg" alt="Portrait à la lumière douce, peau naturelle et lumineuse" width="1600" height="2000" fetchpriority="high"></div>
    </section>

    <section class="split section" id="institut" aria-labelledby="institut-title">
      <div class="split-media arch photo reveal"><img src="assets/ritual.jpg" alt="Un instant de détente pendant un soin du visage" width="1600" height="1067" loading="lazy"></div>
      <div class="split-text">
        <p class="kicker reveal">Depuis 1998</p>
        <h2 id="institut-title" class="reveal">Bienvenue à <em>l’Institut Diana.</em></h2>
        <p class="reveal">Une adresse confidentielle à Lausanne, où la beauté se vit dans le calme, l’écoute et l’excellence.</p>
        <p class="reveal">Fondé par Daniela Diana, l’Institut est depuis 1998 le reflet d’une conviction : chaque femme est unique, chaque peau est unique, chaque soin doit l’être aussi.</p>
        <ul class="facts reveal"><li>Place Saint-François 6</li><li>Ambassadrice PAYOT Paris</li><li>Sur rendez-vous</li></ul>
      </div>
    </section>

    <section class="split split-reverse section section-soft" id="fondatrice" aria-labelledby="fondatrice-title">
      <div class="split-media arch photo reveal"><img src="assets/beauty.jpg" alt="Quelques gouttes de sérum dans le creux de la main" width="1800" height="2697" loading="lazy"></div>
      <div class="split-text">
        <p class="kicker reveal">La fondatrice</p>
        <h2 id="fondatrice-title" class="reveal">Daniela <em>Diana</em></h2>
        <p class="reveal">Ici, le soin est personnalisé.<br>Il commence toujours par un bilan de peau offert, un temps d’échange, un regard attentif.</p>
        <p class="reveal">Et il est toujours validé par Diana.<br>C’est elle qui vous accueille, qui vous écoute, qui choisit le protocole juste pour vous.</p>
      </div>
    </section>

    <section class="devise section" aria-labelledby="devise-title">
      <p class="kicker reveal" id="devise-title">Notre devise</p>
      <blockquote class="devise-quote reveal">« Ne fais pas aux autres ce que tu n’aimerais pas qu’on te fasse. »</blockquote>
      <p class="reveal">Elle guide chaque geste, chaque soin, chaque accueil.<br>Prendre soin de vous, comme nous aimerions être prises en charge. Avec respect, douceur et honnêteté.</p>
    </section>

${rdvBand('')}

    <section class="find" id="nous-trouver" aria-labelledby="find-title">
      <div class="find-text">
        <p class="kicker reveal">Nous trouver</p>
        <h2 id="find-title" class="reveal">Comment nous <em>trouver</em></h2>
        <address class="reveal">Institut de beauté Diana<br>Place Saint-François 6<br>1<sup>er</sup> étage<br>1003 Lausanne</address>
        <p class="reveal">En plein centre de Lausanne, à deux pas de l’église Saint-François.</p>
        <ul class="find-list reveal"><li><strong>Bus tl</strong> arrêt « St-François »</li><li><strong>Métro m2</strong> à quelques minutes à pied</li><li><strong>Sur rendez-vous</strong> <a class="inline-link" href="${TEL}">${PHONE}</a></li></ul>
        <a class="text-link reveal" href="${MAPS}" target="_blank" rel="noopener noreferrer">Ouvrir l’itinéraire</a>
      </div>
      <div class="find-map reveal"><iframe src="${MAP_EMBED}" title="Carte : Institut de beauté Diana, Place Saint-François 6, Lausanne" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div>
    </section>`;
  return layout({
    fullTitle: 'Diana — Institut de beauté à Lausanne · Ambassadrice PAYOT',
    description: 'Institut de beauté à Lausanne, place Saint-François 6. Ambassadrice PAYOT Paris. Sur rendez-vous : réservation en ligne ou au 021 323 94 43.',
    active: 'index.html', body, bodyClass: 'home',
    preload: '\n  <link rel="preload" href="assets/portrait.jpg" as="image">',
  });
}

// ---------------------------------------------------------------- Contact
function contactPage() {
  const faq = [
    ['Comment prendre rendez-vous ?', `En ligne, en choisissant votre soin puis le jour et l’heure, ou par téléphone au ${PHONE}. Les soins se font uniquement sur rendez-vous.`],
    ['Comment se passe un premier rendez-vous ?', 'Le soin commence par un bilan de peau offert, pour choisir le protocole adapté. Prévoyez d’arriver 5 minutes avant l’heure.'],
    ['Que signaler avant un soin ?', 'Grossesse, allergie, traitement en cours ou peau irritée : indiquez-le dans le message de réservation ou par téléphone.'],
    ['Comment préparer une épilation ?', 'Laissez repousser les poils d’environ 5 mm, évitez l’exposition au soleil et les gommages juste avant et juste après la séance.'],
    ['Et si je dois annuler ?', `Prévenez l’institut au moins 48 h avant au ${PHONE}. Passé ce délai, le soin est dû.`],
  ];
  const body = `${pageHead('Place Saint-François · Lausanne', 'Nous <em>trouver</em>', '')}
    <section class="contact-grid" aria-label="Coordonnées">
      <div class="contact-item reveal"><h2>Adresse</h2><address>Place Saint-François 6<br>1<sup>er</sup> étage<br>1003 Lausanne</address><a class="text-link" href="${MAPS}" target="_blank" rel="noopener noreferrer">Voir l’itinéraire</a></div>
      <div class="contact-item reveal"><h2>Téléphone</h2><a class="contact-phone" href="${TEL}">${PHONE}</a><a class="text-link" href="reserver.html">Ou réserver en ligne</a></div>
      <div class="contact-item reveal"><h2>Horaires</h2><p>Sur rendez-vous uniquement.<br>Les créneaux libres s’affichent au moment de réserver.</p></div>
      <div class="contact-item reveal"><h2>Accès</h2><p>Bus tl, arrêt « St-François ».<br>Métro m2 à quelques minutes à pied.</p></div>
    </section>
    <section class="faq" aria-labelledby="faq-title">
      <h2 id="faq-title" class="reveal">Questions <em>fréquentes</em></h2>
      <div class="faq-list">${faq.map(([q, a]) => `<details class="reveal"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
    </section>
${rdvBand('')}`;
  return layout({ title: 'Contact', description: 'Contactez l’Institut de beauté Diana, Place Saint-François 6, 1003 Lausanne. Téléphone 021 323 94 43.', active: 'contact.html', body });
}

// ---------------------------------------------------------------- Réserver
function reserverPage() {
  const data = JSON.stringify({ categories: categories.map(c => ({ id: c.id, name: c.name, page: c.page })), soins: soins.map(s => ({ slug: s.slug, cat: s.cat, name: s.name, showDuration: s.showDuration !== false, options: s.options })) }).replace(/</g, '\\u003c');
  const optgroups = categories.map(c => `<optgroup label="${esc(c.name)}">${soins.filter(s => s.cat === c.id).map(s => `<option value="${s.slug}">${esc(s.name)}</option>`).join('')}</optgroup>`).join('');
  const body = `${pageHead('Réservation en ligne', 'Prendre <em>rendez-vous</em>', `Choisissez le jour, puis l’heure.<br>Une question ? <a class="inline-link" href="${TEL}">${PHONE}</a>`)}
    <p class="chosen" id="chosen" hidden><span class="chosen-label">Votre soin</span><strong id="chosen-name"></strong><span class="price" id="chosen-price"></span><a class="inline-link" id="chosen-back" href="soins-payot.html">Changer de soin</a></p>
    <section class="booking" aria-label="Réservation">
      <p class="booking-offline" id="booking-offline" role="alert" hidden>La réservation en ligne est momentanément indisponible. Appelez l’institut au <a href="${TEL}">${PHONE}</a> : l’équipe vous propose un créneau.</p>
      <form class="booking-grid" id="booking-form" novalidate>
        <div class="booking-steps">
          <fieldset class="booking-step"><legend><span class="step-num">1</span>Votre soin</legend>
            <div class="field-row">
              <div class="field"><label for="b-soin">Soin</label><div class="select-wrap"><select id="b-soin" name="soin">${optgroups}</select></div></div>
              <div class="field"><label for="b-f">Formule</label><div class="select-wrap"><select id="b-f" name="f"></select></div></div>
            </div>
          </fieldset>
          <fieldset class="booking-step"><legend><span class="step-num">2</span>Le jour</legend>
            <div class="calendar" id="calendar">
              <div class="calendar-head"><button type="button" class="cal-nav" id="cal-prev" aria-label="Mois précédent">←</button><p class="calendar-title" id="cal-title" aria-live="polite"></p><button type="button" class="cal-nav" id="cal-next" aria-label="Mois suivant">→</button></div>
              <div class="calendar-days" aria-hidden="true"><span>lun</span><span>mar</span><span>mer</span><span>jeu</span><span>ven</span><span>sam</span><span>dim</span></div>
              <div class="calendar-grid" id="cal-grid" role="group" aria-label="Jours du mois"></div>
              <p class="calendar-legend"><span class="dot dot-free"></span>Disponible <span class="dot dot-off"></span>Complet ou fermé</p>
            </div>
          </fieldset>
          <fieldset class="booking-step"><legend><span class="step-num">3</span>L’heure</legend>
            <p class="slots-hint" id="slots-hint" aria-live="polite">Choisissez d’abord un jour dans le calendrier.</p>
            <div class="slots" id="slots" role="group" aria-label="Horaires disponibles"></div>
          </fieldset>
          <fieldset class="booking-step"><legend><span class="step-num">4</span>Vos coordonnées</legend>
            <div class="field-row">
              <div class="field"><label for="b-name">Prénom et nom *</label><input id="b-name" name="name" autocomplete="name" maxlength="80" required></div>
              <div class="field"><label for="b-phone">Téléphone *</label><input id="b-phone" name="phone" type="tel" autocomplete="tel" maxlength="25" required></div>
            </div>
            <div class="field"><label for="b-email">E-mail <span class="optional">(facultatif)</span></label><input id="b-email" name="email" type="email" autocomplete="email" maxlength="254"></div>
            <div class="field"><label for="b-note">Un mot pour l’institut <span class="optional">(facultatif)</span></label><textarea id="b-note" name="note" rows="3" maxlength="500" placeholder="Grossesse, allergie, peau sensible, première visite…"></textarea></div>
            <div class="hp" aria-hidden="true"><label for="b-website">Ne pas remplir</label><input id="b-website" name="website" tabindex="-1" autocomplete="off"></div>
            <label class="check"><input type="checkbox" name="accept" id="b-accept" required><span>J’ai noté que toute annulation doit se faire au moins 48 h avant le rendez-vous, sinon le soin est dû.</span></label>
          </fieldset>
        </div>
        <aside class="booking-summary" aria-labelledby="summary-title">
          <p class="kicker" id="summary-title">Votre rendez-vous</p>
          <dl class="summary-list">
            <div><dt>Soin</dt><dd id="s-soin">—</dd></div>
            <div><dt>Formule</dt><dd id="s-f">—</dd></div>
            <div><dt>Date</dt><dd id="s-day">—</dd></div>
            <div><dt>Heure</dt><dd id="s-time">—</dd></div>
          </dl>
          <p class="summary-price"><span class="price price-lg">CHF <span id="s-price">—</span></span></p>
          <p class="form-error" id="booking-error" role="alert"></p>
          <button class="btn btn-block book-button" type="submit" id="booking-submit">Confirmer le rendez-vous</button>
          <ul class="summary-notes">${[notes[0], notes[1], notes[2]].map(n => `<li>${esc(n)}</li>`).join('')}</ul>
          <p class="summary-address">Place Saint-François 6, 1<sup>er</sup> étage, 1003 Lausanne</p>
        </aside>
      </form>
      <div class="booking-success" id="booking-success" tabindex="-1" hidden>
        <p class="kicker">Rendez-vous enregistré</p>
        <h2>Merci, à très <em>bientôt.</em></h2>
        <p class="lead" id="success-text"></p>
        <p>Référence : <strong id="success-ref"></strong>. Gardez-la pour toute modification.<br>Un empêchement ? Appelez le <a class="inline-link" href="${TEL}">${PHONE}</a> au moins 48 h avant.</p>
        <div class="actions"><a class="btn" href="index.html">Retour à l’accueil</a><a class="btn btn-ghost" href="${MAPS}" target="_blank" rel="noopener noreferrer">Voir l’itinéraire</a></div>
      </div>
    </section>
    <script type="application/json" id="services-json">${data}</script>`;
  return layout({ title: 'Prendre rendez-vous', description: 'Prenez rendez-vous en ligne à l’Institut de beauté Diana, place Saint-François à Lausanne.', active: 'reserver.html', body, scripts: ['booking.js'], bodyClass: 'page-booking' });
}

// ---------------------------------------------------------------- Soins PAYOT
// Chaque soin est un lien vers sa page de réservation (calendrier)
function soinsPayotPage() {
  const list = soins.filter(s => s.cat === 'visage');
  const body = `${pageHead('Ambassadrice PAYOT Paris', 'Soins <em>PAYOT</em>', 'Choisissez votre soin pour voir les disponibilités et réserver.<br>Prix en CHF, sur rendez-vous uniquement.')}
    <section class="payot" aria-label="Soins PAYOT">
${list.map(s => `      <a class="payot-item reveal" href="${bookUrl(s)}">
        <div class="payot-head"><h2>${esc(s.name)}</h2><span class="payot-meta">${s.options.length === 1 ? `<span class="payot-duration">${s.options[0].minutes} min</span>` : '<span class="payot-duration">15 min</span>'}${priceOf(s)}</span></div>
        <span class="payot-text">${esc(s.text)}</span>
        <span class="payot-book">Réserver</span>
      </a>`).join('\n')}
    </section>
${rdvBand('')}`;
  return layout({ title: 'Soins PAYOT', description: 'Les soins du visage PAYOT de l’Institut de beauté Diana à Lausanne : durées, prix, description et réservation en ligne.', active: 'soins-payot.html', body });
}

// ---------------------------------------------------------------- Épilation
function epilationPage() {
  const list = soins.filter(s => s.cat === 'epilation');
  const body = `${pageHead('À la cire uniquement', '<em>Épilation</em>', 'Choisissez une zone pour voir les disponibilités et réserver.<br>Prix en CHF, sur rendez-vous uniquement.')}
    <section class="payot" aria-label="Épilation">
      <ul class="epil-list reveal">${list.map(s => `<li><a href="${bookUrl(s)}"><span class="epil-name">${esc(s.name)}</span>${priceOf(s)}<span class="epil-book" aria-hidden="true">Réserver</span></a></li>`).join('')}</ul>
    </section>
${rdvBand('')}`;
  return layout({ title: 'Épilation à la cire', description: 'Épilation à la cire à l’Institut de beauté Diana, Lausanne : sourcils, lèvre, menton, aisselles, bikini, jambes, bras et ventre. Prix et réservation en ligne.', active: 'epilation.html', body });
}


// Page retirée : renvoie vers l’accueil
const redirectTo = (target, title) => `<!DOCTYPE html>
<html lang="fr-CH">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex">
  <meta http-equiv="refresh" content="0; url=${target}">
  <title>${title} · Diana — Institut de beauté Lausanne</title>
</head>
<body><p><a href="${target}">Continuer vers le site de l’Institut Diana</a></p></body>
</html>
`;

// Ancienne page « Notre histoire » : son contenu est désormais sur l’accueil
const histoireRedirect = () => `<!DOCTYPE html>
<html lang="fr-CH">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex">
  <meta http-equiv="refresh" content="0; url=index.html#institut">
  <link rel="canonical" href="index.html">
  <title>Notre histoire · Diana — Institut de beauté Lausanne</title>
</head>
<body><p><a href="index.html#institut">L’institut et sa fondatrice sont présentés sur la page d’accueil.</a></p></body>
</html>
`;

function adminShell(title, body, extra = '') {
  return `<!DOCTYPE html>
<html lang="fr-CH">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>${title} · Espace institut Diana</title>
  <link rel="icon" href="../favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="../style.css?v=${V['style.css']}">
  <link rel="stylesheet" href="admin.css?v=${V['admin/admin.css']}">
  <script src="admin.js?v=${V['admin/admin.js']}" defer></script>
</head>
<body class="admin-body">
${body}
${extra}
</body>
</html>
`;
}

const adminLogin = () => adminShell('Connexion', `  <main class="login-wrap" id="contenu">
    <div class="login-card">
      <a class="brand" href="../index.html" aria-label="Diana, retour au site"><span class="brand-name">diana<span class="brand-dot">.</span></span><small>INSTITUT DE BEAUTÉ</small></a>
      <p class="eyebrow">ESPACE INSTITUT</p>
      <h1>Connexion</h1>
      <form id="login-form" novalidate>
        <div class="field"><label for="l-user">Identifiant</label><input id="l-user" name="username" autocomplete="username" required></div>
        <div class="field"><label for="l-pass">Mot de passe</label><input id="l-pass" name="password" type="password" autocomplete="current-password" required></div>
        <p class="form-error" id="login-error" role="alert"></p>
        <button class="book-button" type="submit">Se connecter <span aria-hidden="true">↗</span></button>
      </form>
      <a class="text-link" href="../index.html">Retour au site <span aria-hidden="true">↗</span></a>
    </div>
  </main>`);

const adminDashboard = () => adminShell('Agenda', `  <header class="admin-header">
    <a class="brand" href="../index.html" aria-label="Voir le site"><span class="brand-name">diana<span class="brand-dot">.</span></span><small>ESPACE INSTITUT</small></a>
    <div class="admin-user"><button class="ghost-button" id="open-sync" type="button">Synchroniser avec l’iPhone</button><span id="admin-user"></span><button class="ghost-button" id="logout" type="button">Se déconnecter</button></div>
  </header>
  <main class="admin-main" id="contenu">
    <div class="admin-toolbar">
      <div class="admin-nav"><button type="button" class="cal-nav" id="prev" aria-label="Période précédente">←</button><button type="button" class="ghost-button" id="today">Aujourd’hui</button><button type="button" class="cal-nav" id="next" aria-label="Période suivante">→</button><h1 id="range-title"></h1></div>
      <div class="admin-views" role="group" aria-label="Affichage"><button type="button" data-view="day">Jour</button><button type="button" data-view="week">Semaine</button><button type="button" data-view="month">Mois</button><button type="button" data-view="list">Liste</button></div>
      <div class="admin-actions"><button type="button" class="ghost-button" id="new-block">Congé / bloquer</button><button type="button" class="book-button" id="new-booking">+ Rendez-vous</button></div>
    </div>
    <div class="admin-stats" id="stats" aria-live="polite"></div>
    <div class="admin-unseen" id="unseen" hidden></div>
    <div id="view" class="admin-view"></div>
  </main>
  <dialog id="detail-dialog" class="admin-dialog"><button class="dialog-close" type="button" aria-label="Fermer">×</button><div id="detail-body"></div></dialog>
  <dialog id="form-dialog" class="admin-dialog"><button class="dialog-close" type="button" aria-label="Fermer">×</button>
    <form id="admin-form" novalidate>
      <p class="eyebrow" id="form-kind-label">NOUVEAU RENDEZ-VOUS</p>
      <h2 id="form-title">Rendez-vous</h2>
      <input type="hidden" name="kind" value="booking">
      <div class="booking-only">
        <div class="field"><label for="a-soin">Soin</label><div class="select-wrap"><select id="a-soin" name="soin"></select></div></div>
        <div class="field"><label for="a-f">Formule</label><div class="select-wrap"><select id="a-f" name="f"></select></div></div>
      </div>
      <div class="block-only block-mode" role="radiogroup" aria-label="Type d’indisponibilité">
        <label><input type="radio" name="span" value="days" checked><span>Journée(s) entière(s)<small>congé, vacances, fermeture</small></span></label>
        <label><input type="radio" name="span" value="hours"><span>Quelques heures<small>rendez-vous perso, formation</small></span></label>
      </div>
      <div class="field-row">
        <div class="field"><label for="a-day" id="a-day-label">Date</label><input id="a-day" name="day" type="date" required></div>
        <div class="field days-only"><label for="a-day-to">Jusqu’au (inclus)</label><input id="a-day-to" name="dayTo" type="date"></div>
        <div class="field hours-only"><label for="a-time">Heure</label><input id="a-time" name="time" type="time" step="300" required></div>
        <div class="field block-only hours-only"><label for="a-minutes">Durée (min)</label><input id="a-minutes" name="minutes" type="number" min="5" max="720" step="5" value="60"></div>
      </div>
      <div class="booking-only">
        <div class="field-row"><div class="field"><label for="a-name">Client·e</label><input id="a-name" name="name" maxlength="80"></div><div class="field"><label for="a-phone">Téléphone</label><input id="a-phone" name="phone" type="tel" maxlength="25"></div></div>
        <div class="field"><label for="a-email">E-mail</label><input id="a-email" name="email" type="email" maxlength="254"></div>
      </div>
      <div class="field"><label for="a-note" id="a-note-label">Note</label><textarea id="a-note" name="note" rows="2" maxlength="500"></textarea></div>
      <label class="check"><input type="checkbox" name="force"><span>Forcer même si le créneau chevauche un autre rendez-vous</span></label>
      <p class="form-error" id="form-error" role="alert"></p>
      <button class="book-button" type="submit">Enregistrer</button>
    </form>
  </dialog>
  <dialog id="sync-dialog" class="admin-dialog"><button class="dialog-close" type="button" aria-label="Fermer">×</button>
    <p class="eyebrow">CALENDRIER DE L’IPHONE</p>
    <h2>Voir vos rendez-vous sur l’iPhone</h2>
    <p class="sync-intro">Abonnez votre iPhone (ou votre Mac) à l’agenda du site : chaque réservation et chaque congé y apparaît et se met à jour automatiquement.</p>
    <a class="book-button sync-add" id="sync-add" href="#">Ajouter au Calendrier de l’iPhone</a>
    <ol class="sync-steps">
      <li>Ouvrez cette page <strong>sur votre iPhone</strong> (Safari) et touchez le bouton ci-dessus.</li>
      <li>Touchez <strong>« S’abonner »</strong>, puis <strong>« Ajouter »</strong>.</li>
      <li>C’est tout : un calendrier « Institut Diana — Rendez-vous » apparaît dans l’app Calendrier.</li>
    </ol>
    <p class="sync-manual">Autre méthode : Réglages → Calendrier → Comptes → Ajouter un compte → Autre → <em>Ajouter un calendrier avec abonnement</em>, et collez ce lien :</p>
    <div class="sync-link"><input id="sync-url" readonly aria-label="Lien d’abonnement"><button type="button" class="ghost-button" id="sync-copy">Copier</button></div>
    <p class="muted-note">Ce lien est personnel : il donne accès aux noms et téléphones de vos clientes. Ne le partagez pas. En cas de doute, <button type="button" class="link-button" id="sync-reset">créez un nouveau lien</button> (l’ancien cessera de fonctionner).</p>
  </dialog>`);

// ---------------------------------------------------------------- Écriture
await writeFile(new URL('index.html', DIST), homePage());
await writeFile(new URL('soins-payot.html', DIST), soinsPayotPage());
await writeFile(new URL('epilation.html', DIST), epilationPage());
await writeFile(new URL('contact.html', DIST), contactPage());
await writeFile(new URL('reserver.html', DIST), reserverPage());
// Anciennes adresses : renvoient vers les pages actuelles
await writeFile(new URL('soins.html', DIST), redirectTo('soins-payot.html', 'Les soins'));
await writeFile(new URL('tarifs.html', DIST), redirectTo('soins-payot.html', 'Tarifs'));
await writeFile(new URL('histoire.html', DIST), histoireRedirect());
// Fichiers des versions précédentes, retirés du site (une copie reste dans dist/version-precedente/)
for (const f of ['designs.html', 'theme.js', 'soins', 'assets/soins']) await rm(new URL(f, DIST), { force: true, recursive: true });
await mkdir(new URL('admin/', DIST), { recursive: true });
await writeFile(new URL('admin/login.html', DIST), adminLogin());
await writeFile(new URL('admin/index.html', DIST), adminDashboard());
console.log(`OK : ${soins.length} soins réservables, pages et espace institut générés.`);
