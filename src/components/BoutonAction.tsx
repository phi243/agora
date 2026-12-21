import { t } from '../i18n';
import { aUneMiseAJour, derniere, estNatif, ID_AGORA, type Appli, type Version } from '../lib/catalogue';
import { installer, ouvrirAppli, ouvrirLien } from '../lib/actions';
import { useEtat } from '../lib/store';
import { IcoExterne, IcoTelecharger } from './Icones';

type Taille = 'normal' | 'grand';

export function etiquetteTache(etape: string, recu?: number, total?: number) {
  if (etape === 'telechargement') {
    if (recu && total) return t('boutons.telechargementPct', { pct: Math.min(99, Math.floor((recu / total) * 100)) });
    return t('boutons.telechargement');
  }
  if (etape === 'verification') return t('boutons.verification');
  if (etape === 'installation') return t('boutons.installation');
  if (etape === 'permission') return t('boutons.autorisation');
  return t('boutons.enAttente');
}

// Le bouton principal d'une appli : Installer / Mettre à jour / Ouvrir / Visiter / Télécharger.
export function BoutonAction({ appli, taille = 'normal', version }: { appli: Appli; taille?: Taille; version?: Version }) {
  const installees = useEtat((e) => e.installees);
  const taches = useEtat((e) => e.taches);
  const classe = taille === 'grand' ? 'bouton bouton-grand' : 'bouton bouton-compact';
  const v = version ?? derniere(appli);

  if (appli.type === 'site' && appli.lienSite) {
    return (
      <button className={`${classe} bouton-principal`} onClick={() => ouvrirLien(appli.lienSite!)}>
        {taille === 'grand' ? t('boutons.ouvrirSite') : t('boutons.visiter')}
        {taille === 'grand' && <IcoExterne />}
      </button>
    );
  }
  if (!v?.apk) return null;

  if (!estNatif()) {
    return (
      <a className={`${classe} bouton-principal`} href={v.apk.url} download>
        {taille === 'grand' && <IcoTelecharger />}
        {taille === 'grand' ? t('boutons.telechargerApk') : t('boutons.telecharger')}
      </a>
    );
  }

  const tache = taches[appli.id];
  if (tache) {
    const pct = tache.etape === 'telechargement' && tache.recu && tache.total ? (tache.recu / tache.total) * 100 : null;
    return (
      <button className={`${classe} bouton-progression`} disabled aria-live="polite">
        <span className="progression-fond" style={{ width: pct != null ? `${pct}%` : undefined }} data-indetermine={pct == null ? '' : undefined} />
        <span className="progression-texte">{etiquetteTache(tache.etape, tache.recu, tache.total)}</span>
      </button>
    );
  }

  const inst = appli.paquet ? installees[appli.paquet] : undefined;
  if (version) {
    // Bouton d'une version précise (version de test en mode propriétaire).
    if (inst && version.versionCode != null && inst.versionCode === version.versionCode) {
      return <span className={`${classe} bouton-etat`}>{t('boutons.installee')}</span>;
    }
    return (
      <button className={`${classe} bouton-test`} onClick={() => installer(appli, version)}>
        {t('boutons.installerTest')}
      </button>
    );
  }
  if (!inst) {
    return (
      <button className={`${classe} bouton-principal`} onClick={() => installer(appli, v)}>
        {t('boutons.installer')}
      </button>
    );
  }
  if (aUneMiseAJour(appli, inst)) {
    return (
      <button className={`${classe} bouton-terre`} onClick={() => installer(appli, v)}>
        {t('boutons.mettreAJour')}
      </button>
    );
  }
  if (appli.id === ID_AGORA) {
    return <span className={`${classe} bouton-etat`}>{t('boutons.aJour')}</span>;
  }
  return (
    <button className={`${classe} bouton-doux`} onClick={() => ouvrirAppli(appli)}>
      {t('boutons.ouvrir')}
    </button>
  );
}
