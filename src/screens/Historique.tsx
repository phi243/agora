import { t } from '../i18n';
import { derniere, versionsVisibles, type Appli } from '../lib/catalogue';
import { useEtat } from '../lib/store';
import { styleAppli } from '../lib/couleurs';
import { formatDate, formatMois } from '../lib/format';
import { IconeAppli } from '../components/IconeAppli';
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
    <div className="ecran ecran-historique" style={styleAppli(appli)}>
      <EnteteEcran titre={appli.nom} defautRetour={`appli/${appli.id}`} />
      <main className="contenu">
        <div className="histo-tete">
          <IconeAppli appli={appli} taille={56} />
          <div>
            <h1 className="titre-ecran">{t('historique.titre')}</h1>
            <p className="sourdine">{t('fiche.nbVersions', { n: versions.length })}</p>
          </div>
        </div>
        <BandeauHorsLigne />
        <ol className="frise-versions">
          {versions.map((v, i) => {
            const estDerniere = d?.tag === v.tag;
            const estInstallee = !!inst && v.versionCode != null && v.versionCode === inst.versionCode;
            const classePoint = estDerniere ? 'point point-plein' : estInstallee ? 'point point-egee' : v.test ? 'point point-test' : 'point';
            const mois = formatMois(v.date);
            return (
              <li key={v.tag} className="frise-item">
                {(i === 0 || formatMois(versions[i - 1].date) !== mois) && <h2 className="frise-mois">{mois}</h2>}
                <span className={classePoint} aria-hidden />
                <div className={estDerniere ? 'frise-contenu frise-derniere' : 'frise-contenu'}>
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
