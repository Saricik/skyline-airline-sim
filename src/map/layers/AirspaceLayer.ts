/**
 * GPU PolygonLayer + PathLayer rendering active geopolitical / volcanic / military
 * Airspace Restriction Zones and live computed waypoint detour arcs for player routes
 * intersecting active zones (`computeDetouredGreatCircle` from `src/sim/airspace.ts`).
 */

import type { Layer } from '@deck.gl/core';
import { PathLayer, PolygonLayer } from '@deck.gl/layers';
import {
  DEFAULT_RESTRICTION_ZONES,
  computeDetouredGreatCircle,
  type AirspaceRestrictionZone,
} from '../../sim/airspace';
import type { AirportRef, Route } from '../../sim/types';

export interface AirspaceZone {
  id: string;
  label: string;
  kind: 'geopolitical' | 'volcanic' | 'military';
  polygon: [number, number][];
  detourPath?: [number, number][];
}

export interface AirspaceLayerOptions {
  showAirspace: boolean;
  theme: 'light' | 'dark';
  /** Legacy/fallback static zones */
  zones?: readonly AirspaceZone[];
  /** Live Phase 3 restriction zones from Worker WORLD_INTEL_RESULT */
  liveZones?: readonly AirspaceRestrictionZone[];
  /** Player routes to evaluate for automatic waypoint detour arcs */
  routes?: readonly Route[];
  airports?: Record<string, AirportRef>;
}

/** Default representative global airspace restriction zones & detour arcs. */
export const DEFAULT_AIRSPACE_ZONES: readonly AirspaceZone[] = [
  {
    id: 'airspace-ukr',
    label: 'Eastern Europe Closed FIR',
    kind: 'geopolitical',
    polygon: [
      [22.5, 44.5],
      [40.0, 44.5],
      [40.2, 52.3],
      [23.5, 52.0],
      [22.5, 44.5],
    ],
    detourPath: [
      [18.0, 50.0],
      [26.0, 42.5],
      [39.0, 41.0],
      [50.0, 40.5],
    ],
  },
  {
    id: 'airspace-redsea',
    label: 'Red Sea Advisory FIR',
    kind: 'geopolitical',
    polygon: [
      [36.5, 12.0],
      [44.0, 12.0],
      [44.0, 18.5],
      [36.5, 18.5],
      [36.5, 12.0],
    ],
    detourPath: [
      [32.5, 29.9],
      [39.2, 21.6],
      [46.8, 24.9],
      [55.3, 25.2],
    ],
  },
  {
    id: 'airspace-iceland-ash',
    label: 'North Atlantic Volcanic Watch',
    kind: 'volcanic',
    polygon: [
      [-24.5, 62.5],
      [-13.0, 62.5],
      [-13.0, 66.8],
      [-24.5, 66.8],
      [-24.5, 62.5],
    ],
  },
];

function convertRestrictionZone(z: AirspaceRestrictionZone): AirspaceZone {
  const ring: [number, number][] = z.polygon.map((p) => [p.lon, p.lat]);
  if (
    ring.length > 0 &&
    (ring[0][0] !== ring[ring.length - 1][0] || ring[0][1] !== ring[ring.length - 1][1])
  ) {
    ring.push([ring[0][0], ring[0][1]]);
  }
  return {
    id: z.id,
    label: z.name,
    kind: z.kind === 'volcanic_ash' ? 'volcanic' : z.kind,
    polygon: ring,
  };
}

function buildHatchLines(poly: [number, number][], stepDeg = 1.8): [number, number][][] {
  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [lon, lat] = poly[i];
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  const lines: [number, number][][] = [];
  const spanLat = maxLat - minLat;
  for (let lon = minLon; lon <= maxLon + spanLat; lon += stepDeg) {
    const x1 = Math.max(minLon, Math.min(maxLon, lon));
    const y1 = minLat + Math.max(0, lon - maxLon);
    const x2 = Math.max(minLon, Math.min(maxLon, lon - spanLat));
    const y2 = Math.min(maxLat, minLat + Math.max(0, lon - x2));
    if (Math.abs(x1 - x2) > 0.1 || Math.abs(y1 - y2) > 0.1) {
      lines.push([
        [x1, Math.min(maxLat, Math.max(minLat, y1))],
        [x2, Math.min(maxLat, Math.max(minLat, y2))],
      ]);
    }
  }
  return lines;
}

