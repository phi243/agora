package io.github.phi243.agora;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.core.content.pm.PackageInfoCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Module natif d'Agora : lit les versions installées, télécharge un APK en vérifiant son empreinte,
 * lit ce que contient l'APK et lance l'installation par Android (PackageInstaller).
 */
@CapacitorPlugin(name = "AgoraNative")
public class AgoraNativePlugin extends Plugin {

    private static AgoraNativePlugin instance;
    private final ExecutorService executor = Executors.newCachedThreadPool();
    private final Handler main = new Handler(Looper.getMainLooper());

    /** Installations en cours : identifiant de session Android → appel JavaScript à résoudre. */
    private final Map<Integer, EnCours> installations = new ConcurrentHashMap<>();

    private static class EnCours {
        final PluginCall call;
        final String paquet;
        final long versionCode;
        EnCours(PluginCall call, String paquet, long versionCode) {
            this.call = call;
            this.paquet = paquet;
            this.versionCode = versionCode;
        }
    }

    @Override
    public void load() {
        instance = this;
    }

    // ---------- Applis installées ----------

    @SuppressWarnings("deprecation")
    private PackageInfo infosPaquet(String paquet, boolean signatures) throws PackageManager.NameNotFoundException {
        PackageManager pm = getContext().getPackageManager();
        int flags = 0;
        if (signatures) {
            flags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
        }
        return pm.getPackageInfo(paquet, flags);
    }

    @SuppressWarnings("deprecation")
    private static String certificat(PackageInfo info) {
        if (info == null) return null;
        Signature[] sigs = null;
        if (Build.VERSION.SDK_INT >= 28 && info.signingInfo != null) {
            sigs = info.signingInfo.getApkContentsSigners();
        }
        if ((sigs == null || sigs.length == 0) && info.signatures != null) {
            sigs = info.signatures;
        }
        if (sigs == null || sigs.length == 0) return null;
        try {
            return hex(MessageDigest.getInstance("SHA-256").digest(sigs[0].toByteArray()));
        } catch (Exception e) {
            return null;
        }
    }

    private static String hex(byte[] octets) {
        StringBuilder sb = new StringBuilder();
        for (byte b : octets) sb.append(String.format("%02x", b));
        return sb.toString();
    }

    @PluginMethod
    public void getInstalledApps(PluginCall call) {
        JSArray paquets = call.getArray("packages", new JSArray());
        JSObject apps = new JSObject();
        for (int i = 0; i < paquets.length(); i++) {
            String p = paquets.optString(i, null);
            if (p == null || p.isEmpty()) continue;
            try {
                PackageInfo info = infosPaquet(p, true);
                JSObject o = new JSObject();
                o.put("versionCode", PackageInfoCompat.getLongVersionCode(info));
                o.put("versionName", info.versionName == null ? "" : info.versionName);
                o.put("certificat", certificat(info));
                apps.put(p, o);
            } catch (PackageManager.NameNotFoundException ignored) {
                // pas installée
            }
        }
        JSObject ret = new JSObject();
        ret.put("apps", apps);
        call.resolve(ret);
    }

