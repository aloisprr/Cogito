# Cogito

Une pensée par jour, chronométrée. Le plus rapide du jour mène **le Cercle**.

App web installable (PWA) hébergée gratuitement sur Cloudflare Pages, avec une petite base de données Cloudflare D1.

## Comment ça marche

- `public/` : l'app que voit le joueur (page, styles, icônes, mode hors ligne).
- `functions/api/` : le serveur. Il démarre le chrono, vérifie les réponses et calcule le temps final. Le téléphone ne reçoit jamais la réponse avant d'avoir trouvé.
- `data/pensees.json` : les 26 pensées, dans l'ordre où elles sortent (une par jour, en boucle, à minuit heure de Paris).
- `lib/visuals.js` : les dessins des pensées visuelles.

Règles du chrono : il part quand le joueur touche « Commencer à penser » (après le décompte 3, 2, 1), à l'heure du serveur. Chaque mauvaise réponse ajoute 30 s. Une seule partie par jour et par compte.

Comptes : un pseudo et un mot de passe (4 caractères minimum). Pas d'e-mail. Si le pseudo n'existe pas, le compte est créé.

## Mise en ligne (une seule fois)

1. Crée un compte gratuit sur https://dash.cloudflare.com/sign-up.
2. **Base de données** : menu *Storage & Databases* → *D1 SQL Database* → *Create* → nom `cogito` → *Create*. Les tables se créent toutes seules au premier passage.
3. **Site** : menu *Workers & Pages* → *Create* → onglet *Pages* → *Connect to Git* → choisis le dépôt `aloisprr/Cogito`.
   - Production branch : `main`
   - Framework preset : `None`
   - Build command : laisser vide
   - Build output directory : `public`
   - *Save and Deploy*.
4. **Brancher la base** : dans le projet Pages → *Settings* → *Bindings* → *Add* → *D1 database* → Variable name `DB`, base `cogito` → *Save*.
5. **Réglages** : *Settings* → *Variables and Secrets* → *Add* :
   - `ADMIN_NAME` = ton pseudo de propriétaire (donne accès au mode test).
   - `START_DAY` = le jour de la pensée n°1, au format `2026-11-30`.
6. **Redéployer** pour prendre en compte les réglages : *Deployments* → sur le dernier, menu `…` → *Retry deployment*.
7. Ouvre l'adresse `https://<nom>.pages.dev` et **crée tout de suite ton compte avec le pseudo `ADMIN_NAME`** (sinon quelqu'un d'autre pourrait le prendre).

Ensuite, chaque modification fusionnée sur `main` est mise en ligne automatiquement.

## Mode test (propriétaire)

Connecté avec le pseudo `ADMIN_NAME`, le lien « Mode test » apparaît en bas de l'accueil : tu peux jouer n'importe quelle pensée sans toucher au Cercle, et effacer ton propre temps du jour pour refaire le vrai parcours.

## En local

```
npm install
npm run dev        # http://localhost:8788, pseudo « Testeur » = propriétaire
```
