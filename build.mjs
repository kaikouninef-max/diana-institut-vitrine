// Génère toutes les pages du site (accueil compris) et les illustrations des soins
// à partir de data/soins.mjs.
// Usage : node build.mjs
import { writeFile, mkdir, readFile, rm, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { categories, soins, notes } from './data/soins.mjs';
import { soinsPayot } from './data/soins-payot.mjs';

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
const minPrice = s => Math.min(...s.options.map(o => o.price));
const fromPrice = s => `${new Set(s.options.map(o => o.price)).size > 1 ? '<span class="from">dès</span> ' : ''}${price(minPrice(s))}`;
const catOf = id => categories.find(c => c.id === id);
const dur = (s, o) => s.showDuration === false ? '' : `${o.minutes} min`;

// ---------------------------------------------------------------- Illustrations
// ---------------------------------------------------------------- Illustrations
const palettes = {
  // Vert opaline : un ton par catégorie
  visage: { bg: ['#f2f7f4', '#d6e8df'], arch: ['#b5d3c6', '#6f9e8c'], line: '#f8fcfa', ring: '#6f9e8c' },
  epilation: { bg: ['#f5f7f3', '#e0e9e3'], arch: ['#cadcd3', '#87a799'], line: '#f8fcfa', ring: '#87a799' },
  corps: { bg: ['#ebf3ef', '#c4dcd1'], arch: ['#6f9e8c', '#3c6152'], line: '#e8f3ed', ring: '#3c6152' },
  instants: { bg: ['#f0f6f3', '#d1e4db'], arch: ['#9dc3b3', '#58806f'], line: '#f4faf7', ring: '#58806f' },
};
const qb = (p0, p1, p2, t) => [(1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]];
const qd = (p0, p1, p2, t) => [2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]), 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1])];
const f = n => Math.round(n * 10) / 10;

