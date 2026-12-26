# Mise en ligne et lancement de la boutique

Le serveur Express sert à la fois l'API, l'administration et le site React: **un seul service à déployer** (Render), plus une base MongoDB Atlas. Comptez 30 à 45 minutes.

## 1. Base de données: MongoDB Atlas
1. Créez un compte sur mongodb.com/atlas puis un cluster **gratuit (M0)**. Choisissez une région en Europe.
2. *Database Access* → créez un utilisateur (nom + mot de passe sans caractère spécial, plus simple).
3. *Network Access* → ajoutez `0.0.0.0/0` (nécessaire pour Render).
4. *Connect* → *Drivers* → copiez la chaîne et ajoutez le nom de base `argania` avant le `?`:
   `mongodb+srv://UTILISATEUR:MOTDEPASSE@cluster0.xxxxx.mongodb.net/argania?retryWrites=true&w=majority`

## 2. Le code sur GitHub
```bash
git init && git add . && git commit -m "Boutique Argania"
git branch -M main
git remote add origin https://github.com/VOTRE-COMPTE/argania-maroc.git
git push -u origin main
```
`.env` est ignoré par Git: il ne doit jamais être publié.

## 3. Render
**Option rapide:** render.com → *New* → *Blueprint* → choisissez le dépôt. Le fichier `render.yaml` crée le service et vous demande les variables.

**Option manuelle:** *New* → *Web Service* → le dépôt, puis Build Command `npm run build`, Start Command `npm start`, Health Check Path `/api/health`.

Variables à renseigner (liste complète dans `.env.example`):

| Variable | Valeur |
|---|---|
| `NODE_ENV` | `production` |
| `MONGODB_URI` | la chaîne Atlas |
| `JWT_SECRET` | généré automatiquement par le Blueprint, sinon une longue phrase aléatoire |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | vos identifiants (mot de passe de 10 caractères minimum) |
| `BUSINESS_*` | nom, statut, ICE, adresse, e-mail, téléphone, WhatsApp (voir étape 5) |
| `NOTIFY_EMAIL` + `SMTP_*` et/ou `TELEGRAM_*` | notifications de commande (voir étape 4) |

`SITE_URL` se règle tout seul sur Render. Si vous branchez votre propre nom de domaine, définissez `SITE_URL=https://www.votredomaine.ma`.

## 4. Être prévenu des commandes (indispensable)
Sans cette étape, personne ne sait qu'une commande est arrivée, sauf en ouvrant `/admin`. Configurez au moins un canal, puis testez avec le bouton **Envoyer une notification de test** dans *Admin → Paramètres*.

**Telegram (le plus simple, instantané):**
1. Dans Telegram, parlez à **@BotFather**, tapez `/newbot`, suivez les étapes: vous obtenez un *token* → `TELEGRAM_BOT_TOKEN`.
2. Écrivez un message à votre nouveau bot, puis ouvrez `https://api.telegram.org/bot<TOKEN>/getUpdates`: cherchez `"chat":{"id":123456789` → `TELEGRAM_CHAT_ID`.

**E-mail (vous et vos clients reçoivent un message):** compte gratuit chez Brevo (brevo.com) → *SMTP & API* → copiez le serveur, l'identifiant et la clé SMTP dans `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`. Vérifiez une adresse d'expédition chez Brevo et mettez-la dans `SMTP_FROM`. `NOTIFY_EMAIL` est l'adresse qui reçoit les commandes. Le client reçoit aussi une confirmation s'il a donné son e-mail.

## 5. Statut légal et conformité (Maroc)
Ce projet fournit des **modèles** de mentions légales, de CGV et de politique de confidentialité (pages `/mentions-legales`, `/cgv`, `/confidentialite`), construits à partir des variables `BUSINESS_*`. Faites-les relire par un professionnel avant de vendre: nous ne sommes pas juristes.

