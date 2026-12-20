import { t } from '../i18n';
import { aUneMiseAJour, derniere, visibleAuCatalogue, type Appli } from '../lib/catalogue';
import { toutMettreAJour } from '../lib/actions';
import { aller } from '../lib/route';
import { useEtat } from '../lib/store';
import { BoutonAction } from '../components/BoutonAction';
import { IconeAppli } from '../components/IconeAppli';
import { BadgeProprio, BandeauHorsLigne } from '../components/Structure';

function Ligne({ appli, sousTitre }: { appli: Appli; sousTitre: string }) {
  return (
    <li className="ligne-appli">
      <a
        href={`#/appli/${appli.id}`}
        className="ligne-appli-lien"
        onClick={(e) => {
          e.preventDefault();
          aller(`appli/${appli.id}`);
        }}
      >
        <IconeAppli appli={appli} taille={48} />
        <div className="ligne-appli-texte">
          <span className="ligne-appli-nom">{appli.nom}</span>
          <span className="ligne-appli-meta">{sousTitre}</span>
        </div>
      </a>
      <div className="ligne-appli-action">
        <BoutonAction appli={appli} />
      </div>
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
        <h1 className="titre-fiche">{t('maj.titre')}</h1>
        <BadgeProprio />
      </header>
      <main className="contenu">
        <BandeauHorsLigne />
        {majs.length === 0 ? (
          <section className="carte carte-contour">
            <h2 className="carte-titre">{t('maj.aucune')}</h2>
            <p className="petit sourdine">{t('maj.aucuneTexte')}</p>
          </section>
        ) : (
          <>
            <div className="rangee-titre">
              <h2 className="etiquette-section">{t('maj.disponibles')} · {majs.length}</h2>
              <button className="bouton bouton-compact bouton-egee" onClick={() => toutMettreAJour()}>
                {t('boutons.toutMettreAJour')}
              </button>
            </div>
            <ul className="liste-applis">
              {majs.map((a) => (
                <Ligne key={a.id} appli={a} sousTitre={t('maj.deA', { de: installees[a.paquet!].versionName, a: derniere(a)!.version })} />
              ))}
            </ul>
          </>
        )}
        {aJour.length > 0 && (
          <>
            <h2 className="etiquette-section">{t('maj.aJour')} · {aJour.length}</h2>
            <ul className="liste-applis">
              {aJour.map((a) => (
                <Ligne key={a.id} appli={a} sousTitre={`v${installees[a.paquet!].versionName}`} />
              ))}
            </ul>
          </>
        )}
        {absentes.length > 0 && (
          <>
            <h2 className="etiquette-section">{t('maj.nonInstallees')} · {absentes.length}</h2>
            <ul className="liste-applis">
              {absentes.map((a) => (
                <Ligne key={a.id} appli={a} sousTitre={`v${derniere(a)!.version}`} />
              ))}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}
