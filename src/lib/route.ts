import { useSyncExternalStore } from 'react';

// Navigation par l'adresse (#/appli/xxx) : marche sur GitHub Pages sans serveur, et dans l'appli.
export type Route =
  | { ecran: 'catalogue' }
  | { ecran: 'fiche'; id: string }
  | { ecran: 'historique'; id: string }
  | { ecran: 'misesAJour' }
  | { ecran: 'reglages' };

function lireRoute(): Route {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  const p = h.split('/').filter(Boolean);
  if (p[0] === 'appli' && p[1]) return p[2] === 'historique' ? { ecran: 'historique', id: p[1] } : { ecran: 'fiche', id: p[1] };
  if (p[0] === 'mises-a-jour') return { ecran: 'misesAJour' };
  if (p[0] === 'reglages') return { ecran: 'reglages' };
  return { ecran: 'catalogue' };
}

let route = lireRoute();
let cle = location.hash;
const abonnes = new Set<() => void>();
const positions = new Map<string, number>();

window.addEventListener('hashchange', () => {
  positions.set(cle, window.scrollY);
  cle = location.hash;
  route = lireRoute();
  abonnes.forEach((f) => f());
  requestAnimationFrame(() => window.scrollTo(0, positions.get(cle) ?? 0));
});

export function useRoute(): Route {
  return useSyncExternalStore(
    (f) => {
      abonnes.add(f);
      return () => abonnes.delete(f);
    },
    () => route,
  );
}

export function aller(chemin: string) {
  const cible = `#/${chemin}`;
  if (location.hash === cible) return;
  positions.delete(cible);
  location.hash = cible;
}

export function estRacine() {
  return route.ecran === 'catalogue';
}

export function retour(defaut = '') {
  if (history.length > 1 && !estRacine()) history.back();
  else aller(defaut);
}
