import { useEffect, useState } from 'react';

// Image gardée en mémoire (Cache Storage) : elle reste visible hors connexion.
const NOM_CACHE = 'agora-images-v1';
const urlsObjets = new Map<string, string>();

async function depuisCache(src: string): Promise<string | null> {
  if (urlsObjets.has(src)) return urlsObjets.get(src)!;
  if (!('caches' in window)) return null;
  try {
    const cache = await caches.open(NOM_CACHE);
    const rep = await cache.match(src);
    if (!rep) return null;
    const url = URL.createObjectURL(await rep.blob());
    urlsObjets.set(src, url);
    return url;
  } catch {
    return null;
  }
}

async function depuisReseau(src: string): Promise<string | null> {
  try {
    const rep = await fetch(src, { mode: 'cors' });
    if (!rep.ok) return null;
    if ('caches' in window) {
      const cache = await caches.open(NOM_CACHE);
      await cache.put(src, rep.clone());
    }
    const url = URL.createObjectURL(await rep.blob());
    const ancien = urlsObjets.get(src);
    urlsObjets.set(src, url);
    if (ancien) setTimeout(() => URL.revokeObjectURL(ancien), 5000);
    return url;
  } catch {
    return null;
  }
}

export function ImageCache({ src, alt, className, onClick }: { src: string; alt: string; className?: string; onClick?: () => void }) {
  const [url, setUrl] = useState<string | null>(urlsObjets.get(src) ?? null);
  const [echec, setEchec] = useState(false);
  useEffect(() => {
    let vivant = true;
    (async () => {
      const c = await depuisCache(src);
      if (vivant && c) setUrl(c);
      if (!c) {
        const r = await depuisReseau(src);
        if (vivant) {
          if (r) setUrl(r);
          else setEchec(true);
        }
      }
    })();
    return () => {
      vivant = false;
    };
  }, [src]);
  if (echec && !url) return <div className={`${className ?? ''} image-absente`} role="img" aria-label={alt} />;
  if (!url) return <div className={`${className ?? ''} image-chargement`} role="img" aria-label={alt} />;
  return <img src={url} alt={alt} className={className} onClick={onClick} draggable={false} />;
}
