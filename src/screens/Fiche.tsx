import { t } from '../i18n';
import {
  derniere,
  estNatif,
  nouveautesDepuis,
  urlMedia,
  versionsVisibles,
  type Appli,
} from '../lib/catalogue';
import { lienFiche, partager } from '../lib/actions';
import { useDecor } from '../lib/barre';
import { couleurAppli, estClaire, styleAppli } from '../lib/couleurs';
import { aller } from '../lib/route';
import { ouvrirDialogue, useEtat } from '../lib/store';
import { formatDate, formatDateCourte, formatTaille } from '../lib/format';
import { BoutonAction } from '../components/BoutonAction';
import { DetailsTechniques } from '../components/DetailsTechniques';
import { IconeAppli } from '../components/IconeAppli';
import { ImageCache } from '../components/ImageCache';
import { IcoChevron, IcoPartager } from '../components/Icones';
import { Notes } from '../components/Notes';
import { BandeauHorsLigne, EnteteEcran } from '../components/Structure';

export function Introuvable() {
  return (
    <div className="ecran">
      <EnteteEcran />
      <main className="contenu">
        <p className="etat-vide">{t('fiche.introuvable')}</p>
        <button className="bouton bouton-principal" onClick={() => aller('')}>
          {t('fiche.retourCatalogue')}
        </button>
      </main>
    </div>
  );
}

function Captures({ appli }: { appli: Appli }) {
  if (!appli.captures.length) return null;
  const total = appli.captures.length;
  return (
    <section className="bloc">
      <h2 className="titre-section">{t('fiche.captures')}</h2>
      <div className="captures" tabIndex={0} aria-label={t('fiche.captures')}>
        {appli.captures.map((c, i) => {
          const src = urlMedia(c)!;
          const titre = t('fiche.capture', { n: i + 1, total });
          return (
            <button
              key={c}
              className="capture"
              aria-label={titre}
              onClick={() => ouvrirDialogue({ titre, corps: null, actions: [], image: src })}
            >
              <ImageCache src={src} alt={titre} className="capture-img" />
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function Fiche({ appli }: { appli: Appli }) {
  const installees = useEtat((e) => e.installees);
  const proprio = useEtat((e) => e.proprio);
  const d = derniere(appli);
  const inst = appli.paquet ? installees[appli.paquet] : undefined;
  const nouveautes = inst ? nouveautesDepuis(appli, inst, proprio) : [];
  const toutes = versionsVisibles(appli, proprio);
  const tests = proprio ? appli.versions.filter((v) => v.test) : [];
  const couleur = couleurAppli(appli);
  useDecor(couleur, !estClaire(couleur), 120);

  return (
    <div className="ecran ecran-fiche" style={styleAppli(appli)}>
      <EnteteEcran
        titre={appli.nom}
        droite={
          <button
            className="bouton-rond"
            aria-label={t('commun.partager')}
            onClick={() => partager(appli.nom, t('fiche.partagerTexte', { nom: appli.nom }), lienFiche(appli))}
          >
            <IcoPartager />
          </button>
        }
      />
      <div className="fiche-aplat" aria-hidden />
      <main className="contenu">
        <div className="fiche-tete">
          <IconeAppli appli={appli} taille={104} />
          <h1 className="titre-fiche">{appli.nom}</h1>
          {appli.descriptionCourte && <p className="fiche-accroche">{appli.descriptionCourte}</p>}
          {inst && <div className="pastille pastille-egee">{t('fiche.surCeTelephone', { version: inst.versionName })}</div>}
          {proprio && appli.paquet && <div className="mono sourdine">{appli.paquet}</div>}
        </div>
        <BandeauHorsLigne />

        <div className="fiche-actions">
          <BoutonAction appli={appli} taille="grand" />
        </div>
        {d && (
          <dl className="fiche-infos">
            <div>
              <dt>{t('fiche.infoVersion')}</dt>
              <dd>{d.version}</dd>
            </div>
            <div>
              <dt>{t(d.apk ? 'fiche.infoTaille' : 'fiche.infoType')}</dt>
              <dd>{d.apk ? formatTaille(d.apk.taille) : t('fiche.infoSite')}</dd>
            </div>
            <div>
              <dt>{t('fiche.infoDate')}</dt>
              <dd>{formatDate(d.date)}</dd>
            </div>
          </dl>
        )}
        {appli.type === 'site' && <p className="petit sourdine">{t('fiche.siteInfo')}</p>}

        {nouveautes.length > 0 ? (
          <section className="carte carte-appli">
            <h2 className="carte-titre">{t('fiche.nouveautesDepuis')}</h2>
            <p className="carte-sous-titre">{t('fiche.deA', { de: inst!.versionName, a: d!.version })}</p>
            {nouveautes.map((v) => (
              <div key={v.tag} className="nouveaute">
                <div className="nouveaute-version">
                  {v.version} · {formatDateCourte(v.date)}
                  {v.test && <span className="pastille pastille-test">{t('historique.test')}</span>}
                </div>
                <Notes texte={v.notes} vide={t('fiche.pasDeNotes')} />
              </div>
            ))}
          </section>
        ) : (
          d &&
          d.notes && (
            <section className="carte carte-appli">
              <h2 className="carte-titre">{t('fiche.nouveautes', { version: d.version })}</h2>
              <Notes texte={d.notes} />
            </section>
          )
        )}

        <Captures appli={appli} />

        {(appli.description || appli.descriptionCourte) && (
          <section className="bloc">
            <h2 className="titre-section">{t('fiche.aPropos')}</h2>
            <Notes texte={appli.description || appli.descriptionCourte} />
          </section>
        )}

        {proprio && d && (
          <section className="bloc">
            <h2 className="titre-section">{t('fiche.detailsTechniques')}</h2>
            <div className="carte carte-neutre">
              <DetailsTechniques version={d} />
            </div>
          </section>
        )}

        {tests.length > 0 && (
          <section className="bloc">
            <h2 className="titre-section">{t('fiche.versionsTest')}</h2>
            {tests.slice(0, 3).map((v) => (
              <div key={v.tag} className="carte carte-test">
                <div className="version-ligne">
                  <span className="numero-version">{v.version}</span>
                  <span className="pastille pastille-test">{t('historique.test')}</span>
                </div>
                <Notes texte={v.notes} vide={t('fiche.pasDeNotes')} />
                <DetailsTechniques version={v} />
                {estNatif() && v.apk && <BoutonAction appli={appli} version={v} />}
              </div>
            ))}
          </section>
        )}

        {toutes.length > 0 && (
          <a
            href={`#/appli/${appli.id}/historique`}
            className="carte carte-neutre lien-ligne"
            onClick={(e) => {
              e.preventDefault();
              aller(`appli/${appli.id}/historique`);
            }}
          >
            {t('fiche.historique')}
            <span className="lien-ligne-droite">
              {t('fiche.nbVersions', { n: toutes.length })}
              <IcoChevron />
            </span>
          </a>
        )}
      </main>
    </div>
  );
}
