// =====================================================================
//  SOINS DE L’INSTITUT DIANA — une seule liste pour tout le site :
//  pages « Soins PAYOT » et « Épilation », réservation en ligne
//  (calendrier) et espace de la gérante.
//
//  Modifiez ce fichier, lancez « node build.mjs » puis redémarrez
//  le serveur (server.mjs).
//
//  Soins PAYOT : livret « Détails blanc et or · Visage », pages 1 et 2.
//    Retirés à la demande de la cliente : La Jeunesse, Le Masculin,
//    L’Expert Facialiste.
//  Épilation : liste de prix, page 3 (sans « Dos / Torse »).
//
//  minutes : durée bloquée dans l’agenda ; price : prix en CHF.
//  showDuration:false → la durée n’est pas affichée au public
//  (épilation : la liste n’indique pas de durée — à ajuster si besoin).
// =====================================================================

export const categories = [
  { id: 'visage', name: 'Soins PAYOT', page: 'soins-payot.html' },
  { id: 'epilation', name: 'Épilation', page: 'epilation.html' },
];

export const notes = [
  'Bilan de peau offert',
  'Sur rendez-vous uniquement',
  'Annulation 48 h avant, sinon soin dû',
];

// Identifiant d’adresse (slug) à partir du nom : « L’Éclat – My PAYOT » → « l-eclat-my-payot »
const slugify = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const one = (label, minutes, price) => [{ label, minutes, price }];

// ------------------------------------------------------------ SOINS PAYOT
const PAYOT = [
  { name: 'La Pause PAYOT', minutes: 30, price: 95,
    text: 'Soin express coup d’éclat. Nettoyage doux, gommage léger, masque éclat et crème de jour. Idéal entre deux rendez-vous, avant un événement, pour une peau fraîche et lumineuse en 30 minutes.' },
  { name: 'Gym Beauté Signature – 42 mouvements', minutes: 30, price: 110,
    text: 'Le soin signature PAYOT. 42 mouvements de modelage facial qui stimulent, drainent et raffermissent. Visage repulpé, traits défatigués, teint lumineux. Notre soin best-seller.' },
  { name: 'Gym Beauté Active', minutes: 30, price: 110,
    text: 'Version plus tonique. Mouvements plus appuyés pour stimuler la circulation, raffermir l’ovale du visage et donner un effet lifting immédiat. Pour les peaux qui manquent de tonicité.' },
  { name: 'L’Essentielle – Sur mesure', minutes: 60, price: 165,
    text: 'Soin de base personnalisé. Bilan de peau, nettoyage profond, gommage, extraction si besoin, masque adapté, modelage visage, décolleté et épaules, crème de fin. Pour tous types de peau.' },
  { name: 'L’Éclat – My PAYOT', minutes: 75, price: 195,
    text: 'Pour les teints ternes, fatigués, stressés. Double nettoyage, gommage aux acides de fruits, masque vitamine C, modelage éclat, sérum My PAYOT. Teint frais, lumineux, uniforme.' },
  { name: 'La Fraîcheur – Hydra 24+', minutes: 75, price: 195,
    text: 'Pour les peaux déshydratées qui tiraillent. Hydratation intense avec acide hyaluronique. Masque hydratant infusé, sérum Hydra 24+, modelage frais. Peau rebondie, souple, confortable.' },
  { name: 'La Pureté – Pâte Grise', minutes: 75, price: 195,
    text: 'Pour peaux mixtes à grasses, imperfections, brillances. Nettoyage purifiant Pâte Grise, gommage, extraction, masque purifiant, modelage drainant. Pores resserrés, peau nette, matifiée.' },
  { name: 'La Douceur – Peaux sensibles', minutes: 75, price: 195,
    text: 'Pour peaux sensibles, réactives, qui rougissent. Soin tout doux, masque apaisant, modelage très léger, produits calmants. Peau apaisée, rougeurs atténuées, confort immédiat.' },
  { name: 'La Générosité – Nourrissant', minutes: 75, price: 195,
    text: 'Pour peaux sèches qui manquent de confort. Huiles nourrissantes, masque crème riche, modelage enveloppant. Peau nourrie, douce, protégée, plus de tiraillements.' },
  { name: 'La Finesse – LISSE', minutes: 75, price: 210,
    text: 'Pour premières rides, ridules, grain de peau irrégulier. Soin lissant avec peeling doux, sérum LISSE, masque lissant, modelage anti-rides. Peau plus lisse, plus fine, rides atténuées.' },
  { name: 'La Fermeté – ROSELIFT', minutes: 75, price: 220,
    text: 'Pour relâchement, perte de fermeté, ovale flou. Soin raffermissant à la rose, modelage tenseur ROSELIFT, masque liftant. Visage plus ferme, contours redessinés, effet liftant visible.' },
  { name: 'Le Suprême PAYOT', minutes: 90, price: 280,
    text: 'Soin luxe visage de 90 minutes. Rituel complet : double nettoyage, gommage, masque collagène, modelage long visage, décolleté, bras et crâne, sérums haut de gamme. Une expérience totale.' },
  { name: 'Le Prestige PAYOT', minutes: 90, price: 320,
    text: 'Encore plus haut de gamme. Produits PAYOT les plus concentrés, modelage expert de 45 minutes, masque or ou collagène infusé, rituel des mains et des pieds. Le soin des grandes occasions.' },
  { name: 'Le Rituel Signature – Visage + Corps', minutes: 120, price: 390,
    text: 'Deux heures de soin complet : 60 minutes visage sur mesure et 60 minutes corps relaxant. Le soin à offrir, le soin pour se ressourcer totalement.' },
  { name: 'Instants particuliers', minutes: 15, price: 35, priceMax: 55,
    text: 'À ajouter à n’importe quel soin : patchs yeux, modelage du crâne, mains, pieds, rouleau de quartz (CHF 35.–), geste expert belle peau (CHF 45.–), masque collagène infusé (CHF 55.–).' },
];