const motifs = {
  sun: L => {
    let rays = '';
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r1 = 128, r2 = i % 2 ? 150 : 172; rays += `<line x1="${f(400 + Math.cos(a) * r1)}" y1="${f(600 + Math.sin(a) * r1)}" x2="${f(400 + Math.cos(a) * r2)}" y2="${f(600 + Math.sin(a) * r2)}"/>`; }
    return `<circle cx="400" cy="600" r="96" fill="${L}" fill-opacity=".22"/><circle cx="400" cy="600" r="96"/><circle cx="400" cy="600" r="58" stroke-opacity=".6"/>${rays}`;
  },
  bubbles: () => [[345, 575, 78], [480, 630, 48], [430, 470, 32], [320, 715, 30], [515, 515, 18], [405, 668, 15], [470, 745, 24], [280, 480, 12]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/><path d="M${f(x - r * .55)} ${f(y - r * .2)} A${f(r * .6)} ${f(r * .6)} 0 0 1 ${f(x - r * .1)} ${f(y - r * .58)}" stroke-opacity=".7"/>`).join(''),
  waves: L => {
    let s = `<path d="M400 360 C400 360 362 412 362 440 A38 38 0 0 0 438 440 C438 412 400 360 400 360Z" fill="${L}" fill-opacity=".3"/>`;
    for (let i = 0; i < 6; i++) { const y = 530 + i * 46; s += `<path d="M215 ${y} Q 261 ${y - 26} 307 ${y} T 400 ${y} T 493 ${y} T 585 ${y}" stroke-opacity="${1 - i * .12}"/>`; }
    return s;
  },
  moon: L => {
    const dots = [[250, 450, 4], [560, 470, 3], [585, 640, 5], [255, 720, 3], [520, 760, 4], [300, 560, 2.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${L}" stroke="none"/>`).join('');
    return `<path d="M440 462 A140 140 0 1 0 440 738 A112 112 0 1 1 440 462Z" fill="${L}" fill-opacity=".22"/><path d="M440 462 A140 140 0 1 0 440 738 A112 112 0 1 1 440 462Z"/>${dots}<path d="M560 400 v28 M546 414 h28" />`;
  },
  hourglass: L => `<line x1="290" y1="440" x2="510" y2="440"/><line x1="290" y1="760" x2="510" y2="760"/><line x1="300" y1="440" x2="300" y2="760" stroke-opacity=".5"/><line x1="500" y1="440" x2="500" y2="760" stroke-opacity=".5"/><path d="M325 460 H475 C475 555 412 578 412 600 C412 622 475 645 475 740 H325 C325 645 388 622 388 600 C388 578 325 555 325 460Z"/><path d="M345 740 Q400 668 455 740Z" fill="${L}" fill-opacity=".45" stroke="none"/><path d="M362 520 H438 Q412 560 400 575 Q388 560 362 520Z" fill="${L}" fill-opacity=".45" stroke="none"/><line x1="400" y1="600" x2="400" y2="690" stroke-dasharray="2 9"/>`,
  feather: () => {
    const p0 = [290, 790], p1 = [380, 610], p2 = [530, 400];
    let s = `<path d="M${p0} Q${p1} ${p2}"/>`;
    for (let i = 3; i < 34; i++) {
      const t = i / 34, [x, y] = qb(p0, p1, p2, t), [dx, dy] = qd(p0, p1, p2, t), l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, tx = dx / l, ty = dy / l;
      const len = Math.sin(Math.PI * Math.min(1, t * 1.08)) * 95 + 8;
      for (const side of [1, -1]) s += `<path d="M${f(x)} ${f(y)} q${f(side * nx * len * .5 + tx * 12)} ${f(side * ny * len * .5 + ty * 12)} ${f(side * nx * len + tx * 34)} ${f(side * ny * len + ty * 34)}" stroke-width="1.6" stroke-opacity=".85"/>`;
    }
    return s;
  },
  flower: L => {
    let s = '';
    for (let i = 0; i < 7; i++) s += `<ellipse cx="400" cy="512" rx="40" ry="92" transform="rotate(${f(i * 360 / 7)} 400 600)" fill="${L}" fill-opacity=".1"/>`;
    return s + `<circle cx="400" cy="600" r="24" fill="${L}" fill-opacity=".55"/>` + [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i / 8 * Math.PI * 2; return `<circle cx="${f(400 + Math.cos(a) * 40)}" cy="${f(600 + Math.sin(a) * 40)}" r="3" fill="${L}" stroke="none"/>`; }).join('');
  },
  ribbon: () => [0, 1, 2, 3, 4].map(i => `<path d="M210 ${520 + i * 22} C 320 ${400 + i * 22} 360 ${700 + i * 22} 450 ${620 + i * 22} S 560 ${560 + i * 22} 600 ${700 + i * 22}" stroke-opacity="${1 - i * .16}"/>`).join(''),
  petals: L => [-34, 0, 34].map(a => `<g transform="rotate(${a} 400 760)"><path d="M400 760 Q470 640 400 440 Q330 640 400 760Z" fill="${L}" fill-opacity=".14"/><path d="M400 750 L400 470" stroke-opacity=".6" stroke-width="1.6"/>${[0, 1, 2, 3, 4].map(j => `<path d="M400 ${700 - j * 50} l${18 - j * 2} -${26 - j * 2} M400 ${700 - j * 50} l-${18 - j * 2} -${26 - j * 2}" stroke-width="1.4" stroke-opacity=".55"/>`).join('')}</g>`).join(''),
  brush: L => `<g transform="rotate(32 400 600)"><rect x="384" y="590" width="32" height="230" rx="16"/><rect x="380" y="530" width="40" height="64" rx="4" fill="${L}" fill-opacity=".25"/><path d="M381 530 C366 470 384 410 400 382 C416 410 434 470 419 530Z" fill="${L}" fill-opacity=".55"/><line x1="392" y1="525" x2="394" y2="440" stroke-width="1.4" stroke-opacity=".6"/><line x1="408" y1="525" x2="406" y2="440" stroke-width="1.4" stroke-opacity=".6"/></g><circle cx="270" cy="730" r="62"/><circle cx="270" cy="730" r="44" fill="${L}" fill-opacity=".2" stroke-opacity=".5"/>`,
  lashes: () => {
    const p0 = [230, 640], p1 = [400, 560], p2 = [570, 640];
    let s = `<path d="M${p0} Q${p1} ${p2}" stroke-width="4"/><path d="M250 660 Q400 600 550 660" stroke-opacity=".45"/>`;
    for (let i = 1; i < 18; i++) {
      const t = i / 18, [x, y] = qb(p0, p1, p2, t), lean = (t - .5) * 110, h = 95 + Math.sin(Math.PI * t) * 45;
      s += `<path d="M${f(x)} ${f(y)} q${f(lean * .2)} -${f(h * .7)} ${f(lean + (t < .5 ? -18 : 18))} -${f(h)}" stroke-width="2"/>`;
    }
    return s;
  },
  gym: L => {
    let s = '';
    for (let r = 0; r < 6; r++) for (let k = 0; k < 7; k++) {
      const a = Math.PI * (0.15 + k / 6 * 0.7), rad = 70 + r * 24;
      s += `<circle cx="${f(400 + Math.cos(a) * rad * (k % 2 ? 1 : .96))}" cy="${f(690 - Math.sin(a) * rad)}" r="${f(3.5 + r * .7)}" fill="${L}" stroke="none" fill-opacity="${f(1 - r * .12)}"/>`;
    }
    return s + `<path d="M285 720 Q400 790 515 720" stroke-opacity=".6"/>`;
  },
  spiral: () => {
    let d = 'M400 600';
    for (let t = 0; t < 26; t += .25) { const r = 6 + t * 6.6; d += ` L${f(400 + Math.cos(t) * r)} ${f(600 + Math.sin(t) * r)}`; }
    return `<path d="${d}"/>`;
  },
  drop: L => `<path d="M400 400 C400 400 300 540 300 620 A100 100 0 0 0 500 620 C500 540 400 400 400 400Z" fill="${L}" fill-opacity=".25"/><path d="M400 400 C400 400 300 540 300 620 A100 100 0 0 0 500 620 C500 540 400 400 400 400Z"/><path d="M345 625 A55 55 0 0 0 385 675" stroke-opacity=".75"/><path d="M300 780 Q400 740 500 780" stroke-opacity=".5"/><path d="M330 805 Q400 780 470 805" stroke-opacity=".35"/>`,
  crown: L => {
    let s = '';
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 70 : 150; s += `${i ? 'L' : 'M'}${f(400 + Math.cos(a) * r)} ${f(600 + Math.sin(a) * r)} `; }
    return `<path d="${s}Z" fill="${L}" fill-opacity=".18"/><circle cx="400" cy="600" r="36"/><circle cx="400" cy="600" r="185" stroke-opacity=".35" stroke-dasharray="3 10"/>`;
  },
  diamond: L => `<path d="M290 520 L340 455 H460 L510 520 L400 700Z" fill="${L}" fill-opacity=".2"/><path d="M290 520 L340 455 H460 L510 520 L400 700Z M290 520 H510 M340 455 L370 520 L400 455 L430 520 L460 455 M370 520 L400 700 L430 520"/><path d="M220 470 v26 M207 483 h26 M575 640 v34 M558 657 h34" stroke-opacity=".7"/>`,
  leaf: L => {
    let s = `<path d="M400 790 C300 680 300 520 400 400 C500 520 500 680 400 790Z" fill="${L}" fill-opacity=".15"/><path d="M400 790 C300 680 300 520 400 400 C500 520 500 680 400 790Z"/><path d="M400 800 V430" stroke-opacity=".75"/>`;
    for (let i = 0; i < 6; i++) { const y = 740 - i * 52; s += `<path d="M400 ${y} Q ${430 + i * 2} ${y - 22} ${462 - i * 4} ${y - 46}" stroke-width="1.6" stroke-opacity=".6"/><path d="M400 ${y} Q ${370 - i * 2} ${y - 22} ${338 + i * 4} ${y - 46}" stroke-width="1.6" stroke-opacity=".6"/>`; }
    return s;
  },
  lotus: L => [-60, -30, 0, 30, 60].map(a => `<path d="M400 720 Q${a === 0 ? 470 : 455} 600 400 ${a === 0 ? 450 : 500} Q${a === 0 ? 330 : 345} 600 400 720Z" transform="rotate(${a} 400 720)" fill="${L}" fill-opacity=".12"/>`).join('') + `<path d="M260 740 Q400 700 540 740" /><path d="M300 770 Q400 745 500 770" stroke-opacity=".5"/>`,
  chakra: L => [0, 1, 2, 3, 4, 5, 6].map(i => `<circle cx="400" cy="${410 + i * 60}" r="${i === 3 ? 26 : 18}" ${i % 2 ? '' : `fill="${L}" fill-opacity=".3"`}/>`).join('') + `<line x1="400" y1="380" x2="400" y2="800" stroke-opacity=".35" stroke-dasharray="2 8"/>`,
  quartz: L => `<g transform="rotate(-28 400 600)"><rect x="330" y="420" width="140" height="58" rx="29" fill="${L}" fill-opacity=".3"/><rect x="330" y="420" width="140" height="58" rx="29"/><line x1="400" y1="478" x2="400" y2="760"/><path d="M330 449 H310 M470 449 H490" /><rect x="370" y="700" width="60" height="110" rx="20" fill="${L}" fill-opacity=".2"/></g><path d="M540 470 l10 -26 l10 26 l26 10 l-26 10 l-10 26 l-10 -26 l-26 -10z" fill="${L}" stroke="none" opacity=".8"/>`,
  eye: L => {
    const p0 = [240, 610], p1 = [400, 470], p2 = [560, 610];
    let lashes = '';
    for (let i = 1; i < 14; i++) { const t = i / 14, [x, y] = qb(p0, p1, p2, t), [dx, dy] = qd(p0, p1, p2, t), l = Math.hypot(dx, dy); lashes += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x + dy / l * 30)}" y2="${f(y - dx / l * 30)}" stroke-width="1.8"/>`; }
    return `<path d="M250 455 Q400 380 565 440" stroke-width="9" stroke-opacity=".75"/><path d="M240 610 Q400 470 560 610 Q400 745 240 610Z"/><circle cx="400" cy="606" r="58" fill="${L}" fill-opacity=".2"/><circle cx="400" cy="606" r="24" fill="${L}"/><circle cx="414" cy="592" r="6" fill="none"/>${lashes}`;
  },
};

