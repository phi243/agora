import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

// Ce qu'Agora retient (mode propriétaire, thème, dernier catalogue).
// Dans l'appli Android : stockage natif d'Android, qui survit même si le système ferme l'appli brutalement.
// Sur la page web : stockage du navigateur.
const natif = Capacitor.isNativePlatform();
const memoire = new Map<string, string>();
export const CLES = ['agora.proprio', 'agora.theme', 'agora.catalogue'];

export async function chargerStockage() {
  if (!natif) return;
  await Promise.all(
    CLES.map(async (cle) => {
      try {
        const { value } = await Preferences.get({ key: cle });
        if (value != null) memoire.set(cle, value);
      } catch {
        /* on retombe sur le stockage du navigateur */
      }
    }),
  );
}

export function lireCle(cle: string): string | null {
  if (memoire.has(cle)) return memoire.get(cle)!;
  try {
    return localStorage.getItem(cle);
  } catch {
    return null;
  }
}

export function ecrireCle(cle: string, valeur: string) {
  memoire.set(cle, valeur);
  try {
    localStorage.setItem(cle, valeur);
  } catch {
    /* stockage du navigateur plein : la version native suffit */
  }
  if (natif) Preferences.set({ key: cle, value: valeur }).catch(() => undefined);
}
