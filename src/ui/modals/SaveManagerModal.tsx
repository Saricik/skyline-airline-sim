/**
 * Multi-Slot IndexedDB Save Manager & Browser JSON Mod Pack Loader Modal:
 * Tab 1 — Saves: Autosave + 5 manual career slots (`slot_1`..`slot_5`) + `.skyline.gz` Export/Import
 * Tab 2 — Mods: Zero-backend JSON Mod Pack Loader (`skyline_mods` IDB) with runtime schema validation,
 *               Enable/Disable toggles, and Delete controls.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FolderOpen, Package, Save, Trash2, Upload, X } from 'lucide-react';
import { CAREER_SLOTS, type CareerSlotId, type CareerSlotMetadata } from '../../sim/persistence';
import {
  deleteModPack,
  listModPacks,
  saveModPack,
  setModPackEnabled,
  validateModManifest,
  type StoredModRecord,
} from '../../mods/modLoader';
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
  const isTr = lang === 'tr';

  const [tab, setTab] = useState<'saves' | 'mods'>('saves');
  const [label, setLabel] = useState('');
  const [importTarget, setImportTarget] = useState<CareerSlotId>('slot_1');
  const [mods, setMods] = useState<StoredModRecord[]>([]);
  const [modErrors, setModErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const modFileInputRef = useRef<HTMLInputElement | null>(null);

  const refreshMods = useCallback(async () => {
    try {
      const list = await listModPacks();
      setMods(list);
    } catch {
      setMods([]);
    }
  }, []);

  useEffect(() => {
    listSlots();
    void refreshMods();
  }, [listSlots, refreshMods]);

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
        isTr
          ? `${file.name} içe aktarılıyor...`
          : `Importing ${file.name}...`,
        'info',
      );
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to read save file', 'bad');
    }
  };

  const handleModFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setModErrors([]);
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const checked = validateModManifest(parsed);
      if (!checked.ok || !checked.manifest) {
        setModErrors(checked.errors);
        toast(isTr ? 'Mod paketi doğrulaması başarısız.' : 'Mod pack validation failed.', 'bad');
        return;
      }
      await saveModPack(checked.manifest, true);
      await refreshMods();
      toast(
        isTr
          ? `Mod yüklendi: ${checked.manifest.name}`
          : `Mod installed: ${checked.manifest.name}`,
        'ok',
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid JSON file';
      setModErrors([msg]);
      toast(msg, 'bad');
    }
  };

  const handleToggleMod = async (rec: StoredModRecord) => {
    try {
      await setModPackEnabled(rec.id, !rec.enabled);
      await refreshMods();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Mod toggle failed', 'bad');
    }
  };

  const handleDeleteMod = async (id: string) => {
    try {
      await deleteModPack(id);
      await refreshMods();
      toast(isTr ? 'Mod paketi silindi.' : 'Mod pack deleted.', 'info');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Mod delete failed', 'bad');
    }
  };

  return (
    <div className="modal-card wide-modal" role="dialog" aria-modal="true" aria-labelledby="saves-title">
      <div className="modal-head">
        <h3 id="saves-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {tab === 'saves' ? <FolderOpen size={16} /> : <Package size={16} />}
          {tab === 'saves'
            ? isTr ? 'Kayıt Yöneticisi (IndexedDB)' : 'Save Manager (IndexedDB)'
            : isTr ? 'JSON Mod Paket Yöneticisi' : 'JSON Mod Pack Loader'}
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

      <div className="seg-switch full">
        <button
          type="button"
          className={tab === 'saves' ? 'active' : ''}
          onClick={() => setTab('saves')}
        >
          <FolderOpen size={12} /> {isTr ? 'Kayıt Yuvaları' : 'Career Saves'}
        </button>
        <button
          type="button"
          className={tab === 'mods' ? 'active' : ''}
          onClick={() => {
            setTab('mods');
            void refreshMods();
          }}
        >
          <Package size={12} /> {isTr ? 'Mod Paketleri' : 'Mod Packs'} ({mods.length})
        </button>
      </div>

      {tab === 'saves' ? (
        <>
          {gameState && (
            <div className="tpl-save-row">
              <input
                type="text"
                value={label}
                maxLength={40}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={isTr ? 'İsteğe bağlı kayıt etiketi...' : 'Optional save label...'}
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
                        <div className="sub">{isTr ? 'Boş yuva' : 'Empty slot'}</div>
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
                            {isTr ? 'Yükle' : 'Load'}
                          </button>
                          <button
                            type="button"
                            className="icon-btn xs"
                            onClick={() => exportSave(slotId, meta.label)}
                            title={isTr ? 'Dışa aktar (.skyline.gz)' : 'Export (.skyline.gz)'}
                            aria-label="Export save"
                          >
                            <Download size={12} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn xs"
                            onClick={() => deleteSlot(slotId)}
                            title={isTr ? 'Sil' : 'Delete'}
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

          <div className="card" style={{ background: 'var(--bg-subtle)', padding: '8px 10px' }}>
            <div className="card-head" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <div>
                <b style={{ fontSize: 11.5 }}>
                  {isTr ? 'Kayıt İçe Aktar (.skyline.gz / .json)' : 'Import Save (.skyline.gz / .json)'}
                </b>
                <div className="sub">
                  {isTr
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
                  <Upload size={12} /> {isTr ? 'Dosya Seç' : 'Choose File'}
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
        </>
      ) : (
        <>
          <div className="card" style={{ background: 'var(--bg-subtle)', padding: '9px 11px' }}>
            <div className="card-head" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <div>
                <b style={{ fontSize: 12 }}>
                  {isTr ? 'JSON Mod Paketi İçe Aktar' : 'Import JSON Mod Pack'}
                </b>
                <div className="sub">
                  {isTr
                    ? 'Özel uçak, havayolu, meydan veya kural paketlerini tarayıcıda doğrulayın ve etkinleştirin.'
                    : 'Validate and enable custom aircraft, airline, airport, or ruleset JSON packs locally in IndexedDB.'}
                </div>
              </div>
              <button
                type="button"
                className="btn xs primary"
                onClick={() => modFileInputRef.current?.click()}
              >
                <Upload size={12} /> {isTr ? 'Mod JSON Seç' : 'Import .json'}
              </button>
              <input
                ref={modFileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleModFileChange}
                style={{ display: 'none' }}
              />
            </div>
          </div>

          {modErrors.length > 0 && (
            <div className="warn-strip" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
              <b>{isTr ? 'Doğrulama Hataları:' : 'Validation Errors:'}</b>
              {modErrors.slice(0, 5).map((err, i) => (
                <span key={i} className="small mono">
                  • {err}
                </span>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 280, overflowY: 'auto' }}>
            {mods.length === 0 ? (
              <div className="empty-state small">
                {isTr
                  ? 'Henüz yüklü mod paketi yok.'
                  : 'No mod packs installed yet.'}
              </div>
            ) : (
              mods.map((rec) => (
                <div key={rec.id} className="card" style={{ padding: '8px 10px' }}>
                  <div className="card-head" style={{ alignItems: 'center' }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <b style={{ fontSize: 12 }}>{rec.manifest.name}</b>
                        <span className="tag mono">v{rec.manifest.version}</span>
                        <span className={`tag ${rec.enabled ? 'green' : ''}`}>
                          {rec.enabled ? (isTr ? 'AKTİF' : 'ENABLED') : (isTr ? 'KAPALI' : 'DISABLED')}
                        </span>
                      </div>
                      <div className="sub">
                        {rec.manifest.author ? `${rec.manifest.author} · ` : ''}
                        {(rec.sizeBytes / 1024).toFixed(1)} KB
                        {rec.manifest.description ? ` · ${rec.manifest.description}` : ''}
                      </div>
                    </div>
                    <div className="row-gap">
                      <button
                        type="button"
                        className={`btn xs ${rec.enabled ? 'ghost' : 'ok'}`}
                        onClick={() => void handleToggleMod(rec)}
                      >
                        {rec.enabled
                          ? isTr ? 'Kapat' : 'Disable'
                          : isTr ? 'Aç' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        className="icon-btn xs"
                        onClick={() => void handleDeleteMod(rec.id)}
                        aria-label="Delete mod"
                        style={{ color: 'var(--red)' }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}

      <div className="modal-foot">
        <button type="button" className="btn ghost" onClick={closeModal}>
          {t('close')}
        </button>
      </div>
    </div>
  );
};
