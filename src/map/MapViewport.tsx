/**
 * Primary MapLibre GL JS v5 (2D Mercator Atlas <-> 3D Globe) viewport rendered
 * with 100% NATIVE MapLibre GL layers for rock-solid 2D & 3D Globe fidelity.
 *
 * Hard Architectural Invariants:
 * - Invariant 1: High-frequency flight telemetry streams via `subscribeFlightBuffer`
 *   and `subscribeRivalFlightBuffer` directly into `GeoJSONSource.setData(...)`
 *   with ZERO 60Hz React/Zustand re-renders.
 * - Invariant 3: Zero-API-key basemaps (default lush green World_Physical_Map terrain)
 *   + lazy Natural Earth GeoJSON offline fallback & crisp country borders.
 * - Invariant 4: Mobile Auto-LOD, DPR clamping (<=2.0 / <=1.5 low), On-Demand Idle Sleep
 *   when paused, webglcontextlost/restored recovery, and Two-Tap Touch Route Drawing.
 */

import type * as GeoJSON from 'geojson';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import maplibregl, { type Map as MapLibreMap } from 'maplibre-gl';
import { AIRPORT_MAP, AIRPORTS } from '../data/worldData';
import type { AirspaceRestrictionZone } from '../sim/airspace';
import { RIVAL_FLIGHT_BUFFER_STRIDE } from '../sim/ecosystem';
import { haversineKm } from '../sim/geo';
import { FLIGHT_BUFFER_STRIDE } from '../sim/telemetry';
import {
  getLatestFlightBuffer,
  getLatestRivalFlightBuffer,
  subscribeFlightBuffer,
  subscribeRivalFlightBuffer,
  useMapState,
  useSimStore,
} from '../store/useSimStore';
import { MapControls } from './MapControls';
import {
  buildMapLibreStyle,
  getMapPalette,
  loadOfflineCountriesGeoJson,
  resolvePaletteKey,
  type OfflineCountriesFeatureCollection,
} from './mapStyles';
import {
  IdleSleepController,
  attachWebGLContextRecovery,
  clampDevicePixelRatio,
  resolveLodProfile,
} from './mobileLod';
import {
  EMPTY_FC,
  LYR,
  SRC,
  applyGlobeAtmosphere,
  buildAirportsGeoJson,
  buildAirspaceGeoJson,
  buildDemandHalosGeoJson,
  buildHsrGeoJson,
  buildPlayerRoutesGeoJson,
  buildPreviewRouteGeoJson,
  buildRangeGeoJson,
  buildRivalRoutesGeoJson,
  buildTerminatorGeoJson,
  buildWeatherGeoJson,
  ensureOverlayLayers,
  setGeoJsonSource,
  syncDynamicFilters,
  updateLiveFlightsSource,
  updateRivalFlightsSource,
} from './nativeLayers';

export interface MapViewportProps {
  /** Optional custom range preview distance (km) when inspecting/selecting an aircraft. */
  rangePreviewKm?: number | null;
  /** Optional callback fired when user confirms a drawn route pair. */
  onConfirmRoutePair?: (fromCode: string, toCode: string) => void;
}

interface HoverTooltip {
  kind: 'airport' | 'route';
  label: string;
  sub: string;
  x: number;
  y: number;
}

const DEFAULT_CENTER: [number, number] = [28.8, 41.2];
const DEFAULT_ZOOM = 3.2;
const EMPTY_ROUTES: readonly import('../sim/types').Route[] = [];
const EMPTY_RIVALS: readonly import('../sim/types').Rival[] = [];
const EMPTY_WEATHER: Record<string, string> = {};
const DEFAULT_CLOCK = {
  day: 1,
  week: 1,
  minuteOfDay: 480,
  year: 2026,
  month: 6,
  dayOfMonth: 15,
  speed: 1,
  paused: true,
};

const RIVAL_UPDATE_MIN_MS = 125; // ~8 Hz cap keeps 800-2000 ambient planes silky smooth
const CURSOR_COORDS_MIN_MS = 65;

interface PickedAirport {
  code: string;
  distSq: number;
  priority: number;
}

