import { useMemo, useState, type MouseEvent } from 'react';
import { t } from '../i18n';
import {
  aUneMiseAJour,
  derniere,
  derniereTest,
  estNatif,
  ID_AGORA,
  parNouveaute,
  resumeNotes,
  SITE,
  urlMedia,
  visibleAuCatalogue,
  type Appli,
} from '../lib/catalogue';
import { chargerCatalogue, copier, toutMettreAJour } from '../lib/actions';
import { useDecor } from '../lib/barre';
import { styleAppli } from '../lib/couleurs';
import { aller } from '../lib/route';
import { ouvrirDialogue, useEtat } from '../lib/store';
import { formatDate, ilYa, typo } from '../lib/format';
import { BoutonAction } from '../components/BoutonAction';
import { IconeAppli } from '../components/IconeAppli';
import { ImageCache } from '../components/ImageCache';
import { IcoChercher, IcoFermer, IcoTelecharger } from '../components/Icones';
import { Paysage } from '../components/Paysage';
import { BadgeProprio, BandeauHorsLigne, LogoAgora } from '../components/Structure';

const versFiche = (id: string) => (e: MouseEvent) => {
  e.preventDefault();
  aller(`appli/${id}`);
};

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
      <a href={`#/appli/${appli.id}`} className="ligne-appli-lien" onClick={versFiche(appli.id)}>
        <IconeAppli appli={appli} taille={64} />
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

// La dernière sortie, en grand : sa couleur, ses captures, et ce qui est nouveau.
function Vedette({ appli }: { appli: Appli }) {
  const d = derniere(appli);
  const resume = resumeNotes(d);
  const captures = appli.captures.slice(0, 3);
  return (
    <article className="vedette" style={styleAppli(appli)}>
      {captures.length > 0 && (
        <a href={`#/appli/${appli.id}`} className={`vedette-scene vedette-${captures.length}`} onClick={versFiche(appli.id)} tabIndex={-1} aria-hidden>
          {captures.map((c) => (
            <span key={c} className="vedette-ecran">
              <ImageCache src={urlMedia(c)!} alt="" className="capture-img" />
            </span>
          ))}
        </a>
      )}
      <div className="vedette-texte">
        <a href={`#/appli/${appli.id}`} className="vedette-tete" onClick={versFiche(appli.id)}>
          <IconeAppli appli={appli} taille={60} />
          <span className="ligne-appli-texte">
            <span className="vedette-nom">{appli.nom}</span>
            {appli.descriptionCourte && <span className="ligne-appli-desc">{appli.descriptionCourte}</span>}
          </span>
        </a>
        {d && resume && (
          <p className="vedette-nouveau">
            <strong>{t('catalogue.nouveauDans', { version: d.version })}</strong>
            <span>{typo(resume)}</span>
          </p>
        )}
        <BoutonAction appli={appli} taille="grand" />
      </div>
    </article>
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
    <section className="panneau panneau-cobalt">
      <h2 className="panneau-titre">{t('web.installerAgoraTitre')}</h2>
      <p>{t('web.installerAgoraTexte')}</p>
      <div className="rangee-boutons">
        {v?.apk && (
          <a className="bouton bouton-blanc" href={v.apk.url} download>
            <IcoTelecharger />
            {t('web.telechargerAgora')}
          </a>
        )}
        <button className="bouton bouton-clair" onClick={aide}>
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
  useDecor('#1652CC', true, 170);

  const applis = useMemo(() => (catalogue?.applis || []).filter((a) => visibleAuCatalogue(a, proprio)), [catalogue, proprio]);
  const q = (recherche ?? '').trim().toLocaleLowerCase('fr');
  const vedette = useMemo(() => applis.filter((a) => a.id !== ID_AGORA && derniere(a)).sort(parNouveaute)[0], [applis]);
  const liste = q ? applis.filter((a) => `${a.nom} ${a.descriptionCourte}`.toLocaleLowerCase('fr').includes(q)) : applis.filter((a) => a !== vedette);
  const majs = estNatif() ? applis.filter((a) => a.paquet && aUneMiseAJour(a, installees[a.paquet])) : [];
  const agora = catalogue?.applis.find((a) => a.id === ID_AGORA);

  return (
    <div className="ecran ecran-accueil">
      <Paysage />
      <div className="feuille">
        <header className="entete-catalogue">
          <LogoAgora />
          <div className="marque">
            <h1 className="marque-nom">{t('app.nom')}</h1>
            <div className="marque-slogan">{t('app.slogan')}</div>
          </div>
          <button
            className="bouton-rond"
            aria-label={recherche === null ? t('commun.rechercher') : t('commun.effacerRecherche')}
            onClick={() => setRecherche(recherche === null ? '' : null)}
          >
            {recherche === null ? <IcoChercher /> : <IcoFermer />}
          </button>
        </header>

        <main className="contenu">
          <BadgeProprio />
          {recherche !== null && (
            <label className="champ">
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

          {!q && majs.length > 0 && (
            <section className="panneau panneau-terre panneau-maj">
              <div className="pile-icones" aria-hidden>
                {majs.slice(0, 3).map((a) => (
                  <IconeAppli key={a.id} appli={a} taille={46} />
                ))}
              </div>
              <div className="panneau-maj-texte">
                <h2>{t('catalogue.majDispo', { n: majs.length })}</h2>
                <p>{majs.map((a) => a.nom).join(', ')}</p>
              </div>
              <button className="bouton bouton-blanc" onClick={() => toutMettreAJour()}>
                {majs.length > 1 ? t('boutons.toutMettreAJour') : t('boutons.mettreAJour')}
              </button>
            </section>
          )}

          {proprio && catalogue && catalogue.problemes.length > 0 && (
            <section className="carte carte-alerte">
              <h2 className="carte-titre">{t('proprio.problemesTitre')}</h2>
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
              <button className="bouton bouton-principal" onClick={() => chargerCatalogue(true)}>
                {t('commun.reessayer')}
              </button>
            </div>
          )}

          {catalogue && (
            <>
              {!q && vedette && (
                <section className="bloc">
                  <h2 className="titre-section">{t('catalogue.vientDeSortir')}</h2>
                  <Vedette appli={vedette} />
                </section>
              )}
              {applis.length === 0 && <p className="etat-vide">{t('catalogue.vide')}</p>}
              {(q || liste.length > 0) && (
                <section className="bloc">
                  <h2 className="titre-section">{t(q ? 'catalogue.resultats' : vedette ? 'catalogue.autres' : 'catalogue.toutes')}</h2>
                  {q && liste.length === 0 && <p className="etat-vide">{t('catalogue.aucunResultat', { q: recherche!.trim() })}</p>}
                  <ul className="liste-applis">
                    {liste.map((a) => (
                      <LigneAppli key={a.id} appli={a} />
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}

          {!q && !estNatif() && <BanniereWeb agora={agora} />}

          {catalogue && !q && (
            <section className="partage">
              <div>
                <h2 className="partage-titre">{t('catalogue.partagerTitre')}</h2>
                <p className="petit sourdine">{SITE.replace(/^https:\/\//, '').replace(/\/$/, '')}</p>
              </div>
              <button className="bouton bouton-doux" onClick={() => copier(SITE)}>
                {t('catalogue.copierLien')}
              </button>
            </section>
          )}

          {catalogue && !horsLigne && enregistreLe && <p className="ligne-etat">{t('catalogue.aJourIlYa', { quand: ilYa(enregistreLe) })}</p>}
        </main>
      </div>
    </div>
  );
}
