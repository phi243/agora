import { useEffect, useRef } from 'react';
import { fermerDialogue, useEtat } from '../lib/store';
import { t } from '../i18n';
import { IcoAlerte, IcoCle, IcoFermer, IcoInfo } from './Icones';

// Boîte de dialogue au style d'Agora (jamais de popup système grise).
export function Dialogue() {
  const d = useEtat((e) => e.dialogue);
  const boite = useRef<HTMLDivElement>(null);
  const precedent = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!d) return;
    precedent.current = document.activeElement as HTMLElement;
    const premier = boite.current?.querySelector<HTMLElement>('[data-focus]') || boite.current?.querySelector<HTMLElement>('[data-principal]') || boite.current?.querySelector<HTMLElement>('button');
    premier?.focus();
    const clavier = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fermerDialogue();
      if (e.key === 'Tab' && boite.current) {
        const f = boite.current.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input');
        if (!f.length) return;
        const [a, z] = [f[0], f[f.length - 1]];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          z.focus();
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    document.addEventListener('keydown', clavier);
    document.body.classList.add('sans-defilement');
    return () => {
      document.removeEventListener('keydown', clavier);
      document.body.classList.remove('sans-defilement');
      precedent.current?.focus?.();
    };
  }, [d]);

  if (!d) return null;

  if (d.image) {
    return (
      <div className="voile voile-image" onClick={fermerDialogue}>
        <div className="visionneuse" role="dialog" aria-modal="true" aria-label={d.titre} ref={boite}>
          <img src={d.image} alt={d.titre} onClick={(e) => e.stopPropagation()} />
          <button className="bouton-rond visionneuse-fermer" onClick={fermerDialogue} aria-label={t('commun.fermer')}>
            <IcoFermer />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={d.haut ? 'voile voile-haut' : 'voile'} onClick={fermerDialogue}>
      <div
        className={`dialogue dialogue-${d.ton ?? 'info'}`}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dialogue-titre"
        aria-describedby="dialogue-corps"
        ref={boite}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dialogue-tete">
          <span className="dialogue-symbole">{d.ton === 'alerte' ? <IcoAlerte taille={26} /> : d.ton === 'cle' ? <IcoCle taille={26} /> : <IcoInfo taille={26} />}</span>
          <h2 id="dialogue-titre">{d.titre}</h2>
        </div>
        <div id="dialogue-corps" className="dialogue-corps">
          {d.corps}
        </div>
        {d.actions.length > 0 && <div className="dialogue-actions">
          {d.actions.map((a, i) => (
            <button
              key={i}
              className={`bouton bouton-${a.style ?? 'secondaire'}`}
              data-principal={a.style === 'principal' || a.style === 'danger' ? '' : undefined}
              onClick={() => {
                fermerDialogue();
                a.action?.();
              }}
            >
              {a.libelle}
            </button>
          ))}
        </div>}
      </div>
    </div>
  );
}

export function Toast() {
  const toast = useEtat((e) => e.toast);
  return (
    <div className="zone-toast" aria-live="polite">
      {toast && (
        <div className="toast" key={toast.id}>
          {toast.texte}
        </div>
      )}
    </div>
  );
}
