/**
 * Native MapLibre GL JS v5 Sources, Layers, Sprite Icons & Imperative Telemetry Updaters.
 *
 * Replaces deck.gl MapboxOverlay({ interleaved: true }) so ALL layers (airports,
 * great-circle routes, rival routes, HSR corridors, airspace zones, range rings,
 * weather fronts, solar terminator, live player aircraft, live rival traffic)
 * drape 100% natively onto BOTH 2D Mercator AND 3D Globe with:
 * - ZERO z-fighting / half-submerged airport dots
 * - ZERO disappearing dots when zoomed out
 * - ZERO sky-shooting route lines
 * - ZERO React/Zustand re-renders on 60Hz flight buffer updates
 * - 100% accurate native click picking via queryRenderedFeatures
 */

import type * as GeoJSON from 'geojson';
import type { GeoJSONSource, Map as MapLibreMap, StyleSpecification } from 'maplibre-gl';
import { HSR_CORRIDORS, getAirportSlotLevel } from '../data/worldData';
import {
  DEFAULT_RESTRICTION_ZONES,
  computeDetouredGreatCircle,
  type AirspaceRestrictionZone,
} from '../sim/airspace';
import { RIVAL_FLIGHT_BUFFER_STRIDE } from '../sim/ecosystem';
import {
  greatCirclePoints,
  rangeCirclePolygons,
  slerpLatLon,
  solarTerminatorPolygon,
} from '../sim/geo';
import { FLIGHT_BUFFER_STRIDE } from '../sim/telemetry';
import type { AirportRef, ClockState, Rival, Route } from '../sim/types';
import { rgbaToCss, type MapBasemapStyle, type MapPalette, type MapProjection } from './mapStyles';
import type { LodProfile } from './mobileLod';

export type AirportFilterId = 'all' | 'hubs' | 'stol' | 'unserved' | 'stations' | 'slot1' | 'slot3';

export interface AirspaceZone {
  id: string;
  label: string;
  kind: 'geopolitical' | 'volcanic' | 'military';
  polygon: [number, number][];
  detourPath?: [number, number][];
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

export const SRC = {
  terminator: 'skyline-src-terminator',
  weather: 'skyline-src-weather',
  range: 'skyline-src-range',
  airspaceZones: 'skyline-src-airspace-zones',
  airspaceHatches: 'skyline-src-airspace-hatches',
  airspaceDetours: 'skyline-src-airspace-detours',
  demandHalos: 'skyline-src-demand-halos',
  hsr: 'skyline-src-hsr',
  rivalRoutes: 'skyline-src-rival-routes',
  playerRoutes: 'skyline-src-player-routes',
  previewRoute: 'skyline-src-preview-route',
  airports: 'skyline-src-airports',
  rivalFlights: 'skyline-src-rival-flights',
  liveFlights: 'skyline-src-live-flights',
} as const;

export const LYR = {
  terminator: 'skyline-lyr-terminator',
  weatherFill: 'skyline-lyr-weather-fill',
  weatherLine: 'skyline-lyr-weather-line',
  rangeLine: 'skyline-lyr-range-line',
  airspaceFill: 'skyline-lyr-airspace-fill',
  airspaceLine: 'skyline-lyr-airspace-line',
  airspaceHatches: 'skyline-lyr-airspace-hatches',
  airspaceDetours: 'skyline-lyr-airspace-detours',
  demandHalos: 'skyline-lyr-demand-halos',
  hsr: 'skyline-lyr-hsr',
  rivalRoutes: 'skyline-lyr-rival-routes',
  playerRoutesHit: 'skyline-lyr-player-routes-hit',
  playerRoutes: 'skyline-lyr-player-routes',
  previewRoute: 'skyline-lyr-preview-route',
  airportsRings: 'skyline-lyr-airports-rings',
  airportsHit: 'airports-hit',
  airportsCircles: 'airports-circles',
  airportsLabels: 'airports-labels',
  rivalFlights: 'skyline-lyr-rival-flights',
  liveFlightsHit: 'skyline-lyr-live-flights-hit',
  liveFlights: 'skyline-lyr-live-flights',
} as const;

export const EMPTY_FC = {
  type: 'FeatureCollection' as const,
  features: [] as GeoJSON.Feature[],
};

function createPlaneCanvas(
  size: number,
  fillCss: string,
  strokeCss: string,
  strokeWidth: number,
): ImageData | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const s = size / 24;
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.scale(s * 0.92, s * 0.92);
  ctx.translate(-11.5, -12);

  // Crisp top-down airplane silhouette pointing straight North (0° bearing)
  ctx.beginPath();
  ctx.moveTo(21.2, 16);
  ctx.lineTo(21.2, 13.8);
  ctx.lineTo(13, 8.8);
  ctx.lineTo(13, 3.6);
  ctx.arc(11.5, 3.6, 1.5, 0, Math.PI, true);
  ctx.lineTo(10, 8.8);
  ctx.lineTo(1.8, 13.8);
  ctx.lineTo(1.8, 16);
  ctx.lineTo(10, 13.4);
  ctx.lineTo(10, 19);
  ctx.lineTo(7.8, 20.5);
  ctx.lineTo(7.8, 22);
  ctx.lineTo(11.5, 21);
  ctx.lineTo(15.2, 22);
  ctx.lineTo(15.2, 20.5);
  ctx.lineTo(13, 19);
  ctx.lineTo(13, 13.4);
  ctx.closePath();

  ctx.lineJoin = 'round';
  ctx.lineWidth = strokeWidth;
  ctx.strokeStyle = strokeCss;
  ctx.stroke();
  ctx.fillStyle = fillCss;
  ctx.fill();
  ctx.restore();

