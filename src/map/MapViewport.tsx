/**
 * Primary MapLibre GL JS v5 (2D Mercator Atlas <-> 3D Globe) + deck.gl interleaved
 * MapLibreOverlay viewport.
 *
 * Hard Architectural Invariants:
 * - Invariant 1: High-frequency flight telemetry streams via `subscribeFlightBuffer`
 *   directly into `overlay.setProps({ layers })` with ZERO 60Hz React/Zustand re-renders.
 * - Invariant 3: Zero-API-key basemaps + lazy Natural Earth GeoJSON offline fallback.
 * - Invariant 4: Mobile Auto-LOD, DPR clamping (<=2.0 / <=1.5 low), On-Demand Idle Sleep
 *   when paused, webglcontextlost/restored recovery, and Two-Tap Touch Route Drawing.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import maplibregl, { type Map as MapLibreMap, type ProjectionSpecification } from 'maplibre-gl';
import { MapboxOverlay } from '@deck.gl/mapbox';
import type { Layer } from '@deck.gl/core';
import { AIRPORT_MAP, AIRPORTS } from '../data/worldData';
import { haversineKm } from '../sim/geo';
import { FLIGHT_BUFFER_STRIDE } from '../sim/telemetry';
import {
  getLatestFlightBuffer,
  subscribeFlightBuffer,
  useMapState,
  useSimStore,
} from '../store/useSimStore';
import { MapControls } from './MapControls';
import {
  buildMapLibreStyle,
  getMapPalette,
  loadOfflineCountriesGeoJson,
  type OfflineCountriesFeatureCollection,
} from './mapStyles';
import {
  IdleSleepController,
  attachWebGLContextRecovery,
  clampDevicePixelRatio,
  resolveLodProfile,
} from './mobileLod';
import { buildAirportLayers } from './layers/AirportLayer';
import { buildLiveFlightLayer } from './layers/LiveFlightLayer';
import { buildOverlayLayers } from './layers/OverlayLayers';
import { buildRouteArcLayers } from './layers/RouteArcLayer';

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

export const MapViewport: React.FC<MapViewportProps> = ({
  rangePreviewKm = null,
  onConfirmRoutePair,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const overlayRef = useRef<MapboxOverlay | null>(null);
  const sleepRef = useRef<IdleSleepController | null>(null);
  const offlineGeoRef = useRef<OfflineCountriesFeatureCollection | null>(null);
  const flightVersionRef = useRef(0);
  const staticLayersRef = useRef<Layer[]>([]);
  const lastZoomRef = useRef(DEFAULT_ZOOM);
  const lastFocusNonceRef = useRef<number | null>(null);

  const [zoomBucket, setZoomBucket] = useState<number>(DEFAULT_ZOOM);
  const [offlineReady, setOfflineReady] = useState(false);
  const [offlineOnly, setOfflineOnly] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false,
  );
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
  const setRouteBuilder = useSimStore((s) => s.setRouteBuilder);
  const setActiveTab = useSimStore((s) => s.setActiveTab);
  const updateMapState = useSimStore((s) => s.updateMapState);

  const isTr = lang === 'tr';
  const lod = useMemo(() => resolveLodProfile(mapState.lodMode), [mapState.lodMode]);
  const palette = useMemo(() => getMapPalette(theme), [theme]);

  const hubCode = gameState?.airline.hubCode ?? 'IST';
  const routes = gameState?.routes ?? [];
  const rivals = gameState?.rivals ?? [];
  const regionWeather = gameState?.regionWeather ?? {};
  const clock = gameState?.clock ?? {
    day: 1,
    week: 1,
    minuteOfDay: 480,
    year: 2026,
    month: 6,
    dayOfMonth: 15,
    speed: 1,
    paused: true,
  };

  const servedCodes = useMemo(() => {
    const set = new Set<string>();
    if (hubCode) set.add(hubCode);
    for (let i = 0; i < routes.length; i++) {
      set.add(routes[i].from);
      set.add(routes[i].to);
    }
    return set;
  }, [hubCode, routes]);

  // Ref mirroring latest palette/tracking for the non-React 60Hz flight buffer callback
  const flightRenderCtxRef = useRef({
    palette,
    trackedFlightIndex,
    trackFlight,
  });
  flightRenderCtxRef.current = { palette, trackedFlightIndex, trackFlight };

  const pushDeckLayers = useCallback(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const latest = getLatestFlightBuffer();
    const ctx = flightRenderCtxRef.current;
    const flightLayer = buildLiveFlightLayer({
      data: {
        buffer: latest.buffer,
        count: latest.count,
        version: flightVersionRef.current,
      },
      palette: ctx.palette,
      trackedFlightIndex: ctx.trackedFlightIndex,
      onClickFlightIndex: (idx) => {
        ctx.trackFlight(null, idx);
      },
    });
    const nextLayers = flightLayer
      ? [...staticLayersRef.current, flightLayer]
      : staticLayersRef.current;
    overlay.setProps({ layers: nextLayers });
  }, []);

  // Build static deck.gl layers whenever data/filter/style/zoom changes (never at 60Hz)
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
      // Two-Tap Touch Route Drawing workflow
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
      setRouteBuilder({ open: true, from, to });
      setActiveTab('routes');
    }
    setDrawDestCode(null);
    setHoverDestCode(null);
    setDrawOriginCode(null);
    toggleDrawMode(false);
  }, [
    mapState.drawOriginCode,
    drawDestCode,
    onConfirmRoutePair,
    setRouteBuilder,
    setActiveTab,
    setDrawOriginCode,
    toggleDrawMode,
  ]);

  const handleCancelDraw = useCallback(() => {
    setDrawDestCode(null);
    setHoverDestCode(null);
    setDrawOriginCode(null);
    toggleDrawMode(false);
  }, [setDrawOriginCode, toggleDrawMode]);

  // Clear destination preview when draw mode exits
  useEffect(() => {
    if (!mapState.drawMode) {
      setDrawDestCode(null);
      setHoverDestCode(null);
    }
  }, [mapState.drawMode]);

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

  // Lazy-load Natural Earth 1:50m offline countries once
  useEffect(() => {
    let alive = true;
    loadOfflineCountriesGeoJson()
      .then((geo) => {
        if (!alive) return;
        offlineGeoRef.current = geo;
        setOfflineReady(true);
      })
      .catch(() => {
        // Ignore gracefully; ocean background + graticule remain usable
      });
    return () => {
      alive = false;
    };
  }, []);

  // Initialize MapLibre GL + deck.gl MapboxOverlay once
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const initialStyle = buildMapLibreStyle(
      mapState.style,
      theme,
      offlineOnly,
      offlineGeoRef.current,
    );

    const map = new maplibregl.Map({
      container: el,
      style: initialStyle,
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      minZoom: 0.9,
      maxZoom: 12,
      attributionControl: false,
      pixelRatio: clampDevicePixelRatio(lod),
      antialias: lod.enableAntialias,
    } as maplibregl.MapOptions);

    const overlay = new MapboxOverlay({
      interleaved: true,
      layers: [],
    });

    map.addControl(overlay as unknown as maplibregl.IControl);
    mapRef.current = map;
    overlayRef.current = overlay;

    // On-Demand Idle Sleep Controller
    const sleep = new IdleSleepController(() => {
      map.triggerRepaint();
      pushDeckLayers();
    });
    sleep.setPaused(paused);
    sleepRef.current = sleep;

    const applyProjection = () => {
      try {
        const spec: ProjectionSpecification = {
          type: mapState.projection === '3d' ? 'globe' : 'mercator',
        };
        map.setProjection(spec);
      } catch {
        // Fallback silently on environments without globe projection support
      }
    };
    map.on('style.load', applyProjection);

    map.on('movestart', () => {
      sleep.setCameraAnimating(true);
    });
    map.on('moveend', () => {
      sleep.setCameraAnimating(false);
      const z = map.getZoom();
      if (Math.abs(z - lastZoomRef.current) >= 0.35) {
        lastZoomRef.current = z;
        setZoomBucket(z);
      }
    });
    map.on('mousemove', (e) => {
      if ((e.originalEvent as PointerEvent).pointerType === 'touch') return;
      updateMapState({ cursorCoords: { lat: e.lngLat.lat, lon: e.lngLat.lng } });
    });

    // Attach WebGL context loss/restore recovery for iOS Safari / Android Chrome
    const canvas = map.getCanvas();
    const detachRecovery = attachWebGLContextRecovery(canvas, {
      onLost: () => setContextLost(true),
      onRestored: () => {
        setContextLost(false);
        sleep.requestRender();
      },
    });

    // Direct non-React subscription to Worker's Float32Array flight buffer (Invariant 1!)
    const unsubFlights = subscribeFlightBuffer((buf, count) => {
      if (buf.length < count * FLIGHT_BUFFER_STRIDE && count > 0) return;
      flightVersionRef.current += 1;
      sleep.requestRender();
      if (overlayRef.current) {
        pushDeckLayers();
      }
    });

    return () => {
      unsubFlights();
      detachRecovery();
      sleep.dispose();
      sleepRef.current = null;
      try {
        map.removeControl(overlay as unknown as maplibregl.IControl);
      } catch {
        // Already detached
      }
      overlay.finalize();
      map.remove();
      overlayRef.current = null;
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep Idle Sleep Controller synced with simulation paused state
  useEffect(() => {
    sleepRef.current?.setPaused(paused);
  }, [paused]);

  // Update MapLibre style & offline GeoJSON cleanly when style/theme/connectivity changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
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
    try {
      const spec: ProjectionSpecification = {
        type: mapState.projection === '3d' ? 'globe' : 'mercator',
      };
      map.setProjection(spec);
      sleepRef.current?.requestRender();
    } catch {
      // Ignore on unsupported mock environments
    }
  }, [mapState.projection]);

  // Rebuild static deck.gl layers when data/layers/filter/LOD/zoom change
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

    const overlays = buildOverlayLayers({
      showRange: mapState.layers.range || Boolean(rangePreviewKm),
      rangePreview: rangePayload,
      showWeather: mapState.layers.weather,
      regionWeather,
      airports: AIRPORT_MAP,
      clock,
      palette,
      lod: mapState.layers.solar ? lod : { ...lod, showTerminator: false },
    });

    const arcs = buildRouteArcLayers({
      routes,
      rivals,
      airports: AIRPORT_MAP,
      palette,
      lod,
      showNetwork: mapState.layers.network,
      showRivals: mapState.layers.rivals,
      layerMode,
      selectedRouteId,
      highlightedRivalId: null,
      previewPair: effectivePreviewPair,
      onClickRoute: (routeId) => selectRoute(routeId),
      onHoverRoute: (routeId, x, y) => {
        if (!routeId) {
          setTooltip(null);
          return;
        }
        const rt = routes.find((r) => r.id === routeId);
        if (!rt) return;
        const lf = Math.round((rt.lastDayStats?.loadFactor ?? 0) * 100);
        setTooltip({
          kind: 'route',
          label: `${rt.from} ↔ ${rt.to}`,
          sub: `${rt.distKm} km · LF ${lf}%`,
          x,
          y,
        });
      },
    });

    const apLayers = buildAirportLayers({
      airports: AIRPORTS,
      servedCodes,
      hubCode,
      selectedAirportCode,
      drawOriginCode: mapState.drawOriginCode,
      zoom: zoomBucket,
      filter: mapState.airportFilter,
      palette,
      lod,
      onClickAirport: handleAirportClick,
      onHoverAirport: (code, x, y) => {
        if (!code) {
          setTooltip(null);
          if (mapState.drawMode) setHoverDestCode(null);
          return;
        }
        const ap = AIRPORT_MAP[code];
        if (!ap) return;
        if (mapState.drawMode && mapState.drawOriginCode && !drawDestCode && code !== mapState.drawOriginCode) {
          setHoverDestCode(code);
        }
        setTooltip({
          kind: 'airport',
          label: `${ap.code} · ${ap.city}`,
          sub: `${ap.name} · ${ap.runwayM}m`,
          x,
          y,
        });
      },
    });

    staticLayersRef.current = [...overlays, ...arcs, ...apLayers] as Layer[];
    pushDeckLayers();
    sleepRef.current?.requestRender();
  }, [
    routes,
    rivals,
    regionWeather,
    clock.day,
    clock.month,
    clock.dayOfMonth,
    mapState.layers,
    mapState.airportFilter,
    mapState.drawMode,
    mapState.drawOriginCode,
    drawDestCode,
    effectivePreviewPair,
    selectedAirportCode,
    selectedRouteId,
    hubCode,
    servedCodes,
    zoomBucket,
    palette,
    lod,
    rangePreviewKm,
    handleAirportClick,
    selectRoute,
    pushDeckLayers,
  ]);

  // Smooth flyTo when focusRequest arrives
  useEffect(() => {
    const req = mapState.focusRequest;
    const map = mapRef.current;
    if (!req || !map || req.nonce === lastFocusNonceRef.current) return;
    lastFocusNonceRef.current = req.nonce;

    if (req.code && AIRPORT_MAP[req.code]) {
      const ap = AIRPORT_MAP[req.code];
      map.flyTo({ center: [ap.lon, ap.lat], zoom: req.zoom ?? Math.max(map.getZoom(), 4.5), duration: 750 });
    } else if (req.lat !== undefined && req.lon !== undefined) {
      map.flyTo({ center: [req.lon, req.lat], zoom: req.zoom ?? map.getZoom(), duration: 750 });
    }
  }, [mapState.focusRequest]);

  // Desktop Shift+Drag convenience toggle for Draw Mode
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
    const hub = AIRPORT_MAP[hubCode];
    mapRef.current?.flyTo({
      center: hub ? [hub.lon, hub.lat] : DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      duration: 650,
    });
  }, [hubCode]);

  return (
    <div id="map-container">
      <div ref={containerRef} className="map-viewport" />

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
              {isTr ? 'Onayla' : 'Confirm'}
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
