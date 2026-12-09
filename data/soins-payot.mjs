// =====================================================================
//  PAGE « SOINS PAYOT » — soins du visage
//  Source : livret de l’institut « Détails blanc et or · Visage », pages 1 et 2.
//  Retirés à la demande de la cliente : La Jeunesse – Pro-âge,
//  Le Masculin, L’Expert Facialiste.
//
//  Modifiez ce fichier puis lancez « node build.mjs ».
//    minutes : durée affichée (null = pas de durée)
//    price   : prix en CHF ; priceMax pour une fourchette (« CHF 35.– à 55.– »)
// =====================================================================

export const soinsPayot = [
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
