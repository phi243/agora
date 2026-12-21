#!/usr/bin/env node
// Construit catalog.json (et copie icônes + captures) à partir des releases GitHub du dépôt Agora.
// Lancé par la GitHub Action « Catalogue » à chaque release publiée, modifiée ou supprimée.
// Usage : node scripts/build-catalog.mjs <dossier-de-sortie>
// Variables : GITHUB_REPOSITORY (ex. phi243/agora), GITHUB_TOKEN (facultatif mais conseillé).
// Node 20+ suffit ; « sharp » (déjà installé pour les icônes) sert à trouver la couleur de chaque appli.

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const REPO = process.env.GITHUB_REPOSITORY || 'phi243/agora';
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const OUT = process.argv[2] || 'dist';
const [OWNER, NAME] = REPO.split('/');
const SITE = `https://${OWNER.toLowerCase()}.github.io/${NAME}/`;
const TAG_RE = /^([a-z0-9][a-z0-9-]*?)-v(\d[0-9A-Za-z.+-]*)$/;
const ID_RE = /^[a-z0-9][a-z0-9-]*$/;
const IMAGE_RE = /\.(png|jpe?g|webp)$/i;

const problemes = [];
const probleme = (tag, message) => {
  problemes.push({ tag, message });
  console.warn(`[problème] ${tag} : ${message}`);
};

async function api(path) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'agora-catalogue',
      ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
    },
  });
  if (!res.ok) throw new Error(`GitHub ${path} : ${res.status} ${await res.text()}`);
  return res.json();
}

