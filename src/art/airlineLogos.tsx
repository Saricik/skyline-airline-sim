/**
 * Bespoke geometric vector airline emblem gallery (20 original SVG marks).
 * Zero external dependencies — usable both as a React component (`<AirlineLogo />`)
 * and as a pure SVG string helper (`renderAirlineLogoSvgString`) for aircraft tail
 * liveries, FIDS boards, and non-React templates.
 */
import React from 'react';

export interface AirlineLogoDef {
  id: string;
  nameEn: string;
  nameTr: string;
  paths: (primary: string, secondary: string) => string;
}

export const DEFAULT_LOGO_ID = 'wings';

function escAttr(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export const AIRLINE_LOGOS: readonly AirlineLogoDef[] = [
  {
    id: 'wings',
    nameEn: 'Aero Wings',
    nameTr: 'Aero Kanatlar',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<path d="M4 22 L27 29 L32 39 L22 36 L6 28 Z" fill="${c1}"/>` +
        `<path d="M60 22 L37 29 L32 39 L42 36 L58 28 Z" fill="${c1}"/>` +
        `<path d="M10 34 L28 38 L32 45 L18 41 Z" fill="${c2}"/>` +
        `<path d="M54 34 L36 38 L32 45 L46 41 Z" fill="${c2}"/>` +
        `<polygon points="32,16 37,29 32,46 27,29" fill="${c1}"/>` +
        `<circle cx="32" cy="28" r="2.6" fill="${c2}"/>`
      );
    },
  },
  {
    id: 'falcon',
    nameEn: 'Sky Falcon',
    nameTr: 'Gök Şahini',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<path d="M7 22 C18 14, 30 16, 40 25 L56 18 L48 30 L57 34 L40 36 L26 48 L29 35 L11 33 L21 26 Z" fill="${c1}"/>` +
        `<path d="M14 23 C23 18, 32 20, 41 28 L52 23 L43 32 L30 31 Z" fill="${c2}" opacity="0.92"/>` +
        `<circle cx="42" cy="27" r="1.8" fill="${c1}"/>`
      );
    },
  },
  {
    id: 'compass',
    nameEn: 'Meridian Compass',
    nameTr: 'Meridyen Pusula',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<circle cx="32" cy="32" r="23" fill="none" stroke="${c1}" stroke-width="3.6"/>` +
        `<circle cx="32" cy="32" r="18" fill="none" stroke="${c2}" stroke-width="1.6" stroke-dasharray="3 3"/>` +
        `<polygon points="32,9 37,27 55,32 37,37 32,55 27,37 9,32 27,27" fill="${c1}"/>` +
        `<polygon points="32,14 35,29 50,32 35,35 32,50 29,35 14,32 29,29" fill="${c2}" opacity="0.88"/>` +
        `<circle cx="32" cy="32" r="4" fill="${c1}"/>`
      );
    },
  },
  {
    id: 'globe_arc',
    nameEn: 'Globe Arc',
    nameTr: 'Küresel Yay',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<circle cx="30" cy="34" r="19" fill="none" stroke="${c1}" stroke-width="3.5"/>` +
        `<ellipse cx="30" cy="34" rx="9" ry="19" fill="none" stroke="${c1}" stroke-width="2.2"/>` +
        `<line x1="11" y1="34" x2="49" y2="34" stroke="${c1}" stroke-width="2"/>` +
        `<path d="M9 44 C18 20, 39 10, 56 14" fill="none" stroke="${c2}" stroke-width="4.2" stroke-linecap="round"/>` +
        `<polygon points="59,13 49,9 51,15 49,21" fill="${c2}"/>`
      );
    },
  },
  {
    id: 'delta_jet',
    nameEn: 'Delta Vector',
    nameTr: 'Delta Vektör',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<polygon points="32,8 55,50 32,42 9,50" fill="${c1}"/>` +
        `<polygon points="32,18 47,46 32,41" fill="${c2}" opacity="0.9"/>` +
        `<polygon points="32,26 37,54 32,51 27,54" fill="${c2}"/>`
      );
    },
  },
  {
    id: 'crown_wings',
    nameEn: 'Royal Crest',
    nameTr: 'Kraliyet Arması',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<path d="M16 32 L12 18 L24 25 L32 13 L40 25 L52 18 L48 32 Z" fill="${c2}"/>` +
        `<path d="M6 36 L25 36 L32 45 L17 44 Z" fill="${c1}"/>` +
        `<path d="M58 36 L39 36 L32 45 L47 44 Z" fill="${c1}"/>` +
        `<rect x="17" y="31" width="30" height="5" rx="2" fill="${c1}"/>` +
        `<polygon points="32,37 38,49 32,53 26,49" fill="${c2}"/>`
      );
    },
  },
  {
    id: 'alpine_peak',
    nameEn: 'Alpine Peak',
    nameTr: 'Alp Zirvesi',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<polygon points="6,50 25,18 37,38 45,25 58,50" fill="${c1}"/>` +
        `<polygon points="25,18 31,29 25,27 20,31" fill="${c2}"/>` +
        `<polygon points="45,25 50,35 45,33 41,37" fill="${c2}"/>` +
        `<path d="M8 54 H56" stroke="${c2}" stroke-width="3" stroke-linecap="round"/>`
      );
    },
  },
  {
    id: 'rising_sun',
    nameEn: 'Solar Horizon',
    nameTr: 'Doğan Güneş',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<path d="M14 40 A18 18 0 0 1 50 40 Z" fill="${c2}"/>` +
        `<path d="M32 10 V17 M15 17 L20 22 M49 17 L44 22 M7 31 H13 M51 31 H57" stroke="${c1}" stroke-width="3.6" stroke-linecap="round"/>` +
        `<path d="M6 43 C20 38, 44 38, 58 43 L54 49 C42 45, 22 45, 10 49 Z" fill="${c1}"/>` +
        `<rect x="14" y="51" width="36" height="3.2" rx="1.6" fill="${c2}"/>`
      );
    },
  },
  {
    id: 'turbine',
    nameEn: 'Jet Turbine',
    nameTr: 'Jet Türbini',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<circle cx="32" cy="32" r="22" fill="none" stroke="${c1}" stroke-width="3.4"/>` +
        `<path d="M32 13 C41 16, 44 25, 34 30 L30 28 C33 21, 30 16, 32 13 Z" fill="${c1}"/>` +
        `<path d="M51 32 C48 41, 39 44, 34 34 L36 30 C43 33, 48 30, 51 32 Z" fill="${c2}"/>` +
        `<path d="M32 51 C23 48, 20 39, 30 34 L34 36 C31 43, 34 48, 32 51 Z" fill="${c1}"/>` +
        `<path d="M13 32 C16 23, 25 20, 30 30 L28 34 C21 31, 16 34, 13 32 Z" fill="${c2}"/>` +
        `<circle cx="32" cy="32" r="6" fill="${c1}"/>` +
        `<circle cx="32" cy="32" r="2.2" fill="${c2}"/>`
      );
    },
  },
  {
    id: 'origami_swift',
    nameEn: 'Origami Swift',
    nameTr: 'Origami Kırlangıç',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<polygon points="6,31 58,12 36,36" fill="${c1}"/>` +
        `<polygon points="36,36 58,12 42,54" fill="${c2}"/>` +
        `<polygon points="24,33 36,36 29,48" fill="${c1}" opacity="0.82"/>` +
        `<line x1="24" y1="33" x2="58" y2="12" stroke="${c2}" stroke-width="1.4"/>`
      );
    },
  },
  {
    id: 'horizon',
    nameEn: 'Jet Horizon',
    nameTr: 'Ufuk Çizgisi',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<path d="M6 34 H58" stroke="${c1}" stroke-width="4" stroke-linecap="round"/>` +
        `<path d="M12 43 H52" stroke="${c2}" stroke-width="3.2" stroke-linecap="round"/>` +
        `<path d="M20 51 H44" stroke="${c1}" stroke-width="2.6" stroke-linecap="round" opacity="0.8"/>` +
        `<path d="M18 30 C23 18, 41 18, 46 30" fill="none" stroke="${c2}" stroke-width="3.5" stroke-linecap="round"/>` +
        `<polygon points="32,12 37,24 32,21 27,24" fill="${c1}"/>`
      );
    },
  },
  {
    id: 'maritime',
    nameEn: 'Maritime Wave',
    nameTr: 'Deniz Dalgası',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<path d="M6 32 C14 20, 24 20, 32 32 C40 44, 50 44, 58 32 L58 40 C49 52, 39 52, 32 40 C25 28, 15 28, 6 40 Z" fill="${c1}"/>` +
        `<path d="M10 21 C19 13, 30 13, 38 22 L54 14 L46 25 C38 22, 29 21, 20 26 Z" fill="${c2}"/>` +
        `<circle cx="48" cy="46" r="3" fill="${c2}"/>`
      );
    },
  },
  {
    id: 'phoenix',
    nameEn: 'Phoenix Rise',
    nameTr: 'Anka Yükselişi',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<path d="M32 10 L37 22 L56 16 L44 29 L55 36 L39 38 L32 54 L25 38 L9 36 L20 29 L8 16 L27 22 Z" fill="${c1}"/>` +
        `<path d="M32 18 L35 27 L47 24 L37 33 L32 45 L27 33 L17 24 L29 27 Z" fill="${c2}"/>`
      );
    },
  },
  {
    id: 'polar_star',
    nameEn: 'Polar Star',
    nameTr: 'Kutup Yıldızı',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<polygon points="32,6 37,25 56,32 37,39 32,58 27,39 8,32 27,25" fill="${c1}"/>` +
        `<polygon points="15,15 28,26 26,28" fill="${c2}"/>` +
        `<polygon points="49,15 36,26 38,28" fill="${c2}"/>` +
        `<polygon points="49,49 36,38 38,36" fill="${c2}"/>` +
        `<polygon points="15,49 28,38 26,36" fill="${c2}"/>` +
        `<circle cx="32" cy="32" r="5" fill="${c2}"/>`
      );
    },
  },
  {
    id: 'hex_aero',
    nameEn: 'Hex Aero',
    nameTr: 'Heksagon Aero',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<polygon points="32,6 54,19 54,45 32,58 10,45 10,19" fill="none" stroke="${c1}" stroke-width="4.2" stroke-linejoin="round"/>` +
        `<polygon points="32,16 45,24 45,40 32,48 19,40 19,24" fill="${c1}" opacity="0.22"/>` +
        `<path d="M18 39 L32 19 L46 39 L39 39 L32 28 L25 39 Z" fill="${c2}"/>` +
        `<rect x="28" y="39" width="8" height="4" rx="1" fill="${c1}"/>`
      );
    },
  },
  {
    id: 'lightning',
    nameEn: 'Apex Bolt',
    nameTr: 'Şimşek Kanat',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<polygon points="38,6 13,36 30,36 24,58 51,26 34,26" fill="${c1}"/>` +
        `<polygon points="35,14 21,32 32,32 28,48 43,29 32,29" fill="${c2}" opacity="0.9"/>`
      );
    },
  },
  {
    id: 'laurel',
    nameEn: 'Grand Laurel',
    nameTr: 'Defne Çelengi',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<path d="M24 52 C11 45, 9 25, 22 14" fill="none" stroke="${c1}" stroke-width="3.6" stroke-linecap="round"/>` +
        `<path d="M40 52 C53 45, 55 25, 42 14" fill="none" stroke="${c1}" stroke-width="3.6" stroke-linecap="round"/>` +
        `<ellipse cx="15" cy="36" rx="4" ry="2.2" transform="rotate(-35 15 36)" fill="${c2}"/>` +
        `<ellipse cx="15" cy="24" rx="4" ry="2.2" transform="rotate(-15 15 24)" fill="${c2}"/>` +
        `<ellipse cx="49" cy="36" rx="4" ry="2.2" transform="rotate(35 49 36)" fill="${c2}"/>` +
        `<ellipse cx="49" cy="24" rx="4" ry="2.2" transform="rotate(15 49 24)" fill="${c2}"/>` +
        `<polygon points="32,16 39,34 32,30 25,34" fill="${c1}"/>` +
        `<circle cx="32" cy="40" r="3.4" fill="${c2}"/>`
      );
    },
  },
  {
    id: 'crescent_aero',
    nameEn: 'Crescent Aero',
    nameTr: 'Hilal Aero',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<path d="M39 12 A21 21 0 1 0 39 52 A16.5 16.5 0 1 1 39 12 Z" fill="${c1}"/>` +
        `<polygon points="44,20 47,28 55,28 49,33 51,41 44,36 37,41 39,33 33,28 41,28" fill="${c2}"/>`
      );
    },
  },
  {
    id: 'southern_cross',
    nameEn: 'Southern Cross',
    nameTr: 'Güney Haçı',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<circle cx="32" cy="32" r="24" fill="none" stroke="${c2}" stroke-width="2.4" opacity="0.85"/>` +
        `<polygon points="32,9 34.8,16 42,18 34.8,20 32,27 29.2,20 22,18 29.2,16" fill="${c1}"/>` +
        `<polygon points="32,41 34.4,47 40,48.5 34.4,50 32,56 29.6,50 24,48.5 29.6,47" fill="${c1}"/>` +
        `<polygon points="16,26 18.2,31 23,32.5 18.2,34 16,39 13.8,34 9,32.5 13.8,31" fill="${c2}"/>` +
        `<polygon points="48,26 50.2,31 55,32.5 50.2,34 48,39 45.8,34 41,32.5 45.8,31" fill="${c2}"/>` +
        `<circle cx="39" cy="39" r="2.6" fill="${c1}"/>`
      );
    },
  },
  {
    id: 'shield_jet',
    nameEn: 'Aero Shield',
    nameTr: 'Aero Kalkan',
    paths: (p, s) => {
      const c1 = escAttr(p);
      const c2 = escAttr(s);
      return (
        `<path d="M32 6 L53 14 V31 C53 45, 42 54, 32 58 C22 54, 11 45, 11 31 V14 Z" fill="${c1}"/>` +
        `<path d="M32 12 L47 18 V30 C47 40, 39 47, 32 51 C25 47, 17 40, 17 30 V18 Z" fill="none" stroke="${c2}" stroke-width="2.2"/>` +
        `<path d="M32 16 L36 30 L45 36 L44 39 L35 35 L34 43 L38 46 L32 45 L26 46 L30 43 L29 35 L20 39 L19 36 L28 30 Z" fill="${c2}"/>`
      );
    },
  },
];

const AIRLINE_LOGO_MAP: Readonly<Record<string, AirlineLogoDef>> = AIRLINE_LOGOS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, AirlineLogoDef>,
);

export function getAirlineLogo(id?: string): AirlineLogoDef {
  if (id && AIRLINE_LOGO_MAP[id]) return AIRLINE_LOGO_MAP[id];
  return AIRLINE_LOGO_MAP[DEFAULT_LOGO_ID] ?? AIRLINE_LOGOS[0];
}

/**
 * Pure string helper returning a standalone crisp `<svg>` element string.
 * Safe for non-React rendering contexts (aircraft tail liveries, FIDS badges, tooltips).
 */
export function renderAirlineLogoSvgString(
  id: string | undefined,
  primary: string,
  secondary: string,
  size = 24,
): string {
  const logo = getAirlineLogo(id);
  const s = Math.max(8, Math.round(size));
  return (
    `<svg viewBox="0 0 64 64" width="${s}" height="${s}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">` +
    logo.paths(primary, secondary) +
    `</svg>`
  );
}

export interface AirlineLogoProps {
  logoId?: string;
  primary?: string;
  secondary?: string;
  size?: number;
  className?: string;
}

export const AirlineLogo: React.FC<AirlineLogoProps> = ({
  logoId,
  primary = '#0f4c81',
  secondary = '#38bdf8',
  size = 24,
  className,
}) => {
  const logo = getAirlineLogo(logoId);
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label={logo.nameEn}
      dangerouslySetInnerHTML={{ __html: logo.paths(primary, secondary) }}
    />
  );
};
