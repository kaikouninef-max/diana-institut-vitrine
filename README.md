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
| Soins PAYOT : soins du visage, chacun cliquable vers la réservation | `dist/soins-payot.html` |
| Épilation : zones et prix, chacune cliquable vers la réservation | `dist/epilation.html` |
| Contact, accès, questions fréquentes | `dist/contact.html` |
| Prendre rendez-vous : soin, formule, calendrier, heure, coordonnées | `dist/reserver.html` |
| Connexion et agenda de l’institut | `dist/admin/` |

`histoire.html` redirige vers l’accueil ; `soins.html` et `tarifs.html` redirigent vers « Soins PAYOT ».

## Page « Soins PAYOT »

`dist/soins-payot.html` (menu « Soins PAYOT ») : les soins du visage du livret de l’institut, avec durée, prix et description. Texte et prix dans la liste `PAYOT` de **`data/soins.mjs`** (puis `node build.mjs`). Retirés à la demande de la cliente : La Jeunesse, Le Masculin, L’Expert Facialiste.

## Page « Épilation »

`dist/epilation.html` (menu « Épilation ») : 13 zones et leurs prix, repris de la liste de prix (page 3) ; « Dos / Torse » retiré à la demande de la cliente. Prix et durées dans la liste `EPILATION` de **`data/soins.mjs`** (puis `node build.mjs`).

## Réserver un soin

Chaque soin des pages « Soins PAYOT » et « Épilation » est un lien : un clic (par exemple sur « Sourcils ») ouvre `reserver.html?soin=…` avec le soin déjà choisi, rappelé en haut de la page (« Votre soin · prix · Changer de soin »). La cliente choisit ensuite le jour dans le calendrier, l’heure parmi les créneaux libres, puis laisse son nom et son téléphone. La réservation apparaît immédiatement dans l’espace institut.

## Design (version 2 — épurée, vert opaline)

