/** Decorative flowing ribbon behind the hero, in emerald and gold with a soft grain. */
const HeroRibbon = () => {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 420"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 top-0 h-full w-full"
    >
      <defs>
        <linearGradient id="ribbon-a" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--gold)" stopOpacity="0" />
          <stop offset="0.25" stopColor="var(--gold)" stopOpacity="0.85" />
          <stop offset="0.55" stopColor="var(--emerald-600)" stopOpacity="0.9" />
          <stop offset="0.8" stopColor="var(--gold)" stopOpacity="0.7" />
          <stop offset="1" stopColor="var(--gold)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="ribbon-b" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--emerald-800)" stopOpacity="0" />
          <stop offset="0.35" stopColor="var(--emerald-800)" stopOpacity="0.75" />
          <stop offset="0.7" stopColor="var(--gold)" stopOpacity="0.8" />
          <stop offset="1" stopColor="var(--gold)" stopOpacity="0" />
        </linearGradient>
        <filter id="ribbon-soft" x="-10%" y="-50%" width="120%" height="200%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <filter id="ribbon-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncA type="table" tableValues="0 0.35" />
          </feComponentTransfer>
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <mask id="ribbon-mask">
          <g filter="url(#ribbon-soft)" stroke="#fff" fill="none" strokeLinecap="round">
            <path d="M-80 300 C 220 140, 460 380, 760 250 S 1180 70, 1520 190" strokeWidth="120" />
            <path d="M-80 250 C 260 330, 540 150, 820 230 S 1220 330, 1520 140" strokeWidth="70" />
          </g>
        </mask>
      </defs>

      <g filter="url(#ribbon-soft)" fill="none" strokeLinecap="round">
        <path d="M-80 300 C 220 140, 460 380, 760 250 S 1180 70, 1520 190" stroke="url(#ribbon-a)" strokeWidth="120" />
        <path d="M-80 250 C 260 330, 540 150, 820 230 S 1220 330, 1520 140" stroke="url(#ribbon-b)" strokeWidth="70" />
        <path d="M-80 330 C 300 230, 620 360, 900 300 S 1260 200, 1520 260" stroke="url(#ribbon-a)" strokeWidth="26" opacity="0.6" />
      </g>
      <rect width="1440" height="420" mask="url(#ribbon-mask)" filter="url(#ribbon-grain)" fill="#000" />
    </svg>
  );
};

export default HeroRibbon;
