// Construit l'APK signé d'Agora sur ce PC : node scripts/apk.mjs
// Résultat : ../sorties/agora-<version>.apk (hors du dépôt).
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const version = JSON.parse(readFileSync(join(racine, 'package.json'), 'utf8')).version;
const cle = resolve(racine, '..', 'cle-signature', 'signature.properties');
if (!existsSync(cle)) {
  console.error(`Clé de signature introuvable : ${cle}\nSans elle, l'APK ne pourrait pas mettre à jour les Agora déjà installées.`);
  process.exit(1);
}

// Java 21+ est nécessaire : on prend celui d'Android Studio s'il existe.
const env = { ...process.env };
const jbr = 'C:\\Program Files\\Android\\Android Studio\\jbr';
if (existsSync(jbr)) env.JAVA_HOME = jbr;
env.ANDROID_HOME ||= join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk');

const run = (cmd, cwd = racine) => execSync(cmd, { cwd, stdio: 'inherit', env });
run('npx vite build');
// Le catalogue de travail (public/) ne va pas dans l'appli : elle lit celui du site.
for (const f of ['catalog.json', 'media']) rmSync(join(racine, 'dist', f), { recursive: true, force: true });
run('npx cap sync android');
run(process.platform === 'win32' ? `"${join(racine, 'android', 'gradlew.bat')}" assembleRelease --no-daemon` : './gradlew assembleRelease --no-daemon', join(racine, 'android'));

const apk = join(racine, 'android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
const sorties = resolve(racine, '..', 'sorties');
mkdirSync(sorties, { recursive: true });
const cible = join(sorties, `agora-${version}.apk`);
copyFileSync(apk, cible);
console.log(`\nAPK prêt : ${cible}`);
