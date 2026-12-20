import { catOf } from '../../src/core';

export function CatIcon({ cat }: { cat: string }) {
  const c = catOf(cat);
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke={c.color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {c.paths.map(d => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

const ICONS = {
  plus: 'M12 5v14M5 12h14',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  pen: 'M4 20h4L19 9l-4-4L4 16z',
  x: 'M6 6l12 12M18 6L6 18',
  arrow: 'M5 12h13M13 6l6 6-6 6',
};
export function Icon({ name, width = 2.2, color = 'currentColor' }: { name: keyof typeof ICONS; width?: number; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

export function CalendarIcon() {
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <linearGradient id="ck" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5fb4ff" />
          <stop offset="1" stopColor="#1f7aff" />
        </linearGradient>
      </defs>
      <rect x="3" y="6" width="30" height="27" rx="7" fill="url(#ck)" />
      <rect x="3" y="6" width="30" height="8" rx="4" fill="#9dd2ff" />
      <path d="M11 22l5 5 9-10" stroke="#fff" strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Mascot() {
  return (
    <svg viewBox="0 0 340 260" role="img" aria-label="Mascotte réveil">
      <defs>
        <radialGradient id="body" cx=".38" cy=".32">
          <stop offset="0" stopColor="#ff8a7a" />
          <stop offset=".6" stopColor="#ef3f52" />
          <stop offset="1" stopColor="#b3173a" />
        </radialGradient>
        <radialGradient id="face" cx=".42" cy=".36">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#ffe3d6" />
        </radialGradient>
        <linearGradient id="bell" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe17a" />
          <stop offset="1" stopColor="#e6a419" />
        </linearGradient>
        <radialGradient id="ball" cx=".35" cy=".3">
          <stop offset="0" stopColor="#fff6a8" />
          <stop offset=".55" stopColor="#ffd11a" />
          <stop offset="1" stopColor="#e59400" />
        </radialGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <path className="sp" d="M70 60l10 26 26 10-26 10-10 26-10-26-26-10 26-10z" fill="#2fd38a" />
      <path className="sp" style={{ animationDelay: '.8s' }} d="M280 70l8 20 20 8-20 8-8 20-8-20-20-8 20-8z" fill="#3e8bff" />
      <path className="sp" style={{ animationDelay: '1.4s' }} d="M92 168l7 16 16 7-16 7-7 16-7-16-16-7 16-7z" fill="#ffd11a" />
      <rect x="250" y="34" width="9" height="22" rx="4.5" fill="#ef3f52" transform="rotate(20 254 45)" />
      <rect x="56" y="200" width="8" height="18" rx="4" fill="#3e8bff" transform="rotate(-30 60 209)" />
      <g className="mz">
        <ellipse cx="170" cy="236" rx="70" ry="9" fill="#000" opacity=".5" />
        <path d="M128 214l-14 20M212 214l14 20" stroke="#8a2433" strokeWidth={10} strokeLinecap="round" />
        <path d="M117 60a26 26 0 0 1 40-14z" fill="url(#bell)" />
        <path d="M223 60a26 26 0 0 0-40-14z" fill="url(#bell)" />
        <rect x="164" y="34" width="12" height="16" rx="4" fill="#e6a419" />
        <circle cx="170" cy="140" r="84" fill="url(#body)" />
        <circle cx="170" cy="142" r="64" fill="url(#face)" />
        <g stroke="#e9c9bb" strokeWidth={4} strokeLinecap="round">
          <path d="M170 84v8M170 192v8M112 142h8M220 142h8" />
        </g>
        <ellipse cx="148" cy="134" rx="11" ry="15" fill="#2b1420" />
        <circle cx="152" cy="128" r="4" fill="#fff" />
        <path d="M180 134q11-10 22 0" stroke="#2b1420" strokeWidth={6} fill="none" strokeLinecap="round" />
        <path d="M146 160q24 26 48 0z" fill="#8a1f33" />
        <path d="M156 170q14 8 28 0" fill="#ff7a8a" />
        <ellipse cx="128" cy="156" rx="9" ry="5" fill="#ff9aa6" opacity=".7" />
        <ellipse cx="214" cy="156" rx="9" ry="5" fill="#ff9aa6" opacity=".7" />
        <path d="M88 150q-30-10-34-44" stroke="#ef3f52" strokeWidth={16} fill="none" strokeLinecap="round" />
        <g transform="rotate(-12 52 92)">
          <rect x="30" y="70" width="44" height="44" rx="12" fill="#2fd38a" />
          <path d="M40 92l8 9 16-18" stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <path d="M252 154q24 4 34 26" stroke="#ef3f52" strokeWidth={16} fill="none" strokeLinecap="round" />
      </g>
      <circle cx="290" cy="196" r="34" fill="#ffd11a" opacity=".35" filter="url(#glow)" />
      <circle cx="290" cy="196" r="28" fill="url(#ball)" />
      <ellipse cx="282" cy="192" rx="4.5" ry="7" fill="#2b1420" />
      <ellipse cx="298" cy="192" rx="4.5" ry="7" fill="#2b1420" />
      <path d="M283 206q7 6 14 0" stroke="#2b1420" strokeWidth={3} fill="none" strokeLinecap="round" />
      <rect x="318" y="168" width="7" height="7" fill="#ffd11a" />
      <rect x="326" y="160" width="5" height="5" fill="#ffd11a" opacity=".7" />
    </svg>
  );
}
