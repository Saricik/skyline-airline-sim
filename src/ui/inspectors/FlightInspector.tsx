/**
 * Live Flight Telemetry Inspector card (FlightRadar24 style).
 * Displays rich telemetry fetched on-demand ONLY for the single tracked flight
 * (zero 60Hz Zustand churn).
 */

import React, { useEffect, useMemo } from 'react';
import { X } from 'lucide-react';
import { renderProfile } from '../../art/aircraftArt';
import { useSimStore, useT } from '../../store/useSimStore';
import { fmtDist } from '../../i18n/i18n';

export const FlightInspector: React.FC = () => {
  const trackedFlightId = useSimStore((s) => s.trackedFlightId);
  const trackedFlightIndex = useSimStore((s) => s.trackedFlightIndex);
  const fl = useSimStore((s) => s.trackedFlightTelemetry);
  const airline = useSimStore((s) => s.gameState?.airline);
  const trackFlight = useSimStore((s) => s.trackFlight);
  const requestFlightTelemetry = useSimStore((s) => s.requestFlightTelemetry);
  const setActiveTab = useSimStore((s) => s.setActiveTab);
  const selectRoute = useSimStore((s) => s.selectRoute);
  const lang = useSimStore((s) => s.lang);
  const theme = useSimStore((s) => s.theme);
  const t = useT();

  // Periodically refresh ONLY the single tracked flight (1 Hz)
  useEffect(() => {
    if (trackedFlightIndex === null || trackedFlightIndex < 0) return;
    const timer = window.setInterval(() => {
      requestFlightTelemetry(trackedFlightIndex);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [trackedFlightIndex, requestFlightTelemetry]);

  const profileSvg = useMemo(() => {
    if (!fl || !airline) return '';
    return renderProfile(
      fl.typeId,
      {
        primary: airline.livery.primary,
        secondary: airline.livery.secondary,
        pattern: airline.livery.pattern,
        iata: airline.iata,
      },
      { height: 52, theme },
    );
  }, [fl?.typeId, airline?.livery.primary, airline?.livery.secondary, airline?.livery.pattern, airline?.iata, theme]);

  if (!trackedFlightId || !fl) return null;

  const etaH = Math.floor((fl.etaMin || 0) / 60);
  const etaM = Math.round((fl.etaMin || 0) % 60);
  const etaTxt =
    lang === 'en'
      ? etaH > 0 ? `${etaH}h ${etaM}m` : `${etaM}m`
      : etaH > 0 ? `${etaH}sa ${etaM}dk` : `${etaM}dk`;
  const stCls =
    fl.statusKey === 'stClimbing'
      ? 'blue'
      : fl.statusKey === 'stDescending'
        ? 'amber'
        : 'green';

  return (
    <section className="flight-card" aria-label={fl.callsign}>
      <div className="ac-head">
        <div>
          <div className="ac-code">
            <span className="mono">{fl.callsign}</span>{' '}
            <span className={`tag ${stCls}`}>{t(fl.statusKey)}</span>
          </div>
          <div className="sub mono">
            {fl.reg} · {fl.typeName}
          </div>
        </div>
        <button
          type="button"
          className="icon-btn xs"
          onClick={() => trackFlight(null, null)}
          title={t('close')}
          aria-label={t('close')}
        >
          <X size={13} />
        </button>
      </div>

      {profileSvg && (
        <div
          className="ac-profile-thumb"
          // SVG is generated locally by trusted procedural AircraftArt module
          dangerouslySetInnerHTML={{ __html: profileSvg }}
        />
      )}

      <div className="fc-route mono">
        <b>{fl.from}</b>
        <span className="fc-dash" />
        <span className="muted small">{fmtDist(fl.distKm, lang)}</span>
        <span className="fc-dash" />
        <b>{fl.to}</b>
      </div>

      <div className="bar-track">
        <div
          className="bar-fill mid"
          style={{ width: `${Math.min(100, Math.max(0, fl.progress))}%` }}
        />
      </div>

      <div className="fc-grid mono">
        <div>
          <span>{t('flAlt')}</span>
          <b>FL{String(Math.round((fl.altitudeFt || 35000) / 100)).padStart(3, '0')}</b>
        </div>
        <div>
          <span>{t('flSpd')}</span>
          <b>{fl.speedKt} kt</b>
        </div>
        <div>
          <span>{fl.isFreighter ? t('cargoPayloadLbl') : t('flPax')}</span>
          <b>
            {fl.isFreighter
              ? `${fl.cargoOnboardTon || 0}/${fl.cargoTon || 0}t`
              : `${fl.paxOnboard}/${fl.seatsTotal}`}
          </b>
        </div>
        <div>
          <span>{t('flEta')}</span>
          <b>{etaTxt}</b>
        </div>
      </div>

      <div className="ac-foot">
        <span className="tag">
          {t('fidsColGate')} {fl.gate}
        </span>
        <span className="tag">
          {t('loadFactor')} {fl.lf}%
        </span>
        <button
          type="button"
          className="btn xs primary ml-auto"
          onClick={() => {
            setActiveTab('routes');
            selectRoute(fl.routeId);
          }}
        >
          {t('flTrackBtn')}
        </button>
      </div>
    </section>
  );
};
