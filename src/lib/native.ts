import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { SIMU, type AppliInstallee } from './catalogue';

const APPLIS_SIMU: Record<string, AppliInstallee> = {
  'com.philippetankoy.chronochasseur': { versionCode: 46, versionName: '1.13.0', certificat: null },
  'com.cinecheck.app': { versionCode: 99999999, versionName: '2.75.0', certificat: null },
  'io.github.phi243.agora': { versionCode: 99999, versionName: __APP_VERSION__, certificat: null },
};

export interface ResultatInstallation {
  statut: 'succes' | 'annulee' | 'conflit' | 'stockage' | 'bloquee' | 'incompatible' | 'invalide' | 'echec';
  code: number;
  message: string;
}

export interface AgoraNativePlugin {
  getInstalledApps(o: { packages: string[] }): Promise<{ apps: Record<string, AppliInstallee> }>;
  getSelf(): Promise<{ packageName: string; versionCode: number; versionName: string }>;
  canInstall(): Promise<{ allowed: boolean }>;
  openInstallSettings(): Promise<{ allowed: boolean }>;
  download(o: { url: string; sha256: string | null; id: string }): Promise<{ path: string; sha256: string }>;
  inspectApk(o: { path: string }): Promise<{ packageName: string; versionCode: number; versionName: string; certificat: string | null }>;
  install(o: { path: string; packageName: string }): Promise<ResultatInstallation>;
  openApp(o: { packageName: string }): Promise<void>;
  openUrl(o: { url: string }): Promise<void>;
  uninstall(o: { packageName: string }): Promise<{ uninstalled: boolean }>;
  deleteFile(o: { path: string }): Promise<void>;
  addListener(
    evt: 'downloadProgress',
    f: (e: { id: string; received: number; total: number }) => void,
  ): Promise<PluginListenerHandle>;
}

// Sur la page web, il n'y a pas de module natif : ces fonctions ne font presque rien.
export const AgoraNative = registerPlugin<AgoraNativePlugin>('AgoraNative', {
  web: () => ({
    async getInstalledApps() {
      return { apps: SIMU ? APPLIS_SIMU : {} };
    },
    async getSelf() {
      return { packageName: 'web', versionCode: 0, versionName: __APP_VERSION__ };
    },
    async canInstall() {
      return { allowed: SIMU };
    },
    async openInstallSettings() {
      return { allowed: false };
    },
    async download() {
      throw new Error('indisponible sur le web');
    },
    async inspectApk() {
      throw new Error('indisponible sur le web');
    },
    async install() {
      throw new Error('indisponible sur le web');
    },
    async openApp() {},
    async openUrl({ url }: { url: string }) {
      window.open(url, '_blank', 'noopener');
    },
    async uninstall() {
      return { uninstalled: false };
    },
    async deleteFile() {},
    async addListener() {
      return { remove: async () => {} };
    },
  }) as unknown as AgoraNativePlugin,
});