function pickBestAirport(
  map: MapLibreMap,
  x: number,
  y: number,
  halfBoxPx: number,
): string | null {
  const layers: string[] = [];
  if (map.getLayer(LYR.airportsHit)) layers.push(LYR.airportsHit);
  if (map.getLayer(LYR.airportsCircles)) layers.push(LYR.airportsCircles);
  if (layers.length === 0) return null;

  let feats: maplibregl.MapGeoJSONFeature[];
  try {
    feats = map.queryRenderedFeatures(
      [
        [x - halfBoxPx, y - halfBoxPx],
        [x + halfBoxPx, y + halfBoxPx],
      ],
      { layers },
    );
  } catch {
    return null;
  }
  if (!feats.length) return null;

  const seen = new Map<string, PickedAirport>();
  for (let i = 0; i < feats.length; i++) {
    const f = feats[i];
    const props = f.properties as { code?: string; priority?: number } | undefined;
    const code = props?.code;
    if (!code || seen.has(code)) continue;
    let distSq = 0;
    if (f.geometry.type === 'Point') {
      const [lon, lat] = f.geometry.coordinates as [number, number];
      try {
        const pt = map.project([lon, lat]);
        const dx = pt.x - x;
        const dy = pt.y - y;
        distSq = dx * dx + dy * dy;
      } catch {
        distSq = 0;
      }
    }
    seen.set(code, {
      code,
      distSq,
      priority: Number(props?.priority ?? 0),
    });
  }

  let best: PickedAirport | null = null;
  for (const cand of seen.values()) {
    if (!best) {
      best = cand;
      continue;
    }
    // Prefer markedly closer screen marker; within 6px prefer higher-priority hub/served airport
    const diff = Math.sqrt(cand.distSq) - Math.sqrt(best.distSq);
    if (diff < -6 || (Math.abs(diff) <= 6 && cand.priority > best.priority)) {
      best = cand;
    }
  }
  return best ? best.code : null;
}

