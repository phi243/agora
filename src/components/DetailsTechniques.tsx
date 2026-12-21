import { t } from '../i18n';
import type { Version } from '../lib/catalogue';
import { copier, ouvrirLien } from '../lib/actions';
import { courtCommit, courtHash, formatDateHeure, formatTaille } from '../lib/format';
import { useEtat } from '../lib/store';
import { IcoCopier, IcoExterne } from './Icones';

// Mode propriétaire : build, taille, empreinte, date et heure, commit, téléchargements, notes techniques.
export function DetailsTechniques({ version, paquet }: { version: Version; paquet?: string | null }) {
  const directs = useEtat((e) => e.telechargementsDirects);
  const apk = version.apk;
  const telechargements = apk ? directs[apk.assetId] ?? apk.telechargements : null;
  return (
    <div className="details-tech">
      <dl>
        {paquet && (
          <>
            <dt>{t('tech.paquet')}</dt>
            <dd className="mono">{paquet}</dd>
          </>
        )}
        <dt>{t('tech.build')}</dt>
        <dd>{version.versionCode ?? t('tech.inconnu')}</dd>
        {apk && (
          <>
            <dt>{t('tech.taille')}</dt>
            <dd>{formatTaille(apk.taille)}</dd>
          </>
        )}
        <dt>{t('tech.publiee')}</dt>
        <dd>{formatDateHeure(version.publieeLe)}</dd>
        {apk?.sha256 && (
          <>
            <dt>{t('tech.empreinte')}</dt>
            <dd>
              <button className="lien-mono" onClick={() => copier(apk.sha256!, t('tech.empreinteCopiee'))} aria-label={`${t('commun.copier')} ${t('tech.empreinte')}`}>
                <span className="mono">{courtHash(apk.sha256, 10, 6)}</span>
                <IcoCopier />
              </button>
            </dd>
          </>
        )}
        {version.certificat && (
          <>
            <dt>{t('tech.certificat')}</dt>
            <dd className="mono">{courtHash(version.certificat, 10, 6)}</dd>
          </>
        )}
        {version.commit && (
          <>
            <dt>{t('tech.commit')}</dt>
            <dd>
              {/^https?:/.test(version.commit) ? (
                <button className="lien-mono" onClick={() => ouvrirLien(version.commit!)}>
                  <span className="mono">{courtCommit(version.commit)}</span>
                  <IcoExterne />
                </button>
              ) : (
                <span className="mono">{courtCommit(version.commit)}</span>
              )}
            </dd>
          </>
        )}
        {telechargements != null && (
          <>
            <dt>{t('tech.telechargements')}</dt>
            <dd>{telechargements}</dd>
          </>
        )}
        <dt>{t('tech.release')}</dt>
        <dd>
          <button className="lien-mono" onClick={() => ouvrirLien(version.lienRelease)}>
            <span>{t('tech.voirSurGitHub')}</span>
            <IcoExterne />
          </button>
        </dd>
      </dl>
      {version.notesTechniques && (
        <div className="details-tech-notes">
          <div className="sourdine petit">{t('tech.notesTechniques')}</div>
          <p>{version.notesTechniques}</p>
        </div>
      )}
    </div>
  );
}
