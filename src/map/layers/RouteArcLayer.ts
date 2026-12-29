/**
 * GPU-instanced great-circle ArcLayer builder for player routes (capacity-weighted
 * stroke widths 1.5px-4.5px, LF/profit coloring) and ALL rival routes (zero truncation).
 */

import { ArcLayer } from '@deck.gl/layers';
import type { AirportRef, Rival, Route } from '../../sim/types';
import type { MapPalette } from '../mapStyles';
import type { LodProfile } from '../mobileLod';

export interface RouteArcDatum {
  id: string;
  fromCode: string;
  toCode: string;
  source: [number, number];
  target: [number, number];
  width: number;
  color: [number, number, number, number];
  isPlayer: boolean;
  isCargo: boolean;
  rivalId?: string;
}

export interface RouteArcLayerOptions {
  routes: readonly Route[];
  rivals: readonly Rival[];
  airports: Record<string, AirportRef>;
  palette: MapPalette;
  lod: LodProfile;
  showNetwork: boolean;
  showRivals: boolean;
  layerMode: 'network' | 'profit' | 'demand';
  selectedRouteId: string | null;
  highlightedRivalId: string | null;
  previewPair: { from: string; to: string } | null;
  onClickRoute?: (routeId: string) => void;
  onHoverRoute?: (routeId: string | null, x: number, y: number) => void;
}

function parseHexRgba(hex: string, alpha: number): [number, number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [100, 116, 139, alpha];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [
    Number.isFinite(r) ? r : 100,
    Number.isFinite(g) ? g : 116,
    Number.isFinite(b) ? b : 139,
    alpha,
  ];
}

function routeColor(
  rt: Route,
  layerMode: 'network' | 'profit' | 'demand',
  palette: MapPalette,
  isSelected: boolean,
): [number, number, number, number] {
  if (isSelected) return palette.routeSelected;
  const st = rt.lastDayStats;
  const cap = st ? st.capacity + (st.cargoTonCap ?? 0) : 0;
  if (!st || cap <= 0) return palette.routeIdle;
  if (layerMode === 'profit') {
    const profit = st.profit ?? 0;
    if (profit < 0) return palette.routeLoss;
    if (profit < 15000) return palette.routeWeak;
    if (profit < 60000) return palette.routeMid;
    return palette.routeGood;
  }
  const lf = st.loadFactor ?? 0;
  const be = st.breakEvenLF ?? 0.6;
  if (lf < be - 0.1) return palette.routeLoss;
  if (lf < be) return palette.routeWeak;
  if (lf >= 0.82) return palette.routeGood;
  return palette.routeMid;
}

function routeStrokeWidth(rt: Route, isSelected: boolean): number {
  const st = rt.lastDayStats;
  const cap = st ? (st.isCargoOnly ? (st.cargoTonCap ?? 0) * 12 : st.capacity) : 0;
  // Capacity-weighted stroke 1.5px - 4.5px (selected route slightly thicker)
  const weight = Math.min(1, Math.max(0, cap / 2000));
  const base = 1.5 + weight * 3.0;
  return isSelected ? Math.min(5.5, base + 1.1) : base;
}

