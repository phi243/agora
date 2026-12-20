import { t } from '../i18n';
import { derniere, versionsVisibles, type Appli } from '../lib/catalogue';
import { useEtat } from '../lib/store';
import { formatDate } from '../lib/format';
import { DetailsTechniques } from '../components/DetailsTechniques';
import { Notes } from '../components/Notes';
import { BandeauHorsLigne, EnteteEcran } from '../components/Structure';

export function Historique({ appli }: { appli: Appli }) {
  const installees = useEtat((e) => e.installees);
  const proprio = useEtat((e) => e.proprio);
  const inst = appli.paquet ? installees[appli.paquet] : undefined;
  const d = derniere(appli);
  const versions = versionsVisibles(appli, proprio);

  return (
    <div className="ecran">
      <EnteteEcran surTitre={appli.nom} defautRetour={`appli/${appli.id}`} />
      <main className="contenu">
        <h1 className="titre-fiche">{t('historique.titre')}</h1>
        <BandeauHorsLigne />
        <ol className="frise-versions">
          {versions.map((v, i) => {
            const estDerniere = d?.tag === v.tag;
            const estInstallee = !!inst && v.versionCode != null && v.versionCode === inst.versionCode;
            const classePoint = estDerniere ? 'point point-plein' : estInstallee ? 'point point-egee' : v.test ? 'point point-test' : 'point';
            return (
              <li key={v.tag} className="frise-item">
                <div className="frise-axe" aria-hidden>
                  <span className={classePoint} />
                  {i < versions.length - 1 && <span className="frise-trait" />}
                </div>
                <div className="frise-contenu">
                  <div className="version-ligne">
                    <span className="numero-version">{v.version}</span>
                    <span className="sourdine petit">{formatDate(v.date)}</span>
                    {estDerniere && <span className="pastille pastille-terre">{t('historique.derniere')}</span>}
                    {estInstallee && <span className="pastille pastille-egee">{t('historique.surCeTelephone')}</span>}
                    {v.test && <span className="pastille pastille-test">{t('historique.test')}</span>}
                  </div>
                  <Notes texte={v.notes} vide={t('fiche.pasDeNotes')} />
                  {!v.apk && appli.type === 'apk' && <div className="petit sourdine">{t('historique.fichierIndisponible')}</div>}
                  {proprio && <DetailsTechniques version={v} />}
                </div>
              </li>
            );
          })}
        </ol>
      </main>
    </div>
  );
}
