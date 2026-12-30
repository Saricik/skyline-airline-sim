/**
 * Zero-API-key MapLibre GL v5 style definitions (Terrain/Geographic default, Light Atlas, Dark Slate)
 * plus lazy-loaded Natural Earth 1:50m GeoJSON offline fallback & border overlay.
 */

import type { StyleSpecification } from 'maplibre-gl';
import type { WorldCountryGeo } from '../data/types';

export type MapBasemapStyle = 'light' | 'dark' | 'terrain';
export type MapProjection = '2d' | '3d';

export interface MapPalette {
  oceanTop: string;
  oceanBot: string;
  land: string;
  landShades: readonly string[];
  border: string;
  graticule: string;
  terminator: string;
  rangeStroke: [number, number, number, number];
  rangeFill: [number, number, number, number];
  previewStroke: [number, number, number, number];
  routeIdle: [number, number, number, number];
  routeGood: [number, number, number, number];
  routeMid: [number, number, number, number];
  routeWeak: [number, number, number, number];
  routeLoss: [number, number, number, number];
  routeSelected: [number, number, number, number];
  rivalLine: [number, number, number, number];
  apHigh: [number, number, number, number];
  apMid: [number, number, number, number];
  apLow: [number, number, number, number];
  apServed: [number, number, number, number];
  apSelected: [number, number, number, number];
  apStroke: [number, number, number, number];
  hubRing: [number, number, number, number];
  labelText: [number, number, number, number];
  labelHome: [number, number, number, number];
  labelSel: [number, number, number, number];
  labelHalo: [number, number, number, number];
  planeFill: [number, number, number, number];
  cargoPlaneFill: [number, number, number, number];
  stormFill: [number, number, number, number];
  snowFill: [number, number, number, number];
  rainFill: [number, number, number, number];
  fogFill: [number, number, number, number];
}

export const MAP_PALETTES: Record<MapBasemapStyle, MapPalette> = {
  terrain: {
    oceanTop: '#7cb4db',
    oceanBot: '#659ec7',
    land: '#cfe0c2',
    landShades: ['#cfe0c2', '#c3d9b5', '#d7e5cb', '#b9d1aa', '#c9ddb9'],
    border: '#5f765d',
    graticule: 'rgba(28, 56, 78, 0.14)',
    terminator: 'rgba(15, 29, 46, 0.22)',
    rangeStroke: [29, 79, 145, 215],
    rangeFill: [29, 79, 145, 22],
    previewStroke: [29, 79, 145, 250],
    routeIdle: [71, 85, 105, 195],
    routeGood: [16, 133, 74, 240],
    routeMid: [29, 79, 145, 235],
    routeWeak: [202, 105, 10, 235],
    routeLoss: [190, 38, 38, 245],
    routeSelected: [15, 23, 42, 255],
    rivalLine: [30, 41, 59, 68],
    apHigh: [196, 48, 36, 250],
    apMid: [234, 114, 12, 250],
    apLow: [12, 108, 160, 235],
    apServed: [21, 128, 61, 255],
    apSelected: [29, 78, 216, 255],
    apStroke: [255, 255, 255, 255],
    hubRing: [30, 64, 175, 245],
    labelText: [17, 24, 39, 255],
    labelHome: [15, 23, 42, 255],
    labelSel: [29, 78, 216, 255],
    labelHalo: [255, 255, 255, 245],
    planeFill: [15, 23, 42, 255],
    cargoPlaneFill: [180, 83, 9, 255],
    stormFill: [185, 28, 28, 52],
    snowFill: [100, 116, 139, 46],
    rainFill: [29, 79, 145, 38],
    fogFill: [148, 163, 184, 44],
  },
  light: {
    oceanTop: '#cde0ee',
    oceanBot: '#bad1e3',
    land: '#f2f2ee',
    landShades: ['#f2f2ee', '#ebede8', '#e6eae3', '#f5f4f0', '#e9ede7'],
    border: '#a9b8c7',
    graticule: 'rgba(55, 82, 108, 0.14)',
    terminator: 'rgba(20, 36, 56, 0.14)',
    rangeStroke: [29, 79, 145, 195],
    rangeFill: [29, 79, 145, 18],
    previewStroke: [29, 79, 145, 245],
    routeIdle: [100, 116, 139, 165],
    routeGood: [28, 124, 84, 235],
    routeMid: [29, 79, 145, 228],
    routeWeak: [180, 105, 14, 228],
    routeLoss: [184, 50, 50, 238],
    routeSelected: [15, 23, 42, 255],
    rivalLine: [71, 85, 105, 52],
    apHigh: [194, 59, 43, 248],
    apMid: [217, 119, 6, 245],
    apLow: [43, 122, 155, 228],
    apServed: [28, 124, 84, 252],
    apSelected: [29, 79, 145, 255],
    apStroke: [255, 255, 255, 245],
    hubRing: [29, 79, 145, 225],
    labelText: [30, 41, 59, 245],
    labelHome: [15, 23, 42, 255],
    labelSel: [29, 79, 145, 255],
    labelHalo: [255, 255, 255, 240],
    planeFill: [15, 23, 42, 255],
    cargoPlaneFill: [180, 105, 14, 255],
    stormFill: [184, 50, 50, 44],
    snowFill: [100, 116, 139, 42],
    rainFill: [29, 79, 145, 34],
    fogFill: [148, 163, 184, 40],
  },
  dark: {
    oceanTop: '#101a26',
    oceanBot: '#0b121b',
    land: '#222c38',
    landShades: ['#222c38', '#25303e', '#202935', '#283442', '#232e3b'],
    border: '#3a495b',
    graticule: 'rgba(130, 155, 182, 0.12)',
    terminator: 'rgba(5, 9, 15, 0.34)',
    rangeStroke: [91, 155, 213, 195],
    rangeFill: [91, 155, 213, 20],
    previewStroke: [125, 185, 240, 250],
    routeIdle: [130, 146, 166, 160],
    routeGood: [61, 179, 126, 238],
    routeMid: [96, 165, 250, 232],
    routeWeak: [234, 162, 54, 232],
    routeLoss: [224, 92, 92, 242],
    routeSelected: [248, 250, 252, 255],
    rivalLine: [148, 163, 184, 46],
    apHigh: [239, 98, 78, 250],
    apMid: [245, 158, 11, 248],
    apLow: [56, 189, 248, 232],
    apServed: [52, 211, 153, 252],
    apSelected: [96, 165, 250, 255],
    apStroke: [11, 18, 32, 245],
    hubRing: [96, 165, 250, 225],
    labelText: [226, 232, 240, 245],
    labelHome: [248, 250, 252, 255],
    labelSel: [147, 197, 253, 255],
    labelHalo: [15, 23, 42, 240],
    planeFill: [241, 245, 249, 255],
    cargoPlaneFill: [245, 179, 66, 255],
    stormFill: [201, 84, 84, 54],
    snowFill: [180, 196, 214, 44],
    rainFill: [91, 155, 213, 38],
    fogFill: [148, 163, 184, 36],
  },
};

