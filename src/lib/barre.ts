import { useLayoutEffect } from 'react';
import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import { Capacitor } from '@capacitor/core';

// La barre d'état du téléphone. Sur l'accueil et les fiches, une illustration ou un aplat de couleur
// monte jusqu'en haut de l'écran ; dès que le contenu défile, une bande unie se remet sous l'heure et la batterie.
interface Decor {
  couleur: string;
  iconesClaires: boolean;
  seuil: number;
}
let decor: Decor | null = null;
let dernier = '';

export function majBarre() {
  const racine = document.documentElement;
  const sombre = racine.dataset.theme === 'sombre';
  const auDecor = !!decor && window.scrollY < decor.seuil;
  const claires = auDecor ? decor!.iconesClaires : sombre;
  const couleur = auDecor ? decor!.couleur : sombre ? '#0B1330' : '#FFFFFF';
  const cle = `${auDecor}${claires}${couleur}`;
  if (cle === dernier) return;
  dernier = cle;
  racine.dataset.decor = auDecor ? 'oui' : 'non';
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', couleur));
  if (Capacitor.isNativePlatform()) {
    SystemBars.setStyle({ style: claires ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => undefined);
  }
}

window.addEventListener('scroll', majBarre, { passive: true });

export function useDecor(couleur: string, iconesClaires: boolean, seuil: number) {
  useLayoutEffect(() => {
    decor = { couleur, iconesClaires, seuil };
    majBarre();
    return () => {
      decor = null;
      majBarre();
    };
  }, [couleur, iconesClaires, seuil]);
}
