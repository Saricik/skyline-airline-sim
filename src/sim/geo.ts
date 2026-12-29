/**
 * Pure TypeScript spherical geometry & Web Mercator EPSG:3857 utilities.
 * Verbatim port of js/geo.js — ZERO DOM, React, or window.FL dependencies.
 */

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;
export const EARTH_R_KM = 6371;
export const LAT_MIN = -85.0511;
export const LAT_MAX = 85.0511;

export interface PointXY {
  x: number;
  y: number;
}

export interface LatLon {
  lat: number;
  lon: number;
}

export interface InterpolatedGreatCirclePoint extends LatLon {
  bearingRad: number;
}

export type RangeCircleMode = 'circle' | 'antipode' | 'polar';
export type RangeCirclePole = 'north' | 'south' | null;

export interface RangeCircleGeometry {
  mode: RangeCircleMode;
  pole: RangeCirclePole;
  pts: PointXY[];
}

/**
 * Exact standard Web Mercator EPSG:3857 normalized to [0..1, 0..1].
 * Guarantees 0.00px alignment with CARTO / OSM slippy tiles + Natural Earth 50m + OurAirports.
 */
export function project(lat: number, lon: number): PointXY {
  const cLat = Math.max(LAT_MIN, Math.min(LAT_MAX, lat));
  const phi = cLat * DEG;
  const x = (lon + 180) / 360;
  const y = (1 - Math.log(Math.tan(phi) + 1 / Math.cos(phi)) / Math.PI) / 2;
  return { x, y };
}

export function unproject(x: number, y: number): LatLon {
  const lon = x * 360 - 180;
  const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * RAD;
  return { lat, lon };
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = (lat2 - lat1) * DEG;
  const dLon = (lon2 - lon1) * DEG;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * DEG) * Math.cos(lat2 * DEG) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * EARTH_R_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toVec(lat: number, lon: number): [number, number, number] {
  const phi = lat * DEG;
  const lam = lon * DEG;
  const cp = Math.cos(phi);
  return [cp * Math.cos(lam), cp * Math.sin(lam), Math.sin(phi)];
}

function fromVec(v: [number, number, number]): LatLon {
  return {
    lat: Math.asin(Math.max(-1, Math.min(1, v[2]))) * RAD,
    lon: Math.atan2(v[1], v[0]) * RAD,
  };
}

export function slerpLatLon(lat1: number, lon1: number, lat2: number, lon2: number, t: number): LatLon {
  const a = toVec(lat1, lon1);
  const b = toVec(lat2, lon2);
  const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const omega = Math.acos(dot);
  if (omega < 1e-6) return { lat: lat1, lon: lon1 };
  const sinO = Math.sin(omega);
  const w1 = Math.sin((1 - t) * omega) / sinO;
  const w2 = Math.sin(t * omega) / sinO;
  return fromVec([w1 * a[0] + w2 * b[0], w1 * a[1] + w2 * b[1], w1 * a[2] + w2 * b[2]]);
}

export function splitAntimeridian(pts: LatLon[]): LatLon[][] {
  if (!pts.length) return [];
  const segs: LatLon[][] = [[pts[0]]];
  for (let i = 1; i < pts.length; i++) {
    if (Math.abs(pts[i].lon - pts[i - 1].lon) > 180) {
      segs.push([pts[i]]);
    } else {
      segs[segs.length - 1].push(pts[i]);
    }
  }
  return segs;
}

export function greatCirclePoints(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  segments = 44,
): LatLon[][] {
  const n = segments || 44;
  const pts: LatLon[] = [];
  for (let i = 0; i <= n; i++) {
    pts.push(slerpLatLon(lat1, lon1, lat2, lon2, i / n));
  }
  return splitAntimeridian(pts);
}

export function interpolateGreatCircle(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  t: number,
): InterpolatedGreatCirclePoint {
  const clamped = Math.max(0, Math.min(1, t));
  const p = slerpLatLon(lat1, lon1, lat2, lon2, clamped);
  const eps = 0.008;
  const p1 = slerpLatLon(lat1, lon1, lat2, lon2, Math.max(0, clamped - eps));
  const p2 = slerpLatLon(lat1, lon1, lat2, lon2, Math.min(1, clamped + eps));
  const a = project(p1.lat, p1.lon);
  const b = project(p2.lat, p2.lon);
  let dx = b.x - a.x;
  if (dx > 0.5) dx -= 1;
  if (dx < -0.5) dx += 1;
  return { lat: p.lat, lon: p.lon, bearingRad: Math.atan2(b.y - a.y, dx) };
}

export function rangeCirclePolygons(lat: number, lon: number, radiusKm: number, steps = 96): LatLon[][] {
  const n = steps || 96;
  const angDist = Math.min(Math.PI - 0.02, radiusKm / EARTH_R_KM);
  const phi1 = lat * DEG;
  const lam1 = lon * DEG;
  const sinPhi1 = Math.sin(phi1);
  const cosPhi1 = Math.cos(phi1);
  const sinD = Math.sin(angDist);
  const cosD = Math.cos(angDist);
  const pts: LatLon[] = [];
  for (let i = 0; i <= n; i++) {
    const brg = (i / n) * Math.PI * 2;
    const sinPhi2 = sinPhi1 * cosD + cosPhi1 * sinD * Math.cos(brg);
    const phi2 = Math.asin(Math.max(-1, Math.min(1, sinPhi2)));
    const lam2 = lam1 + Math.atan2(Math.sin(brg) * sinD * cosPhi1, cosD - sinPhi1 * Math.sin(phi2));
    pts.push({ lat: phi2 * RAD, lon: ((lam2 * RAD + 540) % 360) - 180 });
  }
  return splitAntimeridian(pts);
}

