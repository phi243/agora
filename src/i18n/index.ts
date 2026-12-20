// Traductions : chaque langue est un fichier JSON avec les mêmes clés que fr.json.
// Pour ajouter une langue : copier fr.json en en.json, traduire, puis l'ajouter à LANGUES ci-dessous.
import fr from './fr.json';

type Arbre = { [cle: string]: string | Arbre };

export const LANGUES: Record<string, { nom: string; textes: Arbre }> = {
  fr: { nom: 'Français', textes: fr as Arbre },
};

let langue = 'fr';
let pluriels = new Intl.PluralRules('fr');

export function choisirLangue(code: string) {
  if (LANGUES[code]) {
    langue = code;
    pluriels = new Intl.PluralRules(code);
    document.documentElement.lang = code;
  }
}

export function langueCourante() {
  return langue;
}

function chercher(arbre: Arbre, cle: string): string | undefined {
  let v: string | Arbre | undefined = arbre;
  for (const p of cle.split('.')) {
    if (!v || typeof v === 'string') return undefined;
    v = v[p];
  }
  return typeof v === 'string' ? v : undefined;
}

export function t(cle: string, params?: Record<string, string | number>): string {
  let modele: string | undefined;
  if (params && typeof params.n === 'number') {
    const forme = pluriels.select(params.n);
    modele =
      chercher(LANGUES[langue].textes, `${cle}_${forme}`) ??
      chercher(LANGUES[langue].textes, `${cle}_other`) ??
      chercher(LANGUES.fr.textes, `${cle}_${forme}`) ??
      chercher(LANGUES.fr.textes, `${cle}_other`);
  }
  modele ??= chercher(LANGUES[langue].textes, cle) ?? chercher(LANGUES.fr.textes, cle) ?? cle;
  if (!params) return modele;
  return modele.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));
}