  return ctx.getImageData(0, 0, size, size);
}

/**
 * Register crisp retina airplane icons into the active MapLibre style.
 * Must be re-called on every `style.load` because `map.setStyle()` clears images.
 */
export function ensurePlaneSprites(map: MapLibreMap, paletteKey: MapBasemapStyle): void {
  const isDark = paletteKey === 'dark';
  const outlineLight = isDark ? 'rgba(10, 16, 26, 0.92)' : 'rgba(255, 255, 255, 0.94)';

  const defs: Array<{ id: string; size: number; fill: string; stroke: string; sw: number }> = [
    {
      id: 'plane-pax',
      size: 64,
      fill: isDark ? '#f8fafc' : '#0f172a',
      stroke: outlineLight,
      sw: 2.0,
    },
    {
      id: 'plane-cargo',
      size: 64,
      fill: isDark ? '#fbbf24' : '#b45309',
      stroke: outlineLight,
      sw: 2.0,
    },
    {
      id: 'plane-tracked',
      size: 64,
      fill: '#2563eb',
      stroke: '#ffffff',
      sw: 2.4,
    },
    {
      id: 'plane-rival-t1',
      size: 48,
      fill: isDark ? '#cbd5e1' : '#334155',
      stroke: isDark ? 'rgba(10,16,26,0.7)' : 'rgba(255,255,255,0.85)',
      sw: 1.5,
    },
    {
      id: 'plane-rival-t2',
      size: 48,
      fill: isDark ? '#7dd3fc' : '#0369a1',
      stroke: isDark ? 'rgba(10,16,26,0.6)' : 'rgba(255,255,255,0.78)',
      sw: 1.4,
    },
    {
      id: 'plane-rival-t3',
      size: 48,
      fill: isDark ? '#6ee7b7' : '#0f766e',
      stroke: isDark ? 'rgba(10,16,26,0.6)' : 'rgba(255,255,255,0.78)',
      sw: 1.4,
    },
    {
      id: 'plane-rival-cargo',
      size: 48,
      fill: isDark ? '#fcd34d' : '#c2410c',
      stroke: isDark ? 'rgba(10,16,26,0.65)' : 'rgba(255,255,255,0.8)',
      sw: 1.4,
    },
  ];

  for (let i = 0; i < defs.length; i++) {
    const d = defs[i];
    if (map.hasImage(d.id)) continue;
    const img = createPlaneCanvas(d.size, d.fill, d.stroke, d.sw);
    if (img) {
      map.addImage(d.id, img, { pixelRatio: 2 });
    }
  }
}

export function applyGlobeAtmosphere(
  map: MapLibreMap,
  projection: MapProjection,
  paletteKey: MapBasemapStyle,
): void {
  try {
    map.setProjection({ type: projection === '3d' ? 'globe' : 'mercator' });
  } catch {
    // Ignore on unsupported environments
  }

  try {
    const maybeSky = map as unknown as { setSky?: (spec: Record<string, unknown> | undefined) => void };
    if (typeof maybeSky.setSky === 'function') {
      if (projection === '3d') {
        const isDark = paletteKey === 'dark';
        maybeSky.setSky({
          'atmosphere-blend': isDark ? 0.55 : 0.72,
          'sky-color': isDark ? '#0b1220' : '#b7d7f0',
          'horizon-color': isDark ? '#1e3a5f' : '#e6f2fa',
          'sky-horizon-blend': 0.5,
        });
      } else {
        maybeSky.setSky(undefined);
      }
    }
  } catch {
    // Optional visual polish only
  }
}

/**
 * Idempotently ensure all SkyLine native GeoJSON sources & layers exist on `map`.
 * Safe to call repeatedly across style reloads.
 */
