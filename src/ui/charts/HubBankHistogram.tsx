/**
 * Crisp 110px SVG 24-Hour Hub Bank & Slot Chart.
 * - Upper bars: Hourly Arrivals (UTC 00..23)
 * - Mirrored lower bars: Hourly Departures (UTC 00..23)
 * - Shaded MCT connection windows (hours with balanced peak arrivals followed by departures)
 * - Horizontal Level-3 Slot / Contact-Gate capacity threshold line
 */

import React, { useMemo } from 'react';
import { useSimStore } from '../../store/useSimStore';

export interface HubBankHistogramProps {
  airportCode?: string;
  hourlyArrivals?: readonly number[];
  hourlyDepartures?: readonly number[];
  hourlySlotCap?: number;
  playerSlotsHeld?: readonly number[];
  slotLevel?: 1 | 2 | 3;
  height?: number;
}

const DEFAULT_ZERO_24: readonly number[] = Array(24).fill(0);

export const HubBankHistogram: React.FC<HubBankHistogramProps> = React.memo(
  ({
    airportCode,
    hourlyArrivals,
    hourlyDepartures,
    hourlySlotCap,
    playerSlotsHeld,
    slotLevel,
    height = 110,
  }) => {
    const lang = useSimStore((s) => s.lang);
    const inspection = useSimStore((s) => s.airportInspection);
    const isTr = lang === 'tr';

    const useData =
      hourlyArrivals && hourlyDepartures
        ? {
            arr: hourlyArrivals,
            dep: hourlyDepartures,
            cap: Math.max(1, hourlySlotCap ?? 20),
            held: playerSlotsHeld ?? DEFAULT_ZERO_24,
            level: slotLevel ?? 1,
            code: airportCode ?? inspection?.airportCode ?? '',
          }
        : inspection?.data
          ? {
              arr: inspection.data.hourlyArrivals,
              dep: inspection.data.hourlyDepartures,
              cap: Math.max(1, inspection.data.hourlySlotCap || 20),
              held: inspection.data.playerSlotsHeld,
              level: inspection.data.slotLevel,
              code: inspection.data.airportCode,
            }
          : {
              arr: DEFAULT_ZERO_24,
              dep: DEFAULT_ZERO_24,
              cap: 20,
              held: DEFAULT_ZERO_24,
              level: 1 as const,
              code: airportCode ?? '',
            };

    const { maxVal, mctHours } = useMemo(() => {
      let m = useData.cap;
      for (let h = 0; h < 24; h++) {
        m = Math.max(m, useData.arr[h] || 0, useData.dep[h] || 0);
      }
      // Identify peak MCT connection windows (arrival bank followed by departure bank)
      const avg =
        useData.arr.reduce((sum, v) => sum + (v || 0), 0) / 24;
      const threshold = Math.max(2, avg * 1.15);
      const windows: number[] = [];
      for (let h = 0; h < 24; h++) {
        const prevArr = useData.arr[(h + 23) % 24] || 0;
        const curDep = useData.dep[h] || 0;
        const curArr = useData.arr[h] || 0;
        if ((prevArr >= threshold || curArr >= threshold) && curDep >= threshold) {
          windows.push(h);
        }
      }
      return { maxVal: Math.max(1, Math.ceil(m * 1.12)), mctHours: windows };
    }, [useData.arr, useData.dep, useData.cap]);

    const W = 480;
    const H = height;
    const midY = Math.round(H * 0.48);
    const padX = 24;
    const plotW = W - padX - 8;
    const halfPlotH = midY - 14;
    const slotW = plotW / 24;
    const barW = Math.max(6, slotW - 3);
    const capOffset = (useData.cap / maxVal) * halfPlotH;

    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 3,
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border)',
          borderRadius: 4,
          padding: '6px 8px',
        }}
      >
        <div className="lf-row small" style={{ fontSize: 10 }}>
          <b style={{ color: 'var(--text)' }}>
            {useData.code ? `${useData.code} · ` : ''}
            {isTr ? '24s Hub Bank & Slot Profili' : '24h Hub Bank & Slot Profile'}
          </b>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span className="tag mono" style={{ fontSize: 9 }}>
              L{useData.level} · {useData.cap}/h
            </span>
            <span className="muted" style={{ fontSize: 9.2 }}>
              <i style={{ display: 'inline-block', width: 7, height: 7, background: 'var(--green)', borderRadius: 1, marginRight: 2 }} />
              ARR
            </span>
            <span className="muted" style={{ fontSize: 9.2 }}>
              <i style={{ display: 'inline-block', width: 7, height: 7, background: 'var(--accent)', borderRadius: 1, marginRight: 2 }} />
              DEP
            </span>
          </span>
        </div>

        <svg
          viewBox={`0 0 ${W} ${H}`}
          style={{ width: '100%', height: H, display: 'block' }}
          role="img"
          aria-label={`24 hour arrivals and departures histogram for ${useData.code}`}
        >
          {/* Shaded MCT connection windows */}
          {mctHours.map((h) => (
            <rect
              key={`mct-${h}`}
              x={padX + h * slotW}
              y={10}
              width={slotW}
              height={H - 22}
              fill="rgba(217, 119, 6, 0.14)"
            />
          ))}

          {/* Capacity threshold lines (upper ARR & lower DEP) */}
          <line
            x1={padX}
            y1={midY - capOffset}
            x2={W - 8}
            y2={midY - capOffset}
            stroke="var(--red)"
            strokeWidth={0.85}
            strokeDasharray="3 3"
            opacity={0.75}
          />
          <line
            x1={padX}
            y1={midY + capOffset}
            x2={W - 8}
            y2={midY + capOffset}
            stroke="var(--red)"
            strokeWidth={0.85}
            strokeDasharray="3 3"
            opacity={0.75}
          />

          {/* Center axis */}
          <line
            x1={padX}
            y1={midY}
            x2={W - 8}
            y2={midY}
            stroke="var(--border-strong)"
            strokeWidth={1}
          />

          {/* Left side axis labels */}
          <text x={2} y={midY - 5} fontSize={8} fill="var(--text-muted)">
            ARR
          </text>
          <text x={2} y={midY + 11} fontSize={8} fill="var(--text-muted)">
            DEP
          </text>

          {/* 24 hourly bars */}
          {Array.from({ length: 24 }, (_, h) => {
            const arr = useData.arr[h] || 0;
            const dep = useData.dep[h] || 0;
            const held = useData.held[h] || 0;
            const x = padX + h * slotW + 1.5;
            const arrH = Math.max(arr > 0 ? 1.5 : 0, (arr / maxVal) * halfPlotH);
            const depH = Math.max(dep > 0 ? 1.5 : 0, (dep / maxVal) * halfPlotH);
            const arrOver = arr > useData.cap;
            const depOver = dep > useData.cap;

            return (
              <g key={h}>
                <title>
                  {`${String(h).padStart(2, '0')}:00 UTC — ARR ${arr}, DEP ${dep}${held > 0 ? `, Slots held: ${held}` : ''} (Cap ${useData.cap}/h)`}
                </title>
                <rect
                  x={x}
                  y={midY - arrH}
                  width={barW}
                  height={arrH}
                  rx={1}
                  fill={arrOver ? 'var(--red)' : 'var(--green)'}
                  opacity={0.88}
                />
                <rect
                  x={x}
                  y={midY}
                  width={barW}
                  height={depH}
                  rx={1}
                  fill={depOver ? 'var(--red)' : 'var(--accent)'}
                  opacity={0.88}
                />
                {held > 0 && (
                  <circle
                    cx={x + barW / 2}
                    cy={midY}
                    r={2}
                    fill="var(--amber)"
                  />
                )}
                {h % 3 === 0 && (
                  <text
                    x={x + barW / 2}
                    y={H - 2}
                    textAnchor="middle"
                    fontSize={8}
                    fill="var(--text-muted)"
                    fontFamily="Consolas, monospace"
                  >
                    {String(h).padStart(2, '0')}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    );
  },
);

HubBankHistogram.displayName = 'HubBankHistogram';