    @PluginMethod
    public void getSelf(PluginCall call) {
        try {
            PackageInfo info = infosPaquet(getContext().getPackageName(), false);
            JSObject ret = new JSObject();
            ret.put("packageName", getContext().getPackageName());
            ret.put("versionCode", PackageInfoCompat.getLongVersionCode(info));
            ret.put("versionName", info.versionName);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    // ---------- Autorisation « installer des applis inconnues » ----------

    private boolean peutInstaller() {
        return getContext().getPackageManager().canRequestPackageInstalls();
    }

    @PluginMethod
    public void canInstall(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("allowed", peutInstaller());
        call.resolve(ret);
    }

    @PluginMethod
    public void openInstallSettings(PluginCall call) {
        if (peutInstaller()) {
            JSObject ret = new JSObject();
            ret.put("allowed", true);
            call.resolve(ret);
            return;
        }
        Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
        startActivityForResult(call, intent, "retourReglages");
    }

    @ActivityCallback
    private void retourReglages(PluginCall call, ActivityResult result) {
        JSObject ret = new JSObject();
        ret.put("allowed", peutInstaller());
        call.resolve(ret);
    }

    // ---------- Téléchargement avec vérification SHA-256 ----------

    @PluginMethod
    public void download(PluginCall call) {
        final String url = call.getString("url");
        final String attendu = call.getString("sha256");
        final String id = call.getString("id", "appli").replaceAll("[^A-Za-z0-9_-]", "_");
        if (url == null) {
            call.reject("Adresse manquante", "NETWORK");
            return;
        }
        executor.execute(() -> {
            File dossier = new File(getContext().getCacheDir(), "apk");
            //noinspection ResultOfMethodCallIgnored
            dossier.mkdirs();
            File sortie = new File(dossier, id + "-" + System.currentTimeMillis() + ".apk");
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(url).openConnection();
                c.setInstanceFollowRedirects(true);
                c.setConnectTimeout(20000);
                c.setReadTimeout(30000);
                c.setRequestProperty("User-Agent", "Agora-Android");
                int code = c.getResponseCode();
                if (code >= 400) throw new IOException("HTTP " + code);
                long total = c.getContentLengthLong();
                MessageDigest md = MessageDigest.getInstance("SHA-256");
                long recu = 0;
                long dernierAvis = 0;
                try (InputStream in = new BufferedInputStream(c.getInputStream()); OutputStream os = new FileOutputStream(sortie)) {
                    byte[] buf = new byte[64 * 1024];
                    int n;
                    while ((n = in.read(buf)) != -1) {
                        os.write(buf, 0, n);
                        md.update(buf, 0, n);
                        recu += n;
                        long maintenant = SystemClock.uptimeMillis();
                        if (maintenant - dernierAvis > 150) {
                            dernierAvis = maintenant;
                            progression(id, recu, total);
                        }
                    }
                }
                progression(id, recu, total);
                String obtenu = hex(md.digest());
                if (attendu != null && !attendu.isEmpty() && !attendu.equalsIgnoreCase(obtenu)) {
                    //noinspection ResultOfMethodCallIgnored
                    sortie.delete();
                    call.reject("Empreinte attendue " + attendu + ", obtenue " + obtenu, "HASH_MISMATCH");
                    return;
                }
                JSObject ret = new JSObject();
                ret.put("path", sortie.getAbsolutePath());
                ret.put("sha256", obtenu);
                call.resolve(ret);
            } catch (Exception e) {
                //noinspection ResultOfMethodCallIgnored
                sortie.delete();
                call.reject(e.getClass().getSimpleName() + ": " + e.getMessage(), "NETWORK");
            } finally {
                if (c != null) c.disconnect();
            }
        });
    }

    private void progression(String id, long recu, long total) {
        JSObject ev = new JSObject();
        ev.put("id", id);
        ev.put("received", recu);
        ev.put("total", total);
        notifyListeners("downloadProgress", ev);
    }

    // ---------- Contenu d'un APK téléchargé ----------

    @SuppressWarnings("deprecation")
    @PluginMethod
    public void inspectApk(PluginCall call) {
        String chemin = call.getString("path");
        PackageManager pm = getContext().getPackageManager();
        int flags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
        PackageInfo info = pm.getPackageArchiveInfo(chemin, flags);
        if (info != null && certificat(info) == null && Build.VERSION.SDK_INT >= 28) {
            PackageInfo autre = pm.getPackageArchiveInfo(chemin, PackageManager.GET_SIGNATURES);
            if (autre != null && certificat(autre) != null) info = autre;
        }
        if (info == null) {
            call.reject("Fichier APK illisible", "INVALID_APK");
            return;
        }
        JSObject ret = new JSObject();
        ret.put("packageName", info.packageName);
        ret.put("versionCode", PackageInfoCompat.getLongVersionCode(info));
        ret.put("versionName", info.versionName);
        ret.put("certificat", certificat(info));
        call.resolve(ret);
    }

    // ---------- Installation ----------

    @PluginMethod
    public void install(PluginCall call) {
        final String chemin = call.getString("path");
        final String paquet = call.getString("packageName");
        executor.execute(() -> {
            try {
                File fichier = new File(chemin);
                PackageManager pm = getContext().getPackageManager();
                PackageInfo archive = pm.getPackageArchiveInfo(chemin, 0);
                long versionCode = archive != null ? PackageInfoCompat.getLongVersionCode(archive) : -1;
                PackageInstaller installeur = pm.getPackageInstaller();
                PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                params.setAppPackageName(paquet);
                params.setSize(fichier.length());
                params.setInstallReason(PackageManager.INSTALL_REASON_USER);
                // L'utilisateur vient de toucher « Mettre à jour » dans Agora : si c'est Agora qui a installé l'appli,
                // Android n'a pas besoin de le redemander. Sinon, il affiche sa confirmation comme d'habitude.
                if (Build.VERSION.SDK_INT >= 31) {
                    params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
                }
                int sessionId = installeur.createSession(params);
                try (PackageInstaller.Session session = installeur.openSession(sessionId)) {
                    try (InputStream in = new FileInputStream(fichier); OutputStream out = session.openWrite("base.apk", 0, fichier.length())) {
                        byte[] buf = new byte[256 * 1024];
                        int n;
                        while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
                        session.fsync(out);
                    }
                    Intent intent = new Intent(getContext(), InstallReceiver.class);
                    intent.setAction(InstallReceiver.ACTION);
                    intent.setPackage(getContext().getPackageName());
                    int pf = PendingIntent.FLAG_UPDATE_CURRENT;
                    if (Build.VERSION.SDK_INT >= 31) pf |= PendingIntent.FLAG_MUTABLE;
                    PendingIntent pi = PendingIntent.getBroadcast(getContext(), sessionId, intent, pf);
                    installations.put(sessionId, new EnCours(call, paquet, versionCode));
                    session.commit(pi.getIntentSender());
                }
            } catch (Exception e) {
                resultat(call, PackageInstaller.STATUS_FAILURE, e.getClass().getSimpleName() + ": " + e.getMessage());
            }
        });
    }

    /** Appelé par InstallReceiver : Android demande la confirmation de l'utilisateur. */
    static void confirmationDemandee(Context ctx, Intent confirmation) {
        AgoraNativePlugin p = instance;
        confirmation.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (p != null && p.getActivity() != null) {
            p.main.post(() -> p.getActivity().startActivity(confirmation));
        } else {
            ctx.startActivity(confirmation);
        }
    }

    /** Appelé par InstallReceiver : résultat final de l'installation. */
    static void resultatInstallation(int sessionId, int statut, String message) {
        AgoraNativePlugin p = instance;
        if (p == null) return;
        EnCours e = p.installations.remove(sessionId);
        if (e != null) p.resultat(e.call, statut, message);
    }

    private void resultat(PluginCall call, int statut, String message) {
        String nom;
        switch (statut) {
            case PackageInstaller.STATUS_SUCCESS: nom = "succes"; break;
            case PackageInstaller.STATUS_FAILURE_ABORTED: nom = "annulee"; break;
            case PackageInstaller.STATUS_FAILURE_BLOCKED: nom = "bloquee"; break;
            case PackageInstaller.STATUS_FAILURE_CONFLICT: nom = "conflit"; break;
            case PackageInstaller.STATUS_FAILURE_INCOMPATIBLE: nom = "incompatible"; break;
            case PackageInstaller.STATUS_FAILURE_INVALID: nom = "invalide"; break;
            case PackageInstaller.STATUS_FAILURE_STORAGE: nom = "stockage"; break;
            default: nom = "echec";
        }
        JSObject ret = new JSObject();
        ret.put("statut", nom);
        ret.put("code", statut);
        ret.put("message", message == null ? "" : message);
        call.resolve(ret);
    }

    /**
     * Au retour dans Agora : si l'utilisateur a fermé la fenêtre de confirmation sans répondre,
     * certaines versions d'Android ne préviennent pas. On vérifie l'état des installations en attente.
     */
    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (installations.isEmpty()) return;
        // 1re vérification après 2,5 s ; si l'installation a disparu sans nouvelles, on laisse encore
        // 5 s à Android pour envoyer son résultat (par exemple un blocage par Play Protect) avant de conclure.
        main.postDelayed(() -> verifierInstallations(false), 2500);
    }

