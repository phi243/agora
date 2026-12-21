import type { ReactNode } from 'react';
import { t } from '../i18n';
import { aUneMiseAJour, derniere, resumeNotes, visibleAuCatalogue, type Appli } from '../lib/catalogue';
import { toutMettreAJour } from '../lib/actions';
import { styleAppli } from '../lib/couleurs';
import { aller } from '../lib/route';
import { useEtat } from '../lib/store';
import { typo } from '../lib/format';
import { BoutonAction } from '../components/BoutonAction';
import { IconeAppli } from '../components/IconeAppli';
import { Couronne } from '../components/Paysage';
import { BadgeProprio, BandeauHorsLigne } from '../components/Structure';

function Ligne({ appli, sousTitre, children }: { appli: Appli; sousTitre: string; children?: ReactNode }) {
  return (
    <li className={children ? 'ligne-maj' : undefined} style={children ? styleAppli(appli) : undefined}>
      <div className="ligne-appli">
        <a
          href={`#/appli/${appli.id}`}
          className="ligne-appli-lien"
          onClick={(e) => {
            e.preventDefault();
            aller(`appli/${appli.id}`);
          }}
        >
          <IconeAppli appli={appli} taille={52} />
          <div className="ligne-appli-texte">
            <span className="ligne-appli-nom">{appli.nom}</span>
            <span className="ligne-appli-meta">{sousTitre}</span>
          </div>
        </a>
        <div className="ligne-appli-action">
          <BoutonAction appli={appli} />
        </div>
      </div>
      {children}
    </li>
  );
}

export function MisesAJour() {
  const catalogue = useEtat((e) => e.catalogue);
  const installees = useEtat((e) => e.installees);
  const proprio = useEtat((e) => e.proprio);
  const applis = (catalogue?.applis || []).filter((a) => a.type === 'apk' && a.paquet && visibleAuCatalogue(a, proprio));
  const majs = applis.filter((a) => aUneMiseAJour(a, installees[a.paquet!]));
  const aJour = applis.filter((a) => installees[a.paquet!] && !aUneMiseAJour(a, installees[a.paquet!]));
  const absentes = applis.filter((a) => !installees[a.paquet!] && derniere(a)?.apk);

  return (
    <div className="ecran">
      <header className="entete-simple">
        <h1 className="titre-ecran">{t('maj.titre')}</h1>
        <BadgeProprio />
      </header>
      <main className="contenu">
        <BandeauHorsLigne />
        {majs.length === 0 ? (
          <section className="tout-a-jour">
            <Couronne />
            <h2 className="titre-fiche">{t('maj.aucune')}</h2>
            <p className="sourdine">{t('maj.aucuneTexte')}</p>
          </section>
        ) : (
          <section className="bloc">
            <h2 className="titre-section">{t('catalogue.majDispo', { n: majs.length })}</h2>
            <ul className="liste-maj">
              {majs.map((a) => (
                <Ligne key={a.id} appli={a} sousTitre={t('maj.deA', { de: installees[a.paquet!].versionName, a: derniere(a)!.version })}>
                  <p className="ligne-maj-note">{typo(resumeNotes(derniere(a))) || t('fiche.pasDeNotes')}</p>
                </Ligne>
              ))}
            </ul>
            {majs.length > 1 && (
              <button className="bouton bouton-grand bouton-terre" onClick={() => toutMettreAJour()}>
                {t('boutons.toutMettreAJour')}
              </button>
            )}
          </section>
        )}
        {aJour.length > 0 && (
          <section className="bloc">
            <h2 className="titre-section">{t('maj.aJour')}</h2>
            <ul className="liste-applis">
              {aJour.map((a) => (
                <Ligne key={a.id} appli={a} sousTitre={`v${installees[a.paquet!].versionName}`} />
              ))}
            </ul>
          </section>
        )}
        {absentes.length > 0 && (
          <section className="bloc">
            <h2 className="titre-section">{t('maj.nonInstallees')}</h2>
            <ul className="liste-applis">
              {absentes.map((a) => (
                <Ligne key={a.id} appli={a} sousTitre={`v${derniere(a)!.version}`} />
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