- Couleurs : vert opaline (`--opaline` #b5d3c6, fonds `--opaline-soft`, boutons `--deep` #4a7566) sur fond blanc cassé. Tout est en haut de `dist/style.css` (`:root`).
- Deux polices : Italiana (titres) et DM Sans (texte). **Tous les prix** utilisent la même classe `.price` (DM Sans, chiffres alignés), au format « CHF 95.– ».
- Une seule action par page : « Prendre rendez-vous » (en-tête, bas de chaque page, barre fixe sur mobile).
- Plus de sélecteur de design ni de fenêtre « offre ».

Texte de l’accueil (« Depuis 1998 », « Bienvenue à l’Institut Diana », la fondatrice, « Notre devise ») fourni par l’institut, dans la fonction `homePage()` de `build.mjs`. ⚠ **À fournir par l’institut** : la photo de la fondatrice est une image d’ambiance. Remplacer `assets/beauty.jpg` dans le bloc `#fondatrice` de `homePage()` (`build.mjs`) par un vrai portrait.

## Ancienne version (sauvegarde)

La version précédente (bordeaux, 5 designs, accueil complet) est conservée telle quelle dans **`dist/version-precedente/`** : elle reste consultable à l’adresse `…/version-precedente/index.html` (non référencée par les moteurs de recherche). Le code source correspondant est le commit `4891a63` de l’historique Git.

## Modifier les soins, les prix ou les horaires

Tout est dans **`data/soins.mjs`** : catégories, soins, formules (libellé, durée réservée, prix), mentions de la carte et **horaires d’ouverture** utilisés pour proposer les créneaux. Après une modification :

```
node build.mjs      # régénère toutes les pages (accueil compris) et l’espace institut
```

puis redémarrez `server.mjs`. Ne modifiez pas directement les pages générées : elles sont réécrites à chaque `build`. L’accueil (`dist/index.html`) est lui aussi généré : son texte est dans la fonction `homePage()` de `build.mjs`.

⚠ **À vérifier par l’institut** : les horaires d’ouverture (proposition : mardi à samedi, fermé dimanche et lundi), et les durées des épilations, que la carte n’indique pas (elles servent seulement à bloquer l’agenda et ne sont pas affichées au public).

## Réservation en ligne

- Les créneaux tiennent compte des horaires, des rendez-vous existants, d’un temps de préparation de 10 min entre deux soins, d’un délai minimum de 12 h et d’une limite à 90 jours (réglages `agenda` dans `data/soins.mjs`).
- Deux personnes ne peuvent pas réserver le même créneau : le serveur revérifie au moment de l’enregistrement.
- L’espace institut (`/admin/`, identifiant + mot de passe) affiche les rendez-vous en vue jour, semaine, mois ou liste, signale les nouvelles réservations en ligne, et permet de confirmer, marquer effectué, annuler ou supprimer un rendez-vous et d’en ajouter un (pris par téléphone).
- **Congés et fermetures** : bouton « Congé / bloquer ». Choisir « Journée(s) entière(s) » (du … au …, jusqu’à 92 jours d’un coup) ou « Quelques heures » (formation, rendez-vous personnel). Les jours bloqués disparaissent aussitôt du calendrier public. Si des rendez-vous existent déjà sur la période, l’espace institut les liste avant de bloquer. Un congé de plusieurs jours se supprime en une fois (« Supprimer tout le congé ») ou jour par jour.
- Les réservations sont stockées dans `data/reservations.db`. **Sauvegardez ce fichier** : il contient les données des clients. Il ne doit jamais être publié ni versionné.
- **Calendrier de l’iPhone** : bouton « Synchroniser avec l’iPhone » dans l’espace institut. Sur l’iPhone, ouvrir l’espace institut dans Safari, toucher « Ajouter au Calendrier de l’iPhone » puis « S’abonner ». Toutes les réservations et les congés apparaissent dans l’app Calendrier (et sur le Mac / iPad du même compte iCloud), mis à jour automatiquement (iOS rafraîchit l’abonnement toutes les 15 min à 1 h environ). Le lien est secret (il donne accès aux noms et téléphones des clientes) : « créez un nouveau lien » le révoque. La synchronisation va dans un sens : site → iPhone. Un événement ajouté dans le Calendrier de l’iPhone ne bloque pas le site ; pour fermer un créneau, utiliser « Congé / bloquer ».
- Aucun e-mail n’est envoyé automatiquement (pas de serveur d’envoi configuré) : l’institut consulte l’agenda dans l’espace institut.

Sécurité : mots de passe hachés (scrypt), session par cookie `HttpOnly` / `SameSite=Strict` de 12 h, limitation des tentatives de connexion et des réservations, refus des requêtes venant d’un autre site, en-têtes de sécurité (CSP…). En production, servez le site en **HTTPS** derrière un proxy et lancez-le avec `COOKIE_SECURE=1`.

## Mise en ligne

**GitHub Pages** : https://kaikouninef-max.github.io/diana-institut-vitrine/ — publié automatiquement à chaque `git push` sur `main` (workflow `.github/workflows/pages.yml`, qui lance `node build.mjs` puis publie `dist/`). Sur GitHub Pages, toutes les pages s’affichent, mais la réservation et l’espace institut sont indisponibles (pas de serveur) : la page Réserver invite à appeler l’institut.

La réservation a besoin d’un serveur Node.js qui tourne en continu (VPS, Infomaniak, Render, Railway, Fly.io…). Un hébergement statique (le dossier `dist` seul) affichera le site, mais la réservation y sera indisponible : la page Réserver invite alors à appeler l’institut. Variables utiles : `PORT`, `HOST` (`0.0.0.0` sur un serveur), `DB_PATH` (sur un disque persistant), `COOKIE_SECURE=1`, `PUBLIC_URL` (adresse publique en https, utilisée pour le lien du Calendrier de l’iPhone). Créer le compte de la gérante sur le serveur avec `node admin.mjs`. L’abonnement iPhone exige une adresse publique en HTTPS.

## Mise en ligne chez Infomaniak (Hébergement Web, « 1 site Node.js »)

1. Manager Infomaniak → Hébergement Web → **Ajouter un site Node.js**, sur le domaine de l’institut. Version de Node.js : **22 (LTS) ou plus récente**. Activer le certificat SSL (HTTPS).
2. Importer le code : par Git (ce dépôt) ou par SFTP/SSH, sans le dossier `data/` local.
3. Commande d’exécution : **`npm start`** (elle génère les pages puis lance le serveur avec `HOST=0.0.0.0`, `TRUST_PROXY=1`, `COOKIE_SECURE=1`). Port : celui indiqué par le Manager (transmis au serveur par la variable `PORT`).
4. En SSH, dans le dossier du site : **`npm run admin`** pour créer l’identifiant et le mot de passe de la gérante.
5. Redémarrer l’application depuis le Manager, puis ouvrir `https://<domaine>/admin/`.

Les réservations sont dans `data/reservations.db` sur l’hébergement : le fichier n’est pas dans Git, il survit aux mises à jour du code. Pensez à le sauvegarder régulièrement (les sauvegardes automatiques de l’hébergement le couvrent).

## Contenu et sources

L’établissement a été confirmé par l’utilisateur : institut Diana, Lausanne, place Saint-François. Le site historique étant compromis, aucun de ses scripts ni de ses ressources n’a été repris.

- Soins, prix et conditions : liste de prix de l’institut (3 pages), fournie par l’utilisateur.
- Adresse et raison sociale : https://www.moneyhouse.ch/fr/company/institut-de-beaute-diana-5404082001
- Adresse et téléphone : annuaire Localsearch 2026, https://www.localsearch.ch/app/uploads/2026/04/602_Weisse_Seiten.pdf ; entrée « Diana Daniela », Place Saint-François 6, 021 323 94 43.

Les descriptions des soins PAYOT reprennent le livret de l’institut et le texte de l’accueil est celui de l’institut. Aucun témoignage client ni résultat de traitement n’a été inventé.

## Images

Photographies d’ambiance, sans représentation des locaux ou de l’équipe. Portrait : Oliver Johnson / Unsplash, https://unsplash.com/photos/womans-face-ENRUF03oL9A. Photos Pexels : https://www.pexels.com/photo/3762879/ et https://www.pexels.com/photo/3985333/. Polices Google Fonts : Italiana et DM Sans, hébergées localement.
