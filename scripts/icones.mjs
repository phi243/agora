// Fabrique les images d'Agora à partir de assets/icone-agora.svg :
// - public/favicon.png (onglet du navigateur)
// - assets/icone.png (icône jointe aux releases d'Agora, 512 px)
import sharp from 'sharp';
import { readFileSync } from 'node:fs';

const svg = readFileSync(new URL('../assets/icone-agora.svg', import.meta.url));
await sharp(svg).resize(512, 512).png().toFile(new URL('../assets/icone.png', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const arrondi = Buffer.from(
  String(svg)
    .replace('<rect ', '<clipPath id="r"><rect x="18" y="18" width="72" height="72" rx="16"/></clipPath><g clip-path="url(#r)"><rect ')
    .replace('</svg>', '</g></svg>'),
);
await sharp(arrondi).resize(192, 192).png().toFile(new URL('../public/favicon.png', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
console.log('Icônes créées : assets/icone.png, public/favicon.png');
