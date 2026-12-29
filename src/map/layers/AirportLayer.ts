/**
 * GPU ScatterplotLayer + collision-filtered TextLayer for all 5,233 LOD-tiered airports
 * with multi-chip saved airport filtering.
 */

import { CollisionFilterExtension } from '@deck.gl/extensions';
import { ScatterplotLayer, TextLayer } from '@deck.gl/layers';
import { getAirportSlotLevel } from '../../data/worldData';
import type { AirportRef } from '../../sim/types';
import type { MapPalette } from '../mapStyles';
import type { LodProfile } from '../mobileLod';

export type AirportFilterId = 'all' | 'hubs' | 'stol' | 'unserved' | 'stations' | 'slot1' | 'slot3';

export interface AirportLayerOptions {
  airports: readonly AirportRef[];
  servedCodes: ReadonlySet<string>;
  hubCode: string;
  selectedAirportCode: string | null;
  drawOriginCode: string | null;
  zoom: number;
  filter: AirportFilterId;
  palette: MapPalette;
  lod: LodProfile;
  onClickAirport?: (code: string) => void;
  onHoverAirport?: (code: string | null, x: number, y: number) => void;
}

const collisionExtension = new CollisionFilterExtension();

function passesFilter(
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

function visibleByZoom(
  ap: AirportRef,
  zoom: number,
  filter: AirportFilterId,
  servedCodes: ReadonlySet<string>,
  hubCode: string,
  selectedCode: string | null,
  drawOriginCode: string | null,
): boolean {
  if (ap.code === hubCode || ap.code === selectedCode || ap.code === drawOriginCode) return true;
  if (servedCodes.has(ap.code)) return true;
  // Explicit filters show matching airports across zoom levels
  if (filter === 'stol' || filter === 'stations' || filter === 'slot3') return true;
  const tier = ap.trafficTier || ap.tier || 1;
  if (tier >= 3) return true;
  if (tier === 2) return zoom >= 2.2;
  return zoom >= 4.2;
}

export function buildAirportLayers(
  opts: AirportLayerOptions,
): Array<ScatterplotLayer<AirportRef> | TextLayer<AirportRef>> {
  const {
    airports,
    servedCodes,
    hubCode,
    selectedAirportCode,
    drawOriginCode,
    zoom,
    filter,
    palette,
    lod,
    onClickAirport,
    onHoverAirport,
  } = opts;

  const visibleAirports: AirportRef[] = [];
  const labelAirports: AirportRef[] = [];

  for (let i = 0; i < airports.length; i++) {
    const ap = airports[i];
    if (!passesFilter(ap, filter, servedCodes, hubCode, selectedAirportCode, drawOriginCode)) {
      continue;
    }
    if (!visibleByZoom(ap, zoom, filter, servedCodes, hubCode, selectedAirportCode, drawOriginCode)) {
      continue;
    }
    visibleAirports.push(ap);

    const tier = ap.trafficTier || ap.tier || 1;
    const isSpecial =
      ap.code === hubCode ||
      ap.code === selectedAirportCode ||
      ap.code === drawOriginCode ||
      servedCodes.has(ap.code);
    const showLabel =
      isSpecial ||
      (tier >= 3 && (zoom >= 2.0 || lod.showAirportLabelsAtLowZoom)) ||
      (tier === 2 && zoom >= 4.2) ||
      (tier === 1 && zoom >= 6.0) ||
      (filter === 'stol' && zoom >= 3.5);
    if (showLabel) {
      labelAirports.push(ap);
    }
  }

  const layers: Array<ScatterplotLayer<AirportRef> | TextLayer<AirportRef>> = [];

  // Hub / origin highlight ring
  const ringAirports = visibleAirports.filter(
    (ap) => ap.code === hubCode || ap.code === selectedAirportCode || ap.code === drawOriginCode,
  );
  if (ringAirports.length > 0) {
    layers.push(
      new ScatterplotLayer<AirportRef>({
        id: 'skyline-airport-rings',
        data: ringAirports,
        getPosition: (d) => [d.lon, d.lat],
        getRadius: (d) => (d.code === hubCode ? 12 : 10),
        radiusUnits: 'pixels',
        stroked: true,
        filled: true,
        getFillColor: [palette.hubRing[0], palette.hubRing[1], palette.hubRing[2], 32],
        getLineColor: palette.hubRing,
        lineWidthMinPixels: 2,
        pickable: false,
      }),
    );
  }

  layers.push(
    new ScatterplotLayer<AirportRef>({
      id: 'skyline-airports',
      data: visibleAirports,
      getPosition: (d) => [d.lon, d.lat],
      getRadius: (d) => {
        if (d.code === hubCode || d.code === selectedAirportCode || d.code === drawOriginCode) return 6.2;
        if (servedCodes.has(d.code)) return 4.8;
        const tier = d.trafficTier || d.tier || 1;
        if (tier >= 3) return 4.0;
        if (tier === 2) return 2.9;
        return 2.1;
      },
      radiusUnits: 'pixels',
      radiusMinPixels: 2,
      radiusMaxPixels: 9,
      stroked: true,
      getLineColor: palette.apStroke,
      lineWidthMinPixels: 0.75,
      getFillColor: (d) => {
        if (d.code === selectedAirportCode || d.code === drawOriginCode) return palette.apSelected;
        if (d.code === hubCode) return palette.hubRing;
        if (servedCodes.has(d.code)) return palette.apServed;
        const tier = d.trafficTier || d.tier || 1;
        if (tier >= 3) return palette.apHigh;
        if (tier === 2) return palette.apMid;
        return palette.apLow;
      },
      pickable: true,
      autoHighlight: true,
      onClick: (info) => {
        if (info.object && onClickAirport) onClickAirport(info.object.code);
      },
      onHover: (info) => {
        if (!onHoverAirport) return;
        onHoverAirport(info.object ? info.object.code : null, info.x, info.y);
      },
    }),
  );

  if (labelAirports.length > 0) {
    layers.push(
      new TextLayer<AirportRef>({
        id: 'skyline-airport-labels',
        data: labelAirports,
        getPosition: (d) => [d.lon, d.lat],
        getText: (d) => d.code,
        getSize: (d) =>
          d.code === hubCode || d.code === selectedAirportCode || d.code === drawOriginCode ? 12 : 10,
        getColor: (d) => {
          if (d.code === selectedAirportCode || d.code === drawOriginCode) return palette.labelSel;
          if (d.code === hubCode) return palette.labelHome;
          return palette.labelText;
        },
        getPixelOffset: [0, -11],
        getTextAnchor: 'middle',
        getAlignmentBaseline: 'bottom',
        fontFamily: 'Segoe UI, Inter, system-ui, sans-serif',
        fontWeight: 700,
        outlineWidth: 2,
        outlineColor: palette.labelHalo,
        pickable: false,
        extensions: [collisionExtension],
        // Higher priority wins label collision decluttering in dense metro clusters (IST/SAW, LHR/LGW/STN)
        getCollisionPriority: (d: AirportRef) => {
          if (d.code === hubCode || d.code === selectedAirportCode || d.code === drawOriginCode) return 100;
          if (servedCodes.has(d.code)) return 80;
          return (d.trafficTier || d.tier || 1) * 20 + Math.min(15, d.annualPaxM || 0);
        },
        collisionGroup: 'airport-labels',
        collisionTestProps: { sizeScale: 1.1 },
      } as ConstructorParameters<typeof TextLayer<AirportRef>>[0]),
    );
  }

  return layers;
}