async function downloadAsset(asset) {
  // Passe par l'API (fonctionne aussi pour les pièces jointes fraîchement ajoutées).
  const res = await fetch(asset.url, {
    headers: {
      Accept: 'application/octet-stream',
      'User-Agent': 'agora-catalogue',
      ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
    },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`téléchargement de ${asset.name} : ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

// Télécharge plusieurs petits fichiers en même temps (8 à la fois), pour ne pas attendre chacun son tour.
const enAvance = new Map();
async function prendreEnAvance(assets) {
  const file = [...assets];
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      for (let a = file.shift(); a; a = file.shift()) {
        const contenu = await downloadAsset(a).catch(() => null); // en cas d'échec, on réessaiera au moment voulu
        if (contenu) enAvance.set(a.id, contenu);
      }
    }),
  );
}
const lireAsset = async (asset) => enAvance.get(asset.id) ?? downloadAsset(asset);

async function listReleases() {
  const all = [];
  for (let page = 1; page < 50; page++) {
    const batch = await api(`/repos/${REPO}/releases?per_page=100&page=${page}`);
    all.push(...batch);
    if (batch.length < 100) break;
  }
  return all;
}

async function previousCatalog() {
  // Les empreintes déjà calculées sont reprises de l'ancien catalogue : on ne retélécharge pas les vieux APK.
  try {
    const res = await fetch(`${SITE}catalog.json`, { headers: { 'User-Agent': 'agora-catalogue' } });
    if (!res.ok) return new Map();
    const cat = await res.json();
    const map = new Map();
    for (const app of cat.applis || []) {
      for (const v of app.versions || []) {
        if (v.apk?.assetId) map.set(`${v.apk.assetId}:${v.apk.taille}`, v);
      }
    }
    return map;
  } catch {
    return new Map();
  }
}

function findBuildTool(name) {
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  if (!sdk) return null;
  const dir = join(sdk, 'build-tools');
  if (!existsSync(dir)) return null;
  const versions = readdirSync(dir).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  for (const v of versions) {
    for (const file of [name, `${name}.bat`, `${name}.exe`]) {
      const p = join(dir, v, file);
      if (existsSync(p)) return p;
    }
  }
  return null;
}

const APKSIGNER = findBuildTool('apksigner');
const AAPT2 = findBuildTool('aapt2');

function inspectApk(buffer) {
  // Lit dans l'APK : nom du paquet, versionCode, version, empreinte du certificat de signature.
  const out = {};
  if (!APKSIGNER && !AAPT2) return out;
  const file = join(tmpdir(), `agora-${Date.now()}-${Math.random().toString(36).slice(2)}.apk`);
  writeFileSync(file, buffer);
  try {
    if (AAPT2) {
      try {
        const txt = execFileSync(AAPT2, ['dump', 'badging', file], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
        const m = txt.match(/package: name='([^']+)' versionCode='(\d+)' versionName='([^']*)'/);
        if (m) Object.assign(out, { paquet: m[1], versionCode: Number(m[2]), version: m[3] });
      } catch (e) {
        console.warn('aapt2 :', e.message.split('\n')[0]);
      }
    }
    if (APKSIGNER) {
      try {
        const txt = execFileSync(APKSIGNER, ['verify', '--print-certs', file], { encoding: 'utf8' });
        const m = txt.match(/certificate SHA-256 digest:\s*([0-9a-f]{64})/i);
        if (m) out.certificat = m[1].toLowerCase();
      } catch (e) {
        out.signatureInvalide = true;
        console.warn('apksigner :', e.message.split('\n')[0]);
      }
    }
  } finally {
    rmSync(file, { force: true });
  }
  return out;
}

// La couleur d'une appli : la teinte vive qui occupe le plus de place dans son icône.
async function couleurDominante(buffer) {
  try {
    const { default: sharp } = await import('sharp');
    const data = await sharp(buffer).resize(48, 48, { fit: 'cover' }).flatten({ background: '#ffffff' }).removeAlpha().raw().toBuffer();
    const cases = new Map();
    for (let i = 0; i < data.length; i += 3) {
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      const satu = max ? (max - min) / max : 0;
      if (max < 60 || satu < 0.25) continue; // ni noir, ni gris, ni blanc
      const d = max - min;
      const teinte = (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
      const k = Math.round(teinte / 20) % 18;
      const c = cases.get(k) || { poids: 0, r: 0, g: 0, b: 0 };
      const p = satu * (max / 255);
      c.poids += p; c.r += r * p; c.g += g * p; c.b += b * p;
      cases.set(k, c);
    }
    const c = [...cases.values()].sort((a, b) => b.poids - a.poids)[0];
    if (!c || c.poids < 20) return null;
    return `#${[c.r, c.g, c.b].map((x) => Math.round(x / c.poids).toString(16).padStart(2, '0')).join('')}`;
  } catch (e) {
    console.warn('couleur :', e.message);
    return null;
  }
}

function compareVersions(a, b) {
  const pa = String(a).split(/[.+-]/).map((x) => (/^\d+$/.test(x) ? Number(x) : x));
  const pb = String(b).split(/[.+-]/).map((x) => (/^\d+$/.test(x) ? Number(x) : x));
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] ?? 0;
    const y = pb[i] ?? 0;
    if (x === y) continue;
    if (typeof x === 'number' && typeof y === 'number') return x - y;
    return String(x).localeCompare(String(y));
  }
  return 0;
}

const text = (v, max = 4000) => (typeof v === 'string' ? v.trim().slice(0, max) : undefined) || undefined;

