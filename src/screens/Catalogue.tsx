import { useMemo, useState } from 'react';
import { t } from '../i18n';
import {
  aUneMiseAJour,
  derniere,
  derniereTest,
  estNatif,
  ID_AGORA,
  SITE,
  visibleAuCatalogue,
  type Appli,
} from '../lib/catalogue';
import { chargerCatalogue, copier, toutMettreAJour } from '../lib/actions';
import { aller } from '../lib/route';
import { ouvrirDialogue, useEtat } from '../lib/store';
import { formatDate, ilYa } from '../lib/format';
import { BoutonAction } from '../components/BoutonAction';
import { IconeAppli } from '../components/IconeAppli';
import { IcoChercher, IcoFermer, IcoTelecharger } from '../components/Icones';
import { BadgeProprio, BandeauHorsLigne, Frise, LogoAgora } from '../components/Structure';

function LigneAppli({ appli }: { appli: Appli }) {
  const proprio = useEtat((e) => e.proprio);
  const d = derniere(appli);
  const test = proprio ? derniereTest(appli) : null;
  const meta =
    appli.type === 'site'
      ? `${t('catalogue.site')}${d ? ` · ${formatDate(d.date)}` : ''}`
      : d
        ? t('catalogue.derniereVersion', { version: d.version, date: formatDate(d.date) })
        : t('catalogue.testSeulement');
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
        <IconeAppli appli={appli} />
        <div className="ligne-appli-texte">
          <span className="ligne-appli-nom">{appli.nom}</span>
          {appli.descriptionCourte && <span className="ligne-appli-desc">{appli.descriptionCourte}</span>}
          <span className="ligne-appli-meta">
            {meta}
            {test && <span className="pastille pastille-test">{t('historique.test')} {test.version}</span>}
          </span>
        </div>
      </a>
      <div className="ligne-appli-action">
        <BoutonAction appli={appli} />
      </div>
    </li>
  );
}

function BanniereWeb({ agora }: { agora?: Appli }) {
  const v = agora ? derniere(agora) : null;
  const aide = () =>
    ouvrirDialogue({
      titre: t('web.aideTitre'),
      ton: 'info',
      corps: (
        <ol className="etapes">
          <li>{t('web.aideEtape1')}</li>
          <li>{t('web.aideEtape2')}</li>
          <li>{t('web.aideEtape3')}</li>
          <li>{t('web.aideEtape4')}</li>
        </ol>
      ),
      actions: [{ libelle: t('commun.ok'), style: 'principal' }],
    });
  return (
    <section className="carte carte-egee">
      <h2 className="carte-titre">{t('web.installerAgoraTitre')}</h2>
      <p>{t('web.installerAgoraTexte')}</p>
      <div className="rangee-boutons">
        {v?.apk && (
          <a className="bouton bouton-compact bouton-egee" href={v.apk.url} download>
            <IcoTelecharger />
            {t('web.telechargerAgora')}
          </a>
        )}
        <button className="bouton bouton-compact bouton-contour" onClick={aide}>
          {t('web.commentInstaller')}
        </button>
      </div>
    </section>
  );
}

