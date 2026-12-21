import verrou from './verrou.json';

// Le mode propriétaire s'ouvre avec un mot de passe. Seule son empreinte est ici (voir scripts/mot-de-passe.mjs).
// On retient l'empreinte avec laquelle le mode a été ouvert : si le mot de passe change, il faut le retaper.
export const MARQUE_VERROU = verrou.empreinte.slice(0, 16);

const octets = (hex: string) => Uint8Array.from(hex.match(/../g)!, (h) => parseInt(h, 16));

export async function motDePasseJuste(saisie: string): Promise<boolean> {
  const cle = await crypto.subtle.importKey('raw', new TextEncoder().encode(saisie.trim().normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: octets(verrou.sel), iterations: verrou.tours }, cle, 256);
  const lu = new Uint8Array(bits);
  const attendu = octets(verrou.empreinte);
  let ecart = lu.length ^ attendu.length;
  for (let i = 0; i < attendu.length; i++) ecart |= lu[i] ^ attendu[i];
  return ecart === 0;
}
