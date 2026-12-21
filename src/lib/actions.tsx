import { Share } from '@capacitor/share';
import { t } from '../i18n';
import {
  DEPOT,
  ID_AGORA,
  SITE,
  aUneMiseAJour,
  catalogueEnregistre,
  derniere,
  estNatif,
  telechargerCatalogue,
  type Appli,
  type Version,
} from './catalogue';
import { FormulaireMotDePasse } from '../components/MotDePasse';
import { AgoraNative, type ResultatInstallation } from './native';
import { fermerDialogue, getEtat, ouvrirDialogue, setEtat, setTache, toast } from './store';

// ---------- Catalogue ----------

export async function chargerCatalogue(manuel = false) {
  if (!getEtat().catalogue) {
    const cache = catalogueEnregistre();
    if (cache) setEtat({ catalogue: cache.catalogue, enregistreLe: cache.enregistreLe });
  }
  setEtat({ chargement: true });
  try {
    const catalogue = await telechargerCatalogue();
    setEtat({ catalogue, enregistreLe: new Date().toISOString(), horsLigne: false, chargement: false });
    if (manuel) toast(t('reseau.actualise'));
    await rafraichirInstallees();
  } catch {
    setEtat({ horsLigne: true, chargement: false });
    if (manuel) toast(t('reseau.echecActualisation'));
    await rafraichirInstallees();
  }
}

export async function rafraichirInstallees() {
  if (!estNatif()) return;
  const cat = getEtat().catalogue;
  const paquets = (cat?.applis || []).map((a) => a.paquet).filter((p): p is string => !!p);
  try {
    const self = await AgoraNative.getSelf();
    if (!paquets.includes(self.packageName)) paquets.push(self.packageName);
    const [{ apps }, { allowed }] = await Promise.all([
      AgoraNative.getInstalledApps({ packages: paquets }),
      AgoraNative.canInstall(),
    ]);
    setEtat({ installees: apps, installeesConnues: true, peutInstaller: allowed, versionAgora: self.versionName });
  } catch (e) {
    console.warn('Versions installées illisibles', e);
  }
}