export function buildAirspaceLayers(opts: AirspaceLayerOptions): Layer[] {
  const { showAirspace, theme, zones, liveZones, routes, airports } = opts;
  if (!showAirspace) return [];

  const activeRestrictionZones: readonly AirspaceRestrictionZone[] =
    liveZones && liveZones.length > 0
      ? liveZones.filter((z) => z.active)
      : DEFAULT_RESTRICTION_ZONES.filter((z) => z.active);

  // If live active zones exist, render them; otherwise render supplied/default zones
  const renderZones: AirspaceZone[] =
    liveZones && liveZones.length > 0
      ? activeRestrictionZones.map(convertRestrictionZone)
      : zones
        ? [...zones]
        : [...DEFAULT_AIRSPACE_ZONES];

  if (renderZones.length === 0) return [];

  const isDark = theme === 'dark';
  const hatchData: Array<{ path: [number, number][]; kind: AirspaceZone['kind'] }> = [];
  const detourData: Array<{ path: [number, number][] }> = [];

  for (let i = 0; i < renderZones.length; i++) {
    const z = renderZones[i];
    const hatches = buildHatchLines(z.polygon, 2.2);
    for (let h = 0; h < hatches.length; h++) {
      hatchData.push({ path: hatches[h], kind: z.kind });
    }
    if (z.detourPath && z.detourPath.length >= 2) {
      detourData.push({ path: z.detourPath });
    }
  }

  // Compute live detoured waypoint arcs for any player routes intersecting active restriction zones
  if (activeRestrictionZones.length > 0 && routes && routes.length > 0 && airports) {
    for (let i = 0; i < routes.length; i++) {
      const rt = routes[i];
      const a = airports[rt.from];
      const b = airports[rt.to];
      if (!a || !b) continue;
      const detour = computeDetouredGreatCircle(a, b, activeRestrictionZones);
      if (detour.detoured && detour.waypoints.length >= 2) {
        detourData.push({
          path: detour.waypoints.map((p) => [p.lon, p.lat] as [number, number]),
        });
      }
    }
  }

  const layers: Layer[] = [
    new PolygonLayer<AirspaceZone>({
      id: 'skyline-airspace-zones',
      data: renderZones,
      getPolygon: (d) => d.polygon,
      getFillColor: (d) => {
        if (d.kind === 'volcanic') return isDark ? [168, 85, 247, 42] : [126, 34, 206, 32];
        return isDark ? [239, 68, 68, 44] : [185, 28, 28, 30];
      },
      stroked: true,
      getLineColor: (d) => {
        if (d.kind === 'volcanic') return isDark ? [192, 132, 252, 190] : [126, 34, 206, 170];
        return isDark ? [248, 113, 113, 200] : [185, 28, 28, 185];
      },
      lineWidthMinPixels: 1.5,
      filled: true,
      pickable: false,
    }),
  ];

  if (hatchData.length > 0) {
    layers.push(
      new PathLayer<{ path: [number, number][]; kind: AirspaceZone['kind'] }>({
        id: 'skyline-airspace-hatches',
        data: hatchData,
        getPath: (d) => d.path,
        getColor: (d) => {
          if (d.kind === 'volcanic') return isDark ? [192, 132, 252, 95] : [126, 34, 206, 80];
          return isDark ? [248, 113, 113, 100] : [185, 28, 28, 85];
        },
        getWidth: 1,
        widthUnits: 'pixels',
        pickable: false,
      }),
    );
  }

  if (detourData.length > 0) {
    layers.push(
      new PathLayer<{ path: [number, number][] }>({
        id: 'skyline-airspace-detours',
        data: detourData,
        getPath: (d) => d.path,
        getColor: isDark ? [251, 191, 36, 225] : [180, 105, 14, 230],
        getWidth: 2.4,
        widthUnits: 'pixels',
        widthMinPixels: 1.8,
        pickable: false,
      }),
    );
  }

  return layers;
}
