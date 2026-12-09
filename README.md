# Diana — Institut de beauté

Site en français de l’Institut Diana (Lausanne, place Saint-François), ambassadrice PAYOT Paris : plusieurs pages, carte des soins et réservation en ligne avec un espace institut. Aucune dépendance : il faut seulement **Node.js 22 ou plus récent** (la base SQLite est intégrée à Node).

## Démarrer

```
node admin.mjs      # 1re fois : créer l’identifiant et le mot de passe de l’espace institut
node server.mjs     # lance le site sur http://127.0.0.1:4173
```

Sous Windows, double-cliquez sur `CREER COMPTE ADMIN.cmd` (une seule fois), puis sur `OUVRIR LE SITE.cmd`.

- Site : http://127.0.0.1:4173
- Espace institut (agenda des réservations) : http://127.0.0.1:4173/admin/

## Pages

| Page | Fichier |
| --- | --- |
| Accueil : l’institut, la fondatrice, bouton Rendez-vous (aucun soin, aucune offre) | `dist/index.html` |
| Les soins : rituels visage et corps en cartes, instants particuliers et épilation en lignes de prix | `dist/soins.html` |
| Une page par rituel visage / corps (20) | `dist/soins/*.html` |
| Tarifs | `dist/tarifs.html` |
| Contact, accès, questions fréquentes | `dist/contact.html` |
| Prendre rendez-vous : soin, formule, calendrier, heure, coordonnées | `dist/reserver.html` |
| Connexion et agenda de l’institut | `dist/admin/` |

`histoire.html` redirige vers l’accueil (son contenu y est désormais).

## Page « Soins PAYOT »

`dist/soins-payot.html` (menu « Soins PAYOT ») : les soins du visage du livret de l’institut, avec durée, prix et description. Texte et prix dans **`data/soins-payot.mjs`** (puis `node build.mjs`). Retirés à la demande de la cliente : La Jeunesse, Le Masculin, L’Expert Facialiste.

## Page « Épilation »

`dist/epilation.html` (menu « Épilation ») : les 14 zones et leurs prix, repris de la liste de prix (page 3). Prix dans la catégorie `epilation` de **`data/soins.mjs`** (puis `node build.mjs`).

## Carte des soins : retirée pour l’instant

À la demande de la cliente, le site ne montre actuellement **aucun soin ni prix** : il reste l’accueil, le contact et une page « Prendre rendez-vous » par téléphone. Les pages Soins et Tarifs renvoient vers l’accueil, les fiches de soin ne sont plus générées et la réservation en ligne est désactivée (l’espace institut reste disponible).

Rien n’est perdu : la carte complète reste dans `data/soins.mjs`. Pour tout remettre en ligne (pages Soins, Tarifs, fiches, réservation en ligne), passer `CARTE_EN_LIGNE` à `true` en haut de la partie « Gabarit commun » de `build.mjs`, puis lancer `node build.mjs`.

## Design (version 2 — épurée, vert opaline)

