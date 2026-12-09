// =====================================================================
//  CARTE DES SOINS — INSTITUT DIANA · AMBASSADRICE PAYOT PARIS
//  Source : liste de prix « haut de gamme » de l’institut (3 pages).
//
//  Modifiez ce fichier puis lancez « node build.mjs » pour régénérer
//  les pages du site. Le serveur de réservation lit aussi ce fichier
//  (redémarrez-le après une modification).
//
//  options : les formules d’un même soin (zone, variante…). Elles
//  apparaissent dans la liste déroulante du bloc et de la page du soin.
//    minutes : durée réservée dans l’agenda
//    price   : prix en CHF
//  showDuration:false → la durée n’est pas affichée au public
//  (épilations : la carte n’indique pas de durée, celle-ci ne sert
//  qu’à bloquer le créneau dans l’agenda — à ajuster si besoin).
// =====================================================================

export const categories = [
  { id: 'visage', name: 'Visage · Rituels PAYOT', intro: 'Les rituels PAYOT, du soin express au rituel signature.' },
  { id: 'instants', name: 'Instants particuliers', intro: 'Quinze minutes en plus, à ajouter à votre soin.' },
  { id: 'corps', name: 'Corps · Rituels PAYOT', intro: 'Délasser, récupérer, rééquilibrer.' },
  { id: 'epilation', name: 'Épilation · À la cire uniquement', intro: 'Zone par zone, à la cire.' },
];

export const notes = [
  'Bilan de peau offert',
  'Sur rendez-vous uniquement',
  'Annulation 48 h avant, sinon soin dû',
  'Produits PAYOT : 10 % offerts le jour de votre soin',
  'Paiement en 3× sans frais dès CHF 500',
];

const one = (label, minutes, price) => [{ label, minutes, price }];

