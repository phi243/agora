import { Capacitor } from '@capacitor/core';
import { ecrireCle, lireCle } from './stockage';

// Adresse publique du catalogue (GitHub Pages). L'appli Android la lit ; la page web lit le fichier voisin.
export const SITE = 'https://phi243.github.io/agora/';
export const DEPOT = 'phi243/agora';
export const ID_AGORA = 'agora';

export interface ApkInfo {
  nom: string;
  url: string;
  taille: number;
  sha256: string | null;
  telechargements: number;
  assetId: number;
}

export interface Version {
  tag: string;
  version: string;
  versionCode: number | null;
  test: boolean;
  date: string;
  publieeLe: string;
  notes: string;
  notesTechniques?: string;
  commit?: string;
  lienRelease: string;
  apk: ApkInfo | null;
  certificat: string | null;
}

export interface Appli {
  id: string;
  nom: string;
  paquet: string | null;
  type: 'apk' | 'site';
  lienSite: string | null;
  descriptionCourte: string;
  description: string;
  icone: string | null;
  couleur?: string | null;
  captures: string[];
  versions: Version[];
}

export interface Catalogue {
  format: number;
  genereLe: string;
  depot: string;
  site: string;
  applis: Appli[];
  problemes: { tag: string; message: string }[];
}

export interface AppliInstallee {
  versionCode: number;
  versionName: string;
  certificat: string | null;
}

// « ?simu » (seulement pendant le développement) : la page se comporte comme l'appli Android, avec de fausses applis installées.
export const SIMU = import.meta.env.DEV && new URLSearchParams(location.search).has('simu');
export const estNatif = () => Capacitor.isNativePlatform() || SIMU;

export function baseCatalogue(): string {
  if (Capacitor.isNativePlatform()) return SITE;
  const env = import.meta.env.VITE_CATALOGUE_BASE as string | undefined;
  return env || new URL('./', document.baseURI).href;
}

export function urlMedia(chemin: string | null): string | null {
  if (!chemin) return null;
  if (/^https?:/.test(chemin)) return chemin;
  return new URL(chemin, baseCatalogue()).href;
}

const CLE_CACHE = 'agora.catalogue';

export function catalogueEnregistre(): { catalogue: Catalogue; enregistreLe: string } | null {
  try {
    const brut = lireCle(CLE_CACHE);
    return brut ? JSON.parse(brut) : null;
  } catch {
    return null;
  }
}

export async function telechargerCatalogue(): Promise<Catalogue> {
  const ctrl = new AbortController();
  const minuteur = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(`${baseCatalogue()}catalog.json?t=${Date.now()}`, { cache: 'no-store', signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const cat = (await res.json()) as Catalogue;
    if (!cat || !Array.isArray(cat.applis)) throw new Error('catalogue invalide');
    ecrireCle(CLE_CACHE, JSON.stringify({ catalogue: cat, enregistreLe: new Date().toISOString() }));
    return cat;
  } finally {
    clearTimeout(minuteur);
  }
}

// Versions visibles : les versions de test n'apparaissent qu'en mode propriétaire.
export function versionsVisibles(a: Appli, proprio: boolean): Version[] {
  return proprio ? a.versions : a.versions.filter((v) => !v.test);
}

// La version proposée au téléchargement : la dernière version publique (avec un fichier ou un lien).
export function derniere(a: Appli): Version | null {
  return a.versions.find((v) => !v.test && (v.apk || a.lienSite)) || a.versions.find((v) => !v.test) || null;
}

export function derniereTest(a: Appli): Version | null {
  const d = derniere(a);
  const t = a.versions.find((v) => v.test && v.apk);
  if (!t) return null;
  if (!d || d.versionCode == null || t.versionCode == null || t.versionCode > d.versionCode) return t;
  return null;
}

// Le plus récent en premier (date de mise en ligne de la dernière version publique).
export function parNouveaute(a: Appli, b: Appli): number {
  return String(derniere(b)?.publieeLe ?? '').localeCompare(String(derniere(a)?.publieeLe ?? ''));
}

// La première phrase des nouveautés, sans puce ni mise en forme.
export function resumeNotes(v: Version | null): string {
  const ligne = (v?.notes || '').split('\n').map((l) => l.trim()).find((l) => l && !l.startsWith('#'));
  return (ligne || '').replace(/^[-*•]\s+/, '').replace(/\*\*|`/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
}

export function visibleAuCatalogue(a: Appli, proprio: boolean): boolean {
  return proprio || a.versions.some((v) => !v.test);
}

export function aUneMiseAJour(a: Appli, inst?: AppliInstallee): boolean {
  if (!inst || a.type !== 'apk') return false;
  const d = derniere(a);
  return !!(d?.apk && d.versionCode != null && d.versionCode > inst.versionCode);
}

// Toutes les versions entre la version installée (exclue) et la dernière (incluse).
export function nouveautesDepuis(a: Appli, inst: AppliInstallee, proprio: boolean): Version[] {
  const d = derniere(a);
  if (!d || d.versionCode == null) return [];
  return versionsVisibles(a, proprio).filter(
    (v) => v.versionCode != null && v.versionCode > inst.versionCode && v.versionCode <= d.versionCode!,
  );
}

export function versionInstallee(a: Appli, inst?: AppliInstallee): Version | null {
  if (!inst) return null;
  return a.versions.find((v) => v.versionCode === inst.versionCode) || null;
}