- Couleurs : vert opaline (`--opaline` #b5d3c6, fonds `--opaline-soft`, boutons `--deep` #4a7566) sur fond blanc cassé. Tout est en haut de `dist/style.css` (`:root`).
- Deux polices : Italiana (titres) et DM Sans (texte). **Tous les prix** utilisent la même classe `.price` (DM Sans, chiffres alignés), au format « CHF 95.– ».
- Une seule action par page : « Prendre rendez-vous » (en-tête, bas de chaque page, barre fixe sur mobile).
- Plus de sélecteur de design ni de fenêtre « offre » : l’offre « 6 soins achetés » n’apparaît plus qu’en une ligne sur la page Tarifs.
- La carte suit exactement la liste de prix de l’institut (3 pages) : mêmes noms, même ordre (Visage, Instants particuliers, Corps, Épilation). Chaque instant et chaque zone d’épilation est une prestation à part (`simple: true` dans `data/soins.mjs` : une ligne nom · durée · prix, sans fiche). Le soin « Le Masculin » a été retiré à la demande de la cliente.

⚠ **À fournir par l’institut** : le texte « La fondatrice » de l’accueil est une proposition (nom relevé dans l’annuaire : Daniela Diana) et la photo est une image d’ambiance. Remplacer `assets/beauty.jpg` dans le bloc `#fondatrice` de `homePage()` (`build.mjs`) par un vrai portrait.

## Ancienne version (sauvegarde)

La version précédente (bordeaux, 5 designs, accueil complet) est conservée telle quelle dans **`dist/version-precedente/`** : elle reste consultable à l’adresse `…/version-precedente/index.html` (non référencée par les moteurs de recherche). Le code source correspondant est le commit `4891a63` de l’historique Git.

## Modifier les soins, les prix ou les horaires

Tout est dans **`data/soins.mjs`** : catégories, soins, formules (libellé, durée réservée, prix), mentions de la carte et **horaires d’ouverture** utilisés pour proposer les créneaux. Après une modification :

```
node build.mjs      # régénère toutes les pages (accueil compris), chaque fiche et les illustrations
```

puis redémarrez `server.mjs`. Ne modifiez pas directement les pages générées : elles sont réécrites à chaque `build`. L’accueil (`dist/index.html`) est lui aussi généré : son texte est dans la fonction `homePage()` de `build.mjs`.

⚠ **À vérifier par l’institut** : les horaires d’ouverture (proposition : mardi à samedi, fermé dimanche et lundi), et les durées des épilations, que la carte n’indique pas (elles servent seulement à bloquer l’agenda et ne sont pas affichées au public).

## Réservation en ligne

- Les créneaux tiennent compte des horaires, des rendez-vous existants, d’un temps de préparation de 10 min entre deux soins, d’un délai minimum de 12 h et d’une limite à 90 jours (réglages `agenda` dans `data/soins.mjs`).
- Deux personnes ne peuvent pas réserver le même créneau : le serveur revérifie au moment de l’enregistrement.
- L’espace institut affiche les rendez-vous en vue jour, semaine, mois ou liste, signale les nouvelles réservations en ligne, et permet de confirmer, marquer effectué, annuler ou supprimer un rendez-vous, d’en ajouter un (pris par téléphone) et de bloquer un créneau (congé, formation).
- Les réservations sont stockées dans `data/reservations.db`. **Sauvegardez ce fichier** : il contient les données des clients. Il ne doit jamais être publié ni versionné.
- Aucun e-mail n’est envoyé automatiquement (pas de serveur d’envoi configuré) : l’institut consulte l’agenda dans l’espace institut.

Sécurité : mots de passe hachés (scrypt), session par cookie `HttpOnly` / `SameSite=Strict` de 12 h, limitation des tentatives de connexion et des réservations, refus des requêtes venant d’un autre site, en-têtes de sécurité (CSP…). En production, servez le site en **HTTPS** derrière un proxy et lancez-le avec `COOKIE_SECURE=1`.

## Mise en ligne

**GitHub Pages** : https://kaikouninef-max.github.io/diana-institut-vitrine/ — publié automatiquement à chaque `git push` sur `main` (workflow `.github/workflows/pages.yml`, qui lance `node build.mjs` puis publie `dist/`). Sur GitHub Pages, toutes les pages s’affichent, mais la réservation et l’espace institut sont indisponibles (pas de serveur) : la page Réserver invite à appeler l’institut.

La réservation a besoin d’un serveur Node.js qui tourne en continu (VPS, Infomaniak, Render, Railway, Fly.io…). Un hébergement statique (le dossier `dist` seul) affichera le site, mais la réservation y sera indisponible : la page Réserver invite alors à appeler l’institut. Variables utiles : `PORT`, `HOST` (`0.0.0.0` sur un serveur), `DB_PATH`, `COOKIE_SECURE=1`.

## Contenu et sources

L’établissement a été confirmé par l’utilisateur : institut Diana, Lausanne, place Saint-François. Le site historique étant compromis, aucun de ses scripts ni de ses ressources n’a été repris.

- Soins, prix et conditions : liste de prix de l’institut (3 pages), fournie par l’utilisateur.
- Adresse et raison sociale : https://www.moneyhouse.ch/fr/company/institut-de-beaute-diana-5404082001
- Adresse et téléphone : annuaire Localsearch 2026, https://www.localsearch.ch/app/uploads/2026/04/602_Weisse_Seiten.pdf ; entrée « Diana Daniela », Place Saint-François 6, 021 323 94 43.

Les descriptions des soins et la page « Notre histoire » sont une proposition de rédaction, sans date ni fait inventé : à relire et compléter par l’institut. Aucun témoignage client ni résultat de traitement n’a été inventé.

## Images

Photographies d’ambiance, sans représentation des locaux ou de l’équipe. Portrait : Oliver Johnson / Unsplash, https://unsplash.com/photos/womans-face-ENRUF03oL9A. Photos Pexels : https://www.pexels.com/photo/3762879/ et https://www.pexels.com/photo/3985333/. Polices Google Fonts : Italiana et DM Sans, hébergées localement.

Illustrations des soins (`dist/assets/soins/*.svg`) : créations originales générées par `build.mjs` (arche, motif propre à chaque soin, palette par catégorie). Pour changer le motif d’un soin, modifiez son champ `motif` dans `data/soins.mjs`. Pour mettre une vraie photo à la place, déposez-la sous le même nom avec l’extension `.svg` remplacée et adaptez le chemin dans `build.mjs`.
