// Génère les pages Soins, Tarifs, Histoire, Contact, chaque page de soin
// et les illustrations des soins à partir de data/soins.mjs.
// Usage : node build.mjs
import { writeFile, mkdir, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { categories, soins, notes } from './data/soins.mjs';

const DIST = new URL('./dist/', import.meta.url);
// Numéro de version des fichiers (empreinte du contenu) : force le rechargement après chaque mise à jour (Safari garde longtemps en cache)
const V = {};
for (const f of ['style.css', 'app.js', 'theme.js', 'booking.js', 'admin/admin.js', 'admin/admin.css']) V[f] = createHash('sha1').update(await readFile(new URL(f, DIST))).digest('hex').slice(0, 8);
const asset = (base, f) => `${base}${f}?v=${V[f]}`;
const PHONE = '021 323 94 43';
const TEL = 'tel:+41213239443';
const MAPS = 'https://www.google.com/maps/search/?api=1&amp;query=Institut+de+beaut%C3%A9+Diana+Place+Saint-Fran%C3%A7ois+6+1003+Lausanne';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pad = n => String(n).padStart(2, '0');
const chf = n => `${n}.–`;
const catOf = id => categories.find(c => c.id === id);
const dur = (s, o) => s.showDuration === false ? '' : `${o.minutes} min`;

// ---------------------------------------------------------------- Illustrations
const palettes = {
  visage: { bg: ['#f3e9de', '#e4c6b2'], arch: ['#dfb29c', '#a8665c'], line: '#fbf3ea', ring: '#a8665c' },
  epilation: { bg: ['#f3ece3', '#e0cfc2'], arch: ['#d3b8a6', '#86604f'], line: '#fbf3ea', ring: '#86604f' },
  corps: { bg: ['#ecdbd3', '#cf9f98'], arch: ['#8d4150', '#4a1c28'], line: '#f3dcd0', ring: '#53212e' },
  instants: { bg: ['#efe6dc', '#d8c0ae'], arch: ['#b98a7a', '#6e3d3a'], line: '#f8ebe0', ring: '#6e3d3a' },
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
    return s + `<path d="M285 720 Q400 790 515 720" stroke-opacity=".6"/><text x="400" y="770" text-anchor="middle" fill="${L}" stroke="none" font-family="Georgia,serif" font-size="34" opacity=".9">42</text>`;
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
<radialGradient id="gl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff8ef" stop-opacity=".55"/><stop offset="1" stop-color="#fff8ef" stop-opacity="0"/></radialGradient>
<filter id="gr"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .32  0 0 0 0 .16  0 0 0 0 .12  0 0 0 .2 0"/></filter>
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
const NAV = [['histoire.html', 'Notre histoire'], ['soins.html', 'Les soins'], ['tarifs.html', 'Tarifs'], ['contact.html', 'Contact']];

function layout({ base = '', title, description, active, body, bodyClass = 'inner', scripts = [], robots = '' }) {
  const nav = NAV.map(([href, label]) => `<a href="${base}${href}"${active === href ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  const mnav = NAV.map(([href, label], i) => `<a href="${base}${href}"${active === href ? ' aria-current="page"' : ''}>${label} <span>${pad(i + 1)}</span></a>`).join('');
  return `<!DOCTYPE html>
<html lang="fr-CH">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#f5f1e9">
  <title>${esc(title)} · Diana — Institut de beauté Lausanne</title>
  <meta name="description" content="${esc(description)}">${robots ? `
  <meta name="robots" content="${robots}">` : ''}
  <meta property="og:title" content="${esc(title)} · Diana — Institut de beauté">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:type" content="website">
  <link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
  <link rel="preload" href="${base}assets/italiana.ttf" as="font" type="font/ttf" crossorigin>
  <script src="${asset(base, 'theme.js')}"></script>
  <link rel="stylesheet" href="${asset(base, 'style.css')}">
  <script src="${asset(base, 'app.js')}" defer></script>${scripts.map(sc => `
  <script src="${asset(base, sc)}" defer></script>`).join('')}
</head>
<body class="${bodyClass}">
  <a class="skip" href="#contenu">Aller au contenu</a>
  <div class="reading-progress" aria-hidden="true"></div>
  <header class="header" id="header">
    <a class="brand" href="${base}index.html" aria-label="Diana, accueil"><span>diana<span class="brand-dot">.</span></span><small>INSTITUT DE BEAUTÉ</small></a>
    <nav class="desktop-nav" aria-label="Navigation principale">${nav}</nav>
    <a class="header-cta" href="${base}reserver.html">Réserver un soin <span aria-hidden="true">↗</span></a>
    <button class="menu-toggle" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="mobile-nav"><span></span><span></span></button>
  </header>
  <nav id="mobile-nav" class="mobile-nav" aria-label="Navigation mobile" inert><a href="${base}index.html">Accueil <span>00</span></a>${mnav}<a href="${base}reserver.html">Réserver <span>05</span></a><a class="mobile-phone" href="${TEL}">${PHONE} ↗</a></nav>
  <main id="contenu">
${body}
  </main>
${footer(base)}
</body>
</html>
`;
}

function footer(base) {
  return `  <footer class="footer"><div class="footer-top"><p>Votre beauté.<br>Votre instant.</p><nav class="footer-nav" aria-label="Pied de page"><a href="${base}index.html">Accueil</a>${NAV.map(([h, l]) => `<a href="${base}${h}">${l}</a>`).join('')}</nav><a class="back-top" href="#contenu" aria-label="Revenir en haut de page">↑</a></div><a class="footer-wordmark" href="${base}index.html" aria-label="Diana, retour à l’accueil">diana<span>.</span></a><div class="footer-bottom"><span>© <span id="year">2026</span> INSTITUT DE BEAUTÉ DIANA</span><span>PLACE SAINT-FRANÇOIS 6 · LAUSANNE</span><button id="legal-open">Informations & confidentialité</button></div></footer>
  <dialog id="legal-dialog"><button class="dialog-close" aria-label="Fermer les informations">×</button><p class="eyebrow">INSTITUT DE BEAUTÉ DIANA</p><h2>Informations</h2><p>Institut de beauté Diana, Place Saint-François 6, 1003 Lausanne, Suisse. Téléphone : <a href="${TEL}">${PHONE}</a>.</p><h3>Votre confidentialité</h3><p>Les données saisies lors d’une réservation (nom, téléphone, e-mail, message) servent uniquement à gérer votre rendez-vous et ne sont transmises à aucun tiers. Le site ne contient ni outil d’analyse d’audience, ni cookies publicitaires. Les polices et les images sont hébergées avec le site. L’hébergeur peut traiter les données techniques nécessaires à la fourniture et à la sécurité du service. Le lien d’itinéraire ouvre Google Maps, dont la politique de confidentialité s’applique lors de votre visite.</p><h3>Visuels</h3><p>Les photographies sont des images d’ambiance et ne représentent pas les locaux, l’équipe ou les résultats de l’institut. Portrait : Oliver Johnson / Unsplash. Photographies de soin : Pexels. Illustrations des soins : créations originales.</p><h3>Prestations et tarifs</h3><p>Les prix sont indiqués en francs suisses. Ils peuvent évoluer : l’institut vous confirme la prestation et le tarif lors de la prise de rendez-vous.</p></dialog>`;
}

// ---------------------------------------------------------------- Composants
function pricePicker(s, idPrefix, base = '', book = true) {
  const first = s.options[0];
  const control = s.options.length > 1
    ? `<label class="price-label" for="${idPrefix}-${s.slug}">Choisir la formule</label><div class="select-wrap"><select id="${idPrefix}-${s.slug}" data-price-select>${s.options.map((o, i) => `<option value="${i}" data-price="${o.price}" data-duration="${dur(s, o)}">${esc(o.label)}${s.options.some(x => x.price !== o.price) ? ` — CHF ${chf(o.price)}` : ''}</option>`).join('')}</select></div>`
    : `<p class="price-label">Formule unique</p><p class="select-static">${esc(first.label)}</p>`;
  return `<div class="price-picker" data-price-picker>${control}<div class="price-row"><span class="price-duration" data-duration>${dur(s, first)}</span><span class="price-value"><small>CHF</small> <span data-price>${chf(first.price)}</span></span></div>${book ? `<a class="book-link" data-book href="${base}reserver.html?soin=${s.slug}&amp;f=0">Réserver ce soin <span aria-hidden="true">↗</span></a>` : ''}</div>`;
}

function soinCard(s, base, i, idPrefix = 'f') {
  const url = `${base}soins/${s.slug}.html`;
  const min = Math.min(...s.options.map(o => o.price));
  const several = new Set(s.options.map(o => o.price)).size > 1;
  const shortest = Math.min(...s.options.map(o => o.minutes));
  const duration = s.showDuration === false ? '' : (new Set(s.options.map(o => o.minutes)).size > 1 ? '' : ` · ${s.options[0].minutes} min`);
  return `<article class="soin-card reveal" data-cat="${s.cat}" data-short="${shortest <= 45 ? 1 : 0}">
  <a class="soin-card-link" href="${url}">
    <span class="soin-card-image"><img src="${base}assets/soins/${s.slug}.svg" alt="" width="800" height="1000" loading="lazy"></span>
    <span class="soin-card-body">
      <h3>${esc(s.name)}</h3>
      <span class="soin-card-text">${esc(s.short)}</span>
      <span class="soin-card-price">${several ? '<small>dès</small> ' : ''}CHF ${chf(min)}<small>${duration}</small><span class="soin-card-arrow" aria-hidden="true">↗</span></span>
    </span>
  </a>
</article>`;
}

const pageHero = (label, right, title, text) => `    <section class="page-hero section-pad" aria-labelledby="page-title">
      <div class="page-hero-grid"><h1 id="page-title" class="reveal">${title}</h1><p class="body-copy reveal">${text}</p></div>
    </section>`;

// ---------------------------------------------------------------- Pages
function soinsPage() {
  let n = 0;
  const groups = categories.map((c, ci) => {
    const list = soins.filter(s => s.cat === c.id);
    return `    <section class="soin-group section-pad" id="${c.id}" aria-labelledby="g-${c.id}">
      <div class="soin-group-head reveal"><h2 id="g-${c.id}">${esc(c.name)}</h2><p class="body-copy">${esc(c.intro)}</p></div>
      <div class="soin-grid">${list.map(s => soinCard(s, '', n++)).join('\n')}</div>
    </section>`;
  }).join('\n');
  const body = `${pageHero('LES SOINS — LA CARTE COMPLÈTE', 'À CHAQUE ENVIE, SON INSTANT', 'Tous nos<br><em>soins.</em>', 'Rituels PAYOT pour le visage et le corps, épilation à la cire.<br>Choisissez un soin pour découvrir ses formules et réserver.')}
    <div class="soin-filters cat-chips" role="group" aria-label="Filtrer les soins"><button type="button" data-filter="all" aria-pressed="true">Tous</button><button type="button" data-filter="visage" aria-pressed="false">Visage</button><button type="button" data-filter="corps" aria-pressed="false">Corps</button><button type="button" data-filter="epilation" aria-pressed="false">Épilation</button><button type="button" data-filter="short" aria-pressed="false">Moins de 45 min</button><span class="filter-status" id="filter-status" aria-live="polite">${soins.length} soins</span><a href="tarifs.html">Tous les tarifs ↗</a></div>
${groups}
${ctaBand('')}`;
  return layout({ title: 'Les soins', description: 'Tous les soins de l’Institut de beauté Diana à Lausanne : soins du visage, épilation, maquillage et beauté du regard, avec durées et tarifs.', active: 'soins.html', body });
}

function soinPage(s) {
  const c = catOf(s.cat);
  const base = '../';
  const related = soins.filter(x => x.cat === s.cat && x.slug !== s.slug).slice(0, 3);
  const others = related.length ? related : soins.filter(x => x.slug !== s.slug).slice(0, 3);
  const body = `    <section class="soin-detail section-pad" aria-labelledby="page-title">
      <nav class="breadcrumb reveal" aria-label="Fil d’Ariane"><a href="../index.html">Accueil</a><span aria-hidden="true">/</span><a href="../soins.html">Les soins</a><span aria-hidden="true">/</span><a href="../soins.html#${c.id}">${esc(c.name)}</a><span aria-hidden="true">/</span><span aria-current="page">${esc(s.name)}</span></nav>
      <div class="soin-detail-grid">
        <div class="soin-detail-visual reveal"><div class="image-arch"><img src="../assets/soins/${s.slug}.svg" alt="Illustration du soin ${esc(s.name)}" width="800" height="1000"></div><div class="image-star" aria-hidden="true"><svg class="star" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 1.5v21M1.5 12h21M4.6 4.6l14.8 14.8M19.4 4.6 4.6 19.4"/></svg></div></div>
        <div class="soin-detail-copy">
          <p class="eyebrow reveal">${c.label}</p>
          <h1 id="page-title" class="reveal">${esc(s.name)}</h1>
          <p class="large-copy reveal">${esc(s.tagline)}</p>
          ${s.description.map(p => `<p class="body-copy reveal">${esc(p)}</p>`).join('\n          ')}
          <div class="soin-booking reveal">${pricePicker(s, 'd', base, false)}<a class="book-button" data-book href="../reserver.html?soin=${s.slug}&amp;f=0">Réserver en ligne <span aria-hidden="true">↗</span></a><a class="text-link" href="${TEL}">Ou par téléphone · ${PHONE} <span aria-hidden="true">↗</span></a><p class="price-note">Prix en CHF. Bilan de peau offert. −10 % sur les produits PAYOT le jour du soin. Annulation gratuite jusqu’à 48 h avant.</p><button class="offer-inline" type="button" data-open-offer><span><strong>Offre exceptionnelle</strong> · 6 soins achetés, CHF 150.– de produits PAYOT offerts</span><span aria-hidden="true">↗</span></button></div>
          <div class="soin-steps reveal"><h2>Le déroulé</h2><ol>${s.steps.map(st => `<li>${esc(st)}</li>`).join('')}</ol></div>
          <div class="soin-for reveal"><h2>Pour qui ?</h2><p class="body-copy">${esc(s.forWho)}</p></div>
          <div class="soin-formulas reveal"><h2>Les formules</h2><ul>${s.options.map(o => `<li><span>${esc(o.label)}</span><span class="dots" aria-hidden="true"></span><span>${dur(s, o)}</span><strong>CHF ${chf(o.price)}</strong></li>`).join('')}</ul></div>
        </div>
      </div>
    </section>
    <section class="related section-pad" aria-labelledby="related-title">
      <div class="section-label reveal"><span>VOUS AIMEREZ AUSSI</span><span>${c.label}</span></div>
      <h2 id="related-title" class="reveal">D’autres <em>instants.</em></h2>
      <div class="soin-grid">${others.map(o => soinCard(o, base, soins.indexOf(o), 'r')).join('\n')}</div>
    </section>
${ctaBand(base)}`;
  return layout({ base, title: s.name, description: `${s.name} à l’Institut de beauté Diana, Lausanne : ${s.short}`, active: 'soins.html', body });
}

function tarifsPage() {
  const body = `${pageHero('TARIFS — LA CARTE', 'PRIX EN CHF · SUR RENDEZ-VOUS', 'Nos<br><em>tarifs.</em>', 'Institut Diana, ambassadrice PAYOT Paris. L’ensemble des soins et de leurs formules, en un coup d’œil.<br>Pour toute question, l’équipe vous répond au ' + PHONE + '.')}
    <section class="tarifs section-pad" aria-label="Carte des tarifs">
${categories.map((c, ci) => `      <div class="tarif-cat reveal" id="tarifs-${c.id}"><div class="tarif-cat-head"><span class="treatment-number">${pad(ci + 1)}</span><h2>${esc(c.name)}</h2></div>
${soins.filter(s => s.cat === c.id).map(s => `        <div class="tarif-soin"><div class="tarif-soin-head"><h3><a href="soins/${s.slug}.html">${esc(s.name)} <span aria-hidden="true">↗</span></a></h3><a class="tarif-book" href="reserver.html?soin=${s.slug}">Réserver</a></div><ul>${s.options.map(o => `<li><span>${esc(o.label)}</span><span class="dots" aria-hidden="true"></span><span class="tarif-duration">${dur(s, o)}</span><strong>CHF ${chf(o.price)}</strong></li>`).join('')}</ul></div>`).join('\n')}
      </div>`).join('\n')}
      <ul class="tarif-notes reveal">${notes.map(n => `<li><span aria-hidden="true"><svg class="star" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 1.5v21M1.5 12h21M4.6 4.6l14.8 14.8M19.4 4.6 4.6 19.4"/></svg></span>${esc(n)}</li>`).join('')}</ul>
      <button class="offer-inline" type="button" data-open-offer><span><strong>Offre exceptionnelle</strong> · 6 soins achetés, CHF 150.– de produits PAYOT offerts</span><span aria-hidden="true">↗</span></button>
      <p class="treatment-note">Prix en CHF. Les tarifs peuvent évoluer : la prestation et le prix vous sont confirmés lors de la prise de rendez-vous.</p>
    </section>
${ctaBand('')}`;
  return layout({ title: 'Tarifs', description: 'Carte des tarifs de l’Institut de beauté Diana à Lausanne : soins du visage, épilation, maquillage et regard.', active: 'tarifs.html', body });
}

function histoirePage() {
  const body = `    <section class="story-hero section-pad" aria-labelledby="page-title">
      <div class="section-label reveal"><span>NOTRE HISTOIRE</span><span>UNE ADRESSE AU CŒUR DE LAUSANNE</span></div>
      <div class="story-hero-grid">
        <div><h1 id="page-title" class="reveal">Notre<br><em>histoire.</em></h1><p class="large-copy reveal">Place Saint-François,<br>une porte qui s’ouvre sur une parenthèse.</p></div>
        <div class="story-hero-image reveal"><img src="assets/ritual.jpg" alt="Un instant de détente pendant un soin du visage" width="1600" height="1067" data-parallax="0.06"></div>
      </div>
    </section>
    <section class="chapters section-pad" aria-label="Les chapitres de Diana">
      <article class="chapter reveal"><span class="chapter-num">01</span><div><h2>Une adresse<br><em>au centre.</em></h2><p class="body-copy">Au cœur de Lausanne, à deux pas de l’église Saint-François, Diana a choisi d’installer son institut là où bat le pouls de la ville. Un lieu facile d’accès, entre deux rendez-vous, pour s’offrir une vraie pause sans quitter le centre.</p></div><div class="chapter-image"><div class="image-arch"><img src="assets/soins/l-eclat.svg" alt="" width="800" height="1000" loading="lazy"></div></div></article>
      <article class="chapter chapter-reverse reveal"><span class="chapter-num">02</span><div><h2>Le soin<br><em>par l’écoute.</em></h2><p class="body-copy">Chez Diana, tout commence par une conversation. Comprendre votre peau, vos habitudes, vos envies du moment : c’est ainsi que se construit le soin juste. Pas de protocole imposé, mais une attention sincère portée à chaque personne qui pousse la porte.</p></div><div class="chapter-image"><div class="image-arch"><img src="assets/beauty.jpg" alt="Un geste délicat, quelques gouttes de sérum dans le creux de la main" width="1800" height="2697" loading="lazy"></div></div></article>
      <article class="chapter reveal"><span class="chapter-num">03</span><div><h2>Ambassadrice<br><em>PAYOT Paris.</em></h2><p class="body-copy">Ambassadrice PAYOT Paris, l’institut a choisi une maison qui place le geste au cœur du soin. Rituels visage, soins du corps, épilation à la cire : des protocoles précis, pour une clientèle fidèle qui revient chercher la même qualité d’attention, visite après visite.</p></div><div class="chapter-image"><div class="image-arch"><img src="assets/soins/le-rituel-signature.svg" alt="" width="800" height="1000" loading="lazy"></div></div></article>
    </section>
    <section class="manifesto" aria-label="Notre philosophie"><p class="eyebrow reveal">CE QUI NOUS GUIDE</p><p class="manifesto-text" data-word-reveal>Prendre soin, c’est d’abord prendre le temps.</p><span class="manifesto-star" aria-hidden="true"><svg class="star" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 1.5v21M1.5 12h21M4.6 4.6l14.8 14.8M19.4 4.6 4.6 19.4"/></svg></span></section>
    <section class="values section-pad" aria-labelledby="values-title">
      <div class="section-label reveal"><span>NOS VALEURS</span><span>TROIS MOTS, UNE MANIÈRE DE FAIRE</span></div>
      <h2 id="values-title" class="reveal">Ce qui fait<br><em>Diana.</em></h2>
      <div class="values-grid">
        <article class="value reveal"><span class="value-star" aria-hidden="true"><svg class="star" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 1.5v21M1.5 12h21M4.6 4.6l14.8 14.8M19.4 4.6 4.6 19.4"/></svg></span><h3>L’écoute</h3><p class="body-copy">Chaque soin commence par un échange. Vos envies, votre peau, votre rythme guident nos gestes.</p></article>
        <article class="value reveal"><span class="value-star" aria-hidden="true"><svg class="star" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 1.5v21M1.5 12h21M4.6 4.6l14.8 14.8M19.4 4.6 4.6 19.4"/></svg></span><h3>La précision</h3><p class="body-copy">Une ligne de sourcils, une épilation nette, un teint lumineux : la beauté se joue dans les détails.</p></article>
        <article class="value reveal"><span class="value-star" aria-hidden="true"><svg class="star" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 1.5v21M1.5 12h21M4.6 4.6l14.8 14.8M19.4 4.6 4.6 19.4"/></svg></span><h3>La douceur</h3><p class="body-copy">Un lieu calme, des gestes délicats et des produits choisis pour respecter la peau.</p></article>
      </div>
    </section>
${ctaBand('')}`;
  return layout({ title: 'Notre histoire', description: 'L’histoire de l’Institut de beauté Diana, place Saint-François à Lausanne : une adresse de proximité, des soins guidés par l’écoute.', active: 'histoire.html', body });
}

function contactPage() {
  const faq = [
    ['Comment prendre rendez-vous ?', `En ligne, depuis la page Réserver, ou par téléphone au ${PHONE}. Les soins se font uniquement sur rendez-vous.`],
    ['Combien de temps à l’avance réserver ?', 'Quelques jours suffisent en général. Pour un maquillage de mariée ou un événement, pensez à réserver plusieurs semaines avant pour prévoir l’essai.'],
    ['Comment préparer une épilation ?', 'Laissez repousser les poils d’environ 5 mm, évitez l’exposition au soleil et les gommages juste avant et juste après la séance.'],
    ['Quels avantages à l’institut ?', 'Le bilan de peau est offert, les produits PAYOT bénéficient de 10 % de remise le jour de votre soin, et le paiement en 3× sans frais est possible dès CHF 500.'],
  ];
  const body = `    <section class="contact contact-page section-pad" aria-labelledby="page-title"><div class="section-label reveal"><span>CONTACT</span><span>ON SE RETROUVE À SAINT-FRANÇOIS ?</span></div><div class="contact-grid"><div class="contact-lead"><p class="eyebrow reveal">AU CŒUR DE LAUSANNE</p><h1 id="page-title" class="reveal">Et si vous<br>preniez <em>le temps ?</em></h1><a class="contact-phone reveal" href="${TEL}">${PHONE} <span aria-hidden="true">↗</span></a><p class="body-copy reveal">Pour un conseil, les tarifs ou un rendez-vous,<br>un simple appel suffit.</p></div><div class="address-card reveal"><div class="address-mark" aria-hidden="true">d.</div><p class="eyebrow">INSTITUT DE BEAUTÉ DIANA</p><address>Place Saint-François 6<br>1003 Lausanne, Suisse</address><a class="text-link" href="${MAPS}" target="_blank" rel="noopener noreferrer">Voir l’itinéraire <span aria-hidden="true">↗</span></a><div class="address-divider"></div><p class="address-foot">Une adresse en plein centre-ville.<br>Contactez l’institut pour connaître les horaires<br>et les disponibilités.</p></div></div></section>
    <section class="infos section-pad" aria-label="Informations pratiques"><div class="infos-grid">
      <article class="info reveal"><span class="treatment-number">01</span><h2>Horaires</h2><p class="body-copy">Sur rendez-vous uniquement. Les créneaux disponibles s’affichent en direct sur la <a class="inline-link" href="reserver.html">page Réserver</a>.</p></article>
      <article class="info reveal"><span class="treatment-number">02</span><h2>Accès</h2><p class="body-copy">En plein centre, place Saint-François. Bus tl, arrêt « St-François », et métro m2 à quelques minutes à pied.</p></article>
      <article class="info reveal"><span class="treatment-number">03</span><h2>Annulation</h2><p class="body-copy">Un empêchement ? Merci de prévenir l’institut au moins 48 h avant votre rendez-vous. Passé ce délai, le soin est dû.</p></article>
    </div></section>
    <section class="faq section-pad" aria-labelledby="faq-title"><div class="section-label reveal"><span>QUESTIONS FRÉQUENTES</span><span>AVANT VOTRE VISITE</span></div><div class="faq-grid"><h2 id="faq-title" class="reveal">Bon à<br><em>savoir.</em></h2><div class="faq-list">${faq.map(([q, a], i) => `<article class="faq-item reveal"><h3><button aria-expanded="false" aria-controls="faq-${i}"><span class="treatment-number">${pad(i + 1)}</span><span>${esc(q)}</span><span class="treatment-plus" aria-hidden="true">+</span></button></h3><div class="treatment-detail" id="faq-${i}" inert><div><p>${esc(a)}</p></div></div></article>`).join('')}</div></div></section>`;
  return layout({ title: 'Contact', description: 'Contactez l’Institut de beauté Diana, Place Saint-François 6, 1003 Lausanne. Téléphone 021 323 94 43.', active: 'contact.html', body });
}

const STAR = '<svg class="star" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 1.5v21M1.5 12h21M4.6 4.6l14.8 14.8M19.4 4.6 4.6 19.4"/></svg>';
function perksBand() {
  const perks = [['Bilan de peau offert', 'À chaque rendez-vous, pour choisir le soin juste.'], ['Ambassadrice PAYOT Paris', 'Des rituels et des produits d’exception.'], ['−10 % sur les produits PAYOT', 'Le jour de votre soin, pour prolonger les effets.'], ['Paiement en 3× sans frais', 'Dès CHF 500, pour vos cures et vos forfaits.']];
  return `    <section class="perks" aria-label="Les avantages de l’institut"><ul>${perks.map(([t, d]) => `<li class="reveal"><span class="perk-icon">${STAR}</span><strong>${t}</strong><span>${d}</span></li>`).join('')}</ul></section>`;
}
function offerBand(base) {
  return `    <section class="offer-band section-pad" aria-labelledby="offer-band-title"><div class="offer-band-inner reveal"><div class="offer-band-copy"><p class="eyebrow">OFFRE EXCEPTIONNELLE · AMBASSADRICE PAYOT PARIS</p><h2 id="offer-band-title">6 soins achetés,<br><em>CHF 150.– offerts.</em></h2><p class="body-copy">Pour l’achat de 6 soins à CHF 150.– (soit CHF 900.–), l’institut vous offre CHF 150.– en produits personnalisés PAYOT. Diagnostic offert, routine sur mesure, visage &amp; corps.</p></div><div class="offer-band-cta"><p class="offer-band-price"><small>CHF</small> 150.–<span>en produits offerts</span></p><a class="book-button" href="${base}reserver.html">Profiter de l’offre <span aria-hidden="true">↗</span></a><button class="text-link offer-band-more" type="button" data-open-offer>Voir le détail de l’offre <span aria-hidden="true">↗</span></button></div></div></section>`;
}
function designsPage() {
  const designs = [
    ['original', 'Bordeaux', 'L’original : crème et bordeaux, titres Italiana, arches.', '#f5f1e9', '#53212e'],
    ['moderne', 'Moderne', 'Noir et blanc, titres linéaires, angles droits, photos en noir et blanc.', '#ffffff', '#0b0b0b'],
    ['sauge', 'Sauge', 'Vert sauge et lin, esprit nature et douceur.', '#f2f0e8', '#3e5141'],
    ['nuit', 'Nuit dorée', 'Fond sombre et or, esprit luxe, rappel de l’affiche de l’offre.', '#15130f', '#c9a45c'],
  ];
  const body = `${pageHero('PRÉSENTATION', 'PAGE INTERNE · NON RÉFÉRENCÉE', 'Choisir le<br><em>design.</em>', 'Cliquez sur un design : tout le site s’affiche avec ses couleurs.<br>Le choix est mémorisé sur cet appareil.')}
    <section class="designs section-pad" aria-label="Designs"><div class="designs-grid">${designs.map(([id, name, desc, a, b]) => `<a class="design-card design-${id}" href="index.html?design=${id}"><span class="design-preview" aria-hidden="true"><span></span><span></span></span><strong>${name}</strong><span>${desc}</span><span class="text-link">Voir le site en ${name} <span aria-hidden="true">↗</span></span></a>`).join('')}</div></section>`;
  return layout({ title: 'Designs', description: 'Présentation des designs du site.', active: '', body, robots: 'noindex,nofollow' });
}
function ctaBand(base) {
  return `    <section class="pause pause-small" aria-labelledby="cta-title"><div class="pause-image"><img src="${base}assets/ritual.jpg" alt="" width="1600" height="1067" loading="lazy" data-parallax="0.09"></div><div class="pause-overlay"></div><div class="pause-content"><p class="eyebrow reveal">METTRE LE QUOTIDIEN SUR PAUSE.</p><h2 id="cta-title" class="reveal">Ici, le temps<br>vous <em>appartient.</em></h2><a class="light-link reveal" href="${base}reserver.html">Réserver mon soin <span aria-hidden="true">↗</span></a></div><span class="pause-caption">DIANA · LAUSANNE</span></section>`;
}

function reserverPage() {
  const data = JSON.stringify({ categories: categories.map(c => ({ id: c.id, name: c.name })), soins: soins.map(s => ({ slug: s.slug, cat: s.cat, name: s.name, showDuration: s.showDuration !== false, options: s.options })) }).replace(/</g, '\\u003c');
  const optgroups = categories.map(c => `<optgroup label="${esc(c.name)}">${soins.filter(s => s.cat === c.id).map(s => `<option value="${s.slug}">${esc(s.name)}</option>`).join('')}</optgroup>`).join('');
  const body = `    <section class="booking section-pad" aria-labelledby="page-title">
      <div class="section-label reveal"><span>RÉSERVER — EN LIGNE</span><span>SUR RENDEZ-VOUS UNIQUEMENT</span></div>
      <div class="page-hero-grid booking-intro"><h1 id="page-title" class="reveal">Réserver<br>votre <em>instant.</em></h1><p class="body-copy reveal">Choisissez votre soin, le jour puis l’heure :<br>votre rendez-vous est enregistré immédiatement.<br>Une question ? <a class="inline-link" href="${TEL}">${PHONE}</a></p></div>
      <p class="booking-offline" id="booking-offline" role="alert" hidden>La réservation en ligne est momentanément indisponible. Appelez l’institut au <a href="${TEL}">${PHONE}</a> : l’équipe vous propose un créneau.</p>
      <form class="booking-grid" id="booking-form" novalidate>
        <div class="booking-steps">
          <fieldset class="booking-step"><legend><span class="treatment-number">01</span>Votre soin</legend>
            <div class="field-row">
              <div class="field"><label for="b-soin">Soin</label><div class="select-wrap"><select id="b-soin" name="soin">${optgroups}</select></div></div>
              <div class="field"><label for="b-f">Formule</label><div class="select-wrap"><select id="b-f" name="f"></select></div></div>
            </div>
          </fieldset>
          <fieldset class="booking-step"><legend><span class="treatment-number">02</span>Le jour</legend>
            <div class="calendar" id="calendar">
              <div class="calendar-head"><button type="button" class="cal-nav" id="cal-prev" aria-label="Mois précédent">←</button><p class="calendar-title" id="cal-title" aria-live="polite"></p><button type="button" class="cal-nav" id="cal-next" aria-label="Mois suivant">→</button></div>
              <div class="calendar-days" aria-hidden="true"><span>lun</span><span>mar</span><span>mer</span><span>jeu</span><span>ven</span><span>sam</span><span>dim</span></div>
              <div class="calendar-grid" id="cal-grid" role="group" aria-label="Jours du mois"></div>
              <p class="calendar-legend"><span class="dot dot-free"></span>Disponible <span class="dot dot-off"></span>Complet ou fermé</p>
            </div>
          </fieldset>
          <fieldset class="booking-step"><legend><span class="treatment-number">03</span>L’heure</legend>
            <p class="slots-hint" id="slots-hint" aria-live="polite">Choisissez d’abord un jour dans le calendrier.</p>
            <div class="slots" id="slots" role="group" aria-label="Horaires disponibles"></div>
          </fieldset>
          <fieldset class="booking-step"><legend><span class="treatment-number">04</span>Vos coordonnées</legend>
            <div class="field-row">
              <div class="field"><label for="b-name">Prénom et nom *</label><input id="b-name" name="name" autocomplete="name" maxlength="80" required></div>
              <div class="field"><label for="b-phone">Téléphone *</label><input id="b-phone" name="phone" type="tel" autocomplete="tel" maxlength="25" required></div>
            </div>
            <div class="field"><label for="b-email">E-mail <span class="optional">(facultatif)</span></label><input id="b-email" name="email" type="email" autocomplete="email" maxlength="254"></div>
            <div class="field"><label for="b-note">Un mot pour l’institut <span class="optional">(facultatif)</span></label><textarea id="b-note" name="note" rows="3" maxlength="500" placeholder="Peau sensible, allergie, première visite…"></textarea></div>
            <div class="hp" aria-hidden="true"><label for="b-website">Ne pas remplir</label><input id="b-website" name="website" tabindex="-1" autocomplete="off"></div>
            <label class="check"><input type="checkbox" name="accept" id="b-accept" required><span>J’ai noté que toute annulation doit se faire au moins 48 h avant le rendez-vous, sinon le soin est dû.</span></label>
          </fieldset>
        </div>
        <aside class="booking-summary" aria-labelledby="summary-title">
          <div class="address-mark" aria-hidden="true">d.</div>
          <p class="eyebrow" id="summary-title">VOTRE RENDEZ-VOUS</p>
          <dl class="summary-list">
            <div><dt>Soin</dt><dd id="s-soin">—</dd></div>
            <div><dt>Formule</dt><dd id="s-f">—</dd></div>
            <div><dt>Date</dt><dd id="s-day">—</dd></div>
            <div><dt>Heure</dt><dd id="s-time">—</dd></div>
          </dl>
          <p class="summary-price"><small>CHF</small> <span id="s-price">—</span></p>
          <p class="form-error" id="booking-error" role="alert"></p>
          <button class="book-button" type="submit" id="booking-submit">Confirmer la réservation <span aria-hidden="true">↗</span></button>
          <ul class="summary-notes">${notes.slice(0, 2).concat(notes[3]).map(n => `<li><svg class="star" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 1.5v21M1.5 12h21M4.6 4.6l14.8 14.8M19.4 4.6 4.6 19.4"/></svg>${esc(n)}</li>`).join('')}</ul>
          <p class="summary-address">Place Saint-François 6, 1003 Lausanne</p>
        </aside>
      </form>
      <div class="booking-success" id="booking-success" tabindex="-1" hidden>
        <span class="value-star" aria-hidden="true"><svg class="star" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 1.5v21M1.5 12h21M4.6 4.6l14.8 14.8M19.4 4.6 4.6 19.4"/></svg></span>
        <p class="eyebrow">RÉSERVATION ENREGISTRÉE</p>
        <h2>Merci, à très<br><em>bientôt.</em></h2>
        <p class="large-copy" id="success-text"></p>
        <p class="body-copy">Référence : <strong id="success-ref"></strong>. Gardez-la pour toute modification.<br>Un empêchement ? Appelez le <a class="inline-link" href="${TEL}">${PHONE}</a> au moins 48 h avant.</p>
        <div class="success-links"><a class="round-link" href="index.html"><span class="round-arrow" aria-hidden="true">↗</span><span>Retour à l’accueil</span></a><a class="text-link" href="https://www.google.com/maps/search/?api=1&amp;query=Institut+de+beaut%C3%A9+Diana+Place+Saint-Fran%C3%A7ois+6+1003+Lausanne" target="_blank" rel="noopener noreferrer">Voir l’itinéraire <span aria-hidden="true">↗</span></a></div>
      </div>
    </section>
    <script type="application/json" id="services-json">${data}</script>`;
  return layout({ title: 'Réserver', description: 'Réservez en ligne votre soin à l’Institut de beauté Diana, place Saint-François à Lausanne.', active: 'reserver.html', body, scripts: ['booking.js'] });
}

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
      <a class="brand" href="../index.html" aria-label="Diana, retour au site"><span>diana<span class="brand-dot">.</span></span><small>INSTITUT DE BEAUTÉ</small></a>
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
    <a class="brand" href="../index.html" aria-label="Voir le site"><span>diana<span class="brand-dot">.</span></span><small>ESPACE INSTITUT</small></a>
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

// Bloc « soins à la une » pour l’accueil (inséré entre les marqueurs)
function homeFeatured() {
  const picks = ['l-eclat', 'la-parenthese-recuperatrice', 'instants-particuliers'].map(sl => soins.find(s => s.slug === sl));
  return `<section class="featured section-pad" aria-labelledby="featured-title"><div class="section-label reveal"><span>03 — LA CARTE</span><span>UN SOIN, PLUSIEURS FORMULES</span></div><div class="treatments-heading"><h2 id="featured-title" class="reveal">Choisir<br>son <em>instant.</em></h2><a class="round-link reveal" href="soins.html"><span class="round-arrow" aria-hidden="true">↗</span><span>Voir tous les soins</span></a></div><div class="soin-grid">${picks.map(s => soinCard(s, '', soins.indexOf(s), 'h')).join('\n')}</div></section>`;
}

// ---------------------------------------------------------------- Écriture
await mkdir(new URL('soins/', DIST), { recursive: true });
await mkdir(new URL('assets/soins/', DIST), { recursive: true });
for (const s of soins) {
  await writeFile(new URL(`assets/soins/${s.slug}.svg`, DIST), art(s.motif, s.cat));
  await writeFile(new URL(`soins/${s.slug}.html`, DIST), soinPage(s));
}
await writeFile(new URL('soins.html', DIST), soinsPage());
await writeFile(new URL('tarifs.html', DIST), tarifsPage());
await writeFile(new URL('histoire.html', DIST), histoirePage());
await writeFile(new URL('contact.html', DIST), contactPage());
await writeFile(new URL('reserver.html', DIST), reserverPage());
await writeFile(new URL('designs.html', DIST), designsPage());
await mkdir(new URL('admin/', DIST), { recursive: true });
await writeFile(new URL('admin/login.html', DIST), adminLogin());
await writeFile(new URL('admin/index.html', DIST), adminDashboard());

// Accueil : remplace le bloc entre les marqueurs
const indexUrl = new URL('index.html', DIST);
const index = await readFile(indexUrl, 'utf8');
const re = /<!-- featured:start -->[\s\S]*?<!-- featured:end -->/;
// … et met à jour le numéro de version des fichiers CSS / JS
const versioned = index.replace(/(href|src)="(style\.css|app\.js|theme\.js)(\?v=\w+)?"/g, (m, attr, f) => `${attr}="${asset('', f)}"`);
await writeFile(indexUrl, re.test(versioned) ? versioned.replace(re, `<!-- featured:start -->\n    ${homeFeatured()}\n    <!-- featured:end -->`) : versioned);
console.log(`OK : ${soins.length} soins, ${soins.length + 4} pages et ${soins.length} illustrations générées.`);