    private void verifierInstallations(boolean derniereChance) {
        PackageInstaller installeur = getContext().getPackageManager().getPackageInstaller();
        boolean attendre = false;
        for (Map.Entry<Integer, EnCours> entree : installations.entrySet()) {
            int id = entree.getKey();
            if (installeur.getSessionInfo(id) != null) continue; // toujours en cours
            if (!derniereChance) {
                attendre = true;
                continue;
            }
            EnCours e = installations.remove(id);
            if (e == null) continue;
            long installee = -1;
            try {
                installee = PackageInfoCompat.getLongVersionCode(infosPaquet(e.paquet, false));
            } catch (Exception ignored) {
                // pas installée
            }
            if (e.versionCode > 0 && installee == e.versionCode) {
                resultat(e.call, PackageInstaller.STATUS_SUCCESS, "");
            } else {
                resultat(e.call, PackageInstaller.STATUS_FAILURE_ABORTED, "fenêtre de confirmation fermée");
            }
        }
        if (attendre) main.postDelayed(() -> verifierInstallations(true), 5000);
    }

    // ---------- Ouvrir, désinstaller, nettoyer ----------

    @PluginMethod
    public void openApp(PluginCall call) {
        String paquet = call.getString("packageName");
        Intent intent = getContext().getPackageManager().getLaunchIntentForPackage(paquet);
        if (intent == null) {
            call.reject("Appli introuvable", "NOT_FOUND");
            return;
        }
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void openUrl(PluginCall call) {
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(call.getString("url")));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void uninstall(PluginCall call) {
        // Ouvre la page de l'appli dans les réglages d'Android, où l'on touche « Désinstaller ».
        // (Pas de permission de désinstallation : Agora en demande le moins possible.)
        String paquet = call.getString("packageName");
        Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + paquet));
        startActivityForResult(call, intent, "retourDesinstallation");
    }

    @ActivityCallback
    private void retourDesinstallation(PluginCall call, ActivityResult result) {
        boolean encore;
        try {
            infosPaquet(call.getString("packageName"), false);
            encore = true;
        } catch (Exception e) {
            encore = false;
        }
        JSObject ret = new JSObject();
        ret.put("uninstalled", !encore);
        call.resolve(ret);
    }

    @PluginMethod
    public void deleteFile(PluginCall call) {
        String chemin = call.getString("path");
        if (chemin != null) {
            File f = new File(chemin);
            File cache = new File(getContext().getCacheDir(), "apk");
            if (f.getAbsolutePath().startsWith(cache.getAbsolutePath())) {
                //noinspection ResultOfMethodCallIgnored
                f.delete();
            }
        }
        call.resolve();
    }
}