export function getMapPalette(theme: MapBasemapStyle): MapPalette {
  return MAP_PALETTES[theme] ?? MAP_PALETTES.terrain;
}

export function resolvePaletteKey(style: MapBasemapStyle, theme: 'light' | 'dark'): MapBasemapStyle {
  if (style === 'dark') return 'dark';
  if (style === 'terrain') return 'terrain';
  return theme === 'dark' ? 'dark' : 'light';
}

export function rgbaToCss(c: readonly [number, number, number, number]): string {
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${(c[3] / 255).toFixed(3)})`;
}

export function rgbToHex(c: readonly [number, number, number, number]): string {
  const h = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${h(c[0])}${h(c[1])}${h(c[2])}`;
}

export interface OfflineCountriesFeatureCollection {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    properties: { code: string; name: string; shadeIdx: number };
    geometry: {
      type: 'MultiPolygon';
      coordinates: number[][][][];
    };
  }>;
}

function hashShade(code: string): number {
  let h = 0;
  for (let i = 0; i < code.length; i++) {
    h = ((h << 5) - h + code.charCodeAt(i)) | 0;
  }
  return Math.abs(h) % 5;
}

let cachedCountriesPromise: Promise<OfflineCountriesFeatureCollection> | null = null;

/**
 * Lazy-load Natural Earth 1:50m countries from src/data/worldGeo.raw.ts
 * so offline & fallback rendering works with zero external network tiles,
 * and crisp country borders overlay the clean World Physical terrain map.
 */
export function loadOfflineCountriesGeoJson(): Promise<OfflineCountriesFeatureCollection> {
  if (cachedCountriesPromise) return cachedCountriesPromise;
  cachedCountriesPromise = import('../data/worldGeo.raw').then((mod) => {
    const raw: readonly WorldCountryGeo[] = mod.WORLD_COUNTRIES ?? [];
    const features = raw.map((ct) => ({
      type: 'Feature' as const,
      properties: {
        code: ct.c,
        name: ct.n,
        shadeIdx: hashShade(ct.c || ct.n || 'X'),
      },
      geometry: {
        type: 'MultiPolygon' as const,
        coordinates: ct.r.map((ring) => [ring.map(([lon, lat]) => [lon, lat])]),
      },
    }));
    return { type: 'FeatureCollection' as const, features };
  });
  return cachedCountriesPromise;
}

/** Build a lightweight 30° graticule GeoJSON for offline atlas & 3D globe depth. */
export function buildGraticuleGeoJson(stepDeg = 30) {
  const features: Array<{
    type: 'Feature';
    properties: Record<string, never>;
    geometry: { type: 'LineString'; coordinates: [number, number][] };
  }> = [];

  for (let lon = -180; lon <= 180; lon += stepDeg) {
    const coords: [number, number][] = [];
    for (let lat = -80; lat <= 80; lat += 5) coords.push([lon, lat]);
    features.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords } });
  }
  for (let lat = -60; lat <= 60; lat += stepDeg) {
    const coords: [number, number][] = [];
    for (let lon = -180; lon <= 180; lon += 5) coords.push([lon, lat]);
    features.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords } });
  }
  return { type: 'FeatureCollection' as const, features };
}

