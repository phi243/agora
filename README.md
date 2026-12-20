# Agora

Mon magasin d'applis personnel : une appli Android et une page web qui réunissent toutes mes applis,
leurs versions et ce qui change à chaque version.

- Page web : https://phi243.github.io/agora/
- Catalogue lu par l'appli : https://phi243.github.io/agora/catalog.json
- Publier une appli dans Agora : voir [PUBLIER.md](PUBLIER.md)

## Comment ça marche

1. Chaque version d'une appli est une **release** de ce dépôt, étiquetée `<id-appli>-v<version>`,
   avec l'APK, un fichier `fiche.json` et les nouveautés dans la description.
2. À chaque release publiée, modifiée ou supprimée, la GitHub Action « Catalogue »
   (`.github/workflows/catalogue.yml`) reconstruit `catalog.json` et la page web, puis les publie sur GitHub Pages.
3. L'appli Agora lit ce catalogue, compare avec les versions installées sur le téléphone et propose les mises à jour.

Les APK ne sont jamais dans l'historique git : seulement en pièces jointes des releases.
L'appli ne contient aucun mot de passe ni jeton : elle ne fait que lire.

## Pour faire évoluer Agora elle-même

- `npm run dev` : la page web en local.
- `node scripts/apk.mjs` : construit et signe l'APK (clé dans `../cle-signature/`, jamais dans le dépôt).
- `node scripts/publier-agora.mjs` : publie la version de `package.json` (nouveautés prises dans `CHANGELOG.md`).
- Textes de l'interface : `src/i18n/fr.json` (une langue = un fichier).
- Module Android : `android/app/src/main/java/io/github/phi243/agora/AgoraNativePlugin.java`.