export function buildRouteArcLayers(opts: RouteArcLayerOptions): ArcLayer<RouteArcDatum>[] {
  const {
    routes,
    rivals,
    airports,
    palette,
    lod,
    showNetwork,
    showRivals,
    layerMode,
    selectedRouteId,
    highlightedRivalId,
    previewPair,
    onClickRoute,
    onHoverRoute,
  } = opts;

  const layers: ArcLayer<RouteArcDatum>[] = [];

  // 1. ALL Rival routes rendered on GPU — ZERO 450-route ultraDense truncation!
  if (showRivals || highlightedRivalId) {
    const rivalData: RouteArcDatum[] = [];
    for (let i = 0; i < rivals.length; i++) {
      const rv = rivals[i];
      const isHi = highlightedRivalId === rv.id;
      if (!isHi && !showRivals) continue;
      if (rv.bankrupt && !isHi) continue;
      const col = isHi ? parseHexRgba(rv.color, 230) : palette.rivalLine;
      const width = isHi ? 2.1 : lod.rivalLineWidth;
      const rts = rv.routes || [];
      for (let j = 0; j < rts.length; j++) {
        const rt = rts[j];
        const a = airports[rt.from];
        const b = airports[rt.to];
        if (!a || !b) continue;
        rivalData.push({
          id: `rv:${rv.id}:${rt.from}-${rt.to}:${j}`,
          fromCode: rt.from,
          toCode: rt.to,
          source: [a.lon, a.lat],
          target: [b.lon, b.lat],
          width,
          color: col,
          isPlayer: false,
          isCargo: false,
          rivalId: rv.id,
        });
      }
    }

    if (rivalData.length > 0) {
      layers.push(
        new ArcLayer<RouteArcDatum>({
          id: 'skyline-rival-arcs',
          data: rivalData,
          greatCircle: true,
          numSegments: Math.max(12, Math.floor(lod.arcSegments * 0.65)),
          getSourcePosition: (d) => d.source,
          getTargetPosition: (d) => d.target,
          getSourceColor: (d) => d.color,
          getTargetColor: (d) => d.color,
          getWidth: (d) => d.width,
          widthUnits: 'pixels',
          widthMinPixels: 0.6,
          widthMaxPixels: 3.5,
          getHeight: 0,
          pickable: false,
        }),
      );
    }
  }

  // 2. Player routes (capacity-weighted great-circle arcs)
  if (showNetwork && routes.length > 0) {
    const playerData: RouteArcDatum[] = [];
    for (let i = 0; i < routes.length; i++) {
      const rt = routes[i];
      const a = airports[rt.from];
      const b = airports[rt.to];
      if (!a || !b) continue;
      const isSelected = rt.id === selectedRouteId;
      playerData.push({
        id: rt.id,
        fromCode: rt.from,
        toCode: rt.to,
        source: [a.lon, a.lat],
        target: [b.lon, b.lat],
        width: routeStrokeWidth(rt, isSelected),
        color: routeColor(rt, layerMode, palette, isSelected),
        isPlayer: true,
        isCargo: Boolean(rt.lastDayStats?.isCargoOnly),
      });
    }

    if (playerData.length > 0) {
      layers.push(
        new ArcLayer<RouteArcDatum>({
          id: 'skyline-player-arcs',
          data: playerData,
          greatCircle: true,
          numSegments: lod.arcSegments,
          getSourcePosition: (d) => d.source,
          getTargetPosition: (d) => d.target,
          getSourceColor: (d) => d.color,
          getTargetColor: (d) => d.color,
          getWidth: (d) => d.width,
          widthUnits: 'pixels',
          widthMinPixels: 1.5,
          widthMaxPixels: 5.5,
          getHeight: 0,
          pickable: true,
          autoHighlight: true,
          onClick: (info) => {
            if (info.object && onClickRoute) onClickRoute(info.object.id);
          },
          onHover: (info) => {
            if (!onHoverRoute) return;
            onHoverRoute(info.object ? info.object.id : null, info.x, info.y);
          },
        }),
      );
    }
  }

  // 3. Elastic Route Draw Preview Arc
  if (previewPair) {
    const a = airports[previewPair.from];
    const b = airports[previewPair.to];
    if (a && b && a.code !== b.code) {
      layers.push(
        new ArcLayer<RouteArcDatum>({
          id: 'skyline-preview-arc',
          data: [
            {
              id: 'preview',
              fromCode: a.code,
              toCode: b.code,
              source: [a.lon, a.lat],
              target: [b.lon, b.lat],
              width: 3.0,
              color: palette.previewStroke,
              isPlayer: true,
              isCargo: false,
            },
          ],
          greatCircle: true,
          numSegments: lod.arcSegments,
          getSourcePosition: (d) => d.source,
          getTargetPosition: (d) => d.target,
          getSourceColor: (d) => d.color,
          getTargetColor: (d) => d.color,
          getWidth: (d) => d.width,
          widthUnits: 'pixels',
          getHeight: 0,
          pickable: false,
        }),
      );
    }
  }

  return layers;
}
