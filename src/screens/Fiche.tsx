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
import { aller } from '../lib/route';
import { ouvrirDialogue, useEtat } from '../lib/store';
import { formatDate, formatDateCourte } from '../lib/format';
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
        <button className="bouton bouton-compact bouton-contour" onClick={() => aller('')}>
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
      <h2 className="etiquette-section">{t('fiche.captures')}</h2>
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

  return (
    <div className="ecran">
      <EnteteEcran
        droite={
          <button
            className="bouton-icone"
            aria-label={t('commun.partager')}
            onClick={() => partager(appli.nom, t('fiche.partagerTexte', { nom: appli.nom }), lienFiche(appli))}
          >
            <IcoPartager />
          </button>
        }
      />
      <main className="contenu">
        <BandeauHorsLigne />

        <div className="fiche-tete">
          <IconeAppli appli={appli} taille={76} />
          <div className="fiche-tete-texte">
            <h1 className="titre-fiche">{appli.nom}</h1>
            {d && <div className="sourdine petit">{t('fiche.versionDate', { version: d.version, date: formatDate(d.date) })}</div>}
            {inst && <div className="info-installee">{t('fiche.surCeTelephone', { version: inst.versionName })}</div>}
            {proprio && appli.paquet && <div className="mono petit sourdine">{appli.paquet}</div>}
          </div>
        </div>

        <div className="fiche-actions">
          <BoutonAction appli={appli} taille="grand" />
        </div>
        {appli.type === 'site' && <p className="petit sourdine">{t('fiche.siteInfo')}</p>}

        {nouveautes.length > 0 ? (
          <section className="carte carte-terre">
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
            <section className="carte carte-terre">
              <h2 className="carte-titre">{t('fiche.nouveautes', { version: d.version })}</h2>
              <Notes texte={d.notes} />
            </section>
          )
        )}

        <Captures appli={appli} />

        {(appli.description || appli.descriptionCourte) && (
          <section className="bloc">
            <h2 className="etiquette-section">{t('fiche.aPropos')}</h2>
            <Notes texte={appli.description || appli.descriptionCourte} />
          </section>
        )}

        {proprio && d && (
          <section className="bloc">
            <h2 className="etiquette-section">{t('fiche.detailsTechniques')} · {d.version}</h2>
            <DetailsTechniques version={d} />
          </section>
        )}

        {tests.length > 0 && (
          <section className="bloc">
            <h2 className="etiquette-section">{t('fiche.versionsTest')}</h2>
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
            className="lien-ligne"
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
