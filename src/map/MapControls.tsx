/**
 * Single collapsible Map Control Pill consolidating:
 * - Projection toggle (2D Atlas | 3D Globe)
 * - Basemap style (Light | Dark | Terrain)
 * - Layer toggles (Network, Rivals, Demand, Profit, Range, Weather, Solar)
 * - Draw Route mode toggle (Two-Tap Touch / Shift+Drag)
 * - Saved airport filter chips (All, Hubs, <1200m STOL, Unserved, My Stations)
 * - LOD tier selector (Auto | Low | Balanced | Ultra)
 * - Zoom & reset controls
 */

import React, { useState } from 'react';
import {
  CloudRain,
  Compass,
  Globe,
  Layers,
  Map as MapIcon,
  Minus,
  Plus,
  Route as RouteIcon,
  SlidersHorizontal,
  SunMedium,
  X,
} from 'lucide-react';
import {
  useMapState,
  useSimStore,
  type AirportFilterId,
  type LodMode,
  type MapLayersState,
  type MapStyleId,
} from '../store/useSimStore';

export interface MapControlsProps {
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onResetView?: () => void;
}

const STYLE_OPTIONS: ReadonlyArray<{ id: MapStyleId; labelEn: string; labelTr: string }> = [
  { id: 'light', labelEn: 'Light', labelTr: 'Açık' },
  { id: 'dark', labelEn: 'Dark', labelTr: 'Koyu' },
  { id: 'terrain', labelEn: 'Terrain', labelTr: 'Arazi' },
];

const LAYER_OPTIONS: ReadonlyArray<{
  key: keyof MapLayersState;
  labelEn: string;
  labelTr: string;
}> = [
  { key: 'network', labelEn: 'Network', labelTr: 'Ağ' },
  { key: 'rivals', labelEn: 'Rivals', labelTr: 'Rakipler' },
  { key: 'rivalTraffic', labelEn: 'Live Traffic', labelTr: 'Canlı Trafik' },
  { key: 'demand', labelEn: 'Demand', labelTr: 'Talep' },
  { key: 'hsr', labelEn: 'HSR & Catchment', labelTr: 'YHT & Çekim' },
  { key: 'airspace', labelEn: 'Airspace', labelTr: 'Hava Sahası' },
  { key: 'heatmap', labelEn: 'Profit', labelTr: 'Kâr' },
  { key: 'range', labelEn: 'Range', labelTr: 'Menzil' },
  { key: 'weather', labelEn: 'Weather', labelTr: 'Hava' },
  { key: 'solar', labelEn: 'Night', labelTr: 'Gece' },
];

const FILTER_OPTIONS: ReadonlyArray<{ id: AirportFilterId; labelEn: string; labelTr: string }> = [
  { id: 'all', labelEn: 'All', labelTr: 'Tümü' },
  { id: 'hubs', labelEn: 'Hubs', labelTr: 'Merkezler' },
  { id: 'stol', labelEn: '<1200m STOL', labelTr: '<1200m STOL' },
  { id: 'slot1', labelEn: 'Slot L1', labelTr: 'Slot S1' },
  { id: 'slot3', labelEn: 'Slot L3', labelTr: 'Slot S3' },
  { id: 'unserved', labelEn: 'Unserved', labelTr: 'Hizmetsiz' },
  { id: 'stations', labelEn: 'My Stations', labelTr: 'İstasyonlarım' },
];

const LOD_OPTIONS: ReadonlyArray<{ id: LodMode; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'low', label: 'Low' },
  { id: 'balanced', label: 'Bal' },
  { id: 'ultra', label: 'Ultra' },
];