function art(motif, cat) {
  const p = palettes[cat];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${p.bg[0]}"/><stop offset="1" stop-color="${p.bg[1]}"/></linearGradient>
<linearGradient id="ar" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="${p.arch[0]}"/><stop offset="1" stop-color="${p.arch[1]}"/></linearGradient>
<radialGradient id="gl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fbfffd" stop-opacity=".55"/><stop offset="1" stop-color="#fbfffd" stop-opacity="0"/></radialGradient>
<filter id="gr"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .16  0 0 0 0 .27  0 0 0 0 .22  0 0 0 .16 0"/></filter>
</defs>
<rect width="800" height="1000" fill="url(#bg)"/>
<circle cx="610" cy="215" r="150" fill="none" stroke="${p.ring}" stroke-opacity=".28" stroke-width="1.5"/>
<circle cx="610" cy="215" r="118" fill="none" stroke="${p.ring}" stroke-opacity=".14" stroke-width="1"/>
<path d="M140 1000 V430 A260 260 0 0 1 660 430 V1000Z" fill="url(#ar)"/>
<path d="M170 1000 V438 A230 230 0 0 1 630 438 V1000" fill="none" stroke="${p.line}" stroke-opacity=".28" stroke-width="1.2"/>
<circle cx="400" cy="600" r="230" fill="url(#gl)"/>
<g fill="none" stroke="${p.line}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${motifs[motif](p.line)}</g>
<g stroke="${p.ring}" stroke-width="3" stroke-linecap="round" opacity=".75"><line x1="170" y1="190" x2="170" y2="250"/><line x1="144" y1="205" x2="196" y2="235"/><line x1="144" y1="235" x2="196" y2="205"/></g>
<rect width="800" height="1000" filter="url(#gr)"/>
</svg>`;
}

// ---------------------------------------------------------------- Gabarit commun
// Carte des soins en ligne (pages Soins, Tarifs, fiches et réservation en ligne).
// false = retirée pour l’instant à la demande de la cliente : le site ne montre aucun soin ni prix,
// et « Rendez-vous » mène à une page « par téléphone ». Remettre true puis « node build.mjs » pour tout rétablir.
const CARTE_EN_LIGNE = false;

const NAV = CARTE_EN_LIGNE
  ? [['index.html', 'Accueil'], ['soins.html', 'Les soins'], ['tarifs.html', 'Tarifs'], ['contact.html', 'Contact']]
  : [['index.html', 'Accueil'], ['soins-payot.html', 'Soins PAYOT'], ['epilation.html', 'Épilation'], ['contact.html', 'Contact']];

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
      <div><p class="footer-title">Adresse</p><address>Place Saint-François 6<br>1003 Lausanne</address><a class="footer-link" href="${MAPS}" target="_blank" rel="noopener noreferrer">Itinéraire</a></div>
      <div><p class="footer-title">Contact</p><a class="footer-link" href="${TEL}">${PHONE}</a><p>Sur rendez-vous uniquement</p></div>
      <nav class="footer-nav" aria-label="Pied de page">${NAV.map(([h, l]) => `<a href="${base}${h}">${l}</a>`).join('')}<a href="${base}reserver.html">Rendez-vous</a></nav>
    </div>
    <div class="footer-bottom"><span>© <span id="year">2026</span> Institut de beauté Diana · Lausanne</span><button type="button" id="legal-open">Informations &amp; confidentialité</button></div>
  </footer>
  <dialog id="legal-dialog"><button class="dialog-close" type="button" aria-label="Fermer les informations">×</button><p class="kicker">Institut de beauté Diana</p><h2>Informations</h2><p>Institut de beauté Diana, Place Saint-François 6, 1003 Lausanne, Suisse. Téléphone : <a href="${TEL}">${PHONE}</a>.</p><h3>Votre confidentialité</h3><p>Les données saisies lors d’une réservation (nom, téléphone, e-mail, message) servent uniquement à gérer votre rendez-vous et ne sont transmises à aucun tiers. Le site ne contient ni outil d’analyse d’audience, ni cookies publicitaires. Les polices et les images sont hébergées avec le site, à l’exception de la carte Google Maps de la page d’accueil. L’hébergeur peut traiter les données techniques nécessaires à la fourniture et à la sécurité du service. La carte de la page d’accueil et le lien d’itinéraire sont fournis par Google Maps : lorsqu’ils s’affichent ou que vous les ouvrez, la politique de confidentialité de Google s’applique.</p><h3>Visuels</h3><p>Les photographies sont des images d’ambiance et ne représentent pas les locaux, l’équipe ou les résultats de l’institut. Portrait : Oliver Johnson / Unsplash. Photographies de soin : Pexels. Illustrations des soins : créations originales.</p><h3>Prestations et tarifs</h3><p>Les prix sont indiqués en francs suisses. Ils peuvent évoluer : l’institut vous confirme la prestation et le tarif lors de la prise de rendez-vous.</p></dialog>`;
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
      <div class="actions reveal"><a class="btn" href="${base}reserver.html">Prendre rendez-vous</a><a class="btn btn-ghost" href="${TEL}">${PHONE}</a></div>
    </section>`;

// ---------------------------------------------------------------- Accueil
// Volontairement court : l’institut, sa fondatrice et le bouton Rendez-vous. Pas de soins ni d’offres ici.
function homePage() {
  const body = `    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-text">
        <p class="kicker">Institut de beauté · Lausanne</p>
        <h1 id="hero-title">L’art de prendre soin <em>de vous.</em></h1>
        <p class="lead">Place Saint-François, au cœur de Lausanne.</p>
        <div class="actions"><a class="btn" href="reserver.html">Prendre rendez-vous</a></div>
      </div>
      <div class="hero-media"><img src="assets/portrait.jpg" alt="Portrait à la lumière douce, peau naturelle et lumineuse" width="1600" height="2000" fetchpriority="high"></div>
    </section>

    <section class="split section" id="institut" aria-labelledby="institut-title">
      <div class="split-media arch photo reveal"><img src="assets/ritual.jpg" alt="Un instant de détente pendant un soin du visage" width="1600" height="1067" loading="lazy"></div>
      <div class="split-text">
        <p class="kicker reveal">L’institut</p>
        <h2 id="institut-title" class="reveal">Un lieu calme, <em>au cœur de la ville.</em></h2>
        <p class="reveal">À deux pas de l’église Saint-François, l’Institut Diana vous reçoit sur rendez-vous, dans un cadre intime et apaisant.</p>
        <p class="reveal">Ambassadrice de la maison PAYOT Paris, l’institut prend le temps de comprendre votre peau : chaque rendez-vous commence par un bilan offert.</p>
        <ul class="facts reveal"><li>Place Saint-François 6</li><li>Ambassadrice PAYOT Paris</li><li>Sur rendez-vous</li></ul>
      </div>
    </section>

    <section class="split split-reverse section section-soft" id="fondatrice" aria-labelledby="fondatrice-title">
      <div class="split-media arch photo reveal"><img src="assets/beauty.jpg" alt="Quelques gouttes de sérum dans le creux de la main" width="1800" height="2697" loading="lazy"></div>
      <div class="split-text">
        <p class="kicker reveal">La fondatrice</p>
        <h2 id="fondatrice-title" class="reveal">Daniela <em>Diana</em></h2>
        <p class="reveal">L’institut porte son nom. Daniela l’a imaginé comme une adresse où l’on prend le temps : écouter d’abord, conseiller ensuite, et choisir le soin juste pour chaque peau.</p>
        <p class="reveal">Elle a fait le choix de PAYOT Paris, une maison qui place le geste au cœur du soin.</p>
        <blockquote class="quote reveal">« Prendre soin, c’est d’abord prendre le temps. »</blockquote>
      </div>
    </section>

${rdvBand('')}

    <section class="find" id="nous-trouver" aria-labelledby="find-title">
      <div class="find-text">
        <p class="kicker reveal">Nous trouver</p>
        <h2 id="find-title" class="reveal">Comment nous <em>trouver</em></h2>
        <address class="reveal">Institut de beauté Diana<br>Place Saint-François 6<br>1003 Lausanne</address>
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

// ---------------------------------------------------------------- Soins
function soinCard(s, base) {
  return `<article class="card reveal">
  <a href="${base}soins/${s.slug}.html">
    <span class="card-media arch"><img src="${base}assets/soins/${s.slug}.svg" alt="" width="800" height="1000" loading="lazy"></span>
    <h3>${esc(s.name)}</h3>
    <span class="card-text">${esc(s.short)}</span>
    <span class="card-price">${fromPrice(s)}</span>
  </a>
</article>`;
}

// Une ligne de la carte : nom, durée (si affichée), prix, et lien vers la fiche ou la réservation
function soinRow(s, base) {
  const o = s.options[0];
  const name = s.simple ? esc(s.name) : `<a href="${base}soins/${s.slug}.html">${esc(s.name)}</a>`;
  return `<li><span class="row-name">${name}</span><span class="row-duration">${dur(s, o)}</span>${s.options.length > 1 ? fromPrice(s) : price(o.price)}<a class="row-book" href="${base}reserver.html?soin=${s.slug}" aria-label="Réserver : ${esc(s.name)}">Réserver</a></li>`;
}
const groupBody = list => list.every(s => s.simple)
  ? `<ul class="rows reveal">${list.map(s => soinRow(s, '')).join('')}</ul>`
  : `<div class="cards">${list.map(s => soinCard(s, '')).join('\n')}</div>`;

function soinsPage() {
  const groups = categories.map(c => `    <section class="group" id="${c.id}" aria-labelledby="g-${c.id}">
      <div class="group-head reveal"><h2 id="g-${c.id}">${esc(c.name)}</h2><p>${esc(c.intro)}</p></div>
      ${groupBody(soins.filter(s => s.cat === c.id))}
    </section>`).join('\n');
  const body = `${pageHead('La carte', 'Nos <em>soins</em>', 'Rituels PAYOT visage et corps, instants particuliers et épilation à la cire.<br>Chaque soin commence par un bilan de peau offert.')}
    <nav class="subnav" aria-label="Catégories">${categories.map(c => `<a href="#${c.id}">${esc(c.name)}</a>`).join('')}<a href="tarifs.html">Tous les tarifs</a></nav>
${groups}
${rdvBand('')}`;
  return layout({ title: 'Les soins', description: 'Soins du visage et du corps PAYOT, épilation à la cire à Lausanne : tous les soins de l’Institut Diana, avec prix et réservation.', active: 'soins.html', body });
}

function pricePicker(s) {
  const first = s.options[0];
  const control = s.options.length > 1
    ? `<label class="label" for="d-${s.slug}">Formule</label><div class="select-wrap"><select id="d-${s.slug}" data-price-select>${s.options.map((o, i) => `<option value="${i}" data-price="${o.price}" data-duration="${dur(s, o)}">${esc(o.label)}${s.options.some(x => x.price !== o.price) ? ` — CHF ${chf(o.price)}` : ''}</option>`).join('')}</select></div>`
    : '';
  return `<div class="price-picker" data-price-picker>${control}<div class="price-row"><span class="price-duration" data-duration>${dur(s, first)}</span><span class="price price-lg">CHF <span data-price>${chf(first.price)}</span></span></div></div>`;
}

function soinPage(s) {
  const c = catOf(s.cat);
  const body = `    <section class="detail" aria-labelledby="page-title">
      <a class="back" href="../soins.html#${c.id}">← ${esc(c.name)}</a>
      <div class="detail-grid">
        <div class="detail-media arch reveal"><img src="../assets/soins/${s.slug}.svg" alt="Illustration du soin ${esc(s.name)}" width="800" height="1000"></div>
        <div class="detail-text">
          <p class="kicker reveal">${esc(c.name)}</p>
          <h1 id="page-title" class="reveal">${esc(s.name)}</h1>
          <p class="lead reveal">${esc(s.tagline)}</p>
          ${s.description.map(p => `<p class="reveal">${esc(p)}</p>`).join('\n          ')}
          <div class="booking-box reveal">${pricePicker(s)}<a class="btn btn-block" data-book href="../reserver.html?soin=${s.slug}&amp;f=0">Prendre rendez-vous</a><a class="text-link" href="${TEL}">Ou par téléphone : ${PHONE}</a></div>
          ${s.options.length > 1 ? `<div class="detail-block reveal"><h2>Les formules</h2><ul class="price-list">${s.options.map(o => `<li><span>${esc(o.label)}${dur(s, o) ? ` <span class="muted">· ${dur(s, o)}</span>` : ''}</span>${price(o.price)}</li>`).join('')}</ul></div>` : ''}
          <div class="detail-block reveal"><h2>Le déroulé</h2><ol class="steps">${s.steps.map(st => `<li>${esc(st)}</li>`).join('')}</ol></div>
          <div class="detail-block reveal"><h2>Pour qui ?</h2><p>${esc(s.forWho)}</p></div>
          <p class="note reveal">Prix en CHF. Bilan de peau offert. Annulation au plus tard 48 h avant le rendez-vous.</p>
        </div>
      </div>
    </section>
${rdvBand('../')}`;
  return layout({ base: '../', title: `${s.name} à Lausanne`, description: `${s.name} à l’Institut de beauté Diana, Lausanne, ambassadrice PAYOT. ${s.tagline} ${s.short}`, active: 'soins.html', body });
}

// ---------------------------------------------------------------- Tarifs
function tarifsPage() {
  const body = `${pageHead('Prix en CHF', 'Nos <em>tarifs</em>', 'La carte de l’institut, en un coup d’œil.')}
    <nav class="subnav" aria-label="Catégories">${categories.map(c => `<a href="#tarifs-${c.id}">${esc(c.name)}</a>`).join('')}</nav>
    <section class="tarifs" aria-label="Carte des tarifs">
${categories.map(c => `      <div class="tarif-cat reveal" id="tarifs-${c.id}"><h2>${esc(c.name)}</h2>
        <ul class="rows">${soins.filter(s => s.cat === c.id).map(s => soinRow(s, '')).join('')}</ul>
      </div>`).join('\n')}
      <ul class="notes reveal">${notes.map(n => `<li>${esc(n)}</li>`).join('')}<li>Offre : 6 soins achetés, CHF 150.– de produits PAYOT offerts (conditions à l’institut)</li></ul>
      <p class="note reveal">Les tarifs peuvent évoluer : la prestation et le prix vous sont confirmés lors de la prise de rendez-vous.</p>
    </section>
${rdvBand('')}`;
  return layout({ title: 'Tarifs', description: 'Tarifs de l’Institut de beauté Diana à Lausanne : soins du visage et du corps PAYOT, instants particuliers, épilation à la cire.', active: 'tarifs.html', body });
}

// ---------------------------------------------------------------- Contact
function contactPage() {
  const faq = [
    ['Comment prendre rendez-vous ?', `${CARTE_EN_LIGNE ? 'En ligne, depuis la page Rendez-vous, ou par' : 'Par'} téléphone au ${PHONE}. Les soins se font uniquement sur rendez-vous.`],
    ['Comment se passe un premier rendez-vous ?', 'Le soin commence par un bilan de peau offert, pour choisir le protocole adapté. Prévoyez d’arriver 5 minutes avant l’heure.'],
    ['Que signaler avant un soin ?', 'Grossesse, allergie, traitement en cours ou peau irritée : indiquez-le dans le message de réservation ou par téléphone.'],
    ...(CARTE_EN_LIGNE ? [['Comment préparer une épilation ?', 'Laissez repousser les poils d’environ 5 mm, évitez l’exposition au soleil et les gommages juste avant et juste après la séance.']] : []),
    ['Et si je dois annuler ?', `Prévenez l’institut au moins 48 h avant au ${PHONE}. Passé ce délai, le soin est dû.`],
  ];
  const body = `${pageHead('Place Saint-François · Lausanne', 'Nous <em>trouver</em>', '')}
    <section class="contact-grid" aria-label="Coordonnées">
      <div class="contact-item reveal"><h2>Adresse</h2><address>Place Saint-François 6<br>1003 Lausanne</address><a class="text-link" href="${MAPS}" target="_blank" rel="noopener noreferrer">Voir l’itinéraire</a></div>
      <div class="contact-item reveal"><h2>Téléphone</h2><a class="contact-phone" href="${TEL}">${PHONE}</a>${CARTE_EN_LIGNE ? '<a class="text-link" href="reserver.html">Ou réserver en ligne</a>' : ''}</div>
      <div class="contact-item reveal"><h2>Horaires</h2><p>Sur rendez-vous uniquement.<br>${CARTE_EN_LIGNE ? 'Les créneaux libres s’affichent sur la page Rendez-vous.' : `Par téléphone au ${PHONE}.`}</p></div>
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
  const data = JSON.stringify({ categories: categories.map(c => ({ id: c.id, name: c.name })), soins: soins.map(s => ({ slug: s.slug, cat: s.cat, name: s.name, showDuration: s.showDuration !== false, options: s.options })) }).replace(/</g, '\\u003c');
  const optgroups = categories.map(c => `<optgroup label="${esc(c.name)}">${soins.filter(s => s.cat === c.id).map(s => `<option value="${s.slug}">${esc(s.name)}</option>`).join('')}</optgroup>`).join('');
  const body = `${pageHead('Sur rendez-vous uniquement', 'Prendre <em>rendez-vous</em>', `Choisissez votre soin, le jour, puis l’heure.<br>Une question ? <a class="inline-link" href="${TEL}">${PHONE}</a>`)}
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
          <p class="summary-address">Place Saint-François 6, 1003 Lausanne</p>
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

// ---------------------------------------------------------------- Soins PAYOT (livret visage)
function soinsPayotPage() {
  const body = `${pageHead('Ambassadrice PAYOT Paris', 'Soins <em>PAYOT</em>', 'Les soins du visage de l’institut.<br>Prix en CHF, sur rendez-vous uniquement.')}
    <section class="payot" aria-label="Soins PAYOT">
${soinsPayot.map(s => `      <article class="payot-item reveal">
        <div class="payot-head"><h2>${esc(s.name)}</h2><p class="payot-meta">${s.minutes ? `<span class="payot-duration">${s.minutes} min</span>` : ''}<span class="price">CHF ${chf(s.price)}${s.priceMax ? ` à ${chf(s.priceMax)}` : ''}</span></p></div>
        <p>${esc(s.text)}</p>
      </article>`).join('\n')}
    </section>
${rdvBand('')}`;
  return layout({ title: 'Soins PAYOT', description: 'Les soins du visage PAYOT de l’Institut de beauté Diana à Lausanne, ambassadrice PAYOT Paris : durées, prix et description de chaque soin.', active: 'soins-payot.html', body });
}

// ---------------------------------------------------------------- Épilation (liste de prix, page 3)
function epilationPage() {
  const list = soins.filter(s => s.cat === 'epilation');
  const body = `${pageHead('À la cire uniquement', '<em>Épilation</em>', 'Zone par zone, à la cire.<br>Prix en CHF, sur rendez-vous uniquement.')}
    <section class="payot" aria-label="Tarifs de l’épilation">
      <ul class="price-list epil-list reveal">${list.map(s => `<li><span>${esc(s.name)}</span>${price(s.options[0].price)}</li>`).join('')}</ul>
    </section>
${rdvBand('')}`;
  return layout({ title: 'Épilation à la cire', description: 'Épilation à la cire à l’Institut de beauté Diana, Lausanne : sourcils, lèvre, menton, aisselles, bikini, jambes, bras, dos et ventre. Prix en CHF.', active: 'epilation.html', body });
}

// Rendez-vous sans réservation en ligne : par téléphone
function rdvPhonePage() {
  const body = `${pageHead('Sur rendez-vous uniquement', 'Prendre <em>rendez-vous</em>', 'L’institut vous reçoit uniquement sur rendez-vous.<br>Appelez-nous : nous trouvons ensemble le moment qui vous convient.')}
    <section class="rdv-phone" aria-label="Prendre rendez-vous par téléphone">
      <a class="rdv-phone-number reveal" href="${TEL}">${PHONE}</a>
      <div class="actions reveal"><a class="btn" href="${TEL}">Appeler l’institut</a></div>
      <p class="note reveal">Institut de beauté Diana · Place Saint-François 6, 1003 Lausanne · <a class="inline-link" href="${MAPS}" target="_blank" rel="noopener noreferrer">Itinéraire</a></p>
    </section>`;
  return layout({ title: 'Prendre rendez-vous', description: 'Prenez rendez-vous à l’Institut de beauté Diana, place Saint-François à Lausanne, au 021 323 94 43.', active: 'reserver.html', body, bodyClass: 'page-booking' });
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
    <div class="admin-user"><span id="admin-user"></span><button class="ghost-button" id="logout" type="button">Se déconnecter</button></div>
  </header>
  <main class="admin-main" id="contenu">
    <div class="admin-toolbar">
      <div class="admin-nav"><button type="button" class="cal-nav" id="prev" aria-label="Période précédente">←</button><button type="button" class="ghost-button" id="today">Aujourd’hui</button><button type="button" class="cal-nav" id="next" aria-label="Période suivante">→</button><h1 id="range-title"></h1></div>
      <div class="admin-views" role="group" aria-label="Affichage"><button type="button" data-view="day">Jour</button><button type="button" data-view="week">Semaine</button><button type="button" data-view="month">Mois</button><button type="button" data-view="list">Liste</button></div>
      <div class="admin-actions"><button type="button" class="ghost-button" id="new-block">Bloquer un créneau</button><button type="button" class="book-button" id="new-booking">+ Rendez-vous</button></div>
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
      <div class="field-row">
        <div class="field"><label for="a-day">Date</label><input id="a-day" name="day" type="date" required></div>
        <div class="field"><label for="a-time">Heure</label><input id="a-time" name="time" type="time" step="300" required></div>
        <div class="field block-only"><label for="a-minutes">Durée (min)</label><input id="a-minutes" name="minutes" type="number" min="5" max="720" step="5" value="60"></div>
      </div>
      <div class="booking-only">
        <div class="field-row"><div class="field"><label for="a-name">Client·e</label><input id="a-name" name="name" maxlength="80"></div><div class="field"><label for="a-phone">Téléphone</label><input id="a-phone" name="phone" type="tel" maxlength="25"></div></div>
        <div class="field"><label for="a-email">E-mail</label><input id="a-email" name="email" type="email" maxlength="254"></div>
      </div>
      <div class="field"><label for="a-note" id="a-note-label">Note</label><textarea id="a-note" name="note" rows="2" maxlength="500"></textarea></div>
      <label class="check"><input type="checkbox" name="force"><span>Forcer même si le créneau chevauche un autre rendez-vous</span></label>
      <p class="form-error" id="form-error" role="alert"></p>
      <button class="book-button" type="submit">Enregistrer <span aria-hidden="true">↗</span></button>
    </form>
  </dialog>`);

// ---------------------------------------------------------------- Écriture
await mkdir(new URL('soins/', DIST), { recursive: true });
await mkdir(new URL('assets/soins/', DIST), { recursive: true });
const withPage = CARTE_EN_LIGNE ? soins.filter(s => !s.simple) : [];
for (const s of withPage) {
  await writeFile(new URL(`assets/soins/${s.slug}.svg`, DIST), art(s.motif, s.cat));
  await writeFile(new URL(`soins/${s.slug}.html`, DIST), soinPage(s));
}
// Fiches de soins qui ne sont plus sur la carte
const keep = new Set(withPage.map(s => s.slug));
for (const [dir, ext] of [['soins/', '.html'], ['assets/soins/', '.svg']])
  for (const f of await readdir(new URL(dir, DIST))) if (f.endsWith(ext) && !keep.has(f.slice(0, -ext.length))) await rm(new URL(dir + f, DIST));
await writeFile(new URL('index.html', DIST), homePage());
await writeFile(new URL('soins.html', DIST), CARTE_EN_LIGNE ? soinsPage() : redirectTo('index.html', 'Les soins'));
await writeFile(new URL('tarifs.html', DIST), CARTE_EN_LIGNE ? tarifsPage() : redirectTo('index.html', 'Tarifs'));
await writeFile(new URL('contact.html', DIST), contactPage());
await writeFile(new URL('soins-payot.html', DIST), soinsPayotPage());
await writeFile(new URL('epilation.html', DIST), epilationPage());
await writeFile(new URL('reserver.html', DIST), CARTE_EN_LIGNE ? reserverPage() : rdvPhonePage());
await writeFile(new URL('histoire.html', DIST), histoireRedirect());
// Fichiers de l’ancienne version, retirés du site (une copie reste dans dist/version-precedente/)
await rm(new URL('designs.html', DIST), { force: true });
await rm(new URL('theme.js', DIST), { force: true });
await mkdir(new URL('admin/', DIST), { recursive: true });
await writeFile(new URL('admin/login.html', DIST), adminLogin());
await writeFile(new URL('admin/index.html', DIST), adminDashboard());
console.log(`OK : carte des soins ${CARTE_EN_LIGNE ? 'en ligne' : 'retirée du site'} — ${withPage.length} fiches de soin et ${withPage.length} illustrations générées.`);