export function ensureOverlayLayers(
  map: MapLibreMap,
  palette: MapPalette,
  paletteKey: MapBasemapStyle,
  showLabels: boolean,
  lowZoomLabels: boolean,
  airportFilter: AirportFilterId,
): void {
  ensurePlaneSprites(map, paletteKey);

  const addSrc = (id: string) => {
    if (!map.getSource(id)) {
      map.addSource(id, { type: 'geojson', data: EMPTY_FC });
    }
  };
  Object.values(SRC).forEach(addSrc);

  const addLyr = (spec: Parameters<MapLibreMap['addLayer']>[0]) => {
    if (!map.getLayer(spec.id)) {
      map.addLayer(spec);
    }
  };

  // 1. Solar Terminator
  addLyr({
    id: LYR.terminator,
    type: 'fill',
    source: SRC.terminator,
    paint: {
      'fill-color': palette.terminator,
      'fill-antialias': true,
    },
  });

  // 2. Weather fronts
  addLyr({
    id: LYR.weatherFill,
    type: 'fill',
    source: SRC.weather,
    paint: {
      'fill-color': ['get', 'fillColor'],
      'fill-antialias': true,
    },
  });
  addLyr({
    id: LYR.weatherLine,
    type: 'line',
    source: SRC.weather,
    paint: {
      'line-color': ['get', 'strokeColor'],
      'line-width': 1.2,
    },
  });

  // 3. Demand catchment halos
  addLyr({
    id: LYR.demandHalos,
    type: 'circle',
    source: SRC.demandHalos,
    paint: {
      'circle-radius': ['get', 'radius'],
      'circle-color': ['get', 'color'],
      'circle-blur': 0.35,
      'circle-stroke-width': 0,
      'circle-pitch-alignment': 'viewport',
    },
  });

  // 4. Airspace restriction zones, hatches & detour arcs
  addLyr({
    id: LYR.airspaceFill,
    type: 'fill',
    source: SRC.airspaceZones,
    paint: {
      'fill-color': ['get', 'fillColor'],
    },
  });
  addLyr({
    id: LYR.airspaceHatches,
    type: 'line',
    source: SRC.airspaceHatches,
    paint: {
      'line-color': ['get', 'color'],
      'line-width': 1,
    },
  });
  addLyr({
    id: LYR.airspaceLine,
    type: 'line',
    source: SRC.airspaceZones,
    paint: {
      'line-color': ['get', 'strokeColor'],
      'line-width': 1.6,
      'line-dasharray': [3, 2],
    },
  });
  addLyr({
    id: LYR.airspaceDetours,
    type: 'line',
    source: SRC.airspaceDetours,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': paletteKey === 'dark' ? 'rgba(251, 191, 36, 0.92)' : 'rgba(180, 105, 14, 0.92)',
      'line-width': 2.4,
      'line-dasharray': [2, 1.5],
    },
  });

  // 5. HSR corridors
  addLyr({
    id: LYR.hsr,
    type: 'line',
    source: SRC.hsr,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': paletteKey === 'dark' ? 'rgba(245, 158, 11, 0.85)' : 'rgba(180, 83, 9, 0.88)',
      'line-width': ['get', 'width'],
    },
  });

  // 6. Aircraft range ring
  addLyr({
    id: LYR.rangeLine,
    type: 'line',
    source: SRC.range,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': rgbaToCss(palette.rangeStroke),
      'line-width': 2.2,
      'line-dasharray': [4, 2.5],
    },
  });

  // 7. Rival routes (draped great-circle LineStrings — zero sky-shooting in 3D Globe!)
  addLyr({
    id: LYR.rivalRoutes,
    type: 'line',
    source: SRC.rivalRoutes,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': ['get', 'color'],
      'line-width': ['get', 'width'],
      'line-opacity': 0.9,
    },
  });

  // 8. Player routes (invisible generous hit target + visible styled line)
  addLyr({
    id: LYR.playerRoutesHit,
    type: 'line',
    source: SRC.playerRoutes,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': 'rgba(0, 0, 0, 0.01)',
      'line-width': 12,
    },
  });
  addLyr({
    id: LYR.playerRoutes,
    type: 'line',
    source: SRC.playerRoutes,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': ['get', 'color'],
      'line-width': ['get', 'width'],
    },
  });

  // 9. Draw-mode elastic preview route
  addLyr({
    id: LYR.previewRoute,
    type: 'line',
    source: SRC.previewRoute,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': rgbaToCss(palette.previewStroke),
      'line-width': 3.2,
      'line-dasharray': [3, 2],
    },
  });

  // 10. Airport hub/selected/drawOrigin outer halo ring
  addLyr({
    id: LYR.airportsRings,
    type: 'circle',
    source: SRC.airports,
    filter: ['in', ['get', 'role'], ['literal', ['hub', 'selected', 'drawOrigin']]],
    paint: {
      'circle-radius': [
        'interpolate',
        ['linear'],
        ['zoom'],
        1, 14,
        5, 16,
        9, 18,
      ],
      'circle-color': rgbaToCss([palette.hubRing[0], palette.hubRing[1], palette.hubRing[2], 46]),
      'circle-stroke-color': rgbaToCss(palette.hubRing),
      'circle-stroke-width': 2.2,
      'circle-pitch-alignment': 'viewport',
    },
  });

  const airportVisFilter = buildAirportZoomFilter(airportFilter);

  // 11. Generous transparent hit target (>= 13px radius) for effortless desktop & touch picking
  addLyr({
    id: LYR.airportsHit,
    type: 'circle',
    source: SRC.airports,
    filter: airportVisFilter,
    paint: {
      'circle-radius': [
        'case',
        ['in', ['get', 'role'], ['literal', ['hub', 'selected', 'drawOrigin', 'served', 't3']]],
        15,
        13,
      ],
      'circle-color': '#000000',
      'circle-opacity': 0.01,
      'circle-pitch-alignment': 'viewport',
    },
  });

  // 12. Crisp, larger, high-contrast airport dots (drape cleanly on BOTH 2D & 3D Globe)
  addLyr({
    id: LYR.airportsCircles,
    type: 'circle',
    source: SRC.airports,
    filter: airportVisFilter,
    layout: {
      'circle-sort-key': ['get', 'priority'],
    },
    paint: {
      'circle-radius': [
        'interpolate',
        ['linear'],
        ['zoom'],
        1,
        [
          'match',
          ['get', 'role'],
          'hub', 8.5,
          'selected', 9.0,
          'drawOrigin', 9.0,
          'served', 8.5,
          't3', 7.5,
          't2', 5.5,
          4.0,
        ],
        5,
        [
          'match',
          ['get', 'role'],
          'hub', 9.5,
          'selected', 10.0,
          'drawOrigin', 10.0,
          'served', 9.2,
          't3', 8.2,
          't2', 6.3,
          4.8,
        ],
        9,
        [
          'match',
          ['get', 'role'],
          'hub', 10.0,
          'selected', 10.5,
          'drawOrigin', 10.5,
          'served', 10.0,
          't3', 9.0,
          't2', 7.0,
          5.5,
        ],
      ],
      'circle-color': [
        'match',
        ['get', 'role'],
        'selected', rgbaToCss(palette.apSelected),
        'drawOrigin', '#0284c7',
        'hub', rgbaToCss(palette.hubRing),
        'served', rgbaToCss(palette.apServed),
        't3', rgbaToCss(palette.apHigh),
        't2', rgbaToCss(palette.apMid),
        rgbaToCss(palette.apLow),
      ],
      'circle-stroke-color': rgbaToCss(palette.apStroke),
      'circle-stroke-width': 1.8,
      'circle-pitch-alignment': 'viewport',
    },
  });

  // 13. Native collision-decluttered airport IATA labels
  if (showLabels) {
    addLyr({
      id: LYR.airportsLabels,
      type: 'symbol',
      source: SRC.airports,
      filter: buildLabelZoomFilter(airportFilter, lowZoomLabels),
      layout: {
        'text-field': ['get', 'code'],
        'text-font': ['Noto Sans Bold'],
        'text-size': [
          'match',
          ['get', 'role'],
          'hub', 12,
          'selected', 12,
          'drawOrigin', 12,
          'served', 11,
          't3', 10.5,
          9.5,
        ],
        'text-offset': [0, -1.25],
        'text-anchor': 'bottom',
        'text-allow-overlap': false,
        'text-ignore-placement': false,
        'symbol-sort-key': ['-', 0, ['get', 'priority']],
      },
      paint: {
        'text-color': [
          'match',
          ['get', 'role'],
          'selected', rgbaToCss(palette.labelSel),
          'drawOrigin', rgbaToCss(palette.labelSel),
          'hub', rgbaToCss(palette.labelHome),
          rgbaToCss(palette.labelText),
        ],
        'text-halo-color': rgbaToCss(palette.labelHalo),
        'text-halo-width': 1.8,
      },
    });
  }

  // 14. Live global AI rival traffic planes
  addLyr({
    id: LYR.rivalFlights,
    type: 'symbol',
    source: SRC.rivalFlights,
    layout: {
      'icon-image': ['get', 'icon'],
      'icon-size': ['get', 'size'],
      'icon-rotate': ['get', 'bearing'],
      'icon-rotation-alignment': 'map',
      'icon-pitch-alignment': 'map',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
    paint: {
      'icon-opacity': 0.85,
    },
  });

  // 15. Live player aircraft (on top of everything + generous click hit target)
  addLyr({
    id: LYR.liveFlightsHit,
    type: 'circle',
    source: SRC.liveFlights,
    paint: {
      'circle-radius': 13,
      'circle-color': '#000000',
      'circle-opacity': 0.01,
      'circle-pitch-alignment': 'viewport',
    },
  });
  addLyr({
    id: LYR.liveFlights,
    type: 'symbol',
    source: SRC.liveFlights,
    layout: {
      'icon-image': ['get', 'icon'],
      'icon-size': ['get', 'size'],
      'icon-rotate': ['get', 'bearing'],
      'icon-rotation-alignment': 'map',
      'icon-pitch-alignment': 'map',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  });

  // Ensure label & airport filters stay synced even if layers already existed
  syncDynamicFilters(map, airportFilter, lowZoomLabels);
}

type MapFilterSpec = NonNullable<
  Extract<StyleSpecification['layers'][number], { type: 'circle' }>['filter']
>;

export function buildAirportZoomFilter(filter: AirportFilterId): MapFilterSpec {
  // Explicit filters show matching airports across all zoom levels
  if (filter === 'stol' || filter === 'stations' || filter === 'slot3') {
    return ['==', ['get', 'showAlways'], 1];
  }
  return [
    'any',
    ['==', ['get', 'showAlways'], 1],
    ['>=', ['get', 'tier'], 3],
    ['all', ['==', ['get', 'tier'], 2], ['>=', ['zoom'], 2.0]],
    ['all', ['<=', ['get', 'tier'], 1], ['>=', ['zoom'], 4.0]],
  ];
}

export function buildLabelZoomFilter(filter: AirportFilterId, lowZoomLabels: boolean): MapFilterSpec {
  const t3MinZoom = lowZoomLabels ? 1.1 : 2.2;
  const stolRule: MapFilterSpec =
    filter === 'stol'
      ? ['>=', ['zoom'], 3.2]
      : ['all', ['<=', ['get', 'tier'], 1], ['>=', ['zoom'], 6.0]];
  return [
    'any',
    ['in', ['get', 'role'], ['literal', ['hub', 'selected', 'drawOrigin', 'served']]],
    ['all', ['>=', ['get', 'tier'], 3], ['>=', ['zoom'], t3MinZoom]],
    ['all', ['==', ['get', 'tier'], 2], ['>=', ['zoom'], 4.2]],
    stolRule,
  ];
}

export function syncDynamicFilters(
  map: MapLibreMap,
  airportFilter: AirportFilterId,
  lowZoomLabels: boolean,
): void {
  const apFilter = buildAirportZoomFilter(airportFilter);
  if (map.getLayer(LYR.airportsHit)) map.setFilter(LYR.airportsHit, apFilter);
  if (map.getLayer(LYR.airportsCircles)) map.setFilter(LYR.airportsCircles, apFilter);
  if (map.getLayer(LYR.airportsLabels)) {
    map.setFilter(LYR.airportsLabels, buildLabelZoomFilter(airportFilter, lowZoomLabels));
  }
}

export function setGeoJsonSource(
  map: MapLibreMap,
  sourceId: string,
  data: GeoJSON.FeatureCollection,
): void {
  const src = map.getSource(sourceId) as GeoJSONSource | undefined;
  if (src && typeof src.setData === 'function') {
    src.setData(data);
  }
}

// ---------------------------------------------------------------------------
// GeoJSON Builders (pure functions — great-circle densified & antimeridian-split)
// ---------------------------------------------------------------------------

function routeColorCss(
  rt: Route,
  layerMode: 'network' | 'profit' | 'demand',
  palette: MapPalette,
  isSelected: boolean,
): string {
  if (isSelected) return rgbaToCss(palette.routeSelected);
  const st = rt.lastDayStats;
  const cap = st ? st.capacity + (st.cargoTonCap ?? 0) : 0;
  if (!st || cap <= 0) return rgbaToCss(palette.routeIdle);
  if (layerMode === 'profit') {
    const profit = st.profit ?? 0;
    if (profit < 0) return rgbaToCss(palette.routeLoss);
    if (profit < 15000) return rgbaToCss(palette.routeWeak);
    if (profit < 60000) return rgbaToCss(palette.routeMid);
    return rgbaToCss(palette.routeGood);
  }
  const lf = st.loadFactor ?? 0;
  const be = st.breakEvenLF ?? 0.6;
  if (lf < be - 0.1) return rgbaToCss(palette.routeLoss);
  if (lf < be) return rgbaToCss(palette.routeWeak);
  if (lf >= 0.82) return rgbaToCss(palette.routeGood);
  return rgbaToCss(palette.routeMid);
}

function routeStrokeWidth(rt: Route, isSelected: boolean): number {
  const st = rt.lastDayStats;
  const cap = st ? (st.isCargoOnly ? (st.cargoTonCap ?? 0) * 12 : st.capacity) : 0;
  const weight = Math.min(1, Math.max(0, cap / 2000));
  const base = 2.0 + weight * 3.0;
  return isSelected ? Math.min(6.0, base + 1.2) : base;
}

function gcToMultiLine(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  segments: number,
): GeoJSON.MultiLineString | null {
  const segs = greatCirclePoints(lat1, lon1, lat2, lon2, segments);
  const lines: number[][][] = [];
  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i];
    if (seg.length < 2) continue;
    lines.push(seg.map((p) => [p.lon, p.lat]));
  }
  if (lines.length === 0) return null;
  return { type: 'MultiLineString', coordinates: lines };
}

