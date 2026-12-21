# Publier une appli dans Agora

Ce guide est écrit pour les sessions Claude Code de mes applis. Il suffit de **`gh`** (déjà connecté)
et des fichiers du dossier de l'appli : pas besoin d'ouvrir le code d'Agora ni d'aller ailleurs.

Pour le relire à tout moment, depuis n'importe quel dossier :

```
gh api repos/phi243/agora/contents/PUBLIER.md -H "Accept: application/vnd.github.raw"
```

## Le principe

- Une version d'une appli = une **release** du dépôt `phi243/agora`, étiquetée **`<id>-v<version>`**
  (par exemple `chronochasseur-v2.4.0`).
- Pièces jointes de la release :
  - l'**APK** (un seul fichier `.apk`, n'importe quel nom) ;
  - **`fiche.json`** (obligatoire, ce nom exact) ;
  - **`icone.png`** (facultatif : carré, 512 × 512 ; Agora garde la dernière icône publiée) ;
  - **`capture-1.png`, `capture-2.png`…** (facultatif, jusqu'à 10, téléphone en portrait ;
    Agora garde les dernières captures publiées).
- La **description de la release** = les nouveautés, écrites pour un utilisateur.
- Une **version de test** = une release marquée « pre-release » (`--prerelease`).
- Dans les 1 à 2 minutes, une GitHub Action reconstruit le catalogue et la page web.
  Agora (sur le téléphone) voit la nouvelle version et propose la mise à jour.

**Tout ce qui est publié est public** (le dépôt est public). Jamais de mot de passe, de jeton,
de clé, de donnée personnelle ou d'adresse privée dans l'APK joint, `fiche.json` ou les notes.

## 1. L'id de l'appli

