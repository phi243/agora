import { langueCourante, t } from '../i18n';

const locale = () => (langueCourante() === 'fr' ? 'fr-FR' : langueCourante());

export function formatDate(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
}

export function formatDateCourte(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short' }).format(d);
}

export function formatMois(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  const m = new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric' }).format(d);
  return m[0].toUpperCase() + m.slice(1);
}

export function formatDateHeure(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const jour = formatDate(iso);
  const heure = new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' }).format(d);
  return `${jour} à ${heure}`;
}

// Espaces insécables du français : « : », « ? », « ! », « ; » et les guillemets ne commencent jamais une ligne tout seuls.
export function typo(texte: string): string {
  return texte.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
}

export function formatTaille(octets?: number | null): string {
  if (octets == null) return '';
  const nf = (n: number, d = 1) => new Intl.NumberFormat(locale(), { maximumFractionDigits: d }).format(n);
  if (octets < 1024) return `${octets} o`;
  if (octets < 1024 * 1024) return `${nf(octets / 1024, 0)} ko`;
  return `${nf(octets / 1024 / 1024)} Mo`;
}

export function ilYa(iso?: string | null): string {
  if (!iso) return '';
  const ms = Date.now() - new Date(iso).getTime();
  const min = Math.floor(ms / 60000);
  if (min < 1) return t('temps.aLInstant');
  if (min < 60) return t('temps.ilYaMin', { n: min });
  const h = Math.floor(min / 60);
  if (h < 24) return t('temps.ilYaH', { n: h });
  return t('temps.ilYaJ', { n: Math.floor(h / 24) });
}

export function courtHash(h?: string | null, debut = 8, fin = 4): string {
  if (!h) return '';
  return h.length > debut + fin + 1 ? `${h.slice(0, debut)}…${h.slice(-fin)}` : h;
}

export function courtCommit(lien?: string | null): string {
  if (!lien) return '';
  const m = lien.match(/[0-9a-f]{7,40}/i);
  return m ? m[0].slice(0, 7) : lien.replace(/^https?:\/\//, '');
}