// En mode propriétaire : compteurs de téléchargements lus en direct sur GitHub.
export async function chargerTelechargements() {
  try {
    const res = await fetch(`https://api.github.com/repos/${DEPOT}/releases?per_page=100`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return;
    const releases = (await res.json()) as { assets: { id: number; download_count: number }[] }[];
    const map: Record<number, number> = {};
    for (const r of releases) for (const a of r.assets) map[a.id] = a.download_count;
    setEtat({ telechargementsDirects: map });
  } catch {
    /* pas grave : on garde les chiffres du catalogue */
  }
}

// Pour entrer dans le mode propriétaire, il faut le mot de passe ; pour en sortir, non.
export function basculerProprio() {
  if (getEtat().proprio) {
    setEtat({ proprio: false });
    toast(t('proprio.desactive'));
    return;
  }
  ouvrirDialogue({ titre: t('proprio.badge'), ton: 'cle', haut: true, corps: <FormulaireMotDePasse />, actions: [] });
}

export function ouvrirProprio() {
  setEtat({ proprio: true });
  toast(t('proprio.active'));
  chargerTelechargements();
}

// ---------- Ouvrir, partager, copier ----------

export async function ouvrirLien(url: string) {
  await AgoraNative.openUrl({ url });
}

export async function ouvrirAppli(a: Appli) {
  if (a.type === 'site' && a.lienSite) return ouvrirLien(a.lienSite);
  if (!a.paquet) return;
  try {
    await AgoraNative.openApp({ packageName: a.paquet });
  } catch {
    toast(t('dialogues.ouvrirImpossible', { nom: a.nom }));
    rafraichirInstallees();
  }
}

export async function copier(texte: string, message = t('commun.lienCopie')) {
  try {
    await navigator.clipboard.writeText(texte);
  } catch {
    const zone = document.createElement('textarea');
    zone.value = texte;
    zone.style.position = 'fixed';
    zone.style.opacity = '0';
    document.body.appendChild(zone);
    zone.select();
    document.execCommand('copy');
    zone.remove();
  }
  toast(message);
}

export async function partager(titre: string, texte: string, url: string) {
  try {
    if (estNatif()) {
      await Share.share({ title: titre, text: texte, url, dialogTitle: titre });
      return;
    }
    if (navigator.share) {
      await navigator.share({ title: titre, text: texte, url });
      return;
    }
  } catch (e) {
    if ((e as Error)?.name === 'AbortError' || /cancel/i.test(String((e as Error)?.message))) return;
  }
  copier(url);
}

export const lienFiche = (a: Appli) => `${SITE}#/appli/${a.id}`;

// ---------- Installation ----------

const P = ({ children }: { children: React.ReactNode }) => <p>{children}</p>;

function dialogueSimple(titre: string, texte: string, detail?: string, reessayer?: () => void) {
  ouvrirDialogue({
    titre,
    ton: 'alerte',
    corps: (
      <>
        <P>{texte}</P>
        {detail && getEtat().proprio && <p className="dialogue-detail">{t('dialogues.detailTechnique', { message: detail })}</p>}
      </>
    ),
    actions: reessayer
      ? [
          { libelle: t('commun.annuler'), style: 'secondaire' },
          { libelle: t('commun.reessayer'), style: 'principal', action: reessayer },
        ]
      : [{ libelle: t('commun.ok'), style: 'principal' }],
  });
}

function dialogueSignature(a: Appli) {
  ouvrirDialogue({
    titre: t('dialogues.signatureTitre'),
    ton: 'alerte',
    corps: (
      <>
        <P>{t('dialogues.signatureTexte', { nom: a.nom })}</P>
        <P>{t('dialogues.signatureSolution', { nom: a.nom })}</P>
        <P>{t('dialogues.signatureEtapes', { nom: a.nom })}</P>
      </>
    ),
    actions: [
      { libelle: t('commun.annuler'), style: 'secondaire' },
      {
        libelle: t('dialogues.desinstaller', { nom: a.nom }),
        style: 'danger',
        action: async () => {
          if (!a.paquet) return;
          const { uninstalled } = await AgoraNative.uninstall({ packageName: a.paquet });
          await rafraichirInstallees();
          if (uninstalled || !getEtat().installees[a.paquet]) toast(t('dialogues.apresDesinstallation', { nom: a.nom }));
        },
      },
    ],
  });
}

function demanderPermission(): Promise<boolean> {
  return new Promise((resolve) => {
    let choisi = false;
    ouvrirDialogue({
      titre: t('dialogues.permissionTitre'),
      ton: 'info',
      corps: <P>{t('dialogues.permissionTexte')}</P>,
      actions: [
        {
          libelle: t('commun.plusTard'),
          style: 'secondaire',
          action: () => {
            choisi = true;
            resolve(false);
          },
        },
        {
          libelle: t('commun.continuer'),
          style: 'principal',
          action: async () => {
            choisi = true;
            const { allowed } = await AgoraNative.openInstallSettings();
            setEtat({ peutInstaller: allowed });
            if (!allowed) toast(t('dialogues.permissionRefusee'));
            resolve(allowed);
          },
        },
      ],
    });
    // Fermer la boîte sans choisir (bouton retour, toucher à côté) = plus tard.
    const verifier = setInterval(() => {
      if (!getEtat().dialogue) {
        clearInterval(verifier);
        if (!choisi) resolve(false);
      }
    }, 300);
  });
}

export async function autoriserInstallation() {
  const { allowed } = await AgoraNative.openInstallSettings();
  setEtat({ peutInstaller: allowed });
}

let fileAttente: Promise<unknown> = Promise.resolve();

export function installer(a: Appli, v: Version | null = derniere(a)) {
  if (!v?.apk || !a.paquet) return Promise.resolve(false);
  if (getEtat().taches[a.id]) return Promise.resolve(false);
  setTache(a.id, { etape: 'attente' });
  const tache = fileAttente.then(() => installerMaintenant(a, v));
  fileAttente = tache.catch(() => undefined);
  return tache;
}

async function installerMaintenant(a: Appli, v: Version): Promise<boolean> {
  const apk = v.apk!;
  const paquet = a.paquet!;
  const inst = getEtat().installees[paquet];
  let chemin: string | null = null;
  try {
    // 1. Vérifications avant de télécharger quoi que ce soit.
    if (inst && inst.certificat && v.certificat && inst.certificat !== v.certificat) {
      dialogueSignature(a);
      return false;
    }
    if (inst && v.versionCode != null && v.versionCode < inst.versionCode) {
      dialogueSimple(t('dialogues.ancienneTitre'), t('dialogues.ancienneTexte', { nom: a.nom, installee: inst.versionName }));
      return false;
    }
    // 2. Autorisation « installer des applis inconnues ».
    const { allowed } = await AgoraNative.canInstall();
    if (!allowed) {
      setTache(a.id, { etape: 'permission' });
      if (!(await demanderPermission())) return false;
    }
    // 3. Téléchargement + vérification de l'empreinte SHA-256.
    setTache(a.id, { etape: 'telechargement', recu: 0, total: apk.taille });
    const ecoute = await AgoraNative.addListener('downloadProgress', (e) => {
      if (e.id === a.id) setTache(a.id, { etape: 'telechargement', recu: e.received, total: e.total || apk.taille });
    });
    try {
      const res = await AgoraNative.download({ url: apk.url, sha256: apk.sha256, id: a.id });
      chemin = res.path;
    } catch (e) {
      const err = e as { code?: string; message?: string };
      if (err.code === 'HASH_MISMATCH') dialogueSimple(t('dialogues.abimeTitre'), t('dialogues.abimeTexte', { nom: a.nom }), err.message);
      else dialogueSimple(t('dialogues.reseauTitre'), t('dialogues.reseauTexte', { nom: a.nom }), err.message, () => installer(a, v));
      return false;
    } finally {
      ecoute.remove();
    }
    // 4. Le fichier contient-il bien la bonne appli, signée par la même clé ?
    setTache(a.id, { etape: 'verification' });
    const info = await AgoraNative.inspectApk({ path: chemin });
    if (info.packageName !== paquet) {
      dialogueSimple(t('dialogues.pasLaBonneTitre'), t('dialogues.pasLaBonneTexte', { nom: a.nom, paquet: info.packageName }));
      return false;
    }
    const instMaintenant = getEtat().installees[paquet];
    if (instMaintenant?.certificat && info.certificat && instMaintenant.certificat !== info.certificat) {
      dialogueSignature(a);
      return false;
    }
    if (instMaintenant && info.versionCode < instMaintenant.versionCode) {
      dialogueSimple(t('dialogues.ancienneTitre'), t('dialogues.ancienneTexte', { nom: a.nom, installee: instMaintenant.versionName }));
      return false;
    }
    // 5. Installation par Android.
    setTache(a.id, { etape: 'installation' });
    if (a.id === ID_AGORA) toast(t('dialogues.agoraRedemarre'));
    const r: ResultatInstallation = await AgoraNative.install({ path: chemin, packageName: paquet });
    await rafraichirInstallees();
    return traiterResultat(a, v, r, !!inst);
  } catch (e) {
    dialogueSimple(t('dialogues.erreurTitre'), t('dialogues.erreurTexte', { nom: a.nom }), (e as Error)?.message);
    return false;
  } finally {
    setTache(a.id, null);
    if (chemin) AgoraNative.deleteFile({ path: chemin }).catch(() => undefined);
  }
}

function traiterResultat(a: Appli, v: Version, r: ResultatInstallation, etaitInstallee: boolean): boolean {
  const nom = a.nom;
  const msg = r.message || '';
  // Refus de Play Protect (la protection de Google) : Android l'indique par « VERIFICATION_FAILURE ».
  if (r.statut !== 'succes' && /VERIFICATION_FAILURE|verification/i.test(msg)) {
    dialogueSimple(t('dialogues.bloqueTitre'), t('dialogues.bloqueTexte', { nom }), msg, () => installer(a, v));
    return false;
  }
  switch (r.statut) {
    case 'succes':
      toast(t(etaitInstallee ? 'dialogues.miseAJourOk' : 'dialogues.installeeOk', { nom }));
      return true;
    case 'annulee':
      toast(t('dialogues.annulee'));
      return false;
    case 'conflit':
      if (/DOWNGRADE/i.test(msg)) {
        dialogueSimple(t('dialogues.ancienneTitre'), t('dialogues.ancienneTexte', { nom, installee: '' }), msg);
      } else {
        dialogueSignature(a);
      }
      return false;
    case 'stockage':
      dialogueSimple(t('dialogues.stockageTitre'), t('dialogues.stockageTexte', { nom }), msg, () => installer(a, v));
      return false;
    case 'bloquee':
      dialogueSimple(t('dialogues.bloqueTitre'), t('dialogues.bloqueTexte', { nom }), msg, () => installer(a, v));
      return false;
    case 'incompatible':
      if (/signature|UPDATE_INCOMPATIBLE/i.test(msg)) dialogueSignature(a);
      else dialogueSimple(t('dialogues.incompatibleTitre'), t('dialogues.incompatibleTexte', { nom }), msg);
      return false;
    default:
      if (/signature|UPDATE_INCOMPATIBLE/i.test(msg)) dialogueSignature(a);
      else if (/DOWNGRADE/i.test(msg)) dialogueSimple(t('dialogues.ancienneTitre'), t('dialogues.ancienneTexte', { nom, installee: '' }), msg);
      else dialogueSimple(t('dialogues.erreurTitre'), t('dialogues.erreurTexte', { nom }), msg, () => installer(a, v));
      return false;
  }
}

export async function toutMettreAJour() {
  const { catalogue, installees } = getEtat();
  if (!catalogue) return;
  const liste = catalogue.applis.filter((a) => a.paquet && aUneMiseAJour(a, installees[a.paquet]));
  // Agora en dernier : sa mise à jour la ferme.
  liste.sort((x, y) => (x.id === ID_AGORA ? 1 : y.id === ID_AGORA ? -1 : 0));
  for (const a of liste) {
    const ok = await installer(a);
    if (!ok && getEtat().dialogue) break;
  }
}

export function fermerToutDialogue() {
  fermerDialogue();
}
