// Le paysage de l'accueil : un temple de marbre au-dessus de la mer Égée.
// Dessiné en SVG ; les couleurs viennent de styles.css (--p-…), donc le jour devient la nuit avec le thème sombre.
// La scène est très large : sur téléphone on en voit le centre, sur ordinateur toute la baie.

const COLONNES = [772, 812, 852, 892, 932, 972];
const ETOILES: [number, number, number][] = [
  [90, 60, 2.2], [210, 130, 1.6], [330, 48, 2.6], [430, 150, 1.6], [505, 84, 2], [560, 30, 1.6], [604, 196, 1.8], [738, 74, 2.4],
  [724, 22, 1.6], [752, 128, 1.8], [1010, 40, 2.2], [1052, 128, 1.8], [1120, 76, 2.4], [1210, 160, 1.6], [1290, 54, 2.2], [1400, 118, 1.8], [1510, 60, 2.4],
];

function Cypres({ x, y, h }: { x: number; y: number; h: number }) {
  const l = h * 0.16;
  return (
    <g>
      <path d={`M${x} ${y} C${x - l * 1.5} ${y - h * 0.1} ${x - l} ${y - h * 0.62} ${x} ${y - h} C${x + l} ${y - h * 0.62} ${x + l * 1.5} ${y - h * 0.1} ${x} ${y} Z`} fill="var(--p-cypres)" />
      <path d={`M${x} ${y} C${x + l * 0.2} ${y - h * 0.3} ${x + l * 0.2} ${y - h * 0.7} ${x} ${y - h} C${x + l} ${y - h * 0.62} ${x + l * 1.5} ${y - h * 0.1} ${x} ${y} Z`} fill="var(--p-cypres-ombre)" />
    </g>
  );
}

function Olivier({ x, y, e = 1 }: { x: number; y: number; e?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${e})`}>
      <path d="M-4 0 C-2 -14 -8 -22 -16 -32 L-10 -34 C-5 -28 -1 -24 1 -20 C4 -28 9 -34 16 -38 L20 -34 C10 -26 6 -16 7 0 Z" fill="var(--p-tronc)" />
      <path d="M-34 -36 C-40 -52 -24 -64 -12 -60 C-6 -74 18 -76 24 -62 C38 -64 44 -46 34 -38 C28 -28 8 -30 2 -34 C-8 -26 -28 -26 -34 -36 Z" fill="var(--p-olivier)" />
      <path d="M34 -38 C28 -28 8 -30 2 -34 C-8 -26 -28 -26 -34 -36 C-20 -34 -10 -36 -2 -42 C10 -36 26 -40 36 -52 C40 -46 38 -41 34 -38 Z" fill="var(--p-olivier-ombre)" />
    </g>
  );
}

function Temple() {
  return (
    <g>
      {/* ombre portée sur le sol */}
      <path d="M744 330 H1006 L1062 346 H790 Z" fill="var(--p-sol-ombre)" />
      {/* marches */}
      <path d="M736 318 H1022 V330 H736 Z" fill="var(--p-marbre-3)" />
      <path d="M746 307 H1012 V318 H746 Z" fill="var(--p-marbre-2)" />
      <path d="M756 297 H1002 V307 H756 Z" fill="var(--p-marbre)" />
      {/* l'intérieur, dans l'ombre */}
      <path d="M776 192 H982 V297 H776 Z" fill="var(--p-interieur)" />
      <path d="M856 218 H902 V297 H856 Z" fill="var(--p-porte)" />
      {/* colonnes : fût, face à l'ombre, cannelures, chapiteau */}
      {COLONNES.map((x) => (
        <g key={x}>
          <path d={`M${x + 1} 200 H${x + 19} L${x + 21} 297 H${x - 1} Z`} fill="var(--p-marbre)" />
          <path d={`M${x + 13} 200 H${x + 19} L${x + 21} 297 H${x + 14} Z`} fill="var(--p-marbre-3)" />
          <path d={`M${x + 5.5} 202 L${x + 4.6} 295 M${x + 9.5} 202 L${x + 9.4} 295`} stroke="var(--p-marbre-2)" strokeWidth="1.4" />
          <path d={`M${x - 3} 192 H${x + 23} V196 L${x + 19} 201 H${x + 1} L${x - 3} 196 Z`} fill="var(--p-marbre)" />
          <path d={`M${x + 1} 201 H${x + 19} V204 H${x + 1} Z`} fill="var(--p-marbre-3)" />
        </g>
      ))}
      {/* entablement : architrave, frise de triglyphes bleus, corniche */}
      <path d="M764 176 H994 V192 H764 Z" fill="var(--p-marbre)" />
      <path d="M764 188 H994 V192 H764 Z" fill="var(--p-marbre-3)" />
      <path d="M764 160 H994 V176 H764 Z" fill="var(--p-marbre-2)" />
      {Array.from({ length: 11 }, (_, i) => (
        <path key={i} d={`M${768 + i * 21.2} 161 h10 v14 h-10 Z`} fill="var(--p-triglyphe)" />
      ))}
      <path d="M752 152 H1006 V160 H752 Z" fill="var(--p-marbre)" />
      {/* fronton */}
      <path d="M879 88 L1010 152 H748 Z" fill="var(--p-marbre)" />
      <path d="M879 88 L1010 152 H994 L879 96 Z" fill="var(--p-marbre-3)" />
      <path d="M879 104 L964 146 H794 Z" fill="var(--p-tympan)" />
      <circle cx="879" cy="130" r="11" fill="var(--p-soleil)" />
      <path d="M836 142 C846 130 856 134 862 142 Z M896 142 C902 134 912 130 922 142 Z" fill="var(--p-marbre)" />
      {/* acrotères */}
      <path d="M879 70 C886 76 886 84 882 90 H876 C872 84 872 76 879 70 Z M752 138 C758 142 758 148 756 152 H746 C744 146 746 141 752 138 Z M1006 138 C1012 141 1014 146 1012 152 H1002 C1000 148 1000 142 1006 138 Z" fill="var(--p-tympan)" />
    </g>
  );
}

function Voilier({ x, y, e = 1 }: { x: number; y: number; e?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${e})`}>
      <path d="M-34 16 H36 L30 20 H-28 Z" fill="var(--p-ecume)" opacity=".45" />
      <path d="M-38 0 C-30 4 24 4 40 -8 C38 6 32 16 22 16 H-22 C-32 16 -38 8 -38 0 Z" fill="var(--p-tympan)" />
      <path d="M-35 8 C-20 11 22 11 36 4 C33 11 28 16 22 16 H-22 C-29 16 -33 13 -35 8 Z" fill="var(--p-coque-ombre)" />
      <path d="M-1.4 2 V-58 H1.4 V2 Z" fill="var(--p-tronc)" />
      <path d="M-27 -54 H25 C31 -38 31 -24 27 -10 H-25 C-19 -24 -20 -40 -27 -54 Z" fill="var(--p-marbre)" />
      <path d="M8 -54 H25 C31 -38 31 -24 27 -10 H9 C15 -24 14 -40 8 -54 Z" fill="var(--p-marbre-3)" />
      <path d="M-22 -38 H29 L30 -28 H-20 Z" fill="var(--p-tympan)" />
    </g>
  );
}

