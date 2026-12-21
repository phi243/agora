import type { ReactNode } from 'react';
import { t, LANGUES, langueCourante } from '../i18n';
import { DEPOT, estNatif, SITE } from '../lib/catalogue';
import { autoriserInstallation, basculerProprio, chargerCatalogue, copier, ouvrirLien, partager } from '../lib/actions';
import { setEtat, useEtat, type Theme } from '../lib/store';
import { ilYa } from '../lib/format';
import { IcoActualiser, IcoExterne } from '../components/Icones';

function Rangee({ titre, children }: { titre: string; children?: ReactNode }) {
  return (
    <div className="rangee">
      <h3 className="rangee-texte">{titre}</h3>
      {children}
    </div>
  );
}

export function Reglages() {
  const theme = useEtat((e) => e.theme);
  const peutInstaller = useEtat((e) => e.peutInstaller);
  const enregistreLe = useEtat((e) => e.enregistreLe);
  const chargement = useEtat((e) => e.chargement);
  const proprio = useEtat((e) => e.proprio);
  const versionAgora = useEtat((e) => e.versionAgora);
  const langues = Object.entries(LANGUES);
  const themes: { v: Theme; l: string }[] = [
    { v: 'auto', l: t('reglages.themeAuto') },
    { v: 'clair', l: t('reglages.themeClair') },
    { v: 'sombre', l: t('reglages.themeSombre') },
  ];
  return (
    <div className="ecran">
      <header className="entete-simple">
        <h1 className="titre-ecran">{t('reglages.titre')}</h1>
      </header>
      <main className="contenu">
        <section className="bloc">
          <h2 className="titre-section" id="theme-titre">{t('reglages.apparence')}</h2>
          <div className="themes" role="radiogroup" aria-labelledby="theme-titre">
            {themes.map(({ v, l }) => (
              <button key={v} role="radio" aria-checked={theme === v} className={theme === v ? 'theme actif' : 'theme'} onClick={() => setEtat({ theme: v })}>
                <span className={`theme-vue theme-${v}`} aria-hidden>
                  <span className="theme-ciel" />
                </span>
                <span>{l}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="bloc">
          <h2 className="titre-section">{t('reglages.catalogue')}</h2>
          <div className="groupe">
            <Rangee titre={enregistreLe ? t('reglages.actualise', { quand: ilYa(enregistreLe) }) : t('reseau.jamaisCharge')}>
              <button className="bouton bouton-doux" disabled={chargement} onClick={() => chargerCatalogue(true)}>
                <IcoActualiser taille={19} className={chargement ? 'tourne' : undefined} />
                {t('reglages.actualiser')}
              </button>
            </Rangee>
            {estNatif() && peutInstaller === false && (
              <Rangee titre={t('reglages.autorisation')}>
                <button className="bouton bouton-principal" onClick={() => autoriserInstallation()}>
                  {t('reglages.autoriser')}
                </button>
              </Rangee>
            )}
            {langues.length > 1 && (
              <Rangee titre={t('reglages.langue')}>
                <div className="segments" role="radiogroup" aria-label={t('reglages.langue')}>
                  {langues.map(([code, { nom }]) => (
                    <button key={code} role="radio" aria-checked={langueCourante() === code} className={langueCourante() === code ? 'segment actif' : 'segment'}>
                      {nom}
                    </button>
                  ))}
                </div>
              </Rangee>
            )}
          </div>
        </section>

        <section className="bloc">
          <h2 className="titre-section">{t('reglages.partager')}</h2>
          <div className="groupe">
            <Rangee titre={SITE.replace(/^https:\/\//, '').replace(/\/$/, '')} />
            <div className="rangee-boutons groupe-boutons">
              <button className="bouton bouton-doux" onClick={() => copier(SITE)}>
                {t('catalogue.copierLien')}
              </button>
              <button className="bouton bouton-principal" onClick={() => partager('Agora', t('app.slogan'), SITE)}>
                {t('commun.partager')}
              </button>
            </div>
          </div>
        </section>

        {proprio && (
          <section className="bloc">
            <h2 className="titre-section">{t('proprio.badge')}</h2>
            <button className="bouton bouton-test bouton-grand" onClick={() => basculerProprio()}>
              {t('proprio.desactiver')}
            </button>
          </section>
        )}

        <section className="bloc">
          <h2 className="titre-section">{t('reglages.aPropos')}</h2>
          <div className="groupe">
            <Rangee titre={t('reglages.versionAgora', { version: versionAgora })} />
            <button className="rangee rangee-lien" onClick={() => ouvrirLien(`https://github.com/${DEPOT}`)}>
              <span className="rangee-texte rangee-titre-lien">{t('reglages.codeSource')}</span>
              <IcoExterne taille={20} />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
