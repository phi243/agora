import type { ReactNode } from 'react';
import { typo } from '../lib/format';

// Affiche les nouveautés écrites en Markdown simple : listes à puces, titres, gras, liens. Jamais de HTML brut.
function enLigne(brut: string): ReactNode[] {
  const texte = typo(brut);
  const morceaux: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|`([^`]+)`/g;
  let dernier = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(texte))) {
    if (m.index > dernier) morceaux.push(texte.slice(dernier, m.index));
    if (m[1]) morceaux.push(<strong key={i++}>{m[1]}</strong>);
    else if (m[2]) morceaux.push(<a key={i++} href={m[3]} target="_blank" rel="noopener noreferrer">{m[2]}</a>);
    else if (m[4]) morceaux.push(<code key={i++}>{m[4]}</code>);
    dernier = m.index + m[0].length;
  }
  if (dernier < texte.length) morceaux.push(texte.slice(dernier));
  return morceaux;
}

export function Notes({ texte, vide }: { texte: string; vide?: string }) {
  const lignes = (texte || '').replace(/\r/g, '').split('\n');
  const blocs: ReactNode[] = [];
  let liste: string[] = [];
  let para: string[] = [];
  const fermer = () => {
    if (liste.length) {
      blocs.push(
        <ul key={blocs.length}>
          {liste.map((l, i) => (
            <li key={i}>{enLigne(l)}</li>
          ))}
        </ul>,
      );
      liste = [];
    }
    if (para.length) {
      blocs.push(<p key={blocs.length}>{enLigne(para.join(' '))}</p>);
      para = [];
    }
  };
  for (const brute of lignes) {
    const l = brute.trim();
    const puce = l.match(/^[-*•]\s+(.*)$/);
    const titre = l.match(/^#{1,6}\s+(.*)$/);
    if (!l) fermer();
    else if (puce) {
      if (para.length) fermer();
      liste.push(puce[1]);
    } else if (titre) {
      fermer();
      blocs.push(<h4 key={blocs.length}>{enLigne(titre[1])}</h4>);
    } else {
      if (liste.length) fermer();
      para.push(l);
    }
  }
  fermer();
  if (!blocs.length) return vide ? <p className="sourdine">{vide}</p> : null;
  return <div className="notes">{blocs}</div>;
}
