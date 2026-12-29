/**
 * Zero-allocation binary IconLayer fed DIRECTLY by the Web Worker's Float32Array
 * flight telemetry buffer (FLIGHT_BUFFER_STRIDE = 6: [lon, lat, bearingDeg, progress, flightIndex, isCargo]).
 * Bypasses React & Zustand completely at 30-60 Hz (Invariant 1).
 */

import { IconLayer } from '@deck.gl/layers';
import { FLIGHT_BUFFER_STRIDE } from '../../sim/telemetry';
import type { MapPalette } from '../mapStyles';

export interface LiveFlightBufferView {
  buffer: Float32Array;
  count: number;
  version: number;
}

export interface LiveFlightLayerOptions {
  data: LiveFlightBufferView;
  palette: MapPalette;
  trackedFlightIndex?: number | null;
  onClickFlightIndex?: (flightIndex: number) => void;
  onHoverFlightIndex?: (flightIndex: number | null, x: number, y: number) => void;
}

const ICON_MAPPING = {
  plane: { x: 0, y: 0, width: 64, height: 64, anchorX: 32, anchorY: 32, mask: true },
};

let cachedAtlasUrl: string | null = null;

function getPlaneIconAtlas(): string {
  if (typeof document === 'undefined') return '';
  if (cachedAtlasUrl) return cachedAtlasUrl;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Crisp white airplane mask pointing straight north (0 deg) so compass bearing aligns naturally
    ctx.translate(32, 32);
    ctx.scale(2.4, 2.4);
    ctx.translate(-11.5, -12);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(21, 16);
    ctx.lineTo(21, 14);
    ctx.lineTo(13, 9);
    ctx.lineTo(13, 3.5);
    ctx.arc(11.5, 3.5, 1.5, 0, Math.PI, true);
    ctx.lineTo(10, 9);
    ctx.lineTo(2, 14);
    ctx.lineTo(2, 16);
    ctx.lineTo(10, 13.5);
    ctx.lineTo(10, 19);
    ctx.lineTo(8, 20.5);
    ctx.lineTo(8, 22);
    ctx.lineTo(11.5, 21);
    ctx.lineTo(15, 22);
    ctx.lineTo(15, 20.5);
    ctx.lineTo(13, 19);
    ctx.lineTo(13, 13.5);
    ctx.closePath();
    ctx.fill();
  }
  cachedAtlasUrl = canvas.toDataURL('image/png');
  return cachedAtlasUrl;
}

/** Reusable typed-array scratchpad so zero JS objects are allocated per animation frame. */
class FlightAttributeScratch {
  public positions = new Float32Array(0);
  public angles = new Float32Array(0);
  public colors = new Uint8Array(0);
  public sizes = new Float32Array(0);

  public ensure(count: number): void {
    if (this.positions.length < count * 2) {
      const cap = Math.max(count, Math.ceil(this.positions.length * 0.75) + 64);
      this.positions = new Float32Array(cap * 2);
      this.angles = new Float32Array(cap);
      this.colors = new Uint8Array(cap * 4);
      this.sizes = new Float32Array(cap);
    }
  }
}

const scratch = new FlightAttributeScratch();

export function buildLiveFlightLayer(opts: LiveFlightLayerOptions): IconLayer | null {
  const { data, palette, trackedFlightIndex, onClickFlightIndex, onHoverFlightIndex } = opts;
  const count = Math.min(data.count, Math.floor(data.buffer.length / FLIGHT_BUFFER_STRIDE));
  if (count <= 0) return null;

  scratch.ensure(count);
  const buf = data.buffer;
  const pos = scratch.positions;
  const ang = scratch.angles;
  const col = scratch.colors;
  const siz = scratch.sizes;

  const paxCol = palette.planeFill;
  const cargoCol = palette.cargoPlaneFill;

  for (let i = 0; i < count; i++) {
    const base = i * FLIGHT_BUFFER_STRIDE;
    const lon = buf[base];
    const lat = buf[base + 1];
    const bearingDeg = buf[base + 2];
    const flightIdx = buf[base + 4];
    const isCargo = buf[base + 5] > 0.5;

    pos[i * 2] = lon;
    pos[i * 2 + 1] = lat;
    // deck.gl IconLayer rotates counter-clockwise; compass bearing is clockwise from North
    ang[i] = ((360 - bearingDeg) % 360 + 360) % 360;

    const isTracked = trackedFlightIndex !== null && trackedFlightIndex !== undefined && Math.round(flightIdx) === trackedFlightIndex;
    const c = isCargo ? cargoCol : paxCol;
    const cb = i * 4;
    col[cb] = c[0];
    col[cb + 1] = c[1];
    col[cb + 2] = c[2];
    col[cb + 3] = isTracked ? 255 : c[3];
    siz[i] = isTracked ? 24 : 16;
  }

  return new IconLayer({
    id: 'skyline-live-flights',
    data: {
      length: count,
      attributes: {
        getPosition: { value: pos, size: 2 },
        getAngle: { value: ang, size: 1 },
        getColor: { value: col, size: 4 },
        getSize: { value: siz, size: 1 },
      },
    },
    iconAtlas: getPlaneIconAtlas(),
    iconMapping: ICON_MAPPING,
    getIcon: () => 'plane',
    sizeUnits: 'pixels',
    sizeMinPixels: 12,
    sizeMaxPixels: 28,
    billboard: false,
    pickable: true,
    updateTriggers: {
      getPosition: data.version,
      getAngle: data.version,
      getColor: data.version,
      getSize: data.version,
    },
    onClick: (info) => {
      if (info.index >= 0 && info.index < count && onClickFlightIndex) {
        const flightIdx = Math.round(buf[info.index * FLIGHT_BUFFER_STRIDE + 4]);
        onClickFlightIndex(flightIdx);
      }
    },
    onHover: (info) => {
      if (!onHoverFlightIndex) return;
      if (info.index >= 0 && info.index < count) {
        const flightIdx = Math.round(buf[info.index * FLIGHT_BUFFER_STRIDE + 4]);
        onHoverFlightIndex(flightIdx, info.x, info.y);
      } else {
        onHoverFlightIndex(null, info.x, info.y);
      }
    },
  });
}