export const MapViewport: React.FC<MapViewportProps> = ({
  rangePreviewKm = null,
  onConfirmRoutePair,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fallbackCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const sleepRef = useRef<IdleSleepController | null>(null);
  const offlineGeoRef = useRef<OfflineCountriesFeatureCollection | null>(null);
  const styleAppliedKeyRef = useRef<string | null>(null);
  const styleLoadedRef = useRef(false);
  const lastFocusNonceRef = useRef<number | null>(null);
  const lastRivalPushRef = useRef(0);
  const lastCursorPushRef = useRef(0);

  const [offlineReady, setOfflineReady] = useState(false);
  const [offlineOnly, setOfflineOnly] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false,
  );
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [drawDestCode, setDrawDestCode] = useState<string | null>(null);
  const [hoverDestCode, setHoverDestCode] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<HoverTooltip | null>(null);

  const mapState = useMapState();
  const theme = useSimStore((s) => s.theme);
  const lang = useSimStore((s) => s.lang);
  const paused = useSimStore((s) => s.clock.paused);
  const gameState = useSimStore((s) => s.gameState);
  const selectedAirportCode = useSimStore((s) => s.selectedAirportCode);
  const selectedRouteId = useSimStore((s) => s.selectedRouteId);
  const trackedFlightIndex = useSimStore((s) => s.trackedFlightIndex);
  const selectAirport = useSimStore((s) => s.selectAirport);
  const selectRoute = useSimStore((s) => s.selectRoute);
  const trackFlight = useSimStore((s) => s.trackFlight);
  const setDrawOriginCode = useSimStore((s) => s.setDrawOriginCode);
  const toggleDrawMode = useSimStore((s) => s.toggleDrawMode);
  const openModal = useSimStore((s) => s.openModal);
  const updateMapState = useSimStore((s) => s.updateMapState);
  const setRivalTrafficCap = useSimStore((s) => s.setRivalTrafficCap);
  const worldIntel = useSimStore((s) => s.worldIntel);
  const requestWorldIntel = useSimStore((s) => s.requestWorldIntel);

  const liveAirspaceZones = useMemo<readonly AirspaceRestrictionZone[] | undefined>(() => {
    const raw = worldIntel?.intel?.airspaceZones;
    return Array.isArray(raw) ? (raw as AirspaceRestrictionZone[]) : undefined;
  }, [worldIntel]);

  const isTr = lang === 'tr';
  const lod = useMemo(() => resolveLodProfile(mapState.lodMode), [mapState.lodMode]);
  const paletteKey = useMemo(
    () => resolvePaletteKey(mapState.style, theme),
    [mapState.style, theme],
  );
  const palette = useMemo(() => getMapPalette(paletteKey), [paletteKey]);

  const hubCode = gameState?.airline.hubCode ?? 'IST';
  const routes = gameState?.routes ?? EMPTY_ROUTES;
  const rivals = gameState?.rivals ?? EMPTY_RIVALS;
  const regionWeather = gameState?.regionWeather ?? EMPTY_WEATHER;
  const clock = gameState?.clock ?? DEFAULT_CLOCK;

  const servedCodes = useMemo(() => {
    const set = new Set<string>();
    if (hubCode) set.add(hubCode);
    for (let i = 0; i < routes.length; i++) {
      set.add(routes[i].from);
      set.add(routes[i].to);
    }
    return set;
  }, [hubCode, routes]);

  const effectivePreviewPair = useMemo(() => {
    const origin = mapState.drawOriginCode;
    const dest = drawDestCode ?? hoverDestCode;
    if (mapState.drawMode && origin && dest && origin !== dest) {
      return { from: origin, to: dest };
    }
    return null;
  }, [mapState.drawMode, mapState.drawOriginCode, drawDestCode, hoverDestCode]);

  const previewDistKm = useMemo(() => {
    if (!effectivePreviewPair) return null;
    const a = AIRPORT_MAP[effectivePreviewPair.from];
    const b = AIRPORT_MAP[effectivePreviewPair.to];
    if (!a || !b) return null;
    return Math.round(haversineKm(a.lat, a.lon, b.lat, b.lon));
  }, [effectivePreviewPair]);

  const handleAirportClick = useCallback(
    (code: string) => {
      setTooltip(null);
      if (mapState.drawMode) {
        if (!mapState.drawOriginCode) {
          setDrawOriginCode(code);
          setDrawDestCode(null);
          return;
        }
        if (code === mapState.drawOriginCode) {
          setDrawOriginCode(null);
          setDrawDestCode(null);
          return;
        }
        setDrawDestCode(code);
        return;
      }
      selectAirport(code);
    },
    [mapState.drawMode, mapState.drawOriginCode, setDrawOriginCode, selectAirport],
  );

  const handleConfirmDrawnRoute = useCallback(() => {
    const from = mapState.drawOriginCode;
    const to = drawDestCode;
    if (!from || !to || from === to) return;
    if (onConfirmRoutePair) {
      onConfirmRoutePair(from, to);
    } else {
      openModal('routeStudio', { fromCode: from, toCode: to });
    }
    setTooltip(null);
    setDrawDestCode(null);
    setHoverDestCode(null);
    setDrawOriginCode(null);
    toggleDrawMode(false);
  }, [
    mapState.drawOriginCode,
    drawDestCode,
    onConfirmRoutePair,
    openModal,
    setDrawOriginCode,
    toggleDrawMode,
  ]);

  const handleCancelDraw = useCallback(() => {
    setTooltip(null);
    setDrawDestCode(null);
    setHoverDestCode(null);
    setDrawOriginCode(null);
    toggleDrawMode(false);
  }, [setDrawOriginCode, toggleDrawMode]);

  // Immediately clear any floating hover tooltip when selection changes (fixes stuck tooltip bug)
  useEffect(() => {
    setTooltip(null);
  }, [selectedAirportCode, selectedRouteId]);

  // Clear destination preview when draw mode exits
  useEffect(() => {
    if (!mapState.drawMode) {
      setDrawDestCode(null);
      setHoverDestCode(null);
    }
  }, [mapState.drawMode]);

  // Track latest interactive callbacks & state in refs so MapLibre event listeners never go stale
  const latestRef = useRef({
    palette,
    paletteKey,
    projection: mapState.projection,
    offlineOnly,
    lod,
    airportFilter: mapState.airportFilter,
    showRivalTraffic: mapState.layers.rivalTraffic,
    drawMode: mapState.drawMode,
    drawOriginCode: mapState.drawOriginCode,
    drawDestCode,
    trackedFlightIndex,
    handleAirportClick,
    selectRoute,
    trackFlight,
    updateMapState,
  });
  latestRef.current = {
    palette,
    paletteKey,
    projection: mapState.projection,
    offlineOnly,
    lod,
    airportFilter: mapState.airportFilter,
    showRivalTraffic: mapState.layers.rivalTraffic,
    drawMode: mapState.drawMode,
    drawOriginCode: mapState.drawOriginCode,
    drawDestCode,
    trackedFlightIndex,
    handleAirportClick,
    selectRoute,
    trackFlight,
    updateMapState,
  };

  // Keep latest static GeoJSON snapshots in a ref so style reloads re-hydrate immediately
  const geoDataRef = useRef<{
    terminator: GeoJSON.FeatureCollection;
    weather: GeoJSON.FeatureCollection;
    range: GeoJSON.FeatureCollection;
    airspaceZones: GeoJSON.FeatureCollection;
    airspaceHatches: GeoJSON.FeatureCollection;
    airspaceDetours: GeoJSON.FeatureCollection;
    demandHalos: GeoJSON.FeatureCollection;
    hsr: GeoJSON.FeatureCollection;
    rivalRoutes: GeoJSON.FeatureCollection;
    playerRoutes: GeoJSON.FeatureCollection;
    previewRoute: GeoJSON.FeatureCollection;
    airports: GeoJSON.FeatureCollection;
  }>({
    terminator: EMPTY_FC,
    weather: EMPTY_FC,
    range: EMPTY_FC,
    airspaceZones: EMPTY_FC,
    airspaceHatches: EMPTY_FC,
    airspaceDetours: EMPTY_FC,
    demandHalos: EMPTY_FC,
    hsr: EMPTY_FC,
    rivalRoutes: EMPTY_FC,
    playerRoutes: EMPTY_FC,
    previewRoute: EMPTY_FC,
    airports: EMPTY_FC,
  });

  const syncAllSourcesToMap = useCallback((map: MapLibreMap) => {
    const g = geoDataRef.current;
    setGeoJsonSource(map, SRC.terminator, g.terminator);
    setGeoJsonSource(map, SRC.weather, g.weather);
    setGeoJsonSource(map, SRC.range, g.range);
    setGeoJsonSource(map, SRC.airspaceZones, g.airspaceZones);
    setGeoJsonSource(map, SRC.airspaceHatches, g.airspaceHatches);
    setGeoJsonSource(map, SRC.airspaceDetours, g.airspaceDetours);
    setGeoJsonSource(map, SRC.demandHalos, g.demandHalos);
    setGeoJsonSource(map, SRC.hsr, g.hsr);
    setGeoJsonSource(map, SRC.rivalRoutes, g.rivalRoutes);
    setGeoJsonSource(map, SRC.playerRoutes, g.playerRoutes);
    setGeoJsonSource(map, SRC.previewRoute, g.previewRoute);
    setGeoJsonSource(map, SRC.airports, g.airports);

    const ctx = latestRef.current;
    const latest = getLatestFlightBuffer();
    updateLiveFlightsSource(map, latest.buffer, latest.count, ctx.trackedFlightIndex);

    if (ctx.showRivalTraffic) {
      const rivalLatest = getLatestRivalFlightBuffer();
      updateRivalFlightsSource(
        map,
        rivalLatest.buffer,
        rivalLatest.count,
        ctx.lod.maxAmbientRivalPlanes,
      );
    } else {
      setGeoJsonSource(map, SRC.rivalFlights, EMPTY_FC);
    }
  }, []);

  // Track online/offline transitions for automatic Natural Earth fallback
  useEffect(() => {
    const onOnline = () => setOfflineOnly(false);
    const onOffline = () => setOfflineOnly(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Lazy-load Natural Earth 1:50m offline countries & terrain border overlay once
  useEffect(() => {
    let alive = true;
    loadOfflineCountriesGeoJson()
      .then((geo) => {
        if (!alive) return;
        offlineGeoRef.current = geo;
        setOfflineReady(true);
      })
      .catch(() => {
        // Ocean background + graticule remain usable
      });
    return () => {
      alive = false;
    };
  }, []);

  // Initialize MapLibre GL v5 once (ZERO deck.gl overlay!)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let map: MapLibreMap | null = null;
    let detachRecovery: (() => void) | null = null;
    let sleep: IdleSleepController | null = null;

    const initialStyleKey = `${mapState.style}:${theme}:${offlineOnly ? 1 : 0}:${offlineGeoRef.current ? 1 : 0}`;
    const initialStyle = buildMapLibreStyle(
      mapState.style,
      theme,
      offlineOnly,
      offlineGeoRef.current,
    );

    try {
      map = new maplibregl.Map({
        container: el,
        style: initialStyle,
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        minZoom: 0.9,
        maxZoom: 12,
        attributionControl: false,
        pixelRatio: clampDevicePixelRatio(lod),
        antialias: lod.enableAntialias,
        localIdeographFontFamily: 'sans-serif',
      } as maplibregl.MapOptions);
      styleAppliedKeyRef.current = initialStyleKey;
      mapRef.current = map;
    } catch (err) {
      if (typeof console !== 'undefined') {
        console.warn('[SkyLine Map] WebGL unavailable; activating 2D atlas fallback.', err);
      }
      setWebglUnavailable(true);
      return;
    }

    sleep = new IdleSleepController(() => {
      map?.triggerRepaint();
    });
    sleep.setPaused(paused);
    sleepRef.current = sleep;

    const hydrateStyle = () => {
      if (!map) return;
      styleLoadedRef.current = true;
      const ctx = latestRef.current;
      applyGlobeAtmosphere(map, ctx.projection, ctx.paletteKey);
      ensureOverlayLayers(
        map,
        ctx.palette,
        ctx.paletteKey,
        !ctx.offlineOnly,
        ctx.lod.showAirportLabelsAtLowZoom,
        ctx.airportFilter,
      );
      syncAllSourcesToMap(map);
      sleep?.requestRender();
    };

    map.on('style.load', hydrateStyle);

    map.on('movestart', () => {
      sleep?.setCameraAnimating(true);
      setTooltip(null);
    });
    map.on('moveend', () => {
      sleep?.setCameraAnimating(false);
    });

    // Rock-solid native click picking on BOTH 2D Mercator & 3D Globe
    map.on('click', (e) => {
      if (!map || !styleLoadedRef.current) return;
      setTooltip(null);
      const { x, y } = e.point;
      const ctx = latestRef.current;

      // 1. Airport dot (generous ±12px bounding box around hit + circle layers)
      const hitAirport = pickBestAirport(map, x, y, 12);
      if (hitAirport) {
        ctx.handleAirportClick(hitAirport);
        return;
      }

      // 2. Live player aircraft (±10px)
      if (map.getLayer(LYR.liveFlightsHit)) {
        try {
          const flightHits = map.queryRenderedFeatures(
            [
              [x - 10, y - 10],
              [x + 10, y + 10],
            ],
            { layers: [LYR.liveFlightsHit] },
          );
          if (flightHits.length > 0) {
            const idx = Number((flightHits[0].properties as { flightIndex?: number })?.flightIndex);
            if (Number.isFinite(idx)) {
              ctx.trackFlight(null, idx);
              return;
            }
          }
        } catch {
          // Ignore pick errors during style transition
        }
      }

      // 3. Player route line (±6px)
      if (map.getLayer(LYR.playerRoutesHit)) {
        try {
          const routeHits = map.queryRenderedFeatures(
            [
              [x - 6, y - 6],
              [x + 6, y + 6],
            ],
            { layers: [LYR.playerRoutesHit] },
          );
          if (routeHits.length > 0) {
            const rid = (routeHits[0].properties as { id?: string })?.id;
            if (rid) {
              ctx.selectRoute(rid);
            }
          }
        } catch {
          // Ignore pick errors during style transition
        }
      }
    });

    // Lightweight desktop hover tooltip + cursor state
    map.on('mousemove', (e) => {
      if (!map || !styleLoadedRef.current) return;
      const pe = e.originalEvent as PointerEvent;
      if (pe.pointerType === 'touch') return;

      const ctx = latestRef.current;
      const now = performance.now();
      if (now - lastCursorPushRef.current >= CURSOR_COORDS_MIN_MS) {
        lastCursorPushRef.current = now;
        ctx.updateMapState({ cursorCoords: { lat: e.lngLat.lat, lon: e.lngLat.lng } });
      }

      const { x, y } = e.point;
      const canvas = map.getCanvas();
      const hitCode = pickBestAirport(map, x, y, 8);
      if (hitCode) {
        const ap = AIRPORT_MAP[hitCode];
        if (ap) {
          canvas.style.cursor = 'pointer';
          if (
            ctx.drawMode &&
            ctx.drawOriginCode &&
            !ctx.drawDestCode &&
            hitCode !== ctx.drawOriginCode
          ) {
            setHoverDestCode(hitCode);
          }
          setTooltip({
            kind: 'airport',
            label: `${ap.code} · ${ap.city}`,
            sub: `${ap.name} · ${ap.runwayM}m`,
            x,
            y,
          });
          return;
        }
      }

      if (ctx.drawMode) {
        setHoverDestCode(null);
      }

      if (map.getLayer(LYR.playerRoutesHit)) {
        try {
          const rHits = map.queryRenderedFeatures(
            [
              [x - 5, y - 5],
              [x + 5, y + 5],
            ],
            { layers: [LYR.playerRoutesHit] },
          );
          if (rHits.length > 0) {
            const p = rHits[0].properties as {
              from?: string;
              to?: string;
              distKm?: number;
              lfPct?: number;
            };
            canvas.style.cursor = 'pointer';
            setTooltip({
              kind: 'route',
              label: `${p.from ?? ''} ↔ ${p.to ?? ''}`,
              sub: `${p.distKm ?? 0} km · LF ${p.lfPct ?? 0}%`,
              x,
              y,
            });
            return;
          }
        } catch {
          // Ignore pick errors
        }
      }

      canvas.style.cursor = ctx.drawMode ? 'crosshair' : 'grab';
      setTooltip(null);
    });

    const canvas = map.getCanvas();
    const clearHover = () => setTooltip(null);
    canvas.addEventListener('mouseleave', clearHover);
    canvas.addEventListener('mouseout', clearHover);

    detachRecovery = attachWebGLContextRecovery(canvas, {
      onLost: () => setContextLost(true),
      onRestored: () => {
        setContextLost(false);
        sleep?.requestRender();
      },
    });

    // Direct non-React subscription to Worker's Float32Array player flight buffer (Invariant 1!)
    const unsubFlights = subscribeFlightBuffer((buf, count) => {
      if (buf.length < count * FLIGHT_BUFFER_STRIDE && count > 0) return;
      if (!map || !styleLoadedRef.current) return;
      updateLiveFlightsSource(map, buf, count, latestRef.current.trackedFlightIndex);
      sleep?.requestRender();
    });

    // Direct non-React subscription to Worker's ambient rival flight buffer (throttled ~8Hz)
    const unsubRivalFlights = subscribeRivalFlightBuffer((buf, count) => {
      if (buf.length < count * RIVAL_FLIGHT_BUFFER_STRIDE && count > 0) return;
      if (!map || !styleLoadedRef.current) return;
      const ctx = latestRef.current;
      if (!ctx.showRivalTraffic) return;
      const now = performance.now();
      if (now - lastRivalPushRef.current < RIVAL_UPDATE_MIN_MS) return;
      lastRivalPushRef.current = now;
      updateRivalFlightsSource(map, buf, count, ctx.lod.maxAmbientRivalPlanes);
      sleep?.requestRender();
    });

    return () => {
      unsubFlights();
      unsubRivalFlights();
      canvas.removeEventListener('mouseleave', clearHover);
      canvas.removeEventListener('mouseout', clearHover);
      detachRecovery?.();
      sleep?.dispose();
      sleepRef.current = null;
      styleLoadedRef.current = false;
      try {
        map?.remove();
      } catch {
        // Ignore
      }
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep Worker ambient rival traffic cap synced with Mobile Auto-LOD & layer toggle
  useEffect(() => {
    setRivalTrafficCap(lod.maxAmbientRivalPlanes, mapState.layers.rivalTraffic);
    const map = mapRef.current;
    if (map && styleLoadedRef.current && !mapState.layers.rivalTraffic) {
      setGeoJsonSource(map, SRC.rivalFlights, EMPTY_FC);
    }
  }, [lod.maxAmbientRivalPlanes, mapState.layers.rivalTraffic, setRivalTrafficCap]);

  // Keep Idle Sleep Controller synced with simulation paused state
  useEffect(() => {
    sleepRef.current?.setPaused(paused);
  }, [paused]);

  // Update MapLibre style & offline/border GeoJSON cleanly when style/theme/connectivity changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const styleKey = `${mapState.style}:${theme}:${offlineOnly ? 1 : 0}:${offlineGeoRef.current ? 1 : 0}`;
    if (styleAppliedKeyRef.current === styleKey) return;
    styleAppliedKeyRef.current = styleKey;
    styleLoadedRef.current = false;
    const styleSpec = buildMapLibreStyle(
      mapState.style,
      theme,
      offlineOnly,
      offlineGeoRef.current,
    );
    map.setStyle(styleSpec);
    sleepRef.current?.requestRender();
  }, [mapState.style, theme, offlineOnly, offlineReady]);

  // 1-click 2D Mercator Atlas <-> 3D Globe projection toggle
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    applyGlobeAtmosphere(map, mapState.projection, paletteKey);
    sleepRef.current?.requestRender();
  }, [mapState.projection, paletteKey]);

  // Rebuild static GeoJSON sources cleanly whenever data/layers/filter/LOD change
  useEffect(() => {
    const layerMode: 'network' | 'profit' | 'demand' = mapState.layers.heatmap
      ? 'profit'
      : mapState.layers.demand
        ? 'demand'
        : 'network';

    const rangeOrigin = selectedAirportCode ?? mapState.drawOriginCode ?? hubCode;
    const rangePayload =
      rangePreviewKm && rangePreviewKm > 0
        ? { originCode: rangeOrigin, rangeKm: rangePreviewKm }
        : mapState.layers.range
          ? { originCode: rangeOrigin, rangeKm: 3500 }
          : null;

    const air = buildAirspaceGeoJson(
      mapState.layers.airspace,
      paletteKey,
      liveAirspaceZones,
      routes,
      AIRPORT_MAP,
    );

    const nextGeo = {
      terminator: buildTerminatorGeoJson(clock, mapState.layers.solar && lod.showTerminator),
      weather: buildWeatherGeoJson(mapState.layers.weather, regionWeather, palette, lod),
      range: buildRangeGeoJson(
        mapState.layers.range || Boolean(rangePreviewKm),
        rangePayload,
        AIRPORT_MAP,
      ),
      airspaceZones: air.zones,
      airspaceHatches: air.hatches,
      airspaceDetours: air.detours,
      demandHalos: buildDemandHalosGeoJson(mapState.layers.demand, AIRPORTS, paletteKey),
      hsr: buildHsrGeoJson(mapState.layers.hsr, AIRPORT_MAP),
      rivalRoutes: buildRivalRoutesGeoJson(rivals, AIRPORT_MAP, palette, lod, mapState.layers.rivals),
      playerRoutes: buildPlayerRoutesGeoJson(
        routes,
        AIRPORT_MAP,
        palette,
        lod,
        mapState.layers.network,
        layerMode,
        selectedRouteId,
      ),
      previewRoute: buildPreviewRouteGeoJson(effectivePreviewPair, AIRPORT_MAP, lod),
      airports: buildAirportsGeoJson(
        AIRPORTS,
        servedCodes,
        hubCode,
        selectedAirportCode,
        mapState.drawOriginCode,
        mapState.airportFilter,
      ),
    };
    geoDataRef.current = nextGeo;

    const map = mapRef.current;
    if (map && styleLoadedRef.current) {
      syncDynamicFilters(map, mapState.airportFilter, lod.showAirportLabelsAtLowZoom);
      syncAllSourcesToMap(map);
      sleepRef.current?.requestRender();
    }
  }, [
    routes,
    rivals,
    regionWeather,
    clock.day,
    clock.month,
    clock.dayOfMonth,
    mapState.layers,
    mapState.airportFilter,
    mapState.drawOriginCode,
    effectivePreviewPair,
    selectedAirportCode,
    selectedRouteId,
    hubCode,
    servedCodes,
    palette,
    paletteKey,
    lod,
    rangePreviewKm,
    liveAirspaceZones,
    syncAllSourcesToMap,
  ]);

  // Refresh tracked plane icon highlight immediately when trackedFlightIndex changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoadedRef.current) return;
    const latest = getLatestFlightBuffer();
    updateLiveFlightsSource(map, latest.buffer, latest.count, trackedFlightIndex);
  }, [trackedFlightIndex]);

  // Lazily request live WorldIntel (airspaceZones, etc.) when airspace overlay is enabled
  useEffect(() => {
    if (mapState.layers.airspace && !worldIntel && gameState) {
      requestWorldIntel();
    }
  }, [mapState.layers.airspace, worldIntel, gameState, requestWorldIntel]);

  // Smooth flyTo when focusRequest arrives (always clears stuck hover tooltip)
  useEffect(() => {
    const req = mapState.focusRequest;
    const map = mapRef.current;
    if (!req || !map || req.nonce === lastFocusNonceRef.current) return;
    lastFocusNonceRef.current = req.nonce;
    setTooltip(null);

    if (req.code && AIRPORT_MAP[req.code]) {
      const ap = AIRPORT_MAP[req.code];
      map.flyTo({ center: [ap.lon, ap.lat], zoom: req.zoom ?? Math.max(map.getZoom(), 4.5), duration: 750 });
    } else if (req.lat !== undefined && req.lon !== undefined) {
      map.flyTo({ center: [req.lon, req.lat], zoom: req.zoom ?? map.getZoom(), duration: 750 });
    }
  }, [mapState.focusRequest]);

  // Desktop Shift+Drag convenience toggle & Escape cancel for Draw Mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift' && !e.repeat && document.activeElement?.tagName !== 'INPUT') {
        if (!mapState.drawMode && selectedAirportCode) {
          setDrawOriginCode(selectedAirportCode);
        }
      }
      if (e.key === 'Escape' && mapState.drawMode) {
        handleCancelDraw();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mapState.drawMode, selectedAirportCode, setDrawOriginCode, handleCancelDraw]);

  const handleZoomIn = useCallback(() => {
    mapRef.current?.zoomIn({ duration: 250 });
  }, []);
  const handleZoomOut = useCallback(() => {
    mapRef.current?.zoomOut({ duration: 250 });
  }, []);
  const handleResetView = useCallback(() => {
    setTooltip(null);
    const hub = AIRPORT_MAP[hubCode];
    mapRef.current?.flyTo({
      center: hub ? [hub.lon, hub.lat] : DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      duration: 650,
    });
  }, [hubCode]);

  // Graceful 2D Canvas Natural Earth fallback when WebGL is disabled/unavailable
  useEffect(() => {
    if (!webglUnavailable) return;
    const canvas = fallbackCanvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const parent = canvas.parentElement;
      const w = parent?.clientWidth || window.innerWidth;
      const h = parent?.clientHeight || window.innerHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Ocean background
      ctx.fillStyle = palette.oceanTop;
      ctx.fillRect(0, 0, w, h);

      const proj = (lon: number, lat: number): [number, number] => [
        ((lon + 180) / 360) * w,
        ((90 - Math.max(-85, Math.min(85, lat))) / 180) * h,
      ];

      // Subtle graticule
      ctx.strokeStyle = palette.graticule;
      ctx.lineWidth = 0.7;
      for (let lon = -150; lon <= 150; lon += 30) {
        const [x] = proj(lon, 0);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let lat = -60; lat <= 60; lat += 30) {
        const [, y] = proj(0, lat);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Natural Earth countries
      const geo = offlineGeoRef.current;
      if (geo) {
        ctx.strokeStyle = palette.border;
        ctx.lineWidth = 0.65;
        for (let i = 0; i < geo.features.length; i++) {
          const f = geo.features[i];
          ctx.fillStyle = palette.landShades[f.properties.shadeIdx % palette.landShades.length];
          for (let p = 0; p < f.geometry.coordinates.length; p++) {
            const ring = f.geometry.coordinates[p][0];
            if (!ring || ring.length < 3) continue;
            ctx.beginPath();
            for (let k = 0; k < ring.length; k++) {
              const [x, y] = proj(ring[k][0], ring[k][1]);
              if (k === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }
      }

      // Player routes
      ctx.strokeStyle = `rgba(${palette.routeMid[0]}, ${palette.routeMid[1]}, ${palette.routeMid[2]}, 0.9)`;
      ctx.lineWidth = 2.0;
      for (let i = 0; i < routes.length; i++) {
        const a = AIRPORT_MAP[routes[i].from];
        const b = AIRPORT_MAP[routes[i].to];
        if (!a || !b) continue;
        const [x1, y1] = proj(a.lon, a.lat);
        const [x2, y2] = proj(b.lon, b.lat);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // Tier-3 hub airports + served stations
      for (let i = 0; i < AIRPORTS.length; i++) {
        const ap = AIRPORTS[i];
        const isHub = ap.code === hubCode;
        const isServed = servedCodes.has(ap.code);
        if (!isHub && !isServed && (ap.trafficTier || 1) < 3) continue;
        const [x, y] = proj(ap.lon, ap.lat);
        const col = isHub
          ? palette.hubRing
          : isServed
            ? palette.apServed
            : palette.apHigh;
        ctx.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, 0.95)`;
        ctx.strokeStyle = `rgba(${palette.apStroke[0]}, ${palette.apStroke[1]}, ${palette.apStroke[2]}, 0.95)`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(x, y, isHub ? 6.5 : isServed ? 5.2 : 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    };

    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [webglUnavailable, offlineReady, palette, routes, servedCodes, hubCode]);

  return (
    <div id="map-container">
      {webglUnavailable ? (
        <canvas ref={fallbackCanvasRef} className="map-viewport" aria-label="SkyLine 2D Fallback Map" />
      ) : (
        <div ref={containerRef} className="map-viewport" />
      )}

      <MapControls
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onResetView={handleResetView}
      />

      {/* WebGL Context Lost recovery indicator */}
      {contextLost && (
        <div
          className="crisis-inbox-banner"
          role="status"
          style={{ top: 56 }}
        >
          <span>
            {isTr
              ? 'Grafik bağlamı yeniden kuruluyor…'
              : 'Restoring WebGL map context…'}
          </span>
        </div>
      )}

      {/* Two-Tap Touch Route Draw Floating Banner */}
      {mapState.drawMode && (
        <div className="draw-banner" role="region" aria-label={isTr ? 'Rota Çizim Modu' : 'Route Draw Mode'}>
          <div style={{ flex: 1, minWidth: 0 }}>
            {!mapState.drawOriginCode ? (
              <span>
                {isTr
                  ? 'Kalkış havalimanına dokunun'
                  : 'Tap origin airport to start route'}
              </span>
            ) : !drawDestCode ? (
              <span>
                <strong>{mapState.drawOriginCode}</strong>
                {' → '}
                {hoverDestCode ? (
                  <>
                    <strong>{hoverDestCode}</strong>
                    {previewDistKm !== null ? ` (${previewDistKm} km)` : ''}
                  </>
                ) : isTr ? (
                  'varış havalimanına dokunun'
                ) : (
                  'tap destination airport'
                )}
              </span>
            ) : (
              <span>
                <strong>{mapState.drawOriginCode}</strong>
                {' → '}
                <strong>{drawDestCode}</strong>
                {previewDistKm !== null ? ` · ${previewDistKm} km` : ''}
              </span>
            )}
          </div>
          {mapState.drawOriginCode && drawDestCode && (
            <button
              type="button"
              className="btn xs ok"
              onClick={handleConfirmDrawnRoute}
            >
              {isTr ? 'Rota Stüdyosu' : 'Open Studio'}
            </button>
          )}
          <button
            type="button"
            className="btn xs ghost"
            onClick={handleCancelDraw}
          >
            {isTr ? 'İptal' : 'Cancel'}
          </button>
        </div>
      )}

      {/* Lightweight desktop hover tooltip */}
      {tooltip && (
        <div
          className="card"
          style={{
            position: 'absolute',
            left: Math.min(tooltip.x + 14, (containerRef.current?.clientWidth ?? 800) - 210),
            top: Math.max(8, tooltip.y - 12),
            pointerEvents: 'none',
            padding: '5px 8px',
            gap: 1,
            zIndex: 28,
            maxWidth: 220,
            boxShadow: 'var(--shadow)',
          }}
        >
          <strong style={{ fontSize: 11 }}>{tooltip.label}</strong>
          <span className="muted" style={{ fontSize: 10 }}>{tooltip.sub}</span>
        </div>
      )}
    </div>
  );
};