À faire de votre côté:
- **Statut d'entreprise**: pour vendre régulièrement il faut un statut (auto-entrepreneur, personne physique ou société) avec un numéro **ICE**. Renseignez-le dans `BUSINESS_*`.
- **Données personnelles (loi 09-08)**: le site collecte des noms, téléphones et adresses. La CNDP (cndp.ma) demande une **déclaration** pour la gestion des clients. Déposez-la et mettez la référence dans `BUSINESS_CNDP`. Les données sont hébergées à l'étranger (Render, MongoDB Atlas): demandez à la CNDP si un transfert hors du Maroc nécessite une autorisation dans votre cas.
- **Vente à distance (loi 31-08)**: le site affiche les prix, les frais et le délai avant la validation, recueille l'acceptation des CGV et indique le droit de rétractation de 7 jours. Si vous modifiez ces règles, mettez à jour `server/src/content/legal.js`.
- **Produits cosmétiques et alimentaires**: la vente de cosmétiques et de produits alimentaires peut demander des autorisations ou des normes d'étiquetage (par exemple auprès du ministère de la Santé ou de l'ONSSA). Renseignez-vous selon vos produits.

## 6. Premier lancement
1. Ouvrez `https://VOTRE-SITE/admin` et connectez-vous.
2. **Paramètres**: la liste "À faire avant de vendre" doit être vide. Changez le mot de passe.
3. **Produits**: ajoutez vos vrais produits (photos carrées 800×800, prix, stock, description). Supprimez les produits de démonstration, puis mettez `AUTO_SEED=false`.
4. Passez une commande de test sur le site, vérifiez la notification, changez son statut, puis annulez-la (le stock est remis).
5. Vérifiez `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/cgv`, et que `https://VOTRE-SITE/api/health` répond `{"ok":true,"db":true}`.
6. Google Search Console: ajoutez le site et envoyez `sitemap.xml`. Testez une fiche produit avec "Test des résultats enrichis".

## 7. Exploitation
- **Offre gratuite Render**: le service s'endort après environ 15 minutes sans visite et le premier visiteur attend près d'une minute. Pour vendre sérieusement, prenez l'offre payante la plus basse (service toujours actif).
- **Sauvegardes**: l'offre gratuite d'Atlas ne garantit pas de sauvegarde automatique. Lancez `npm run backup` (avec `MONGODB_URI` dans votre `.env`) au moins chaque semaine: le fichier JSON est créé dans `backups/`. Gardez-le privé (il contient des données clients).
- **Secrets**: ne réutilisez jamais un mot de passe (MongoDB, admin) et ne le mettez jamais dans un message, un dépôt ou une capture d'écran. Si l'un d'eux a fuité, changez-le tout de suite (Atlas → *Database Access* → *Edit*).
- **Atlas Network Access**: `0.0.0.0/0` est nécessaire sur l'offre gratuite de Render; la sécurité repose alors sur un mot de passe de base long et aléatoire.
- **Images**: celles envoyées depuis l'admin sont stockées dans MongoDB (limite de 2 Mo, 512 Mo en tout sur l'offre gratuite). Compressez vos photos (WebP, 800 px).
- **Nom de domaine**: achetez un `.ma` ou `.com`, ajoutez-le dans Render (*Settings → Custom Domains*) et définissez `SITE_URL`.

## Problèmes courants
- **"Client non construit"**: le build n'a pas tourné; vérifiez la commande `npm run build`.
- **Le serveur refuse de démarrer** avec "définissez ADMIN_PASSWORD": en production le mot de passe administrateur ne doit pas être celui d'exemple.
- **Erreur de connexion MongoDB**: mot de passe avec caractère spécial non encodé, ou IP non autorisée dans Network Access.
- **Pas de notification**: lancez le test dans *Admin → Paramètres* pour voir l'erreur; vérifiez `SMTP_FROM` (adresse validée chez Brevo).
- **Liens en localhost dans les e-mails ou le sitemap**: `SITE_URL` n'est pas défini.