export function buildPlayerRoutesGeoJson(
  routes: readonly Route[],
  airports: Record<string, AirportRef>,
  palette: MapPalette,
  lod: LodProfile,
  showNetwork: boolean,
  layerMode: 'network' | 'profit' | 'demand',
  selectedRouteId: string | null,
): GeoJSON.FeatureCollection {
  if (!showNetwork || routes.length === 0) return EMPTY_FC;
  const segs = Math.max(24, lod.arcSegments);
  const features: GeoJSON.Feature[] = [];
  for (let i = 0; i < routes.length; i++) {
    const rt = routes[i];
    const a = airports[rt.from];
    const b = airports[rt.to];
    if (!a || !b) continue;
    const geom = gcToMultiLine(a.lat, a.lon, b.lat, b.lon, segs);
    if (!geom) continue;
    const isSelected = rt.id === selectedRouteId;
    features.push({
      type: 'Feature',
      properties: {
        id: rt.id,
        from: rt.from,
        to: rt.to,
        distKm: rt.distKm,
        lfPct: Math.round((rt.lastDayStats?.loadFactor ?? 0) * 100),
        color: routeColorCss(rt, layerMode, palette, isSelected),
        width: routeStrokeWidth(rt, isSelected),
      },
      geometry: geom,
    });
  }
  return { type: 'FeatureCollection', features };
}