async function main() {
  console.log(`Catalogue de ${REPO} → ${OUT}`);
  console.log(`Outils Android : apksigner=${APKSIGNER ? 'oui' : 'non'}, aapt2=${AAPT2 ? 'oui' : 'non'}`);
  const releases = (await listReleases()).filter((r) => !r.draft);
  const cache = await previousCatalog();
  const parApp = new Map();
  await prendreEnAvance(releases.flatMap((r) => (r.assets || []).filter((a) => a.name === 'fiche.json')));

  for (const r of releases) {
    const tag = r.tag_name;
    const m = tag.match(TAG_RE);
    if (!m) {
      probleme(tag, "étiquette mal formée : il faut <id-appli>-v<version>, par exemple monappli-v1.2.0");
      continue;
    }
    const [, tagId, tagVersion] = m;
    const assets = r.assets || [];
    const ficheAsset = assets.find((a) => a.name === 'fiche.json');
    if (!ficheAsset) {
      probleme(tag, 'pas de fichier fiche.json joint à la release');
      continue;
    }
    let fiche;
    try {
      fiche = JSON.parse((await lireAsset(ficheAsset)).toString('utf8').replace(/^\uFEFF/, ''));
    } catch (e) {
      probleme(tag, `fiche.json illisible (${e.message})`);
      continue;
    }
    const id = String(fiche.id || tagId).trim();
    if (!ID_RE.test(id)) {
      probleme(tag, `id « ${id} » invalide : lettres minuscules, chiffres et tirets seulement`);
      continue;
    }
    if (id !== tagId) probleme(tag, `l'id de fiche.json (« ${id} ») ne correspond pas à l'étiquette (« ${tagId} ») : l'étiquette l'emporte`);

    const apkAssets = assets.filter((a) => a.name.toLowerCase().endsWith('.apk'));
    if (apkAssets.length > 1) probleme(tag, 'plusieurs APK joints : seul le premier est utilisé');
    const apkAsset = apkAssets[0];
    const lienSite = text(fiche.lienSite, 500);
    // Une ancienne version importée (avec dateSortie) peut ne plus avoir d'APK : c'est normal.
    if (!apkAsset && !lienSite && !fiche.dateSortie) probleme(tag, "ni APK joint, ni lienSite dans fiche.json : la version n'apparaît que dans l'historique");

    const version = {
      tag,
      version: text(fiche.version, 50) || tagVersion,
      versionCode: Number.isFinite(Number(fiche.versionCode)) ? Number(fiche.versionCode) : null,
      test: !!r.prerelease,
      date: text(fiche.dateSortie, 40) || r.published_at || r.created_at,
      publieeLe: r.published_at || r.created_at,
      notes: text(r.body, 20000) || '',
      notesTechniques: text(fiche.notesTechniques, 8000),
      commit: text(fiche.commit, 500),
      lienRelease: r.html_url,
      apk: null,
      certificat: null,
    };
    if (version.version !== tagVersion) probleme(tag, `version de fiche.json (« ${version.version} ») différente de l'étiquette (« ${tagVersion} »)`);

    if (apkAsset) {
      const key = `${apkAsset.id}:${apkAsset.size}`;
      const ancien = cache.get(key);
      let sha256 = apkAsset.digest?.startsWith('sha256:') ? apkAsset.digest.slice(7) : ancien?.apk?.sha256 || null;
      let info = ancien
        ? { paquet: ancien.paquetApk, versionCode: ancien.versionCodeApk, version: ancien.versionApk, certificat: ancien.certificat }
        : null;
      if (!sha256 || !info) {
        try {
          const buf = await downloadAsset(apkAsset);
          sha256 = createHash('sha256').update(buf).digest('hex');
          info = inspectApk(buf);
          if (info.signatureInvalide) probleme(tag, "l'APK n'est pas signé correctement : Android refusera de l'installer");
        } catch (e) {
          probleme(tag, `APK non analysé (${e.message})`);
          info = info || {};
        }
      }
      version.apk = {
        nom: apkAsset.name,
        url: apkAsset.browser_download_url,
        taille: apkAsset.size,
        sha256,
        telechargements: apkAsset.download_count,
        assetId: apkAsset.id,
      };
      version.certificat = info.certificat || text(fiche.certificatSha256, 200)?.replace(/:/g, '').toLowerCase() || null;
      version.paquetApk = info.paquet || null;
      version.versionCodeApk = info.versionCode ?? null;
      version.versionApk = info.version || null;
      if (info.versionCode != null) {
        if (version.versionCode != null && version.versionCode !== info.versionCode) {
          probleme(tag, `versionCode de fiche.json (${version.versionCode}) différent de celui de l'APK (${info.versionCode}) : celui de l'APK est utilisé`);
        }
        version.versionCode = info.versionCode;
      }
      if (version.versionCode == null) probleme(tag, 'versionCode inconnu : Agora ne pourra pas détecter cette mise à jour');
    }

    const meta = {
      nom: text(fiche.nom, 80),
      paquet: version.paquetApk || text(fiche.paquet, 200),
      descriptionCourte: text(fiche.descriptionCourte, 200),
      description: text(fiche.description, 8000),
      lienSite,
      icone: assets.find((a) => /^icone\.(png|jpe?g|webp)$/i.test(a.name)) || null,
      captures: assets
        .filter((a) => /^capture[-_ ]?\d*\.(png|jpe?g|webp)$/i.test(a.name))
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })),
    };
    if (fiche.paquet && version.paquetApk && fiche.paquet !== version.paquetApk) {
      probleme(tag, `paquet de fiche.json (${fiche.paquet}) différent de celui de l'APK (${version.paquetApk}) : celui de l'APK est utilisé`);
    }
    if (!parApp.has(id)) parApp.set(id, []);
    parApp.get(id).push({ version, meta });
  }

  const applis = [];
  for (const [id, entrees] of parApp) {
    entrees.sort((a, b) => {
      const ca = a.version.versionCode, cb = b.version.versionCode;
      if (ca != null && cb != null && ca !== cb) return cb - ca;
      const c = compareVersions(b.version.version, a.version.version);
      return c !== 0 ? c : String(b.version.date).localeCompare(String(a.version.date));
    });
    // Les infos de l'appli viennent de la dernière version publique (ou de la dernière version de test s'il n'y en a pas).
    const reference = entrees.find((e) => !e.version.test) || entrees[0];
    const pick = (champ) => reference.meta[champ] ?? entrees.find((e) => e.meta[champ])?.meta[champ];
    const mediaDir = join(OUT, 'media', id);
    mkdirSync(mediaDir, { recursive: true });

    let couleur = null;
    const copier = async (asset, tag) => {
      const safe = `${tag}-${asset.name}`.replace(/[^A-Za-z0-9._-]/g, '_');
      try {
        const image = await lireAsset(asset);
        writeFileSync(join(mediaDir, safe), image);
        if (/^icone\./i.test(asset.name)) couleur = await couleurDominante(image);
        return `media/${id}/${safe}`;
      } catch (e) {
        probleme(tag, `image ${asset.name} non copiée (${e.message})`);
        return null;
      }
    };
    const avecIcone = [reference, ...entrees].find((e) => e.meta.icone);
    const avecCaptures = [reference, ...entrees].find((e) => e.meta.captures.length);
    await prendreEnAvance([avecIcone?.meta.icone, ...(avecCaptures?.meta.captures.slice(0, 10) || [])].filter(Boolean));
    const icone = avecIcone ? await copier(avecIcone.meta.icone, avecIcone.version.tag) : null;
    const captures = [];
    if (avecCaptures) {
      for (const c of avecCaptures.meta.captures.slice(0, 10)) {
        const p = await copier(c, avecCaptures.version.tag);
        if (p) captures.push(p);
      }
    }
    const lienSite = pick('lienSite');
    const aDesApk = entrees.some((e) => e.version.apk);
    applis.push({
      id,
      nom: pick('nom') || id,
      paquet: pick('paquet') || null,
      type: aDesApk ? 'apk' : lienSite ? 'site' : 'apk',
      lienSite: lienSite || null,
      descriptionCourte: pick('descriptionCourte') || '',
      description: pick('description') || '',
      icone,
      couleur,
      captures,
      versions: entrees.map((e) => e.version),
    });
  }

  applis.sort((a, b) => {
    if (a.id === 'agora') return 1;
    if (b.id === 'agora') return -1;
    return a.nom.localeCompare(b.nom, 'fr');
  });

  const catalogue = {
    format: 1,
    genereLe: new Date().toISOString(),
    depot: REPO,
    site: SITE,
    applis,
    problemes,
  };
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, 'catalog.json'), JSON.stringify(catalogue, null, 1));
  console.log(`OK : ${applis.length} appli(s), ${applis.reduce((n, a) => n + a.versions.length, 0)} version(s), ${problemes.length} problème(s).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
