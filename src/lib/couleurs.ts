import type { CSSProperties } from 'react';
import type { Appli } from './catalogue';

// Chaque appli a sa couleur, tirée de son icône à la construction du catalogue (champ « couleur »).
const TEINTES = ['#C8400F', '#1D5FE0', '#5F7F3A', '#8A4BC0', '#C08A12', '#0E7F86'];

export function couleurAppli(a: Appli): string {
  if (a.couleur && /^#[0-9a-f]{6}$/i.test(a.couleur)) return a.couleur;
  let h = 0;
  for (const c of a.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return a.id === 'agora' ? '#1D5FE0' : TEINTES[h % TEINTES.length];
}

// Vrai si un texte foncé se lit mieux qu'un texte blanc sur cette couleur.
export function estClaire(hex: string): boolean {
  const [r, v, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * v + 0.0722 * b > 0.22;
}

export function styleAppli(a: Appli): CSSProperties {
  const c = couleurAppli(a);
  return { '--appli': c, '--sur-appli': estClaire(c) ? '#0b1638' : '#ffffff' } as CSSProperties;
}
