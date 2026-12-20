import { t, LANGUES, langueCourante } from '../i18n';
import { DEPOT, estNatif, SITE } from '../lib/catalogue';
import { autoriserInstallation, basculerProprio, chargerCatalogue, copier, ouvrirLien, partager } from '../lib/actions';
import { setEtat, useEtat, type Theme } from '../lib/store';
import { formatDateHeure } from '../lib/format';
import { BadgeProprio } from '../components/Structure';
import { IcoExterne } from '../components/Icones';

export function Reglages() {
  const theme = useEtat((e) => e.theme);
  const peutInstaller = useEtat((e) => e.peutInstaller);
  const enregistreLe = useEtat((e) => e.enregistreLe);
  const catalogue = useEtat((e) => e.catalogue);
  const chargement = useEtat((e) => e.chargement);
  const proprio = useEtat((e) => e.proprio);
  const versionAgora = useEtat((e) => e.versionAgora);
  const themes: { v: Theme; l: string }[] = [
    { v: 'auto', l: t('reglages.themeAuto') },
    { v: 'clair', l: t('reglages.themeClair') },
    { v: 'sombre', l: t('reglages.themeSombre') },
  ];
  return (
    <div className="ecran">
      <header className="entete-simple">
        <h1 className="titre-fiche">{t('reglages.titre')}</h1>
        <BadgeProprio />
      </header>
      <main className="contenu">
        <section className="bloc">
          <h2 className="etiquette-section" id="theme-titre">{t('reglages.apparence')}</h2>
          <div className="segments" role="radiogroup" aria-labelledby="theme-titre">
            {themes.map(({ v, l }) => (
              <button key={v} role="radio" aria-checked={theme === v} className={theme === v ? 'segment actif' : 'segment'} onClick={() => setEtat({ theme: v })}>
                {l}
              </button>
            ))}
          </div>
        </section>

        <section className="bloc">
          <h2 className="etiquette-section">{t('reglages.langue')}</h2>
          <div className="segments" role="radiogroup" aria-label={t('reglages.langue')}>
            {Object.entries(LANGUES).map(([code, { nom }]) => (
              <button key={code} role="radio" aria-checked={langueCourante() === code} className={langueCourante() === code ? 'segment actif' : 'segment'}>
                {nom}
              </button>
            ))}
          </div>
        </section>

        {estNatif() && (
          <section className="bloc">
            <h2 className="etiquette-section">{t('reglages.autorisation')}</h2>
            <p className="petit">{peutInstaller ? t('reglages.autorisationOui') : t('reglages.autorisationNon')}</p>
            {!peutInstaller && (
              <button className="bouton bouton-compact bouton-contour" onClick={() => autoriserInstallation()}>
                {t('reglages.autoriser')}
              </button>
            )}
          </section>
        )}

        <section className="bloc">
          <h2 className="etiquette-section">{t('reglages.catalogue')}</h2>
          {catalogue && <p className="petit">{t('reglages.catalogueGenere', { date: formatDateHeure(catalogue.genereLe) })}</p>}
          {enregistreLe && <p className="petit sourdine">{t('reglages.catalogueEnregistre', { date: formatDateHeure(enregistreLe) })}</p>}
          <button className="bouton bouton-compact bouton-contour" disabled={chargement} onClick={() => chargerCatalogue(true)}>
            {t('reglages.actualiser')}
          </button>
        </section>

        <section className="bloc">
          <h2 className="etiquette-section">{t('reglages.partager')}</h2>
          <p className="petit">{t('reglages.partagerTexte')}</p>
          <p className="mono petit">{SITE}</p>
          <div className="rangee-boutons">
            <button className="bouton bouton-compact bouton-contour" onClick={() => copier(SITE)}>
              {t('catalogue.copierLien')}
            </button>
            <button className="bouton bouton-compact bouton-contour" onClick={() => partager('Agora', t('app.slogan'), SITE)}>
              {t('commun.partager')}
            </button>
          </div>
        </section>

        {proprio && (
          <section className="bloc">
            <h2 className="etiquette-section">{t('proprio.badge')}</h2>
            <p className="petit">{t('proprio.explication')}</p>
            <button className="bouton bouton-compact bouton-contour" onClick={() => basculerProprio()}>
              {t('proprio.desactiver')}
            </button>
          </section>
        )}

        <section className="bloc">
          <h2 className="etiquette-section">{t('reglages.aPropos')}</h2>
          <p className="petit">{t('reglages.versionAgora', { version: versionAgora })}</p>
          <button className="lien-mono" onClick={() => ouvrirLien(`https://github.com/${DEPOT}`)}>
            <span>{t('reglages.codeSource')}</span>
            <IcoExterne />
          </button>
        </section>
      </main>
    </div>
  );
}
