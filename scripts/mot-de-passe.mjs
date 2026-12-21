// Change le mot de passe du mode propriétaire :
//   printf '%s' 'nouveau mot de passe' | node scripts/mot-de-passe.mjs
// Le mot de passe n'est écrit nulle part : seule son empreinte (PBKDF2, avec un sel au hasard) va dans src/lib/verrou.json.
// Le dépôt est public : ce verrou range l'affichage, il ne protège aucun secret.
import { pbkdf2Sync, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const mdp = readFileSync(0, 'utf8').replace(/\r?\n$/, '').trim();
if (mdp.length < 4) {
  console.error('Mot de passe trop court (4 caractères au moins).');
  process.exit(1);
}
const sel = randomBytes(16);
const tours = 600000;
const empreinte = pbkdf2Sync(mdp.normalize('NFC'), sel, tours, 32, 'sha256');
writeFileSync(
  new URL('../src/lib/verrou.json', import.meta.url),
  `${JSON.stringify({ sel: sel.toString('hex'), tours, empreinte: empreinte.toString('hex') }, null, 2)}\n`,
);
console.log('Empreinte enregistrée dans src/lib/verrou.json. Le nouveau mot de passe vaudra à partir de la prochaine version.');
