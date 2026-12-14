import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  wordmarkClassName?: string;
}

const SIZE_MAP = {
  sm: 28,
  md: 32,
  lg: 40,
};

/**
 * Watchdog company brand mark (shield/module frame + live telemetry W-pulse + status beacon)
 */
export function BrandLogo({
  size = 'sm',
  showWordmark = true,
  wordmarkClassName = 'font-heading font-bold text-base tracking-tight',
}: BrandLogoProps) {
  const px = SIZE_MAP[size];

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={px}
        height={px}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 shadow-sm rounded-lg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="wd-bg" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <linearGradient id="wd-pulse" x1="6" y1="16" x2="26" y2="16" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="60%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>

        {/* Precision rounded square housing */}
        <rect x="1" y="1" width="30" height="30" rx="8" fill="url(#wd-bg)" />
        <rect
          x="1.5"
          y="1.5"
          width="29"
          height="29"
          rx="7.5"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1"
        />

        {/* Subtle radar/scope corner guides */}
        <path
          d="M7 10V7.5C7 7.22 7.22 7 7.5 7H10M22 7H24.5C24.78 7 25 7.22 25 7.5V10M25 22V24.5C25 24.78 24.78 25 24.5 25H22M10 25H7.5C7.22 25 7 24.78 7 24.5V22"
          stroke="rgba(148,163,184,0.38)"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Geometric W-shaped live heartbeat / telemetry waveform */}
        <path
          d="M7.5 13L11.5 22L16 12.5L20.5 22L24.5 13"
          stroke="url(#wd-pulse)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Live monitoring beacon dot */}
        <circle cx="24.5" cy="9.5" r="2.2" fill="#10b981" />
        <circle cx="24.5" cy="9.5" r="3.6" stroke="#10b981" strokeOpacity="0.35" strokeWidth="1" />
      </svg>

      {showWordmark && (
        <span className={wordmarkClassName} style={{ color: 'var(--text-primary)' }}>
          watchdog
        </span>
      )}
    </span>
  );
}
