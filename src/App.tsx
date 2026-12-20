import { useEffect } from 'react';
import { App as AppNative } from '@capacitor/app';
import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import { estNatif } from './lib/catalogue';
import { chargerCatalogue, chargerTelechargements, rafraichirInstallees } from './lib/actions';
import { estRacine, retour, useRoute } from './lib/route';
import { fermerDialogue, getEtat, useEtat } from './lib/store';
import { Dialogue, Toast } from './components/Dialogue';
import { BarreNav } from './components/Structure';
import { Catalogue } from './screens/Catalogue';
import { Fiche, Introuvable } from './screens/Fiche';
import { Historique } from './screens/Historique';
import { MisesAJour } from './screens/MisesAJour';
import { Reglages } from './screens/Reglages';

function useTheme() {
  const theme = useEtat((e) => e.theme);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const appliquer = () => {
      const sombre = theme === 'sombre' || (theme === 'auto' && mq.matches);
      document.documentElement.dataset.theme = sombre ? 'sombre' : 'clair';
      document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', sombre ? '#12161D' : '#F5F2EB'));
      if (estNatif()) SystemBars.setStyle({ style: sombre ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => undefined);
    };
    appliquer();
    mq.addEventListener('change', appliquer);
    return () => mq.removeEventListener('change', appliquer);
  }, [theme]);
}

export function App() {
  const route = useRoute();
  const catalogue = useEtat((e) => e.catalogue);
  useTheme();

  useEffect(() => {
    chargerCatalogue();
    if (getEtat().proprio) chargerTelechargements();
    if (!estNatif()) return;
    const ecouteurs = [
      AppNative.addListener('backButton', () => {
        if (getEtat().dialogue) fermerDialogue();
        else if (!estRacine()) retour();
        else AppNative.minimizeApp();
      }),
      AppNative.addListener('resume', () => {
        rafraichirInstallees();
        const dernier = getEtat().enregistreLe;
        if (!dernier || Date.now() - new Date(dernier).getTime() > 5 * 60 * 1000) chargerCatalogue();
      }),
    ];
    return () => {
      ecouteurs.forEach((p) => p.then((h) => h.remove()));
    };
  }, []);

  let ecran;
  if (route.ecran === 'fiche' || route.ecran === 'historique') {
    const appli = catalogue?.applis.find((a) => a.id === route.id);
    if (!appli) ecran = catalogue ? <Introuvable /> : <Catalogue />;
    else ecran = route.ecran === 'fiche' ? <Fiche appli={appli} /> : <Historique appli={appli} />;
  } else if (route.ecran === 'misesAJour') ecran = <MisesAJour />;
  else if (route.ecran === 'reglages') ecran = <Reglages />;
  else ecran = <Catalogue />;

  return (
    <>
      {ecran}
      <BarreNav />
      <Toast />
      <Dialogue />
    </>
  );
}