export function Catalogue() {
  const catalogue = useEtat((e) => e.catalogue);
  const chargement = useEtat((e) => e.chargement);
  const installees = useEtat((e) => e.installees);
  const proprio = useEtat((e) => e.proprio);
  const enregistreLe = useEtat((e) => e.enregistreLe);
  const horsLigne = useEtat((e) => e.horsLigne);
  const [recherche, setRecherche] = useState<string | null>(null);

  const applis = useMemo(() => (catalogue?.applis || []).filter((a) => visibleAuCatalogue(a, proprio)), [catalogue, proprio]);
  const filtrees = useMemo(() => {
    if (!recherche?.trim()) return applis;
    const q = recherche.trim().toLocaleLowerCase('fr');
    return applis.filter((a) => `${a.nom} ${a.descriptionCourte}`.toLocaleLowerCase('fr').includes(q));
  }, [applis, recherche]);
  const majs = estNatif() ? applis.filter((a) => a.paquet && aUneMiseAJour(a, installees[a.paquet])) : [];
  const agora = catalogue?.applis.find((a) => a.id === ID_AGORA);

  return (
    <div className="ecran">
      <header className="entete-catalogue">
        <div className="entete-catalogue-ligne">
          <div className="marque">
            <LogoAgora />
            <div>
              <h1 className="marque-nom">{t('app.nom')}</h1>
              <div className="marque-slogan">{t('app.slogan')}</div>
            </div>
          </div>
          <div className="entete-ecran-droite">
            <button
              className="bouton-rond"
              aria-label={recherche === null ? t('commun.rechercher') : t('commun.effacerRecherche')}
              onClick={() => setRecherche(recherche === null ? '' : null)}
            >
              {recherche === null ? <IcoChercher /> : <IcoFermer />}
            </button>
          </div>
        </div>
        <Frise />
        {proprio && (
          <div className="ligne-proprio">
            <BadgeProprio />
          </div>
        )}
      </header>

      <main className="contenu">
        {recherche !== null && (
          <label className="champ-recherche">
            <IcoChercher />
            <input
              type="search"
              autoFocus
              value={recherche}
              placeholder={t('catalogue.rechercherPlaceholder')}
              aria-label={t('catalogue.rechercherPlaceholder')}
              onChange={(e) => setRecherche(e.target.value)}
            />
          </label>
        )}

        <BandeauHorsLigne />

        {!estNatif() && <BanniereWeb agora={agora} />}

        {majs.length > 0 && (
          <section className="carte carte-egee carte-maj">
            <div>
              <h2 className="carte-titre-simple">{t('catalogue.majDispo', { n: majs.length })}</h2>
              <p className="petit">{majs.map((a) => a.nom).join(', ')}</p>
            </div>
            <button className="bouton bouton-compact bouton-egee" onClick={() => toutMettreAJour()}>
              {t('boutons.toutMettreAJour')}
            </button>
          </section>
        )}

        {proprio && catalogue && catalogue.problemes.length > 0 && (
          <section className="carte carte-alerte">
            <h2 className="carte-titre-simple">{t('proprio.problemesTitre')}</h2>
            <p className="petit">{t('proprio.problemesTexte')}</p>
            <ul className="liste-problemes">
              {catalogue.problemes.map((p, i) => (
                <li key={i}>
                  <span className="mono">{p.tag}</span> — {p.message}
                </li>
              ))}
            </ul>
          </section>
        )}

        {!catalogue && chargement && <p className="etat-vide">{t('catalogue.chargement')}</p>}
        {!catalogue && !chargement && (
          <div className="etat-vide">
            <p>{t('reseau.jamaisCharge')}</p>
            <button className="bouton bouton-compact bouton-contour" onClick={() => chargerCatalogue(true)}>
              {t('commun.reessayer')}
            </button>
          </div>
        )}

        {catalogue && (
          <>
            <h2 className="etiquette-section">
              {t('catalogue.titreSection')} · {t('catalogue.nbApplis', { n: applis.length })}
            </h2>
            {applis.length === 0 && <p className="etat-vide">{t('catalogue.vide')}</p>}
            {recherche && filtrees.length === 0 && <p className="etat-vide">{t('catalogue.aucunResultat', { q: recherche })}</p>}
            <ul className="liste-applis">
              {filtrees.map((a) => (
                <LigneAppli key={a.id} appli={a} />
              ))}
            </ul>
          </>
        )}

        {catalogue && (
          <section className="carte carte-contour carte-partage">
            <div className="carte-partage-texte">
              <h2 className="carte-titre-simple">{t('catalogue.partagerTitre')}</h2>
              <p className="petit sourdine">{SITE.replace(/^https:\/\//, '').replace(/\/$/, '')}</p>
            </div>
            <button className="bouton bouton-compact bouton-contour" onClick={() => copier(SITE)}>
              {t('catalogue.copierLien')}
            </button>
          </section>
        )}

        {catalogue && !horsLigne && enregistreLe && (
          <p className="ligne-etat">{t('catalogue.aJourIlYa', { quand: ilYa(enregistreLe) })}</p>
        )}
      </main>
    </div>
  );
}
