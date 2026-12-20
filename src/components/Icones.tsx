// Icônes au trait, dessinées à la main (pas d'emojis). Décoratives : aria-hidden.
type P = { taille?: number; className?: string };
const base = (taille = 22) => ({
  width: taille,
  height: taille,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
});

export const IcoRetour = ({ taille, className }: P) => (
  <svg {...base(taille)} className={className}><path d="M15 5 L8 12 L15 19" /></svg>
);
export const IcoChevron = ({ taille = 18, className }: P) => (
  <svg {...base(taille)} className={className}><path d="M9 5 L16 12 L9 19" /></svg>
);
export const IcoChercher = ({ taille = 20, className }: P) => (
  <svg {...base(taille)} className={className}><circle cx="11" cy="11" r="6.5" /><path d="M16 16 L20.5 20.5" /></svg>
);
export const IcoFermer = ({ taille = 20, className }: P) => (
  <svg {...base(taille)} className={className}><path d="M6 6 L18 18" /><path d="M18 6 L6 18" /></svg>
);
export const IcoPartager = ({ taille = 21, className }: P) => (
  <svg {...base(taille)} className={className}>
    <circle cx="17.5" cy="6" r="2.5" /><circle cx="6.5" cy="12" r="2.5" /><circle cx="17.5" cy="18" r="2.5" />
    <path d="M8.7 10.8 L15.3 7.2" /><path d="M8.7 13.2 L15.3 16.8" />
  </svg>
);
export const IcoGrille = ({ taille, className }: P) => (
  <svg {...base(taille)} className={className}>
    <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
    <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
  </svg>
);
export const IcoMaj = ({ taille, className }: P) => (
  <svg {...base(taille)} className={className}><path d="M12 4 V15" /><path d="M7.5 10.5 L12 15 L16.5 10.5" /><path d="M5 19.5 H19" /></svg>
);
export const IcoReglages = ({ taille, className }: P) => (
  <svg {...base(taille)} className={className}>
    <path d="M4 7 H20" /><path d="M4 12 H20" /><path d="M4 17 H20" />
    <circle cx="9" cy="7" r="2" fill="var(--fond)" /><circle cx="15" cy="12" r="2" fill="var(--fond)" /><circle cx="8" cy="17" r="2" fill="var(--fond)" />
  </svg>
);
export const IcoExterne = ({ taille = 16, className }: P) => (
  <svg {...base(taille)} className={className}><path d="M14 5 H19 V10" /><path d="M19 5 L11 13" /><path d="M17 14 V19 H5 V7 H10" /></svg>
);
export const IcoCopier = ({ taille = 16, className }: P) => (
  <svg {...base(taille)} className={className}><rect x="8" y="8" width="11" height="11" rx="2" /><path d="M5 15 V6 A1 1 0 0 1 6 5 H15" /></svg>
);
export const IcoHorsLigne = ({ taille = 20, className }: P) => (
  <svg {...base(taille)} className={className}>
    <path d="M3 9 C8 4.5 16 4.5 21 9" /><path d="M6.5 12.5 C9.5 10 14.5 10 17.5 12.5" /><circle cx="12" cy="16.5" r="1.2" fill="currentColor" /><path d="M4 4 L20 20" />
  </svg>
);
export const IcoCle = ({ taille = 15, className }: P) => (
  <svg {...base(taille)} className={className} strokeWidth={2}><circle cx="8" cy="15" r="4" /><path d="M11 12 L20 3" /><path d="M16 7 L19 10" /></svg>
);
export const IcoAlerte = ({ taille = 22, className }: P) => (
  <svg {...base(taille)} className={className}><path d="M12 4 L21 19.5 H3 Z" /><path d="M12 10 V14" /><circle cx="12" cy="17" r="0.6" fill="currentColor" /></svg>
);
export const IcoInfo = ({ taille = 22, className }: P) => (
  <svg {...base(taille)} className={className}><circle cx="12" cy="12" r="9" /><path d="M12 11 V16.5" /><circle cx="12" cy="7.8" r="0.6" fill="currentColor" /></svg>
);
export const IcoTelecharger = ({ taille = 18, className }: P) => (
  <svg {...base(taille)} className={className}><path d="M12 4 V14" /><path d="M8 10.5 L12 14.5 L16 10.5" /><path d="M5 19 H19" /></svg>
);

export function Logo({ taille = 34, couleur = 'currentColor' }: { taille?: number; couleur?: string }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 28 28" fill="none" stroke={couleur} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 10 L14 4 L25 10 Z" /><path d="M4 24 H24" />
      <path d="M7 13 V21" /><path d="M11.5 13 V21" /><path d="M16.5 13 V21" /><path d="M21 13 V21" />
    </svg>
  );
}

export function Frise() {
  return (
    <svg className="frise" width="100%" height="10" aria-hidden>
      <defs>
        <pattern id="meandre" width="14" height="10" patternUnits="userSpaceOnUse">
          <path d="M0 9 H14 M10 9 V1 H3 V6 H7 V4" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </pattern>
      </defs>
      <rect width="100%" height="10" fill="url(#meandre)" />
    </svg>
  );
}
