import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { t } from '../i18n';
import { fermerDialogue } from '../lib/store';
import { IcoChevron, IcoFermer, IcoRetour } from './Icones';
import { ImageCache } from './ImageCache';

export interface ImagesGalerie {
  images: string[];
  depart: number;
}

// Les captures en plein écran : on glisse le doigt d'une image à l'autre (flèches à la souris ou au clavier).
export function Galerie({ images, depart }: ImagesGalerie) {
  const piste = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(depart);

  // On ouvre directement sur l'image touchée, et on y reste si le téléphone tourne.
  const courant = useRef(depart); // l'image affichée
  const repos = useRef(0);
  const visee = useRef(depart); // celle où l'on va, si on appuie vite plusieurs fois sur une flèche
  useLayoutEffect(() => {
    const placer = () => {
      const p = piste.current;
      if (p) p.scrollLeft = courant.current * p.clientWidth;
    };
    placer();
    window.addEventListener('resize', placer);
    return () => window.removeEventListener('resize', placer);
  }, []);

  const voir = (i: number) => {
    const p = piste.current;
    if (!p || i < 0 || i >= images.length) return;
    visee.current = i;
    p.scrollTo({ left: i * p.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const surDefilement = () => {
    const p = piste.current;
    if (!p?.clientWidth) return;
    const i = Math.max(0, Math.min(images.length - 1, Math.round(p.scrollLeft / p.clientWidth)));
    window.clearTimeout(repos.current);
    repos.current = window.setTimeout(() => (visee.current = courant.current), 200);
    if (i !== courant.current) {
      courant.current = i;
      setN(i);
    }
  };
  useEffect(() => {
    const clavier = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      voir(visee.current + (e.key === 'ArrowRight' ? 1 : -1));
    };
    document.addEventListener('keydown', clavier);
    return () => document.removeEventListener('keydown', clavier);
  }, []);

  return (
    <>
      <div className="galerie-piste" ref={piste} onScroll={surDefilement}>
        {images.map((src, i) => (
          <div className="galerie-page" key={src} aria-hidden={i !== n} onClick={(e) => e.target === e.currentTarget && fermerDialogue()}>
            <ImageCache src={src} alt={t('fiche.capture', { n: i + 1, total: images.length })} className="galerie-image" />
          </div>
        ))}
      </div>
      <button className="bouton-rond galerie-fermer" onClick={fermerDialogue} aria-label={t('commun.fermer')}>
        <IcoFermer />
      </button>
      {images.length > 1 && (
        <>
          <button className="bouton-rond galerie-fleche galerie-avant" onClick={() => voir(visee.current - 1)} disabled={n === 0} aria-label={t('fiche.capturePrecedente')}>
            <IcoRetour />
          </button>
          <button className="bouton-rond galerie-fleche galerie-apres" onClick={() => voir(visee.current + 1)} disabled={n === images.length - 1} aria-label={t('fiche.captureSuivante')}>
            <IcoChevron taille={22} />
          </button>
          <div className="galerie-points" role="status" aria-label={t('fiche.capture', { n: n + 1, total: images.length })}>
            {images.map((src, i) => (
              <span key={src} className={i === n ? 'actif' : undefined} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