export function buildRivalRoutesGeoJson(
  rivals: readonly Rival[],
  airports: Record<string, AirportRef>,
  palette: MapPalette,
  lod: LodProfile,
  showRivals: boolean,
): GeoJSON.FeatureCollection {
  if (!showRivals || rivals.length === 0) return EMPTY_FC;
  const segs = Math.max(10, Math.floor(lod.arcSegments * 0.45));
  const defaultColor = rgbaToCss(palette.rivalLine);
  const features: GeoJSON.Feature[] = [];

  for (let i = 0; i < rivals.length; i++) {
    const rv = rivals[i];
    if (rv.bankrupt) continue;
    const rts = rv.routes || [];
    for (let j = 0; j < rts.length; j++) {
      const rt = rts[j];
      const a = airports[rt.from];
      const b = airports[rt.to];
      if (!a || !b) continue;
      const geom = gcToMultiLine(a.lat, a.lon, b.lat, b.lon, segs);
      if (!geom) continue;
      features.push({
        type: 'Feature',
        properties: {
          color: defaultColor,
          width: lod.rivalLineWidth,
        },
        geometry: geom,
      });
    }
  }
  return { type: 'FeatureCollection', features };
}

export function buildPreviewRouteGeoJson(
  pair: { from: string; to: string } | null,
  airports: Record<string, AirportRef>,
  lod: LodProfile,
): GeoJSON.FeatureCollection {
  if (!pair || pair.from === pair.to) return EMPTY_FC;
  const a = airports[pair.from];
  const b = airports[pair.to];
  if (!a || !b) return EMPTY_FC;
  const geom = gcToMultiLine(a.lat, a.lon, b.lat, b.lon, Math.max(28, lod.arcSegments));
  if (!geom) return EMPTY_FC;
  return {
    type: 'FeatureCollection',
    features: [{ type: 'Feature', properties: {}, geometry: geom }],
  };
}