export function Paysage() {
  return (
    <div className="paysage" aria-hidden>
      <svg viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="p-ciel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--p-ciel-1)' }} />
            <stop offset="1" style={{ stopColor: 'var(--p-ciel-2)' }} />
          </linearGradient>
          <linearGradient id="p-mer" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--p-mer-1)' }} />
            <stop offset="1" style={{ stopColor: 'var(--p-mer-2)' }} />
          </linearGradient>
        </defs>
        <path d="M0 -400 H1600 V1 H0 Z" fill="var(--p-ciel-1)" />
        <path d="M0 0 H1600 V280 H0 Z" fill="url(#p-ciel)" />
        <g className="p-etoiles">
          {ETOILES.map(([x, y, r]) => (
            <circle key={x} cx={x} cy={y} r={r} fill="var(--p-soleil)" />
          ))}
        </g>
        {/* soleil le jour, lune la nuit */}
        <circle cx="642" cy="128" r="74" fill="#fff" opacity="var(--p-halo)" />
        <circle cx="642" cy="128" r="48" fill="var(--p-soleil)" />
        <g className="p-lune" fill="var(--p-cratere)">
          <circle cx="626" cy="116" r="9" /><circle cx="656" cy="138" r="13" /><circle cx="650" cy="103" r="5" />
        </g>
        {/* nuages */}
        <g fill="var(--p-nuage)">
          <path d="M1048 96 a17 17 0 0 1 17 -17 a26 26 0 0 1 49 -6 a21 21 0 0 1 35 9 a14 14 0 0 1 4 27 H1062 a14 14 0 0 1 -14 -13 Z" />
          <path d="M688 214 a12 12 0 0 1 12 -12 a19 19 0 0 1 36 -4 a14 14 0 0 1 22 7 a10 10 0 0 1 2 19 H698 a10 10 0 0 1 -10 -10 Z" />
          <path d="M330 118 a17 17 0 0 1 17 -17 a26 26 0 0 1 49 -6 a21 21 0 0 1 35 9 a14 14 0 0 1 4 27 H344 a14 14 0 0 1 -14 -13 Z" />
          <path d="M1370 178 a12 12 0 0 1 12 -12 a19 19 0 0 1 36 -4 a14 14 0 0 1 22 7 a10 10 0 0 1 2 19 H1380 a10 10 0 0 1 -10 -10 Z" />
        </g>
        {/* îles au loin */}
        <path d="M-20 282 C80 236 150 226 232 252 C290 220 372 228 440 282 Z" fill="var(--p-ile-2)" />
        <path d="M400 282 C470 252 520 244 566 258 C604 240 660 256 706 282 Z" fill="var(--p-ile-1)" />
        <path d="M1130 282 C1210 226 1290 214 1370 246 C1440 222 1540 234 1640 282 Z" fill="var(--p-ile-2)" />
        {/* mer */}
        <path d="M0 278 H1600 V430 H0 Z" fill="url(#p-mer)" />
        <g stroke="var(--p-soleil)" strokeWidth="4" strokeLinecap="round">
          <path d="M612 292 H672 M624 304 H664 M606 317 H646 M630 331 H676" />
        </g>
        <g stroke="var(--p-ecume)" strokeWidth="3" strokeLinecap="round" opacity=".4">
          <path d="M60 306 H104 M190 330 H250 M330 300 H366 M420 344 H470 M250 372 H300 M520 372 H560 M90 392 H150 M1180 304 H1224 M1310 330 H1370 M1460 306 H1500 M1240 366 H1296 M1500 372 H1556" />
        </g>
        <Voilier x={520} y={318} e={1.05} />
        <Voilier x={1398} y={312} e={0.8} />
        {/* le cap et son temple */}
        <path d="M596 430 C640 366 690 336 744 326 H1024 C1084 330 1150 372 1204 430 Z" fill="var(--p-sol)" />
        <path d="M960 326 H1024 C1084 330 1150 372 1204 430 H1040 C1040 384 1010 346 960 326 Z" fill="var(--p-sol-ombre)" />
        <path d="M596 430 C620 396 646 372 676 354 C700 372 742 366 770 382 C830 372 880 392 930 384 C980 396 1040 380 1100 396 C1140 392 1176 408 1204 430 Z" fill="var(--p-herbe)" />
        <Cypres x={1046} y={344} h={128} />
        <Cypres x={1080} y={362} h={96} />
        <Temple />
        <Olivier x={694} y={362} e={0.95} />
        <Olivier x={1136} y={394} e={0.8} />
      </svg>
    </div>
  );
}