export const soins = [
  // ------------------------------------------------------------ VISAGE
  { slug: 'la-pause-payot', cat: 'visage', motif: 'hourglass', name: 'La Pause PAYOT',
    need: 'Peu de temps',
    tagline: 'Pour un coup d’éclat en 30 minutes.',
    short: 'Nettoyage, masque et hydratation : l’essentiel pour une peau nette, entre deux rendez-vous.',
    description: ['Le soin express de l’institut : nettoyage, masque adapté à votre peau et hydratation. Idéal pendant une pause au centre-ville ou avant un événement.'],
    steps: ['Bilan de peau', 'Nettoyage', 'Masque adapté', 'Hydratation et finition'],
    forWho: 'Toutes les peaux, pour les agendas chargés.',
    options: one('Soin 30 min', 30, 95) },
  { slug: 'gym-beaute-signature', cat: 'visage', motif: 'gym', name: 'Gym Beauté Signature – 42 mouvements',
    need: 'Traits fatigués',
    tagline: 'Pour des traits fatigués.',
    short: 'Le modelage signature PAYOT en 42 mouvements, pour tonifier le visage et défatiguer les traits.',
    description: ['La méthode du Dr Nadia Payot : 42 mouvements manuels précis qui tonifient et défatiguent le visage. Le teint retrouve de la vitalité en 30 minutes.'],
    steps: ['Bilan de peau', 'Nettoyage', 'Gym Beauté en 42 mouvements', 'Soin de finition'],
    forWho: 'Toutes les peaux, en particulier les traits fatigués.',
    options: one('Soin 30 min', 30, 110) },
  { slug: 'gym-beaute-active', cat: 'visage', motif: 'spiral', name: 'Gym Beauté Active',
    tagline: 'Pour un effet coup de fouet.',
    short: 'Un modelage rythmé et tonique pour réveiller un visage terne ou fatigué.',
    description: ['Une version dynamique de la Gym Beauté : des gestes rapides qui relancent la micro-circulation et redonnent du ressort à la peau.'],
    steps: ['Bilan de peau', 'Nettoyage', 'Modelage Gym Beauté actif', 'Soin de finition'],
    forWho: 'Peaux ternes ou fatiguées, envie d’un effet coup de fouet.',
    options: one('Soin 30 min', 30, 110) },
  { slug: 'l-essentielle', cat: 'visage', motif: 'petals', name: 'L’Essentielle – Sur mesure',
    need: 'Premier rendez-vous',
    tagline: 'Pour une première visite ou une peau qui change.',
    short: 'Le soin sur mesure : protocole et produits choisis après le bilan de votre peau.',
    description: ['Après le bilan, le protocole et les produits PAYOT sont choisis selon les besoins de votre peau du jour. Le soin idéal pour découvrir l’institut.'],
    steps: ['Bilan de peau offert', 'Nettoyage et exfoliation', 'Masque et modelage adaptés', 'Soin de finition et conseils'],
    forWho: 'Toutes les peaux, et pour un premier rendez-vous.',
    options: one('Soin 60 min', 60, 165) },
  { slug: 'l-eclat', cat: 'visage', motif: 'sun', name: 'L’Éclat – My PAYOT',
    need: 'Teint terne',
    tagline: 'Pour un teint terne ou fatigué.',
    short: 'Un soin vitaminé (gamme My PAYOT) qui ravive la lumière du teint.',
    description: ['Exfoliation douce, masque éclat et Gym Beauté : le teint est unifié, lumineux et visiblement reposé.'],
    steps: ['Bilan de peau', 'Nettoyage et exfoliation', 'Masque éclat', 'Gym Beauté du visage', 'Soin de finition'],
    forWho: 'Teints ternes, fatigués ou stressés.',
    options: one('Soin 75 min', 75, 195) },
  { slug: 'la-fraicheur', cat: 'visage', motif: 'waves', name: 'La Fraîcheur – Hydra 24+',
    need: 'Peau déshydratée',
    tagline: 'Pour une peau qui tire ou manque d’eau.',
    short: 'Un soin désaltérant (gamme Hydra 24+) pour une peau souple et confortable.',
    description: ['Sérum et masque hydratants réhydratent la peau en profondeur. Idéal quand le froid, le chauffage ou le soleil l’ont asséchée.'],
    steps: ['Bilan de peau', 'Nettoyage doux', 'Sérum et masque hydratants', 'Modelage', 'Soin de finition'],
    forWho: 'Peaux déshydratées ou sensibles aux changements de saison.',
    options: one('Soin 75 min', 75, 195) },
  { slug: 'la-purete', cat: 'visage', motif: 'bubbles', name: 'La Pureté – Pâte Grise',
    need: 'Imperfections',
    tagline: 'Pour une peau mixte à grasse, à imperfections.',
    short: 'Un soin purifiant (Pâte Grise) : pores désincrustés, peau nette et matifiée.',
    description: ['Vapeur, extraction minutieuse et masque purifiant à la Pâte Grise PAYOT. Le grain de peau est affiné, le teint matifié.'],
    steps: ['Bilan de peau', 'Nettoyage et vapeur', 'Extraction des impuretés', 'Masque purifiant', 'Soin de finition'],
    forWho: 'Peaux mixtes à grasses, peaux à imperfections.',
    options: one('Soin 75 min', 75, 195) },
  { slug: 'la-douceur', cat: 'visage', motif: 'feather', name: 'La Douceur – Peaux sensibles',
    need: 'Peau sensible',
    tagline: 'Pour une peau sensible ou réactive.',
    short: 'Un soin apaisant qui calme rougeurs et tiraillements.',
    description: ['Nettoyage très doux, masque apaisant et gestes enveloppants. La peau retrouve confort et sérénité.'],
    steps: ['Bilan de peau', 'Nettoyage très doux', 'Masque apaisant', 'Modelage enveloppant', 'Soin de finition'],
    forWho: 'Peaux sensibles, réactives ou sujettes aux rougeurs.',
    options: one('Soin 75 min', 75, 195) },
  { slug: 'la-generosite', cat: 'visage', motif: 'drop', name: 'La Générosité – Nourrissant',
    need: 'Peau sèche',
    tagline: 'Pour une peau sèche, en manque de confort.',
    short: 'Un soin nourrissant et fondant pour une peau souple et satinée.',
    description: ['Textures riches et masque nourrissant protègent et réconfortent les peaux sèches à très sèches.'],
    steps: ['Bilan de peau', 'Nettoyage', 'Masque nourrissant', 'Modelage', 'Soin de finition'],
    forWho: 'Peaux sèches à très sèches.',
    options: one('Soin 75 min', 75, 195) },
  { slug: 'la-finesse', cat: 'visage', motif: 'ribbon', name: 'La Finesse – LISSE',
    need: 'Premières rides',
    tagline: 'Pour les rides et ridules.',
    short: 'Un soin lissant (gamme LISSE) qui cible les rides d’expression.',
    description: ['Sérum et masque lissants, modelage décontractant : les traits sont détendus, la peau visiblement plus lisse.'],
    steps: ['Bilan de peau', 'Nettoyage et exfoliation', 'Sérum et masque lissants', 'Modelage', 'Soin de finition'],
    forWho: 'Premières rides et ridules.',
    options: one('Soin 75 min', 75, 210) },
  { slug: 'la-fermete', cat: 'visage', motif: 'flower', name: 'La Fermeté – ROSELIFT',
    need: 'Perte de fermeté',
    tagline: 'Pour une peau qui perd en fermeté.',
    short: 'Un soin liftant à la rose (ROSELIFT) qui redessine l’ovale du visage.',
    description: ['Modelage liftant et masque raffermissant : la peau paraît plus ferme et l’ovale redessiné.'],
    steps: ['Bilan de peau', 'Nettoyage', 'Modelage liftant', 'Masque raffermissant', 'Soin de finition'],
    forWho: 'Peaux en perte de fermeté.',
    options: one('Soin 75 min', 75, 220) },
  { slug: 'la-jeunesse', cat: 'visage', motif: 'moon', name: 'La Jeunesse – Pro-âge',
    need: 'Peau mature',
    tagline: 'Pour une peau mature.',
    short: 'Le soin global pro-âge : densité, fermeté, rides et éclat.',
    description: ['Sérum ciblé, modelage, masque repulpant et soin du contour des yeux. La peau est repulpée, les traits reposés.'],
    steps: ['Bilan de peau', 'Nettoyage et exfoliation', 'Sérum ciblé et modelage', 'Masque repulpant', 'Soin contour des yeux et finition'],
    forWho: 'Peaux matures.',
    options: one('Soin 75 min', 75, 220) },
  { slug: 'le-supreme-payot', cat: 'visage', motif: 'crown', name: 'Le Suprême PAYOT',
    tagline: 'Pour s’offrir le meilleur de PAYOT.',
    short: 'Un soin d’exception de 90 minutes, complet et enveloppant.',
    description: ['Le meilleur des rituels PAYOT réunis : double nettoyage, Gym Beauté, masque d’exception et soin du contour des yeux.'],
    steps: ['Bilan de peau', 'Double nettoyage et exfoliation', 'Gym Beauté', 'Masque d’exception', 'Soin du contour des yeux', 'Finition'],
    forWho: 'Toutes les peaux, pour s’offrir le meilleur.',
    options: one('Soin 90 min', 90, 280) },
  { slug: 'le-prestige-payot', cat: 'visage', motif: 'diamond', name: 'Le Prestige PAYOT',
    tagline: 'Pour une peau à régénérer en profondeur.',
    short: 'Le plus luxueux des rituels visage PAYOT, aux actifs les plus précieux.',
    description: ['Actifs d’exception et gestes experts pour une peau régénérée et rayonnante. Particulièrement adapté aux peaux matures.'],
    steps: ['Bilan de peau', 'Double nettoyage et exfoliation', 'Sérum et modelage experts', 'Masque prestige', 'Finition'],
    forWho: 'Toutes les peaux, en particulier matures.',
    options: one('Soin 90 min', 90, 320) },
  { slug: 'l-expert-facialiste', cat: 'visage', motif: 'eye', name: 'L’Expert Facialiste',
    tagline: 'Pour une prise en charge complète.',
    short: 'Un soin expert construit sur l’analyse approfondie de votre peau.',
    description: ['Analyse détaillée, techniques manuelles avancées, produits ciblés et conseils de routine : un soin long et entièrement personnalisé.'],
    steps: ['Analyse approfondie de la peau', 'Nettoyage et exfoliation', 'Techniques manuelles expertes', 'Masque ciblé', 'Conseils de routine'],
    forWho: 'Toutes les peaux, pour une prise en charge complète.',
    options: one('Soin 90 min', 90, 340) },
  { slug: 'le-rituel-signature', cat: 'visage', motif: 'lotus', name: 'Le Rituel Signature – Visage + Corps',
    need: 'Offrir un soin',
    tagline: 'Visage et corps, deux heures pour soi.',
    short: 'Le rituel de l’institut : soin complet du visage et du corps.',
    description: ['Un soin du corps puis un soin complet du visage avec Gym Beauté. Le cadeau idéal, à soi ou à quelqu’un de cher.'],
    steps: ['Bilan de peau', 'Soin du corps', 'Soin complet du visage', 'Gym Beauté', 'Temps de détente et finition'],
    forWho: 'Toutes et tous, pour une parenthèse complète.',
    options: one('Rituel 120 min', 120, 390) },

  // ------------------------------------------------------------ INSTANTS PARTICULIERS
  //  simple: true → prestation affichée en ligne (nom, durée, prix), sans page détaillée
  ...[
    ['patchs-stimulants-yeux', 'Patchs stimulants yeux', 35],
    ['modelage-relaxant-du-crane', 'Modelage relaxant du crâne', 35],
    ['gestuelle-delassante-des-mains', 'Gestuelle délassante des mains', 35],
    ['gestuelle-reconfortante-des-pieds', 'Gestuelle réconfortante des pieds', 35],
    ['rouleau-de-quartz-raffermissant', 'Rouleau de quartz raffermissant', 35],
    ['geste-expert-belle-peau', 'Geste expert belle peau', 45],
    ['masque-collagene-infuse', 'Masque collagène infusé', 55],
  ].map(([slug, name, price]) => ({ slug, cat: 'instants', simple: true, name, options: one('15 min', 15, price) })),

  // ------------------------------------------------------------ CORPS
  { slug: 'gym-beaute-corps-intense', cat: 'corps', motif: 'spiral', name: 'Gym Beauté Corps Intense',
    tagline: 'Pour des jambes légères et une peau tonique.',
    short: 'Un modelage tonique du corps inspiré de la Gym Beauté PAYOT.',
    description: ['Des gestes rythmés et profonds relancent la circulation, allègent les jambes et tonifient la peau.'],
    steps: ['Préparation de la peau', 'Modelage tonique du corps', 'Soin de finition'],
    forWho: 'Toutes et tous, jambes lourdes ou envie de tonicité.',
    options: one('Soin 30 min', 30, 110) },
  { slug: 'la-parenthese-recuperatrice', cat: 'corps', motif: 'leaf', name: 'La Parenthèse Récupératrice',
    tagline: 'Pour dénouer les tensions.',
    short: 'Un modelage profond du corps, après l’effort ou une période chargée.',
    description: ['Un modelage enveloppant qui dénoue les tensions musculaires. Idéal pour les sportifs ou en cas de fatigue.'],
    steps: ['Échange sur vos tensions', 'Modelage du corps profond', 'Temps de repos'],
    forWho: 'Sportifs, tensions musculaires, fatigue.',
    options: one('Soin 60 min', 60, 190) },
  { slug: 'l-alignement-des-chakras', cat: 'corps', motif: 'chakra', name: 'L’Alignement des Chakras',
    tagline: 'Pour relâcher le stress.',
    short: 'Un modelage lent et profond du corps, sur les points de tension, pour apaiser le stress.',
    description: ['Respiration guidée, modelage lent et pressions sur les points de tension du corps. Une profonde sensation d’apaisement.'],
    steps: ['Temps de respiration', 'Modelage énergétique du corps', 'Travail des points d’énergie', 'Temps de repos'],
    forWho: 'Stress, fatigue nerveuse, besoin de recentrage.',
    options: one('Soin 75 min', 75, 210) },
  { slug: 'le-sommeil-benefique', cat: 'corps', motif: 'moon', name: 'Le Sommeil Bénéfique',
    tagline: 'Pour mieux dormir.',
    short: 'Un modelage lent du corps et du crâne, idéal en fin de journée.',
    description: ['Des gestes lents et enveloppants, puis un modelage du crâne, pour ralentir le rythme et préparer un sommeil réparateur.'],
    steps: ['Temps de respiration', 'Modelage lent du corps', 'Modelage du crâne', 'Temps de repos'],
    forWho: 'Troubles du sommeil, stress, besoin de lâcher-prise.',
    options: one('Soin 60 min', 60, 210) },

  // ------------------------------------------------------------ ÉPILATION
  //  La liste de prix n’indique pas de durée : celle-ci sert seulement à bloquer l’agenda (à ajuster si besoin).
  ...[
    ['epilation-sourcils', 'Sourcils', 15, 30],
    ['epilation-levre-superieure', 'Lèvre supérieure', 15, 25],
    ['epilation-menton', 'Menton', 15, 25],
    ['epilation-levre-menton-sourcils', 'Lèvre + Menton + Sourcils', 30, 65],
    ['epilation-aisselles', 'Aisselles', 15, 35],
    ['epilation-bikini-simple', 'Bikini simple', 15, 45],
    ['epilation-bikini-bresilien', 'Bikini brésilien', 30, 55],
    ['epilation-bikini-integral', 'Bikini intégral', 30, 75],
    ['epilation-demi-jambes', 'Demi-jambes', 30, 65],
    ['epilation-jambes-completes', 'Jambes complètes', 45, 95],
    ['epilation-bras-complets', 'Bras complets', 30, 65],
    ['epilation-avant-bras', 'Avant-bras', 30, 45],
    ['epilation-dos-torse', 'Dos / Torse', 30, 65],
    ['epilation-ventre', 'Ventre', 15, 30],
  ].map(([slug, name, minutes, price]) => ({ slug, cat: 'epilation', simple: true, showDuration: false, name, options: one('Épilation à la cire', minutes, price) })),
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