function passesAirportFilter(
  ap: AirportRef,
  filter: AirportFilterId,
  servedCodes: ReadonlySet<string>,
  hubCode: string,
  selectedCode: string | null,
  drawOriginCode: string | null,
): boolean {
  if (ap.code === hubCode || ap.code === selectedCode || ap.code === drawOriginCode) return true;
  if (filter === 'hubs') return (ap.trafficTier || ap.tier || 1) >= 3;
  if (filter === 'stol') return (ap.runwayM || 0) > 0 && ap.runwayM < 1200;
  if (filter === 'unserved') return !servedCodes.has(ap.code);
  if (filter === 'stations') return servedCodes.has(ap.code);
  if (filter === 'slot1') {
    const lvl = getAirportSlotLevel({
      code: ap.code,
      trafficTier: (ap.trafficTier || 1) as 1 | 2 | 3,
      annualPaxM: ap.annualPaxM || 0,
    });
    return lvl === 1;
  }
  if (filter === 'slot3') {
    const lvl = getAirportSlotLevel({
      code: ap.code,
      trafficTier: (ap.trafficTier || 1) as 1 | 2 | 3,
      annualPaxM: ap.annualPaxM || 0,
    });
    return lvl === 3;
  }
  return true;
}

export function buildAirportsGeoJson(
  airports: readonly AirportRef[],
  servedCodes: ReadonlySet<string>,
  hubCode: string,
  selectedAirportCode: string | null,
  drawOriginCode: string | null,
  filter: AirportFilterId,
): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];
  for (let i = 0; i < airports.length; i++) {
    const ap = airports[i];
    if (!passesAirportFilter(ap, filter, servedCodes, hubCode, selectedAirportCode, drawOriginCode)) {
      continue;
    }
    const tier = ap.trafficTier || ap.tier || 1;
    const isHub = ap.code === hubCode;
    const isSelected = ap.code === selectedAirportCode;
    const isDrawOrigin = ap.code === drawOriginCode;
    const isServed = servedCodes.has(ap.code);

    const role = isSelected
      ? 'selected'
      : isDrawOrigin
        ? 'drawOrigin'
        : isHub
          ? 'hub'
          : isServed
            ? 'served'
            : tier >= 3
              ? 't3'
              : tier === 2
                ? 't2'
                : 't1';

    const priority = isSelected
      ? 110
      : isDrawOrigin
        ? 105
        : isHub
          ? 100
          : isServed
            ? 85
            : tier * 20 + Math.min(18, ap.annualPaxM || 0);

    const showAlways =
      isHub ||
      isSelected ||
      isDrawOrigin ||
      isServed ||
      filter === 'stol' ||
      filter === 'stations' ||
      filter === 'slot3'
        ? 1
        : 0;

    features.push({
      type: 'Feature',
      properties: {
        code: ap.code,
        city: ap.city,
        name: ap.name,
        runwayM: ap.runwayM,
        tier,
        role,
        priority,
        showAlways,
      },
      geometry: {
        type: 'Point',
        coordinates: [ap.lon, ap.lat],
      },
    });
  }
  return { type: 'FeatureCollection', features };
}

export function buildTerminatorGeoJson(
  clock: ClockState,
  showTerminator: boolean,
): GeoJSON.FeatureCollection {
  if (!showTerminator) return EMPTY_FC;
  const doy = ((clock.month - 1) * 30.4 + clock.dayOfMonth) % 365;
  const termPts = solarTerminatorPolygon(doy, clock.minuteOfDay);
  if (termPts.length < 3) return EMPTY_FC;
  const ring: number[][] = termPts.map((p) => [p.lon, p.lat]);
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    ring.push([first[0], first[1]]);
  }
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: { type: 'Polygon', coordinates: [ring] },
      },
    ],
  };
}

const SUB_REGIONAL_FRONTS: Record<string, ReadonlyArray<[number, number, number, number]>> = {
  EU: [
    [52, 4, 10, 6],
    [47, 17, 11, 6.5],
  ],
  AS: [
    [36, 112, 13, 8],
    [24, 82, 12, 7],
  ],
  NA: [
    [44, -84, 14, 7.5],
    [37, -108, 12, 6.5],
  ],
  SA: [
    [-12, -52, 12, 7],
    [-26, -63, 10, 6],
  ],
  AF: [
    [8, 14, 13, 7],
    [-4, 29, 10, 6],
  ],
  OC: [
    [-25, 144, 12, 6.5],
    [-33, 128, 9, 5.5],
  ],
};

function buildOrganicPolygon(
  lon: number,
  lat: number,
  radiusDegLon: number,
  radiusDegLat: number,
  segs: number,
): number[][] {
  const ring: number[][] = [];
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const wobble = 1 + 0.14 * Math.sin(a * 3 + lat * 0.1) + 0.08 * Math.cos(a * 2 + lon * 0.1);
    ring.push([
      lon + Math.cos(a) * radiusDegLon * wobble,
      Math.max(-85, Math.min(85, lat + Math.sin(a) * radiusDegLat * wobble)),
    ]);
  }
  return ring;
}

export function buildWeatherGeoJson(
  showWeather: boolean,
  regionWeather: Record<string, string>,
  palette: MapPalette,
  lod: LodProfile,
): GeoJSON.FeatureCollection {
  if (!showWeather || !regionWeather) return EMPTY_FC;
  const segs = lod.tier === 'low' ? 16 : 28;
  const features: GeoJSON.Feature[] = [];
  for (const [reg, lobes] of Object.entries(SUB_REGIONAL_FRONTS)) {
    const code = regionWeather[reg];
    if (!code || code === 'clear' || code === 'wind') continue;
    const limit = lod.tier === 'low' ? 1 : lobes.length;
    const fillTuple =
      code === 'storm'
        ? palette.stormFill
        : code === 'snow'
          ? palette.snowFill
          : code === 'fog'
            ? palette.fogFill
            : palette.rainFill;
    const strokeTuple: [number, number, number, number] =
      code === 'storm'
        ? [palette.stormFill[0], palette.stormFill[1], palette.stormFill[2], 145]
        : [palette.rainFill[0], palette.rainFill[1], palette.rainFill[2], 115];

    for (let i = 0; i < limit; i++) {
      const [lat, lon, rLon, rLat] = lobes[i];
      features.push({
        type: 'Feature',
        properties: {
          region: `${reg}-${i}`,
          code,
          fillColor: rgbaToCss(fillTuple),
          strokeColor: rgbaToCss(strokeTuple),
        },
        geometry: {
          type: 'Polygon',
          coordinates: [buildOrganicPolygon(lon, lat, rLon, rLat, segs)],
        },
      });
    }
  }
  return { type: 'FeatureCollection', features };
}

