import { useEffect } from 'react';
import {
  Building2,
  MapPin,
  Plane,
  Route as RouteIcon,
  Shield,
  Star,
  TrendingDown,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { AIRPORT_MAP } from '../../data';
import { fmtCompactMoney, fmtDist, fmtNum } from '../../i18n/i18n';
import { useAirlineDossier, useSimStore, useT } from '../../store/useSimStore';

export interface AirlineDossierModalProps {
  payload?: Record<string, unknown>;
  onClose: () => void;
}

const STRATEGY_LABELS: Record<string, { tr: string; en: string }> = {
  hub_connector: { tr: 'Hub Taşıyıcı', en: 'Hub Connector' },
  full_service: { tr: 'Tam Hizmet (FSC)', en: 'Full Service' },
  lcc: { tr: 'Düşük Bütçeli (LCC)', en: 'Low-Cost Carrier' },
  ulcc: { tr: 'Ultra Düşük (ULCC)', en: 'Ultra Low-Cost' },
  regional: { tr: 'Bölgesel Besleyici', en: 'Regional Feeder' },
  cargo: { tr: 'Kargo Taşıyıcı', en: 'Cargo Operator' },
  charter: { tr: 'Tatil / Charter', en: 'Leisure / Charter' },
  leisure: { tr: 'Tatil Taşıyıcı', en: 'Leisure Carrier' },
  flag: { tr: 'Bayrak Taşıyıcı', en: 'Flag Carrier' },
};

export function AirlineDossierModal({ payload, onClose }: AirlineDossierModalProps) {
  const t = useT();
  const lang = useSimStore((s) => s.lang);
  const isTr = lang === 'tr';
  const requestAirlineDossier = useSimStore((s) => s.requestAirlineDossier);
  const requestMapFocus = useSimStore((s) => s.requestMapFocus);
  const dossierSlice = useAirlineDossier();

  const rivalId = typeof payload?.rivalId === 'string' ? payload.rivalId : '';

  useEffect(() => {
    if (rivalId) {
      requestAirlineDossier(rivalId);
    }
  }, [rivalId, requestAirlineDossier]);

  const isLoading = !dossierSlice || dossierSlice.rivalId !== rivalId || dossierSlice.loading;
  const dossier = dossierSlice && dossierSlice.rivalId === rivalId ? dossierSlice.data : null;

  const handleFocusMap = () => {
    if (!dossier) return;
    requestMapFocus({ code: dossier.homeHub, zoom: 2.6 });
    onClose();
  };

  const stratMeta = dossier
    ? STRATEGY_LABELS[dossier.strategy.toLowerCase()] ?? {
        tr: dossier.strategy,
        en: dossier.strategy,
      }
    : null;

  const hubAp = dossier ? AIRPORT_MAP[dossier.homeHub] : undefined;

  return (
    <div className="modal-card wide-modal" style={{ maxWidth: 820, maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
      <div className="modal-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flexWrap: 'wrap' }}>
          {dossier && (
            <span
              className="mono"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 34,
                height: 34,
                borderRadius: 7,
                background: dossier.primaryColor || '#334155',
                color: '#fff',
                fontWeight: 900,
                fontSize: 12,
                letterSpacing: 0.4,
                flexShrink: 0,
              }}
            >
              {dossier.iata}
            </span>
          )}
          <div style={{ minWidth: 0 }}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span>{dossier ? dossier.name : t('airlineDossier')}</span>
              {dossier && (
                <>
                  <span className="tag blue mono">T{dossier.tier}</span>
                  {stratMeta && (
                    <span className="tag">{isTr ? stratMeta.tr : stratMeta.en}</span>
                  )}
                  {dossier.bankrupt && (
                    <span className="tag low">{t('rivalBankruptBadge')}</span>
                  )}
                </>
              )}
            </h3>
            {dossier && (
              <div className="small muted mono" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span>
                  <Building2 size={11} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 3 }} />
                  {t('dossierHq')}: <b>{dossier.homeHub}</b>
                  {hubAp ? ` (${hubAp.city})` : ''}
                </span>
                {dossier.allianceName && (
                  <span className="tag green" style={{ fontSize: 9 }}>
                    <Shield size={9} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 2 }} />
                    {dossier.allianceName}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} title={t('close')} aria-label={t('close')}>
          <X size={16} />
        </button>
      </div>

      <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, paddingRight: 2 }}>
        {isLoading ? (
          <div className="muted small" style={{ textAlign: 'center', padding: 32 }}>
            {isTr ? 'Havayolu istihbarat dosyası yükleniyor…' : 'Loading airline intelligence dossier…'}
          </div>
        ) : !dossier ? (
          <div className="muted small" style={{ textAlign: 'center', padding: 32 }}>
            {isTr ? 'Bu havayolu için dosya bulunamadı.' : 'Dossier not found for this airline.'}
          </div>
        ) : (
          <>
            {/* Financial & KPI strip */}
            <div
              className="skip-kpi-grid mono"
              style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 6 }}
            >
              <div className="kpi">
                <span className="lbl">{isTr ? 'Haftalık Gelir' : 'Weekly Rev'}</span>
                <b>{fmtCompactMoney(dossier.weeklyRev)}</b>
              </div>
              <div className="kpi">
                <span className="lbl">{isTr ? 'Haftalık Kâr' : 'Weekly Profit'}</span>
                <b className={dossier.weeklyProfit >= 0 ? 'pos' : 'neg'}>
                  {dossier.weeklyProfit >= 0 ? <TrendingUp size={11} style={{ display: 'inline', marginRight: 2 }} /> : <TrendingDown size={11} style={{ display: 'inline', marginRight: 2 }} />}
                  {fmtCompactMoney(dossier.weeklyProfit)}
                </b>
              </div>
              <div className="kpi">
                <span className="lbl">{isTr ? 'Tahmini Nakit' : 'Est. Cash'}</span>
                <b>{fmtCompactMoney(dossier.estimatedCash)}</b>
              </div>
              <div className="kpi">
                <span className="lbl">{isTr ? 'Hub Pazar Payı' : 'Hub Share'}</span>
                <b>{dossier.hubMarketSharePct.toFixed(1)}%</b>
              </div>
              <div className="kpi">
                <span className="lbl">{isTr ? 'Ort. Fiyat Endeksi' : 'Avg Price Index'}</span>
                <b>{Math.round(dossier.avgPriceIndex * 100)}</b>
              </div>
              <div className="kpi">
                <span className="lbl">{isTr ? 'Kalite Puanı' : 'Rating'}</span>
                <b className="amber-txt">
                  <Star size={11} fill="currentColor" style={{ display: 'inline', marginRight: 2 }} />
                  {dossier.quality.toFixed(1)}
                </b>
              </div>
            </div>

            {/* Focus Cities & Alliance Summary */}
            <div className="card" style={{ padding: '8px 10px', gap: 5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                <div className="small" style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                  <Users size={13} className="muted" />
                  <span className="muted">{t('dossierAlliances')}:</span>
                  <b>{dossier.allianceName ?? (isTr ? 'Bağımsız' : 'Independent')}</b>
                </div>
                <div className="small mono" style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                  <span className="muted">{isTr ? 'Çakışan Hat:' : 'Direct Overlap:'}</span>
                  <span className={`tag ${dossier.overlapRoutesCount > 0 ? 'low' : 'green'}`}>
                    {dossier.overlapRoutesCount}
                  </span>
                </div>
              </div>
              {dossier.focusCities.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                  <span className="small muted">{isTr ? 'Odak Şehirler:' : 'Focus Cities:'}</span>
                  {dossier.focusCities.map((fc) => (
                    <span key={fc} className="tag mono">
                      {fc}
                      {AIRPORT_MAP[fc]?.city ? ` · ${AIRPORT_MAP[fc].city}` : ''}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
              {/* Physical Fleet Breakdown */}
              <div className="card" style={{ padding: '9px 10px', gap: 6 }}>
                <div className="card-head">
                  <div className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Plane size={13} />
                    <span>{t('fleetBreakdown')}</span>
                  </div>
                  <span className="tag blue mono">{fmtNum(dossier.fleetCount)}</span>
                </div>
                {dossier.fleetBreakdown.length === 0 ? (
                  <div className="muted small">{isTr ? 'Aktif filo verisi yok.' : 'No fleet breakdown available.'}</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 230, overflowY: 'auto' }}>
                    {dossier.fleetBreakdown.map((fb) => {
                      const pct = dossier.fleetCount > 0 ? Math.min(100, Math.round((fb.count / dossier.fleetCount) * 100)) : 0;
                      return (
                        <div key={fb.typeId} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <div className="lf-row small">
                            <span>{fb.name}</span>
                            <b className="mono">{fb.count} ({pct}%)</b>
                          </div>
                          <div className="bar-track" style={{ height: 5 }}>
                            <div className="bar-fill good" style={{ width: `${pct}%`, background: dossier.primaryColor || undefined }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Top Routes & Frequencies */}
              <div className="card" style={{ padding: '9px 10px', gap: 6 }}>
                <div className="card-head">
                  <div className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <RouteIcon size={13} />
                    <span>{t('topRoutes')}</span>
                  </div>
                  <span className="tag mono">{fmtNum(dossier.routeCount)}</span>
                </div>
                {dossier.topRoutes.length === 0 ? (
                  <div className="muted small">{isTr ? 'Rota verisi bulunamadı.' : 'No routes available.'}</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 230, overflowY: 'auto' }}>
                    {dossier.topRoutes.map((rt, idx) => (
                      <div
                        key={`${rt.from}_${rt.to}_${idx}`}
                        className="ops-subrow mono"
                        style={{
                          borderLeft: rt.competesWithPlayer ? '3px solid var(--red)' : '3px solid transparent',
                          background: rt.competesWithPlayer ? 'rgba(184, 50, 50, 0.08)' : undefined,
                          padding: '4px 6px',
                          borderRadius: 4,
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <b>{rt.from} ↔ {rt.to}</b>
                          {rt.competesWithPlayer && (
                            <span className="tag low" style={{ fontSize: 8.5, padding: '0 4px' }}>
                              {t('playerOverlap')}
                            </span>
                          )}
                        </span>
                        <span className="muted">{fmtDist(rt.distKm, lang)}</span>
                        <span><b>{rt.freq}x</b>/{isTr ? 'g' : 'd'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      <div className="modal-foot" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        {dossier ? (
          <button type="button" className="btn ghost" onClick={handleFocusMap}>
            <MapPin size={13} />
            <span>{isTr ? 'Haritada Odakla' : 'Focus on Map'}</span>
          </button>
        ) : (
          <span />
        )}
        <button type="button" className="btn primary" onClick={onClose}>
          {t('close')}
        </button>
      </div>
    </div>
  );
}

export default AirlineDossierModal;