interface RasterBasemapSpec {
  url: string;
  maxzoom: number;
  paint: Record<string, number>;
}

function getRasterBasemapSpec(style: MapBasemapStyle, theme: 'light' | 'dark'): RasterBasemapSpec {
  // Zero-API-key Esri World Basemaps (ArcGIS REST uses {z}/{y}/{x} order)
  if (style === 'terrain') {
    // World_Physical_Map: lush green geographic relief, clear blue ocean, ZERO dense black text clutter.
    // maxLOD is 8 — MapLibre seamlessly overzooms z8 tiles to z12 while Natural Earth borders remain razor-sharp.
    return {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}',
      maxzoom: 8,
      paint: {
        'raster-opacity': 1,
        'raster-fade-duration': 180,
        'raster-saturation': 0.28,
        'raster-contrast': 0.08,
        'raster-brightness-min': 0.0,
        'raster-brightness-max': 0.98,
      },
    };
  }
  if (style === 'dark' || (style !== 'light' && theme === 'dark')) {
    return {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      maxzoom: 16,
      paint: {
        'raster-opacity': 1,
        'raster-fade-duration': 180,
      },
    };
  }
  return {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    maxzoom: 16,
    paint: {
      'raster-opacity': 1,
      'raster-fade-duration': 180,
    },
  };
}

/**
 * Create a self-contained MapLibre GL v5 StyleSpecification.
 * Uses zero-API-key raster basemaps online and degrades seamlessly onto the
 * ocean background + lush Natural Earth GeoJSON layer offline.
 */
export function buildMapLibreStyle(
  style: MapBasemapStyle,
  theme: 'light' | 'dark',
  offlineOnly = false,
  offlineGeoJson?: OfflineCountriesFeatureCollection | null,
): StyleSpecification {
  const paletteKey = resolvePaletteKey(style, theme);
  const palette = getMapPalette(paletteKey);

  const sources: StyleSpecification['sources'] = {
    graticule: {
      type: 'geojson',
      data: buildGraticuleGeoJson(30) as unknown as import('maplibre-gl').GeoJSONSourceSpecification['data'],
    },
  };

  const layers: StyleSpecification['layers'] = [
    {
      id: 'background',
      type: 'background',
      paint: { 'background-color': palette.oceanTop },
    },
    {
      id: 'graticule-lines',
      type: 'line',
      source: 'graticule',
      paint: {
        'line-color': palette.graticule,
        'line-width': 0.7,
      },
    },
  ];

  if (offlineGeoJson) {
    sources['offline-countries'] = {
      type: 'geojson',
      data: offlineGeoJson as unknown as import('maplibre-gl').GeoJSONSourceSpecification['data'],
    };
    layers.push(
      {
        id: 'offline-land-fill',
        type: 'fill',
        source: 'offline-countries',
        paint: {
          'fill-color': [
            'match',
            ['get', 'shadeIdx'],
            0, palette.landShades[0],
            1, palette.landShades[1],
            2, palette.landShades[2],
            3, palette.landShades[3],
            palette.landShades[4],
          ],
        },
      },
      {
        id: 'offline-land-border',
        type: 'line',
        source: 'offline-countries',
        paint: {
          'line-color': palette.border,
          'line-width': 0.7,
        },
      },
    );
  }

  if (!offlineOnly) {
    const spec = getRasterBasemapSpec(style, theme);
    sources['basemap-tiles'] = {
      type: 'raster',
      tiles: [spec.url],
      tileSize: 256,
      maxzoom: spec.maxzoom,
      attribution: '© Esri, Natural Earth, OurAirports',
    };
    layers.push({
      id: 'basemap-raster',
      type: 'raster',
      source: 'basemap-tiles',
      paint: spec.paint as NonNullable<Extract<StyleSpecification['layers'][number], { type: 'raster' }>['paint']>,
    });

    // Crisp subtle country boundaries over the label-free physical terrain map
    if (style === 'terrain' && offlineGeoJson) {
      layers.push({
        id: 'terrain-country-borders',
        type: 'line',
        source: 'offline-countries',
        paint: {
          'line-color': 'rgba(42, 68, 48, 0.42)',
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            1, 0.55,
            4, 0.85,
            8, 1.25,
          ],
        },
      });
    }
  }

  const styleSpec: StyleSpecification = {
    version: 8,
    name: `SkyLine-${style}-${theme}`,
    sources,
    layers,
  };

  if (!offlineOnly) {
    // Verified 200 OK glyph host for MapLibre symbol layers (`Noto Sans Bold`, `Open Sans Semibold`)
    styleSpec.glyphs = 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf';
  }

  return styleSpec;
}
