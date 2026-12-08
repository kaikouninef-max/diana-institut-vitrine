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
| Accueil (contenu d’origine + bloc « La carte ») | `dist/index.html` |
| Notre histoire | `dist/histoire.html` |
| Les soins : un bloc par soin, liste déroulante des formules et prix | `dist/soins.html` |
| Une page par soin (27) | `dist/soins/*.html` |
| Tarifs | `dist/tarifs.html` |
| Contact, accès, questions fréquentes | `dist/contact.html` |
| Réserver : soin, formule, calendrier, heure, coordonnées | `dist/reserver.html` |
| Connexion et agenda de l’institut | `dist/admin/` |

## Designs au choix

Cinq designs existent : **Bordeaux** (l’original, par défaut), **Neutre** (lin, grège & taupe), **Moderne** (noir & blanc), **Sauge** (vert sauge & lin) et **Nuit dorée** (noir & or). Un bouton « Design » dans l’en-tête (et dans le menu mobile) permet de passer de l’un à l’autre. Pour les présenter, on peut aussi ouvrir la page cachée **`designs.html`** (non référencée) ou ajouter `?design=neutre`, `?design=moderne`, `?design=sauge`, `?design=nuit` ou `?design=original` à n’importe quelle adresse du site. Le choix est mémorisé sur l’appareil (`localStorage`). Couleurs : fin de `dist/style.css` (`html[data-theme=…]`) ; `dist/theme.js` applique le design avant l’affichage. Une fois la cliente décidée, mettre ses couleurs dans `:root` et supprimer `designs.html`.

## Offre exceptionnelle

Une seule mise en avant : le bloc « 6 soins achetés, CHF 150.– offerts » sur l’accueil, après les soins à la une. Le détail s’ouvre en fenêtre uniquement à la demande (bouton « Voir le détail de l’offre », ligne discrète sur chaque fiche de soin et sur la page Tarifs). Pas d’ouverture automatique. Texte de la fenêtre : `dist/app.js` ; bloc de l’accueil : `dist/index.html`.

## Principes de mise en page (version allégée)

- Une action principale par page : « Réserver » (en-tête sur ordinateur, barre fixe sur mobile qui apparaît après le premier écran et se masque quand on descend).
- Accueil : haut de page → avantages (une ligne) → univers de soins → soins à la une → offre → photo → contact.
- Cartes de soins cliquables en entier (nom, une phrase, « dès CHF … ») ; formules, prix exacts et bouton Réserver sur la fiche du soin. Filtres sur la page Soins.
- Pas de texte sous 11 px ; mentions décoratives (numéros, petites capitales) retirées.

## Modifier les soins, les prix ou les horaires

Tout est dans **`data/soins.mjs`** : catégories, soins, formules (libellé, durée réservée, prix), mentions de la carte et **horaires d’ouverture** utilisés pour proposer les créneaux. Après une modification :

```
node build.mjs      # régénère les pages Soins, Tarifs, Histoire, Contact, Réserver, chaque fiche et les illustrations
```

puis redémarrez `server.mjs`. Ne modifiez pas directement les pages générées : elles sont réécrites à chaque `build`. Seul `dist/index.html` est édité à la main (le bloc entre les marqueurs `featured` est régénéré).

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
