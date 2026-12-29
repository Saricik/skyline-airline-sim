/**
 * GPU PathLayer + ScatterplotLayer rendering the 52 HSR_CORRIDORS high-speed rail lines
 * and optional airport catchment demand halos.
 */

import type { Layer } from '@deck.gl/core';
import { PathLayer, ScatterplotLayer } from '@deck.gl/layers';
import { HSR_CORRIDORS } from '../../data/worldData';
import type { AirportRef } from '../../sim/types';
import { slerpLatLon } from '../../sim/geo';

export interface CatchmentLayerOptions {
  showHsr: boolean;
  showDemandHalos: boolean;
  airports: readonly AirportRef[];
  airportMap: Record<string, AirportRef>;
  theme: 'light' | 'dark';
}

interface HsrPathDatum {
  id: string;
  name: string;
  path: [number, number][];
  freq: number;
  railMinutes: number;
}

interface CatchmentHaloDatum {
  code: string;
  pos: [number, number];
  radius: number;
  intensity: number;
}

let cachedHsrPathsKey: string | null = null;
let cachedHsrPaths: HsrPathDatum[] = [];

function getHsrPaths(airportMap: Record<string, AirportRef>): HsrPathDatum[] {
  const key = `hsr:${HSR_CORRIDORS.length}`;
  if (cachedHsrPathsKey === key && cachedHsrPaths.length > 0) return cachedHsrPaths;

  const out: HsrPathDatum[] = [];
  for (let i = 0; i < HSR_CORRIDORS.length; i++) {
    const cor = HSR_CORRIDORS[i];
    const a = airportMap[cor.from];
    const b = airportMap[cor.to];
    if (!a || !b) continue;
    const path: [number, number][] = [];
    const steps = 12;
    for (let s = 0; s <= steps; s++) {
      const p = slerpLatLon(a.lat, a.lon, b.lat, b.lon, s / steps);
      path.push([p.lon, p.lat]);
    }
    out.push({
      id: `${cor.from}-${cor.to}`,
      name: cor.name ?? `${cor.from}-${cor.to}`,
      path,
      freq: cor.railFreqPerDay,
      railMinutes: cor.railMinutes,
    });
  }
  cachedHsrPathsKey = key;
  cachedHsrPaths = out;
  return out;
}

export function buildCatchmentLayers(opts: CatchmentLayerOptions): Layer[] {
  const { showHsr, showDemandHalos, airports, airportMap, theme } = opts;
  const layers: Layer[] = [];
  const isDark = theme === 'dark';

  if (showDemandHalos) {
    const halos: CatchmentHaloDatum[] = [];
    for (let i = 0; i < airports.length; i++) {
      const ap = airports[i];
      const tier = ap.trafficTier || 1;
      if (tier < 2 && (ap.annualPaxM || 0) < 1.5) continue;
      const intensity = Math.min(1, Math.max(0.2, (ap.annualPaxM || tier * 3) / 60));
      halos.push({
        code: ap.code,
        pos: [ap.lon, ap.lat],
        radius: 10 + intensity * 24,
        intensity,
      });
    }
    if (halos.length > 0) {
      layers.push(
        new ScatterplotLayer<CatchmentHaloDatum>({
          id: 'skyline-catchment-halos',
          data: halos,
          getPosition: (d) => d.pos,
          getRadius: (d) => d.radius,
          radiusUnits: 'pixels',
          radiusMinPixels: 8,
          radiusMaxPixels: 38,
          stroked: false,
          filled: true,
          getFillColor: (d) => [
            isDark ? 91 : 29,
            isDark ? 155 : 79,
            isDark ? 213 : 145,
            Math.round(18 + d.intensity * 42),
          ],
          pickable: false,
        }),
      );
    }
  }

  if (showHsr) {
    const hsrPaths = getHsrPaths(airportMap);
    if (hsrPaths.length > 0) {
      layers.push(
        new PathLayer<HsrPathDatum>({
          id: 'skyline-hsr-corridors',
          data: hsrPaths,
          getPath: (d) => d.path,
          getColor: isDark ? [245, 158, 11, 200] : [180, 83, 9, 210],
          getWidth: (d) => Math.max(1.8, Math.min(4.0, 1.5 + d.freq / 20)),
          widthUnits: 'pixels',
          widthMinPixels: 1.8,
          widthMaxPixels: 4.5,
          pickable: false,
        }),
      );
    }
  }

  return layers;
}
