import { useSyncExternalStore, type ReactNode } from 'react';
import type { AppliInstallee, Catalogue } from './catalogue';
import { ecrireCle, lireCle } from './stockage';
import { MARQUE_VERROU } from './verrou';

export interface ActionDialogue {
  libelle: string;
  style?: 'principal' | 'secondaire' | 'danger';
  action?: () => void;
}

export interface Dialogue {
  titre: string;
  corps: ReactNode;
  actions: ActionDialogue[];
  ton?: 'info' | 'alerte' | 'cle';
  haut?: boolean; // en haut de l'écran, pour laisser la place au clavier
  galerie?: { images: string[]; depart: number };
}

export interface Tache {
  etape: 'attente' | 'permission' | 'telechargement' | 'verification' | 'installation';
  recu?: number;
  total?: number;
}

export type Theme = 'auto' | 'clair' | 'sombre';

export interface Etat {
  catalogue: Catalogue | null;
  enregistreLe: string | null;
  chargement: boolean;
  horsLigne: boolean;
  installees: Record<string, AppliInstallee>;
  installeesConnues: boolean;
  peutInstaller: boolean | null;
  proprio: boolean;
  theme: Theme;
  taches: Record<string, Tache>;
  dialogue: Dialogue | null;
  toast: { texte: string; id: number } | null;
  telechargementsDirects: Record<number, number>;
  versionAgora: string;
}

const lire = <T,>(cle: string, defaut: T): T => {
  try {
    const v = lireCle(cle);
    return v == null ? defaut : (JSON.parse(v) as T);
  } catch {
    return defaut;
  }
};

let etat: Etat = {
  catalogue: null,
  enregistreLe: null,
  chargement: true,
  horsLigne: false,
  installees: {},
  installeesConnues: false,
  peutInstaller: null,
  proprio: false,
  theme: 'auto',
  taches: {},
  dialogue: null,
  toast: null,
  telechargementsDirects: {},
  versionAgora: __APP_VERSION__,
};

const abonnes = new Set<() => void>();

// À appeler une fois le stockage chargé, avant le premier affichage.
export function initialiserEtat() {
  etat = { ...etat, proprio: lire<unknown>('agora.proprio', null) === MARQUE_VERROU, theme: lire<Theme>('agora.theme', 'auto') };
}

export function getEtat() {
  return etat;
}

export function setEtat(maj: Partial<Etat> | ((e: Etat) => Partial<Etat>)) {
  const partiel = typeof maj === 'function' ? maj(etat) : maj;
  etat = { ...etat, ...partiel };
  if ('proprio' in partiel) ecrireCle('agora.proprio', JSON.stringify(etat.proprio ? MARQUE_VERROU : null));
  if ('theme' in partiel) ecrireCle('agora.theme', JSON.stringify(etat.theme));
  abonnes.forEach((f) => f());
}

export function useEtat<T>(selecteur: (e: Etat) => T): T {
  return useSyncExternalStore(
    (f) => {
      abonnes.add(f);
      return () => abonnes.delete(f);
    },
    () => selecteur(etat),
  );
}

export function setTache(id: string, tache: Tache | null) {
  setEtat((e) => {
    const taches = { ...e.taches };
    if (tache) taches[id] = tache;
    else delete taches[id];
    return { taches };
  });
}

let toastId = 0;
export function toast(texte: string) {
  const id = ++toastId;
  setEtat({ toast: { texte, id } });
  setTimeout(() => {
    if (getEtat().toast?.id === id) setEtat({ toast: null });
  }, 3200);
}

export function ouvrirDialogue(d: Dialogue) {
  setEtat({ dialogue: d });
}

export function fermerDialogue() {
  setEtat({ dialogue: null });
}
