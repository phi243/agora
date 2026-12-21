import type { ReactNode } from 'react';
import { t, LANGUES, langueCourante } from '../i18n';
import { DEPOT, estNatif, SITE } from '../lib/catalogue';
import { autoriserInstallation, basculerProprio, chargerCatalogue, copier, ouvrirLien, partager } from '../lib/actions';
import { setEtat, useEtat, type Theme } from '../lib/store';
import { formatDateHeure } from '../lib/format';
import { BadgeProprio } from '../components/Structure';
import { IcoActualiser, IcoCle, IcoCode, IcoCopier, IcoExterne, IcoLangue, IcoPartager, IcoTelephone, Logo } from '../components/Icones';

function Rangee({ ico, titre, texte, children }: { ico: ReactNode; titre: string; texte?: ReactNode; children?: ReactNode }) {
  return (
    <div className="rangee">
      <span className="rangee-ico">{ico}</span>
      <div className="rangee-texte">
        <h3>{titre}</h3>
        {texte && <p>{texte}</p>}
      </div>
      {children && <div className="rangee-action">{children}</div>}
    </div>
  );
}

export function Reglages() {
  const theme = useEtat((e) => e.theme);
  const peutInstaller = useEtat((e) => e.peutInstaller);
  const enregistreLe = useEtat((e) => e.enregistreLe);
  const catalogue = useEtat((e) => e.catalogue);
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
        <BadgeProprio />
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
            {estNatif() && (
              <Rangee ico={<IcoTelephone />} titre={t('reglages.autorisation')} texte={peutInstaller ? t('reglages.autorisationOui') : t('reglages.autorisationNon')}>
                {!peutInstaller && (
                  <button className="bouton bouton-principal" onClick={() => autoriserInstallation()}>
                    {t('reglages.autoriser')}
                  </button>
                )}
              </Rangee>
            )}
            <Rangee
              ico={<IcoActualiser />}
              titre={catalogue ? t('reglages.catalogueGenere', { date: formatDateHeure(catalogue.genereLe) }) : t('reglages.catalogue')}
              texte={enregistreLe && t('reglages.catalogueEnregistre', { date: formatDateHeure(enregistreLe) })}
            >
              <button className="bouton bouton-doux" disabled={chargement} onClick={() => chargerCatalogue(true)}>
                {t('reglages.actualiser')}
              </button>
            </Rangee>
            <Rangee ico={<IcoLangue />} titre={t('reglages.langue')} texte={langues.length === 1 ? langues[0][1].nom : undefined}>
              {langues.length > 1 && (
                <div className="segments" role="radiogroup" aria-label={t('reglages.langue')}>
                  {langues.map(([code, { nom }]) => (
                    <button key={code} role="radio" aria-checked={langueCourante() === code} className={langueCourante() === code ? 'segment actif' : 'segment'}>
                      {nom}
                    </button>
                  ))}
                </div>
              )}
            </Rangee>
          </div>
        </section>

        <section className="bloc">
          <h2 className="titre-section">{t('reglages.partager')}</h2>
          <div className="groupe">
            <Rangee ico={<IcoPartager />} titre={SITE.replace(/^https:\/\//, '').replace(/\/$/, '')} texte={t('reglages.partagerTexte')} />
            <div className="rangee-boutons groupe-boutons">
              <button className="bouton bouton-doux" onClick={() => copier(SITE)}>
                <IcoCopier />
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
            <div className="groupe groupe-test">
              <Rangee ico={<IcoCle taille={22} />} titre={t('proprio.actif')} texte={t('proprio.explication')} />
              <div className="rangee-boutons groupe-boutons">
                <button className="bouton bouton-test" onClick={() => basculerProprio()}>
                  {t('proprio.desactiver')}
                </button>
              </div>
            </div>
          </section>
        )}

        <section className="bloc">
          <h2 className="titre-section">{t('reglages.aPropos')}</h2>
          <div className="groupe">
            <Rangee ico={<Logo taille={44} />} titre={t('reglages.versionAgora', { version: versionAgora })} texte={t('app.slogan')} />
            <button className="rangee rangee-lien" onClick={() => ouvrirLien(`https://github.com/${DEPOT}`)}>
              <span className="rangee-ico">
                <IcoCode />
              </span>
              <span className="rangee-texte">
                <span className="rangee-titre-lien">{t('reglages.codeSource')}</span>
              </span>
              <IcoExterne taille={20} />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