export const MapControls: React.FC<MapControlsProps> = ({
  onZoomIn,
  onZoomOut,
  onResetView,
}) => {
  const [expanded, setExpanded] = useState(false);
  const mapState = useMapState();
  const lang = useSimStore((s) => s.lang);
  const toggleProjection = useSimStore((s) => s.toggleProjection);
  const toggleMapLayer = useSimStore((s) => s.toggleMapLayer);
  const toggleDrawMode = useSimStore((s) => s.toggleDrawMode);
  const setAirportFilter = useSimStore((s) => s.setAirportFilter);
  const setLodMode = useSimStore((s) => s.setLodMode);
  const updateMapState = useSimStore((s) => s.updateMapState);

  const isTr = lang === 'tr';

  return (
    <>
      <div className="map-controls" aria-label={isTr ? 'Harita Kontrolleri' : 'Map Controls'}>
        {/* Primary compact control pill */}
        <div className="mc-style-bar">
          <button
            type="button"
            className={`chip-btn${mapState.projection === '2d' ? ' active' : ''}`}
            onClick={() => mapState.projection !== '2d' && toggleProjection()}
            title={isTr ? '2B Mercator Atlas' : '2D Mercator Atlas'}
          >
            <MapIcon size={13} style={{ verticalAlign: 'middle', marginRight: 3 }} />
            2D
          </button>
          <button
            type="button"
            className={`chip-btn${mapState.projection === '3d' ? ' active' : ''}`}
            onClick={() => mapState.projection !== '3d' && toggleProjection()}
            title={isTr ? '3B Küre' : '3D Globe'}
          >
            <Globe size={13} style={{ verticalAlign: 'middle', marginRight: 3 }} />
            3D
          </button>
          <button
            type="button"
            className={`chip-btn${mapState.drawMode ? ' active' : ''}`}
            onClick={() => toggleDrawMode()}
            title={isTr ? 'İki dokunuşla rota çiz (D)' : 'Two-tap draw route (D)'}
          >
            <RouteIcon size={13} style={{ verticalAlign: 'middle', marginRight: 3 }} />
            {isTr ? 'Çiz' : 'Draw'}
          </button>
          <button
            type="button"
            className={`icon-btn xs${expanded ? ' active' : ''}`}
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-label={isTr ? 'Katmanlar ve ayarlar' : 'Layers and map settings'}
            title={isTr ? 'Katmanlar ve ayarlar' : 'Layers and map settings'}
            style={
              expanded
                ? { background: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--accent)' }
                : undefined
            }
          >
            {expanded ? <X size={13} /> : <Layers size={13} />}
          </button>
        </div>

        {/* Expandable consolidated panel (strictly above QuickStart & AirportCard) */}
        {expanded && (
          <div
            className="card mc-popover"
            style={{
              width: 'min(276px, calc(100vw - 24px))',
              padding: '9px 11px',
              gap: 8,
              boxShadow: 'var(--shadow-lg)',
              maxHeight: 'calc(100dvh - 150px)',
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <MapIcon size={11} /> {isTr ? 'Altlık Harita' : 'Basemap Style'}
              </span>
              <div className="seg-switch full compact">
                {STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={mapState.style === opt.id ? 'active' : undefined}
                    onClick={() => updateMapState({ style: opt.id })}
                  >
                    {isTr ? opt.labelTr : opt.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <Layers size={11} /> {isTr ? 'Katmanlar' : 'Layers'}
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {LAYER_OPTIONS.map((opt) => {
                  const active = Boolean(mapState.layers[opt.key]);
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      className={`chip-btn${active ? ' active' : ''}`}
                      onClick={() => toggleMapLayer(opt.key)}
                    >
                      {opt.key === 'weather' && (
                        <CloudRain size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                      )}
                      {opt.key === 'solar' && (
                        <SunMedium size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                      )}
                      {isTr ? opt.labelTr : opt.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <SlidersHorizontal size={11} /> {isTr ? 'Havalimanı Filtresi' : 'Airport Filter'}
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {FILTER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`chip-btn${mapState.airportFilter === opt.id ? ' active' : ''}`}
                    onClick={() => setAirportFilter(opt.id)}
                  >
                    {isTr ? opt.labelTr : opt.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="card-title">LOD / {isTr ? 'Performans' : 'Performance'}</span>
              <div className="seg-switch full compact">
                {LOD_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={mapState.lodMode === opt.id ? 'active' : undefined}
                    onClick={() => setLodMode(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom-right Zoom & Reset buttons (always clear of AirportInspector & QuickStart) */}
      <div className="mc-btns mc-btns-floating" aria-label={isTr ? 'Yakınlaştırma' : 'Zoom controls'}>
        <button
          type="button"
          className="mc-btn"
          onClick={onZoomIn}
          aria-label={isTr ? 'Yakınlaştır' : 'Zoom in'}
          title={isTr ? 'Yakınlaştır' : 'Zoom in'}
        >
          <Plus size={14} />
        </button>
        <button
          type="button"
          className="mc-btn"
          onClick={onZoomOut}
          aria-label={isTr ? 'Uzaklaştır' : 'Zoom out'}
          title={isTr ? 'Uzaklaştır' : 'Zoom out'}
        >
          <Minus size={14} />
        </button>
        <button
          type="button"
          className="mc-btn"
          onClick={onResetView}
          aria-label={isTr ? 'Ana üsse dön' : 'Reset to hub'}
          title={isTr ? 'Ana üsse dön' : 'Reset to hub'}
        >
          <Compass size={14} />
        </button>
      </div>

      {/* Live cursor coordinates (desktop pointer, anchored at bottom-right) */}
      {mapState.cursorCoords && (
        <div className="mc-coords mc-coords-floating mono">
          {mapState.cursorCoords.lat.toFixed(2)}°, {mapState.cursorCoords.lon.toFixed(2)}°
        </div>
      )}
    </>
  );
};