export function rangeCircleGeometry(
  lat: number,
  lon: number,
  radiusKm: number,
  steps = 96,
): RangeCircleGeometry {
  const n = steps || 96;
  const d = Math.min(Math.PI - 0.02, radiusKm / EARTH_R_KM);
  const phi1 = lat * DEG;
  const absPhi = Math.abs(phi1);

  function buildUnwrappedRing(cLat: number, cLon: number, angDist: number): PointXY[] {
    const p1 = cLat * DEG;
    const l1 = cLon * DEG;
    const sP1 = Math.sin(p1);
    const cP1 = Math.cos(p1);
    const sD = Math.sin(angDist);
    const cD = Math.cos(angDist);
    const centerX = (cLon + 180) / 360;
    const pts: PointXY[] = [];
    let prevX: number | null = null;
    for (let i = 0; i <= n; i++) {
      const brg = (i / n) * Math.PI * 2;
      const sP2 = sP1 * cD + cP1 * sD * Math.cos(brg);
      const p2 = Math.asin(Math.max(-1, Math.min(1, sP2)));
      const l2 = l1 + Math.atan2(Math.sin(brg) * sD * cP1, cD - sP1 * Math.sin(p2));
      const lonDeg = ((l2 * RAD + 540) % 360) - 180;
      const proj = project(p2 * RAD, lonDeg);
      let x = proj.x;
      if (prevX === null) {
        while (x - centerX > 0.5) x -= 1;
        while (x - centerX < -0.5) x += 1;
      } else {
        while (x - prevX > 0.5) x -= 1;
        while (x - prevX < -0.5) x += 1;
      }
      prevX = x;
      pts.push({ x, y: proj.y });
    }
    return pts;
  }

  if (d < Math.PI / 2 - absPhi) {
    return { mode: 'circle', pole: null, pts: buildUnwrappedRing(lat, lon, d) };
  }
  if (d >= Math.PI / 2 + absPhi) {
    const antiLat = -lat;
    const antiLon = lon >= 0 ? lon - 180 : lon + 180;
    const dAnti = Math.max(0.02, Math.PI - d);
    return { mode: 'antipode', pole: null, pts: buildUnwrappedRing(antiLat, antiLon, dAnti) };
  }

  const pole: 'north' | 'south' = phi1 >= 0 ? 'north' : 'south';
  const A = Math.sin(phi1);
  const C = Math.cos(d);
  const ptsP: PointXY[] = [];
  for (let i = 0; i <= n; i++) {
    const lonDeg = -180 + (360 * i) / n;
    const dlon = (lonDeg - lon) * DEG;
    const B = Math.cos(phi1) * Math.cos(dlon);
    const R_ab = Math.sqrt(A * A + B * B);
    const ratio = Math.max(-1, Math.min(1, C / Math.max(1e-9, R_ab)));
    const phi =
      pole === 'north'
        ? Math.asin(ratio) - Math.atan2(B, Math.max(1e-9, A))
        : -(Math.asin(ratio) - Math.atan2(B, Math.max(1e-9, -A)));
    const latDeg = Math.max(LAT_MIN, Math.min(LAT_MAX, phi * RAD));
    ptsP.push({ x: (lonDeg + 180) / 360, y: project(latDeg, lonDeg).y });
  }
  return { mode: 'polar', pole, pts: ptsP };
}

export function solarTerminatorPolygon(dayOfYear: number, utcMinutes: number): LatLon[] {
  const decl = -23.44 * Math.cos((360 / 365) * (dayOfYear + 10) * DEG);
  const tanD = Math.tan(decl * DEG);
  const sunLon = 180 - utcMinutes / 4;
  const pts: LatLon[] = [];
  const steps = 90;
  for (let i = 0; i <= steps; i++) {
    const lon = -180 + (360 * i) / steps;
    const ha = (lon - sunLon) * DEG;
    const lat =
      Math.abs(tanD) < 1e-4 ? (Math.cos(ha) > 0 ? -66 : 66) : Math.atan(-Math.cos(ha) / tanD) * RAD;
    pts.push({ lat: Math.max(-72, Math.min(72, lat)), lon });
  }
  const nightPole = decl >= 0 ? -78 : 78;
  pts.push({ lat: nightPole, lon: 180 });
  pts.push({ lat: nightPole, lon: -180 });
  return pts;
}

export const Geo = {
  EARTH_R_KM,
  LAT_MIN,
  LAT_MAX,
  project,
  unproject,
  haversineKm,
  slerpLatLon,
  splitAntimeridian,
  greatCirclePoints,
  interpolateGreatCircle,
  rangeCirclePolygons,
  rangeCircleGeometry,
  solarTerminatorPolygon,
} as const;
