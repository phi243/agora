import type { Appli } from '../lib/catalogue';
import { urlMedia } from '../lib/catalogue';
import { ImageCache } from './ImageCache';
import { Logo } from './Icones';

const TEINTES = ['#A3452A', '#1F4E79', '#56633A', '#1C2230', '#8A5A1E', '#5B3F6B'];

function teinte(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TEINTES[h % TEINTES.length];
}

export function IconeAppli({ appli, taille = 56 }: { appli: Appli; taille?: number }) {
  const style = { width: taille, height: taille, borderRadius: Math.round(taille * 0.27) };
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
      <div className="icone-appli" style={{ ...style, background: '#1C2230', color: '#F5F2EB' }} aria-hidden>
        <Logo taille={Math.round(taille * 0.58)} />
      </div>
    );
  }
  const initiale = (appli.nom.trim()[0] || '?').toUpperCase();
  return (
    <div className="icone-appli icone-monogramme" style={{ ...style, background: teinte(appli.id), fontSize: Math.round(taille * 0.5) }} aria-hidden>
      {initiale}
    </div>
  );
}
