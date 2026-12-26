# Répartition du travail (séance de développement)

Le projet est organisé en dossiers indépendants pour limiter les conflits Git. Chaque personne travaille dans "son" dossier.

## Équipe de 3

| Rôle | Dossiers | Tâches principales |
|---|---|---|
| **A. Backend et base de données** | `server/src/models`, `routes`, `services`, `seed` | Adapter les modèles, remplacer le catalogue par vos produits, ajouter des champs, notifications de commande (Telegram/e-mail), tests de l'API |
| **B. Frontend React** | `client/src` | Design (couleurs, logo), pages, filtres, panier, parcours de commande, interface d'administration, responsive |
| **C. SEO, GEO, légal et déploiement** | `server/src/seo`, `server/src/content`, `README`, `DEPLOY.md` | Textes (FAQ, À propos, descriptions), JSON-LD, sitemap, llms.txt, informations légales (`BUSINESS_*`), MongoDB Atlas, Render, Search Console |

## Équipe de 2
- **A**: backend + déploiement (MongoDB Atlas, Render).
- **B**: frontend + SEO/GEO (rôles B et C).

## Déroulé conseillé
1. **Premières 20 min (ensemble)**: lancer le projet en local, choisir le nom de la marque et le catalogue réel, créer le dépôt GitHub, chacun crée sa branche (`git checkout -b backend`, `front`, `seo`).
2. **Heure 1**: A met en place la base Atlas et le catalogue réel; B personnalise le design; C écrit les textes (FAQ, descriptions, À propos).
3. **Heure 2**: intégration: fusionnez vos branches vers `main` une première fois, vérifiez que tout démarre.
4. **Fin de séance**: déploiement sur Render (rôle C avec A), test d'une commande de bout en bout sur le site en ligne.

## Règles d'équipe
- Petits commits fréquents, `git pull` avant chaque `git push`.
- Ne modifiez pas les fichiers d'un autre rôle sans le prévenir.
- Ne publiez jamais `.env` (mot de passe MongoDB).

## Idées pour la suite
Le projet contient déjà l'administration, les notifications de commande, les pages légales et la mise en ligne (voir `DEPLOY.md`). Pour aller plus loin:
1. Un blog (collection MongoDB `articles` + pages `/blog/:slug` avec JSON-LD `Article`) pour le SEO et le GEO.
2. Vraies photos des produits et vraies fiches (ingrédients, mode d'emploi), c'est ce qui fait vendre.
3. Nom de domaine personnalisé (`.ma` ou `.com`) et HTTPS (Render le fournit).
4. Paiement en ligne (CMI au Maroc, ou Stripe) en plus du paiement à la livraison.
5. Codes promo, avis clients réels (jamais inventés), produits associés.
