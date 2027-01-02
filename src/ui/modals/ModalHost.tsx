import { useCallback, useEffect, useState } from 'react';
import { Newspaper, X } from 'lucide-react';
import { useActiveModal, useSimStore, useT } from '../../store/useSimStore';
import { CabinModal } from './CabinModal';
import { FareModal } from './FareModal';
import { RouteAnalysisModal } from './RouteAnalysisModal';
import { RouteCreationModal } from './RouteCreationModal';
import { AirportFidsModal } from './AirportFidsModal';
import { SkipWeeksModal, formatStructuredNews } from './SkipWeeksModal';
import { StartupWizard } from './StartupWizard';
import { SaveManagerModal } from './SaveManagerModal';
import { AirlineDossierModal } from './AirlineDossierModal';

function NewsArchiveModal({ onClose }: { onClose: () => void }) {
  const t = useT();
  const lang = useSimStore((s) => s.lang);
  const gameState = useSimStore((s) => s.gameState);
  const logs = gameState?.newsLog ?? [];

  return (
    <div className="modal-card wide-modal">
      <div className="modal-head">
        <h3 style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
          <Newspaper size={15} />
          <span>{t('newsArchiveTitle')}</span>
        </h3>
        <button type="button" className="icon-btn" onClick={onClose} title={t('close')} aria-label={t('close')}>
          <X size={15} />
        </button>
      </div>
      <div className="news-list">
        {logs.length === 0 ? (
          <div className="muted small" style={{ textAlign: 'center', padding: 20 }}>
            {t('noAlerts')}
          </div>
        ) : (
          logs.map((n, idx) => (
            <div className="news-item" key={`${n.day}_${idx}`}>
              <b className="mono">
                {t('dayLabel')} {n.day}
              </b>{' '}
              {formatStructuredNews(n, lang)}
            </div>
          ))
        )}
      </div>
      <div className="modal-foot">
        <button type="button" className="btn primary" onClick={onClose}>
          {t('close')}
        </button>
      </div>
    </div>
  );
}

/**
 * Isolated ModalHost: reads ONLY `activeModal` from Zustand so background
 * events and crises never unmount, reset, or wipe out an open modal.
 */
export function ModalHost() {
  const activeModal = useActiveModal();
  const closeModal = useSimStore((s) => s.closeModal);
  const hasGame = useSimStore((s) => s.gameState !== null);
  const [modalLocked, setModalLocked] = useState(false);

  const isWizardLocked = activeModal?.type === 'wizard' && !hasGame;
  const isClosable = !isWizardLocked && !modalLocked;

  const handleClose = useCallback(() => {
    if (!isClosable) return;
    closeModal();
  }, [isClosable, closeModal]);

  // Reset lock when modal changes/closes
  useEffect(() => {
    if (!activeModal || activeModal.type !== 'skipWeeks') {
      setModalLocked(false);
    }
  }, [activeModal]);

  // Escape-to-close accessible handler
  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isClosable) {
        e.preventDefault();
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal, isClosable, closeModal]);

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 768px)');
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  if (!activeModal) return null;

  const renderContent = () => {
    switch (activeModal.type) {
      case 'cabin':
        return <CabinModal payload={activeModal.payload} onClose={handleClose} />;
      case 'fare':
        return <FareModal payload={activeModal.payload} onClose={handleClose} />;
      case 'routeAnalysis':
        return <RouteAnalysisModal payload={activeModal.payload} onClose={handleClose} />;
      case 'routeStudio':
        return <RouteCreationModal payload={activeModal.payload} onClose={handleClose} />;
      case 'fids':
        return <AirportFidsModal payload={activeModal.payload} onClose={handleClose} />;
      case 'airlineDossier':
        return <AirlineDossierModal payload={activeModal.payload} onClose={handleClose} />;
      case 'skipWeeks':
        return <SkipWeeksModal onClose={handleClose} onLockChange={setModalLocked} />;
      case 'saves':
        return <SaveManagerModal />;
      case 'wizard':
        return <StartupWizard />;
      case 'news':
        return <NewsArchiveModal onClose={handleClose} />;
      default:
        return null;
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      data-modal-type={activeModal.type}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && isClosable) {
          handleClose();
        }
      }}
      style={
        isMobile
          ? {
              alignItems: 'flex-end',
              padding: 0,
            }
          : undefined
      }
    >
      {renderContent()}
    </div>
  );
}

export default ModalHost;