export function buildRangeGeoJson(
  showRange: boolean,
  rangePreview: { originCode: string; rangeKm: number } | null,
  airports: Record<string, AirportRef>,
): GeoJSON.FeatureCollection {
  if (!showRange || !rangePreview || rangePreview.rangeKm <= 0) return EMPTY_FC;
  const origin = airports[rangePreview.originCode];
  if (!origin) return EMPTY_FC;
  const segs = rangeCirclePolygons(origin.lat, origin.lon, rangePreview.rangeKm, 96);
  const lines = segs
    .filter((s) => s.length >= 2)
    .map((s) => s.map((p) => [p.lon, p.lat]));
  if (lines.length === 0) return EMPTY_FC;
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: { type: 'MultiLineString', coordinates: lines },
      },
    ],
  };
}

let cachedHsrGeoJson: GeoJSON.FeatureCollection | null = null;
let cachedHsrCount = -1;

export function buildHsrGeoJson(
  showHsr: boolean,
  airportMap: Record<string, AirportRef>,
): GeoJSON.FeatureCollection {
  if (!showHsr) return EMPTY_FC;
  if (cachedHsrGeoJson && cachedHsrCount === HSR_CORRIDORS.length) return cachedHsrGeoJson;

  const features: GeoJSON.Feature[] = [];
  for (let i = 0; i < HSR_CORRIDORS.length; i++) {
    const cor = HSR_CORRIDORS[i];
    const a = airportMap[cor.from];
    const b = airportMap[cor.to];
    if (!a || !b) continue;
    const coords: number[][] = [];
    const steps = 12;
    for (let s = 0; s <= steps; s++) {
      const p = slerpLatLon(a.lat, a.lon, b.lat, b.lon, s / steps);
      coords.push([p.lon, p.lat]);
    }
    features.push({
      type: 'Feature',
      properties: {
        id: `${cor.from}-${cor.to}`,
        width: Math.max(1.8, Math.min(4.2, 1.5 + cor.railFreqPerDay / 20)),
      },
      geometry: { type: 'LineString', coordinates: coords },
    });
  }
  cachedHsrGeoJson = { type: 'FeatureCollection', features };
  cachedHsrCount = HSR_CORRIDORS.length;
  return cachedHsrGeoJson;
}

export function buildDemandHalosGeoJson(
  showDemandHalos: boolean,
  airports: readonly AirportRef[],
  paletteKey: MapBasemapStyle,
): GeoJSON.FeatureCollection {
  if (!showDemandHalos) return EMPTY_FC;
  const isDark = paletteKey === 'dark';
  const features: GeoJSON.Feature[] = [];
  for (let i = 0; i < airports.length; i++) {
    const ap = airports[i];
    const tier = ap.trafficTier || 1;
    if (tier < 2 && (ap.annualPaxM || 0) < 1.5) continue;
    const intensity = Math.min(1, Math.max(0.2, (ap.annualPaxM || tier * 3) / 60));
    const alpha = (0.09 + intensity * 0.22).toFixed(3);
    features.push({
      type: 'Feature',
      properties: {
        code: ap.code,
        radius: 10 + intensity * 24,
        color: isDark
          ? `rgba(91, 155, 213, ${alpha})`
          : `rgba(29, 79, 145, ${alpha})`,
      },
      geometry: { type: 'Point', coordinates: [ap.lon, ap.lat] },
    });
  }
  return { type: 'FeatureCollection', features };
}

