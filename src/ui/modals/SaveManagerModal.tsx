/**
 * Multi-Slot IndexedDB Save Manager Modal:
 * - Autosave + 5 manual career slots (`slot_1`..`slot_5`)
 * - Save / Load / Delete per slot
 * - Portable `.skyline.gz` compressed Export & Import
 */

import React, { useEffect, useRef, useState } from 'react';
import { Download, FolderOpen, Save, Trash2, Upload, X } from 'lucide-react';
import { CAREER_SLOTS, type CareerSlotId, type CareerSlotMetadata } from '../../sim/persistence';
import { useSimStore, useT } from '../../store/useSimStore';
import { fmtCompactMoney } from '../../i18n/i18n';

function slotDisplayName(slotId: CareerSlotId, lang: 'en' | 'tr'): string {
  if (slotId === 'autosave') return lang === 'tr' ? 'Otomatik Kayıt' : 'Autosave';
  const num = slotId.replace('slot_', '');
  return lang === 'tr' ? `Kariyer Yuvası ${num}` : `Career Slot ${num}`;
}

export const SaveManagerModal: React.FC = () => {
  const slots = useSimStore((s) => s.slots);
  const activeSlotId = useSimStore((s) => s.activeSlotId);
  const gameState = useSimStore((s) => s.gameState);
  const saveStatus = useSimStore((s) => s.saveStatus);
  const listSlots = useSimStore((s) => s.listSlots);
  const saveSlot = useSimStore((s) => s.saveSlot);
  const loadSlot = useSimStore((s) => s.loadSlot);
  const deleteSlot = useSimStore((s) => s.deleteSlot);
  const exportSave = useSimStore((s) => s.exportSave);
  const importSave = useSimStore((s) => s.importSave);
  const closeModal = useSimStore((s) => s.closeModal);
  const toast = useSimStore((s) => s.toast);
  const lang = useSimStore((s) => s.lang);
  const t = useT();

  const [label, setLabel] = useState('');
  const [importTarget, setImportTarget] = useState<CareerSlotId>('slot_1');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    listSlots();
  }, [listSlots]);

  const byId = new Map<CareerSlotId, CareerSlotMetadata>();
  for (const s of slots) byId.set(s.slotId, s);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const bytes = await file.arrayBuffer();
      importSave(bytes, importTarget);
      toast(
        lang === 'tr'
          ? `${file.name} içe aktarılıyor...`
          : `Importing ${file.name}...`,
        'info',
      );
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to read save file', 'bad');
    }
  };

  return (
    <div className="modal-card wide-modal" role="dialog" aria-modal="true" aria-labelledby="saves-title">
      <div className="modal-head">
        <h3 id="saves-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <FolderOpen size={16} />
          {lang === 'tr' ? 'Kayıt Yöneticisi (IndexedDB)' : 'Save Manager (IndexedDB)'}
        </h3>
        <button
          type="button"
          className="icon-btn xs"
          onClick={closeModal}
          aria-label={t('close')}
        >
          <X size={13} />
        </button>
      </div>

      {gameState && (
        <div className="tpl-save-row">
          <input
            type="text"
            value={label}
            maxLength={40}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={
              lang === 'tr'
                ? 'İsteğe bağlı kayıt etiketi...'
                : 'Optional save label...'
            }
          />
          <button
            type="button"
            className="btn primary"
            onClick={() => exportSave(undefined, label.trim() || undefined)}
          >
            <Download size={13} /> .skyline.gz
          </button>
        </div>
      )}

      {saveStatus?.phase === 'error' && saveStatus.error && (
        <div className="warn-strip">{saveStatus.error.message}</div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {CAREER_SLOTS.map((slotId) => {
          const meta = byId.get(slotId);
          const isCurrent = slotId === activeSlotId;
          return (
            <div
              key={slotId}
              className="card"
              style={{
                padding: '8px 10px',
                borderColor: isCurrent ? 'var(--accent)' : undefined,
              }}
            >
              <div className="card-head" style={{ alignItems: 'center' }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <b style={{ fontSize: 12 }}>{slotDisplayName(slotId, lang)}</b>
                    {isCurrent && <span className="tag blue">ACTIVE</span>}
                    {meta?.migratedFromV3 && <span className="tag green">v3</span>}
                  </div>
                  {meta ? (
                    <div className="sub mono">
                      <b>{meta.summary.iata}</b> {meta.summary.airlineName} · {meta.summary.hubCode} ·{' '}
                      {meta.summary.year}-{String(meta.summary.month).padStart(2, '0')}-
                      {String(meta.summary.dayOfMonth).padStart(2, '0')} ·{' '}
                      {fmtCompactMoney(meta.summary.cash)} · {meta.summary.fleetCount}ac/{meta.summary.routeCount}rt
                    </div>
                  ) : (
                    <div className="sub">{lang === 'tr' ? 'Boş yuva' : 'Empty slot'}</div>
                  )}
                </div>

                <div className="row-gap" style={{ flexShrink: 0 }}>
                  {gameState && (
                    <button
                      type="button"
                      className="btn xs primary"
                      onClick={() => saveSlot(slotId, label.trim() || meta?.label || undefined)}
                      title={t('save')}
                    >
                      <Save size={12} /> {t('save')}
                    </button>
                  )}
                  {meta && (
                    <>
                      <button
                        type="button"
                        className="btn xs ok"
                        onClick={() => loadSlot(slotId)}
                      >
                        {lang === 'tr' ? 'Yükle' : 'Load'}
                      </button>
                      <button
                        type="button"
                        className="icon-btn xs"
                        onClick={() => exportSave(slotId, meta.label)}
                        title={lang === 'tr' ? 'Dışa aktar (.skyline.gz)' : 'Export (.skyline.gz)'}
                        aria-label="Export save"
                      >
                        <Download size={12} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn xs"
                        onClick={() => deleteSlot(slotId)}
                        title={lang === 'tr' ? 'Sil' : 'Delete'}
                        aria-label="Delete slot"
                        style={{ color: 'var(--red)' }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </>
                  )}
                </div>
              </div>
              {meta && (
                <div className="sub" style={{ fontSize: 10 }}>
                  {meta.label ? `"${meta.label}" · ` : ''}
                  {new Date(meta.savedAt).toLocaleString()}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Import portable save */}
      <div
        className="card"
        style={{ background: 'var(--bg-subtle)', padding: '8px 10px' }}
      >
        <div className="card-head" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <div>
            <b style={{ fontSize: 11.5 }}>
              {lang === 'tr' ? 'Kayıt İçe Aktar (.skyline.gz / .json)' : 'Import Save (.skyline.gz / .json)'}
            </b>
            <div className="sub">
              {lang === 'tr'
                ? 'Masaüstü ve telefon arasında kariyer taşıyın.'
                : 'Transfer careers between desktop and mobile.'}
            </div>
          </div>
          <div className="row-gap">
            <select
              value={importTarget}
              onChange={(e) => setImportTarget(e.target.value as CareerSlotId)}
              style={{ width: 'auto', padding: '4px 6px', fontSize: 11 }}
              aria-label="Target slot"
            >
              {CAREER_SLOTS.filter((s) => s !== 'autosave').map((s) => (
                <option key={s} value={s}>
                  {slotDisplayName(s, lang)}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn xs ghost"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={12} /> {lang === 'tr' ? 'Dosya Seç' : 'Choose File'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".gz,.json,.skyline,application/gzip,application/json"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </div>
        </div>
      </div>

      <div className="modal-foot">
        <button type="button" className="btn ghost" onClick={closeModal}>
          {t('close')}
        </button>
      </div>
    </div>
  );
};
