/**
 * Sentry365.ai brand marks (pure SVG — scalable, theme-safe).
 *
 * SentryMark  — the product icon: a scanning aperture / AI "eye" inside a
 *               protective hexagon. Gold with a cyan intelligence glint.
 * SentryLogo  — mark + "Sentry365" wordmark with ".ai" accent.
 * SMGBadge    — a clean circular 365 SMG emblem for attribution/footer.
 *
 * NOTE: To use the exact metallic 365SMG badge PNG, drop it at
 * /public/365smg-logo.png and swap <SMGBadge/> for an <img>/<Image>.
 */

export function SentryMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="s365-gold" x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F2DE97" />
          <stop offset="0.55" stopColor="#C9A227" />
          <stop offset="1" stopColor="#A8871B" />
        </linearGradient>
      </defs>

      {/* Protective hexagon frame */}
      <path
        d="M24 3.5 40.7 13v22L24 44.5 7.3 35V13L24 3.5Z"
        stroke="url(#s365-gold)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Iris */}
      <circle cx="24" cy="24" r="10.5" fill="#0B1220" stroke="url(#s365-gold)" strokeWidth="1.6" />
      {/* Aperture blades (radial ticks) */}
      <g stroke="url(#s365-gold)" strokeWidth="1.6" strokeLinecap="round">
        <path d="M24 15.5v4.2" />
        <path d="M24 28.3v4.2" />
        <path d="M15.5 24h4.2" />
        <path d="M28.3 24h4.2" />
        <path d="M18 18l3 3" />
        <path d="M27 27l3 3" />
        <path d="M30 18l-3 3" />
        <path d="M21 27l-3 3" />
      </g>
      {/* Pupil + AI glint */}
      <circle cx="24" cy="24" r="3.4" fill="url(#s365-gold)" />
      <circle cx="22.6" cy="22.6" r="1" fill="#8FE0FF" />
    </svg>
  );
}

export function SentryLogo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <SentryMark className="h-8 w-8 shrink-0" />
      <span className="font-display text-[1.35rem] font-bold leading-none tracking-tight text-white">
        Sentry
        <span className="text-[var(--color-gold)]">365</span>
        <span className="align-top text-[0.7rem] font-medium tracking-wide text-[var(--color-cyan)]">
          .ai
        </span>
      </span>
    </div>
  );
}

export function SMGBadge({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="365 Security Management Group"
    >
      <defs>
        <linearGradient id="smg-ring" x1="10" y1="10" x2="110" y2="110" gradientUnits="userSpaceOnUse">
          <stop stopColor="#EAD79B" />
          <stop offset="0.5" stopColor="#C9A227" />
          <stop offset="1" stopColor="#8F7318" />
        </linearGradient>
        <path id="smg-top" d="M60 60 m-46 0 a46 46 0 0 1 92 0" />
        <path id="smg-bot" d="M60 60 m46 0 a46 46 0 0 1 -92 0" />
      </defs>

      <circle cx="60" cy="60" r="57" fill="#0B1220" stroke="url(#smg-ring)" strokeWidth="2.5" />
      <circle cx="60" cy="60" r="49" fill="none" stroke="url(#smg-ring)" strokeWidth="1" opacity="0.5" />

      <text fill="#D9C57F" fontSize="9.5" fontFamily="var(--font-grotesk), sans-serif" letterSpacing="2.5">
        <textPath href="#smg-top" startOffset="50%" textAnchor="middle">
          365 · SECURITY MANAGEMENT GROUP
        </textPath>
      </text>
      <text fill="#9AA7BC" fontSize="7.5" fontFamily="var(--font-grotesk), sans-serif" letterSpacing="1.5">
        <textPath href="#smg-bot" startOffset="50%" textAnchor="middle">
          NEXT-GENERATION PROTECTIVE SOLUTIONS
        </textPath>
      </text>

      <text
        x="60"
        y="74"
        textAnchor="middle"
        fill="url(#smg-ring)"
        fontSize="40"
        fontWeight="700"
        fontFamily="var(--font-grotesk), sans-serif"
        letterSpacing="1"
      >
        365
      </text>
    </svg>
  );
}