function convertZone(z: AirspaceRestrictionZone): AirspaceZone {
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

function buildHatchLines(poly: [number, number][], stepDeg = 2.2): number[][][] {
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
  const lines: number[][][] = [];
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

export function buildAirspaceGeoJson(
  showAirspace: boolean,
  paletteKey: MapBasemapStyle,
  liveZones: readonly AirspaceRestrictionZone[] | undefined,
  routes: readonly Route[],
  airports: Record<string, AirportRef>,
): {
  zones: GeoJSON.FeatureCollection;
  hatches: GeoJSON.FeatureCollection;
  detours: GeoJSON.FeatureCollection;
} {
  if (!showAirspace) {
    return { zones: EMPTY_FC, hatches: EMPTY_FC, detours: EMPTY_FC };
  }
  const activeRestrictionZones: readonly AirspaceRestrictionZone[] =
    liveZones && liveZones.length > 0
      ? liveZones.filter((z) => z.active)
      : DEFAULT_RESTRICTION_ZONES.filter((z) => z.active);

  const renderZones: AirspaceZone[] =
    liveZones && liveZones.length > 0
      ? activeRestrictionZones.map(convertZone)
      : [...DEFAULT_AIRSPACE_ZONES];

  const isDark = paletteKey === 'dark';
  const zoneFeatures: GeoJSON.Feature[] = [];
  const hatchFeatures: GeoJSON.Feature[] = [];
  const detourFeatures: GeoJSON.Feature[] = [];

  for (let i = 0; i < renderZones.length; i++) {
    const z = renderZones[i];
    const isVolc = z.kind === 'volcanic';
    zoneFeatures.push({
      type: 'Feature',
      properties: {
        id: z.id,
        label: z.label,
        fillColor: isVolc
          ? isDark ? 'rgba(168, 85, 247, 0.18)' : 'rgba(126, 34, 206, 0.14)'
          : isDark ? 'rgba(239, 68, 68, 0.19)' : 'rgba(185, 28, 28, 0.14)',
        strokeColor: isVolc
          ? isDark ? 'rgba(192, 132, 252, 0.85)' : 'rgba(126, 34, 206, 0.78)'
          : isDark ? 'rgba(248, 113, 113, 0.88)' : 'rgba(185, 28, 28, 0.82)',
      },
      geometry: { type: 'Polygon', coordinates: [z.polygon] },
    });

    const hatches = buildHatchLines(z.polygon, 2.2);
    const hatchColor = isVolc
      ? isDark ? 'rgba(192, 132, 252, 0.38)' : 'rgba(126, 34, 206, 0.32)'
      : isDark ? 'rgba(248, 113, 113, 0.4)' : 'rgba(185, 28, 28, 0.34)';
    if (hatches.length > 0) {
      hatchFeatures.push({
        type: 'Feature',
        properties: { color: hatchColor },
        geometry: { type: 'MultiLineString', coordinates: hatches },
      });
    }

    if (z.detourPath && z.detourPath.length >= 2) {
      detourFeatures.push({
        type: 'Feature',
        properties: {},
        geometry: { type: 'LineString', coordinates: z.detourPath },
      });
    }
  }

  if (activeRestrictionZones.length > 0 && routes.length > 0) {
    for (let i = 0; i < routes.length; i++) {
      const rt = routes[i];
      const a = airports[rt.from];
      const b = airports[rt.to];
      if (!a || !b) continue;
      const detour = computeDetouredGreatCircle(a, b, activeRestrictionZones);
      if (detour.detoured && detour.waypoints.length >= 2) {
        detourFeatures.push({
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: detour.waypoints.map((p) => [p.lon, p.lat]),
          },
        });
      }
    }
  }

  return {
    zones: { type: 'FeatureCollection', features: zoneFeatures },
    hatches: { type: 'FeatureCollection', features: hatchFeatures },
    detours: { type: 'FeatureCollection', features: detourFeatures },
  };
}

// ---------------------------------------------------------------------------
// Imperative Zero-React-Re-render Aircraft Buffer Updaters
// ---------------------------------------------------------------------------

export function updateLiveFlightsSource(
  map: MapLibreMap,
  buf: Float32Array,
  count: number,
  trackedFlightIndex: number | null | undefined,
): void {
  const src = map.getSource(SRC.liveFlights) as GeoJSONSource | undefined;
  if (!src || typeof src.setData !== 'function') return;

  const validCount = Math.min(count, Math.floor(buf.length / FLIGHT_BUFFER_STRIDE));
  if (validCount <= 0) {
    src.setData(EMPTY_FC);
    return;
  }

  const features: GeoJSON.Feature[] = new Array(validCount);
  for (let i = 0; i < validCount; i++) {
    const base = i * FLIGHT_BUFFER_STRIDE;
    const lon = buf[base];
    const lat = buf[base + 1];
    const bearing = buf[base + 2];
    const flightIdx = Math.round(buf[base + 4]);
    const isCargo = buf[base + 5] > 0.5;
    const isTracked = trackedFlightIndex !== null && trackedFlightIndex !== undefined && flightIdx === trackedFlightIndex;

    features[i] = {
      type: 'Feature',
      properties: {
        flightIndex: flightIdx,
        bearing,
        icon: isTracked ? 'plane-tracked' : isCargo ? 'plane-cargo' : 'plane-pax',
        size: isTracked ? 0.82 : 0.62,
      },
      geometry: {
        type: 'Point',
        coordinates: [lon, lat],
      },
    };
  }

  src.setData({ type: 'FeatureCollection', features });
}

export function updateRivalFlightsSource(
  map: MapLibreMap,
  buf: Float32Array,
  count: number,
  maxPlanes: number,
): void {
  const src = map.getSource(SRC.rivalFlights) as GeoJSONSource | undefined;
  if (!src || typeof src.setData !== 'function') return;

  const available = Math.min(count, Math.floor(buf.length / RIVAL_FLIGHT_BUFFER_STRIDE));
  const validCount = Math.min(available, maxPlanes);
  if (validCount <= 0) {
    src.setData(EMPTY_FC);
    return;
  }

  const features: GeoJSON.Feature[] = new Array(validCount);
  for (let i = 0; i < validCount; i++) {
    const base = i * RIVAL_FLIGHT_BUFFER_STRIDE;
    const lon = buf[base];
    const lat = buf[base + 1];
    const bearing = buf[base + 2];
    const tier = Math.round(buf[base + 4]);
    const isCargo = buf[base + 5] > 0.5;

    const icon = isCargo
      ? 'plane-rival-cargo'
      : tier <= 1
        ? 'plane-rival-t1'
        : tier === 2
          ? 'plane-rival-t2'
          : 'plane-rival-t3';
    const size = isCargo ? 0.44 : tier <= 1 ? 0.44 : tier === 2 ? 0.38 : 0.34;

    features[i] = {
      type: 'Feature',
      properties: { bearing, icon, size },
      geometry: {
        type: 'Point',
        coordinates: [lon, lat],
      },
    };
  }

  src.setData({ type: 'FeatureCollection', features });
}
