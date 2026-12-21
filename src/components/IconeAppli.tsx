import type { Appli } from '../lib/catalogue';
import { urlMedia } from '../lib/catalogue';
import { ImageCache } from './ImageCache';
import { styleAppli } from '../lib/couleurs';
import { Logo } from './Icones';

export function IconeAppli({ appli, taille = 56 }: { appli: Appli; taille?: number }) {
  const style = { width: taille, height: taille, borderRadius: Math.round(taille * 0.25) };
  const src = urlMedia(appli.icone);
  if (src) {
    return (
      <div className="icone-appli" style={style}>
        <ImageCache src={src} alt="" className="icone-appli-img" />
      </div>
    );
  }
  if (appli.id === 'agora') {
    return (
      <div className="icone-appli" style={style} aria-hidden>
        <Logo taille={taille} />
      </div>
    );
  }
  const initiale = (appli.nom.trim()[0] || '?').toUpperCase();
  return (
    <div className="icone-appli icone-monogramme" style={{ ...style, ...styleAppli(appli), fontSize: Math.round(taille * 0.5) }} aria-hidden>
      {initiale}
    </div>
  );
}
