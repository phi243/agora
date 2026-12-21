import { useEffect } from 'react';
import { App as AppNative } from '@capacitor/app';
import { estNatif } from './lib/catalogue';
import { chargerCatalogue, chargerTelechargements, rafraichirInstallees } from './lib/actions';
import { majBarre } from './lib/barre';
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
      majBarre();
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
    // Dès que la connexion revient, le bandeau « Pas de connexion » disparaît tout seul.
    const reconnecte = () => chargerCatalogue();
    window.addEventListener('online', reconnecte);
    // Changer de page ferme ce qui était ouvert par-dessus (bouton Retour du navigateur, par exemple).
    window.addEventListener('hashchange', fermerDialogue);
    const nettoyer = () => {
      window.removeEventListener('online', reconnecte);
      window.removeEventListener('hashchange', fermerDialogue);
    };
    if (!estNatif()) return nettoyer;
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
      nettoyer();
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
