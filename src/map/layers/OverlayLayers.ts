/**
 * Auxiliary GPU overlay layers:
 * - Aircraft range rings (via src/sim/geo.ts rangeCirclePolygons)
 * - Regional weather front polygons
 * - Solar terminator night-side overlay (auto-disabled in Mobile Low-Power LOD)
 */

import type { Layer } from '@deck.gl/core';
import { PathLayer, PolygonLayer } from '@deck.gl/layers';
import { rangeCirclePolygons, solarTerminatorPolygon } from '../../sim/geo';
import type { AirportRef, ClockState } from '../../sim/types';
import type { MapPalette } from '../mapStyles';
import type { LodProfile } from '../mobileLod';

export interface OverlayLayerOptions {
  showRange: boolean;
  rangePreview: { originCode: string; rangeKm: number } | null;
  showWeather: boolean;
  regionWeather: Record<string, string>;
  airports: Record<string, AirportRef>;
  clock: ClockState;
  palette: MapPalette;
  lod: LodProfile;
}

interface TerminatorDatum {
  polygon: [number, number][];
}

interface WeatherPolygonDatum {
  region: string;
  code: string;
  polygon: [number, number][];
}

interface RangePathDatum {
  path: [number, number][];
}

type RgbaTuple = [number, number, number, number];

const WEATHER_CENTERS: Record<string, [number, number]> = {
  EU: [50, 12],
  AS: [32, 95],
  NA: [42, -95],
  SA: [-18, -58],
  AF: [5, 22],
  OC: [-28, 138],
};

function buildCirclePolygon(
  lon: number,
  lat: number,
  radiusDegLon: number,
  radiusDegLat: number,
  segs = 28,
): [number, number][] {
  const ring: [number, number][] = [];
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    ring.push([
      lon + Math.cos(a) * radiusDegLon,
      Math.max(-85, Math.min(85, lat + Math.sin(a) * radiusDegLat)),
    ]);
  }
  return ring;
}

function parseTerminatorColor(rgba: string): RgbaTuple {
  const m = rgba.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!m) return [20, 36, 56, 36];
  return [
    Number(m[1]),
    Number(m[2]),
    Number(m[3]),
    Math.round((m[4] !== undefined ? Number(m[4]) : 0.14) * 255),
  ];
}

export function buildOverlayLayers(opts: OverlayLayerOptions): Layer[] {
  const { showRange, rangePreview, showWeather, regionWeather, airports, clock, palette, lod } = opts;
  const layers: Layer[] = [];

  // 1. Solar terminator polygon (respects Mobile Auto-LOD guardrail)
  if (lod.showTerminator) {
    const doy = ((clock.month - 1) * 30.4 + clock.dayOfMonth) % 365;
    const termPts = solarTerminatorPolygon(doy, clock.minuteOfDay);
    if (termPts.length >= 3) {
      const ring: [number, number][] = termPts.map((p) => [p.lon, p.lat]);
      layers.push(
        new PolygonLayer<TerminatorDatum>({
          id: 'skyline-solar-terminator',
          data: [{ polygon: ring }],
          getPolygon: (d) => d.polygon,
          getFillColor: parseTerminatorColor(palette.terminator),
          stroked: false,
          filled: true,
          pickable: false,
        }),
      );
    }
  }

  // 2. Regional weather front polygons
  if (showWeather && regionWeather) {
    const weatherPolys: WeatherPolygonDatum[] = [];
    for (const [reg, [lat, lon]] of Object.entries(WEATHER_CENTERS)) {
      const code = regionWeather[reg];
      if (!code || code === 'clear' || code === 'wind') continue;
      weatherPolys.push({
        region: reg,
        code,
        polygon: buildCirclePolygon(lon, lat, 18, 12, lod.tier === 'low' ? 16 : 28),
      });
    }
    if (weatherPolys.length > 0) {
      layers.push(
        new PolygonLayer<WeatherPolygonDatum>({
          id: 'skyline-weather-fronts',
          data: weatherPolys,
          getPolygon: (d) => d.polygon,
          getFillColor: (d): RgbaTuple => {
            if (d.code === 'storm') return palette.stormFill;
            if (d.code === 'snow') return palette.snowFill;
            if (d.code === 'fog') return palette.fogFill;
            return palette.rainFill;
          },
          stroked: true,
          getLineColor: (d): RgbaTuple => {
            if (d.code === 'storm') {
              return [palette.stormFill[0], palette.stormFill[1], palette.stormFill[2], 120];
            }
            return [palette.rainFill[0], palette.rainFill[1], palette.rainFill[2], 95];
          },
          lineWidthMinPixels: 1,
          filled: true,
          pickable: false,
        }),
      );
    }
  }

  // 3. Aircraft range ring from selected origin
  if (showRange && rangePreview && rangePreview.rangeKm > 0) {
    const origin = airports[rangePreview.originCode];
    if (origin) {
      const segs = rangeCirclePolygons(origin.lat, origin.lon, rangePreview.rangeKm, 96);
      const pathData: RangePathDatum[] = segs
        .filter((seg) => seg.length >= 2)
        .map((seg) => ({ path: seg.map((p) => [p.lon, p.lat] as [number, number]) }));
      if (pathData.length > 0) {
        layers.push(
          new PathLayer<RangePathDatum>({
            id: 'skyline-range-ring',
            data: pathData,
            getPath: (d) => d.path,
            getColor: palette.rangeStroke,
            getWidth: 2,
            widthUnits: 'pixels',
            widthMinPixels: 1.5,
            pickable: false,
          }),
        );
      }
    }
  }

  return layers;
}