// Instants particuliers : une formule par instant (prix de 35 à 55)
const INSTANTS = [
  ['Patchs stimulants yeux', 35], ['Modelage relaxant du crâne', 35], ['Gestuelle délassante des mains', 35],
  ['Gestuelle réconfortante des pieds', 35], ['Rouleau de quartz raffermissant', 35], ['Geste expert belle peau', 45], ['Masque collagène infusé', 55],
];

// ------------------------------------------------------------ ÉPILATION (à la cire)
const EPILATION = [
  ['Sourcils', 15, 30],
  ['Lèvre supérieure', 15, 25],
  ['Menton', 15, 25],
  ['Lèvre + Menton + Sourcils', 30, 65],
  ['Aisselles', 15, 35],
  ['Bikini simple', 15, 45],
  ['Bikini brésilien', 30, 55],
  ['Bikini intégral', 30, 75],
  ['Demi-jambes', 30, 65],
  ['Jambes complètes', 45, 95],
  ['Bras complets', 30, 65],
  ['Avant-bras', 30, 45],
  ['Ventre', 15, 30],
];

export const soins = [
  ...PAYOT.map(s => ({
    slug: slugify(s.name), cat: 'visage', name: s.name, text: s.text,
    options: s.name === 'Instants particuliers' ? INSTANTS.map(([label, price]) => ({ label, minutes: 15, price })) : one(`Soin ${s.minutes} min`, s.minutes, s.price),
  })),
  ...EPILATION.map(([name, minutes, price]) => ({ slug: 'epilation-' + slugify(name), cat: 'epilation', name, showDuration: false, options: one('Épilation à la cire', minutes, price) })),
];

// ------------------------------------------------------------ AGENDA
//  Horaires d’ouverture utilisés pour proposer les créneaux en ligne.
//  ⚠ À confirmer par l’institut. 0 = dimanche … 6 = samedi. null = fermé.
export const agenda = {
  hours: {
    0: null,
    1: null,
    2: ['09:00', '18:30'],
    3: ['09:00', '18:30'],
    4: ['09:00', '20:00'],
    5: ['09:00', '18:30'],
    6: ['09:00', '16:00'],
  },
  slotStep: 15,          // pas des créneaux proposés (minutes)
  bufferMinutes: 10,     // temps de préparation entre deux rendez-vous
  minNoticeHours: 12,    // délai minimum avant un rendez-vous en ligne
  maxDaysAhead: 90,      // réservation possible jusqu’à J+90
};
