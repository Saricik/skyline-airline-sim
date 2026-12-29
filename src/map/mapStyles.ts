/**
 * Zero-API-key MapLibre GL style definitions (Light Atlas, Dark Slate, Terrain/Satellite)
 * plus lazy-loaded Natural Earth 1:50m GeoJSON offline fallback.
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

export const MAP_PALETTES: Record<'light' | 'dark', MapPalette> = {
  light: {
    oceanTop: '#cde0ee',
    oceanBot: '#bad1e3',
    land: '#f2f2ee',
    landShades: ['#f2f2ee', '#ebede8', '#e6eae3', '#f5f4f0', '#e9ede7'],
    border: '#a9b8c7',
    graticule: 'rgba(55, 82, 108, 0.14)',
    terminator: 'rgba(20, 36, 56, 0.14)',
    rangeStroke: [29, 79, 145, 175],
    rangeFill: [29, 79, 145, 18],
    previewStroke: [29, 79, 145, 240],
    routeIdle: [100, 116, 139, 150],
    routeGood: [28, 124, 84, 225],
    routeMid: [29, 79, 145, 220],
    routeWeak: [180, 105, 14, 220],
    routeLoss: [184, 50, 50, 230],
    routeSelected: [15, 23, 42, 255],
    rivalLine: [71, 85, 105, 42],
    apHigh: [194, 59, 43, 240],
    apMid: [217, 119, 6, 235],
    apLow: [43, 122, 155, 215],
    apServed: [28, 124, 84, 245],
    apSelected: [29, 79, 145, 255],
    apStroke: [20, 32, 48, 85],
    hubRing: [29, 79, 145, 195],
    labelText: [30, 41, 59, 240],
    labelHome: [15, 23, 42, 255],
    labelSel: [29, 79, 145, 255],
    labelHalo: [255, 255, 255, 235],
    planeFill: [15, 23, 42, 255],
    cargoPlaneFill: [180, 105, 14, 255],
    stormFill: [184, 50, 50, 42],
    snowFill: [100, 116, 139, 40],
    rainFill: [29, 79, 145, 32],
    fogFill: [148, 163, 184, 38],
  },
  dark: {
    oceanTop: '#131c26',
    oceanBot: '#0f161e',
    land: '#222c38',
    landShades: ['#222c38', '#25303e', '#202935', '#283442', '#232e3b'],
    border: '#3a495b',
    graticule: 'rgba(130, 155, 182, 0.10)',
    terminator: 'rgba(5, 9, 15, 0.30)',
    rangeStroke: [91, 155, 213, 175],
    rangeFill: [91, 155, 213, 20],
    previewStroke: [91, 155, 213, 245],
    routeIdle: [130, 146, 166, 145],
    routeGood: [61, 153, 112, 230],
    routeMid: [91, 155, 213, 225],
    routeWeak: [201, 138, 50, 225],
    routeLoss: [201, 84, 84, 235],
    routeSelected: [248, 250, 252, 255],
    rivalLine: [148, 163, 184, 36],
    apHigh: [224, 90, 71, 245],
    apMid: [229, 154, 36, 240],
    apLow: [74, 163, 199, 220],
    apServed: [61, 153, 112, 245],
    apSelected: [91, 155, 213, 255],
    apStroke: [10, 14, 20, 185],
    hubRing: [91, 155, 213, 200],
    labelText: [208, 218, 229, 240],
    labelHome: [248, 250, 252, 255],
    labelSel: [139, 188, 230, 255],
    labelHalo: [18, 24, 33, 230],
    planeFill: [241, 245, 249, 255],
    cargoPlaneFill: [217, 155, 56, 255],
    stormFill: [201, 84, 84, 52],
    snowFill: [180, 196, 214, 42],
    rainFill: [91, 155, 213, 36],
    fogFill: [148, 163, 184, 34],
  },
};

export function getMapPalette(theme: 'light' | 'dark'): MapPalette {
  return MAP_PALETTES[theme] ?? MAP_PALETTES.light;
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
 * so offline & fallback rendering works with zero external network tiles.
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
        // Each element of ct.r is a closed outer ring [lon, lat][]
        coordinates: ct.r.map((ring) => [ring.map(([lon, lat]) => [lon, lat])]),
      },
    }));
    return { type: 'FeatureCollection' as const, features };
  });
  return cachedCountriesPromise;
}

/** Build a lightweight 15°/30° graticule GeoJSON for offline atlas & 3D globe depth. */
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

function getRasterTileTemplate(style: MapBasemapStyle, theme: 'light' | 'dark'): string {
  // Zero-API-key Esri World Basemaps (ArcGIS REST uses {z}/{y}/{x} order)
  if (style === 'terrain') {
    return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}';
  }
  if (style === 'dark' || theme === 'dark') {
    return 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}';
  }
  return 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}';
}

/**
 * Create a self-contained MapLibre GL v5 StyleSpecification.
 * Uses zero-API-key raster basemaps online and degrades seamlessly onto the
 * ocean background + lazy Natural Earth GeoJSON layer offline.
 */
export function buildMapLibreStyle(
  style: MapBasemapStyle,
  theme: 'light' | 'dark',
  offlineOnly = false,
  offlineGeoJson?: OfflineCountriesFeatureCollection | null,
): StyleSpecification {
  const palette = getMapPalette(style === 'dark' ? 'dark' : style === 'light' ? 'light' : theme);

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
          'line-width': 0.65,
        },
      },
    );
  }

  if (!offlineOnly) {
    sources['basemap-tiles'] = {
      type: 'raster',
      tiles: [getRasterTileTemplate(style, theme)],
      tileSize: 256,
      maxzoom: 16,
      attribution: '© Esri, Natural Earth, OurAirports',
    };
    layers.push({
      id: 'basemap-raster',
      type: 'raster',
      source: 'basemap-tiles',
      paint: {
        'raster-opacity': 1,
        'raster-fade-duration': 180,
      },
    });
  }

  return {
    version: 8,
    name: `SkyLine-${style}-${theme}`,
    sources,
    layers,
  };
}
