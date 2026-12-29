/**
 * GPU IconLayer rendering live Tier-1/2/3 global AI rival traffic directly from
 * the Worker's transferable RIVAL_FLIGHT_BUFFER (stride = 6:
 * [lon, lat, bearingDeg, progress, carrierTier, isCargo]).
 *
 * Bypasses React & Zustand completely (Invariant 1) and enforces Mobile Auto-LOD
 * caps (low: 250, balanced: 800, ultra: 2000).
 */

import { IconLayer } from '@deck.gl/layers';
import { RIVAL_FLIGHT_BUFFER_STRIDE } from '../../sim/ecosystem';
import type { MapPalette } from '../mapStyles';
import type { LodProfile } from '../mobileLod';

export interface RivalFlightBufferView {
  buffer: Float32Array;
  count: number;
  version: number;
}

export interface RivalTrafficLayerOptions {
  data: RivalFlightBufferView;
  palette: MapPalette;
  lod: LodProfile;
  theme: 'light' | 'dark';
}

const RIVAL_ICON_MAPPING = {
  plane: { x: 0, y: 0, width: 48, height: 48, anchorX: 24, anchorY: 24, mask: true },
};

let cachedRivalAtlasUrl: string | null = null;

function getRivalPlaneIconAtlas(): string {
  if (typeof document === 'undefined') return '';
  if (cachedRivalAtlasUrl) return cachedRivalAtlasUrl;
  const canvas = document.createElement('canvas');
  canvas.width = 48;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.translate(24, 24);
    ctx.scale(1.8, 1.8);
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
  cachedRivalAtlasUrl = canvas.toDataURL('image/png');
  return cachedRivalAtlasUrl;
}

class RivalAttributeScratch {
  public positions = new Float32Array(0);
  public angles = new Float32Array(0);
  public colors = new Uint8Array(0);
  public sizes = new Float32Array(0);

  public ensure(count: number): void {
    if (this.positions.length < count * 2) {
      const cap = Math.max(count, Math.ceil(this.positions.length * 0.75) + 128);
      this.positions = new Float32Array(cap * 2);
      this.angles = new Float32Array(cap);
      this.colors = new Uint8Array(cap * 4);
      this.sizes = new Float32Array(cap);
    }
  }
}

const rivalScratch = new RivalAttributeScratch();

export function buildRivalTrafficLayer(opts: RivalTrafficLayerOptions): IconLayer | null {
  const { data, lod, theme } = opts;
  const available = Math.min(data.count, Math.floor(data.buffer.length / RIVAL_FLIGHT_BUFFER_STRIDE));
  const count = Math.min(available, lod.maxAmbientRivalPlanes);
  if (count <= 0) return null;

  rivalScratch.ensure(count);
  const buf = data.buffer;
  const pos = rivalScratch.positions;
  const ang = rivalScratch.angles;
  const col = rivalScratch.colors;
  const siz = rivalScratch.sizes;

  const isDark = theme === 'dark';

  for (let i = 0; i < count; i++) {
    const base = i * RIVAL_FLIGHT_BUFFER_STRIDE;
    const lon = buf[base];
    const lat = buf[base + 1];
    const bearingDeg = buf[base + 2];
    const tier = Math.round(buf[base + 4]);
    const isCargo = buf[base + 5] > 0.5;

    pos[i * 2] = lon;
    pos[i * 2 + 1] = lat;
    ang[i] = ((360 - bearingDeg) % 360 + 360) % 360;

    const cb = i * 4;
    if (isCargo) {
      col[cb] = isDark ? 229 : 180;
      col[cb + 1] = isDark ? 164 : 105;
      col[cb + 2] = isDark ? 68 : 14;
      col[cb + 3] = 150;
      siz[i] = 11;
    } else if (tier <= 1) {
      // Tier-1 Majors
      col[cb] = isDark ? 148 : 71;
      col[cb + 1] = isDark ? 163 : 85;
      col[cb + 2] = isDark ? 184 : 105;
      col[cb + 3] = 145;
      siz[i] = 11;
    } else if (tier === 2) {
      // Tier-2 Domestic Feeders
      col[cb] = isDark ? 120 : 59;
      col[cb + 1] = isDark ? 172 : 114;
      col[cb + 2] = isDark ? 204 : 148;
      col[cb + 3] = 125;
      siz[i] = 9;
    } else {
      // Tier-3 Commuter / STOL
      col[cb] = isDark ? 115 : 88;
      col[cb + 1] = isDark ? 185 : 135;
      col[cb + 2] = isDark ? 165 : 122;
      col[cb + 3] = 115;
      siz[i] = 8;
    }
  }

  return new IconLayer({
    id: 'skyline-rival-traffic',
    data: {
      length: count,
      attributes: {
        getPosition: { value: pos, size: 2 },
        getAngle: { value: ang, size: 1 },
        getColor: { value: col, size: 4 },
        getSize: { value: siz, size: 1 },
      },
    },
    iconAtlas: getRivalPlaneIconAtlas(),
    iconMapping: RIVAL_ICON_MAPPING,
    getIcon: () => 'plane',
    sizeUnits: 'pixels',
    sizeMinPixels: 7,
    sizeMaxPixels: 16,
    billboard: false,
    pickable: false,
    updateTriggers: {
      getPosition: data.version,
      getAngle: data.version,
      getColor: data.version,
      getSize: data.version,
    },
  });
}