// La couronne d'olivier des vainqueurs : l'image de l'écran « Tout est à jour ».
// On dessine le rameau de droite, feuille par feuille le long d'un arc, puis son reflet à gauche.
function Feuille({ x, y, angle, e = 1 }: { x: number; y: number; angle: number; e?: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${e})`}>
      <path d="M0 0 C8 -11 23 -11 33 0 C23 11 8 11 0 0 Z" fill="var(--p-olivier)" />
      <path d="M0 0 C8 11 23 11 33 0 Z" fill="var(--p-olivier-ombre)" />
    </g>
  );
}

function Rameau() {
  const R = 72;
  const noeuds = [82, 60, 38, 16, -6, -28, -50];
  const point = (deg: number, r = R) => ({ x: r * Math.cos((deg * Math.PI) / 180), y: r * Math.sin((deg * Math.PI) / 180) });
  const bout = point(-62);
  return (
    <g>
      <path d={`M0 ${R} A${R} ${R} 0 0 0 ${bout.x.toFixed(1)} ${bout.y.toFixed(1)}`} fill="none" stroke="var(--p-tronc)" strokeWidth="4" strokeLinecap="round" />
      {noeuds.map((deg, i) => {
        const p = point(deg);
        const o = point(deg - 9, R - 13);
        return (
          <g key={deg}>
            <Feuille {...p} angle={deg - 90 + 42} e={1 - i * 0.04} />
            <Feuille {...p} angle={deg - 90 - 42} e={0.86 - i * 0.04} />
            {i % 2 === 1 && <circle cx={o.x} cy={o.y} r="6" fill="var(--p-cypres)" />}
          </g>
        );
      })}
      <Feuille {...bout} angle={-152} e={0.8} />
    </g>
  );
}

export function Couronne() {
  return (
    <svg className="couronne" viewBox="0 0 220 204" aria-hidden>
      <g transform="translate(110 104)">
        <Rameau />
        <g transform="scale(-1 1)">
          <Rameau />
        </g>
        <path d="M-27 2 L-7 22 L30 -20" fill="none" stroke="var(--cobalt-texte)" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
