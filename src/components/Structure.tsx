import { useEffect, useRef, type ReactNode } from 'react';
import { t } from '../i18n';
import { aUneMiseAJour, estNatif } from '../lib/catalogue';
import { basculerProprio } from '../lib/actions';
import { aller, retour, useRoute } from '../lib/route';
import { useEtat } from '../lib/store';
import { formatDateHeure } from '../lib/format';
import { IcoCle, IcoGrille, IcoHorsLigne, IcoMaj, IcoReglages, IcoRetour, Logo } from './Icones';

// Le logo : un appui long de 3 secondes active ou désactive le mode propriétaire (geste caché).
// Sur Android, le navigateur interrompt parfois le geste (pointercancel) : on ne l'annule donc
// que si le doigt se lève ou bouge vraiment.
export function LogoAgora({ taille = 52 }: { taille?: number }) {
  const minuteur = useRef<number | null>(null);
  const depart = useRef<{ x: number; y: number } | null>(null);
  const stop = () => {
    if (minuteur.current) window.clearTimeout(minuteur.current);
    minuteur.current = null;
    depart.current = null;
  };
  useEffect(() => {
    window.addEventListener('touchend', stop);
    window.addEventListener('mouseup', stop);
    return () => {
      window.removeEventListener('touchend', stop);
      window.removeEventListener('mouseup', stop);
    };
  }, []);
  return (
    <div
      className="logo-geste"
      onPointerDown={(e) => {
        stop();
        depart.current = { x: e.clientX, y: e.clientY };
        minuteur.current = window.setTimeout(() => {
          minuteur.current = null;
          basculerProprio();
        }, 3000);
      }}
      onPointerMove={(e) => {
        const d = depart.current;
        if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14) stop();
      }}
      onPointerUp={stop}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Logo taille={taille} />
    </div>
  );
}

export function BadgeProprio() {
  const proprio = useEtat((e) => e.proprio);
  if (!proprio) return null;
  return (
    <span className="badge-proprio">
      <IcoCle />
      {t('proprio.badge')}
    </span>
  );
}

// Barre du haut d'une fiche ou de l'historique : elle reste visible quand on défile.
export function EnteteEcran({ titre, defautRetour = '', droite }: { titre?: string; defautRetour?: string; droite?: ReactNode }) {
  return (
    <div className="entete-ecran">
      <button className="bouton-rond" onClick={() => retour(defautRetour)} aria-label={t('commun.retour')}>
        <IcoRetour />
      </button>
      <div className="entete-ecran-titre">{titre}</div>
      <div className="entete-ecran-droite">
        <BadgeProprio />
        {droite}
      </div>
    </div>
  );
}

export function BandeauHorsLigne() {
  const horsLigne = useEtat((e) => e.horsLigne);
  const enregistreLe = useEtat((e) => e.enregistreLe);
  const catalogue = useEtat((e) => e.catalogue);
  if (!horsLigne || !catalogue) return null;
  return (
    <div className="bandeau bandeau-hors-ligne" role="status">
      <IcoHorsLigne />
      <p>
        <strong>{t('reseau.horsLigne')}</strong> {t('reseau.horsLigneTexte', { date: formatDateHeure(enregistreLe) })}
      </p>
    </div>
  );
}

export function BarreNav() {
  const route = useRoute();
  const catalogue = useEtat((e) => e.catalogue);
  const installees = useEtat((e) => e.installees);
  const n = estNatif()
    ? (catalogue?.applis || []).filter((a) => a.paquet && aUneMiseAJour(a, installees[a.paquet])).length
    : 0;
  const onglets: { cle: string; chemin: string; libelle: string; nombre?: number; Ico: typeof IcoMaj; actif: boolean }[] = [
    { cle: 'catalogue', chemin: '', libelle: t('nav.catalogue'), Ico: IcoGrille, actif: route.ecran === 'catalogue' || route.ecran === 'fiche' || route.ecran === 'historique' },
    ...(estNatif()
      ? [{ cle: 'maj', chemin: 'mises-a-jour', libelle: t('nav.misesAJour'), nombre: n, Ico: IcoMaj, actif: route.ecran === 'misesAJour' }]
      : []),
    { cle: 'reglages', chemin: 'reglages', libelle: t('nav.reglages'), Ico: IcoReglages, actif: route.ecran === 'reglages' },
  ];
  return (
    <nav className="barre-nav" aria-label={t('nav.principale')}>
      <div className="barre-nav-interne" style={{ gridTemplateColumns: `repeat(${onglets.length}, minmax(0, 1fr))` }}>
        {onglets.map(({ cle, chemin, libelle, nombre, Ico, actif }) => (
          <a
            key={cle}
            href={`#/${chemin}`}
            className={actif ? 'onglet actif' : 'onglet'}
            aria-current={actif ? 'page' : undefined}
            aria-label={nombre ? t('nav.misesAJourN', { n: nombre }) : undefined}
            onClick={(e) => {
              e.preventDefault();
              aller(chemin);
            }}
          >
            <span className="onglet-ico">
              <Ico />
              {!!nombre && <span className="onglet-nombre">{nombre}</span>}
            </span>
            <span>{libelle}</span>
          </a>
        ))}
      </div>
    </nav>
  );
}