Lettres minuscules, chiffres et tirets : `chronochasseur`, `mon-appli`. Il ne change **jamais**
(c'est lui qui relie toutes les versions). `agora` est réservé.

## 2. Le fichier `fiche.json`

Garder un dossier `agora/` dans le dossier de l'appli, avec `fiche.json`, `nouveautes.md`,
`icone.png` et les captures. Exemple de `fiche.json` :

```json
{
  "id": "chronochasseur",
  "nom": "ChronoChasseur",
  "paquet": "com.exemple.chronochasseur",
  "version": "2.4.0",
  "versionCode": 30,
  "descriptionCourte": "Une phrase courte, moins de 80 caractères.",
  "description": "Quelques phrases pour présenter l'appli.\n\n- Une liste à puces est possible",
  "notesTechniques": "Pour le propriétaire seulement : dépendances mises à jour, changements internes…",
  "commit": "https://github.com/phi243/ChronoChasseur/commit/0123abc"
}
```

| Champ | Obligatoire | Contenu |
| --- | --- | --- |
| `id` | oui | l'id de l'appli (le même que dans l'étiquette) |
| `nom` | oui | le nom affiché |
| `paquet` | oui pour un APK | le nom du paquet Android (`applicationId`) |
| `version` | oui | le numéro de version affiché (`versionName`), le même que dans l'étiquette |
| `versionCode` | oui pour un APK | nombre entier qui **augmente à chaque version** |
| `descriptionCourte` | conseillé | une phrase, affichée dans le catalogue |
| `description` | conseillé | la présentation complète (Markdown simple) |
| `notesTechniques` | non | détails techniques, visibles seulement en mode propriétaire |
| `commit` | non | lien du commit de cette version |
| `dateSortie` | non | `AAAA-MM-JJ` : seulement pour importer une ancienne version |
| `lienSite` | non | si l'appli est un **site** : son adresse (alors pas d'APK) |

Où trouver les valeurs :
- **Expo / React Native** : `app.json` → `expo.android.package`, `expo.version`, `expo.android.versionCode`.
- **Capacitor / Android** : `android/app/build.gradle` → `applicationId`, `versionName`, `versionCode`.

L'Action relit le vrai paquet, le vrai `versionCode` et l'empreinte de signature **dans l'APK lui-même** :
en cas de différence, c'est l'APK qui fait foi et l'erreur est signalée en mode propriétaire.

## 3. Les nouveautés (`nouveautes.md`)

- Une ligne par changement, commençant par `- `.
- Des phrases simples, du point de vue de la personne qui utilise l'appli : ce qu'elle voit,
  ce qu'elle peut faire de nouveau, ce qui marche mieux.
- Pas de jargon : pas de noms de fichiers, de bibliothèques, de « refactor », de numéros de ticket.
  Ces détails vont dans `notesTechniques`.

Bien : `- Les chronos se mettent en pause quand on reçoit un appel.`
À éviter : `- Fix AppState listener in useTimer hook (#42).`

## 4. Publier

**Tous les fichiers dans une seule commande** (le catalogue se reconstruit quand la release est publiée) :

```
gh release create chronochasseur-v2.4.0 chemin/vers/app-release.apk agora/fiche.json agora/icone.png agora/capture-1.png --repo phi243/agora --title "ChronoChasseur 2.4.0" --notes-file agora/nouveautes.md --prerelease
```

- Avec `--prerelease` : **version de test**, visible seulement en mode propriétaire dans Agora.
- Sans `--prerelease` : version publique tout de suite.
- `icone.png` et les captures ne sont utiles que la première fois et quand l'apparence change.

Rendre publique une version de test (après l'avoir essayée sur le téléphone) :

```
gh release edit chronochasseur-v2.4.0 --repo phi243/agora --prerelease=false
```

Autres gestes utiles :

```
gh release edit chronochasseur-v2.4.0 --repo phi243/agora --notes-file agora/nouveautes.md
gh release delete chronochasseur-v2.4.0 --repo phi243/agora --cleanup-tag --yes
gh workflow run catalogue.yml --repo phi243/agora
```

(La dernière relance le catalogue à la main, par exemple après `gh release upload`.)

## 5. Vérifier

```
gh run list --repo phi243/agora --limit 1
curl -s "https://phi243.github.io/agora/catalog.json?t=1"
```

La première commande doit afficher `completed success`. Dans le catalogue, l'appli doit apparaître
avec sa nouvelle version, et son étiquette ne doit pas figurer dans la liste `problemes`.

## 6. Signature : toujours la même clé

Android n'accepte une mise à jour que si elle est signée **avec la même clé** que la version installée.

- Signer chaque version avec la clé de l'appli, jamais avec une clé « debug » qui change d'un PC à l'autre.
- Ne jamais publier la clé ni son mot de passe.
- Si la clé a changé, Agora le détecte et explique comment faire (désinstaller puis réinstaller,
  ce qui efface les données de l'appli) : à éviter autant que possible.

## 7. Importer l'historique (une seule fois)

Pour chaque version déjà sortie (notes prises dans le CHANGELOG, réécrites en phrases simples) :

- `fiche.json` avec `"dateSortie": "AAAA-MM-JJ"` (la vraie date de sortie) et le `versionCode` de l'époque s'il est connu ;
- l'ancien APK s'il existe encore dans le dossier de l'appli, sinon seulement `fiche.json` + les notes
  (Agora affiche « Fichier plus disponible ») ;
- même commande `gh release create`, sans `--prerelease`.

Agora ne propose d'installer que la dernière version : les anciennes servent à l'historique.

## 8. Play Protect

Play Protect (la protection de Google intégrée à Android) analyse chaque appli installée hors du Play Store.
Une appli nouvelle peut être signalée à tort ; Agora l'explique alors à l'utilisateur. Rien à faire de ton côté,
à part publier un APK propre, toujours signé avec la même clé, sans permission inutile.

Garde aussi un `targetSdk` récent (35 ou plus) : c'est la condition d'Android pour qu'Agora puisse mettre à jour
l'appli sans redemander « Voulez-vous mettre à jour cette appli ? ».

## 9. Une appli qui n'est qu'un site

Pas d'APK : `fiche.json` avec `"lienSite": "https://…"` (sans `paquet` ni `versionCode`), et la même commande.
Agora affiche un bouton « Visiter ».
