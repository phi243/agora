// Fabrique les images d'Agora à partir de assets/icone-agora.svg :
// - public/favicon.png (onglet du navigateur)
// - assets/icone.png (icône jointe aux releases d'Agora, 512 px)
import sharp from 'sharp';
import { readFileSync } from 'node:fs';

const svg = readFileSync(new URL('../assets/icone-agora.svg', import.meta.url));
await sharp(svg).resize(512, 512).png().toFile(new URL('../assets/icone.png', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const arrondi = Buffer.from(String(svg).replace('rx="0"', 'rx="112"'));
await sharp(arrondi).resize(192, 192).png().toFile(new URL('../public/favicon.png', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
console.log('Icônes créées : assets/icone.png, public/favicon.png');
