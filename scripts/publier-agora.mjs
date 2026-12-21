// Publie la version actuelle d'Agora dans son propre catalogue.
//   1. Mettre la nouvelle version dans package.json et ses nouveautés dans CHANGELOG.md (section « ## x.y.z »)
//   2. node scripts/apk.mjs                 (construit et signe l'APK)
//   3. node scripts/publier-agora.mjs       (publique)   ou   node scripts/publier-agora.mjs --test   (version de test)
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(racine, 'package.json'), 'utf8'));
const version = pkg.version;
const [maj, min, pat] = version.split(/[.+-]/).map(Number);
const test = process.argv.includes('--test');
const apk = resolve(racine, '..', 'sorties', `agora-${version}.apk`);
if (!existsSync(apk)) {
  console.error(`APK introuvable : ${apk}. Lance d'abord : node scripts/apk.mjs`);
  process.exit(1);
}

const journal = readFileSync(join(racine, 'CHANGELOG.md'), 'utf8');
const section = journal.split(/^## /m).find((s) => s.startsWith(`${version}\n`) || s.startsWith(`${version}\r\n`));
if (!section) {
  console.error(`Pas de section « ## ${version} » dans CHANGELOG.md : écris d'abord les nouveautés.`);
  process.exit(1);
}
const notes = section.split('\n').slice(1).join('\n').trim();

const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: racine, encoding: 'utf8' }).trim();
const dossier = resolve(racine, '..', 'sorties', `publication-agora-${version}`);
rmSync(dossier, { recursive: true, force: true });
mkdirSync(dossier, { recursive: true });
writeFileSync(
  join(dossier, 'fiche.json'),
  JSON.stringify(
    {
      id: 'agora',
      nom: 'Agora',
      paquet: 'io.github.phi243.agora',
      version,
      versionCode: maj * 10000 + min * 100 + pat,
      descriptionCourte: 'Toutes mes applis, au même endroit.',
      description:
        "Agora réunit toutes mes applis au même endroit.\n\n- Installe une appli en un geste\n- Vois les mises à jour et ce qui a changé depuis ta version\n- Garde le catalogue même sans connexion",
      notesTechniques: `React + Vite + Capacitor. Construit et signé en local (scripts/apk.mjs).`,
      commit: `https://github.com/phi243/agora/commit/${commit}`,
    },
    null,
    2,
  ),
);
writeFileSync(join(dossier, 'nouveautes.md'), notes + '\n');
copyFileSync(join(racine, 'assets', 'icone.png'), join(dossier, 'icone.png'));
const fichiers = [apk, join(dossier, 'fiche.json'), join(dossier, 'icone.png')];
const capturesDir = join(racine, 'assets', 'captures');
if (existsSync(capturesDir)) {
  readdirSync(capturesDir)
    .filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
    .sort()
    .forEach((f, i) => {
      const cible = join(dossier, `capture-${i + 1}${f.slice(f.lastIndexOf('.'))}`);
      copyFileSync(join(capturesDir, f), cible);
      fichiers.push(cible);
    });
}

const args = ['release', 'create', `agora-v${version}`, ...fichiers, '--repo', 'phi243/agora', '--title', `Agora ${version}`, '--notes-file', join(dossier, 'nouveautes.md')];
if (test) args.push('--prerelease');
execFileSync('gh', args, { stdio: 'inherit' });
console.log(`\nPublié : agora-v${version}${test ? ' (test)' : ''}. Le catalogue se met à jour dans 1 à 2 minutes.`);
