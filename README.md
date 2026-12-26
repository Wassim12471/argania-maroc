# Argania Maroc — boutique e-commerce MERN avec SEO et GEO

Boutique en ligne d'huile d'argan et de cosmétiques naturels du Maroc.
Stack: **MongoDB, Express, React (Vite), Node.js**. Paiement à la livraison.

## Démarrage rapide

Prérequis: Node.js 18+ et une base MongoDB (locale, ou gratuite sur [MongoDB Atlas](https://www.mongodb.com/atlas)).

```bash
cp .env.example .env          # puis éditez MONGODB_URI, JWT_SECRET, ADMIN_PASSWORD
npm run install:all           # installe server/ et client/
npm run build                 # construit le front React dans client/dist
npm start                     # http://localhost:5000
```

Au premier démarrage, le compte administrateur (variables `ADMIN_EMAIL` / `ADMIN_PASSWORD`) est créé, et si la base est vide un catalogue de démonstration de 14 produits est inséré.
Ouvrez ensuite **http://localhost:5000/admin** pour gérer les commandes et les produits.
Pour réinitialiser le catalogue de démonstration: `npm run seed`.

### Mode développement (rechargement automatique)

Deux terminaux:

```bash
npm run dev:server    # API Express sur :5000
npm run dev:client    # React sur http://localhost:5173 (proxy vers l'API)
```

En mode dev, les balises SEO injectées par le serveur ne sont pas présentes (c'est normal): testez le SEO avec `npm run build && npm start`.

## Ce que contient la boutique

- **Pour les clients**: catalogue avec recherche, filtres et tri, fiches produit, panier, commande avec paiement à la livraison, acceptation des CGV, page de suivi (`/suivi`), bouton WhatsApp, FAQ, pages légales.
- **Pour le vendeur** (`/admin`): liste des commandes avec compteur de nouvelles commandes, statut modifiable (l'annulation remet le stock), boutons d'appel et de message WhatsApp vers le client; gestion des produits (ajout, modification, suppression, **envoi de photos**, stock, prix, FAQ); page Paramètres avec la liste "À faire avant de vendre", test des notifications et changement de mot de passe.
- **Notifications** à chaque commande: e-mail au vendeur, message Telegram, e-mail de confirmation au client (tous facultatifs, voir `DEPLOY.md`).
- **Légal**: mentions légales, CGV (loi 31-08, rétractation 7 jours) et politique de confidentialité (loi 09-08), générées à partir des variables `BUSINESS_*`. Ce sont des modèles à faire relire.

## Structure

```
server/src/
  index.js, app.js, config.js, db.js
  models/        Product, Order, User (Mongoose)
  routes/api.js  API REST: produits, catégories, commandes, auth
  routes/admin.js  stats, upload de photos, mot de passe, test de notification
  services/notify.js  e-mail (SMTP) et Telegram
  services/      requêtes catalogue (partagées par l'API et le SEO)
  seo/
    pages.js     titre, description, JSON-LD et HTML de chaque page
    render.js    robots.txt, sitemap.xml, llms.txt, injection dans index.html
  content/       catégories, FAQ, À propos, pages légales (legal.js)
  seed/          catalogue de démarrage (products.js) et script seed
client/src/
  pages/         Home, Catalog, Product, Cart, Checkout, Confirmation, Static (FAQ, À propos, pages légales, suivi, 404)
  admin/         interface d'administration (commandes, produits, paramètres)
  components/    Layout, ProductCard, Seo
  cart.jsx       panier (localStorage)   api.js  appels API + préchargement
scripts/         generate-images.mjs (illustrations des produits)
```

## API

| Méthode | URL | Accès |
|---|---|---|
| GET | `/api/products?category=&q=&sort=&page=&limit=` | public |
| GET | `/api/products/:slug` | public |
| GET | `/api/categories`, `/api/content` | public |
| POST | `/api/orders` | public (limité à 20 par 15 min et par IP) |
| GET | `/api/orders/track/:orderNumber` | public (sans données personnelles) |
| POST | `/api/auth/login` | public → renvoie un token JWT |
| GET | `/api/config` | public (frais de livraison, contact) |
| POST, PUT, DELETE | `/api/products[/:id]` | admin |
| GET | `/api/orders`, PATCH `/api/orders/:id/status` | admin |
| GET | `/api/admin/stats`, `/api/admin/status`, `/api/admin/products/:id` | admin |
| POST | `/api/admin/upload`, `/api/admin/password`, `/api/admin/notifications/test` | admin |
| GET | `/uploads/:id` | public (photos envoyées depuis l'admin) |

Exemple admin:

```bash
TOKEN=$(curl -s localhost:5000/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"admin@argania.ma","password":"ChangeMoi123!"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')
curl -s localhost:5000/api/orders -H "Authorization: Bearer $TOKEN"
```

## Sécurité (déjà en place)

- Prix et total recalculés côté serveur, stock décrémenté de façon atomique, numéros de commande non devinables (aléatoire cryptographique).
- Mot de passe admin haché (bcrypt), JWT HS256 de 12 h, routes d'écriture protégées; en production le serveur refuse de démarrer avec un `JWT_SECRET` de moins de 32 caractères ou un mot de passe admin faible.
- **CSP stricte** (`script-src 'self'`: aucun script en ligne), HSTS, `frame-ancestors 'none'`, Referrer-Policy, Permissions-Policy, `X-Robots-Tag: noindex` sur l'API et l'admin.
- Limites de débit: 240 requêtes/min par IP sur l'API, 20 commandes/15 min, 8 échecs de connexion/15 min, 60 suivis/15 min.
- En production: redirection HTTP→HTTPS et vers l'adresse officielle `SITE_URL` (pas de contenu dupliqué entre `onrender.com` et votre domaine).
- Uploads: seuls JPG/PNG/WebP (vérifiés sur les octets), SVG refusé. Entrées validées, opérateurs MongoDB (`$ne`…) rejetés.
- Sauvegarde: `npm run backup` exporte commandes et produits dans `backups/` (ignoré par Git).

## Stratégie SEO (référencement naturel)

Une application React classique envoie une page vide aux robots. Ici, **Express injecte dans `index.html`, pour chaque URL**, le contenu utile avant l'envoi:

- `<title>` et `meta description` uniques par page, balise `canonical`, `robots` (pages panier, commande et recherche en `noindex`).
- Open Graph et Twitter Card pour les partages.
- Un contenu HTML lisible sans JavaScript (titres, descriptions, liens internes vers tous les produits).
- Données structurées **JSON-LD** (schema.org): `Organization`, `WebSite` (+ `SearchAction`), `Product` + `Offer` (prix en MAD, stock), `BreadcrumbList`, `ItemList`, `FAQPage`, `AboutPage`.
- URLs lisibles (`/produits/huile-argan-cosmetique-pure`), vraies erreurs HTTP 404, redirection 301 des URLs avec `/` final.
- `sitemap.xml` généré depuis la base de données (avec `lastmod`), `robots.txt` avec la ligne `Sitemap`.
- Performance: build Vite, compression gzip, assets hachés avec cache d'un an, images avec dimensions (pas de décalage de mise en page), `loading="lazy"`.
- Pour le chargement du premier écran, les données sont préchargées dans la page (bloc JSON `#__PRELOAD__`): pas d'appel API en plus.

## Stratégie GEO (visibilité auprès des IA)

- **`/llms.txt`**: résumé du site en Markdown (activité, livraison, catégories, tous les produits avec prix et liens), généré automatiquement.
- **`robots.txt`** autorise explicitement les robots des moteurs de réponse: GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, PerplexityBot, Google-Extended, Applebot-Extended, Bingbot.
- **FAQ rédigée en questions/réponses**, avec le balisage `FAQPage`: les IA reprennent volontiers ce format.
- Réponses factuelles et autonomes (chiffres, délais, composition INCI, mode d'emploi), page "À propos" avec l'identité de la marque, schéma `Organization`.
- Contenu cohérent entre le HTML, le JSON-LD et `llms.txt` (une seule source dans `server/src/content` et la base).

À faire pour aller plus loin: de vraies photos, des avis clients **réels** (ne jamais inventer d'avis ni de notes: c'est contraire aux règles de Google et trompeur), des articles de blog ("comment reconnaître une huile d'argan pure", "routine soin du visage à l'argan").

## Avant la mise en ligne

La page **Admin → Paramètres** affiche la liste "À faire avant de vendre" (notifications, informations légales, photos de démonstration…).

1. Vos informations d'entreprise dans les variables `BUSINESS_*` (nom, statut, ICE, adresse, téléphone, WhatsApp).
2. Vos vrais produits et photos via l'admin; ensuite `AUTO_SEED=false`.
3. Au moins un canal de notification (Telegram ou e-mail).
4. Remplacez `client/public/og-default.png`, le logo (`logo.svg`) et les couleurs (`client/src/styles.css`).
5. Changer le nom de la marque: remplacez "Argania" dans `client/src` et `server/src/seo` (titres et textes), en plus de `BUSINESS_NAME`.

Voir [DEPLOY.md](DEPLOY.md) pour la mise en ligne pas à pas, la conformité marocaine et l'exploitation, et [TEAM_PLAN.md](TEAM_PLAN.md) pour la répartition du travail.
